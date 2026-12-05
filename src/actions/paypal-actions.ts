"use server";
import "server-only";

import { db } from "@/lib/db";
import { payments, submissions, journalSettings, userProfiles, users, submissionVersions } from "@/db/schema";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { createNotification } from "@/lib/notification-service";
import { sendEmail } from "@/lib/mail";
import { sendReceiptEmail } from "@/actions/payments";
import { getServerSession } from "@/lib/auth";
import { getAuthorizedSession } from "@/lib/auth/guards";
import { verifyPaymentToken } from "@/lib/payment-token";
import { verifyPayPalTransactionWithApi } from "@/lib/paypal";
import { escapeHtml } from "@/lib/email-layout";

export interface SubmitPayPalPaymentInput {
    submissionId: number;
    paperId: string;
    paypalTransactionId: string;
    amount?: string;
    currency?: string;
    payerEmail?: string | undefined;
    token?: string | undefined;
}

export type PayPalPaymentResponse =
    | {
          success: true;
          verified: boolean;
          status: "paid" | "pending_verification";
          message: string;
          invoiceNumber: string;
      }
    | { success: false; error: string };

/**
 * Record a PayPal payment reference submitted by an international author,
 * and verify settlement against PayPal's REST API when configured.
 *
 * Security invariants:
 * - Requires an authenticated owner/staff session or a valid payment token (email alone is never accepted).
 * - Never marks a payment as 'paid' without provider-side verification.
 * - Rejects transaction IDs already associated with another manuscript.
 */
export async function submitPayPalPaymentReference(
    input: SubmitPayPalPaymentInput,
): Promise<PayPalPaymentResponse> {
    try {
        const { submissionId, paperId, paypalTransactionId } = input;
        const cleanTxId = (paypalTransactionId || "").trim();

        if (!Number.isInteger(submissionId) || submissionId <= 0) {
            return { success: false, error: "Invalid submission ID." };
        }

        if (!cleanTxId || cleanTxId.length < 5 || cleanTxId.length > 255) {
            return {
                success: false,
                error: "Please enter a valid PayPal Transaction ID or Order Reference.",
            };
        }

        const [subRecord] = await db
            .select({
                id: submissions.id,
                paperId: submissions.paperId,
                status: submissions.status,
                correspondingAuthorId: submissions.correspondingAuthorId,
                authorEmail: users.email,
            })
            .from(submissions)
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .where(eq(submissions.id, submissionId))
            .limit(1);

        if (!subRecord) {
            return { success: false, error: "Submission not found." };
        }

        if (paperId && subRecord.paperId.trim().toUpperCase() !== paperId.trim().toUpperCase()) {
            return { success: false, error: "Manuscript identifier mismatch." };
        }

        if (["rejected", "retracted", "published"].includes(subRecord.status)) {
            return {
                success: false,
                error: `APC payment is not applicable for a manuscript with status '${subRecord.status}'.`,
            };
        }

        const session = await getServerSession();
        let isAuthorized = false;

        if (session?.user) {
            if (
                session.user.role === "admin" ||
                session.user.role === "editor" ||
                session.user.id === subRecord.correspondingAuthorId
            ) {
                isAuthorized = true;
            }
        }

        if (!isAuthorized && input.token) {
            if (await verifyPaymentToken(subRecord.paperId, subRecord.authorEmail, input.token)) {
                isAuthorized = true;
            }
        }

        if (!isAuthorized) {
            return {
                success: false,
                error: "Authentication required. Please sign in or use a valid payment verification link.",
            };
        }

        // Prevent transaction reference reuse across different submissions.
        const [reusedTx] = await db
            .select({ id: payments.id, submissionId: payments.submissionId })
            .from(payments)
            .where(and(eq(payments.transactionId, cleanTxId), ne(payments.submissionId, submissionId)))
            .limit(1);

        if (reusedTx) {
            return {
                success: false,
                error: "This PayPal transaction reference has already been used for another manuscript.",
            };
        }

        const [journalRow] = await db
            .select({ apcUsd: journalSettings.apcUsd })
            .from(journalSettings)
            .where(eq(journalSettings.id, 1))
            .limit(1);

        const invoiceNum = `INV-${new Date().getFullYear()}-${submissionId.toString().padStart(5, "0")}`;

        let finalAmountStr = journalRow?.apcUsd || "50.00";
        let finalCurrencyStr = "USD";
        let alreadyPaidInvoice: string | null = null;
        let paidReferenceConflict = false;

        await db.transaction(async (tx) => {
            const [existingPayment] = await tx
                .select({
                    id: payments.id,
                    status: payments.status,
                    transactionId: payments.transactionId,
                    amount: payments.amount,
                    currency: payments.currency,
                    invoiceNumber: payments.invoiceNumber,
                })
                .from(payments)
                .where(eq(payments.submissionId, submissionId))
                .limit(1);

            if (
                existingPayment &&
                (existingPayment.status === "paid" || existingPayment.status === "verified")
            ) {
                if (existingPayment.transactionId === cleanTxId) {
                    alreadyPaidInvoice = existingPayment.invoiceNumber || invoiceNum;
                } else {
                    paidReferenceConflict = true;
                }
                return;
            }

            finalAmountStr = existingPayment?.amount
                ? existingPayment.amount.toString()
                : journalRow?.apcUsd || "50.00";
            finalCurrencyStr = existingPayment?.currency || "USD";

            if (existingPayment) {
                await tx
                    .update(payments)
                    .set({
                        amount: finalAmountStr,
                        currency: finalCurrencyStr,
                        provider: "paypal",
                        transactionId: cleanTxId,
                        status: "pending",
                        paidAt: null,
                    })
                    .where(eq(payments.id, existingPayment.id));
            } else {
                await tx.insert(payments).values({
                    submissionId,
                    amount: finalAmountStr,
                    currency: finalCurrencyStr,
                    provider: "paypal",
                    transactionId: cleanTxId,
                    status: "pending",
                    paidAt: null,
                    invoiceNumber: invoiceNum,
                });
            }
        });

        if (paidReferenceConflict) {
            return {
                success: false,
                error: "This manuscript already has a verified payment. A new transaction reference cannot replace it.",
            };
        }

        if (alreadyPaidInvoice) {
            return {
                success: true,
                verified: true,
                status: "paid",
                message: "PayPal payment has already been verified.",
                invoiceNumber: alreadyPaidInvoice,
            };
        }

        // Attempt server-side verification with PayPal's official API.
        const verification = await verifyPayPalTransactionWithApi({
            transactionId: cleanTxId,
            expectedAmount: finalAmountStr,
            expectedCurrency: finalCurrencyStr,
        });

        if (!verification.configured) {
            revalidatePath(`/payment/${subRecord.paperId}`);
            revalidatePath(`/admin/payments`);

            return {
                success: true,
                verified: false,
                status: "pending_verification",
                message:
                    "PayPal transaction reference recorded and is pending verification by the editorial office.",
                invoiceNumber: invoiceNum,
            };
        }

        if (!verification.verified) {
            revalidatePath(`/payment/${subRecord.paperId}`);
            revalidatePath(`/admin/payments`);

            return {
                success: false,
                error:
                    verification.reason ||
                    "PayPal settlement could not be verified. Your reference remains pending editorial review.",
            };
        }

        // Provider confirmed COMPLETED settlement matching amount, currency, and merchant account.
        let authorEmail: string | null = null;
        let authorName = "Author";
        let paperTitle = subRecord.paperId;
        let resolvedPaymentId: number | null = null;

        await db.transaction(async (tx) => {
            const [paymentRow] = await tx
                .select({ id: payments.id })
                .from(payments)
                .where(eq(payments.submissionId, submissionId))
                .limit(1);

            if (paymentRow) {
                resolvedPaymentId = paymentRow.id;
                await tx
                    .update(payments)
                    .set({
                        status: "paid",
                        paidAt: new Date(),
                        invoiceNumber: sql`COALESCE(${payments.invoiceNumber}, ${invoiceNum})`,
                    })
                    .where(eq(payments.id, paymentRow.id));
            }

            if (
                subRecord.status !== "published" &&
                subRecord.status !== "retracted" &&
                subRecord.status !== "rejected"
            ) {
                await tx
                    .update(submissions)
                    .set({
                        status: "accepted",
                        updatedAt: new Date(),
                    })
                    .where(eq(submissions.id, submissionId));
            }

            if (subRecord.correspondingAuthorId) {
                const [authorUser] = await tx
                    .select({ email: users.email })
                    .from(users)
                    .where(eq(users.id, subRecord.correspondingAuthorId))
                    .limit(1);

                const [authorProfile] = await tx
                    .select({ fullName: userProfiles.fullName })
                    .from(userProfiles)
                    .where(eq(userProfiles.userId, subRecord.correspondingAuthorId))
                    .limit(1);

                const [currentVer] = await tx
                    .select({ title: submissionVersions.title })
                    .from(submissionVersions)
                    .where(eq(submissionVersions.submissionId, submissionId))
                    .orderBy(desc(submissionVersions.versionNumber))
                    .limit(1);

                if (authorUser?.email) authorEmail = authorUser.email;
                if (authorProfile?.fullName) authorName = authorProfile.fullName;
                if (currentVer?.title) paperTitle = currentVer.title;
            }
        });

        if (subRecord.correspondingAuthorId) {
            await createNotification({
                userId: subRecord.correspondingAuthorId,
                type: "payment_verified",
                message: `Your payment of ${finalAmountStr} ${finalCurrencyStr} for ${subRecord.paperId} (PayPal Ref: ${cleanTxId}) has been verified.`,
                actionLink: `/track?paperId=${subRecord.paperId}`,
                metadata: { submissionId, paperId: subRecord.paperId },
            });
        }

        if (authorEmail) {
            try {
                await sendEmail({
                    to: authorEmail,
                    subject: `[IJITEST] Payment Receipt: ${subRecord.paperId} (PayPal: ${cleanTxId})`,
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                            <h2 style="color: #1e3a8a;">International Journal of Innovative Trends in Engineering Science and Technology (IJITEST)</h2>
                            <p>Dear ${escapeHtml(authorName)},</p>
                            <p>We have verified your Article Processing Charge (APC) payment via <strong>PayPal</strong> for your accepted manuscript.</p>
                            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                                <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 8px; font-weight: bold;">Manuscript ID:</td><td style="padding: 8px;">${escapeHtml(subRecord.paperId)}</td></tr>
                                <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 8px; font-weight: bold;">Paper Title:</td><td style="padding: 8px;">${escapeHtml(paperTitle)}</td></tr>
                                <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 8px; font-weight: bold;">Amount Paid:</td><td style="padding: 8px;">${escapeHtml(finalAmountStr)} ${escapeHtml(finalCurrencyStr)}</td></tr>
                                <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 8px; font-weight: bold;">PayPal Ref:</td><td style="padding: 8px; font-family: monospace;">${escapeHtml(cleanTxId)}</td></tr>
                                <tr><td style="padding: 8px; font-weight: bold;">Invoice Number:</td><td style="padding: 8px; font-family: monospace;">${escapeHtml(invoiceNum)}</td></tr>
                            </table>
                            <p>Your paper will now proceed to final galley proofing and issue scheduling.</p>
                            <p>Best regards,<br/><strong>Editorial Office</strong><br/>IJITEST | Felix Academic Publications</p>
                        </div>
                    `,
                });
            } catch (mailErr) {
                console.error("Failed to send PayPal confirmation email:", mailErr);
            }
        }

        if (resolvedPaymentId) {
            sendReceiptEmail(resolvedPaymentId).catch((e) =>
                console.error("Automatic PayPal invoice receipt email failed:", e),
            );
        }

        revalidatePath(`/payment/${subRecord.paperId}`);
        revalidatePath(`/track`);
        revalidatePath(`/admin/payments`);

        return {
            success: true,
            verified: true,
            status: "paid",
            message: "PayPal payment verified successfully.",
            invoiceNumber: invoiceNum,
        };
    } catch (error) {
        console.error("Error in submitPayPalPaymentReference:", error);
        return {
            success: false,
            error: error instanceof Error ? error.message : "Failed to record PayPal payment reference.",
        };
    }
}

/**
 * Staff-only action to run PayPal REST API verification for a pending PayPal payment.
 */
export async function verifyPendingPayPalPayment(
    submissionId: number,
): Promise<PayPalPaymentResponse> {
    const session = await getAuthorizedSession(["admin", "editor"]);
    if (!session) {
        return { success: false, error: "Unauthorized" };
    }

    const [row] = await db
        .select({
            paperId: submissions.paperId,
            transactionId: payments.transactionId,
            amount: payments.amount,
            currency: payments.currency,
            provider: payments.provider,
        })
        .from(payments)
        .innerJoin(submissions, eq(payments.submissionId, submissions.id))
        .where(eq(payments.submissionId, submissionId))
        .limit(1);

    if (!row || row.provider !== "paypal" || !row.transactionId) {
        return { success: false, error: "No pending PayPal transaction reference found for this submission." };
    }

    return submitPayPalPaymentReference({
        submissionId,
        paperId: row.paperId,
        paypalTransactionId: row.transactionId,
        amount: row.amount.toString(),
        currency: row.currency,
    });
}

"use server";
import "server-only"

import { db } from "@/lib/db";
import { payments, submissions, submissionVersions, userProfiles, users, activityLogs } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { invalidateAuthorActionsCount } from "./notifications";
import { createNotification } from "@/lib/notification-service";
import { type PaymentRow, type UnpaidPaperRow, type PaymentStatus } from "@/db/types";
import { type ActionResponse, serverError, actionSuccess } from "@/lib/action-response";
import { getServerSession } from "@/lib/auth";
import { getAuthorizedSession } from "@/lib/auth/guards";
import { sendEmailWithRetry, emailTemplates } from "@/lib/mail";
import { generatePaymentToken, issueEmailPaymentToken, registerPaymentToken, verifyPaymentToken } from "@/lib/payment-token";
import { checkRateLimit } from "@/lib/rate-limit";
import { escapeHtml } from "@/lib/email-layout";
import {
    consumeTrackingVerification,
    issueTrackingVerification,
    normalizePaperId,
    normalizeTrackingEmail,
} from "@/lib/tracking-verification";
import { canAccessOwnPayment, canManageFinance, canManuallySettlePayment, canTransitionPaymentStatus, isAllowedPaymentCurrency, isApcEligibleSubmissionStatus, isPaymentPortalEligibleSubmissionStatus } from "@/lib/payment-policy";
import { toRazorpayAmount } from "@/lib/razorpay-validation";
import { sendPaymentReceiptEmail } from "@/lib/payment-receipt";
import {
    listAcceptedUnpaidPapers,
    listPayments,
} from "@/features/payments/server/payment.repository";



export async function getPayments(): Promise<ActionResponse<PaymentRow[]>> {
    try {
        const session = await getAuthorizedSession(["admin"]);
        if (!session) {
            return { success: false, error: "Unauthorized" };
        }

        const results = await listPayments();

        return { success: true, data: results as PaymentRow[] };
    } catch (error) {
        console.error("Get Payments Error:", error);
        return serverError(error, "fetch payments");
    }
}

export async function updatePaymentStatus(paymentId: number, status: PaymentStatus, transactionId?: string): Promise<ActionResponse> {
    try {
        const session = await getAuthorizedSession(["admin"]);
        if (!session) {
            return { success: false, error: "Unauthorized" };
        }

        let authorId: string | null = null;
        const transitionError = await db.transaction(async (tx) => {
            const [payment] = await tx.select({
                id: payments.id,
                submissionId: payments.submissionId,
                status: payments.status,
                transactionId: payments.transactionId,
                provider: payments.provider,
                invoiceNumber: payments.invoiceNumber,
            })
                .from(payments)
                .where(eq(payments.id, paymentId))
                .for("update")
                .limit(1);

            if (!payment) return "Payment record not found.";

            const allowedTransition = canTransitionPaymentStatus(payment.status, status);

            if (!allowedTransition) {
                return "Invalid payment status transition. Only pending-to-paid, pending-to-failed, and paid-to-verified are permitted.";
            }

            if (status === "paid" && !canManuallySettlePayment(payment.provider)) {
                return "This payment provider must confirm settlement through its verified provider callback. Manual settlement is disabled.";
            }

            const cleanTransactionId = transactionId?.trim();
            if (status === "paid" && !cleanTransactionId) {
                return "A bank or gateway transaction reference is required before marking payment as paid.";
            }

            await tx.update(payments)
                .set({
                    status,
                    transactionId: status === "paid" ? cleanTransactionId : status === "failed" ? null : payment.transactionId,
                    provider: status === "paid" ? (payment.provider || "manual") : payment.provider,
                    paidAt: status === "paid" ? new Date() : status === "failed" ? null : undefined,
                    invoiceNumber: status === "paid"
                        ? (payment.invoiceNumber || ("INV-" + new Date().getFullYear() + "-" + paymentId.toString().padStart(5, "0")))
                        : undefined,
                })
                .where(and(eq(payments.id, paymentId), eq(payments.status, payment.status)));

            await tx.insert(activityLogs).values({
                entityType: "payment",
                entityId: String(payment.id),
                action: status === "paid" ? "payment.manual_paid" : status === "verified" ? "payment.archive_authorized" : "payment.manual_failed",
                performedBy: session.user.id,
                metadata: JSON.stringify({
                    fromStatus: payment.status,
                    toStatus: status,
                    provider: payment.provider || (status === "paid" ? "manual" : null),
                    transactionId: status === "paid" ? cleanTransactionId : payment.transactionId,
                }),
            });

            const [submission] = await tx.select({
                correspondingAuthorId: submissions.correspondingAuthorId,
            })
                .from(submissions)
                .where(eq(submissions.id, payment.submissionId))
                .limit(1);

            if (submission) {
                authorId = submission.correspondingAuthorId;
            }

            return null;
        });

        if (transitionError) {
            return { success: false, error: transitionError };
        }

        if (authorId) {
            await invalidateAuthorActionsCount(authorId);
        }

        if (authorId && status === "verified") {
            const [payInfo] = await db.select({
                paperId: submissions.paperId,
                submissionId: payments.submissionId,
            })
                .from(payments)
                .innerJoin(submissions, eq(payments.submissionId, submissions.id))
                .where(eq(payments.id, paymentId))
                .limit(1);

            if (payInfo) {
                await createNotification({
                    userId: authorId,
                    createdByUserId: session.user.id,
                    type: "payment_verified",
                    priority: "high",
                    message: "Payment verified for manuscript " + payInfo.paperId + ". Financial clearance is recorded; publication remains subject to editorial and production authorization.",
                    actionLink: "/author/submissions/" + payInfo.submissionId,
                    metadata: { submissionId: payInfo.submissionId, paperId: payInfo.paperId },
                });

                sendPaymentReceiptEmail(paymentId).catch((err) =>
                    console.error("Automatic invoice receipt email failed:", err)
                );
            }
        }

        const [payRecord] = await db.select({ submissionId: payments.submissionId })
            .from(payments)
            .where(eq(payments.id, paymentId))
            .limit(1);

        if (payRecord?.submissionId) {
            updateTag(CACHE_TAGS.SUBMISSION(payRecord.submissionId));
        }
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath("/admin/payments");
        revalidatePath("/admin/submissions");
        return { success: true };
    } catch (error) {
        console.error("Update Payment Error:", error);
        return serverError(error, "update payment");
    }
}

export async function initializePayment(submissionId: number, amount: number, currency: string = 'INR'): Promise<ActionResponse<{ isResend: boolean; message: string; paymentUrl?: string }>> {
    try {
        const session = await getAuthorizedSession(["admin"]);
        if (!session) {
            return { success: false, error: "Unauthorized" };
        }
        const minorUnits = Number.isFinite(amount) ? toRazorpayAmount(amount) : null;
        if (minorUnits === null) {
            return { success: false, error: "Payment amount must be a positive number with at most two decimal places." };
        }
        const normalizedCurrency = currency.trim().toUpperCase();
        if (!isAllowedPaymentCurrency(normalizedCurrency)) {
            return { success: false, error: "Currency must be INR or USD." };
        }
        const normalizedAmount = (minorUnits / 100).toFixed(2);

        const invoiceSetup = await db.transaction(async (tx) => {
            const [submission] = await tx.select({ status: submissions.status })
                .from(submissions)
                .where(eq(submissions.id, submissionId))
                .for("update")
                .limit(1);

            if (!submission || !isApcEligibleSubmissionStatus(submission.status)) {
                return { error: "An APC invoice can only be issued after formal editorial acceptance." } as const;
            }

            const [existing] = await tx.select({ id: payments.id, amount: payments.amount, currency: payments.currency, status: payments.status })
                .from(payments)
                .where(eq(payments.submissionId, submissionId))
                .for("update")
                .limit(1);

            if (existing && ["paid", "verified", "waived"].includes(existing.status)) {
                return { error: "This APC payment is already settled or waived and cannot be reinitialized." } as const;
            }

            if (existing) {
                await tx.update(payments)
                    .set({
                        amount: normalizedAmount,
                        currency: normalizedCurrency,
                        status: 'pending'
                    })
                    .where(eq(payments.id, existing.id));
            } else {
                await tx.insert(payments).values({
                    submissionId,
                    amount: normalizedAmount,
                    currency: normalizedCurrency,
                    status: 'pending'
                });
            }

            return { isResend: Boolean(existing) } as const;
        });

        if ("error" in invoiceSetup) {
            return { success: false, error: invoiceSetup.error };
        }

        const { isResend } = invoiceSetup;

        // Fetch submission details with author email and latest title
        const [sub] = await db
            .select({
                id: submissions.id,
                correspondingAuthorId: submissions.correspondingAuthorId,
                paperId: submissions.paperId,
                authorEmail: users.email,
                authorName: userProfiles.fullName,
                title: submissionVersions.title,
            })
            .from(submissions)
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
            .innerJoin(submissionVersions, eq(submissions.id, submissionVersions.submissionId))
            .where(eq(submissions.id, submissionId))
            .orderBy(desc(submissionVersions.versionNumber))
            .limit(1);

        if (!sub) {
            updateTag(CACHE_TAGS.SUBMISSION(submissionId));
            updateTag(CACHE_TAGS.SUBMISSIONS);
            revalidatePath('/admin/payments');
            revalidatePath(`/admin/submissions/${submissionId}`);
            return { success: false, error: "Payment request was saved, but corresponding author details could not be loaded." };
        }

        let paymentUrl = '';
        let emailSent = false;
        if (sub.authorEmail) {
            const paymentToken = await issueEmailPaymentToken(sub.paperId, sub.authorEmail);
            const emailData = await emailTemplates.paymentRequestReminder(
                sub.authorName || 'Author',
                sub.title || 'Manuscript',
                sub.paperId,
                amount,
                currency,
                sub.authorEmail,
                isResend,
                paymentToken
            );
            paymentUrl = emailData.paymentUrl;

            const delivery = await sendEmailWithRetry({
                to: sub.authorEmail,
                subject: emailData.subject,
                html: emailData.html
            }, `payment-req-${submissionId}-${Date.now()}`);
            emailSent = delivery.success;
        }

        await createNotification({
            userId: sub.correspondingAuthorId,
            createdByUserId: session.user.id,
            type: "payment_pending",
            priority: "high",
            message: isResend
                ? `⚠️ Reminder: Article processing charge of ${amount} ${currency} is pending for manuscript ${sub.paperId}.`
                : `Publication fee payment of ${amount} ${currency} is pending for manuscript ${sub.paperId}.`,
            actionLink: `/author/submissions/${submissionId}`,
            metadata: { submissionId, paperId: sub.paperId }
        });
        await invalidateAuthorActionsCount(sub.correspondingAuthorId);

        updateTag(CACHE_TAGS.SUBMISSION(submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath('/admin/payments');
        revalidatePath(`/admin/submissions/${submissionId}`);

        if (!sub.authorEmail) {
            return { success: false, error: "Payment request was saved, but the corresponding author email is unavailable." };
        }
        if (!emailSent) {
            return { success: false, error: "Payment request was saved, but the email could not be sent. Please use Resend Payment Request after checking the SMTP configuration." };
        }

        return actionSuccess({
            isResend,
            message: isResend
                ? `Payment request link resent successfully to ${sub?.authorEmail || 'author'}`
                : `Payment request initialized and link sent to ${sub?.authorEmail || 'author'}`,
            paymentUrl,
        });
    } catch (error) {
        console.error("Initialize Payment Error:", error);
        return serverError(error, "initialize payment");
    }
}

export async function resendPaymentRequest(paymentId: number): Promise<ActionResponse<{ message: string; paymentUrl: string }>> {
    try {
        const session = await getAuthorizedSession(["admin"]);
        if (!session) {
            return { success: false, error: "Unauthorized" };
        }

        const [payment] = await db
            .select({
                id: payments.id,
                submissionId: payments.submissionId,
                amount: payments.amount,
                currency: payments.currency,
                status: payments.status,
                paperId: submissions.paperId,
                correspondingAuthorId: submissions.correspondingAuthorId,
                authorEmail: users.email,
                authorName: userProfiles.fullName,
                title: submissionVersions.title,
            })
            .from(payments)
            .innerJoin(submissions, eq(payments.submissionId, submissions.id))
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
            .innerJoin(submissionVersions, eq(submissions.id, submissionVersions.submissionId))
            .where(eq(payments.id, paymentId))
            .orderBy(desc(submissionVersions.versionNumber))
            .limit(1);

        if (!payment) {
            return { success: false, error: "Payment record not found." };
        }

        if (['paid', 'verified', 'waived'].includes(payment.status)) {
            return { success: false, error: `Payment is already ${payment.status}. Cannot resend a request for a settled fee.` };
        }

        const paymentToken = await issueEmailPaymentToken(payment.paperId, payment.authorEmail);
        const emailData = await emailTemplates.paymentRequestReminder(
            payment.authorName || 'Author',
            payment.title || 'Manuscript',
            payment.paperId,
            payment.amount,
            payment.currency,
            payment.authorEmail,
            true, // isResend
            paymentToken
        );

        const delivery = await sendEmailWithRetry({
            to: payment.authorEmail,
            subject: emailData.subject,
            html: emailData.html
        }, `payment-resend-${paymentId}-${Date.now()}`);

        await createNotification({
            userId: payment.correspondingAuthorId,
            createdByUserId: session.user.id,
            type: "payment_pending",
            priority: "high",
            message: `⚠️ Reminder: Article processing charge of ${payment.amount} ${payment.currency} is pending for manuscript ${payment.paperId}.`,
            actionLink: `/author/submissions/${payment.submissionId}`,
            metadata: { submissionId: payment.submissionId, paperId: payment.paperId }
        });

        revalidatePath('/admin/payments');
        revalidatePath(`/admin/submissions/${payment.submissionId}`);

        if (!delivery.success) {
            return { success: false, error: "Payment request remains pending, but the reminder email could not be sent. Please check SMTP configuration and retry." };
        }

        return actionSuccess({
            message: `Payment request link successfully resent to ${payment.authorEmail}`,
            paymentUrl: emailData.paymentUrl,
        });
    } catch (error) {
        console.error("Resend Payment Request Error:", error);
        return serverError(error, "resend payment request");
    }
}

export async function getPaymentSecureLink(paperId: string, authorEmail: string): Promise<ActionResponse<{ paymentUrl: string }>> {
    try {
        const session = await getAuthorizedSession(["admin"]);
        if (!session) {
            return { success: false, error: "Unauthorized" };
        }
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const cleanPaperId = normalizePaperId(paperId);
        const cleanEmail = normalizeTrackingEmail(authorEmail);
        if (!cleanPaperId || !cleanEmail) {
            return { success: false, error: "Manuscript ID and author email are required." };
        }
        const paymentToken = await issueEmailPaymentToken(cleanPaperId, cleanEmail);
        const paymentUrl = `${baseUrl}/payment/${encodeURIComponent(cleanPaperId)}?token=${encodeURIComponent(paymentToken)}`;
        return actionSuccess({ paymentUrl });
    } catch (error) {
        return serverError(error, "generate secure payment link");
    }
}



export async function getAcceptedUnpaidPapers(): Promise<ActionResponse<UnpaidPaperRow[]>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !canManageFinance(session.user.role)) {
            return { success: false, error: "Unauthorized" };
        }

        const results = await listAcceptedUnpaidPapers();

        return { success: true, data: results };
    } catch (error) {
        console.error("Get Accepted Unpaid Error:", error);
        return serverError(error, "fetch unpaid papers");
    }
}

export async function waivePayment(submissionId: number): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || session.user.role !== "admin") {
            return { success: false, error: "Unauthorized" };
        }

        let authorId: string | null = null;
        const waiverError = await db.transaction(async (tx) => {
            const [sub] = await tx.select({
                correspondingAuthorId: submissions.correspondingAuthorId,
                currentStatus: submissions.status,
            })
                .from(submissions)
                .where(eq(submissions.id, submissionId))
                .for("update")
                .limit(1);

            if (!sub) return "Submission not found.";
            if (!isApcEligibleSubmissionStatus(sub.currentStatus)) {
                return "An APC waiver can only be granted after formal editorial acceptance.";
            }
            authorId = sub.correspondingAuthorId;

            const [existingPayment] = await tx.select({
                id: payments.id,
                status: payments.status,
                amount: payments.amount,
                currency: payments.currency,
            })
                .from(payments)
                .where(eq(payments.submissionId, submissionId))
                .for("update")
                .limit(1);

            if (existingPayment && ["paid", "verified"].includes(existingPayment.status)) {
                return "A received or verified payment cannot be waived. Resolve the payment through the finance workflow.";
            }
            if (existingPayment?.status === "waived") {
                return "This payment is already waived.";
            }

            let paymentId: number;
            if (existingPayment) {
                paymentId = existingPayment.id;
                await tx.update(payments)
                    .set({ status: "waived", provider: "waiver", transactionId: null, paidAt: null })
                    .where(eq(payments.id, existingPayment.id));
            } else {
                const [inserted] = await tx.insert(payments).values({
                    submissionId,
                    amount: "0.00",
                    currency: "INR",
                    status: "waived",
                    provider: "waiver",
                    paidAt: null,
                });
                paymentId = inserted.insertId;
            }

            await tx.insert(activityLogs).values({
                entityType: "payment",
                entityId: String(paymentId),
                action: "payment.waived",
                performedBy: session.user.id,
                metadata: JSON.stringify({
                    fromStatus: existingPayment?.status ?? null,
                    toStatus: "waived",
                    previousAmount: existingPayment?.amount ?? null,
                    previousCurrency: existingPayment?.currency ?? null,
                }),
            });

            return null;
        });

        if (waiverError) return { success: false, error: waiverError };

        if (authorId) {
            await invalidateAuthorActionsCount(authorId);
            const [sub] = await db.select({ paperId: submissions.paperId })
                .from(submissions)
                .where(eq(submissions.id, submissionId))
                .limit(1);

            if (sub) {
                await createNotification({
                    userId: authorId,
                    createdByUserId: session.user.id,
                    type: "payment_waived",
                    priority: "high",
                    message: `APC payment waived for manuscript ${sub.paperId}.`,
                    actionLink: "/author/submissions/" + submissionId,
                    metadata: { submissionId, paperId: sub.paperId },
                });
            }
        }

        updateTag(CACHE_TAGS.SUBMISSION(submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath("/admin/submissions");
        revalidatePath("/admin/submissions/" + submissionId);
        revalidatePath("/admin/payments");
        return { success: true };
    } catch (error) {
        console.error("Waive Payment Error:", error);
        return serverError(error, "waive payment");
    }
}

export async function sendReceiptEmail(paymentId: number): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user) return { success: false, error: "Unauthorized" };

        const [owner] = await db.select({ correspondingAuthorId: submissions.correspondingAuthorId })
            .from(payments)
            .innerJoin(submissions, eq(payments.submissionId, submissions.id))
            .where(eq(payments.id, paymentId))
            .limit(1);
        if (!owner) return { success: false, error: "Invoice not found" };

        const isAuthorized = canManageFinance(session.user.role) ||
            canAccessOwnPayment(session.user.role, session.user.id, owner.correspondingAuthorId);
        if (!isAuthorized) return { success: false, error: "Unauthorized to access this receipt" };

        return sendPaymentReceiptEmail(paymentId);
    } catch (error) {
        return serverError(error, "send receipt email");
    }
}

export async function requestPaymentAccessVerification(
    paperId: string,
    authorEmail: string,
): Promise<ActionResponse<{ sent: boolean }>> {
    try {
        const cleanPaperId = normalizePaperId(paperId);
        const cleanEmail = normalizeTrackingEmail(authorEmail);
        if (!cleanPaperId || !cleanEmail) {
            return { success: false, error: "Manuscript ID and corresponding author email are required." };
        }

        const rate = await checkRateLimit({
            key: "payment_code_request:" + cleanPaperId + ":" + cleanEmail,
            max: 5,
            windowMs: 60_000,
        });
        if (!rate.allowed) {
            return {
                success: false,
                error: "Too many verification requests. Please wait " + rate.retryAfterSeconds + " seconds and try again.",
            };
        }

        const [sub] = await db
            .select({
                paperId: submissions.paperId,
                status: submissions.status,
                authorEmail: users.email,
                authorName: userProfiles.fullName,
            })
            .from(submissions)
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .leftJoin(userProfiles, eq(submissions.correspondingAuthorId, userProfiles.userId))
            .where(eq(submissions.paperId, cleanPaperId))
            .limit(1);

        if (
            sub &&
            normalizeTrackingEmail(sub.authorEmail) === cleanEmail &&
            isPaymentPortalEligibleSubmissionStatus(sub.status)
        ) {
            const { code } = await issueTrackingVerification(sub.paperId, cleanEmail, "payment");
            const delivery = await sendEmailWithRetry({
                to: sub.authorEmail,
                subject: "[IJITEST] Payment Portal Verification Code (" + sub.paperId + ")",
                html:
                    "<div style='font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:20px;'>" +
                    "<h2>IJITEST Payment Portal Verification</h2>" +
                    "<p>Dear " + escapeHtml(sub.authorName || "Author") + ",</p>" +
                    "<p>Use this one-time code to access the payment portal for manuscript <strong>" + escapeHtml(sub.paperId) + "</strong>.</p>" +
                    "<p style='font-size:26px;font-weight:bold;letter-spacing:6px;'>" + code + "</p>" +
                    "<p>This code expires in 15 minutes and can be used once. If you did not request it, ignore this email.</p>" +
                    "</div>",
            }, "payment-access-code-" + sub.paperId);

            if (!delivery.success) {
                return { success: false, error: "Unable to send the verification email right now. Please try again later." };
            }
        }

        return { success: true, data: { sent: true } };
    } catch (error) {
        console.error("Request Payment Access Verification Error:", error);
        return serverError(error, "request payment access verification");
    }
}

export async function verifyPaymentAccess(
    paperId: string,
    authorEmail: string,
    verificationCode: string,
): Promise<ActionResponse<{
    paperId: string;
    token: string;
    title: string;
    authorName: string;
    amount: string;
    currency: string;
    status: string;
}>> {
    try {
        const cleanPaperId = normalizePaperId(paperId);
        const cleanEmail = normalizeTrackingEmail(authorEmail);
        if (!cleanPaperId || !cleanEmail || !verificationCode.trim()) {
            return { success: false, error: "Manuscript ID, email, and verification code are required." };
        }

        const rate = await checkRateLimit({
            key: "payment_verify:" + cleanPaperId + ":" + cleanEmail,
            max: 10,
            windowMs: 60_000,
        });
        if (!rate.allowed) {
            return {
                success: false,
                error: "Too many verification attempts. Please wait " + rate.retryAfterSeconds + " seconds and try again.",
            };
        }

        const [sub] = await db
            .select({
                id: submissions.id,
                paperId: submissions.paperId,
                status: submissions.status,
                authorEmail: users.email,
                authorName: userProfiles.fullName,
                title: submissionVersions.title,
            })
            .from(submissions)
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .leftJoin(userProfiles, eq(submissions.correspondingAuthorId, userProfiles.userId))
            .innerJoin(submissionVersions, eq(submissions.id, submissionVersions.submissionId))
            .where(eq(submissions.paperId, cleanPaperId))
            .orderBy(desc(submissionVersions.versionNumber))
            .limit(1);

        if (!sub || normalizeTrackingEmail(sub.authorEmail) !== cleanEmail) {
            return { success: false, error: "Unable to verify payment portal credentials." };
        }

        if (!isPaymentPortalEligibleSubmissionStatus(sub.status)) {
            return {
                success: false,
                error: "APC payment is only available after formal editorial acceptance.",
            };
        }

        const verification = await consumeTrackingVerification(
            sub.paperId,
            cleanEmail,
            verificationCode,
            "payment",
        );
        if (!verification.valid) {
            return {
                success: false,
                error: verification.reason === "expired"
                    ? "Verification code has expired. Please request a new code."
                    : verification.reason === "too_many_attempts"
                      ? "Too many invalid attempts. Please request a new code."
                      : "Invalid or missing verification code.",
            };
        }

        const [paymentRecord] = await db
            .select({
                amount: payments.amount,
                currency: payments.currency,
                status: payments.status,
            })
            .from(payments)
            .where(eq(payments.submissionId, sub.id))
            .limit(1);

        if (!paymentRecord) {
            return {
                success: false,
                error: "APC payment has not been configured for this manuscript yet. Please contact the editorial office.",
            };
        }

        const token = generatePaymentToken(sub.paperId, sub.authorEmail);
        await registerPaymentToken(sub.paperId, sub.authorEmail, token);
        return {
            success: true,
            data: {
                paperId: sub.paperId,
                token,
                title: sub.title,
                authorName: sub.authorName || "Author",
                amount: paymentRecord.amount.toString(),
                currency: paymentRecord.currency,
                status: paymentRecord.status,
            },
        };
    } catch (error) {
        console.error("Verify Payment Access Error:", error);
        return serverError(error, "verify payment access");
    }
}


export type PaymentPageContext =
    | { verified: false; paperId: string }
    | {
          verified: true;
          token: string;
          manuscript: {
              id: number;
              paperId: string;
              status: string;
              title: string;
              authorName: string;
              paymentAmount: string | null;
              paymentCurrency: string | null;
              paymentStatus: string | null;
          };
      };

/**
 * Load payment page context without exposing manuscript details to unauthenticated callers.
 * Callers must either have an active owner/staff session or present a valid payment token.
 */
export async function getPaymentPageContext(
    paperId: string,
    token?: string,
): Promise<ActionResponse<PaymentPageContext>> {
    try {
        const cleanPaperId = (paperId || "").trim().toUpperCase();
        if (!cleanPaperId) {
            return { success: false, error: "Manuscript / Paper ID is required." };
        }

        const [sub] = await db
            .select({
                id: submissions.id,
                paperId: submissions.paperId,
                status: submissions.status,
                correspondingAuthorId: submissions.correspondingAuthorId,
                authorEmail: users.email,
                authorName: userProfiles.fullName,
                title: submissionVersions.title,
            })
            .from(submissions)
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .leftJoin(userProfiles, eq(submissions.correspondingAuthorId, userProfiles.userId))
            .innerJoin(submissionVersions, eq(submissions.id, submissionVersions.submissionId))
            .where(eq(submissions.paperId, cleanPaperId))
            .orderBy(desc(submissionVersions.versionNumber))
            .limit(1);

        if (!sub) {
            return { success: false, error: "Manuscript not found or invalid link." };
        }

        const session = await getServerSession();
        const isSessionAuthorized = Boolean(
            session?.user &&
                (canManageFinance(session.user.role) ||
                    canAccessOwnPayment(session.user.role, session.user.id, sub.correspondingAuthorId)),
        );
        const isTokenAuthorized = Boolean(
            !isSessionAuthorized && token && await verifyPaymentToken(sub.paperId, sub.authorEmail, token),
        );

        if (!isSessionAuthorized && !isTokenAuthorized) {
            return {
                success: true,
                data: {
                    verified: false,
                    paperId: sub.paperId,
                },
            };
        }

        const [paymentRecord] = await db
            .select({
                amount: payments.amount,
                currency: payments.currency,
                status: payments.status,
            })
            .from(payments)
            .where(eq(payments.submissionId, sub.id))
            .limit(1);

        // Authenticated owners and staff rely on their session, not a bearer token.
        // Public email-verified access retains the registered short-lived token.
        let issuedToken = "";
        if (isTokenAuthorized && token) {
            issuedToken = token;
        } else if (!isSessionAuthorized) {
            return { success: false, error: "Payment access verification is required." };
        }

        return {
            success: true,
            data: {
                verified: true,
                token: issuedToken,
                manuscript: {
                    id: sub.id,
                    paperId: sub.paperId,
                    status: sub.status,
                    title: sub.title,
                    authorName: sub.authorName || "Author",
                    paymentAmount: paymentRecord?.amount?.toString() ?? null,
                    paymentCurrency: paymentRecord?.currency ?? null,
                    paymentStatus: paymentRecord?.status ?? null,
                },
            },
        };
    } catch (error) {
        console.error("Get Payment Page Context Error:", error);
        return serverError(error, "load payment context");
    }
}

"use server";
import "server-only"

import { razorpay } from "@/lib/razorpay";
import { db } from "@/lib/db";
import { payments, submissions, journalSettings, userProfiles, users, submissionVersions, activityLogs } from "@/db/schema";
import { eq, desc, and, inArray } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { invalidateAuthorActionsCount } from "./notifications";
import { createNotification } from "@/lib/notification-service";
import { sendEmail, emailTemplates } from "@/lib/mail";
import { getServerSession } from "@/lib/auth";
import { verifyPaymentToken } from "@/lib/payment-token";
import { sendReceiptEmail } from "@/actions/payments";
import { toRazorpayAmount, validateCapturedRazorpayPayment, verifyRazorpaySignature } from "@/lib/razorpay-validation";

type CreateOrderResponse =
    | { success: true; order: { id: string; amount: number; currency: string; key: string | undefined } }
    | { success: false; error: string };

export async function createRazorpayOrder(
    submissionId: number,
    paperId: string,
    token?: string,
): Promise<CreateOrderResponse> {
    try {
        const [subRecord] = await db.select({
            correspondingAuthorId: submissions.correspondingAuthorId,
            authorEmail: users.email,
            paperId: submissions.paperId,
            status: submissions.status,
        })
            .from(submissions)
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .where(eq(submissions.id, submissionId))
            .limit(1);

        if (!subRecord || subRecord.paperId !== paperId) {
            return { success: false, error: "Submission not found." };
        }

        if (!["accepted", "paymentPending", "published"].includes(subRecord.status)) {
            return { success: false, error: "This manuscript is not eligible for APC payment." };
        }

        const session = await getServerSession();
        let isAuthorized = Boolean(
            session?.user &&
            (
                session.user.role === "admin" ||
                session.user.role === "editor" ||
                session.user.id === subRecord.correspondingAuthorId
            )
        );

        if (!isAuthorized && token) {
            isAuthorized = await verifyPaymentToken(subRecord.paperId, subRecord.authorEmail, token);
        }

        if (!isAuthorized) {
            return {
                success: false,
                error: "Authentication required. Please sign in or open the secure payment link sent to the registered email.",
            };
        }

        const [existingPayment] = await db.select({
            id: payments.id,
            amount: payments.amount,
            currency: payments.currency,
            status: payments.status,
        })
            .from(payments)
            .where(eq(payments.submissionId, submissionId))
            .limit(1);

        if (existingPayment && ["paid", "verified", "waived"].includes(existingPayment.status)) {
            return { success: false, error: "This manuscript already has a settled APC payment." };
        }

        const [journalRow] = await db.select({ apcInr: journalSettings.apcInr })
            .from(journalSettings)
            .where(eq(journalSettings.id, 1))
            .limit(1);

        const amountInINR = existingPayment?.amount?.toString() ?? journalRow?.apcInr;
        if (!amountInINR) {
            return { success: false, error: "The APC amount is not configured. Please contact the editorial office." };
        }

        const currency = existingPayment?.currency ?? "INR";
        if (currency !== "INR") {
            return { success: false, error: "Razorpay checkout is available only for INR payments. Please use the configured international payment method." };
        }

        const amount = toRazorpayAmount(amountInINR);
        if (amount === null) {
            return { success: false, error: "The configured APC amount is invalid. Please contact the editorial office." };
        }

        const order = await razorpay.orders.create({
            amount,
            currency,
            receipt: "receipt_" + paperId + "_" + Date.now(),
            notes: {
                submission_id: String(submissionId),
                paper_id: paperId,
            },
        });

        if (existingPayment) {
            const updateResult = await db.update(payments)
                .set({
                    transactionId: order.id,
                    provider: "razorpay",
                    currency,
                    amount: (amount / 100).toFixed(2),
                    status: "pending",
                    paidAt: null,
                })
                .where(and(
                    eq(payments.id, existingPayment.id),
                    inArray(payments.status, ["pending", "failed"]),
                ));
            if (updateResult[0].affectedRows === 0) {
                return { success: false, error: "Payment status changed while creating checkout. Refresh and check the current payment status." };
            }
        } else {
            await db.insert(payments).values({
                submissionId,
                amount: (amount / 100).toFixed(2),
                currency,
                status: "pending",
                provider: "razorpay",
                transactionId: order.id,
            });
        }

        return {
            success: true,
            order: {
                id: order.id,
                amount: order.amount as number,
                currency: order.currency,
                key: process.env["RAZORPAY_KEY_ID"],
            },
        };
    } catch (error) {
        console.error("Create Razorpay Order Error:", error);
        return { success: false, error: "An unexpected error occurred. Please try again." };
    }
}

export async function verifyRazorpayPayment(data: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    submissionId: number;
}) {
    try {
        const { razorpayOrderId, razorpayPaymentId, razorpaySignature, submissionId } = data;
        if (
            !Number.isInteger(submissionId) || submissionId <= 0 ||
            !razorpayOrderId || !razorpayPaymentId || !razorpaySignature
        ) {
            return { success: false, error: "Invalid payment verification details." };
        }

        const secret = process.env["RAZORPAY_KEY_SECRET"];
        if (!secret) {
            console.error("RAZORPAY_KEY_SECRET is not set");
            return { success: false, error: "Payment configuration error. Please contact support." };
        }

        if (!verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature, secret)) {
            return { success: false, error: "Invalid payment signature." };
        }

        const [localPayment] = await db.select({
            id: payments.id,
            amount: payments.amount,
            currency: payments.currency,
            status: payments.status,
            provider: payments.provider,
            transactionId: payments.transactionId,
        })
            .from(payments)
            .where(eq(payments.submissionId, submissionId))
            .limit(1);

        if (!localPayment) {
            return { success: false, error: "Payment record mismatch. Verification failed." };
        }

        const isPendingOrder = localPayment.status === "pending" &&
            localPayment.transactionId === razorpayOrderId &&
            (!localPayment.provider || localPayment.provider === "razorpay");
        const isAlreadyCaptured = localPayment.status === "paid" &&
            localPayment.provider === "razorpay" &&
            localPayment.transactionId === razorpayPaymentId;

        if (!isPendingOrder && !isAlreadyCaptured) {
            return { success: false, error: "Payment record mismatch or payment is no longer pending." };
        }

        const providerPayment = await razorpay.payments.fetch(razorpayPaymentId);
        if (!validateCapturedRazorpayPayment(providerPayment, {
            paymentId: razorpayPaymentId,
            orderId: razorpayOrderId,
            amount: localPayment.amount,
            currency: localPayment.currency,
        })) {
            return {
                success: false,
                error: "Razorpay has not confirmed a captured payment matching this order, amount, and currency.",
            };
        }

        let authorId: string | null = null;
        let paymentChanged = false;
        await db.transaction(async (tx) => {
            const [lockedPayment] = await tx.select({
                id: payments.id,
                amount: payments.amount,
                currency: payments.currency,
                status: payments.status,
                provider: payments.provider,
                transactionId: payments.transactionId,
                invoiceNumber: payments.invoiceNumber,
            })
                .from(payments)
                .where(eq(payments.submissionId, submissionId))
                .for("update")
                .limit(1);

            if (!lockedPayment) throw new Error("Payment record disappeared during verification.");

            if (
                lockedPayment.status === "paid" &&
                lockedPayment.provider === "razorpay" &&
                lockedPayment.transactionId === razorpayPaymentId
            ) {
                return;
            }

            if (
                lockedPayment.status !== "pending" ||
                lockedPayment.transactionId !== razorpayOrderId ||
                (lockedPayment.provider && lockedPayment.provider !== "razorpay") ||
                toRazorpayAmount(lockedPayment.amount) !== providerPayment.amount ||
                lockedPayment.currency.toUpperCase() !== providerPayment.currency.toUpperCase()
            ) {
                throw new Error("Payment state changed during provider verification.");
            }

            const invoiceNum = "INV-" + new Date().getFullYear() + "-" + submissionId.toString().padStart(5, "0");
            await tx.update(payments)
                .set({
                    status: "paid",
                    provider: "razorpay",
                    transactionId: razorpayPaymentId,
                    paidAt: new Date(),
                    invoiceNumber: lockedPayment.invoiceNumber ?? invoiceNum,
                })
                .where(and(
                    eq(payments.id, lockedPayment.id),
                    eq(payments.status, "pending"),
                    eq(payments.transactionId, razorpayOrderId),
                ));

            await tx.insert(activityLogs).values({
                entityType: "payment",
                entityId: String(lockedPayment.id),
                action: "razorpay.payment_captured",
                performedBy: null,
                metadata: JSON.stringify({
                    provider: "razorpay",
                    orderId: razorpayOrderId,
                    paymentId: razorpayPaymentId,
                    amount: providerPayment.amount,
                    currency: providerPayment.currency,
                }),
            });

            const [submission] = await tx.select({
                status: submissions.status,
                correspondingAuthorId: submissions.correspondingAuthorId,
            })
                .from(submissions)
                .where(eq(submissions.id, submissionId))
                .limit(1);

            if (submission) {
                authorId = submission.correspondingAuthorId;
                if (!["published", "retracted", "rejected"].includes(submission.status)) {
                    await tx.update(submissions)
                        .set({ status: "accepted", updatedAt: new Date() })
                        .where(eq(submissions.id, submissionId));
                }
            }
            paymentChanged = true;
        });

        if (!paymentChanged) return { success: true };
        if (authorId) await invalidateAuthorActionsCount(authorId);

        try {
            const subData = await db.select({
                authorName: userProfiles.fullName,
                authorEmail: users.email,
                title: submissionVersions.title,
                paperId: submissions.paperId,
            })
                .from(submissions)
                .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
                .innerJoin(userProfiles, eq(users.id, userProfiles.userId))
                .innerJoin(submissionVersions, eq(submissions.id, submissionVersions.submissionId))
                .where(eq(submissions.id, submissionId))
                .orderBy(desc(submissionVersions.versionNumber))
                .limit(1);

            const sub = subData[0];
            if (sub) {
                if (authorId) {
                    await createNotification({
                        userId: authorId,
                        createdByUserId: authorId,
                        type: "payment_verified",
                        priority: "high",
                        message: "Payment successful and verified for manuscript " + sub.paperId + ". Your payment is recorded; archive authorization remains a separate editorial step.",
                        actionLink: "/author/submissions/" + submissionId,
                        metadata: { submissionId, paperId: sub.paperId },
                    });
                }

                const template = await emailTemplates.paymentVerified(sub.authorName, sub.title, sub.paperId);
                sendEmail({ to: sub.authorEmail, subject: template.subject, html: template.html })
                    .catch((error) => console.error("Payment confirmation email failed:", error));

                const [payRow] = await db.select({
                    id: payments.id,
                    amount: payments.amount,
                    currency: payments.currency,
                }).from(payments).where(eq(payments.submissionId, submissionId)).limit(1);

                if (payRow?.id) {
                    sendReceiptEmail(payRow.id).catch((error) =>
                        console.error("Automatic Razorpay invoice receipt email failed:", error)
                    );
                }

                const staff = await db.select({ email: users.email })
                    .from(users)
                    .where(inArray(users.role, ["admin", "editor"]));
                const alertTemplate = await emailTemplates.paymentReceivedAlert(
                    sub.title || "Untitled",
                    sub.paperId || "",
                    sub.authorName || "Author",
                    payRow?.amount || "0.00",
                    payRow?.currency || "INR",
                    razorpayPaymentId,
                    submissionId,
                );
                await Promise.allSettled(staff.map((staffMember) => sendEmail({
                    to: staffMember.email,
                    subject: alertTemplate.subject,
                    html: alertTemplate.html,
                })));
            }
        } catch (notificationError) {
            console.error("Failed to send payment verification email:", notificationError);
        }

        updateTag(CACHE_TAGS.SUBMISSION(submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath("/track");
        revalidatePath("/admin");
        revalidatePath("/admin/payments");
        revalidatePath("/admin/submissions");
        revalidatePath("/admin/submissions/" + submissionId);
        revalidatePath("/reviewer");
        revalidatePath("/editor");

        return { success: true };
    } catch (error) {
        console.error("Verify Razorpay Payment Error:", error);
        return {
            success: false,
            error: error instanceof Error && error.message.includes("Payment state changed")
                ? "Payment state changed while verification was running. Refresh and check the current payment status."
                : "An unexpected error occurred. Please try again.",
        };
    }
}

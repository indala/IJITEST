"use server";
import "server-only"

import { razorpay } from "@/lib/razorpay";
import { db } from "@/lib/db";
import { payments, submissions, journalSettings, users, activityLogs } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { getServerSession } from "@/lib/auth";
import { verifyPaymentToken } from "@/lib/payment-token";
import { notifyRazorpayPaymentSettled } from "@/lib/razorpay-settlement";
import { toRazorpayAmount, validateCapturedRazorpayPayment, verifyRazorpaySignature } from "@/lib/razorpay-validation";
import { canAccessOwnPayment, canManageFinance, canTransitionPaymentStatus, isApcEligibleSubmissionStatus } from "@/lib/payment-policy";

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

        if (!isApcEligibleSubmissionStatus(subRecord.status)) {
            return { success: false, error: "This manuscript is not eligible for APC payment." };
        }

        const session = await getServerSession();
        let isAuthorized = Boolean(
            session?.user &&
            (
                canManageFinance(session.user.role) ||
                canAccessOwnPayment(session.user.role, session.user.id, subRecord.correspondingAuthorId)
            )
        );

        if (!session?.user && token) {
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
            provider: payments.provider,
            transactionId: payments.transactionId,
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

        const key = process.env["RAZORPAY_KEY_ID"];
        // Reuse an existing pending Razorpay order matching the exact amount and currency
        // so repeated clicks or tabs do not create competing order IDs.
        if (
            existingPayment?.status === "pending"
            && existingPayment.provider === "razorpay"
            && existingPayment.transactionId?.startsWith("order_")
            && toRazorpayAmount(existingPayment.amount) === amount
            && existingPayment.currency === currency
        ) {
            return {
                success: true,
                order: {
                    id: existingPayment.transactionId,
                    amount,
                    currency,
                    key,
                },
            };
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

        const normalizedAmount = (amount / 100).toFixed(2);
        const orderToReturn = await db.transaction(async (tx) => {
            const [lockedPayment] = await tx.select({
                id: payments.id,
                amount: payments.amount,
                currency: payments.currency,
                status: payments.status,
                provider: payments.provider,
                transactionId: payments.transactionId,
            })
                .from(payments)
                .where(eq(payments.submissionId, submissionId))
                .for("update")
                .limit(1);

            if (lockedPayment) {
                if (["paid", "verified", "waived"].includes(lockedPayment.status)) {
                    return { conflict: true as const };
                }

                // If a concurrent request already persisted a matching active order,
                // keep and return that order rather than overwriting it.
                if (
                    lockedPayment.status === "pending"
                    && lockedPayment.provider === "razorpay"
                    && lockedPayment.transactionId?.startsWith("order_")
                    && toRazorpayAmount(lockedPayment.amount) === amount
                    && lockedPayment.currency === currency
                ) {
                    return {
                        conflict: false as const,
                        orderId: lockedPayment.transactionId,
                        amount,
                        currency,
                    };
                }

                const updateResult = await tx.update(payments)
                    .set({
                        transactionId: order.id,
                        provider: "razorpay",
                        currency,
                        amount: normalizedAmount,
                        status: "pending",
                        paidAt: null,
                    })
                    .where(and(
                        eq(payments.id, lockedPayment.id),
                        inArray(payments.status, ["pending", "failed"]),
                    ));
                if (updateResult[0].affectedRows === 0) {
                    return { conflict: true as const };
                }
            } else {
                await tx.insert(payments).values({
                    submissionId,
                    amount: normalizedAmount,
                    currency,
                    status: "pending",
                    provider: "razorpay",
                    transactionId: order.id,
                });
            }

            return {
                conflict: false as const,
                orderId: order.id,
                amount: order.amount as number,
                currency: order.currency,
            };
        });

        if (orderToReturn.conflict) {
            return { success: false, error: "Payment status changed while creating checkout. Refresh and check the current payment status." };
        }

        return {
            success: true,
            order: {
                id: orderToReturn.orderId,
                amount: orderToReturn.amount,
                currency: orderToReturn.currency,
                key,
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

        const isRetryableOrder = canTransitionPaymentStatus(localPayment.status, "paid") &&
            localPayment.transactionId === razorpayOrderId &&
            (!localPayment.provider || localPayment.provider === "razorpay");
        const isAlreadyCaptured = localPayment.status === "paid" &&
            localPayment.provider === "razorpay" &&
            localPayment.transactionId === razorpayPaymentId;

        if (!isRetryableOrder && !isAlreadyCaptured) {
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
                !canTransitionPaymentStatus(lockedPayment.status, "paid") ||
                lockedPayment.transactionId !== razorpayOrderId ||
                (lockedPayment.provider && lockedPayment.provider !== "razorpay") ||
                toRazorpayAmount(lockedPayment.amount) !== providerPayment.amount ||
                lockedPayment.currency.toUpperCase() !== providerPayment.currency.toUpperCase()
            ) {
                throw new Error("Payment state changed during provider verification.");
            }

            const invoiceNum = "INV-" + new Date().getFullYear() + "-" + submissionId.toString().padStart(5, "0");
            const updateResult = await tx.update(payments)
                .set({
                    status: "paid",
                    provider: "razorpay",
                    transactionId: razorpayPaymentId,
                    paidAt: new Date(),
                    invoiceNumber: lockedPayment.invoiceNumber ?? invoiceNum,
                })
                .where(and(
                    eq(payments.id, lockedPayment.id),
                    inArray(payments.status, ["pending", "failed"]),
                    eq(payments.transactionId, razorpayOrderId),
                ));

            if (updateResult[0].affectedRows === 0) {
                throw new Error("Payment state changed during provider verification.");
            }

            await tx.insert(activityLogs).values({
                entityType: "payment",
                entityId: String(lockedPayment.id),
                action: "razorpay.payment_captured",
                performedBy: null,
                metadata: JSON.stringify({
                    provider: "razorpay",
                    orderId: razorpayOrderId,
                    paymentId: razorpayPaymentId,
                    previousStatus: lockedPayment.status,
                    amount: providerPayment.amount,
                    currency: providerPayment.currency,
                }),
            });

            const [submission] = await tx.select({
                correspondingAuthorId: submissions.correspondingAuthorId,
            })
                .from(submissions)
                .where(eq(submissions.id, submissionId))
                .limit(1);

            if (submission) {
                authorId = submission.correspondingAuthorId;
            }
            paymentChanged = true;
        });

        if (!paymentChanged) return { success: true };
        await notifyRazorpayPaymentSettled({
            submissionId,
            razorpayPaymentId,
            authorId,
        });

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

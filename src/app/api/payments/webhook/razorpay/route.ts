import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { activityLogs, payments, submissions } from "@/db/schema";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { purgeCacheTags } from "@/lib/cache-invalidation";
import { invalidateAuthorActionsCount } from "@/actions/notifications";
import { canTransitionPaymentStatus } from "@/lib/payment-policy";
import { notifyRazorpayPaymentSettled } from "@/lib/razorpay-settlement";
import {
    toRazorpayAmount,
    verifyRazorpayWebhookSignature,
} from "@/lib/razorpay-validation";

type RazorpayWebhookEntity = {
    id?: string;
    order_id?: string;
    status?: string;
    amount?: number;
    currency?: string;
    notes?: {
        submission_id?: string;
        paper_id?: string;
    };
};

type RazorpayWebhookPayload = {
    event?: string;
    payload?: {
        payment?: {
            entity?: RazorpayWebhookEntity;
        };
    };
};

/**
 * Razorpay server-to-server webhook endpoint for idempotent APC settlement
 * and failure recording if the client disconnects before calling verifyRazorpayPayment.
 */
export async function POST(req: Request) {
    const webhookSecret = process.env["RAZORPAY_WEBHOOK_SECRET"];
    if (!webhookSecret) {
        console.error("RAZORPAY_WEBHOOK_SECRET is not configured.");
        return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
    }

    const signature = req.headers.get("x-razorpay-signature") ?? "";
    const rawBody = await req.text();

    if (!verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    let body: RazorpayWebhookPayload;
    try {
        body = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
        return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const event = body.event;
    if (!event || !["payment.captured", "order.paid", "payment.failed"].includes(event)) {
        return NextResponse.json({ received: true, ignored: true });
    }

    const paymentEntity = body.payload?.payment?.entity;
    const paymentId = paymentEntity?.id;
    const orderId = paymentEntity?.order_id;
    if (!paymentId || !orderId) {
        return NextResponse.json({ received: true, ignored: true });
    }

    try {
        let updatedSubmissionId: number | null = null;
        let paymentCaptured = false;
        let orderNotYetPersisted = false;
        let authorId: string | null = null;

        await db.transaction(async (tx) => {
            const [lockedPayment] = await tx.select({
                id: payments.id,
                submissionId: payments.submissionId,
                amount: payments.amount,
                currency: payments.currency,
                status: payments.status,
                provider: payments.provider,
                transactionId: payments.transactionId,
                invoiceNumber: payments.invoiceNumber,
            })
                .from(payments)
                .where(eq(payments.transactionId, orderId))
                .for("update")
                .limit(1);

            if (!lockedPayment) {
                // If a capture arrives before the local order row is committed, signal retry
                // instead of acknowledging and dropping the settlement event.
                if (event === "payment.captured" || event === "order.paid") {
                    orderNotYetPersisted = true;
                }
                return;
            }
            if (lockedPayment.provider && lockedPayment.provider !== "razorpay") {
                return;
            }

            if (event === "payment.failed") {
                if (lockedPayment.status !== "pending") return;

                await tx.update(payments)
                    .set({ status: "failed" })
                    .where(and(
                        eq(payments.id, lockedPayment.id),
                        eq(payments.status, "pending"),
                    ));

                await tx.insert(activityLogs).values({
                    entityType: "payment",
                    entityId: String(lockedPayment.id),
                    action: "razorpay.webhook_payment_failed",
                    performedBy: null,
                    metadata: JSON.stringify({
                        provider: "razorpay",
                        event,
                        orderId,
                        paymentId,
                    }),
                });
                updatedSubmissionId = lockedPayment.submissionId;
                return;
            }

            // payment.captured / order.paid
            // Allow both pending and failed so a successful retry on the same Razorpay order is never lost.
            if (lockedPayment.status === "paid" || lockedPayment.status === "verified" || lockedPayment.status === "waived") {
                return;
            }
            if (!canTransitionPaymentStatus(lockedPayment.status, "paid")) {
                return;
            }

            const expectedAmount = toRazorpayAmount(lockedPayment.amount);
            const actualAmount = typeof paymentEntity.amount === "number" ? paymentEntity.amount : NaN;
            if (
                expectedAmount === null
                || !Number.isSafeInteger(actualAmount)
                || actualAmount !== expectedAmount
                || !paymentEntity.currency
                || paymentEntity.currency.toUpperCase() !== lockedPayment.currency.toUpperCase()
            ) {
                console.error("Razorpay webhook amount/currency mismatch", {
                    paymentRecordId: lockedPayment.id,
                    orderId,
                    paymentId,
                    expectedAmount,
                    actualAmount,
                });
                return;
            }

            const invoiceNum = "INV-" + new Date().getFullYear() + "-" + lockedPayment.submissionId.toString().padStart(5, "0");
            const updateResult = await tx.update(payments)
                .set({
                    status: "paid",
                    provider: "razorpay",
                    transactionId: paymentId,
                    paidAt: new Date(),
                    invoiceNumber: lockedPayment.invoiceNumber ?? invoiceNum,
                })
                .where(and(
                    eq(payments.id, lockedPayment.id),
                    inArray(payments.status, ["pending", "failed"]),
                    eq(payments.transactionId, orderId),
                ));

            if (updateResult[0].affectedRows === 0) {
                return;
            }

            await tx.insert(activityLogs).values({
                entityType: "payment",
                entityId: String(lockedPayment.id),
                action: "razorpay.webhook_payment_captured",
                performedBy: null,
                metadata: JSON.stringify({
                    provider: "razorpay",
                    event,
                    orderId,
                    paymentId,
                    previousStatus: lockedPayment.status,
                    amount: actualAmount,
                    currency: paymentEntity.currency,
                }),
            });

            const [submission] = await tx.select({
                correspondingAuthorId: submissions.correspondingAuthorId,
            })
                .from(submissions)
                .where(eq(submissions.id, lockedPayment.submissionId))
                .limit(1);

            if (submission) {
                authorId = submission.correspondingAuthorId;
            }
            updatedSubmissionId = lockedPayment.submissionId;
            paymentCaptured = true;
        });

        if (orderNotYetPersisted) {
            console.warn("Razorpay capture webhook arrived before matching order record existed", {
                event,
                orderId,
                paymentId,
            });
            return NextResponse.json({ error: "Payment order not yet recorded" }, { status: 503 });
        }

        if (updatedSubmissionId !== null) {
            if (paymentCaptured) {
                await notifyRazorpayPaymentSettled({
                    submissionId: updatedSubmissionId,
                    razorpayPaymentId: paymentId,
                    authorId,
                });
            } else {
                if (authorId) await invalidateAuthorActionsCount(authorId);
                purgeCacheTags(CACHE_TAGS.SUBMISSION(updatedSubmissionId), CACHE_TAGS.SUBMISSIONS);
                revalidatePath("/track");
                revalidatePath("/admin");
                revalidatePath("/admin/payments");
                revalidatePath("/admin/submissions");
                revalidatePath("/admin/submissions/" + updatedSubmissionId);
            }
        }

        return NextResponse.json({ received: true });
    } catch (error) {
        console.error("Razorpay webhook processing error:", error);
        return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
    }
}

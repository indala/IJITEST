import "server-only";

import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
    payments,
    submissions,
    submissionVersions,
    userProfiles,
    users,
} from "@/db/schema";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { purgeCacheTags } from "@/lib/cache-invalidation";
import { invalidateAuthorActionsCount } from "@/actions/notifications";
import { createNotification } from "@/lib/notification-service";
import { emailTemplates, sendEmail } from "@/lib/mail";
import { sendPaymentReceiptEmail } from "@/lib/payment-receipt";

export interface RazorpaySettlementNotificationParams {
    submissionId: number;
    razorpayPaymentId: string;
    authorId: string | null;
}

/**
 * Runs post-settlement side effects (in-app notification, author confirmation email,
 * tax receipt email, admin alert email, and cache invalidation) from whichever path
 * won the atomic pending/failed -> paid database transition.
 *
 * Each step is isolated so a failure in one never prevents the others from running,
 * and errors are logged so transient notification failures never fail settlement.
 * Note: This is best-effort post-commit delivery; durable retries require an outbox table.
 */
export async function notifyRazorpayPaymentSettled({
    submissionId,
    razorpayPaymentId,
    authorId,
}: RazorpaySettlementNotificationParams): Promise<void> {
    if (authorId) {
        try {
            await invalidateAuthorActionsCount(authorId);
        } catch (error) {
            console.error("Failed to invalidate author actions count after Razorpay settlement:", error);
        }
    }

    let sub: {
        authorName: string;
        authorEmail: string;
        title: string;
        paperId: string;
    } | undefined;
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
        sub = subData[0];
    } catch (error) {
        console.error("Failed to load submission details for Razorpay settlement notifications:", error);
    }

    if (sub) {
        if (authorId) {
            try {
                await createNotification({
                    userId: authorId,
                    createdByUserId: authorId,
                    type: "payment_verified",
                    priority: "high",
                    message: "Payment successful and verified for manuscript " + sub.paperId + ". Your payment is recorded; archive authorization remains a separate editorial step.",
                    actionLink: "/author/submissions/" + submissionId,
                    metadata: { submissionId, paperId: sub.paperId },
                });
            } catch (error) {
                console.error("Failed to create Razorpay settlement in-app notification:", error);
            }
        }

        try {
            const template = await emailTemplates.paymentVerified(
                sub.authorName,
                sub.title,
                sub.paperId,
            );
            await sendEmail({ to: sub.authorEmail, subject: template.subject, html: template.html });
        } catch (error) {
            console.error("Payment confirmation email failed:", error);
        }

        let payRow: { id: number; amount: string; currency: string } | undefined;
        try {
            const rows = await db.select({
                id: payments.id,
                amount: payments.amount,
                currency: payments.currency,
            })
                .from(payments)
                .where(eq(payments.submissionId, submissionId))
                .limit(1);
            payRow = rows[0];
        } catch (error) {
            console.error("Failed to load payment record for Razorpay settlement emails:", error);
        }

        if (payRow?.id) {
            try {
                await sendPaymentReceiptEmail(payRow.id);
            } catch (error) {
                console.error("Automatic Razorpay invoice receipt email failed:", error);
            }
        }

        try {
            const staff = await db.select({ email: users.email })
                .from(users)
                .where(eq(users.role, "admin"));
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
        } catch (error) {
            console.error("Failed to send admin Razorpay payment alert:", error);
        }
    }

    purgeCacheTags(CACHE_TAGS.SUBMISSION(submissionId), CACHE_TAGS.SUBMISSIONS);
    revalidatePath("/track");
    revalidatePath("/admin");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/submissions");
    revalidatePath("/admin/submissions/" + submissionId);
    revalidatePath("/reviewer");
    revalidatePath("/editor");
}

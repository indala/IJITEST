import "server-only";

import { db } from "@/lib/db";
import { payments, submissions, submissionVersions, userProfiles, users } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { generateInvoicePdf } from "@/lib/invoice-generator";
import { sendEmailWithRetry } from "@/lib/mail";
import { actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import { canIssuePaymentReceipt } from "@/lib/payment-policy";

/** Internal receipt dispatch for verified provider callbacks and authorized server actions. */
export async function sendPaymentReceiptEmail(paymentId: number): Promise<ActionResponse> {
    try {
        const [row] = await db.select({
            payment: payments,
            submission: submissions,
            authorProfile: userProfiles,
            authorUser: users,
        })
            .from(payments)
            .innerJoin(submissions, eq(payments.submissionId, submissions.id))
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
            .where(eq(payments.id, paymentId))
            .limit(1);

        if (!row?.payment) return { success: false, error: "Invoice not found" };
        if (!canIssuePaymentReceipt(row.payment.status)) {
            return { success: false, error: "Receipt is only available for completed payments" };
        }

        const [version] = await db.select({ title: submissionVersions.title })
            .from(submissionVersions)
            .where(eq(submissionVersions.submissionId, row.submission.id))
            .orderBy(desc(submissionVersions.versionNumber))
            .limit(1);

        const invoiceNumber = row.payment.invoiceNumber ||
            `INV-${new Date(row.payment.paidAt || row.payment.createdAt || new Date()).getFullYear()}-${String(row.payment.id).padStart(4, "0")}`;
        const pdfBytes = await generateInvoicePdf({
            invoiceNumber,
            date: row.payment.paidAt || row.payment.createdAt || new Date(),
            paperId: row.submission.paperId,
            paperTitle: version?.title || "Research Manuscript",
            authorName: row.authorProfile?.fullName || row.authorUser.email,
            authorEmail: row.authorUser.email,
            authorInstitution: row.authorProfile?.institute || undefined,
            amount: row.payment.amount,
            currency: row.payment.currency || "INR",
            transactionId: row.payment.transactionId,
            paymentMethod: row.payment.provider ? `${row.payment.provider} Gateway` : "Manual Payment",
        });

        const delivery = await sendEmailWithRetry({
            to: row.authorUser.email,
            subject: `Tax Invoice & APC Receipt - ${row.submission.paperId}`,
            html: `<p>Dear ${row.authorProfile?.fullName || "Author"},</p>
<p>Please find attached your official Tax Invoice and Article Processing Charge (APC) receipt for manuscript <strong>${row.submission.paperId}</strong>.</p>
<p>Invoice No: <strong>${invoiceNumber}</strong></p>
<p>If you have any questions, please contact us at <a href="mailto:support@ijitest.org">support@ijitest.org</a>.</p>
<p>Best regards,<br/>IJITEST Editorial Office</p>`,
            attachments: [{
                filename: `APC_Receipt_${row.submission.paperId}.pdf`,
                content: Buffer.from(pdfBytes),
                contentType: "application/pdf",
            }],
        }, `receipt-email-payment-${paymentId}`);

        if (!delivery.success) {
            return { success: false, error: "Receipt was generated, but the email could not be sent. Please retry after checking SMTP configuration." };
        }

        return actionSuccess(undefined, "Receipt email accepted by the mail server");
    } catch (error) {
        console.error("Payment receipt dispatch failed:", error);
        return serverError(error, "send receipt email");
    }
}

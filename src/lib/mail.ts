import 'server-only'
import nodemailer from 'nodemailer';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import type { StaffRole } from '@/db/types';


interface SmtpErrorInfo {
    code?: string;
    response?: string;
}

const allowInsecureTls = process.env["SMTP_ALLOW_INSECURE_TLS"] === 'true';
const smtpPort = Number.parseInt(process.env["SMTP_PORT"] || '465', 10);

const transporter = nodemailer.createTransport({
    host: process.env["SMTP_HOST"],
    port: smtpPort,
    secure: smtpPort === 465, // Implicit TLS on 465; STARTTLS negotiation on other ports
    auth: {
        user: process.env["SMTP_USER"],
        pass: process.env["SMTP_PASS"],
    },
    tls: {
        // Keep certificate validation enabled by default.
        // Set SMTP_ALLOW_INSECURE_TLS=true only for controlled local troubleshooting.
        rejectUnauthorized: !allowInsecureTls
    }
});

type EmailSendResult =
    | { success: true; messageId: string }
    | { success: false; error: string };

interface SendEmailProps {
    to: string;
    subject: string;
    text?: string;
    html?: string;
    attachments?: Array<{
        filename: string;
        path?: string;
        content?: string | Buffer;
        contentType?: string;
    }>;
    headers?: Record<string, string>;
}

export async function sendEmail({ to, subject, text, html, attachments, headers }: SendEmailProps): Promise<EmailSendResult> {
    try {
        const info = await transporter.sendMail({
            from: `"${process.env["EMAIL_FROM_NAME"] || 'IJITEST Editor'}" <${process.env["EMAIL_FROM"]}>`,
            to,
            subject,
            text,
            html: html ? sanitizeEmailHtml(html) : undefined,
            attachments,
            headers,
        });

        const recipientAccepted = Array.isArray(info.accepted) &&
            info.accepted.some((recipient) => recipient.toLowerCase() === to.toLowerCase());
        if (!recipientAccepted) {
            console.error("SMTP server did not accept the recipient:", to, info.rejected);
            return { success: false, error: "The mail server did not accept the recipient address." };
        }

        console.log("Message accepted by SMTP server: %s", info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error("--- SMTP Error Diagnosis ---");
        if (error && typeof error === 'object') {
            const err = error as SmtpErrorInfo;
            console.error("Error Code:", err.code);
            console.error("SMTP Response:", err.response);
        } else {
            console.error("Error:", error);
        }
        console.error("---------------------------");
        return { success: false, error: "Failed to send email. Please try again later." };
    }
}

/**
 * Send an email with automatic retry (up to 3 attempts, exponential backoff).
 * Returns the final SMTP acceptance result so callers can report failures accurately.
 * Callers that intentionally run in the background may ignore the returned result.
 */
export async function sendEmailWithRetry(props: SendEmailProps, context?: string): Promise<EmailSendResult> {
    const label = context ? "[" + context + "]" : "";
    let lastError = "Failed to send email. Please try again later.";

    for (let attempt = 1; attempt <= 3; attempt++) {
        const result = await sendEmail(props);
        if (result.success) return result;
        lastError = result.error;

        if (attempt < 3) {
            const delay = Math.min(1000 * Math.pow(2, attempt - 1), 4000);
            console.warn("[Email Retry " + label + "] attempt " + attempt + "/3 failed, retrying in " + delay + "ms");
            await new Promise(r => setTimeout(r, delay));
        } else {
            console.error("[Email permanently failed]", label, result.error);
        }
    }

    return { success: false, error: lastError };
}

import {
    JOURNAL_EMAIL_CONFIG,
    mailLayout,
    formatEmailBodyToHtml,
    renderBrandedEmail,
    emailManuscriptCard,
    escapeHtml,
    sanitizeEmailHref,
} from './email-layout';

export {
    JOURNAL_EMAIL_CONFIG,
    mailLayout,
    formatEmailBodyToHtml,
    renderBrandedEmail,
    emailManuscriptCard,
};

import { getCompiledEmailTemplate } from './email-templates-core';

// Helper templates (Database-driven via email-templates-core)
export const emailTemplates = {
    submissionReceived: async (authorName: string, paperTitle: string, paperId: string, setupUrl?: string) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        return getCompiledEmailTemplate("SUBMISSION_ACK", {
            authorName,
            paperTitle,
            paperId,
            trackUrl: setupUrl || `${baseUrl}/track`,
        }, setupUrl ? { text: 'Activate Author Account', url: setupUrl } : { text: 'Track Manuscript Status', url: `${baseUrl}/track` });
    },

    statusUpdate: async (authorName: string, paperTitle: string, status: string, paperId: string, isFree: boolean = false, _authorEmail?: string, paymentToken?: string) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const isAccepted = status === 'accepted';
        const key = isAccepted ? "DECISION_ACCEPT" : status === 'rejected' ? "DECISION_REJECT" : "SUBMISSION_ACK";
        const paymentUrl = paymentToken
            ? `${baseUrl}/payment/${encodeURIComponent(paperId)}?token=${encodeURIComponent(paymentToken)}`
            : `${baseUrl}/payment/${encodeURIComponent(paperId)}`;
        return getCompiledEmailTemplate(key, {
            authorName,
            paperTitle,
            paperId,
            actionUrl: isAccepted && !isFree ? paymentUrl : `${baseUrl}/author`,
            editorialFeedback: `Status updated to ${status.toUpperCase()}.`,
        }, {
            text: isAccepted && !isFree ? 'Finalize & Publish' : 'Access Author Dashboard',
            url: isAccepted && !isFree ? paymentUrl : `${baseUrl}/author`
        });
    },

    reviewAssignment: async (reviewerName: string, paperTitle: string, deadline: string, paperId: string, setupUrl?: string, invitationToken?: string) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const formattedDeadline = new Date(deadline).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
        const targetUrl = setupUrl || (invitationToken ? `${baseUrl}/review/invitation/${invitationToken}` : `${baseUrl}/reviewer`);
        return getCompiledEmailTemplate("REVIEW_INVITATION", {
            reviewerName,
            paperTitle,
            paperId,
            reviewDeadline: formattedDeadline,
            portalUrl: targetUrl,
        }, setupUrl ? { text: 'Activate Reviewer Account', url: setupUrl } : { text: 'Review Manuscript & Respond', url: targetUrl });
    },

    manuscriptAcceptance: async (authorName: string, paperTitle: string, paperId: string) => {
        const authorPortalUrl = `${process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org'}/author`;
        return getCompiledEmailTemplate("DECISION_ACCEPT", {
            authorName,
            paperTitle,
            paperId,
            actionUrl: authorPortalUrl,
        }, {
            text: 'Access Author Dashboard',
            url: authorPortalUrl,
        });
    },

    manuscriptRejection: async (authorName: string, paperTitle: string, paperId: string, feedback: string) => {
        return getCompiledEmailTemplate("DECISION_REJECT", {
            authorName,
            paperTitle,
            paperId,
            editorialFeedback: feedback || 'The submission did not sufficiently fulfill the technical requirements in its current form.',
        });
    },

    reviewCompleted: async (editorName: string, reviewerName: string, paperTitle: string, paperId: string, recommendation: string, subId?: number | string) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const evalUrl = subId ? `${baseUrl}/admin/submissions/${subId}` : `${baseUrl}/admin/submissions`;
        return getCompiledEmailTemplate("REVIEW_COMPLETED", {
            editorName: editorName || 'Editor',
            reviewerName,
            paperTitle,
            paperId,
            recommendation,
            evaluationUrl: evalUrl,
        }, {
            text: 'Evaluate Review Report & Scores',
            url: evalUrl
        });
    },

    paymentVerified: async (authorName: string, paperTitle: string, paperId: string) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        return getCompiledEmailTemplate("PAYMENT_VERIFIED", {
            authorName,
            paperTitle,
            paperId,
        }, {
            text: 'View Author Dashboard',
            url: `${baseUrl}/author`
        });
    },

    manuscriptPublished: async (authorName: string, paperTitle: string, paperId: string, volume: number, issue: number, year: number) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const articleUrl = `${baseUrl}/archives/volume${volume}/issue${issue}/${paperId}`;
        const certificateUrl = `${baseUrl}/api/certificate/${paperId}`;
        return getCompiledEmailTemplate("PAPER_PUBLISHED", {
            authorName,
            paperTitle,
            paperId,
            volumeNumber: volume,
            issueNumber: issue,
            year,
            articleUrl,
            certificateUrl,
        }, {
            text: 'View Official Publication',
            url: articleUrl
        });
    },

    resubmissionRequest: async (authorName: string, paperTitle: string, paperId: string, comments?: string, subId?: number) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const resubmitLink = subId ? `${baseUrl}/author/submissions/${subId}/resubmit` : `${baseUrl}/author/submissions`;
        return getCompiledEmailTemplate("REVISION_REQUEST", {
            authorName,
            paperTitle,
            paperId,
            comments: comments || 'Please address the detailed reviewer comments available in the portal.',
            resubmitUrl: resubmitLink,
        }, {
            text: 'Submit Revised Manuscript',
            url: resubmitLink
        });
    },

    resubmissionReceived: async (authorName: string, paperTitle: string, paperId: string, subId: number, role: StaffRole = 'admin') => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const dashboardLink = role === 'admin' ? `${baseUrl}/admin/submissions/${subId}` : `${baseUrl}/editor/submissions/${subId}`;
        return getCompiledEmailTemplate("REVISION_RECEIVED", {
            authorName,
            paperTitle,
            paperId,
            dashboardUrl: dashboardLink,
        }, {
            text: 'Review Revised Submission',
            url: dashboardLink
        });
    },

    boardInvitation: async (name: string, role: string, setupUrl: string) => {
        const formattedRole = role.charAt(0).toUpperCase() + role.slice(1);
        return getCompiledEmailTemplate("BOARD_INVITATION", {
            name,
            role: formattedRole,
            setupUrl,
        }, {
            text: 'Secure My Account & Set Password',
            url: setupUrl
        });
    },

    boardRejection: async (name: string, role: string, reason: string) => {
        const formattedRole = role.charAt(0).toUpperCase() + role.slice(1);
        return getCompiledEmailTemplate("BOARD_REJECTION", {
            name,
            role: formattedRole,
            reason,
        });
    },

    boardApplicationReceipt: async (name: string, role: string) => {
        const formattedRole = role.charAt(0).toUpperCase() + role.slice(1);
        return getCompiledEmailTemplate("BOARD_APP_RECEIPT", {
            name,
            role: formattedRole,
        });
    },

    passwordReset: async (name: string, resetUrl: string) => {
        return getCompiledEmailTemplate("PASSWORD_RESET", {
            name,
            resetUrl,
        }, {
            text: 'Create New Password',
            url: resetUrl
        });
    },

    contactReply: async (name: string, originalSubject: string, replyContent: string, originalMessage: string, date?: string) => {
        return getCompiledEmailTemplate("CONTACT_REPLY", {
            name,
            originalSubject: originalSubject || 'Your Inquiry',
            replyContent,
            originalMessage,
            date: date || new Date().toLocaleDateString(),
        });
    },

    contactReceipt: async (name: string, subject: string) => {
        return getCompiledEmailTemplate("CONTACT_RECEIPT", {
            name,
            subject: subject || 'General Inquiry',
        });
    },

    coAuthorNotification: async (name: string, paperTitle: string, correspondingAuthor: string, paperId: string) => {
        return getCompiledEmailTemplate("CO_AUTHOR_NOTIFICATION", {
            name,
            paperTitle,
            correspondingAuthor,
            paperId,
        });
    },

    staffNotification: async (staffName: string, title: string, details: string, actionUrl: string) => {
        return getCompiledEmailTemplate("STAFF_NOTIFICATION", {
            staffName,
            title,
            details,
            actionUrl,
        }, {
            text: 'View Submission & Details',
            url: actionUrl
        });
    },

    adminNotification: async (title: string, details: string, actionUrl?: string) => {
        return getCompiledEmailTemplate("ADMIN_NOTIFICATION", {
            title,
            details,
            actionUrl: actionUrl || '',
        }, actionUrl ? {
            text: 'Review in Admin Panel',
            url: actionUrl
        } : undefined);
    },

    copyrightSubmitted: async (authorName: string, paperTitle: string, paperId: string, subId: number) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const subUrl = `${baseUrl}/admin/submissions/${subId}`;
        return getCompiledEmailTemplate("COPYRIGHT_SUBMITTED", {
            authorName,
            paperTitle,
            paperId,
            submissionUrl: subUrl,
        }, {
            text: 'Review Submission Details',
            url: subUrl
        });
    },

    reviewDeadlineReminder: async (reviewerName: string, paperTitle: string, paperId: string, daysRemaining: number, deadline: string | Date) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const formattedDeadline = new Date(deadline).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
        let timeText = `is due in ${daysRemaining} days`;
        if (daysRemaining === 0) timeText = "is due TODAY";
        else if (daysRemaining < 0) timeText = `is OVERDUE by ${Math.abs(daysRemaining)} days`;

        return getCompiledEmailTemplate("REVIEW_DEADLINE_REMINDER", {
            reviewerName,
            paperTitle,
            paperId,
            deadline: formattedDeadline,
            timeText,
            portalUrl: `${baseUrl}/reviewer`,
        }, {
            text: 'Access Reviewer Dashboard',
            url: `${baseUrl}/reviewer`
        });
    },

    reviewOverdueEscalation: async (editorName: string, reviewerName: string, paperTitle: string, paperId: string, daysOverdue: number, deadline: string | Date) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const formattedDeadline = new Date(deadline).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
        const dashUrl = `${baseUrl}/admin/submissions/${paperId}`;
        return getCompiledEmailTemplate("REVIEW_OVERDUE_ESCALATION", {
            editorName,
            reviewerName,
            paperTitle,
            paperId,
            daysOverdue,
            deadline: formattedDeadline,
            dashboardUrl: dashUrl,
        }, {
            text: 'Manage Submission in Admin Panel',
            url: dashUrl
        });
    },

    newSubmissionEditorAlert: async (editorName: string, paperTitle: string, paperId: string, authorName: string, submissionDate: string, dashboardUrl: string) => {
        return getCompiledEmailTemplate("NEW_SUBMISSION_EDITOR_ALERT", {
            editorName: editorName || 'Editor',
            paperTitle,
            paperId,
            authorName,
            submissionDate,
            dashboardUrl,
        }, {
            text: 'Access Submission Workspace',
            url: dashboardUrl
        });
    },

    boardApplicationAlert: async (applicantName: string, applicantEmail: string, role: string, adminUrl: string) => {
        const formattedRole = role.charAt(0).toUpperCase() + role.slice(1);
        return getCompiledEmailTemplate("BOARD_APPLICATION_ALERT", {
            applicantName,
            applicantEmail,
            role: formattedRole,
            adminUrl,
        }, {
            text: 'Review Candidate Dossier',
            url: adminUrl
        });
    },

    contactInquiryAlert: async (visitorName: string, visitorEmail: string, subject: string, message: string, inquiryUrl: string) => {
        return getCompiledEmailTemplate("CONTACT_INQUIRY_ALERT", {
            visitorName,
            visitorEmail,
            subject: subject || 'General Inquiry',
            message,
            inquiryUrl,
        }, {
            text: 'Reply via Admin Portal',
            url: inquiryUrl
        });
    },

    paymentReceivedAlert: async (paperTitle: string, paperId: string, authorName: string, amount: string | number, currency: string, transactionId: string, subId: number) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const dashUrl = `${baseUrl}/admin/submissions/${subId}`;
        return getCompiledEmailTemplate("PAYMENT_RECEIVED_ALERT", {
            paperTitle,
            paperId,
            authorName,
            amount: String(amount),
            currency,
            transactionId,
            dashboardUrl: dashUrl,
        }, {
            text: 'Schedule for Issue & Typesetting',
            url: dashUrl
        });
    },

    galleyProofRequest: async (authorName: string, paperTitle: string, paperId: string, proofUrl: string) => {
        return getCompiledEmailTemplate("GALLEY_PROOF_REQUEST", {
            authorName,
            paperTitle,
            paperId,
            proofUrl,
        }, {
            text: 'Inspect Galley Proof (PDF)',
            url: proofUrl
        });
    },

    galleyProofResponseAlert: async (authorName: string, paperTitle: string, paperId: string, approved: boolean, correctionNotes: string = '', subId: number) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const dashUrl = `${baseUrl}/admin/submissions/${subId}`;
        const statusText = approved ? 'APPROVED' : 'CORRECTIONS REQUESTED';
        return getCompiledEmailTemplate("GALLEY_PROOF_RESPONSE_ALERT", {
            authorName,
            paperTitle,
            paperId,
            statusText,
            correctionNotes: correctionNotes || (approved ? 'Author approved typeset proof without changes.' : 'No notes provided.'),
            dashboardUrl: dashUrl,
        }, {
            text: 'Inspect Submission in Editorial Desk',
            url: dashUrl
        });
    },

    paymentRequestReminder: async (
        authorName: string,
        paperTitle: string,
        paperId: string,
        amount: string | number,
        currency: string,
        _authorEmail: string,
        isResend: boolean = false,
        paymentToken?: string
    ) => {
        const baseUrl = process.env["NEXT_PUBLIC_APP_URL"] || 'https://ijitest.org';
        const paymentUrl = paymentToken
            ? `${baseUrl}/payment/${encodeURIComponent(paperId)}?token=${encodeURIComponent(paymentToken)}`
            : `${baseUrl}/payment/${encodeURIComponent(paperId)}`;
        const safePaymentHref = sanitizeEmailHref(paymentUrl);
        const currencySymbol = currency === 'INR' ? '₹' : (currency === 'USD' ? '$' : `${currency} `);
        const formattedAmount = `${currencySymbol}${amount}`;

        const html = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.6; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
    <div style="border-bottom: 2px solid #0f766e; padding-bottom: 12px; margin-bottom: 20px;">
        <span style="font-size: 12px; font-weight: bold; color: ${isResend ? '#d97706' : '#0f766e'}; text-transform: uppercase; letter-spacing: 0.5px;">
            ${isResend ? '⚠️ Payment Request Reminder' : 'Official Publication Notice'}
        </span>
        <h2 style="color: #0f172a; margin: 6px 0 0 0; font-size: 20px;">
            Article Processing Charge (APC) Request
        </h2>
    </div>
    
    <p>Dear <strong>${escapeHtml(authorName)}</strong>,</p>
    <p>
        ${isResend 
            ? `This is an official reminder regarding the pending Article Processing Charge (APC) for your accepted manuscript:` 
            : `We are pleased to confirm that your manuscript has been formally accepted for publication in IJITEST. Please complete the standardized Article Processing Charge (APC) to clear your paper for volume scheduling:`}
    </p>

    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid ${isResend ? '#d97706' : '#0f766e'}; padding: 16px; margin: 20px 0; border-radius: 6px;">
        <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Manuscript ID:</strong> <span style="font-family: monospace; color: #0f766e; font-weight: bold;">${escapeHtml(paperId)}</span></p>
        <p style="margin: 0 0 8px 0; font-size: 14px;"><strong>Title:</strong> ${escapeHtml(paperTitle)}</p>
        <p style="margin: 0; font-size: 15px; font-weight: bold; color: #0f172a;">
            <strong>Total Amount Due:</strong> ${escapeHtml(formattedAmount)} (${escapeHtml(currency)})
        </p>
    </div>

    <p style="margin: 24px 0 16px 0;">
        Click the button below to complete your payment directly via UPI, Cards, NetBanking, or PayPal:
    </p>

    <div style="text-align: center; margin: 24px 0;">
        <a href="${safePaymentHref}" style="background-color: #0f766e; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 15px; display: inline-block;">
            Complete APC Payment &rarr;
        </a>
    </div>

    <p style="font-size: 12px; color: #64748b; margin-top: 24px; word-break: break-all;">
        Or access directly via this secure authenticated link:<br/>
        <a href="${safePaymentHref}" style="color: #0284c7;">${escapeHtml(paymentUrl)}</a>
    </p>

    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
    <p style="font-size: 12px; color: #94a3b8; margin: 0;">
        International Journal of Innovative Trends in Engineering Science and Technology (IJITEST)<br/>
        For billing questions or assistance: <a href="mailto:support@ijitest.org" style="color: #64748b;">support@ijitest.org</a>
    </p>
</div>
        `;

        return {
            subject: `${isResend ? '[REMINDER] ' : ''}[IJITEST] APC Payment Request: ${paperId}`,
            html,
            paymentUrl,
        };
    }
};

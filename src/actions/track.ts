"use server";
import "server-only";

import { db } from "@/lib/db";
import {
    submissions,
    reviews,
    reviewAssignments,
    submissionVersions,
    userProfiles,
    users,
    payments,
} from "@/db/schema";
import { eq, and, min, desc } from "drizzle-orm";
import { type ActionResponse, type TrackedManuscript } from "@/db/types";
import { checkRateLimit } from "@/lib/rate-limit";
import { getServerSession } from "@/lib/auth";
import { sendEmail } from "@/lib/mail";
import { escapeHtml } from "@/lib/email-layout";
import {
    consumeTrackingVerification,
    issueTrackingVerification,
    normalizePaperId,
    normalizeTrackingEmail,
} from "@/lib/tracking-verification";

/**
 * Issue a short-lived, single-use verification code to the registered corresponding author's email.
 * Returns a generic success response even when no matching submission exists to prevent enumeration.
 */
export async function requestTrackingVerification(
    paperId: string,
    authorEmail: string,
): Promise<ActionResponse<{ sent: boolean }>> {
    try {
        const cleanPaperId = normalizePaperId(paperId);
        const cleanEmail = normalizeTrackingEmail(authorEmail);

        if (!cleanPaperId || !cleanEmail) {
            return {
                success: false,
                error: "Manuscript ID and Corresponding Author Email are both required.",
            };
        }

        const rate = await checkRateLimit({
            key: `track_req:${cleanPaperId}:${cleanEmail}`,
            max: 5,
            windowMs: 60_000,
        });
        if (!rate.allowed) {
            return {
                success: false,
                error: `Too many verification requests. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
            };
        }

        const [manuscriptRow] = await db
            .select({
                paperId: submissions.paperId,
                authorEmail: users.email,
                authorName: userProfiles.fullName,
            })
            .from(submissions)
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .leftJoin(userProfiles, eq(submissions.correspondingAuthorId, userProfiles.userId))
            .where(eq(submissions.paperId, cleanPaperId))
            .limit(1);

        if (
            manuscriptRow &&
            normalizeTrackingEmail(manuscriptRow.authorEmail) === cleanEmail
        ) {
            const { code } = await issueTrackingVerification(manuscriptRow.paperId, cleanEmail);
            try {
                await sendEmail({
                    to: manuscriptRow.authorEmail,
                    subject: `[IJITEST] Manuscript Tracking Verification Code (${manuscriptRow.paperId})`,
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                            <h2 style="color: #1e3a8a; margin-top: 0;">Manuscript Tracking Verification</h2>
                            <p>Dear ${escapeHtml(manuscriptRow.authorName || "Author")},</p>
                            <p>Use the verification code below to view the status of manuscript <strong>${escapeHtml(manuscriptRow.paperId)}</strong>. This code expires in 15 minutes and can be used once.</p>
                            <div style="margin: 20px 0; padding: 14px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 6px; font-family: monospace;">
                                ${code}
                            </div>
                            <p style="font-size: 12px; color: #64748b;">If you did not request this code, you can safely ignore this email.</p>
                        </div>
                    `,
                });
            } catch (mailError) {
                console.error("Failed to send tracking verification email:", mailError);
            }
        }

        return { success: true, data: { sent: true } };
    } catch (error) {
        console.error("Request Tracking Verification Error:", error);
        return {
            success: false,
            error: "Unable to process verification request. Please try again later.",
        };
    }
}

/**
 * Retrieve minimal manuscript tracking status after verifying ownership via:
 * - an authenticated session (owning corresponding author or admin/editor), OR
 * - a matching registered author email + single-use email verification code.
 */
export async function trackManuscript(
    paperId: string,
    authorEmail: string,
    verificationCode?: string,
): Promise<ActionResponse<{ manuscript: TrackedManuscript }>> {
    try {
        const cleanPaperId = normalizePaperId(paperId);
        const cleanEmail = normalizeTrackingEmail(authorEmail);

        const rate = await checkRateLimit({
            key: `track:${cleanPaperId || "missing"}:${cleanEmail || "missing"}`,
            max: 12,
            windowMs: 60_000,
        });
        if (!rate.allowed) {
            return {
                success: false,
                error: `Too many tracking requests. Please wait ${rate.retryAfterSeconds} seconds and try again.`,
            };
        }

        if (!cleanPaperId) {
            return { success: false, error: "Manuscript ID is required." };
        }

        const session = await getServerSession();
        const isStaff =
            session?.user?.role === "admin" || session?.user?.role === "editor";

        if (!cleanEmail && !session?.user) {
            return {
                success: false,
                error: "Corresponding author email and verification code are required.",
            };
        }

        const result = await db
            .select({
                id: submissions.id,
                paperId: submissions.paperId,
                status: submissions.status,
                submittedAt: submissions.submittedAt,
                updatedAt: submissions.updatedAt,
                correspondingAuthorId: submissions.correspondingAuthorId,
                title: submissionVersions.title,
                authorName: userProfiles.fullName,
                authorEmail: users.email,
            })
            .from(submissions)
            .innerJoin(submissionVersions, eq(submissions.id, submissionVersions.submissionId))
            .innerJoin(userProfiles, eq(submissions.correspondingAuthorId, userProfiles.userId))
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .where(eq(submissions.paperId, cleanPaperId))
            .orderBy(desc(submissionVersions.versionNumber))
            .limit(1);

        const manuscriptRow = result[0];

        if (!manuscriptRow) {
            return {
                success: false,
                error: "Unable to verify manuscript credentials. Please check your Paper ID, email, and verification code.",
            };
        }

        const isOwnerSession =
            Boolean(session?.user?.id) &&
            session?.user?.id === manuscriptRow.correspondingAuthorId;

        if (!isStaff && !isOwnerSession) {
            if (
                !cleanEmail ||
                normalizeTrackingEmail(manuscriptRow.authorEmail) !== cleanEmail
            ) {
                return {
                    success: false,
                    error: "Unable to verify manuscript credentials. Please check your Paper ID, email, and verification code.",
                };
            }

            const verification = await consumeTrackingVerification(
                manuscriptRow.paperId,
                cleanEmail,
                verificationCode || "",
            );

            if (!verification.valid) {
                const reasonMsg =
                    verification.reason === "expired"
                        ? "Verification code has expired. Please request a new code."
                        : verification.reason === "too_many_attempts"
                          ? "Too many invalid verification attempts. Please request a new code."
                          : "Invalid or missing verification code. Please check your email and try again.";
                return { success: false, error: reasonMsg };
            }
        }

        const assignments = await db
            .select({
                reviewStartedAt: min(reviewAssignments.assignedAt),
            })
            .from(reviewAssignments)
            .where(eq(reviewAssignments.submissionId, manuscriptRow.id));

        const [paymentRecord] = await db
            .select({
                amount: payments.amount,
                currency: payments.currency,
                status: payments.status,
            })
            .from(payments)
            .where(eq(payments.submissionId, manuscriptRow.id))
            .limit(1);

        const manuscript: TrackedManuscript = {
            id: manuscriptRow.id,
            paperId: manuscriptRow.paperId,
            status: manuscriptRow.status,
            submittedAt: manuscriptRow.submittedAt,
            updatedAt: manuscriptRow.updatedAt,
            title: manuscriptRow.title,
            authorName: manuscriptRow.authorName,
            reviewStartedAt: assignments[0]?.reviewStartedAt ?? null,
            paymentAmount: paymentRecord?.amount ?? null,
            paymentCurrency: paymentRecord?.currency ?? null,
            paymentStatus: paymentRecord?.status ?? null,
        };

        // For rejected manuscripts, return only author-facing comments without reviewer identities.
        if (manuscript.status === "rejected") {
            const feedbackRows = await db
                .select({ feedback: reviews.commentsToAuthor })
                .from(reviews)
                .innerJoin(reviewAssignments, eq(reviews.assignmentId, reviewAssignments.id))
                .where(
                    and(
                        eq(reviewAssignments.submissionId, manuscript.id),
                        eq(reviewAssignments.status, "completed"),
                    ),
                );
            manuscript.reviewerFeedback = feedbackRows
                .map((r) => (r.feedback ? r.feedback.trim() : null))
                .filter((v): v is string => Boolean(v));
        }

        return { success: true, data: { manuscript } };
    } catch (error) {
        console.error("Track Manuscript Error:", error);
        return {
            success: false,
            error: "An error occurred while fetching the status. Please try again later.",
        };
    }
}

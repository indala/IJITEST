"use server";
import "server-only";

import { db } from "@/lib/db";
import { isValidBankTransferReference } from "@/lib/payment-policy";
import {
    submissions,
    submissionFiles,
    submissionVersions,
    submissionEditors,
    users,
    userProfiles,
    payments,
    journalSettings,
    activityLogs,
} from "@/db/schema";
import { type Submission } from "@/db/types";
import { eq, desc, and } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { logSubmissionEvent } from "@/lib/event-log";
import { type ActionResponse, actionSuccess, actionError, serverError } from "@/lib/action-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { uploadFileToStorage, safeDeleteFile } from "@/lib/fs-utils";
import { sha256File } from "@/lib/file-integrity";
import { MAX_MANUSCRIPT_SIZE, MAX_DOCUMENT_SIZE } from "@/lib/upload-limits";
import {
    invalidateSubmittedSubmissionsCount,
    invalidateAuthorActionsCount,
} from "./notifications";
import { createNotification } from "@/lib/notification-service";
import { sendEmail, emailTemplates } from "@/lib/mail";
import { escapeHtml } from "@/lib/email-layout";
import { getServerSession } from "@/lib/auth";
import {
    consumeTrackingVerification,
    issueTrackingVerification,
    normalizePaperId,
    normalizeTrackingEmail,
} from "@/lib/tracking-verification";
import type { TrackingVerificationPurpose } from "@/lib/tracking-code";

export interface ManuscriptVerificationResult {
    submissionId: number;
    userId: string;
    paperId: string;
    title: string;
    authorName: string;
    authorEmail: string;
    status: Submission['status'];
    versionNumber: number;
    versionId?: number;
    hasCopyright?: boolean;
    hasPayment?: boolean;
}

export type VerificationInitResult =
    | { verified: true; manuscript: ManuscriptVerificationResult }
    | { verified: false; codeSent: true; differentSessionEmail?: string | undefined };

type AuthorSubmissionPurpose = Extract<TrackingVerificationPurpose, "revision" | "final">;

function getIneligibleStatusError(
    status: Submission['status'],
    purpose: AuthorSubmissionPurpose,
): string | null {
    if (purpose === "revision") {
        if (status === 'revisionRequested') return null;
        if (status === 'accepted' || status === 'published') {
            return `This manuscript is already ${status}. If you are submitting camera-ready copy, please use 'Final Submission'.`;
        }
        if (status === 'underReview' || status === 'submitted' || status === 'editorAssigned') {
            return "This manuscript is currently undergoing peer review. Revisions can only be submitted once the editorial decision has been made.";
        }
        return `Manuscript status is '${status}'. Revisions are not currently requested.`;
    }

    if (status === 'accepted') return null;
    if (status === 'published') {
        return "This paper is already published and archived.";
    }
    if (status === 'revisionRequested') {
        return "This paper is pending reviewer revisions. Please use 'Revised Submission' to submit your revised draft.";
    }
    return `This manuscript is currently in '${status}' status. Final camera-ready submission is only permitted for accepted papers.`;
}

async function requestAuthorSubmissionVerification(
    paperId: string,
    authorEmail: string,
    purpose: AuthorSubmissionPurpose,
): Promise<ActionResponse<{ sent: boolean }>> {
    try {
        const cleanPaperId = normalizePaperId(paperId);
        const cleanEmail = normalizeTrackingEmail(authorEmail);
        if (!cleanPaperId || !cleanEmail) {
            return actionError("Manuscript ID and corresponding author email are required.");
        }

        const rate = await checkRateLimit({
            key: `author-submit-code:${purpose}:${cleanPaperId}:${cleanEmail}`,
            max: 3,
            windowMs: 5 * 60_000,
        });
        if (!rate.allowed) {
            return actionError(`Too many verification requests. Please wait ${rate.retryAfterSeconds} seconds.`);
        }

        const [manuscript] = await db.select({
            paperId: submissions.paperId,
            status: submissions.status,
            authorEmail: users.email,
            authorName: userProfiles.fullName,
        })
            .from(submissions)
            .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
            .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
            .where(eq(submissions.paperId, cleanPaperId))
            .limit(1);

        if (!manuscript) {
            return actionError(
                purpose === "revision"
                    ? "No manuscript found matching this Manuscript ID. Please verify your ID."
                    : "No manuscript found matching this Manuscript ID. Please check your acceptance letter."
            );
        }

        if (normalizeTrackingEmail(manuscript.authorEmail) !== cleanEmail) {
            return actionError("The entered email does not match the corresponding author on record for this paper.");
        }

        const statusError = getIneligibleStatusError(manuscript.status, purpose);
        if (statusError) {
            return actionError(statusError);
        }

        const { code } = await issueTrackingVerification(cleanPaperId, cleanEmail, purpose);
        try {
            await sendEmail({
                to: manuscript.authorEmail,
                subject: `[IJITEST] ${purpose === "revision" ? "Revision" : "Final Submission"} Verification Code (${cleanPaperId})`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                        <h2 style="color: #1e3a8a; margin-top: 0;">Author Submission Verification</h2>
                        <p>Dear ${escapeHtml(manuscript.authorName || "Author")},</p>
                        <p>Use this code to authorize the ${purpose === "revision" ? "revised manuscript" : "final camera-ready"} submission for <strong>${escapeHtml(cleanPaperId)}</strong>.</p>
                        <div style="margin: 20px 0; padding: 14px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 6px; font-family: monospace;">${code}</div>
                        <p>This code expires in 15 minutes and can authorize one submission only. If you did not request it, ignore this email.</p>
                    </div>
                `,
            });
        } catch (mailError) {
            console.error("Failed to send author submission verification email:", mailError);
        }

        return actionSuccess({ sent: true });
    } catch (error) {
        console.error("Request Author Submission Verification Error:", error);
        return serverError(error, "request author submission verification");
    }
}

export async function requestRevisionVerification(
    paperId: string,
    authorEmail: string,
): Promise<ActionResponse<{ sent: boolean }>> {
    return requestAuthorSubmissionVerification(paperId, authorEmail, "revision");
}

export async function requestFinalSubmissionVerification(
    paperId: string,
    authorEmail: string,
): Promise<ActionResponse<{ sent: boolean }>> {
    return requestAuthorSubmissionVerification(paperId, authorEmail, "final");
}

async function verifyManuscriptForPurpose(
    paperId: string,
    authorEmail: string,
    verificationCode: string,
    purpose: AuthorSubmissionPurpose,
    existingSession?: Awaited<ReturnType<typeof getServerSession>>,
): Promise<ActionResponse<ManuscriptVerificationResult>> {
    try {
        const cleanPaperId = normalizePaperId(paperId);
        const cleanEmail = normalizeTrackingEmail(authorEmail);

        if (!cleanPaperId || !cleanEmail) {
            return actionError("Please provide both Manuscript ID and Corresponding Author Email.");
        }

        const rate = await checkRateLimit({
            key: `verify-${purpose}:${cleanPaperId}:${cleanEmail}`,
            max: 10,
            windowMs: 60_000,
        });
        if (!rate.allowed) {
            return actionError(`Too many attempts. Please wait ${rate.retryAfterSeconds} seconds.`);
        }

        const session = existingSession ?? await getServerSession();

        const rows = await db.select({
            submissionId: submissions.id,
            paperId: submissions.paperId,
            status: submissions.status,
            authorName: userProfiles.fullName,
            fallbackAuthorName: users.name,
            authorEmail: users.email,
            userId: users.id,
            versionNumber: submissionVersions.versionNumber,
            versionId: submissionVersions.id,
            title: submissionVersions.title,
        })
        .from(submissions)
        .innerJoin(users, eq(submissions.correspondingAuthorId, users.id))
        .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
        .innerJoin(submissionVersions, eq(submissions.id, submissionVersions.submissionId))
        .where(eq(submissions.paperId, cleanPaperId))
        .orderBy(desc(submissionVersions.versionNumber))
        .limit(1);

        const manuscript = rows[0];
        if (!manuscript) {
            return actionError(
                purpose === "revision"
                    ? "No manuscript found matching this Manuscript ID. Please verify your ID."
                    : "No manuscript found matching this Manuscript ID. Please check your acceptance letter."
            );
        }

        if (normalizeTrackingEmail(manuscript.authorEmail) !== cleanEmail) {
            return actionError("The entered email does not match the corresponding author on record for this paper.");
        }

        const statusError = getIneligibleStatusError(manuscript.status, purpose);
        if (statusError) {
            return actionError(statusError);
        }

        const isOwnerSession =
            Boolean(session?.user?.id) &&
            manuscript.userId === session!.user.id;

        if (!isOwnerSession) {
            const verification = await consumeTrackingVerification(cleanPaperId, cleanEmail, verificationCode, purpose, false);
            if (!verification.valid) {
                return actionError("Invalid or expired verification code. Request a new code and try again.");
            }
        }

        if (purpose === "revision") {
            return actionSuccess({
                submissionId: manuscript.submissionId,
                userId: manuscript.userId,
                paperId: manuscript.paperId,
                title: manuscript.title,
                authorName: manuscript.authorName || manuscript.fallbackAuthorName,
                authorEmail: manuscript.authorEmail,
                status: manuscript.status,
                versionNumber: manuscript.versionNumber,
                versionId: manuscript.versionId,
            });
        }

        const [existingFiles, existingPayments] = await Promise.all([
            db.select({ fileType: submissionFiles.fileType })
                .from(submissionFiles)
                .where(eq(submissionFiles.versionId, manuscript.versionId)),
            db.select({ status: payments.status })
                .from(payments)
                .where(eq(payments.submissionId, manuscript.submissionId))
                .limit(1),
        ]);

        const hasCopyright = existingFiles.some(f => f.fileType === 'copyrightForm');
        const hasPayment = existingPayments.length > 0 && (existingPayments[0]!.status === 'paid' || existingPayments[0]!.status === 'verified');

        return actionSuccess({
            submissionId: manuscript.submissionId,
            userId: manuscript.userId,
            paperId: manuscript.paperId,
            title: manuscript.title,
            authorName: manuscript.authorName || manuscript.fallbackAuthorName,
            authorEmail: manuscript.authorEmail,
            status: manuscript.status,
            versionNumber: manuscript.versionNumber,
            versionId: manuscript.versionId,
            hasCopyright,
            hasPayment,
        });
    } catch (error) {
        console.error(`verifyManuscriptForPurpose(${purpose}) error:`, error);
        return serverError(
            error,
            purpose === "revision" ? "verify manuscript for revision" : "verify manuscript for final submission"
        );
    }
}

async function initiateAuthorSubmissionVerification(
    paperId: string,
    authorEmail: string,
    purpose: AuthorSubmissionPurpose,
): Promise<ActionResponse<VerificationInitResult>> {
    const cleanPaperId = normalizePaperId(paperId);
    const cleanEmail = normalizeTrackingEmail(authorEmail);
    if (!cleanPaperId || !cleanEmail) {
        return actionError("Please provide both Manuscript ID and Corresponding Author Email.");
    }

    const session = await getServerSession();
    const sessionEmail = session?.user?.email ? normalizeTrackingEmail(session.user.email) : "";
    const matchesActiveSession = Boolean(session?.user?.id && sessionEmail && sessionEmail === cleanEmail);

    if (matchesActiveSession) {
        const verifyRes = await verifyManuscriptForPurpose(cleanPaperId, cleanEmail, "", purpose, session);
        if (!verifyRes.success || !verifyRes.data) {
            return actionError(verifyRes.success ? "Verification returned no manuscript data." : verifyRes.error);
        }
        return actionSuccess({
            verified: true,
            manuscript: verifyRes.data,
        });
    }

    const reqRes = await requestAuthorSubmissionVerification(cleanPaperId, cleanEmail, purpose);
    if (!reqRes.success) {
        return actionError(reqRes.error);
    }

    return actionSuccess({
        verified: false,
        codeSent: true,
        differentSessionEmail: sessionEmail || undefined,
    });
}

/**
 * Step 1 entry point for Revised Submissions: verifies directly when the signed-in session
 * matches the corresponding author, otherwise sends a one-time email verification code.
 */
export async function initiateRevisionVerification(
    paperId: string,
    authorEmail: string,
): Promise<ActionResponse<VerificationInitResult>> {
    return initiateAuthorSubmissionVerification(paperId, authorEmail, "revision");
}

/**
 * Step 1 entry point for Final Submissions: verifies directly when the signed-in session
 * matches the corresponding author, otherwise sends a one-time email verification code.
 */
export async function initiateFinalSubmissionVerification(
    paperId: string,
    authorEmail: string,
): Promise<ActionResponse<VerificationInitResult>> {
    return initiateAuthorSubmissionVerification(paperId, authorEmail, "final");
}

/**
 * Verifies a manuscript's eligibility for a Revised Submission.
 * Skips OTP email verification when the signed-in user is the registered corresponding author;
 * otherwise validates the single-use email verification code.
 */
export async function verifyManuscriptForRevision(
    paperId: string,
    authorEmail: string,
    verificationCode = "",
): Promise<ActionResponse<ManuscriptVerificationResult>> {
    return verifyManuscriptForPurpose(paperId, authorEmail, verificationCode, "revision");
}

/**
 * Verifies a manuscript's eligibility for a Final (Camera-Ready) Submission.
 * Skips OTP email verification when the signed-in user is the registered corresponding author;
 * otherwise validates the single-use email verification code.
 */
export async function verifyManuscriptForFinalSubmission(
    paperId: string,
    authorEmail: string,
    verificationCode = "",
): Promise<ActionResponse<ManuscriptVerificationResult>> {
    return verifyManuscriptForPurpose(paperId, authorEmail, verificationCode, "final");
}

/**
 * Handles public Revised Submission upload.
 * Validates files, increments version number, updates status, and logs submission event.
 */
export async function submitPublicRevision(formData: FormData): Promise<ActionResponse<{ paperId: string; version: number }>> {
    const fileCleanup: string[] = [];
    let submissionId: number | null = null;
    let txResult: { mName: string; rName: string | null; nextVersion: number; verId: number } | null = null;
    try {
        const paperId = (formData.get("paperId") as string)?.trim();
        const authorEmail = (formData.get("authorEmail") as string)?.trim().toLowerCase();
        const verificationCode = (formData.get("verificationCode") as string)?.trim() || "";
        const changelog = (formData.get("changelog") as string)?.trim() || "";
        const manuscriptFile = formData.get("manuscript") as File | null;
        const rebuttalFile = formData.get("rebuttalFile") as File | null;

        if (!paperId || !authorEmail) {
            return actionError("Missing Manuscript ID or Author Email.");
        }

        const uploadRate = await checkRateLimit({
            key: `submit-rev:${paperId}:${authorEmail}`,
            max: 3,
            windowMs: 5 * 60_000,
        });
        if (!uploadRate.allowed) {
            return actionError(`Too many submission attempts. Please wait ${uploadRate.retryAfterSeconds} seconds.`);
        }

        // Verify eligibility again
        const verifyRes = await verifyManuscriptForRevision(paperId, authorEmail, verificationCode);
        if (!verifyRes.success) return actionError(verifyRes.error);
        if (!verifyRes.data) return actionError("Eligibility verification failed.");

        submissionId = verifyRes.data.submissionId;

        if (!manuscriptFile || manuscriptFile.size === 0) {
            return actionError("Revised manuscript file is required.");
        }

        const isDocx = (f: File) => f.name.toLowerCase().endsWith(".docx");
        if (!isDocx(manuscriptFile)) {
            return actionError("Strict Policy: Only .docx files are accepted for the revised manuscript.");
        }

        if (manuscriptFile.size > MAX_MANUSCRIPT_SIZE) {
            return actionError("Revised manuscript exceeds the 20MB size limit.");
        }

        if (rebuttalFile && rebuttalFile.size > 0) {
            const isDocxOrPdf = (f: File) => f.name.toLowerCase().endsWith(".docx") || f.name.toLowerCase().endsWith(".pdf");
            if (!isDocxOrPdf(rebuttalFile)) {
                return actionError("Rebuttal document must be a .docx or .pdf file.");
            }
            if (rebuttalFile.size > MAX_DOCUMENT_SIZE) {
                return actionError("Rebuttal document exceeds the 10MB size limit.");
            }
        }

        const session = await getServerSession();
        const isOwnerSession =
            Boolean(session?.user?.id) &&
            session?.user?.id === verifyRes.data.userId &&
            normalizeTrackingEmail(verifyRes.data.authorEmail) === normalizeTrackingEmail(authorEmail);

        if (!isOwnerSession) {
            const consumedVerification = await consumeTrackingVerification(paperId, authorEmail, verificationCode, "revision");
            if (!consumedVerification.valid) {
                return actionError("Verification code is invalid, expired, or already used. Request a new code.");
            }
        }

        const manuscriptSha256 = await sha256File(manuscriptFile);
        // 1. Transactional DB commit
        txResult = await db.transaction(async (tx) => {
            const versionsArr = await tx.select()
                .from(submissionVersions)
                .where(eq(submissionVersions.submissionId, submissionId!))
                .orderBy(desc(submissionVersions.versionNumber))
                .limit(1);

            if (!versionsArr.length) throw new Error("Previous manuscript version not found.");
            const latest = versionsArr[0]!;
            const nextVersion = latest.versionNumber + 1;

            const [versionInsert] = await tx.insert(submissionVersions).values({
                submissionId: submissionId!,
                versionNumber: nextVersion,
                title: latest.title,
                abstract: latest.abstract,
                keywords: latest.keywords,
                competingInterests: latest.competingInterests,
                fundingStatement: latest.fundingStatement,
                ethicalApproval: latest.ethicalApproval,
                dataAvailability: latest.dataAvailability,
                changelog: changelog || "Revised version submitted via author portal",
                rebuttalLetter: null,
            });
            const verId = versionInsert.insertId;

            const timestamp = Date.now();
            const mName = `revised_manuscript_${submissionId}_v${nextVersion}_${timestamp}.${manuscriptFile.name.split('.').pop()}`;
            const mUrl = `/api/files/submissions/${mName}`;

            const filesToInsert: (typeof submissionFiles.$inferInsert)[] = [
                {
                    versionId: verId,
                    fileType: "mainManuscript",
                    fileUrl: mUrl,
                    originalName: manuscriptFile.name,
                    fileSize: manuscriptFile.size,
                    contentSha256: manuscriptSha256,
                }
            ];

            let rName: string | null = null;
            if (rebuttalFile && rebuttalFile.size > 0) {
                rName = `rebuttal_letter_${submissionId}_v${nextVersion}_${timestamp}.${rebuttalFile.name.split('.').pop()}`;
                const rUrl = `/api/files/submissions/${rName}`;
                filesToInsert.push({
                    versionId: verId,
                    fileType: "rebuttalLetter",
                    fileUrl: rUrl,
                    originalName: rebuttalFile.name,
                    fileSize: rebuttalFile.size,
                });
            }

            await tx.insert(submissionFiles).values(filesToInsert);

            // Revert status to 'submitted' for editorial review
            await tx.update(submissions)
                .set({ status: 'submitted', updatedAt: new Date() })
                .where(eq(submissions.id, submissionId!));

            return { mName, rName, nextVersion, verId };
        });

        // 2. Upload files to storage
        const relativeManuscriptPath = `submissions/${txResult.mName}`;
        const manuscriptBuffer = Buffer.from(await manuscriptFile.arrayBuffer());
        await uploadFileToStorage(relativeManuscriptPath, manuscriptBuffer, manuscriptFile.name);
        fileCleanup.push(relativeManuscriptPath);

        if (txResult.rName && rebuttalFile && rebuttalFile.size > 0) {
            const relativeRebuttalPath = `submissions/${txResult.rName}`;
            const rebuttalBuffer = Buffer.from(await rebuttalFile.arrayBuffer());
            await uploadFileToStorage(relativeRebuttalPath, rebuttalBuffer, rebuttalFile.name);
            fileCleanup.push(relativeRebuttalPath);
        }

        // 3. Log event
        await logSubmissionEvent({
            submissionId: submissionId!,
            userId: verifyRes.data.userId,
            eventType: "revision_submitted",
            description: `Author submitted revision version ${txResult.nextVersion}.`,
            metadata: { version: txResult.nextVersion, paperId }
        });

        // 4. Notify assigned editors and admin staff asynchronously
        try {
            const [adminUsers, assignedEd] = await Promise.all([
                db.select({ id: users.id, email: users.email }).from(users).where(eq(users.role, 'admin')),
                db.select({ editorId: submissionEditors.editorId }).from(submissionEditors).where(eq(submissionEditors.submissionId, submissionId!))
            ]);

            const recipientIds = new Set<string>();
            adminUsers.forEach(a => recipientIds.add(a.id));
            assignedEd.forEach(e => recipientIds.add(e.editorId));

            const authorName = verifyRes.data.authorName || "Author";
            const paperTitle = verifyRes.data.title || "Untitled Manuscript";

            await Promise.allSettled(
                Array.from(recipientIds).map(userId =>
                    createNotification({
                        userId,
                        type: "submission_created",
                        priority: "high",
                        message: `Revision (v${txResult!.nextVersion}) submitted for manuscript ${paperId}: "${paperTitle}"`,
                        actionLink: `/admin/submissions/${submissionId}`,
                        metadata: { submissionId: submissionId!, paperId }
                    })
                )
            );

            // Send email to admin
            const template = await emailTemplates.resubmissionReceived(
                authorName,
                paperTitle,
                paperId,
                submissionId!,
                'admin'
            );
            await Promise.allSettled(
                adminUsers.map(a =>
                    sendEmail({
                        to: a.email,
                        subject: template.subject,
                        html: template.html
                    })
                )
            );
        } catch (notifErr) {
            console.error("Failed to notify staff of revision submission:", notifErr);
        }

        // 5. Invalidation
        updateTag(CACHE_TAGS.SUBMISSION(submissionId!));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        await invalidateSubmittedSubmissionsCount();
        revalidatePath('/submit');
        revalidatePath('/track');
        revalidatePath(`/admin/submissions/${submissionId}`);
        revalidatePath(`/editor/submissions/${submissionId}`);

        return actionSuccess({ paperId, version: txResult.nextVersion });
    } catch (error) {
        console.error("submitPublicRevision error:", error);
        // Clean up any files already uploaded to storage
        for (const filePath of fileCleanup) {
            await safeDeleteFile(filePath).catch(() => {});
        }
        // Compensating DB rollback — remove orphaned version/file records
        if (txResult && submissionId) {
            await db.transaction(async (tx) => {
                await tx.delete(submissionFiles).where(eq(submissionFiles.versionId, txResult!.verId));
                await tx.delete(submissionVersions).where(
                    and(
                        eq(submissionVersions.submissionId, submissionId!),
                        eq(submissionVersions.versionNumber, txResult!.nextVersion)
                    )
                );
                await tx.update(submissions)
                    .set({ status: 'revisionRequested', updatedAt: new Date() })
                    .where(eq(submissions.id, submissionId!));
            }).catch(rbErr => console.error("Revision rollback failed:", rbErr));
        }
        return serverError(error, "submit revision");
    }
}

/**
 * Handles public Final (Camera-Ready) Submission upload.
 * Accepts camera-ready .docx, signed copyright agreement, and optional payment receipt / UTR.
 */
export async function submitPublicFinalSubmission(formData: FormData): Promise<ActionResponse<{ paperId: string }>> {
    const fileCleanup: string[] = [];
    try {
        const paperId = (formData.get("paperId") as string)?.trim();
        const authorEmail = (formData.get("authorEmail") as string)?.trim().toLowerCase();
        const verificationCode = (formData.get("verificationCode") as string)?.trim() || "";
        const utrNumber = (formData.get("utrNumber") as string)?.trim() || "";
        if (!isValidBankTransferReference(utrNumber)) {
            return actionError("Enter a valid bank UTR/reference (6–100 letters, digits, hyphens, or slashes).");
        }
        const cameraReadyFile = formData.get("cameraReadyManuscript") as File | null;
        const copyrightFile = formData.get("copyrightForm") as File | null;
        const paymentReceiptFile = formData.get("paymentReceipt") as File | null;

        if (!paperId || !authorEmail) {
            return actionError("Missing Manuscript ID or Author Email.");
        }

        const uploadRate = await checkRateLimit({
            key: `submit-final:${paperId}:${authorEmail}`,
            max: 3,
            windowMs: 5 * 60_000,
        });
        if (!uploadRate.allowed) {
            return actionError(`Too many final submission attempts. Please wait ${uploadRate.retryAfterSeconds} seconds.`);
        }

        // Verify eligibility
        const verifyRes = await verifyManuscriptForFinalSubmission(paperId, authorEmail, verificationCode);
        if (!verifyRes.success) return actionError(verifyRes.error);
        if (!verifyRes.data) return actionError("Eligibility verification failed.");

        const { submissionId, userId: verifiedAuthorId } = verifyRes.data;

        if (!cameraReadyFile || cameraReadyFile.size === 0) {
            return actionError("Final camera-ready manuscript (.docx) is required.");
        }

        const isDocx = (f: File) => f.name.toLowerCase().endsWith(".docx");
        if (!isDocx(cameraReadyFile)) {
            return actionError("Strict Policy: Camera-ready manuscript must be in .docx format.");
        }

        if (!copyrightFile || copyrightFile.size === 0) {
            return actionError("A signed publication license agreement is mandatory for final publication.");
        }

        const isDocxOrPdf = (f: File) => f.name.toLowerCase().endsWith(".docx") || f.name.toLowerCase().endsWith(".pdf");
        if (!isDocxOrPdf(copyrightFile)) {
            return actionError("Copyright form must be a .docx or .pdf file.");
        }

        if (cameraReadyFile.size > MAX_MANUSCRIPT_SIZE) {
            return actionError("Camera-ready manuscript exceeds the 20MB size limit.");
        }
        if (copyrightFile.size > MAX_DOCUMENT_SIZE) {
            return actionError("Copyright form exceeds the 10MB size limit.");
        }
        if (paymentReceiptFile && paymentReceiptFile.size > 5 * 1024 * 1024) {
            return actionError("Payment receipt file exceeds the 5MB size limit.");
        }

        const session = await getServerSession();
        const isOwnerSession =
            Boolean(session?.user?.id) &&
            session?.user?.id === verifyRes.data.userId &&
            normalizeTrackingEmail(verifyRes.data.authorEmail) === normalizeTrackingEmail(authorEmail);

        if (!isOwnerSession) {
            const consumedVerification = await consumeTrackingVerification(paperId, authorEmail, verificationCode, "final");
            if (!consumedVerification.valid) {
                return actionError("Verification code is invalid, expired, or already used. Request a new code.");
            }
        }

        // Fetch APC amount from journal settings (do NOT hardcode)
        const [journalRow] = await db.select({ apcInr: journalSettings.apcInr })
            .from(journalSettings)
            .where(eq(journalSettings.id, 1))
            .limit(1);
        const apcAmount = journalRow?.apcInr || '2500';

        // 1. Transactional DB commit
        const cameraReadySha256 = await sha256File(cameraReadyFile);
        const txResult = await db.transaction(async (tx) => {
            const [existingPayment] = await tx.select({
                id: payments.id,
                status: payments.status,
                amount: payments.amount,
            })
                .from(payments)
                .where(eq(payments.submissionId, submissionId))
                .limit(1);

            if (existingPayment && ["paid", "verified", "waived"].includes(existingPayment.status)) {
                return { paymentError: "A settled payment is already recorded for this manuscript. The final package was not allowed to replace it." as const };
            }

            const versionsArr = await tx.select()
                .from(submissionVersions)
                .where(eq(submissionVersions.submissionId, submissionId))
                .orderBy(desc(submissionVersions.versionNumber))
                .limit(1);

            if (!versionsArr.length) throw new Error("Original manuscript version not found.");
            const latest = versionsArr[0]!;
            const nextVersion = latest.versionNumber + 1;

            const [versionInsert] = await tx.insert(submissionVersions).values({
                submissionId,
                versionNumber: nextVersion,
                title: latest.title,
                abstract: latest.abstract,
                keywords: latest.keywords,
                competingInterests: latest.competingInterests,
                fundingStatement: latest.fundingStatement,
                ethicalApproval: latest.ethicalApproval,
                dataAvailability: latest.dataAvailability,
                changelog: "Camera-ready final manuscript package submitted.",
            });
            const verId = versionInsert.insertId;

            const timestamp = Date.now();
            const cReadyName = `cameraready_${submissionId}_v${nextVersion}_${timestamp}.${cameraReadyFile.name.split('.').pop()}`;
            const cReadyUrl = `/api/files/submissions/${cReadyName}`;

            const crName = `copyright_${submissionId}_${timestamp}.${copyrightFile.name.split('.').pop()}`;
            const crUrl = `/api/files/submissions/${crName}`;

            const filesToInsert: (typeof submissionFiles.$inferInsert)[] = [
                {
                    versionId: verId,
                    fileType: "mainManuscript",
                    fileUrl: cReadyUrl,
                    originalName: cameraReadyFile.name,
                    fileSize: cameraReadyFile.size,
                    contentSha256: cameraReadySha256,
                },
                {
                    versionId: verId,
                    fileType: "copyrightForm",
                    fileUrl: crUrl,
                    originalName: copyrightFile.name,
                    fileSize: copyrightFile.size,
                }
            ];

            let pReceiptName: string | null = null;
            if (paymentReceiptFile && paymentReceiptFile.size > 0) {
                pReceiptName = `payment_proof_${submissionId}_${timestamp}.${paymentReceiptFile.name.split('.').pop()}`;
                const pReceiptUrl = `/api/files/submissions/${pReceiptName}`;
                filesToInsert.push({
                    versionId: verId,
                    fileType: "paymentProof",
                    fileUrl: pReceiptUrl,
                    originalName: paymentReceiptFile.name,
                    fileSize: paymentReceiptFile.size,
                });
            }

            await tx.insert(submissionFiles).values(filesToInsert);

            // A submitted UTR or receipt is evidence for staff review, never proof of settlement.
            if (utrNumber || (paymentReceiptFile && paymentReceiptFile.size > 0)) {
                let paymentId: number;
                if (existingPayment) {
                    paymentId = existingPayment.id;
                    await tx.update(payments)
                        .set({
                            transactionId: utrNumber || null,
                            provider: "bank_transfer",
                            status: "pending",
                            paidAt: null,
                        })
                        .where(eq(payments.id, existingPayment.id));
                } else {
                    const [paymentInsert] = await tx.insert(payments).values({
                        submissionId,
                        amount: apcAmount,
                        currency: "INR",
                        provider: "bank_transfer",
                        status: "pending",
                        transactionId: utrNumber || null,
                    });
                    paymentId = paymentInsert.insertId;
                }

                await tx.insert(activityLogs).values({
                    entityType: "payment",
                    entityId: String(paymentId),
                    action: utrNumber ? "payment.bank_transfer_reference_submitted" : "payment.proof_submitted",
                    performedBy: verifiedAuthorId,
                    metadata: JSON.stringify({
                        provider: "bank_transfer",
                        utrNumber: utrNumber || null,
                        receiptFileName: paymentReceiptFile?.name || null,
                    }),
                });
            }

            // Uploading camera-ready files or payment evidence does not alter the editorial decision.
            await tx.update(submissions)
                .set({ updatedAt: new Date() })
                .where(and(
                    eq(submissions.id, submissionId),
                    eq(submissions.status, 'accepted')
                ));

            return { cReadyName, crName, pReceiptName, nextVersion };
        });

        if ("paymentError" in txResult) {
            return actionError(txResult.paymentError);
        }

        // 2. Storage operations
        const cReadyPath = `submissions/${txResult.cReadyName}`;
        const cReadyBuf = Buffer.from(await cameraReadyFile.arrayBuffer());
        await uploadFileToStorage(cReadyPath, cReadyBuf, cameraReadyFile.name);
        fileCleanup.push(cReadyPath);

        const crPath = `submissions/${txResult.crName}`;
        const crBuf = Buffer.from(await copyrightFile.arrayBuffer());
        await uploadFileToStorage(crPath, crBuf, copyrightFile.name);
        fileCleanup.push(crPath);

        if (txResult.pReceiptName && paymentReceiptFile && paymentReceiptFile.size > 0) {
            const pReceiptPath = `submissions/${txResult.pReceiptName}`;
            const pReceiptBuf = Buffer.from(await paymentReceiptFile.arrayBuffer());
            await uploadFileToStorage(pReceiptPath, pReceiptBuf, paymentReceiptFile.name);
            fileCleanup.push(pReceiptPath);
        }

        // 3. Log event
        await logSubmissionEvent({
            submissionId,
            userId: verifyRes.data.userId,
            eventType: "revision_submitted",
            description: "Final camera-ready manuscript and signed copyright agreement submitted by author.",
            metadata: { paymentReferenceSubmitted: Boolean(utrNumber) }
        });
        await invalidateAuthorActionsCount(verifyRes.data.userId);

        // 4. Notify admin staff
        try {
            const adminUsers = await db.select({ id: users.id }).from(users).where(eq(users.role, 'admin'));
            await Promise.allSettled(
                adminUsers.map(a =>
                    createNotification({
                        userId: a.id,
                        type: "submission_created",
                        priority: "high",
                        message: `Final package submitted for ${paperId}${utrNumber ? ` — Payment UTR/Ref: ${utrNumber}` : ' — No payment reference provided yet'}.`,
                        actionLink: `/admin/submissions/${submissionId}`,
                        metadata: { submissionId, paperId }
                    })
                )
            );
        } catch (notifErr) {
            console.error("Failed to notify staff of final submission package:", notifErr);
        }

        // 5. Invalidation
        updateTag(CACHE_TAGS.SUBMISSION(submissionId));
        updateTag(CACHE_TAGS.SUBMISSIONS);
        revalidatePath('/submit');
        revalidatePath('/track');
        revalidatePath(`/admin/submissions/${submissionId}`);
        revalidatePath(`/editor/submissions/${submissionId}`);

        return actionSuccess({ paperId });
    } catch (error) {
        console.error("submitPublicFinalSubmission error:", error);
        for (const filePath of fileCleanup) {
            await safeDeleteFile(filePath).catch(() => {});
        }
        return serverError(error, "submit final camera-ready package");
    }
}

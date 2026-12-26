"use server";
import "server-only";

import { createHash } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { purgeCacheTags } from "@/lib/cache-invalidation";
import { db } from "@/lib/db";
import {
    submissionFiles,
    submissionFileBlindingChecks,
    submissionVersions,
    users,
    userProfiles,
} from "@/db/schema";
import type { BlindingChecklist } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { downloadFileFromStorage, uploadFileToStorage, safeDeleteFile } from "@/lib/fs-utils";
import { sha256File } from "@/lib/file-integrity";
import { MAX_DOCUMENT_SIZE } from "@/lib/upload-limits";
import { logSubmissionEvent } from "@/lib/event-log";
import {
    dispatchVerifiedRevisionInvitationsService,
    retryPendingRevisionInvitationsService,
    type RevisionInvitationServiceDeps,
} from "@/lib/revision-invitation-service";
import { emailTemplates, sendEmail } from "@/lib/mail";
import { invalidateReviewerAssignmentsCount } from "./notifications";
import { type ActionResponse, serverError } from "@/lib/action-response";

const REVIEWABLE_FILE_TYPES = ["blindedManuscript", "reviewerPdf", "supplementary"] as const;

const checklistKeys: (keyof BlindingChecklist)[] = [
    "fileMetadataReviewed",
    "authorIdentifiersRemoved",
    "commentsAndTrackedChangesReviewed",
    "visibleContentReviewed",
];

export interface BlindingReviewFile {
    fileId: number;
    fileType: (typeof REVIEWABLE_FILE_TYPES)[number];
    fileUrl: string;
    originalName: string | null;
    fileSize: number | null;
    status: "pending" | "verified" | "rejected";
    notes: string | null;
    checkedAt: Date | null;
    checkedByName: string | null;
    checklist: BlindingChecklist | null;
}

function isStaffRole(role: string): boolean {
    return role === "admin" || role === "editor";
}

function isCompleteChecklist(fileType: (typeof REVIEWABLE_FILE_TYPES)[number], checklist: BlindingChecklist): boolean {
    return checklistKeys.every((key) => checklist[key] === true)
        && (fileType !== "supplementary" || checklist.supplementaryMaterialReviewed === true);
}

/**
 * Staff-only upload or replacement of the anonymized blindedManuscript (.docx)
 * on a submission's latest version. Resets blinding verification checks so the
 * new file and any derived reviewerPdf must be re-verified before review.
 */
export async function uploadBlindedManuscript(
    submissionId: number,
    formData: FormData,
): Promise<ActionResponse<{ fileId: number }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !isStaffRole(session.user.role)) {
            return { success: false, error: "Admin or editor access required." };
        }
        if (!Number.isSafeInteger(submissionId) || submissionId <= 0) {
            return { success: false, error: "Invalid submission." };
        }

        const file = formData.get("blindedManuscript") as File | null;
        if (!file || file.size === 0) {
            return { success: false, error: "Please select a blinded manuscript (.docx) file." };
        }

        const docxMime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        const isDocx = file.name.toLowerCase().endsWith(".docx") || file.type === docxMime;
        if (!isDocx) {
            return { success: false, error: "Only .docx files are accepted for the blinded manuscript." };
        }
        if (file.size > MAX_DOCUMENT_SIZE) {
            return { success: false, error: "Blinded manuscript file exceeds the 10MB size limit." };
        }

        const [version] = await db.select({ id: submissionVersions.id })
            .from(submissionVersions)
            .where(eq(submissionVersions.submissionId, submissionId))
            .orderBy(desc(submissionVersions.versionNumber))
            .limit(1);
        if (!version) {
            return { success: false, error: "Submission version not found." };
        }

        const contentSha256 = await sha256File(file);
        const timestamp = Date.now();
        const fileName = `blinded_manuscript_${submissionId}_${timestamp}.docx`;
        const relativePath = `submissions/${fileName}`;
        const fileUrl = `/api/files/${relativePath}`;

        const buffer = Buffer.from(await file.arrayBuffer());
        await uploadFileToStorage(relativePath, buffer, file.name);

        let savedFileId: number;
        const staleFileUrls: string[] = [];
        try {
            savedFileId = await db.transaction(async (tx) => {
                const [existing] = await tx.select({
                    id: submissionFiles.id,
                    fileUrl: submissionFiles.fileUrl,
                })
                    .from(submissionFiles)
                    .where(and(
                        eq(submissionFiles.versionId, version.id),
                        eq(submissionFiles.fileType, "blindedManuscript"),
                    ))
                    .limit(1);

                let fileId: number;
                if (existing) {
                    if (existing.fileUrl && existing.fileUrl !== fileUrl) {
                        staleFileUrls.push(existing.fileUrl);
                    }
                    await tx.update(submissionFiles)
                        .set({
                            fileUrl,
                            originalName: file.name,
                            fileSize: file.size,
                            contentSha256,
                        })
                        .where(eq(submissionFiles.id, existing.id));
                    fileId = existing.id;

                    // Invalidate blinding verification for the replaced source file
                    await tx.delete(submissionFileBlindingChecks)
                        .where(eq(submissionFileBlindingChecks.submissionFileId, existing.id));
                } else {
                    const [inserted] = await tx.insert(submissionFiles).values({
                        versionId: version.id,
                        fileType: "blindedManuscript",
                        fileUrl,
                        originalName: file.name,
                        fileSize: file.size,
                        contentSha256,
                    });
                    fileId = inserted.insertId;
                }

                // Remove any stale reviewerPdf rows and checks because their source changed.
                // This prevents staff from accidentally verifying an old PDF against the new source.
                const reviewerPdfs = await tx.select({
                    id: submissionFiles.id,
                    fileUrl: submissionFiles.fileUrl,
                })
                    .from(submissionFiles)
                    .where(and(
                        eq(submissionFiles.versionId, version.id),
                        eq(submissionFiles.fileType, "reviewerPdf"),
                    ));
                if (reviewerPdfs.length > 0) {
                    const reviewerPdfIds = reviewerPdfs.map((r) => r.id);
                    await tx.delete(submissionFileBlindingChecks)
                        .where(inArray(submissionFileBlindingChecks.submissionFileId, reviewerPdfIds));
                    await tx.delete(submissionFiles)
                        .where(inArray(submissionFiles.id, reviewerPdfIds));
                    for (const pdf of reviewerPdfs) {
                        if (pdf.fileUrl && pdf.fileUrl !== fileUrl) {
                            staleFileUrls.push(pdf.fileUrl);
                        }
                    }
                }

                return fileId;
            });
        } catch (dbErr) {
            try { await safeDeleteFile(relativePath); } catch { }
            throw dbErr;
        }

        // Best-effort cleanup of replaced/stale files after commit
        for (const staleUrl of new Set(staleFileUrls)) {
            safeDeleteFile(staleUrl).catch(() => { });
        }

        await logSubmissionEvent({
            submissionId,
            eventType: "comment_added",
            userId: session.user.id,
            description: `Blinded manuscript (${file.name}) uploaded by editorial staff.`,
            metadata: {
                fileId: savedFileId,
                fileType: "blindedManuscript",
                fileSha256: contentSha256,
            },
        });

        purgeCacheTags(CACHE_TAGS.SUBMISSION(submissionId), CACHE_TAGS.SUBMISSIONS);
        revalidatePath(`/admin/submissions/${submissionId}`);
        revalidatePath(`/editor/submissions/${submissionId}`);
        revalidatePath("/admin/reviews");
        revalidatePath("/editor/reviews");

        return {
            success: true,
            data: { fileId: savedFileId },
            message: "Blinded manuscript uploaded. Generate the reviewer PDF and verify both files before assigning reviewers.",
        };
    } catch (error) {
        return serverError(error, "upload blinded manuscript");
    }
}

export async function getSubmissionBlindingFiles(
    submissionId: number,
): Promise<ActionResponse<BlindingReviewFile[]>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !isStaffRole(session.user.role)) {
            return { success: false, error: "Admin or editor access required." };
        }
        if (!Number.isSafeInteger(submissionId) || submissionId <= 0) {
            return { success: false, error: "Invalid submission." };
        }

        const [version] = await db.select({ id: submissionVersions.id })
            .from(submissionVersions)
            .where(eq(submissionVersions.submissionId, submissionId))
            .orderBy(desc(submissionVersions.versionNumber))
            .limit(1);
        if (!version) return { success: true, data: [] };

        const [blindedSource] = await db.select({ id: submissionFiles.id })
            .from(submissionFiles)
            .where(and(
                eq(submissionFiles.versionId, version.id),
                eq(submissionFiles.fileType, "blindedManuscript"),
            ))
            .limit(1);

        const rows = await db.select({
            fileId: submissionFiles.id,
            fileType: submissionFiles.fileType,
            fileUrl: submissionFiles.fileUrl,
            originalName: submissionFiles.originalName,
            fileSize: submissionFiles.fileSize,
            check: submissionFileBlindingChecks,
            checkedByName: userProfiles.fullName,
        })
            .from(submissionFiles)
            .leftJoin(submissionFileBlindingChecks, eq(submissionFileBlindingChecks.submissionFileId, submissionFiles.id))
            .leftJoin(users, eq(submissionFileBlindingChecks.checkedBy, users.id))
            .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
            .where(and(
                eq(submissionFiles.versionId, version.id),
                inArray(submissionFiles.fileType, [...REVIEWABLE_FILE_TYPES]),
            ));

        const files: BlindingReviewFile[] = rows.map((row) => {
            const snapshotMatches = row.check
                && row.check.fileUrlSnapshot === row.fileUrl
                && row.check.fileSizeSnapshot === row.fileSize
                && (row.fileType !== "reviewerPdf" || row.check.sourceFileId === blindedSource?.id);
            return {
                fileId: row.fileId,
                fileType: row.fileType as BlindingReviewFile["fileType"],
                fileUrl: row.fileUrl,
                originalName: row.originalName,
                fileSize: row.fileSize,
                status: snapshotMatches ? row.check!.status : "pending",
                notes: snapshotMatches ? row.check!.notes : null,
                checkedAt: snapshotMatches ? row.check!.checkedAt : null,
                checkedByName: snapshotMatches ? row.checkedByName : null,
                checklist: snapshotMatches ? row.check!.checklist : null,
            };
        });

        return { success: true, data: files };
    } catch (error) {
        return serverError(error, "load blinding verification files");
    }
}

export async function verifySubmissionFileBlinding(
    fileId: number,
    status: "verified" | "rejected",
    checklist: BlindingChecklist,
    notes: string,
): Promise<ActionResponse> {
    try {
        const session = await getServerSession();
        if (!session?.user || !isStaffRole(session.user.role)) {
            return { success: false, error: "Admin or editor access required." };
        }
        if (!Number.isSafeInteger(fileId) || fileId <= 0 || !["verified", "rejected"].includes(status)) {
            return { success: false, error: "Invalid blinding verification request." };
        }
        if (!checklist || checklistKeys.some((key) => typeof checklist[key] !== "boolean")
            || typeof checklist.supplementaryMaterialReviewed !== "boolean") {
            return { success: false, error: "Complete the blinding review checklist." };
        }
        const cleanNotes = typeof notes === "string" ? notes.trim() : "";
        if (status === "verified" && cleanNotes.length > 2000) {
            return { success: false, error: "Verification notes must be 2,000 characters or fewer." };
        }
        if (status === "rejected" && (cleanNotes.length < 5 || cleanNotes.length > 2000)) {
            return { success: false, error: "Provide a rejection reason between 5 and 2,000 characters." };
        }
        if (status === "verified" && !isCompleteChecklist("blindedManuscript", checklist)) {
            return { success: false, error: "All required blinding checks must be confirmed before verification." };
        }

        const [file] = await db.select({
            id: submissionFiles.id,
            versionId: submissionFiles.versionId,
            fileType: submissionFiles.fileType,
            fileUrl: submissionFiles.fileUrl,
            fileSize: submissionFiles.fileSize,
            submissionId: submissionVersions.submissionId,
        })
            .from(submissionFiles)
            .innerJoin(submissionVersions, eq(submissionFiles.versionId, submissionVersions.id))
            .where(eq(submissionFiles.id, fileId))
            .limit(1);

        if (!file || !REVIEWABLE_FILE_TYPES.includes(file.fileType as (typeof REVIEWABLE_FILE_TYPES)[number])) {
            return { success: false, error: "This file is not eligible for reviewer blinding verification." };
        }
        if (status === "verified" && !isCompleteChecklist(file.fileType as BlindingReviewFile["fileType"], checklist)) {
            return { success: false, error: "The supplementary material check is required for supplementary files." };
        }

        let sourceFileId: number | null = null;
        if (file.fileType === "reviewerPdf") {
            const [source] = await db.select({ id: submissionFiles.id })
                .from(submissionFiles)
                .where(and(
                    eq(submissionFiles.versionId, file.versionId),
                    eq(submissionFiles.fileType, "blindedManuscript"),
                ))
                .limit(1);
            if (!source) return { success: false, error: "A blinded source manuscript is required before verifying the reviewer PDF." };
            sourceFileId = source.id;
        }

        const bytes = await downloadFileFromStorage(file.fileUrl);
        if (bytes.length === 0 || (file.fileSize !== null && file.fileSize > 0 && bytes.length !== file.fileSize)) {
            return { success: false, error: "Stored file size does not match its submission record. Re-upload the file before verification." };
        }
        const fileSha256 = createHash("sha256").update(bytes).digest("hex");
        const checkedAt = new Date();

        await db.insert(submissionFileBlindingChecks).values({
            submissionFileId: file.id,
            versionId: file.versionId,
            sourceFileId,
            fileUrlSnapshot: file.fileUrl,
            fileSizeSnapshot: file.fileSize,
            fileSha256,
            status,
            checklist,
            notes: cleanNotes || null,
            checkedBy: session.user.id,
            checkedAt,
        }).onDuplicateKeyUpdate({
            set: {
                versionId: file.versionId,
                sourceFileId,
                fileUrlSnapshot: file.fileUrl,
                fileSizeSnapshot: file.fileSize,
                fileSha256,
                status,
                checklist,
                notes: cleanNotes || null,
                checkedBy: session.user.id,
                checkedAt,
            },
        });

        await logSubmissionEvent({
            submissionId: file.submissionId,
            eventType: status === "verified" ? "blinding_file_verified" : "blinding_file_rejected",
            userId: session.user.id,
            description: `${file.fileType} ${status} by editorial staff.`,
            metadata: {
                fileId: file.id,
                fileType: file.fileType,
                fileSha256,
                notes: cleanNotes || undefined,
            },
        });

        purgeCacheTags(CACHE_TAGS.SUBMISSION(file.submissionId), CACHE_TAGS.SUBMISSIONS);
        revalidatePath(`/admin/submissions/${file.submissionId}`);
        revalidatePath(`/editor/submissions/${file.submissionId}`);
        revalidatePath("/admin/reviews");
        revalidatePath("/editor/reviews");

        let dispatchedCount = 0;
        if (status === "verified") {
            const dispatchResult = await dispatchVerifiedRevisionInvitationsService(
                getRevisionInvitationServiceDeps(),
                file.submissionId,
                file.versionId,
            );
            dispatchedCount = dispatchResult.dispatchedCount;
            if (dispatchedCount > 0) revalidatePath("/reviewer/reviews");
        }

        const message = status === "verified"
            ? dispatchedCount > 0
                ? `File verified for double-blind review. Dispatched ${dispatchedCount} prepared reviewer invitation(s).`
                : "File verified for double-blind review."
            : "File marked as not suitable for reviewer access.";
        return { success: true, message };
    } catch (error) {
        return serverError(error, "verify submission file blinding");
    }
}

function getRevisionInvitationServiceDeps(): RevisionInvitationServiceDeps {
    return {
        db,
        sendEmailFn: sendEmail,
        renderInvitationEmailFn: ({ reviewerName, title, deadlineStr, paperId, invitationToken }) =>
            emailTemplates.reviewAssignment(reviewerName, title, deadlineStr, paperId, undefined, invitationToken),
        logEventFn: logSubmissionEvent,
        invalidateReviewerCountFn: invalidateReviewerAssignmentsCount,
    };
}

/**
 * Staff-only safe retry for prepared revision invitations or failed/stale-lease invitation emails
 * after Gate D verification has passed. Never holds a DB lock during SMTP and never creates
 * duplicate assignments or in-app notifications.
 */
export async function retryPendingRevisionInvitations(
    submissionId: number,
): Promise<ActionResponse<{ dispatchedCount: number; retriedEmailCount: number }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !isStaffRole(session.user.role)) {
            return { success: false, error: "Admin or editor access required." };
        }
        if (!Number.isSafeInteger(submissionId) || submissionId <= 0) {
            return { success: false, error: "Invalid submission." };
        }

        const result = await retryPendingRevisionInvitationsService(
            getRevisionInvitationServiceDeps(),
            submissionId,
            session.user.id,
        );
        if (!result.success || !result.data) {
            return { success: false, error: result.error || "Unable to retry pending revision invitations." };
        }

        purgeCacheTags(CACHE_TAGS.SUBMISSION(submissionId), CACHE_TAGS.SUBMISSIONS);
        revalidatePath("/reviewer/reviews");
        return {
            success: true,
            data: {
                dispatchedCount: result.data.dispatchedCount,
                retriedEmailCount: result.data.retriedEmailCount,
            },
            message: `Dispatched ${result.data.dispatchedCount} prepared invitation(s) and retried ${result.data.retriedEmailCount} pending email(s).`,
        };
    } catch (error) {
        return serverError(error, "retry pending revision invitations");
    }
}

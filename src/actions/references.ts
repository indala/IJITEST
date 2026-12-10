"use server";
import "server-only";

import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
    articleProductions,
    referenceExtractionRuns,
    publications,
    volumesIssues,
    submissionFiles,
    submissionFileBlindingChecks,
    submissions,
    submissionReferences,
    submissionVersions,
} from "@/db/schema";
import type { ReferenceExtractionRun, SubmissionReference } from "@/db/types";
import { actionError, actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import { getServerSession } from "@/lib/auth";
import { getStorageServiceClient } from "@/lib/storage-service-client";
import { downloadFileFromStorage } from "@/lib/fs-utils";
import type { ReviewSubmissionReferenceInput } from "@/features/submissions/lib/reference-review-policy";
import {
    extractAcceptedSubmissionReferencesService,
    extractPublishedArchiveReferencesService,
    extractSubmissionVersionReferencesService,
    getSubmissionVersionReferencesService,
    reviewSubmissionReferenceService,
    type ReferenceExtractionDeps,
    type ReferenceExtractionTx,
} from "@/features/submissions/lib/reference-extraction-service";

type DrizzleQueryRunner = Pick<typeof db, "select" | "insert" | "update">;

function createDrizzleReferenceTx(runner: DrizzleQueryRunner): ReferenceExtractionTx {
    return {
        async getSubmissionStatusForUpdate(submissionId) {
            const [submission] = await runner
                .select({ status: submissions.status })
                .from(submissions)
                .where(eq(submissions.id, submissionId))
                .for("update")
                .limit(1);
            return submission ?? null;
        },

        async getLatestVersion(submissionId) {
            const [version] = await runner
                .select()
                .from(submissionVersions)
                .where(eq(submissionVersions.submissionId, submissionId))
                .orderBy(desc(submissionVersions.versionNumber))
                .limit(1);
            return version ?? null;
        },

        async getVersionById(submissionId, versionId) {
            const [version] = await runner
                .select()
                .from(submissionVersions)
                .where(and(
                    eq(submissionVersions.id, versionId),
                    eq(submissionVersions.submissionId, submissionId),
                ))
                .limit(1);
            return version ?? null;
        },

        async getAcceptedVersionIdForUpdate(submissionId) {
            const [production] = await runner
                .select({ acceptedVersionId: articleProductions.acceptedVersionId })
                .from(articleProductions)
                .where(eq(articleProductions.submissionId, submissionId))
                .for("update")
                .limit(1);
            return production?.acceptedVersionId ?? null;
        },

        async updateFileContentSha256(input) {
            const updateRes = await runner
                .update(submissionFiles)
                .set({ contentSha256: input.sha256 })
                .where(and(
                    eq(submissionFiles.id, input.fileId),
                    eq(submissionFiles.versionId, input.versionId),
                    eq(submissionFiles.fileUrl, input.fileUrl),
                    isNull(submissionFiles.contentSha256),
                ));
            return (updateRes[0]?.affectedRows ?? 0) > 0;
        },

        async getPendingRunsForVersionForUpdate(versionId) {
            return runner
                .select()
                .from(referenceExtractionRuns)
                .where(and(
                    eq(referenceExtractionRuns.versionId, versionId),
                    eq(referenceExtractionRuns.status, "pending"),
                ))
                .for("update");
        },

        async reclaimExpiredPendingRun(input) {
            const updateRes = await runner
                .update(referenceExtractionRuns)
                .set({
                    status: "failed",
                    errorMessage: input.errorMessage,
                    completedAt: input.now,
                })
                .where(and(
                    eq(referenceExtractionRuns.id, input.runId),
                    eq(referenceExtractionRuns.status, "pending"),
                ));
            return (updateRes[0]?.affectedRows ?? 0) > 0;
        },

        async getLatestRunForVersion(versionId) {
            const [latestRun] = await runner
                .select()
                .from(referenceExtractionRuns)
                .where(eq(referenceExtractionRuns.versionId, versionId))
                .orderBy(desc(referenceExtractionRuns.id))
                .limit(1);
            return latestRun ?? null;
        },

        async getVersionFilesForUpdate(versionId) {
            return runner
                .select()
                .from(submissionFiles)
                .where(eq(submissionFiles.versionId, versionId))
                .for("update");
        },

        async getBlindingCheckForUpdate(submissionFileId) {
            const [check] = await runner
                .select()
                .from(submissionFileBlindingChecks)
                .where(eq(submissionFileBlindingChecks.submissionFileId, submissionFileId))
                .for("update")
                .limit(1);
            return check ?? null;
        },

        async insertPendingRun(input) {
            const [insertedRun] = await runner
                .insert(referenceExtractionRuns)
                .values({
                    submissionId: input.submissionId,
                    versionId: input.versionId,
                    sourceFileId: input.sourceFileId,
                    triggeredByUserId: input.triggeredByUserId,
                    status: "pending",
                    parserName: input.parserName ?? "regex",
                    claimToken: input.claimToken,
                    leaseExpiresAt: input.leaseExpiresAt,
                })
                .$returningId();
            return insertedRun?.id ?? null;
        },

        async markRunFailed(runId, errorMessage, onlyIfPending, claimToken) {
            const conditions = [eq(referenceExtractionRuns.id, runId)];
            if (onlyIfPending) {
                conditions.push(eq(referenceExtractionRuns.status, "pending"));
            }
            if (claimToken) {
                conditions.push(eq(referenceExtractionRuns.claimToken, claimToken));
            }
            await runner
                .update(referenceExtractionRuns)
                .set({
                    status: "failed",
                    errorMessage,
                    completedAt: new Date(),
                })
                .where(conditions.length === 1 ? conditions[0] : and(...conditions));
        },

        async completeRunWithReferences(input) {
            const updateRes = await runner
                .update(referenceExtractionRuns)
                .set({
                    status: input.result.status,
                    parserName: input.result.parserName,
                    parserVersion: input.result.parserVersion,
                    sourceFormat: input.result.sourceFormat,
                    usedCachedPdf: input.result.usedCachedPdf,
                    pageCount: input.result.pageCount,
                    referenceCount: input.result.references.length,
                    warnings: input.result.warnings,
                    completedAt: new Date(),
                })
                .where(and(
                    eq(referenceExtractionRuns.id, input.runId),
                    eq(referenceExtractionRuns.status, "pending"),
                    eq(referenceExtractionRuns.claimToken, input.claimToken),
                ));
            if ((updateRes[0]?.affectedRows ?? 0) === 0) {
                return false;
            }

            if (input.result.references.length > 0) {
                await runner.insert(submissionReferences).values(
                    input.result.references.map((ref) => ({
                        runId: input.runId,
                        submissionId: input.submissionId,
                        versionId: input.versionId,
                        sequenceNumber: ref.sequenceNumber,
                        rawText: ref.rawText,
                        title: ref.title,
                        authors: ref.authors,
                        year: ref.year,
                        journalOrConference: ref.journalOrConference,
                        publisher: ref.publisher,
                        volume: ref.volume,
                        issue: ref.issue,
                        pages: ref.pages,
                        doi: ref.doi,
                        normalizedDoi: ref.normalizedDoi,
                        isbn: ref.isbn,
                        issn: ref.issn,
                        url: ref.url,
                        sourceLocation: ref.sourceLocation,
                        confidence: ref.confidence,
                        warnings: ref.warnings,
                        verificationStatus: "unverified" as const,
                    })),
                );
            }
            return true;
        },

        async getRunById(runId) {
            const [run] = await runner
                .select()
                .from(referenceExtractionRuns)
                .where(eq(referenceExtractionRuns.id, runId))
                .limit(1);
            return run ?? null;
        },

        async getReferencesForRun(runId) {
            return runner
                .select()
                .from(submissionReferences)
                .where(eq(submissionReferences.runId, runId))
                .orderBy(asc(submissionReferences.sequenceNumber));
        },

        async getReferenceById(referenceId, submissionId) {
            const [existing] = await runner
                .select()
                .from(submissionReferences)
                .where(and(
                    eq(submissionReferences.id, referenceId),
                    eq(submissionReferences.submissionId, submissionId),
                ))
                .limit(1);
            return existing ?? null;
        },

        async updateReviewedReference(input) {
            await runner
                .update(submissionReferences)
                .set({
                    title: input.title,
                    authors: input.authors,
                    year: input.year,
                    journalOrConference: input.journalOrConference,
                    publisher: input.publisher,
                    volume: input.volume,
                    issue: input.issue,
                    pages: input.pages,
                    doi: input.doi,
                    normalizedDoi: input.normalizedDoi,
                    isbn: input.isbn,
                    issn: input.issn,
                    url: input.url,
                    verificationStatus: input.verificationStatus,
                    verifiedByUserId: input.verifiedByUserId,
                    verifiedAt: input.verifiedAt,
                })
                .where(and(
                    eq(submissionReferences.id, input.referenceId),
                    eq(submissionReferences.submissionId, input.submissionId),
                    eq(submissionReferences.versionId, input.versionId),
                    eq(submissionReferences.runId, input.runId),
                ));

            const [savedReference] = await runner
                .select()
                .from(submissionReferences)
                .where(and(
                    eq(submissionReferences.id, input.referenceId),
                    eq(submissionReferences.submissionId, input.submissionId),
                    eq(submissionReferences.versionId, input.versionId),
                    eq(submissionReferences.runId, input.runId),
                ))
                .limit(1);
            return savedReference ?? null;
        },
    };
}

function getReferenceExtractionDeps(): ReferenceExtractionDeps {
    return {
        getSession: getServerSession,
        withTransaction: (_submissionId, fn) => db.transaction((tx) => fn(createDrizzleReferenceTx(tx))),
        readOnlyStore: () => createDrizzleReferenceTx(db),
        extractReferencesRegex: (fileUrl, expectedSha256) =>
            getStorageServiceClient().extractReferencesRegex(fileUrl, expectedSha256),
        extractReferencesGrobid: (fileUrl, expectedSha256, cachedPdfUrl, expectedCachedPdfSha256) =>
            getStorageServiceClient().extractReferences(fileUrl, expectedSha256, cachedPdfUrl, expectedCachedPdfSha256),
        downloadFile: downloadFileFromStorage,
        revalidateSubmissionPaths: (submissionId) => {
            revalidatePath(`/admin/submissions/${submissionId}`);
            revalidatePath(`/editor/submissions/${submissionId}`);
            revalidatePath('/archives', 'layout');
            revalidatePath('/archives/[volume]/[issue]/[paperId]', 'page');
        },
        markRunFailedOutsideTx: async (runId, claimToken, errorMessage) => {
            await db
                .update(referenceExtractionRuns)
                .set({
                    status: "failed",
                    errorMessage,
                    completedAt: new Date(),
                })
                .where(and(
                    eq(referenceExtractionRuns.id, runId),
                    eq(referenceExtractionRuns.status, "pending"),
                    eq(referenceExtractionRuns.claimToken, claimToken),
                ));
        },
    };
}

export async function extractSubmissionVersionReferences(
    submissionId: number,
    versionId?: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun; references: SubmissionReference[] }>> {
    return extractSubmissionVersionReferencesService(
        getReferenceExtractionDeps(),
        submissionId,
        versionId,
    );
}

export async function extractAcceptedSubmissionReferences(
    submissionId: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun; references: SubmissionReference[] }>> {
    return extractAcceptedSubmissionReferencesService(
        getReferenceExtractionDeps(),
        submissionId,
    );
}

export async function getSubmissionVersionReferences(
    submissionId: number,
    versionId?: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun | null; references: SubmissionReference[] }>> {
    return getSubmissionVersionReferencesService(
        getReferenceExtractionDeps(),
        submissionId,
        versionId,
    );
}

/** Saves editorial corrections and an explicit verification/exclusion decision for one candidate. */
export async function reviewSubmissionReference(
    input: ReviewSubmissionReferenceInput,
): Promise<ActionResponse<SubmissionReference>> {
    return reviewSubmissionReferenceService(getReferenceExtractionDeps(), input);
}


/** Admin/editor-only legacy bibliography extraction for already published archive papers. */
export async function extractPublishedArchiveReferences(
    submissionId: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun; references: SubmissionReference[] }>> {
    return extractPublishedArchiveReferencesService(getReferenceExtractionDeps(), submissionId);
}


/** Processes a small, bounded batch of legacy published papers with missing/failed bibliography extraction. */
export async function backfillPublishedArchiveReferencesBatch(
    batchSize = 3,
): Promise<ActionResponse<{
    processed: number;
    remaining: number;
    outcomes: Array<{ paperId: string; status: "completed" | "failed"; message: string }>;
}>> {
    try {
        const session = await getServerSession();
        if (!session?.user || (session.user.role !== "admin" && session.user.role !== "editor")) {
            return actionError("Unauthorized");
        }

        const safeBatchSize = Math.min(5, Math.max(1, Math.floor(batchSize)));
        const rows = await db.select({
            submissionId: submissions.id,
            paperId: submissions.paperId,
            versionId: submissionVersions.id,
            versionNumber: submissionVersions.versionNumber,
        })
            .from(submissions)
            .innerJoin(publications, eq(publications.submissionId, submissions.id))
            .innerJoin(volumesIssues, and(
                eq(publications.issueId, volumesIssues.id),
                eq(volumesIssues.status, "published"),
            ))
            .innerJoin(submissionVersions, eq(submissionVersions.submissionId, submissions.id))
            .innerJoin(submissionFiles, and(
                eq(submissionFiles.versionId, submissionVersions.id),
                eq(submissionFiles.fileType, "pdfVersion"),
            ))
            .where(eq(submissions.status, "published"))
            .orderBy(asc(submissions.id), desc(submissionVersions.versionNumber));

        const latestBySubmission = new Map<number, typeof rows[number]>();
        for (const row of rows) {
            if (!latestBySubmission.has(row.submissionId)) {
                latestBySubmission.set(row.submissionId, row);
            }
        }

        const eligible: typeof rows = [];
        for (const row of latestBySubmission.values()) {
            const [latestRun] = await db.select({ status: referenceExtractionRuns.status })
                .from(referenceExtractionRuns)
                .where(eq(referenceExtractionRuns.versionId, row.versionId))
                .orderBy(desc(referenceExtractionRuns.id))
                .limit(1);
            if (!latestRun) eligible.push(row);
        }

        const batch = eligible.slice(0, safeBatchSize);
        const outcomes: Array<{ paperId: string; status: "completed" | "failed"; message: string }> = [];
        for (const paper of batch) {
            const result = await extractPublishedArchiveReferencesService(getReferenceExtractionDeps(), paper.submissionId);
            if (result.success && result.data) {
                const message = result.data.run.status === "scanned_no_text"
                    ? "Published PDF has no extractable text. OCR was not attempted."
                    : result.data.references.length > 0
                        ? `Saved ${result.data.references.length} unverified reference candidate(s).`
                        : "Extraction completed but no bibliography entries were detected.";
                outcomes.push({
                    paperId: paper.paperId,
                    status: "completed",
                    message,
                });
            } else {
                outcomes.push({
                    paperId: paper.paperId,
                    status: "failed",
                    message: result.success ? "Extraction returned no result." : result.error,
                });
            }
        }

        return actionSuccess({
            processed: batch.length,
            remaining: Math.max(0, eligible.length - batch.length),
            outcomes,
        });
    } catch (error) {
        return serverError(error, "backfill published archive references");
    }
}

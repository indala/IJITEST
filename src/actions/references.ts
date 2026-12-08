"use server";
import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
    referenceExtractionRuns,
    submissionFiles,
    submissionFileBlindingChecks,
    submissions,
    submissionReferences,
    submissionVersions,
} from "@/db/schema";
import type { ReferenceExtractionRun, SubmissionReference } from "@/db/types";
import type { ActionResponse } from "@/lib/action-response";
import { getServerSession } from "@/lib/auth";
import { getStorageServiceClient } from "@/lib/storage-service-client";
import type { ReviewSubmissionReferenceInput } from "@/features/submissions/lib/reference-review-policy";
import {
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

        async hasPendingRun(versionId) {
            const [pendingRun] = await runner
                .select({ id: referenceExtractionRuns.id })
                .from(referenceExtractionRuns)
                .where(and(
                    eq(referenceExtractionRuns.versionId, versionId),
                    eq(referenceExtractionRuns.status, "pending"),
                ))
                .limit(1);
            return Boolean(pendingRun);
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
                    parserName: "regex",
                })
                .$returningId();
            return insertedRun?.id ?? null;
        },

        async markRunFailed(runId, errorMessage, onlyIfPending) {
            const predicate = onlyIfPending
                ? and(
                    eq(referenceExtractionRuns.id, runId),
                    eq(referenceExtractionRuns.status, "pending"),
                )
                : eq(referenceExtractionRuns.id, runId);
            await runner
                .update(referenceExtractionRuns)
                .set({
                    status: "failed",
                    errorMessage,
                    completedAt: new Date(),
                })
                .where(predicate);
        },

        async completeRunWithReferences(input) {
            await runner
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
                ));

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
        revalidateSubmissionPaths: (submissionId) => {
            revalidatePath(`/admin/submissions/${submissionId}`);
            revalidatePath(`/editor/submissions/${submissionId}`);
        },
        markRunFailedOutsideTx: async (runId, errorMessage) => {
            await db
                .update(referenceExtractionRuns)
                .set({
                    status: "failed",
                    errorMessage,
                    completedAt: new Date(),
                })
                .where(eq(referenceExtractionRuns.id, runId));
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

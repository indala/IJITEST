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
import { actionError, actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import { getServerSession } from "@/lib/auth";
import { getErrorMessage } from "@/lib/utils";
import { getStorageServiceClient } from "@/lib/storage-service-client";
import {
    isCurrentVerifiedBlindingSnapshot,
    isReviewStageStatus,
    validateReferenceReviewInput,
    type ReviewSubmissionReferenceInput,
} from "@/features/submissions/lib/reference-review-policy";

const STAFF_ROLES = new Set(["admin", "editor"]);

async function resolveTargetVersion(submissionId: number, versionId?: number) {
    if (versionId !== undefined) {
        const [version] = await db
            .select()
            .from(submissionVersions)
            .where(
                and(
                    eq(submissionVersions.id, versionId),
                    eq(submissionVersions.submissionId, submissionId),
                ),
            )
            .limit(1);
        return version ?? null;
    }

    const [latestVersion] = await db
        .select()
        .from(submissionVersions)
        .where(eq(submissionVersions.submissionId, submissionId))
        .orderBy(desc(submissionVersions.versionNumber))
        .limit(1);
    return latestVersion ?? null;
}

export async function extractSubmissionVersionReferences(
    submissionId: number,
    versionId?: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun; references: SubmissionReference[] }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !STAFF_ROLES.has(session.user.role)) {
            return actionError("Unauthorized");
        }

        const version = await resolveTargetVersion(submissionId, versionId);
        if (!version) {
            return actionError("Submission version not found.");
        }

        const [submission] = await db
            .select({ status: submissions.status })
            .from(submissions)
            .where(eq(submissions.id, submissionId))
            .limit(1);
        if (!submission) return actionError("Submission not found.");
        if (!isReviewStageStatus(submission.status)) {
            return actionError("Review-stage regex extraction is available only before editorial acceptance.");
        }

        const files = await db
            .select()
            .from(submissionFiles)
            .where(eq(submissionFiles.versionId, version.id));
        const reviewerPdf = files.find((file) => file.fileType === "reviewerPdf");
        const blindedSource = files.find((file) => file.fileType === "blindedManuscript");
        if (!reviewerPdf || !blindedSource) {
            return actionError("A blinded manuscript and its reviewer PDF are required before reference extraction.");
        }

        const [reviewerPdfCheck] = await db
            .select()
            .from(submissionFileBlindingChecks)
            .where(eq(submissionFileBlindingChecks.submissionFileId, reviewerPdf.id))
            .limit(1);
        const [blindedSourceCheck] = await db
            .select()
            .from(submissionFileBlindingChecks)
            .where(eq(submissionFileBlindingChecks.submissionFileId, blindedSource.id))
            .limit(1);

        if (!isCurrentVerifiedBlindingSnapshot(reviewerPdf, reviewerPdfCheck, version.id)
            || !isCurrentVerifiedBlindingSnapshot(blindedSource, blindedSourceCheck, version.id)
            || reviewerPdfCheck?.sourceFileId !== blindedSource.id) {
            return actionError("The reviewer PDF and blinded source must have current, hash-bound editorial verification before extraction.");
        }

        const [insertedRun] = await db
            .insert(referenceExtractionRuns)
            .values({
                submissionId,
                versionId: version.id,
                sourceFileId: reviewerPdf.id,
                triggeredByUserId: session.user.id,
                status: "pending",
                parserName: "regex",
            })
            .$returningId();

        const runId = insertedRun?.id;
        if (!runId) {
            return actionError("Failed to create reference extraction run.");
        }

        try {
            const result = await getStorageServiceClient().extractReferencesRegex(
                reviewerPdf.fileUrl,
                reviewerPdfCheck.fileSha256,
            );

            await db.transaction(async (tx) => {
                await tx
                    .update(referenceExtractionRuns)
                    .set({
                        status: result.status,
                        parserName: result.parserName,
                        parserVersion: result.parserVersion,
                        sourceFormat: result.sourceFormat,
                        usedCachedPdf: result.usedCachedPdf,
                        pageCount: result.pageCount,
                        referenceCount: result.references.length,
                        warnings: result.warnings,
                        completedAt: new Date(),
                    })
                    .where(eq(referenceExtractionRuns.id, runId));

                if (result.references.length > 0) {
                    await tx.insert(submissionReferences).values(
                        result.references.map((ref) => ({
                            runId,
                            submissionId,
                            versionId: version.id,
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
            });

            const [savedRun] = await db
                .select()
                .from(referenceExtractionRuns)
                .where(eq(referenceExtractionRuns.id, runId))
                .limit(1);

            const savedRefs = await db
                .select()
                .from(submissionReferences)
                .where(eq(submissionReferences.runId, runId))
                .orderBy(asc(submissionReferences.sequenceNumber));

            if (!savedRun) {
                return actionError("Extraction run completed but could not be reloaded.");
            }

            revalidatePath(`/admin/submissions/${submissionId}`);
            revalidatePath(`/editor/submissions/${submissionId}`);

            return actionSuccess({ run: savedRun, references: savedRefs });
        } catch (extractionError: unknown) {
            await db
                .update(referenceExtractionRuns)
                .set({
                    status: "failed",
                    errorMessage: getErrorMessage(extractionError),
                    completedAt: new Date(),
                })
                .where(eq(referenceExtractionRuns.id, runId));
            throw extractionError;
        }
    } catch (error) {
        return serverError(error, "extract submission references");
    }
}

export async function getSubmissionVersionReferences(
    submissionId: number,
    versionId?: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun | null; references: SubmissionReference[] }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !STAFF_ROLES.has(session.user.role)) {
            return actionError("Unauthorized");
        }

        const version = await resolveTargetVersion(submissionId, versionId);
        if (!version) {
            return actionError("Submission version not found.");
        }

        const [latestRun] = await db
            .select()
            .from(referenceExtractionRuns)
            .where(eq(referenceExtractionRuns.versionId, version.id))
            .orderBy(desc(referenceExtractionRuns.id))
            .limit(1);

        if (!latestRun) {
            return actionSuccess({ run: null, references: [] });
        }

        const references = await db
            .select()
            .from(submissionReferences)
            .where(eq(submissionReferences.runId, latestRun.id))
            .orderBy(asc(submissionReferences.sequenceNumber));

        return actionSuccess({ run: latestRun, references });
    } catch (error) {
        return serverError(error, "load submission references");
    }
}


function cleanReferenceField(value: string | null | undefined, maxLength: number): string | null {
    const cleaned = value?.trim() ?? "";
    if (!cleaned) return null;
    return cleaned.slice(0, maxLength);
}

/** Saves editorial corrections and an explicit verification/exclusion decision for one candidate. */
export async function reviewSubmissionReference(
    input: ReviewSubmissionReferenceInput,
): Promise<ActionResponse<SubmissionReference>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !STAFF_ROLES.has(session.user.role)) {
            return actionError("Unauthorized");
        }
        const validationError = validateReferenceReviewInput(input);
        if (validationError) return actionError(validationError);

        const [existing] = await db
            .select()
            .from(submissionReferences)
            .where(and(
                eq(submissionReferences.id, input.referenceId),
                eq(submissionReferences.submissionId, input.submissionId),
            ))
            .limit(1);
        if (!existing) return actionError("Reference candidate not found for this submission.");

        const authors = (input.authorsText ?? "")
            .split(/[;\n]+/)
            .map((name) => name.trim())
            .filter(Boolean)
            .slice(0, 40)
            .map((fullName) => ({
                fullName: fullName.slice(0, 500),
                firstName: null,
                middleName: null,
                lastName: null,
            }));
        const doi = cleanReferenceField(input.doi, 255);
        const normalizedDoi = doi
            ? doi.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i, "").toLowerCase()
            : null;
        const title = cleanReferenceField(input.title, 10_000);
        const journalOrConference = cleanReferenceField(input.journalOrConference, 10_000);
        const publisher = cleanReferenceField(input.publisher, 255);

        await db
            .update(submissionReferences)
            .set({
                title,
                authors,
                year: input.year ?? null,
                journalOrConference,
                publisher,
                volume: cleanReferenceField(input.volume, 50),
                issue: cleanReferenceField(input.issue, 50),
                pages: cleanReferenceField(input.pages, 100),
                doi,
                normalizedDoi,
                isbn: cleanReferenceField(input.isbn, 64),
                issn: cleanReferenceField(input.issn, 64),
                url: cleanReferenceField(input.url, 1000),
                verificationStatus: input.verificationStatus,
                verifiedByUserId: session.user.id,
                verifiedAt: new Date(),
            })
            .where(and(
                eq(submissionReferences.id, input.referenceId),
                eq(submissionReferences.submissionId, input.submissionId),
            ));

        const [savedReference] = await db
            .select()
            .from(submissionReferences)
            .where(eq(submissionReferences.id, input.referenceId))
            .limit(1);
        if (!savedReference) return actionError("Reference was updated but could not be reloaded.");

        revalidatePath(`/admin/submissions/${input.submissionId}`);
        revalidatePath(`/editor/submissions/${input.submissionId}`);
        return actionSuccess(savedReference, "Reference review saved.");
    } catch (error) {
        return serverError(error, "review submission reference");
    }
}

import type {
    ReferenceExtractionRun,
    SubmissionFile,
    SubmissionFileBlindingCheck,
    SubmissionReference,
    Version,
} from "@/db/types";
import { actionError, actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import type { ExtractReferencesResponse } from "@/lib/storage-service-client";
import { getErrorMessage } from "@/lib/utils";
import {
    isCurrentVerifiedBlindingSnapshot,
    isReferenceStaffRole,
    isReviewerPdfBoundToBlindedSource,
    isReviewStageStatus,
    validateReferenceExtractionClaim,
    validateReferenceReviewInput,
    validateReferenceReviewState,
    type ReviewSubmissionReferenceInput,
} from "./reference-review-policy";

export interface ReferenceSession {
    user?: {
        id: string;
        role: string;
    } | null;
}

export interface ReferenceExtractionTx {
    getSubmissionStatusForUpdate(submissionId: number): Promise<{ status: string } | null>;
    getLatestVersion(submissionId: number): Promise<Version | null>;
    getVersionById(submissionId: number, versionId: number): Promise<Version | null>;
    hasPendingRun(versionId: number): Promise<boolean>;
    getLatestRunForVersion(versionId: number): Promise<ReferenceExtractionRun | null>;
    getVersionFilesForUpdate(versionId: number): Promise<SubmissionFile[]>;
    getBlindingCheckForUpdate(submissionFileId: number): Promise<SubmissionFileBlindingCheck | null>;
    insertPendingRun(input: {
        submissionId: number;
        versionId: number;
        sourceFileId: number;
        triggeredByUserId: string;
    }): Promise<number | null>;
    markRunFailed(runId: number, errorMessage: string, onlyIfPending: boolean): Promise<void>;
    completeRunWithReferences(input: {
        runId: number;
        submissionId: number;
        versionId: number;
        result: ExtractReferencesResponse;
    }): Promise<void>;
    getRunById(runId: number): Promise<ReferenceExtractionRun | null>;
    getReferencesForRun(runId: number): Promise<SubmissionReference[]>;
    getReferenceById(referenceId: number, submissionId: number): Promise<SubmissionReference | null>;
    updateReviewedReference(input: {
        referenceId: number;
        submissionId: number;
        versionId: number;
        runId: number;
        title: string | null;
        authors: Array<{
            fullName: string;
            firstName: string | null;
            middleName: string | null;
            lastName: string | null;
        }>;
        year: number | null;
        journalOrConference: string | null;
        publisher: string | null;
        volume: string | null;
        issue: string | null;
        pages: string | null;
        doi: string | null;
        normalizedDoi: string | null;
        isbn: string | null;
        issn: string | null;
        url: string | null;
        verificationStatus: ReviewSubmissionReferenceInput["verificationStatus"];
        verifiedByUserId: string;
        verifiedAt: Date;
    }): Promise<SubmissionReference | null>;
}

export interface ReferenceExtractionDeps {
    getSession: () => Promise<ReferenceSession | null>;
    withTransaction: <T>(submissionId: number, fn: (tx: ReferenceExtractionTx) => Promise<T>) => Promise<T>;
    readOnlyStore: () => ReferenceExtractionTx;
    extractReferencesRegex: (fileUrl: string, expectedSha256: string) => Promise<ExtractReferencesResponse>;
    revalidateSubmissionPaths: (submissionId: number) => void;
    markRunFailedOutsideTx: (runId: number, errorMessage: string) => Promise<void>;
}

function cleanReferenceField(value: string | null | undefined, maxLength: number): string | null {
    const cleaned = value?.trim() ?? "";
    if (!cleaned) return null;
    return cleaned.slice(0, maxLength);
}

async function resolveTargetVersion(
    store: ReferenceExtractionTx,
    submissionId: number,
    versionId?: number,
): Promise<Version | null> {
    if (versionId !== undefined) {
        return store.getVersionById(submissionId, versionId);
    }
    return store.getLatestVersion(submissionId);
}

export async function extractSubmissionVersionReferencesService(
    deps: ReferenceExtractionDeps,
    submissionId: number,
    versionId?: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun; references: SubmissionReference[] }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isReferenceStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const userId = session.user.id;

        // Serialize claims per submission so concurrent requests cannot create duplicate pending runs.
        const claim = await deps.withTransaction(submissionId, async (tx) => {
            const submission = await tx.getSubmissionStatusForUpdate(submissionId);
            if (!submission) return { error: "Submission not found." as const };

            const latestVersion = await tx.getLatestVersion(submissionId);
            const version = versionId === undefined || latestVersion?.id === versionId
                ? latestVersion
                : null;
            if (!version) {
                return { error: "Only the latest submission version is eligible for review-stage reference extraction." as const };
            }

            const pendingRun = await tx.hasPendingRun(version.id);
            const claimError = validateReferenceExtractionClaim(submission.status, pendingRun);
            if (claimError) return { error: claimError };

            const files = await tx.getVersionFilesForUpdate(version.id);
            const reviewerPdf = files.find((file) => file.fileType === "reviewerPdf");
            const blindedSource = files.find((file) => file.fileType === "blindedManuscript");
            if (!reviewerPdf || !blindedSource) {
                return { error: "A blinded manuscript and its reviewer PDF are required before reference extraction." as const };
            }

            const reviewerPdfCheck = await tx.getBlindingCheckForUpdate(reviewerPdf.id);
            const blindedSourceCheck = await tx.getBlindingCheckForUpdate(blindedSource.id);

            if (!isCurrentVerifiedBlindingSnapshot(reviewerPdf, reviewerPdfCheck, version.id)
                || !isCurrentVerifiedBlindingSnapshot(blindedSource, blindedSourceCheck, version.id)
                || !isReviewerPdfBoundToBlindedSource(reviewerPdfCheck?.sourceFileId, blindedSource.id)) {
                return { error: "The reviewer PDF and blinded source must have current, hash-bound editorial verification before extraction." as const };
            }

            const runId = await tx.insertPendingRun({
                submissionId,
                versionId: version.id,
                sourceFileId: reviewerPdf.id,
                triggeredByUserId: userId,
            });
            if (!runId) return { error: "Failed to create reference extraction run." as const };

            return {
                runId,
                version,
                reviewerPdf,
                fileSha256: reviewerPdfCheck!.fileSha256,
            };
        });
        if ("error" in claim) return actionError(claim.error);

        const { runId, version, reviewerPdf, fileSha256 } = claim;

        try {
            const result = await deps.extractReferencesRegex(
                reviewerPdf.fileUrl,
                fileSha256,
            );

            // Revalidate the workflow state and source snapshot after the external parser returns.
            // A decision or new version may have been created while the parser was running.
            const completionError = await deps.withTransaction(submissionId, async (tx) => {
                const currentSubmission = await tx.getSubmissionStatusForUpdate(submissionId);
                const latestVersion = await tx.getLatestVersion(submissionId);
                const latestRun = await tx.getLatestRunForVersion(version.id);

                let validationError: string | null = null;
                if (!currentSubmission) {
                    validationError = "Submission no longer exists.";
                } else if (!isReviewStageStatus(currentSubmission.status)) {
                    validationError = "The submission was accepted or moved out of review while extraction was running. No candidates were saved.";
                } else if (latestVersion?.id !== version.id) {
                    validationError = "A newer submission version was created while extraction was running. No candidates were saved.";
                } else if (latestRun?.id !== runId) {
                    validationError = "A newer extraction run superseded this run. No candidates were saved.";
                }

                const currentFiles = validationError
                    ? []
                    : await tx.getVersionFilesForUpdate(version.id);
                const currentReviewerPdf = currentFiles.find((file) => file.fileType === "reviewerPdf");
                const currentBlindedSource = currentFiles.find((file) => file.fileType === "blindedManuscript");
                if (!validationError && (!currentReviewerPdf || !currentBlindedSource || currentReviewerPdf.id !== reviewerPdf.id)) {
                    validationError = "The verified reviewer PDF changed while extraction was running. No candidates were saved.";
                }

                if (!validationError && currentReviewerPdf && currentBlindedSource) {
                    const currentReviewerCheck = await tx.getBlindingCheckForUpdate(currentReviewerPdf.id);
                    const currentSourceCheck = await tx.getBlindingCheckForUpdate(currentBlindedSource.id);
                    if (!isCurrentVerifiedBlindingSnapshot(currentReviewerPdf, currentReviewerCheck, version.id)
                        || !isCurrentVerifiedBlindingSnapshot(currentBlindedSource, currentSourceCheck, version.id)
                        || !isReviewerPdfBoundToBlindedSource(currentReviewerCheck?.sourceFileId, currentBlindedSource.id)
                        || currentReviewerCheck?.fileSha256 !== fileSha256) {
                        validationError = "The reviewer PDF blinding verification changed while extraction was running. No candidates were saved.";
                    }
                }

                if (validationError) {
                    await tx.markRunFailed(runId, validationError, true);
                    return validationError;
                }

                await tx.completeRunWithReferences({
                    runId,
                    submissionId,
                    versionId: version.id,
                    result,
                });
                return null;
            });
            if (completionError) return actionError(completionError);

            const store = deps.readOnlyStore();
            const savedRun = await store.getRunById(runId);
            const savedRefs = await store.getReferencesForRun(runId);

            if (!savedRun) {
                return actionError("Extraction run completed but could not be reloaded.");
            }

            deps.revalidateSubmissionPaths(submissionId);
            return actionSuccess({ run: savedRun, references: savedRefs });
        } catch (extractionError: unknown) {
            await deps.markRunFailedOutsideTx(runId, getErrorMessage(extractionError));
            throw extractionError;
        }
    } catch (error) {
        return serverError(error, "extract submission references");
    }
}

export async function getSubmissionVersionReferencesService(
    deps: ReferenceExtractionDeps,
    submissionId: number,
    versionId?: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun | null; references: SubmissionReference[] }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isReferenceStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }

        const store = deps.readOnlyStore();
        const version = await resolveTargetVersion(store, submissionId, versionId);
        if (!version) {
            return actionError("Submission version not found.");
        }

        const latestRun = await store.getLatestRunForVersion(version.id);
        if (!latestRun) {
            return actionSuccess({ run: null, references: [] });
        }

        const references = await store.getReferencesForRun(latestRun.id);
        return actionSuccess({ run: latestRun, references });
    } catch (error) {
        return serverError(error, "load submission references");
    }
}

export async function reviewSubmissionReferenceService(
    deps: ReferenceExtractionDeps,
    input: ReviewSubmissionReferenceInput,
): Promise<ActionResponse<SubmissionReference>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isReferenceStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const userId = session.user.id;
        const validationError = validateReferenceReviewInput(input);
        if (validationError) return actionError(validationError);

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

        const reviewResult = await deps.withTransaction(input.submissionId, async (tx) => {
            const submission = await tx.getSubmissionStatusForUpdate(input.submissionId);
            if (!submission) return { error: "Submission not found." as const };

            const latestVersion = await tx.getLatestVersion(input.submissionId);
            const existing = await tx.getReferenceById(input.referenceId, input.submissionId);
            if (!existing) return { error: "Reference candidate not found for this submission." as const };

            const latestRun = latestVersion
                ? await tx.getLatestRunForVersion(latestVersion.id)
                : null;
            const latestRunForSubmission = latestRun?.submissionId === input.submissionId ? latestRun : null;
            const stateError = validateReferenceReviewState({
                submissionStatus: submission.status,
                latestVersionId: latestVersion?.id ?? null,
                referenceVersionId: existing.versionId,
                referenceRunId: existing.runId,
                latestRunId: latestRunForSubmission?.id ?? null,
                latestRunStatus: latestRunForSubmission?.status ?? null,
            });
            if (stateError) return { error: stateError };

            const savedReference = await tx.updateReviewedReference({
                referenceId: input.referenceId,
                submissionId: input.submissionId,
                versionId: existing.versionId,
                runId: existing.runId,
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
                verifiedByUserId: userId,
                verifiedAt: new Date(),
            });
            if (!savedReference) return { error: "Reference review could not be reloaded after saving." as const };
            return { reference: savedReference };
        });
        if ("error" in reviewResult) return actionError(reviewResult.error);

        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(reviewResult.reference, "Reference review saved.");
    } catch (error) {
        return serverError(error, "review submission reference");
    }
}

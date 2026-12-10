import { randomUUID } from "node:crypto";
import { sha256Bytes } from "@/lib/file-integrity";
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
    isReferenceExtractionLeaseActive,
    isReferenceStaffRole,
    isReviewerPdfBoundToBlindedSource,
    isReviewStageStatus,
    REFERENCE_EXTRACTION_LEASE_TTL_MS,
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
    getAcceptedVersionIdForUpdate(submissionId: number): Promise<number | null>;
    updateFileContentSha256(input: { fileId: number; versionId: number; fileUrl: string; sha256: string }): Promise<boolean>;
    getPendingRunsForVersionForUpdate(versionId: number): Promise<ReferenceExtractionRun[]>;
    reclaimExpiredPendingRun(input: {
        runId: number;
        now: Date;
        errorMessage: string;
    }): Promise<boolean>;
    getLatestRunForVersion(versionId: number): Promise<ReferenceExtractionRun | null>;
    getVersionFilesForUpdate(versionId: number): Promise<SubmissionFile[]>;
    getBlindingCheckForUpdate(submissionFileId: number): Promise<SubmissionFileBlindingCheck | null>;
    insertPendingRun(input: {
        submissionId: number;
        versionId: number;
        sourceFileId: number;
        triggeredByUserId: string;
        claimToken: string;
        leaseExpiresAt: Date;
        parserName?: string;
    }): Promise<number | null>;
    markRunFailed(
        runId: number,
        errorMessage: string,
        onlyIfPending: boolean,
        claimToken?: string,
    ): Promise<void>;
    completeRunWithReferences(input: {
        runId: number;
        claimToken: string;
        submissionId: number;
        versionId: number;
        result: ExtractReferencesResponse;
    }): Promise<boolean>;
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
    extractReferencesGrobid?: (fileUrl: string, expectedSha256: string, cachedPdfUrl?: string, expectedCachedPdfSha256?: string) => Promise<ExtractReferencesResponse>;
    downloadFile?: (fileUrl: string) => Promise<Buffer>;
    revalidateSubmissionPaths: (submissionId: number) => void;
    markRunFailedOutsideTx: (runId: number, claimToken: string, errorMessage: string) => Promise<void>;
    now?: () => Date;
    generateClaimToken?: () => string;
    leaseTtlMs?: number;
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
            console.warn("[Archive Reference Extraction Rejected]", {
                submissionId,
                hasSession: Boolean(session?.user),
                role: session?.user?.role ?? null,
                reason: "unauthorized",
            });
            return actionError("Unauthorized");
        }
        const userId = session.user.id;

        const nowFn = deps.now ?? (() => new Date());
        const leaseTtlMs = deps.leaseTtlMs ?? REFERENCE_EXTRACTION_LEASE_TTL_MS;
        const generateClaimToken = deps.generateClaimToken ?? (() => randomUUID());

        // Serialize claims per submission so concurrent requests cannot create duplicate pending runs.
        const claim = await deps.withTransaction(submissionId, async (tx) => {
            const claimNow = nowFn();
            const submission = await tx.getSubmissionStatusForUpdate(submissionId);
            if (!submission) return { error: "Submission not found." as const };

            const latestVersion = await tx.getLatestVersion(submissionId);
            const version = versionId === undefined || latestVersion?.id === versionId
                ? latestVersion
                : null;
            if (!version) {
                return { error: "Only the latest submission version is eligible for review-stage reference extraction." as const };
            }

            const pendingRuns = await tx.getPendingRunsForVersionForUpdate(version.id);
            const hasActivePendingRun = pendingRuns.some((pendingRun) =>
                isReferenceExtractionLeaseActive(pendingRun, claimNow, leaseTtlMs));
            const claimError = validateReferenceExtractionClaim(submission.status, hasActivePendingRun);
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

            for (const expiredRun of pendingRuns) {
                await tx.reclaimExpiredPendingRun({
                    runId: expiredRun.id,
                    now: claimNow,
                    errorMessage: "Extraction lease expired before completion.",
                });
            }

            const claimToken = generateClaimToken();
            const leaseExpiresAt = new Date(claimNow.getTime() + leaseTtlMs);
            const runId = await tx.insertPendingRun({
                submissionId,
                versionId: version.id,
                sourceFileId: reviewerPdf.id,
                triggeredByUserId: userId,
                claimToken,
                leaseExpiresAt,
            });
            if (!runId) return { error: "Failed to create reference extraction run." as const };

            return {
                runId,
                claimToken,
                version,
                reviewerPdf,
                fileSha256: reviewerPdfCheck!.fileSha256,
            };
        });
        if ("error" in claim) {
            console.warn("[Archive Reference Extraction Claim Rejected]", {
                submissionId,
                reason: claim.error,
            });
            return actionError(claim.error);
        }

        const { runId, claimToken, version, reviewerPdf, fileSha256 } = claim;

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
                } else if (latestRun?.id !== runId || latestRun?.claimToken !== claimToken) {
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
                    await tx.markRunFailed(runId, validationError, true, claimToken);
                    return validationError;
                }

                const completed = await tx.completeRunWithReferences({
                    runId,
                    claimToken,
                    submissionId,
                    versionId: version.id,
                    result,
                });
                if (!completed) {
                    return "This extraction run was reclaimed or superseded before completion. No candidates were saved.";
                }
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
            await deps.markRunFailedOutsideTx(runId, claimToken, getErrorMessage(extractionError));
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
            console.warn("[Archive Reference Extraction Rejected]", {
                submissionId,
                hasSession: Boolean(session?.user),
                role: session?.user?.role ?? null,
                reason: "unauthorized",
            });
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
            const acceptedVersionId = submission.status === "accepted" || submission.status === "published"
                ? await tx.getAcceptedVersionIdForUpdate(input.submissionId)
                : null;
            const authoritativeVersionId = isReviewStageStatus(submission.status)
                ? latestVersion?.id ?? null
                : acceptedVersionId;
            const existing = await tx.getReferenceById(input.referenceId, input.submissionId);
            if (!existing) return { error: "Reference candidate not found for this submission." as const };

            const latestRun = authoritativeVersionId
                ? await tx.getLatestRunForVersion(authoritativeVersionId)
                : null;
            const latestRunForSubmission = latestRun?.submissionId === input.submissionId ? latestRun : null;
            const stateError = validateReferenceReviewState({
                submissionStatus: submission.status,
                latestVersionId: isReviewStageStatus(submission.status) ? latestVersion?.id ?? null : null,
                acceptedVersionId,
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


/**
 * Publishing-stage extraction is bound to the immutable accepted version.
 * Legacy file rows are hashed from storage on demand, then the storage service
 * independently verifies those bytes again before sending them to private GROBID.
 */
export async function extractAcceptedSubmissionReferencesService(
    deps: ReferenceExtractionDeps,
    submissionId: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun; references: SubmissionReference[] }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isReferenceStaffRole(session.user.role)) {
            console.warn("[Archive Reference Extraction Rejected]", {
                submissionId,
                hasSession: Boolean(session?.user),
                role: session?.user?.role ?? null,
                reason: "unauthorized",
            });
            return actionError("Unauthorized");
        }
        if (!deps.extractReferencesGrobid || !deps.downloadFile) {
            return actionError("Publishing reference extraction is not configured.");
        }

        const nowFn = deps.now ?? (() => new Date());
        const leaseTtlMs = deps.leaseTtlMs ?? REFERENCE_EXTRACTION_LEASE_TTL_MS;
        const generateClaimToken = deps.generateClaimToken ?? (() => randomUUID());

        const claim = await deps.withTransaction(submissionId, async (tx) => {
            const claimNow = nowFn();
            const submission = await tx.getSubmissionStatusForUpdate(submissionId);
            if (!submission) return { error: "Submission not found." as const };
            if (submission.status !== "accepted" && submission.status !== "published") {
                return { error: "GROBID extraction is available only after manuscript acceptance." as const };
            }

            const acceptedVersionId = await tx.getAcceptedVersionIdForUpdate(submissionId);
            if (!acceptedVersionId) {
                return { error: "The accepted production version has not been established yet." as const };
            }
            const version = await tx.getVersionById(submissionId, acceptedVersionId);
            if (!version) return { error: "The accepted manuscript version could not be found." as const };

            const pendingRuns = await tx.getPendingRunsForVersionForUpdate(version.id);
            if (pendingRuns.some((run) => isReferenceExtractionLeaseActive(run, claimNow, leaseTtlMs))) {
                return { error: "Reference extraction is already running for the accepted manuscript." as const };
            }

            const files = await tx.getVersionFilesForUpdate(version.id);
            const sourceFile = files.find((file) => file.fileType === "mainManuscript");
            if (!sourceFile) return { error: "The accepted manuscript file is missing." as const };
            if (sourceFile.contentSha256 && !/^[a-f0-9]{64}$/i.test(sourceFile.contentSha256)) {
                return { error: "The accepted manuscript has an invalid stored SHA-256 checksum." as const };
            }

            const cachedPdf = files.find((file) => file.fileType === "pdfVersion");
            const useCachedPdf = Boolean(cachedPdf?.contentSha256 && /^[a-f0-9]{64}$/i.test(cachedPdf.contentSha256));

            for (const expiredRun of pendingRuns) {
                await tx.reclaimExpiredPendingRun({
                    runId: expiredRun.id,
                    now: claimNow,
                    errorMessage: "Extraction lease expired before completion.",
                });
            }

            const claimToken = generateClaimToken();
            const runId = await tx.insertPendingRun({
                submissionId,
                versionId: version.id,
                sourceFileId: sourceFile.id,
                triggeredByUserId: session.user!.id,
                claimToken,
                leaseExpiresAt: new Date(claimNow.getTime() + leaseTtlMs),
                parserName: "grobid",
            });
            if (!runId) return { error: "Failed to create publishing reference extraction run." as const };

            return {
                runId,
                claimToken,
                versionId: version.id,
                sourceFile,
                cachedPdf: useCachedPdf ? cachedPdf : null,
            };
        });
        if ("error" in claim) {
            console.warn("[Archive Reference Extraction Claim Rejected]", {
                submissionId,
                reason: claim.error,
            });
            return actionError(claim.error);
        }

        const { runId, claimToken, versionId, sourceFile, cachedPdf } = claim;

        try {
            let expectedSha256 = sourceFile.contentSha256 ?? "";
            if (!expectedSha256) {
                const sourceBytes = await deps.downloadFile(sourceFile.fileUrl);
                expectedSha256 = sha256Bytes(sourceBytes);

                const checksumSaved = await deps.withTransaction(submissionId, async (tx) => {
                    const currentSubmission = await tx.getSubmissionStatusForUpdate(submissionId);
                    const acceptedVersionId = await tx.getAcceptedVersionIdForUpdate(submissionId);
                    if (!currentSubmission
                        || (currentSubmission.status !== "accepted" && currentSubmission.status !== "published")
                        || acceptedVersionId !== versionId) {
                        return false;
                    }

                    const files = await tx.getVersionFilesForUpdate(versionId);
                    const currentSource = files.find((file) => file.id === sourceFile.id);
                    if (!currentSource || currentSource.fileUrl !== sourceFile.fileUrl) return false;
                    if (currentSource.contentSha256) return currentSource.contentSha256 === expectedSha256;

                    return tx.updateFileContentSha256({
                        fileId: sourceFile.id,
                        versionId,
                        fileUrl: sourceFile.fileUrl,
                        sha256: expectedSha256,
                    });
                });
                if (!checksumSaved) {
                    throw new Error("The accepted manuscript changed while its checksum was being established.");
                }
            }

            const cachedPdfUrl = cachedPdf?.fileUrl;
            const cachedPdfSha256 = cachedPdf?.contentSha256 ?? undefined;
            const result = await deps.extractReferencesGrobid(
                sourceFile.fileUrl,
                expectedSha256,
                cachedPdfUrl,
                cachedPdfSha256,
            );

            const completionError = await deps.withTransaction(submissionId, async (tx) => {
                const currentSubmission = await tx.getSubmissionStatusForUpdate(submissionId);
                const acceptedVersionId = await tx.getAcceptedVersionIdForUpdate(submissionId);
                const latestRun = await tx.getLatestRunForVersion(versionId);

                let validationError: string | null = null;
                if (!currentSubmission) {
                    validationError = "Submission no longer exists.";
                } else if (currentSubmission.status !== "accepted" && currentSubmission.status !== "published") {
                    validationError = "The submission left its accepted/published state while extraction was running. No candidates were saved.";
                } else if (acceptedVersionId !== versionId) {
                    validationError = "The accepted production version changed while extraction was running. No candidates were saved.";
                } else if (latestRun?.id !== runId || latestRun?.claimToken !== claimToken) {
                    validationError = "A newer extraction run superseded this run. No candidates were saved.";
                }

                const currentFiles = validationError ? [] : await tx.getVersionFilesForUpdate(versionId);
                const currentSource = currentFiles.find((file) => file.id === sourceFile.id);
                if (!validationError && (!currentSource
                    || currentSource.fileUrl !== sourceFile.fileUrl
                    || currentSource.contentSha256 !== expectedSha256)) {
                    validationError = "The accepted manuscript file or checksum changed while extraction was running. No candidates were saved.";
                }

                if (validationError) {
                    await tx.markRunFailed(runId, validationError, true, claimToken);
                    return validationError;
                }

                const completed = await tx.completeRunWithReferences({
                    runId,
                    claimToken,
                    submissionId,
                    versionId,
                    result,
                });
                return completed
                    ? null
                    : "This extraction run was reclaimed or superseded before completion. No candidates were saved.";
            });
            if (completionError) return actionError(completionError);

            const store = deps.readOnlyStore();
            const savedRun = await store.getRunById(runId);
            const savedRefs = await store.getReferencesForRun(runId);
            if (!savedRun) return actionError("GROBID extraction completed but could not be reloaded.");

            deps.revalidateSubmissionPaths(submissionId);
            return actionSuccess({ run: savedRun, references: savedRefs });
        } catch (extractionError: unknown) {
            await deps.markRunFailedOutsideTx(runId, claimToken, getErrorMessage(extractionError));
            throw extractionError;
        }
    } catch (error) {
        return serverError(error, "extract accepted manuscript references");
    }
}


/**
 * Legacy archive extraction uses the published PDF only. It is deliberately
 * separate from review-stage extraction and accepted-manuscript GROBID:
 * archive PDFs are already public, and regex candidates remain unverified.
 */
export async function extractPublishedArchiveReferencesService(
    deps: ReferenceExtractionDeps,
    submissionId: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun; references: SubmissionReference[] }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isReferenceStaffRole(session.user.role)) {
            console.warn("[Archive Reference Extraction Rejected]", {
                submissionId,
                hasSession: Boolean(session?.user),
                role: session?.user?.role ?? null,
                reason: "unauthorized",
            });
            return actionError("Unauthorized");
        }
        if (!deps.downloadFile) {
            return actionError("Archive PDF download is not configured.");
        }
        const triggeredByUserId = session.user.id;

        const nowFn = deps.now ?? (() => new Date());
        const leaseTtlMs = deps.leaseTtlMs ?? REFERENCE_EXTRACTION_LEASE_TTL_MS;
        const generateClaimToken = deps.generateClaimToken ?? (() => randomUUID());

        const claim = await deps.withTransaction(submissionId, async (tx) => {
            const claimNow = nowFn();
            const submission = await tx.getSubmissionStatusForUpdate(submissionId);
            if (!submission || submission.status !== "published") {
                return { error: "Only published archive papers can use legacy reference extraction." as const };
            }

            const version = await tx.getLatestVersion(submissionId);
            if (!version) return { error: "The published paper has no submission version." as const };

            const pendingRuns = await tx.getPendingRunsForVersionForUpdate(version.id);
            if (pendingRuns.some((run) => isReferenceExtractionLeaseActive(run, claimNow, leaseTtlMs))) {
                return { error: "Reference extraction is already running for this published version." as const };
            }

            const files = await tx.getVersionFilesForUpdate(version.id);
            const publishedPdf = files.find((file) => file.fileType === "pdfVersion");
            if (!publishedPdf) {
                return { error: "No published PDF is attached to the latest submission version. No manuscript fallback is permitted." as const };
            }
            if (publishedPdf.contentSha256 && !/^[a-f0-9]{64}$/i.test(publishedPdf.contentSha256)) {
                return { error: "The published PDF has an invalid stored SHA-256 checksum." as const };
            }

            const sourceSha256 = publishedPdf.contentSha256?.toLowerCase() ?? null;

            for (const expiredRun of pendingRuns) {
                await tx.reclaimExpiredPendingRun({
                    runId: expiredRun.id,
                    now: claimNow,
                    errorMessage: "Extraction lease expired before completion.",
                });
            }

            const claimToken = generateClaimToken();
            const runId = await tx.insertPendingRun({
                submissionId,
                versionId: version.id,
                sourceFileId: publishedPdf.id,
                triggeredByUserId,
                claimToken,
                leaseExpiresAt: new Date(claimNow.getTime() + leaseTtlMs),
                parserName: "regex",
            });
            if (!runId) return { error: "Failed to create archive reference extraction run." as const };

            return { runId, claimToken, version, publishedPdf, sourceSha256 };
        });
        if ("error" in claim) {
            console.warn("[Archive Reference Extraction Claim Rejected]", {
                submissionId,
                reason: claim.error,
            });
            return actionError(claim.error);
        }

        const { runId, claimToken, version, publishedPdf } = claim;
        try {
            let sourceSha256 = publishedPdf.contentSha256?.toLowerCase() ?? "";
            if (!sourceSha256) {
                const bytes = await deps.downloadFile!(publishedPdf.fileUrl);
                sourceSha256 = sha256Bytes(bytes);
                const checksumSaved = await deps.withTransaction(submissionId, async (tx) => {
                    const currentSubmission = await tx.getSubmissionStatusForUpdate(submissionId);
                    const latestVersion = await tx.getLatestVersion(submissionId);
                    if (!currentSubmission || currentSubmission.status !== "published" || latestVersion?.id !== version.id) {
                        return false;
                    }
                    const files = await tx.getVersionFilesForUpdate(version.id);
                    const currentPdf = files.find((file) => file.id === publishedPdf.id);
                    if (!currentPdf || currentPdf.fileUrl !== publishedPdf.fileUrl) return false;
                    if (currentPdf.contentSha256) return currentPdf.contentSha256.toLowerCase() === sourceSha256;
                    return tx.updateFileContentSha256({
                        fileId: publishedPdf.id,
                        versionId: version.id,
                        fileUrl: publishedPdf.fileUrl,
                        sha256: sourceSha256,
                    });
                });
                if (!checksumSaved) throw new Error("The published PDF changed while its checksum was being established.");
            }

            const result = await deps.extractReferencesRegex(publishedPdf.fileUrl, sourceSha256);

            const completionError = await deps.withTransaction(submissionId, async (tx) => {
                const currentSubmission = await tx.getSubmissionStatusForUpdate(submissionId);
                const latestVersion = await tx.getLatestVersion(submissionId);
                const latestRun = await tx.getLatestRunForVersion(version.id);
                let validationError: string | null = null;

                if (!currentSubmission || currentSubmission.status !== "published") {
                    validationError = "The paper is no longer published. No archive references were saved.";
                } else if (latestVersion?.id !== version.id) {
                    validationError = "A newer submission version exists. No archive references were saved.";
                } else if (latestRun?.id !== runId || latestRun.claimToken !== claimToken) {
                    validationError = "This extraction run was superseded. No archive references were saved.";
                }

                const currentFiles = validationError ? [] : await tx.getVersionFilesForUpdate(version.id);
                const currentPdf = currentFiles.find((file) => file.fileType === "pdfVersion");
                if (!validationError && (!currentPdf
                    || currentPdf.id !== publishedPdf.id
                    || currentPdf.fileUrl !== publishedPdf.fileUrl
                    || currentPdf.contentSha256?.toLowerCase() !== sourceSha256)) {
                    validationError = "The published PDF or its checksum changed during extraction. No archive references were saved.";
                }

                if (validationError) {
                    await tx.markRunFailed(runId, validationError, true, claimToken);
                    return validationError;
                }

                const completed = await tx.completeRunWithReferences({
                    runId,
                    claimToken,
                    submissionId,
                    versionId: version.id,
                    result,
                });
                if (!completed) return "The archive extraction lease was lost. No references were saved.";
                return null;
            });
            if (completionError) return actionError(completionError);

            const store = deps.readOnlyStore();
            const savedRun = await store.getRunById(runId);
            const savedReferences = await store.getReferencesForRun(runId);
            if (!savedRun) return actionError("Archive extraction completed but could not be reloaded.");

            deps.revalidateSubmissionPaths(submissionId);
            return actionSuccess({ run: savedRun, references: savedReferences });
        } catch (error) {
            const message = getErrorMessage(error);
            console.error("[Archive Reference Extraction Failed]", {
                submissionId,
                runId,
                message,
            });
            await deps.markRunFailedOutsideTx(runId, claimToken, message);
            return actionError(message);
        }
    } catch (error) {
        return serverError(error, "extract published archive references");
    }
}

export type ReferenceVerificationStatus = "confirmed" | "uncertain" | "unmatched" | "excluded";

export interface ReviewSubmissionReferenceInput {
    submissionId: number;
    referenceId: number;
    verificationStatus: ReferenceVerificationStatus;
    title?: string | null;
    authorsText?: string | null;
    year?: number | null;
    journalOrConference?: string | null;
    publisher?: string | null;
    volume?: string | null;
    issue?: string | null;
    pages?: string | null;
    doi?: string | null;
    isbn?: string | null;
    issn?: string | null;
    url?: string | null;
}

export interface BlindingFileSnapshot {
    fileUrl: string;
    fileSize: number | null;
}

export interface VerifiedBlindingSnapshot {
    status: string;
    versionId: number;
    fileUrlSnapshot: string;
    fileSizeSnapshot: number | null;
    fileSha256: string;
}

export interface ReferenceReviewState {
    submissionStatus: string;
    latestVersionId: number | null;
    acceptedVersionId?: number | null;
    referenceVersionId: number;
    referenceRunId: number;
    latestRunId: number | null;
    latestRunStatus: string | null;
}

export const REFERENCE_EXTRACTION_LEASE_TTL_MS = 180_000;

export function isReferenceStaffRole(role: string | null | undefined): boolean {
    return role === "admin" || role === "editor";
}

export function isReferenceExtractionLeaseActive(
    run: { leaseExpiresAt?: Date | null; startedAt?: Date | null },
    now: Date,
    fallbackTtlMs = REFERENCE_EXTRACTION_LEASE_TTL_MS,
): boolean {
    if (run.leaseExpiresAt instanceof Date) {
        return run.leaseExpiresAt.getTime() > now.getTime();
    }
    if (run.startedAt instanceof Date) {
        return run.startedAt.getTime() + fallbackTtlMs > now.getTime();
    }
    return false;
}

export function isReviewStageStatus(status: string): boolean {
    return ["submitted", "editorAssigned", "underReview", "revisionRequested"].includes(status);
}

export function validateReferenceExtractionClaim(status: string, hasPendingRun: boolean): string | null {
    if (!isReviewStageStatus(status)) {
        return "Review-stage regex extraction is available only before editorial acceptance.";
    }
    if (hasPendingRun) {
        return "Reference extraction is already running for this submission version.";
    }
    return null;
}

export function isReviewerPdfBoundToBlindedSource(
    reviewerPdfSourceFileId: number | null | undefined,
    blindedSourceFileId: number,
): boolean {
    return reviewerPdfSourceFileId === blindedSourceFileId;
}

export function isCurrentVerifiedBlindingSnapshot(
    file: BlindingFileSnapshot | null | undefined,
    check: VerifiedBlindingSnapshot | null | undefined,
    versionId: number,
): boolean {
    return Boolean(
        file
        && check
        && check.status === "verified"
        && check.versionId === versionId
        && check.fileUrlSnapshot === file.fileUrl
        && file.fileSize !== null
        && check.fileSizeSnapshot === file.fileSize
        && /^[a-f0-9]{64}$/i.test(check.fileSha256),
    );
}

export function validateReferenceReviewState(state: ReferenceReviewState): string | null {
    let authoritativeVersionId: number | null;
    if (isReviewStageStatus(state.submissionStatus)) {
        authoritativeVersionId = state.latestVersionId;
    } else if (state.submissionStatus === "accepted" || state.submissionStatus === "published") {
        authoritativeVersionId = state.acceptedVersionId ?? null;
        if (authoritativeVersionId === null) {
            return "The accepted production version has not been established; reference candidates cannot be reviewed yet.";
        }
    } else {
        return "Reference candidates can only be reviewed during active review or accepted-version production.";
    }
    if (authoritativeVersionId === null || state.referenceVersionId !== authoritativeVersionId) {
        return "This reference belongs to an older or non-authoritative submission version.";
    }
    if (state.latestRunId === null || state.referenceRunId !== state.latestRunId) {
        return "This reference belongs to an older extraction run. Refresh the latest extraction results before editing.";
    }
    if (state.latestRunStatus !== "completed" && state.latestRunStatus !== "completed_with_warnings") {
        return "References can only be reviewed after the latest extraction run has completed.";
    }
    return null;
}

export function validateReferenceReviewInput(input: ReviewSubmissionReferenceInput): string | null {
    if (!Number.isSafeInteger(input.submissionId) || input.submissionId <= 0
        || !Number.isSafeInteger(input.referenceId) || input.referenceId <= 0) {
        return "Invalid submission or reference identifier.";
    }
    if (!["confirmed", "uncertain", "unmatched", "excluded"].includes(input.verificationStatus)) {
        return "Invalid reference review status.";
    }
    if (input.verificationStatus === "excluded") {
        return "Reference exclusion is not enabled until migration 0017 is approved and applied to the intended development database.";
    }
    if (input.year !== undefined && input.year !== null
        && (!Number.isInteger(input.year) || input.year < 1000 || input.year > 2100)) {
        return "Reference year must be between 1000 and 2100.";
    }

    const title = input.title?.trim() ?? "";
    const authors = (input.authorsText ?? "").split(/[;\n]+/).map((name) => name.trim()).filter(Boolean);
    const journalOrConference = input.journalOrConference?.trim() ?? "";
    const publisher = input.publisher?.trim() ?? "";
    if (input.verificationStatus === "confirmed"
        && !title && authors.length === 0 && input.year == null && !journalOrConference && !publisher) {
        return "Add or verify bibliographic metadata before confirming this reference.";
    }
    return null;
}

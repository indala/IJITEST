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

export function isReviewStageStatus(status: string): boolean {
    return ["submitted", "editorAssigned", "underReview", "revisionRequested"].includes(status);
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

export function validateReferenceReviewInput(input: ReviewSubmissionReferenceInput): string | null {
    if (!Number.isSafeInteger(input.submissionId) || input.submissionId <= 0
        || !Number.isSafeInteger(input.referenceId) || input.referenceId <= 0) {
        return "Invalid submission or reference identifier.";
    }
    if (!["confirmed", "uncertain", "unmatched", "excluded"].includes(input.verificationStatus)) {
        return "Invalid reference review status.";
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

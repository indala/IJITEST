import type { PaymentStatus, FileType } from "@/db/types";

export const ALLOWED_PAYMENT_CURRENCIES = ["INR", "USD"] as const;
export type AllowedPaymentCurrency = (typeof ALLOWED_PAYMENT_CURRENCIES)[number];

export function isAllowedPaymentCurrency(currency: string): currency is AllowedPaymentCurrency {
    return (ALLOWED_PAYMENT_CURRENCIES as readonly string[]).includes(currency.trim().toUpperCase());
}

export function canTransitionPaymentStatus(from: PaymentStatus, to: PaymentStatus): boolean {
    return (
        ((from === "pending" || from === "failed") && to === "paid") ||
        (from === "pending" && to === "failed") ||
        (from === "paid" && to === "verified")
    );
}

export function canManuallySettlePayment(provider: string | null): boolean {
    return provider === null || provider === "bank_transfer" || provider === "manual";
}

/** Only administrators may inspect or operate journal finance records. */
export function canManageFinance(role: string): boolean {
    return role === "admin";
}

/** Any user may operate the payment workflow for their own submission as corresponding author. */
export function canAccessOwnPayment(_role: string, userId: string, correspondingAuthorId: string): boolean {
    return Boolean(userId) && userId === correspondingAuthorId;
}

/** A tax receipt is issued only for money received, never for a waiver. */
export function canIssuePaymentReceipt(status: string): boolean {
    return status === "paid" || status === "verified";
}

/** Editors retain editorial file access but never payment evidence. */
export function canEditorAccessSubmissionFile(fileType: FileType): boolean {
    return fileType !== "paymentProof";
}

/** APC actions are available only after a persisted editorial acceptance decision. */
export function isApcEligibleSubmissionStatus(status: string): boolean {
    return status === "accepted" || status === "published";
}

/** Legacy paymentPending records remain eligible for author payment-portal verification. */
export function isPaymentPortalEligibleSubmissionStatus(status: string): boolean {
    return status === "accepted" || status === "published" || status === "paymentPending";
}

export function isValidBankTransferReference(reference: string): boolean {
    return reference.length === 0 || /^[A-Za-z0-9/-]{6,100}$/.test(reference);
}

const REVIEWER_ALLOWED_FILE_TYPES: readonly FileType[] = [
    "reviewerPdf",
    "supplementary",
];

export function canReviewerAccessSubmissionFile(fileType: FileType): boolean {
    return REVIEWER_ALLOWED_FILE_TYPES.includes(fileType);
}

export function canReviewerAccessVerifiedFile(
    fileType: FileType,
    status: string | null | undefined,
    fileUrlMatches: boolean,
    fileSizeMatches: boolean,
    hasContentHash: boolean,
): boolean {
    return canReviewerAccessSubmissionFile(fileType)
        && status === "verified"
        && fileUrlMatches
        && fileSizeMatches
        && hasContentHash;
}

export function canReviewerAccessAssignmentStatus(status: string): boolean {
    return status === "accepted";
}

/** Review access ends after the accepted assignment's due date. Dates are interpreted in IJITEST's Asia/Kolkata timezone. */
export function canReviewerAccessAssignment(
    status: string,
    deadline: string | Date | null | undefined,
    now: Date = new Date(),
): boolean {
    if (!canReviewerAccessAssignmentStatus(status)) return false;
    if (!deadline) return true;

    const formatter = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });
    const deadlineDate = typeof deadline === "string"
        ? deadline.slice(0, 10)
        : formatter.format(deadline);
    const currentDate = formatter.format(now);

    return deadlineDate >= currentDate;
}


export type ReviewerBlindingFile = {
    fileType: FileType;
    fileUrl: string;
    fileSize: number | null;
    check: {
        status: string;
        fileUrlSnapshot: string;
        fileSizeSnapshot: number | null;
        fileSha256: string;
        sourceFileId: number | null;
    } | null;
};

/** Assignment is permitted only when the source, generated reviewer PDF, and every supplement are current and verified. */
export function canAssignReviewerWithVerifiedFiles(
    files: ReviewerBlindingFile[],
    blindedSourceFileId: number,
): boolean {
    const hasBlindedSource = files.some((file) => file.fileType === "blindedManuscript");
    const hasReviewerPdf = files.some((file) => file.fileType === "reviewerPdf");
    if (!hasBlindedSource || !hasReviewerPdf || files.length === 0) return false;

    return files.every((file) =>
        ["blindedManuscript", "reviewerPdf", "supplementary"].includes(file.fileType)
        && file.check?.status === "verified"
        && file.check.fileSha256.length === 64
        && file.check.fileUrlSnapshot === file.fileUrl
        && file.check.fileSizeSnapshot === file.fileSize
        && (file.fileType !== "reviewerPdf" || file.check.sourceFileId === blindedSourceFileId)
    );
}

export function hasReviewerBlockedFileOverlap(files: { fileType: FileType }[]): boolean {
    return files.some((file) => !canReviewerAccessSubmissionFile(file.fileType) && file.fileType !== "blindedManuscript");
}

export type ReviewerDownloadIntegrityEntry = {
    fileType: FileType;
    fileUrl: string;
    fileSize: number | null;
    check: {
        status: string;
        fileUrlSnapshot: string;
        fileSizeSnapshot: number | null;
        fileSha256: string;
        sourceFileId: number | null;
    } | null;
    sourceFile?: {
        id: number;
        fileUrl: string;
        fileSize: number | null;
        check: {
            status: string;
            fileUrlSnapshot: string;
            fileSizeSnapshot: number | null;
            fileSha256: string;
        } | null;
    } | null;
};

/**
 * Validates that every active reviewer-visible file record matching a downloaded path
 * has a current verified blinding check, matching SHA-256 bytes, and (for reviewerPdf)
 * a still-verified blindedManuscript source.
 */
export function canReviewerDownloadVerifiedFileSet(
    entries: ReviewerDownloadIntegrityEntry[],
    bytesLength: number,
    actualSha256: string,
): boolean {
    if (entries.length === 0 || bytesLength <= 0 || actualSha256.length !== 64) {
        return false;
    }

    return entries.every((entry) => {
        if (!canReviewerAccessVerifiedFile(
            entry.fileType,
            entry.check?.status,
            entry.check?.fileUrlSnapshot === entry.fileUrl,
            entry.check?.fileSizeSnapshot === entry.fileSize,
            Boolean(entry.check?.fileSha256),
        ) || !entry.check) {
            return false;
        }

        if (entry.fileSize !== null && entry.fileSize > 0 && entry.fileSize !== bytesLength) {
            return false;
        }
        if (entry.check.fileSha256 !== actualSha256) {
            return false;
        }

        if (entry.fileType === "reviewerPdf") {
            const source = entry.sourceFile;
            if (!source || !source.check) return false;
            if (entry.check.sourceFileId !== source.id) return false;
            if (
                source.check.status !== "verified"
                || source.check.fileSha256.length !== 64
                || source.check.fileUrlSnapshot !== source.fileUrl
                || source.check.fileSizeSnapshot !== source.fileSize
            ) {
                return false;
            }
        }

        return true;
    });
}

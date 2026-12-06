import type { PaymentStatus, FileType } from "@/db/types";

export function canTransitionPaymentStatus(from: PaymentStatus, to: PaymentStatus): boolean {
    return (
        (from === "pending" && (to === "paid" || to === "failed")) ||
        (from === "paid" && to === "verified")
    );
}

export function canManuallySettlePayment(provider: string | null): boolean {
    return provider === null || provider === "bank_transfer" || provider === "manual";
}

export function isValidBankTransferReference(reference: string): boolean {
    return reference.length === 0 || /^[A-Za-z0-9/-]{6,100}$/.test(reference);
}

const REVIEWER_ALLOWED_FILE_TYPES: readonly FileType[] = [
    "blindedManuscript",
    "reviewerPdf",
    "supplementary",
];

export function canReviewerAccessSubmissionFile(fileType: FileType): boolean {
    return REVIEWER_ALLOWED_FILE_TYPES.includes(fileType);
}

export function canReviewerAccessAssignmentStatus(status: string): boolean {
    return status === "accepted" || status === "completed";
}

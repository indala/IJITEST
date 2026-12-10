import type { ProductionStatus } from "@/db/types";

export const PRODUCTION_STATUS_LABELS: Record<ProductionStatus, string> = {
    accepted: "Accepted",
    production_pending: "Production Pending",
    file_verification: "File Verification",
    metadata_extraction: "Metadata Extraction",
    editorial_metadata_review: "Editorial Metadata Review",
    content_editing: "Content Editing",
    reference_verification: "Reference Verification",
    jats_generation: "JATS Generation",
    jats_validation: "JATS Validation",
    proof_generation: "Proof Generation",
    proof_review: "Proof Review",
    approved: "Approved",
    published: "Published",
    production_failed: "Production Failed",
    correction_required: "Correction Required",
};

export const ALLOWED_PRODUCTION_TRANSITIONS: Record<ProductionStatus, readonly ProductionStatus[]> = {
    accepted: ["production_pending", "file_verification"],
    production_pending: ["file_verification", "editorial_metadata_review", "content_editing", "production_failed"],
    file_verification: ["metadata_extraction", "editorial_metadata_review", "content_editing", "production_failed"],
    metadata_extraction: ["editorial_metadata_review", "production_failed"],
    editorial_metadata_review: ["content_editing", "reference_verification", "production_failed"],
    content_editing: ["reference_verification", "jats_generation", "editorial_metadata_review", "production_failed"],
    reference_verification: ["jats_generation", "content_editing", "production_failed"],
    jats_generation: ["jats_validation", "production_failed"],
    jats_validation: ["proof_generation", "content_editing", "reference_verification", "production_failed"],
    proof_generation: ["proof_review", "production_failed"],
    proof_review: ["approved", "correction_required", "content_editing", "production_failed"],
    approved: ["published", "correction_required"],
    published: ["correction_required"],
    production_failed: ["file_verification", "metadata_extraction", "content_editing", "jats_generation", "proof_generation", "correction_required"],
    correction_required: ["file_verification", "editorial_metadata_review", "content_editing", "reference_verification", "jats_generation"],
};

const EDITABLE_PRODUCTION_STATUSES = new Set<ProductionStatus>([
    "accepted",
    "production_pending",
    "file_verification",
    "metadata_extraction",
    "editorial_metadata_review",
    "content_editing",
    "reference_verification",
    "jats_generation",
    "jats_validation",
    "proof_generation",
    "proof_review",
    "production_failed",
    "correction_required",
]);

export function isProductionStaffRole(role: string | null | undefined): boolean {
    return role === "admin" || role === "editor";
}

export function canCreateProductionForSubmission(submissionStatus: string): boolean {
    return submissionStatus === "accepted";
}

export function canTransitionProductionStatus(from: ProductionStatus, to: ProductionStatus): boolean {
    if (from === to) return true;
    return ALLOWED_PRODUCTION_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canEditProductionDraft(status: ProductionStatus): boolean {
    return EDITABLE_PRODUCTION_STATUSES.has(status);
}

export function canApproveProductionVersion(input: {
    productionStatus: ProductionStatus;
    currentDraftRevision: number;
    targetDraftRevision: number;
    targetVersionNumber: number;
    latestVersionNumber: number | null;
    validationStatus: string;
    approvalStatus: string;
    jatsChecksum: string | null | undefined;
    latestValidation?: {
        validationStatus: string;
        jatsChecksum: string;
    } | null;
}): string | null {
    if (input.productionStatus !== "proof_review" || !canTransitionProductionStatus(input.productionStatus, "approved")) {
        return "Production version approval is only permitted when production status is 'proof_review'.";
    }
    if (input.approvalStatus !== "pending") {
        return "Only a pending production version can be approved.";
    }
    if (input.targetDraftRevision !== input.currentDraftRevision) {
        return "Target production version does not match the current draft revision. Prepare and validate a new revision first.";
    }
    if (input.latestVersionNumber === null || input.targetVersionNumber !== input.latestVersionNumber) {
        return "Only the latest production revision can be approved.";
    }
    if (!input.jatsChecksum || !/^[a-f0-9]{64}$/i.test(input.jatsChecksum)) {
        return "Production version cannot be approved without a verified JATS SHA-256 checksum.";
    }
    if (input.validationStatus !== "valid" && input.validationStatus !== "valid_with_warnings") {
        return "Production version cannot be approved until JATS validation passes.";
    }
    if (
        !input.latestValidation
        || (input.latestValidation.validationStatus !== "valid" && input.latestValidation.validationStatus !== "valid_with_warnings")
        || input.latestValidation.jatsChecksum !== input.jatsChecksum
    ) {
        return "Production version lacks a passing validation record bound to its exact JATS SHA-256 checksum.";
    }
    return null;
}

export function detectSectionHierarchyCycle(
    sections: Array<{ id: number; parentSectionId: number | null }>,
    targetSectionId: number | undefined,
    proposedParentId: number | null | undefined,
): string | null {
    if (proposedParentId === undefined || proposedParentId === null) {
        return null;
    }
    if (targetSectionId !== undefined && proposedParentId === targetSectionId) {
        return "A section cannot be its own parent.";
    }

    const byId = new Map(sections.map((s) => [s.id, s]));
    if (!byId.has(proposedParentId)) {
        return "Parent section does not belong to this production workspace.";
    }

    const visited = new Set<number>();
    if (targetSectionId !== undefined) {
        visited.add(targetSectionId);
    }

    let cursor: number | null = proposedParentId;
    while (cursor !== null) {
        if (visited.has(cursor)) {
            return "Section hierarchy cycle detected: a section cannot be placed under its own descendant.";
        }
        visited.add(cursor);
        cursor = byId.get(cursor)?.parentSectionId ?? null;
    }

    return null;
}

export function validateSectionReorder(
    existingIds: number[],
    orderedSectionIds: number[],
): string | null {
    const uniqueInput = new Set(orderedSectionIds);
    if (uniqueInput.size !== orderedSectionIds.length) {
        return "Section reorder list contains duplicate section IDs.";
    }
    const existingSet = new Set(existingIds);
    if (orderedSectionIds.length !== existingSet.size) {
        return "Section reorder list must include every section in the production workspace.";
    }
    for (const id of orderedSectionIds) {
        if (!existingSet.has(id)) {
            return "Section reorder list contains an invalid section ID.";
        }
    }
    return null;
}

export function canPublishProduction(input: {
    productionStatus: ProductionStatus;
    approvedVersionId: number | null;
    approvedVersionStatus: string | null | undefined;
}): string | null {
    if (input.productionStatus !== "approved" || !input.approvedVersionId) {
        return "Production must reach the 'approved' state before publication.";
    }
    if (input.approvedVersionStatus !== "approved") {
        return "Cannot publish without an approved immutable production version.";
    }
    return null;
}

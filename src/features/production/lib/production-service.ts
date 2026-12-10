import type {
    ArticleProduction,
    Author,
    ProductionAsset,
    ProductionAuditLog,
    ProductionReferenceSnapshot,
    ProductionSection,
    ProductionStatus,
    ProductionValidation,
    ProductionVersion,
    ReferenceExtractionRun,
    SubmissionFile,
    SubmissionReference,
    Version,
} from "@/db/types";
import type {
    ProductionSectionContent,
    ProductionTableData,
    ProductionValidationIssue,
} from "@/db/schema";
import { actionError, actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import {
    canApproveProductionVersion,
    canCreateProductionForSubmission,
    canEditProductionDraft,
    canTransitionProductionStatus,
    detectSectionHierarchyCycle,
    isProductionStaffRole,
    validateSectionReorder,
} from "./production-policy";

export interface ProductionSession {
    user?: {
        id: string;
        role: string;
    } | null;
}

export interface ProductionPublicationSummary {
    doi: string | null;
    doiProvider: string;
    doiRegistrationStatus: string;
    volumeNumber: number | null;
    issueNumber: number | null;
    startPage: number | null;
    endPage: number | null;
    issueYear: number | null;
    issueStatus: string | null;
    issueDatePublished: Date | null;
    publishedAt: Date | null;
    licenseUrl: string | null;
    copyrightHolder: string | null;
    copyrightYear: number | null;
    finalPdfUrl: string | null;
}

export interface ProductionDetailsBundle {
    production: ArticleProduction;
    acceptedVersion: Version;
    authors: Author[];
    acceptedFiles: SubmissionFile[];
    reviewReferences: SubmissionReference[];
    publicationSummary: ProductionPublicationSummary | null;
    sections: ProductionSection[];
    assets: ProductionAsset[];
    versions: ProductionVersion[];
    validations: ProductionValidation[];
    referenceSnapshots: ProductionReferenceSnapshot[];
    auditLogs: ProductionAuditLog[];
}

export interface UpdateProductionDraftMetadataInput {
    submissionId: number;
    expectedDraftRevision: number;
    title: string;
    subtitle?: string | null;
    abstract?: string | null;
    articleType?: string;
    language?: string;
    keywords?: string | null;
    fundingInformation?: string | null;
    ethicsStatement?: string | null;
    conflictOfInterest?: string | null;
    dataAvailability?: string | null;
}

export interface UpsertProductionSectionInput {
    submissionId: number;
    expectedDraftRevision: number;
    sectionId?: number;
    parentSectionId?: number | null;
    sectionOrder: number;
    sectionType: string;
    title: string;
    structuredContent: ProductionSectionContent;
}

export interface DeleteProductionSectionInput {
    submissionId: number;
    expectedDraftRevision: number;
    sectionId: number;
}

export interface ReorderProductionSectionsInput {
    submissionId: number;
    expectedDraftRevision: number;
    orderedSectionIds: number[];
}

export interface UpsertProductionAssetInput {
    submissionId: number;
    expectedDraftRevision: number;
    assetId?: number;
    assetType: ProductionAsset["assetType"];
    originalFileId?: number | null;
    generatedFilePath?: string | null;
    assetOrder: number;
    label?: string | null;
    caption?: string | null;
    accessibilityDescription?: string | null;
    tableData?: ProductionTableData | null;
    checksum?: string | null;
}

export interface DeleteProductionAssetInput {
    submissionId: number;
    expectedDraftRevision: number;
    assetId: number;
}

export interface PrepareProductionRevisionInput {
    submissionId: number;
    expectedDraftRevision: number;
    schemaVersion?: string;
    requireConfirmedReferences?: boolean;
}

export interface ApproveProductionVersionInput {
    submissionId: number;
    productionVersionId: number;
    notes?: string | null;
}

export interface TransitionProductionStatusInput {
    submissionId: number;
    expectedDraftRevision: number;
    targetStatus: ProductionStatus;
    notes?: string | null;
}

export interface ProductionTx {
    getSubmissionForUpdate(submissionId: number): Promise<{ id: number; status: string; paperId: string } | null>;
    getLatestSubmissionVersion(submissionId: number): Promise<Version | null>;
    getSubmissionVersionById(versionId: number): Promise<Version | null>;
    getSubmissionAuthors(submissionId: number): Promise<Author[]>;
    getVersionFiles(versionId: number): Promise<SubmissionFile[]>;
    getPublicationSummary(submissionId: number): Promise<ProductionPublicationSummary | null>;
    getSubmissionFileById(fileId: number, versionId: number): Promise<SubmissionFile | null>;
    getProductionBySubmissionForUpdate(submissionId: number): Promise<ArticleProduction | null>;
    insertProduction(input: {
        submissionId: number;
        acceptedVersionId: number;
        status: ProductionStatus;
        title: string;
        abstract: string | null;
        keywords: string | null;
        fundingInformation: string | null;
        ethicsStatement: string | null;
        conflictOfInterest: string | null;
        dataAvailability: string | null;
        createdByUserId: string;
    }): Promise<ArticleProduction>;
    updateProductionDraft(input: {
        productionId: number;
        expectedDraftRevision: number;
        nextDraftRevision: number;
        title: string;
        subtitle: string | null;
        abstract: string | null;
        articleType: string;
        language: string;
        keywords: string | null;
        fundingInformation: string | null;
        ethicsStatement: string | null;
        conflictOfInterest: string | null;
        dataAvailability: string | null;
    }): Promise<ArticleProduction | null>;
    bumpProductionDraftRevision(
        productionId: number,
        expectedDraftRevision: number,
        nextDraftRevision: number,
    ): Promise<boolean>;
    updateProductionStatus(input: {
        productionId: number;
        expectedStatus: ProductionStatus;
        nextStatus: ProductionStatus;
        approvedVersionId?: number | null;
    }): Promise<ArticleProduction | null>;
    getSections(productionId: number): Promise<ProductionSection[]>;
    getSectionById(sectionId: number, productionId: number): Promise<ProductionSection | null>;
    insertSection(input: {
        productionId: number;
        parentSectionId: number | null;
        sectionOrder: number;
        sectionType: string;
        title: string;
        structuredContent: ProductionSectionContent;
    }): Promise<ProductionSection>;
    updateSection(input: {
        sectionId: number;
        productionId: number;
        parentSectionId: number | null;
        sectionOrder: number;
        sectionType: string;
        title: string;
        structuredContent: ProductionSectionContent;
    }): Promise<ProductionSection | null>;
    deleteSection(sectionId: number, productionId: number): Promise<boolean>;
    updateSectionOrder(sectionId: number, productionId: number, sectionOrder: number): Promise<void>;
    getAssets(productionId: number): Promise<ProductionAsset[]>;
    getAssetById(assetId: number, productionId: number): Promise<ProductionAsset | null>;
    insertAsset(input: {
        productionId: number;
        assetType: ProductionAsset["assetType"];
        originalFileId: number | null;
        generatedFilePath: string | null;
        assetOrder: number;
        label: string | null;
        caption: string | null;
        accessibilityDescription: string | null;
        tableData: ProductionTableData | null;
        checksum: string | null;
    }): Promise<ProductionAsset>;
    updateAsset(input: {
        assetId: number;
        productionId: number;
        assetType: ProductionAsset["assetType"];
        originalFileId: number | null;
        generatedFilePath: string | null;
        assetOrder: number;
        label: string | null;
        caption: string | null;
        accessibilityDescription: string | null;
        tableData: ProductionTableData | null;
        checksum: string | null;
    }): Promise<ProductionAsset | null>;
    deleteAsset(assetId: number, productionId: number): Promise<boolean>;
    getLatestCompletedReferenceRun(versionId: number): Promise<ReferenceExtractionRun | null>;
    getReferencesForRun(runId: number): Promise<SubmissionReference[]>;
    getVersions(productionId: number): Promise<ProductionVersion[]>;
    getVersionById(versionId: number, productionId: number): Promise<ProductionVersion | null>;
    insertProductionVersion(input: {
        productionId: number;
        versionNumber: number;
        draftRevision: number;
        sourceSubmissionVersionId: number;
        metadataSnapshot: Record<string, unknown>;
        schemaVersion: string;
        createdByUserId: string;
    }): Promise<ProductionVersion>;
    insertReferenceSnapshots(
        rows: Array<{
            productionId: number;
            productionVersionId: number;
            sourceSubmissionVersionId: number;
            sourceRunId: number;
            sourceReferenceId: number;
            referenceOrder: number;
            rawText: string;
            title: string | null;
            authors: SubmissionReference["authors"];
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
            verifiedByUserId: string | null;
            verifiedAt: Date | null;
            snapshotStatus: "frozen_for_revision";
            frozenByUserId: string;
            frozenAt: Date;
            approvedByUserId: null;
            approvedAt: null;
        }>,
    ): Promise<void>;
    approveReferenceSnapshotsForVersion(input: {
        productionVersionId: number;
        approvedByUserId: string;
        approvedAt: Date;
    }): Promise<void>;
    getValidationsForProduction(versionIds: number[]): Promise<ProductionValidation[]>;
    insertValidation(input: {
        productionVersionId: number;
        validatorName: string;
        schemaVersion: string;
        jatsChecksum: string;
        validationStatus: ProductionValidation["validationStatus"];
        errorCount: number;
        warningCount: number;
        issuesJson: ProductionValidationIssue[];
        reportFilePath: string | null;
        createdByUserId: string;
    }): Promise<ProductionValidation>;
    updateVersionValidationStatus(
        versionId: number,
        validationStatus: ProductionVersion["validationStatus"],
    ): Promise<void>;
    updateProductionVersionJatsArtifact(input: { versionId: number; filePath: string; checksum: string }): Promise<boolean>;
    supersedeApprovedVersions(productionId: number, excludeVersionId: number): Promise<void>;
    approveProductionVersion(input: {
        versionId: number;
        productionId: number;
        approvedByUserId: string;
        approvedAt: Date;
    }): Promise<ProductionVersion | null>;
    getReferenceSnapshotsForProduction(productionId: number): Promise<ProductionReferenceSnapshot[]>;
    getAuditLogs(productionId: number): Promise<ProductionAuditLog[]>;
    insertAuditLog(input: {
        productionId: number;
        productionVersionId?: number | null;
        actorUserId: string;
        action: string;
        previousState?: string | null;
        newState?: string | null;
        details?: Record<string, unknown> | null;
    }): Promise<void>;
}

export interface ProductionDeps {
    getSession: () => Promise<ProductionSession | null>;
    withTransaction: <T>(submissionId: number, fn: (tx: ProductionTx) => Promise<T>) => Promise<T>;
    readOnlyStore: () => ProductionTx;
    revalidateSubmissionPaths: (submissionId: number) => void;
}

function cleanOptionalText(value: string | null | undefined, maxLength?: number): string | null {
    const trimmed = value?.trim() ?? "";
    if (!trimmed) return null;
    return maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

export async function createProductionFromAcceptedSubmissionService(
    deps: ProductionDeps,
    submissionId: number,
): Promise<ActionResponse<ArticleProduction>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const outcome = await deps.withTransaction(submissionId, async (tx) => {
            const submission = await tx.getSubmissionForUpdate(submissionId);
            if (!submission) {
                return { error: "Submission not found." as const };
            }
            if (!canCreateProductionForSubmission(submission.status)) {
                return { error: "Only formally accepted submissions can enter production." as const };
            }

            const existing = await tx.getProductionBySubmissionForUpdate(submissionId);
            if (existing) {
                return { error: "A production workspace already exists for this submission." as const };
            }

            const acceptedVersion = await tx.getLatestSubmissionVersion(submissionId);
            if (!acceptedVersion) {
                return { error: "No submission version found for this accepted submission." as const };
            }

            const created = await tx.insertProduction({
                submissionId,
                acceptedVersionId: acceptedVersion.id,
                status: "production_pending",
                title: acceptedVersion.title,
                abstract: acceptedVersion.abstract ?? null,
                keywords: acceptedVersion.keywords ?? null,
                fundingInformation: acceptedVersion.fundingStatement ?? null,
                ethicsStatement: acceptedVersion.ethicalApproval ?? null,
                conflictOfInterest: acceptedVersion.competingInterests ?? null,
                dataAvailability: acceptedVersion.dataAvailability ?? null,
                createdByUserId: actorUserId,
            });

            await tx.insertAuditLog({
                productionId: created.id,
                actorUserId,
                action: "production_created",
                previousState: "accepted",
                newState: created.status,
                details: {
                    acceptedVersionId: acceptedVersion.id,
                    versionNumber: acceptedVersion.versionNumber,
                },
            });

            return { production: created };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(submissionId);
        return actionSuccess(outcome.production);
    } catch (error) {
        return serverError(error, "create production workspace");
    }
}

export async function getProductionDetailsService(
    deps: ProductionDeps,
    submissionId: number,
): Promise<ActionResponse<ProductionDetailsBundle | null>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }

        const store = deps.readOnlyStore();
        const production = await store.getProductionBySubmissionForUpdate(submissionId);
        if (!production) {
            return actionSuccess(null);
        }

        const acceptedVersion = await store.getSubmissionVersionById(production.acceptedVersionId);
        if (!acceptedVersion) {
            return actionError("Accepted source version could not be loaded.");
        }

        const [
            authors,
            acceptedFiles,
            publicationSummary,
            sections,
            assets,
            versions,
            referenceSnapshots,
            auditLogs,
            latestRefRun,
        ] = await Promise.all([
            store.getSubmissionAuthors(submissionId),
            store.getVersionFiles(production.acceptedVersionId),
            store.getPublicationSummary(submissionId),
            store.getSections(production.id),
            store.getAssets(production.id),
            store.getVersions(production.id),
            store.getReferenceSnapshotsForProduction(production.id),
            store.getAuditLogs(production.id),
            store.getLatestCompletedReferenceRun(production.acceptedVersionId),
        ]);

        const [validations, reviewReferences] = await Promise.all([
            store.getValidationsForProduction(versions.map((v) => v.id)),
            latestRefRun ? store.getReferencesForRun(latestRefRun.id) : Promise.resolve([]),
        ]);

        return actionSuccess({
            production,
            acceptedVersion,
            authors,
            acceptedFiles,
            reviewReferences,
            publicationSummary,
            sections,
            assets,
            versions,
            validations,
            referenceSnapshots,
            auditLogs,
        });
    } catch (error) {
        return serverError(error, "load production details");
    }
}

export async function updateProductionDraftMetadataService(
    deps: ProductionDeps,
    input: UpdateProductionDraftMetadataInput,
): Promise<ActionResponse<ArticleProduction>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const cleanTitle = input.title.trim();
        if (!cleanTitle) {
            return actionError("Article title is required.");
        }

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) {
                return { error: "Production workspace not found." as const };
            }
            if (!canEditProductionDraft(production.status)) {
                return { error: "Approved or published production records cannot be edited directly. Request a correction first." as const };
            }
            if (production.currentDraftRevision !== input.expectedDraftRevision) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            const updated = await tx.updateProductionDraft({
                productionId: production.id,
                expectedDraftRevision: input.expectedDraftRevision,
                nextDraftRevision: input.expectedDraftRevision + 1,
                title: cleanTitle,
                subtitle: cleanOptionalText(input.subtitle),
                abstract: cleanOptionalText(input.abstract),
                articleType: cleanOptionalText(input.articleType, 64) ?? production.articleType,
                language: cleanOptionalText(input.language, 16) ?? production.language,
                keywords: cleanOptionalText(input.keywords),
                fundingInformation: cleanOptionalText(input.fundingInformation),
                ethicsStatement: cleanOptionalText(input.ethicsStatement),
                conflictOfInterest: cleanOptionalText(input.conflictOfInterest),
                dataAvailability: cleanOptionalText(input.dataAvailability),
            });
            if (!updated) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            await tx.insertAuditLog({
                productionId: production.id,
                actorUserId,
                action: "draft_metadata_updated",
                previousState: production.status,
                newState: updated.status,
                details: {
                    previousRevision: input.expectedDraftRevision,
                    newRevision: updated.currentDraftRevision,
                },
            });

            return { production: updated };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome.production);
    } catch (error) {
        return serverError(error, "update production metadata");
    }
}

export async function upsertProductionSectionService(
    deps: ProductionDeps,
    input: UpsertProductionSectionInput,
): Promise<ActionResponse<{ section: ProductionSection; draftRevision: number }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const cleanTitle = input.title.trim();
        const cleanType = input.sectionType.trim();
        if (!cleanTitle || !cleanType) {
            return actionError("Section title and type are required.");
        }
        if (input.sectionId !== undefined && input.parentSectionId === input.sectionId) {
            return actionError("A section cannot be its own parent.");
        }

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };
            if (!canEditProductionDraft(production.status)) {
                return { error: "Approved or published production records cannot be edited directly." as const };
            }
            if (production.currentDraftRevision !== input.expectedDraftRevision) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            const existingSections = await tx.getSections(production.id);
            const hierarchyError = detectSectionHierarchyCycle(
                existingSections,
                input.sectionId,
                input.parentSectionId,
            );
            if (hierarchyError) {
                return { error: hierarchyError };
            }
            if (input.sectionId !== undefined) {
                const targetSection = await tx.getSectionById(input.sectionId, production.id);
                if (!targetSection) {
                    return { error: "Target section not found in this production workspace." as const };
                }
            }

            const nextRevision = input.expectedDraftRevision + 1;
            const bumped = await tx.bumpProductionDraftRevision(
                production.id,
                input.expectedDraftRevision,
                nextRevision,
            );
            if (!bumped) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            let saved: ProductionSection | null = null;
            if (input.sectionId !== undefined) {
                saved = await tx.updateSection({
                    sectionId: input.sectionId,
                    productionId: production.id,
                    parentSectionId: input.parentSectionId ?? null,
                    sectionOrder: input.sectionOrder,
                    sectionType: cleanType.slice(0, 64),
                    title: cleanTitle.slice(0, 500),
                    structuredContent: input.structuredContent,
                });
                if (!saved) {
                    throw new Error("Section update failed after the target was verified; rolling back the draft transaction.");
                }
            } else {
                saved = await tx.insertSection({
                    productionId: production.id,
                    parentSectionId: input.parentSectionId ?? null,
                    sectionOrder: input.sectionOrder,
                    sectionType: cleanType.slice(0, 64),
                    title: cleanTitle.slice(0, 500),
                    structuredContent: input.structuredContent,
                });
            }

            await tx.insertAuditLog({
                productionId: production.id,
                actorUserId,
                action: input.sectionId ? "section_updated" : "section_created",
                previousState: production.status,
                newState: production.status,
                details: { sectionId: saved.id, draftRevision: nextRevision },
            });

            return { section: saved, draftRevision: nextRevision };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome);
    } catch (error) {
        return serverError(error, "save production section");
    }
}

export async function reorderProductionSectionsService(
    deps: ProductionDeps,
    input: ReorderProductionSectionsInput,
): Promise<ActionResponse<{ draftRevision: number }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };
            if (!canEditProductionDraft(production.status)) {
                return { error: "Approved or published production records cannot be edited directly." as const };
            }
            if (production.currentDraftRevision !== input.expectedDraftRevision) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            const existing = await tx.getSections(production.id);
            const reorderError = validateSectionReorder(
                existing.map((s) => s.id),
                input.orderedSectionIds,
            );
            if (reorderError) {
                return { error: reorderError };
            }

            const nextRevision = input.expectedDraftRevision + 1;
            const bumped = await tx.bumpProductionDraftRevision(
                production.id,
                input.expectedDraftRevision,
                nextRevision,
            );
            if (!bumped) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            for (let i = 0; i < input.orderedSectionIds.length; i++) {
                const sectionId = input.orderedSectionIds[i];
                if (sectionId !== undefined) {
                    await tx.updateSectionOrder(sectionId, production.id, i + 1);
                }
            }

            await tx.insertAuditLog({
                productionId: production.id,
                actorUserId,
                action: "sections_reordered",
                previousState: production.status,
                newState: production.status,
                details: { orderedSectionIds: input.orderedSectionIds, draftRevision: nextRevision },
            });

            return { draftRevision: nextRevision };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome);
    } catch (error) {
        return serverError(error, "reorder production sections");
    }
}

export async function deleteProductionSectionService(
    deps: ProductionDeps,
    input: DeleteProductionSectionInput,
): Promise<ActionResponse<{ draftRevision: number }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };
            if (!canEditProductionDraft(production.status)) {
                return { error: "Approved or published production records cannot be edited directly." as const };
            }
            if (production.currentDraftRevision !== input.expectedDraftRevision) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            const existingSections = await tx.getSections(production.id);
            const targetSection = await tx.getSectionById(input.sectionId, production.id);
            if (!targetSection) {
                return { error: "Target section not found in this production workspace." as const };
            }
            const hasChildSections = existingSections.some((s) => s.parentSectionId === input.sectionId);
            if (hasChildSections) {
                return { error: "Cannot delete a section while child sections depend on it. Remove or reparent child sections first." as const };
            }

            const nextRevision = input.expectedDraftRevision + 1;
            const bumped = await tx.bumpProductionDraftRevision(
                production.id,
                input.expectedDraftRevision,
                nextRevision,
            );
            if (!bumped) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            const deleted = await tx.deleteSection(input.sectionId, production.id);
            if (!deleted) {
                throw new Error("Section deletion failed after the target was verified; rolling back the draft transaction.");
            }

            await tx.insertAuditLog({
                productionId: production.id,
                actorUserId,
                action: "section_deleted",
                previousState: production.status,
                newState: production.status,
                details: { sectionId: input.sectionId, draftRevision: nextRevision },
            });

            return { draftRevision: nextRevision };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome);
    } catch (error) {
        return serverError(error, "delete production section");
    }
}

export async function upsertProductionAssetService(
    deps: ProductionDeps,
    input: UpsertProductionAssetInput,
): Promise<ActionResponse<{ asset: ProductionAsset; draftRevision: number }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };
            if (!canEditProductionDraft(production.status)) {
                return { error: "Approved or published production records cannot be edited directly." as const };
            }
            if (production.currentDraftRevision !== input.expectedDraftRevision) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            if (input.originalFileId !== undefined && input.originalFileId !== null) {
                const file = await tx.getSubmissionFileById(input.originalFileId, production.acceptedVersionId);
                if (!file) {
                    return { error: "Referenced source file does not belong to the accepted submission version." as const };
                }
            }
            if (input.assetId !== undefined) {
                const targetAsset = await tx.getAssetById(input.assetId, production.id);
                if (!targetAsset) {
                    return { error: "Target asset not found in this production workspace." as const };
                }
            }

            const nextRevision = input.expectedDraftRevision + 1;
            const bumped = await tx.bumpProductionDraftRevision(
                production.id,
                input.expectedDraftRevision,
                nextRevision,
            );
            if (!bumped) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            let saved: ProductionAsset | null = null;
            if (input.assetId !== undefined) {
                saved = await tx.updateAsset({
                    assetId: input.assetId,
                    productionId: production.id,
                    assetType: input.assetType,
                    originalFileId: input.originalFileId ?? null,
                    generatedFilePath: cleanOptionalText(input.generatedFilePath, 500),
                    assetOrder: input.assetOrder,
                    label: cleanOptionalText(input.label, 100),
                    caption: cleanOptionalText(input.caption),
                    accessibilityDescription: cleanOptionalText(input.accessibilityDescription),
                    tableData: input.tableData ?? null,
                    checksum: cleanOptionalText(input.checksum, 64),
                });
                if (!saved) {
                    throw new Error("Asset update failed after the target was verified; rolling back the draft transaction.");
                }
            } else {
                saved = await tx.insertAsset({
                    productionId: production.id,
                    assetType: input.assetType,
                    originalFileId: input.originalFileId ?? null,
                    generatedFilePath: cleanOptionalText(input.generatedFilePath, 500),
                    assetOrder: input.assetOrder,
                    label: cleanOptionalText(input.label, 100),
                    caption: cleanOptionalText(input.caption),
                    accessibilityDescription: cleanOptionalText(input.accessibilityDescription),
                    tableData: input.tableData ?? null,
                    checksum: cleanOptionalText(input.checksum, 64),
                });
            }

            await tx.insertAuditLog({
                productionId: production.id,
                actorUserId,
                action: input.assetId ? "asset_updated" : "asset_created",
                previousState: production.status,
                newState: production.status,
                details: { assetId: saved.id, assetType: saved.assetType, draftRevision: nextRevision },
            });

            return { asset: saved, draftRevision: nextRevision };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome);
    } catch (error) {
        return serverError(error, "save production asset");
    }
}

export async function deleteProductionAssetService(
    deps: ProductionDeps,
    input: DeleteProductionAssetInput,
): Promise<ActionResponse<{ draftRevision: number }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };
            if (!canEditProductionDraft(production.status)) {
                return { error: "Approved or published production records cannot be edited directly." as const };
            }
            if (production.currentDraftRevision !== input.expectedDraftRevision) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            const targetAsset = await tx.getAssetById(input.assetId, production.id);
            if (!targetAsset) {
                return { error: "Target asset not found in this production workspace." as const };
            }

            const nextRevision = input.expectedDraftRevision + 1;
            const bumped = await tx.bumpProductionDraftRevision(
                production.id,
                input.expectedDraftRevision,
                nextRevision,
            );
            if (!bumped) {
                return { error: "Stale draft revision. Refresh the production workspace before saving." as const };
            }

            const deleted = await tx.deleteAsset(input.assetId, production.id);
            if (!deleted) {
                throw new Error("Asset deletion failed after the target was verified; rolling back the draft transaction.");
            }

            await tx.insertAuditLog({
                productionId: production.id,
                actorUserId,
                action: "asset_deleted",
                previousState: production.status,
                newState: production.status,
                details: { assetId: input.assetId, draftRevision: nextRevision },
            });

            return { draftRevision: nextRevision };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome);
    } catch (error) {
        return serverError(error, "delete production asset");
    }
}

export async function prepareImmutableProductionRevisionService(
    deps: ProductionDeps,
    input: PrepareProductionRevisionInput,
): Promise<ActionResponse<{ version: ProductionVersion; snapshotCount: number }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };
            if (!canEditProductionDraft(production.status)) {
                return { error: "Approved or published production records cannot be revised without requesting a correction." as const };
            }
            if (production.currentDraftRevision !== input.expectedDraftRevision) {
                return { error: "Stale draft revision. Refresh the production workspace before creating a revision snapshot." as const };
            }

            const [sections, assets, authors, existingVersions, latestRun, submission, publicationSummary] = await Promise.all([
                tx.getSections(production.id),
                tx.getAssets(production.id),
                tx.getSubmissionAuthors(production.submissionId),
                tx.getVersions(production.id),
                tx.getLatestCompletedReferenceRun(production.acceptedVersionId),
                tx.getSubmissionForUpdate(production.submissionId),
                tx.getPublicationSummary(production.submissionId),
            ]);
            if (!submission) return { error: "Submission not found." as const };

            const assetSnapshots = await Promise.all(assets.map(async (asset) => {
                const sourceFile = asset.originalFileId
                    ? await tx.getSubmissionFileById(asset.originalFileId, production.acceptedVersionId)
                    : null;
                return {
                    ...asset,
                    sourceFile: sourceFile ? {
                        fileUrl: sourceFile.fileUrl,
                        originalName: sourceFile.originalName,
                        contentSha256: sourceFile.contentSha256,
                    } : null,
                };
            }));

            const runReferences = latestRun ? await tx.getReferencesForRun(latestRun.id) : [];
            const unresolvedReferences = runReferences.filter((reference) =>
                reference.verificationStatus === "unverified" || reference.verificationStatus === "uncertain",
            );
            if (unresolvedReferences.length > 0) {
                return {
                    error: `${unresolvedReferences.length} reference candidate(s) are still unverified or uncertain. Confirm, mark unmatched, or exclude every candidate before freezing this production revision.` as const,
                };
            }
            const confirmedReferences = runReferences.filter((reference) => reference.verificationStatus === "confirmed");
            const snapshotReferences = runReferences.filter((reference) =>
                reference.verificationStatus === "confirmed" || reference.verificationStatus === "unmatched",
            );

            if (input.requireConfirmedReferences && confirmedReferences.length === 0) {
                return { error: "At least one editorially confirmed reference is required before freezing a reference snapshot." as const };
            }

            const nextVersionNumber = existingVersions.reduce(
                (max, v) => (v.versionNumber > max ? v.versionNumber : max),
                0,
            ) + 1;

            const version = await tx.insertProductionVersion({
                productionId: production.id,
                versionNumber: nextVersionNumber,
                draftRevision: production.currentDraftRevision,
                sourceSubmissionVersionId: production.acceptedVersionId,
                metadataSnapshot: {
                    title: production.title,
                    subtitle: production.subtitle,
                    abstract: production.abstract,
                    articleType: production.articleType,
                    language: production.language,
                    keywords: production.keywords,
                    fundingInformation: production.fundingInformation,
                    ethicsStatement: production.ethicsStatement,
                    conflictOfInterest: production.conflictOfInterest,
                    dataAvailability: production.dataAvailability,
                    paperId: submission.paperId,
                    publicationSummary,
                    authors,
                    sections,
                    assets: assetSnapshots,
                },
                schemaVersion: input.schemaVersion?.trim() || "1.3",
                createdByUserId: actorUserId,
            });

            if (latestRun && snapshotReferences.length > 0) {
                const frozenAt = new Date();
                await tx.insertReferenceSnapshots(
                    snapshotReferences.map((ref, idx) => ({
                        productionId: production.id,
                        productionVersionId: version.id,
                        sourceSubmissionVersionId: production.acceptedVersionId,
                        sourceRunId: latestRun.id,
                        sourceReferenceId: ref.id,
                        referenceOrder: idx + 1,
                        rawText: ref.rawText,
                        title: ref.title ?? null,
                        authors: ref.authors ?? [],
                        year: ref.year ?? null,
                        journalOrConference: ref.journalOrConference ?? null,
                        publisher: ref.publisher ?? null,
                        volume: ref.volume ?? null,
                        issue: ref.issue ?? null,
                        pages: ref.pages ?? null,
                        doi: ref.doi ?? null,
                        normalizedDoi: ref.normalizedDoi ?? null,
                        isbn: ref.isbn ?? null,
                        issn: ref.issn ?? null,
                        url: ref.url ?? null,
                        verifiedByUserId: ref.verifiedByUserId ?? null,
                        verifiedAt: ref.verifiedAt ?? null,
                        snapshotStatus: "frozen_for_revision" as const,
                        frozenByUserId: actorUserId,
                        frozenAt,
                        approvedByUserId: null,
                        approvedAt: null,
                    })),
                );
            }

            await tx.insertAuditLog({
                productionId: production.id,
                productionVersionId: version.id,
                actorUserId,
                action: "production_version_prepared",
                previousState: production.status,
                newState: production.status,
                details: {
                    versionNumber: version.versionNumber,
                    draftRevision: version.draftRevision,
                    confirmedReferenceCount: confirmedReferences.length,
                    unmatchedReferenceCount: snapshotReferences.length - confirmedReferences.length,
                    snapshotReferenceCount: snapshotReferences.length,
                    sourceRunId: latestRun?.id ?? null,
                },
            });

            return { version, snapshotCount: snapshotReferences.length };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome);
    } catch (error) {
        return serverError(error, "prepare immutable production revision");
    }
}

export async function approveProductionVersionService(
    deps: ProductionDeps,
    input: ApproveProductionVersionInput,
): Promise<ActionResponse<{ production: ArticleProduction; version: ProductionVersion }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };

            const targetVersion = await tx.getVersionById(input.productionVersionId, production.id);
            if (!targetVersion) {
                return { error: "Production version not found." as const };
            }

            const [allVersions, versionValidations] = await Promise.all([
                tx.getVersions(production.id),
                tx.getValidationsForProduction([targetVersion.id]),
            ]);
            const latestVersionNumber = allVersions.reduce<number | null>(
                (max, v) => (max === null || v.versionNumber > max ? v.versionNumber : max),
                null,
            );
            const latestValidation = versionValidations[0] ?? null;

            const approvalError = canApproveProductionVersion({
                productionStatus: production.status,
                currentDraftRevision: production.currentDraftRevision,
                targetDraftRevision: targetVersion.draftRevision,
                targetVersionNumber: targetVersion.versionNumber,
                latestVersionNumber,
                validationStatus: targetVersion.validationStatus,
                approvalStatus: targetVersion.approvalStatus,
                jatsChecksum: targetVersion.jatsChecksum,
                latestValidation,
            });
            if (approvalError) {
                return { error: approvalError };
            }

            const approvedAt = new Date();
            await tx.supersedeApprovedVersions(production.id, targetVersion.id);
            const approvedVersion = await tx.approveProductionVersion({
                versionId: targetVersion.id,
                productionId: production.id,
                approvedByUserId: actorUserId,
                approvedAt,
            });
            if (!approvedVersion) {
                return { error: "Target production version could not be approved." as const };
            }

            await tx.approveReferenceSnapshotsForVersion({
                productionVersionId: approvedVersion.id,
                approvedByUserId: actorUserId,
                approvedAt,
            });

            const updatedProduction = await tx.updateProductionStatus({
                productionId: production.id,
                expectedStatus: "proof_review",
                nextStatus: "approved",
                approvedVersionId: approvedVersion.id,
            });
            if (!updatedProduction) {
                return { error: "Production status changed concurrently. Refresh and retry." as const };
            }

            await tx.insertAuditLog({
                productionId: production.id,
                productionVersionId: approvedVersion.id,
                actorUserId,
                action: "production_version_approved",
                previousState: production.status,
                newState: "approved",
                details: {
                    versionNumber: approvedVersion.versionNumber,
                    draftRevision: approvedVersion.draftRevision,
                    jatsChecksum: approvedVersion.jatsChecksum,
                    validationId: latestValidation?.id ?? null,
                    notes: cleanOptionalText(input.notes),
                },
            });

            return { production: updatedProduction, version: approvedVersion };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome);
    } catch (error) {
        return serverError(error, "approve production version");
    }
}

export async function transitionProductionStatusService(
    deps: ProductionDeps,
    input: TransitionProductionStatusInput,
): Promise<ActionResponse<ArticleProduction>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };

            if (production.currentDraftRevision !== input.expectedDraftRevision) {
                return { error: "Stale draft revision. Refresh the production workspace before transitioning state." as const };
            }
            if (!canTransitionProductionStatus(production.status, input.targetStatus)) {
                return { error: `Transition from '${production.status}' to '${input.targetStatus}' is not allowed.` as const };
            }

            if (input.targetStatus === "approved" || input.targetStatus === "published") {
                if (!production.approvedVersionId) {
                    return { error: "An approved immutable production version is required before entering approved or published state." as const };
                }
                const approvedVer = await tx.getVersionById(production.approvedVersionId, production.id);
                if (!approvedVer || approvedVer.approvalStatus !== "approved") {
                    return { error: "Referenced approved production version is not in approved state." as const };
                }
            }

            const updated = await tx.updateProductionStatus({
                productionId: production.id,
                expectedStatus: production.status,
                nextStatus: input.targetStatus,
            });
            if (!updated) {
                return { error: "Production state changed concurrently. Refresh and retry." as const };
            }

            await tx.insertAuditLog({
                productionId: production.id,
                actorUserId,
                action: "status_transition",
                previousState: production.status,
                newState: input.targetStatus,
                details: { notes: cleanOptionalText(input.notes) },
            });

            return { production: updated };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome.production);
    } catch (error) {
        return serverError(error, "transition production status");
    }
}

export async function getProductionHistoryService(
    deps: ProductionDeps,
    submissionId: number,
): Promise<ActionResponse<{ versions: ProductionVersion[]; auditLogs: ProductionAuditLog[] }>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }

        const store = deps.readOnlyStore();
        const production = await store.getProductionBySubmissionForUpdate(submissionId);
        if (!production) {
            return actionSuccess({ versions: [], auditLogs: [] });
        }

        const [versions, auditLogs] = await Promise.all([
            store.getVersions(production.id),
            store.getAuditLogs(production.id),
        ]);
        return actionSuccess({ versions, auditLogs });
    } catch (error) {
        return serverError(error, "load production history");
    }
}

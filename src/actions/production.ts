"use server";
import "server-only";

import { and, asc, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
    articleProductions,
    productionAssets,
    productionAuditLogs,
    productionReferenceSnapshots,
    productionSections,
    productionValidations,
    productionVersions,
    publications,
    referenceExtractionRuns,
    submissionAuthors,
    submissionFiles,
    submissionReferences,
    submissions,
    submissionVersions,
    volumesIssues,
} from "@/db/schema";
import type {
    ArticleProduction,
    ProductionAsset,
    ProductionAuditLog,
    ProductionSection,
    ProductionValidation,
    ProductionVersion,
} from "@/db/types";
import { actionError, actionSuccess, type ActionResponse } from "@/lib/action-response";
import { getServerSession } from "@/lib/auth";
import { getSettingsData } from "@/actions/settings";
import { uploadFileToStorage, safeDeleteFile } from "@/lib/fs-utils";
import { getStorageServiceClient } from "@/lib/storage-service-client";
import { runAndRecordProductionValidation } from "@/features/production/server/production-validator-boundary";
import { generateProductionJatsService } from "@/features/production/lib/production-jats-service";
import {
    approveProductionVersionService,
    createProductionFromAcceptedSubmissionService,
    deleteProductionAssetService,
    deleteProductionSectionService,
    getProductionDetailsService,
    getProductionHistoryService,
    prepareImmutableProductionRevisionService,
    reorderProductionSectionsService,
    transitionProductionStatusService,
    updateProductionDraftMetadataService,
    upsertProductionAssetService,
    upsertProductionSectionService,
    type ApproveProductionVersionInput,
    type DeleteProductionAssetInput,
    type DeleteProductionSectionInput,
    type PrepareProductionRevisionInput,
    type ProductionDeps,
    type ProductionDetailsBundle,
    type ProductionTx,
    type ReorderProductionSectionsInput,
    type TransitionProductionStatusInput,
    type UpdateProductionDraftMetadataInput,
    type UpsertProductionAssetInput,
    type UpsertProductionSectionInput,
} from "@/features/production/lib/production-service";

type DrizzleQueryRunner = Pick<typeof db, "select" | "insert" | "update" | "delete">;

function createDrizzleProductionTx(runner: DrizzleQueryRunner, useRowLocks: boolean): ProductionTx {
    return {
        async getSubmissionForUpdate(submissionId) {
            const base = runner
                .select({ id: submissions.id, status: submissions.status, paperId: submissions.paperId })
                .from(submissions)
                .where(eq(submissions.id, submissionId));
            const [row] = await (useRowLocks ? base.for("update") : base).limit(1);
            return row ?? null;
        },

        async getLatestSubmissionVersion(submissionId) {
            const [row] = await runner
                .select()
                .from(submissionVersions)
                .where(eq(submissionVersions.submissionId, submissionId))
                .orderBy(desc(submissionVersions.versionNumber))
                .limit(1);
            return row ?? null;
        },

        async getSubmissionVersionById(versionId) {
            const [row] = await runner
                .select()
                .from(submissionVersions)
                .where(eq(submissionVersions.id, versionId))
                .limit(1);
            return row ?? null;
        },

        async getSubmissionAuthors(submissionId) {
            return runner
                .select()
                .from(submissionAuthors)
                .where(eq(submissionAuthors.submissionId, submissionId))
                .orderBy(asc(submissionAuthors.orderIndex), asc(submissionAuthors.id));
        },

        async getVersionFiles(versionId) {
            return runner
                .select()
                .from(submissionFiles)
                .where(eq(submissionFiles.versionId, versionId))
                .orderBy(asc(submissionFiles.id));
        },

        async getPublicationSummary(submissionId) {
            const [row] = await runner
                .select({
                    doi: publications.doi,
                    doiProvider: publications.doiProvider,
                    doiRegistrationStatus: publications.doiRegistrationStatus,
                    volumeNumber: volumesIssues.volumeNumber,
                    issueNumber: volumesIssues.issueNumber,
                    startPage: publications.startPage,
                    endPage: publications.endPage,
                    issueYear: volumesIssues.year,
                    issueStatus: volumesIssues.status,
                    issueDatePublished: volumesIssues.datePublished,
                    publishedAt: publications.publishedAt,
                    licenseUrl: publications.licenseUrl,
                    copyrightHolder: publications.copyrightHolder,
                    copyrightYear: publications.copyrightYear,
                    finalPdfUrl: publications.finalPdfUrl,
                })
                .from(publications)
                .leftJoin(volumesIssues, eq(publications.issueId, volumesIssues.id))
                .where(eq(publications.submissionId, submissionId))
                .limit(1);
            return row ?? null;
        },

        async getSubmissionFileById(fileId, versionId) {
            const [row] = await runner
                .select()
                .from(submissionFiles)
                .where(and(eq(submissionFiles.id, fileId), eq(submissionFiles.versionId, versionId)))
                .limit(1);
            return row ?? null;
        },

        async getProductionBySubmissionForUpdate(submissionId) {
            const base = runner
                .select()
                .from(articleProductions)
                .where(eq(articleProductions.submissionId, submissionId));
            const [row] = await (useRowLocks ? base.for("update") : base).limit(1);
            return row ?? null;
        },

        async insertProduction(input) {
            const [inserted] = await runner
                .insert(articleProductions)
                .values({
                    submissionId: input.submissionId,
                    acceptedVersionId: input.acceptedVersionId,
                    status: input.status,
                    currentDraftRevision: 1,
                    title: input.title,
                    abstract: input.abstract,
                    keywords: input.keywords,
                    fundingInformation: input.fundingInformation,
                    ethicsStatement: input.ethicsStatement,
                    conflictOfInterest: input.conflictOfInterest,
                    dataAvailability: input.dataAvailability,
                    createdByUserId: input.createdByUserId,
                })
                .$returningId();
            if (!inserted) throw new Error("Failed to insert production workspace.");
            const [created] = await runner
                .select()
                .from(articleProductions)
                .where(eq(articleProductions.id, inserted.id))
                .limit(1);
            if (!created) throw new Error("Failed to reload created production workspace.");
            return created;
        },

        async updateProductionDraft(input) {
            const updateRes = await runner
                .update(articleProductions)
                .set({
                    currentDraftRevision: input.nextDraftRevision,
                    title: input.title,
                    subtitle: input.subtitle,
                    abstract: input.abstract,
                    articleType: input.articleType,
                    language: input.language,
                    keywords: input.keywords,
                    fundingInformation: input.fundingInformation,
                    ethicsStatement: input.ethicsStatement,
                    conflictOfInterest: input.conflictOfInterest,
                    dataAvailability: input.dataAvailability,
                })
                .where(and(
                    eq(articleProductions.id, input.productionId),
                    eq(articleProductions.currentDraftRevision, input.expectedDraftRevision),
                ));
            if ((updateRes[0]?.affectedRows ?? 0) === 0) return null;
            const [updated] = await runner
                .select()
                .from(articleProductions)
                .where(eq(articleProductions.id, input.productionId))
                .limit(1);
            return updated ?? null;
        },

        async bumpProductionDraftRevision(productionId, expectedDraftRevision, nextDraftRevision) {
            const updateRes = await runner
                .update(articleProductions)
                .set({ currentDraftRevision: nextDraftRevision })
                .where(and(
                    eq(articleProductions.id, productionId),
                    eq(articleProductions.currentDraftRevision, expectedDraftRevision),
                ));
            return (updateRes[0]?.affectedRows ?? 0) > 0;
        },

        async updateProductionStatus(input) {
            const setValues: {
                status: ArticleProduction["status"];
                approvedVersionId?: number | null;
            } = { status: input.nextStatus };
            if (input.approvedVersionId !== undefined) {
                setValues.approvedVersionId = input.approvedVersionId;
            }
            const updateRes = await runner
                .update(articleProductions)
                .set(setValues)
                .where(and(
                    eq(articleProductions.id, input.productionId),
                    eq(articleProductions.status, input.expectedStatus),
                ));
            if ((updateRes[0]?.affectedRows ?? 0) === 0) return null;
            const [updated] = await runner
                .select()
                .from(articleProductions)
                .where(eq(articleProductions.id, input.productionId))
                .limit(1);
            return updated ?? null;
        },

        async getSections(productionId) {
            return runner
                .select()
                .from(productionSections)
                .where(eq(productionSections.productionId, productionId))
                .orderBy(asc(productionSections.sectionOrder), asc(productionSections.id));
        },

        async getSectionById(sectionId, productionId) {
            const [row] = await runner
                .select()
                .from(productionSections)
                .where(and(
                    eq(productionSections.id, sectionId),
                    eq(productionSections.productionId, productionId),
                ))
                .limit(1);
            return row ?? null;
        },

        async insertSection(input) {
            const [inserted] = await runner
                .insert(productionSections)
                .values(input)
                .$returningId();
            if (!inserted) throw new Error("Failed to insert production section.");
            const [created] = await runner
                .select()
                .from(productionSections)
                .where(eq(productionSections.id, inserted.id))
                .limit(1);
            if (!created) throw new Error("Failed to reload created production section.");
            return created;
        },

        async updateSection(input) {
            const updateRes = await runner
                .update(productionSections)
                .set({
                    parentSectionId: input.parentSectionId,
                    sectionOrder: input.sectionOrder,
                    sectionType: input.sectionType,
                    title: input.title,
                    structuredContent: input.structuredContent,
                })
                .where(and(
                    eq(productionSections.id, input.sectionId),
                    eq(productionSections.productionId, input.productionId),
                ));
            if ((updateRes[0]?.affectedRows ?? 0) === 0) return null;
            const [updated] = await runner
                .select()
                .from(productionSections)
                .where(eq(productionSections.id, input.sectionId))
                .limit(1);
            return updated ?? null;
        },

        async deleteSection(sectionId, productionId) {
            const res = await runner
                .delete(productionSections)
                .where(and(
                    eq(productionSections.id, sectionId),
                    eq(productionSections.productionId, productionId),
                ));
            return (res[0]?.affectedRows ?? 0) > 0;
        },

        async updateSectionOrder(sectionId, productionId, sectionOrder) {
            await runner
                .update(productionSections)
                .set({ sectionOrder })
                .where(and(
                    eq(productionSections.id, sectionId),
                    eq(productionSections.productionId, productionId),
                ));
        },

        async getAssets(productionId) {
            return runner
                .select()
                .from(productionAssets)
                .where(eq(productionAssets.productionId, productionId))
                .orderBy(asc(productionAssets.assetOrder), asc(productionAssets.id));
        },

        async getAssetById(assetId, productionId) {
            const [row] = await runner
                .select()
                .from(productionAssets)
                .where(and(
                    eq(productionAssets.id, assetId),
                    eq(productionAssets.productionId, productionId),
                ))
                .limit(1);
            return row ?? null;
        },

        async insertAsset(input) {
            const [inserted] = await runner
                .insert(productionAssets)
                .values(input)
                .$returningId();
            if (!inserted) throw new Error("Failed to insert production asset.");
            const [created] = await runner
                .select()
                .from(productionAssets)
                .where(eq(productionAssets.id, inserted.id))
                .limit(1);
            if (!created) throw new Error("Failed to reload created production asset.");
            return created;
        },

        async updateAsset(input) {
            const updateRes = await runner
                .update(productionAssets)
                .set({
                    assetType: input.assetType,
                    originalFileId: input.originalFileId,
                    generatedFilePath: input.generatedFilePath,
                    assetOrder: input.assetOrder,
                    label: input.label,
                    caption: input.caption,
                    accessibilityDescription: input.accessibilityDescription,
                    tableData: input.tableData,
                    checksum: input.checksum,
                })
                .where(and(
                    eq(productionAssets.id, input.assetId),
                    eq(productionAssets.productionId, input.productionId),
                ));
            if ((updateRes[0]?.affectedRows ?? 0) === 0) return null;
            const [updated] = await runner
                .select()
                .from(productionAssets)
                .where(eq(productionAssets.id, input.assetId))
                .limit(1);
            return updated ?? null;
        },

        async deleteAsset(assetId, productionId) {
            const res = await runner
                .delete(productionAssets)
                .where(and(
                    eq(productionAssets.id, assetId),
                    eq(productionAssets.productionId, productionId),
                ));
            return (res[0]?.affectedRows ?? 0) > 0;
        },

        async getLatestCompletedReferenceRun(versionId) {
            const [run] = await runner
                .select()
                .from(referenceExtractionRuns)
                .where(and(
                    eq(referenceExtractionRuns.versionId, versionId),
                    inArray(referenceExtractionRuns.status, ["completed", "completed_with_warnings"]),
                ))
                .orderBy(desc(referenceExtractionRuns.id))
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

        async getVersions(productionId) {
            return runner
                .select()
                .from(productionVersions)
                .where(eq(productionVersions.productionId, productionId))
                .orderBy(desc(productionVersions.versionNumber));
        },

        async getVersionById(versionId, productionId) {
            const [row] = await runner
                .select()
                .from(productionVersions)
                .where(and(
                    eq(productionVersions.id, versionId),
                    eq(productionVersions.productionId, productionId),
                ))
                .limit(1);
            return row ?? null;
        },

        async insertProductionVersion(input) {
            const [inserted] = await runner
                .insert(productionVersions)
                .values({
                    productionId: input.productionId,
                    versionNumber: input.versionNumber,
                    draftRevision: input.draftRevision,
                    sourceSubmissionVersionId: input.sourceSubmissionVersionId,
                    metadataSnapshot: input.metadataSnapshot,
                    schemaVersion: input.schemaVersion,
                    validationStatus: "pending",
                    approvalStatus: "pending",
                    createdByUserId: input.createdByUserId,
                })
                .$returningId();
            if (!inserted) throw new Error("Failed to insert production version.");
            const [created] = await runner
                .select()
                .from(productionVersions)
                .where(eq(productionVersions.id, inserted.id))
                .limit(1);
            if (!created) throw new Error("Failed to reload created production version.");
            return created;
        },

        async insertReferenceSnapshots(rows) {
            if (rows.length === 0) return;
            await runner.insert(productionReferenceSnapshots).values(
                rows.map((row) => ({
                    ...row,
                    authors: row.authors ?? [],
                })),
            );
        },

        async approveReferenceSnapshotsForVersion(input) {
            await runner
                .update(productionReferenceSnapshots)
                .set({
                    snapshotStatus: "approved_for_publication",
                    approvedByUserId: input.approvedByUserId,
                    approvedAt: input.approvedAt,
                })
                .where(and(
                    eq(productionReferenceSnapshots.productionVersionId, input.productionVersionId),
                    eq(productionReferenceSnapshots.snapshotStatus, "frozen_for_revision"),
                ));
        },

        async getValidationsForProduction(versionIds) {
            if (versionIds.length === 0) return [];
            return runner
                .select()
                .from(productionValidations)
                .where(inArray(productionValidations.productionVersionId, versionIds))
                .orderBy(desc(productionValidations.createdAt), desc(productionValidations.id));
        },

        async insertValidation(input) {
            const [inserted] = await runner
                .insert(productionValidations)
                .values(input)
                .$returningId();
            if (!inserted) throw new Error("Failed to insert production validation.");
            const [created] = await runner
                .select()
                .from(productionValidations)
                .where(eq(productionValidations.id, inserted.id))
                .limit(1);
            if (!created) throw new Error("Failed to reload created production validation.");
            return created;
        },

        async updateVersionValidationStatus(versionId, validationStatus) {
            await runner
                .update(productionVersions)
                .set({ validationStatus })
                .where(eq(productionVersions.id, versionId));
        },

        async updateProductionVersionJatsArtifact(input) {
            const updateRes = await runner
                .update(productionVersions)
                .set({ jatsFilePath: input.filePath, jatsChecksum: input.checksum })
                .where(and(
                    eq(productionVersions.id, input.versionId),
                    eq(productionVersions.approvalStatus, "pending"),
                    isNull(productionVersions.jatsFilePath),
                    isNull(productionVersions.jatsChecksum),
                ));
            return (updateRes[0]?.affectedRows ?? 0) > 0;
        },

        async supersedeApprovedVersions(productionId, excludeVersionId) {
            await runner
                .update(productionVersions)
                .set({ approvalStatus: "superseded" })
                .where(and(
                    eq(productionVersions.productionId, productionId),
                    eq(productionVersions.approvalStatus, "approved"),
                    ne(productionVersions.id, excludeVersionId),
                ));
        },

        async approveProductionVersion(input) {
            const updateRes = await runner
                .update(productionVersions)
                .set({
                    approvalStatus: "approved",
                    approvedByUserId: input.approvedByUserId,
                    approvedAt: input.approvedAt,
                })
                .where(and(
                    eq(productionVersions.id, input.versionId),
                    eq(productionVersions.productionId, input.productionId),
                    eq(productionVersions.approvalStatus, "pending"),
                ));
            if ((updateRes[0]?.affectedRows ?? 0) === 0) return null;
            const [updated] = await runner
                .select()
                .from(productionVersions)
                .where(eq(productionVersions.id, input.versionId))
                .limit(1);
            return updated ?? null;
        },

        async getReferenceSnapshotsForProduction(productionId) {
            return runner
                .select()
                .from(productionReferenceSnapshots)
                .where(eq(productionReferenceSnapshots.productionId, productionId))
                .orderBy(desc(productionReferenceSnapshots.productionVersionId), asc(productionReferenceSnapshots.referenceOrder));
        },

        async getAuditLogs(productionId) {
            return runner
                .select()
                .from(productionAuditLogs)
                .where(eq(productionAuditLogs.productionId, productionId))
                .orderBy(desc(productionAuditLogs.createdAt), desc(productionAuditLogs.id));
        },

        async insertAuditLog(input) {
            await runner.insert(productionAuditLogs).values({
                productionId: input.productionId,
                productionVersionId: input.productionVersionId ?? null,
                actorUserId: input.actorUserId,
                action: input.action,
                previousState: input.previousState ?? null,
                newState: input.newState ?? null,
                details: input.details ?? null,
            });
        },
    };
}

function getProductionDeps(): ProductionDeps {
    return {
        getSession: getServerSession,
        withTransaction: (_submissionId, fn) => db.transaction((tx) => fn(createDrizzleProductionTx(tx, true))),
        readOnlyStore: () => createDrizzleProductionTx(db, false),
        revalidateSubmissionPaths: (submissionId) => {
            revalidatePath(`/admin/submissions/${submissionId}`);
            revalidatePath(`/editor/submissions/${submissionId}`);
        },
    };
}

export async function createProductionFromAcceptedSubmission(
    submissionId: number,
): Promise<ActionResponse<ArticleProduction>> {
    return createProductionFromAcceptedSubmissionService(getProductionDeps(), submissionId);
}

export async function getProductionDetails(
    submissionId: number,
): Promise<ActionResponse<ProductionDetailsBundle | null>> {
    return getProductionDetailsService(getProductionDeps(), submissionId);
}

export async function updateProductionDraftMetadata(
    input: UpdateProductionDraftMetadataInput,
): Promise<ActionResponse<ArticleProduction>> {
    return updateProductionDraftMetadataService(getProductionDeps(), input);
}

export async function upsertProductionSection(
    input: UpsertProductionSectionInput,
): Promise<ActionResponse<{ section: ProductionSection; draftRevision: number }>> {
    return upsertProductionSectionService(getProductionDeps(), input);
}

export async function reorderProductionSections(
    input: ReorderProductionSectionsInput,
): Promise<ActionResponse<{ draftRevision: number }>> {
    return reorderProductionSectionsService(getProductionDeps(), input);
}

export async function deleteProductionSection(
    input: DeleteProductionSectionInput,
): Promise<ActionResponse<{ draftRevision: number }>> {
    return deleteProductionSectionService(getProductionDeps(), input);
}

export async function upsertProductionAsset(
    input: UpsertProductionAssetInput,
): Promise<ActionResponse<{ asset: ProductionAsset; draftRevision: number }>> {
    return upsertProductionAssetService(getProductionDeps(), input);
}

export async function deleteProductionAsset(
    input: DeleteProductionAssetInput,
): Promise<ActionResponse<{ draftRevision: number }>> {
    return deleteProductionAssetService(getProductionDeps(), input);
}

export async function prepareImmutableProductionRevision(
    input: PrepareProductionRevisionInput,
): Promise<ActionResponse<{ version: ProductionVersion; snapshotCount: number }>> {
    return prepareImmutableProductionRevisionService(getProductionDeps(), input);
}

function createProductionJatsValidator() {
    return {
        validatorName: "NLM JATS 1.3 Publishing XSD",
        schemaVersion: "1.3",
        validate: async (target: { productionVersionId: number; jatsFilePath: string; jatsChecksum: string; schemaVersion: string }) => {
            const result = await getStorageServiceClient().validateJats(target.jatsFilePath, target.jatsChecksum);
            return {
                validationStatus: result.valid ? "valid" as const : "invalid" as const,
                issues: result.issues.map((issue) => ({
                    code: issue.code,
                    severity: issue.severity,
                    message: issue.message,
                    ...(issue.path ? { path: issue.path } : {}),
                })),
            };
        },
    };
}

async function validateAndAdvanceProductionJats(
    deps: ReturnType<typeof getProductionDeps>,
    input: { submissionId: number; productionVersionId: number },
): Promise<ActionResponse<ProductionValidation>> {
    const target = await deps.withTransaction(input.submissionId, async (tx) => {
        const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
        if (!production || production.status !== "jats_validation") {
            return { error: "Production must be in JATS Validation before validating an artifact." as const };
        }
        const version = await tx.getVersionById(input.productionVersionId, production.id);
        if (!version || version.approvalStatus !== "pending" || !version.jatsFilePath || !version.jatsChecksum) {
            return { error: "A pending production revision with a stored JATS artifact is required." as const };
        }
        return { draftRevision: version.draftRevision };
    });
    if ("error" in target) return actionError(target.error);

    const validation = await runAndRecordProductionValidation(
        { ...deps, validator: createProductionJatsValidator() },
        input,
    );
    if (!validation.success || !validation.data) {
        return actionError(validation.success ? "JATS validation returned no result." : validation.error);
    }

    if (validation.data.validationStatus === "valid" || validation.data.validationStatus === "valid_with_warnings") {
        const transition = await transitionProductionStatusService(deps, {
            submissionId: input.submissionId,
            expectedDraftRevision: target.draftRevision,
            targetStatus: "proof_generation",
            notes: "JATS 1.3 Publishing XSD validation passed.",
        });
        if (!transition.success) {
            return actionError(transition.error || "JATS validated, but production could not advance to proof generation.");
        }
    }

    return actionSuccess(validation.data);
}

export async function validateProductionJats(
    input: { submissionId: number; productionVersionId: number },
): Promise<ActionResponse<ProductionValidation>> {
    return validateAndAdvanceProductionJats(getProductionDeps(), input);
}

export async function generateAndValidateProductionJats(
    input: { submissionId: number; productionVersionId: number },
): Promise<ActionResponse<{ version: ProductionVersion; validation: ProductionValidation }>> {
    const deps = getProductionDeps();
    const generated = await generateProductionJatsService({
        ...deps,
        uploadArtifact: uploadFileToStorage,
        deleteArtifact: safeDeleteFile,
    }, { ...input, settings: await getSettingsData() });
    if (!generated.success || !generated.data) {
        return actionError(generated.success ? "JATS generation returned no artifact." : generated.error);
    }

    const validation = await validateAndAdvanceProductionJats(deps, input);
    if (!validation.success || !validation.data) {
        return actionError(validation.success ? "JATS validation returned no result." : validation.error);
    }

    return actionSuccess({ version: generated.data.version, validation: validation.data });
}

export async function approveProductionVersion(
    input: ApproveProductionVersionInput,
): Promise<ActionResponse<{ production: ArticleProduction; version: ProductionVersion }>> {
    return approveProductionVersionService(getProductionDeps(), input);
}

export async function transitionProductionStatus(
    input: TransitionProductionStatusInput,
): Promise<ActionResponse<ArticleProduction>> {
    return transitionProductionStatusService(getProductionDeps(), input);
}

export async function getProductionHistory(
    submissionId: number,
): Promise<ActionResponse<{ versions: ProductionVersion[]; auditLogs: ProductionAuditLog[] }>> {
    return getProductionHistoryService(getProductionDeps(), submissionId);
}

import { randomUUID, createHash } from "node:crypto";
import type { ProductionReferenceSnapshot, ProductionVersion } from "@/db/types";
import type { JournalSettings } from "@/db/settings-defaults";
import { actionError, actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import { isProductionStaffRole } from "./production-policy";
import type { ProductionDeps } from "./production-service";
import { generateProductionJatsXml } from "./production-jats-generator";

export interface GenerateProductionJatsDeps extends ProductionDeps {
    uploadArtifact: (filePath: string, bytes: Buffer) => Promise<void>;
    deleteArtifact: (filePath: string) => Promise<void>;
}

export async function generateProductionJatsService(
    deps: GenerateProductionJatsDeps,
    input: { submissionId: number; productionVersionId: number; settings: JournalSettings },
): Promise<ActionResponse<{ version: ProductionVersion; checksum: string; filePath: string }>> {
    let uploadedFilePath: string | null = null;
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const snapshot = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };
            if (production.status !== "jats_generation") {
                return { error: "JATS can only be generated while the production workspace is in the JATS Generation stage." as const };
            }
            const version = await tx.getVersionById(input.productionVersionId, production.id);
            if (!version) return { error: "Production revision not found." as const };
            if (version.approvalStatus !== "pending" || version.jatsFilePath || version.jatsChecksum) {
                return { error: "This production revision already has an artifact or is immutable. Create a new revision instead." as const };
            }
            if (version.draftRevision !== production.currentDraftRevision
                || version.sourceSubmissionVersionId !== production.acceptedVersionId) {
                return { error: "The production revision is stale or no longer matches the accepted manuscript. Prepare a new revision." as const };
            }

            const references = (await tx.getReferenceSnapshotsForProduction(production.id))
                .filter((reference) => reference.productionVersionId === version.id)
                .sort((a, b) => a.referenceOrder - b.referenceOrder || a.id - b.id);
            if (references.some((reference) =>
                reference.sourceSubmissionVersionId !== version.sourceSubmissionVersionId
                || reference.snapshotStatus !== "frozen_for_revision" && reference.snapshotStatus !== "approved_for_publication",
            )) {
                return { error: "Reference snapshots are not bound to this accepted manuscript revision." as const };
            }

            return {
                productionId: production.id,
                version,
                references,
            };
        });
        if ("error" in snapshot) return actionError(snapshot.error);

        const xml = generateProductionJatsXml({
            metadataSnapshot: snapshot.version.metadataSnapshot,
            references: snapshot.references as ProductionReferenceSnapshot[],
            settings: input.settings,
            schemaVersion: snapshot.version.schemaVersion,
        });
        const bytes = Buffer.from(xml, "utf8");
        const checksum = createHash("sha256").update(bytes).digest("hex");
        const filePath = `production/${input.submissionId}/versions/${snapshot.version.versionNumber}/article-${randomUUID()}.xml`;
        uploadedFilePath = filePath;
        await deps.uploadArtifact(filePath, bytes);

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production || production.status !== "jats_generation") {
                return { error: "Production stage changed while JATS was being generated." as const };
            }
            const currentVersion = await tx.getVersionById(input.productionVersionId, production.id);
            if (!currentVersion
                || currentVersion.approvalStatus !== "pending"
                || currentVersion.jatsFilePath
                || currentVersion.jatsChecksum
                || currentVersion.draftRevision !== production.currentDraftRevision
                || currentVersion.sourceSubmissionVersionId !== production.acceptedVersionId) {
                return { error: "The production revision changed while JATS was being generated. The artifact was not attached." as const };
            }

            const artifactSaved = await tx.updateProductionVersionJatsArtifact({
                versionId: currentVersion.id,
                filePath,
                checksum,
            });
            if (!artifactSaved) return { error: "The production revision already has a JATS artifact. Refresh before retrying." as const };

            const transitioned = await tx.updateProductionStatus({
                productionId: production.id,
                expectedStatus: "jats_generation",
                nextStatus: "jats_validation",
            });
            if (!transitioned) {
                throw new Error("Production status changed concurrently while attaching the JATS artifact.");
            }

            await tx.insertAuditLog({
                productionId: production.id,
                productionVersionId: currentVersion.id,
                actorUserId,
                action: "production_jats_generated",
                previousState: "jats_generation",
                newState: "jats_validation",
                details: {
                    versionNumber: currentVersion.versionNumber,
                    draftRevision: currentVersion.draftRevision,
                    jatsChecksum: checksum,
                    referenceCount: snapshot.references.length,
                    filePath,
                },
            });

            const updatedVersion = await tx.getVersionById(currentVersion.id, production.id);
            if (!updatedVersion) throw new Error("JATS artifact was saved but the production revision could not be reloaded.");
            return { version: updatedVersion };
        });

        if ("error" in outcome) {
            await deps.deleteArtifact(filePath);
            uploadedFilePath = null;
            return actionError(outcome.error);
        }

        uploadedFilePath = null;
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess({
            version: outcome.version,
            checksum,
            filePath,
        });
    } catch (error) {
        if (uploadedFilePath) {
            await deps.deleteArtifact(uploadedFilePath);
        }
        return serverError(error, "generate immutable production JATS");
    }
}

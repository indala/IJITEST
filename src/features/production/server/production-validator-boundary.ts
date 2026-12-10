import "server-only";

import type { ProductionValidation } from "@/db/types";
import type { ProductionValidationIssue } from "@/db/schema";
import { actionError, actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import { isProductionStaffRole } from "@/features/production/lib/production-policy";
import type { ProductionDeps } from "@/features/production/lib/production-service";

export interface ProductionJatsValidator {
    readonly validatorName: string;
    readonly schemaVersion: string;
    validate(input: {
        productionVersionId: number;
        jatsFilePath: string;
        jatsChecksum: string;
        schemaVersion: string;
    }): Promise<{
        validationStatus: ProductionValidation["validationStatus"];
        issues: ProductionValidationIssue[];
        reportFilePath?: string | null;
    }>;
}

export interface RunProductionValidationDeps extends ProductionDeps {
    validator: ProductionJatsValidator;
}

/**
 * Trusted server-only boundary that executes a configured ProductionJatsValidator
 * against a pending production version's exact JATS artifact and checksum, then
 * persists the validator-produced result. Never accepts status or issues from callers.
 */
export async function runAndRecordProductionValidation(
    deps: RunProductionValidationDeps,
    input: { submissionId: number; productionVersionId: number },
): Promise<ActionResponse<ProductionValidation>> {
    try {
        const session = await deps.getSession();
        if (!session?.user || !isProductionStaffRole(session.user.role)) {
            return actionError("Unauthorized");
        }
        const actorUserId = session.user.id;

        const targetCheck = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };

            const targetVersion = await tx.getVersionById(input.productionVersionId, production.id);
            if (!targetVersion) {
                return { error: "Production version not found." as const };
            }
            if (targetVersion.approvalStatus !== "pending") {
                return { error: "Cannot validate a non-pending or immutable production version." as const };
            }
            if (!targetVersion.jatsFilePath || !targetVersion.jatsChecksum || !/^[a-f0-9]{64}$/i.test(targetVersion.jatsChecksum)) {
                return { error: "Production version does not have a JATS artifact and SHA-256 checksum to validate." as const };
            }
            return {
                productionId: production.id,
                versionId: targetVersion.id,
                jatsFilePath: targetVersion.jatsFilePath,
                jatsChecksum: targetVersion.jatsChecksum,
                schemaVersion: targetVersion.schemaVersion,
            };
        });

        if ("error" in targetCheck) return actionError(targetCheck.error);

        const validatorOutput = await deps.validator.validate({
            productionVersionId: targetCheck.versionId,
            jatsFilePath: targetCheck.jatsFilePath,
            jatsChecksum: targetCheck.jatsChecksum,
            schemaVersion: targetCheck.schemaVersion,
        });

        const errorCount = validatorOutput.issues.filter((i) => i.severity === "error").length;
        const warningCount = validatorOutput.issues.filter((i) => i.severity === "warning").length;
        const effectiveStatus: ProductionValidation["validationStatus"] = errorCount > 0
            ? "invalid"
            : validatorOutput.validationStatus;

        const outcome = await deps.withTransaction(input.submissionId, async (tx) => {
            const production = await tx.getProductionBySubmissionForUpdate(input.submissionId);
            if (!production) return { error: "Production workspace not found." as const };

            const currentVersion = await tx.getVersionById(targetCheck.versionId, production.id);
            if (!currentVersion || currentVersion.approvalStatus !== "pending") {
                return { error: "Production version is no longer pending; validation result discarded." as const };
            }
            if (currentVersion.jatsChecksum !== targetCheck.jatsChecksum) {
                return { error: "Production version JATS checksum changed during validation; result discarded." as const };
            }

            const validation = await tx.insertValidation({
                productionVersionId: currentVersion.id,
                validatorName: deps.validator.validatorName.trim() || "jats-validator",
                schemaVersion: deps.validator.schemaVersion.trim() || currentVersion.schemaVersion,
                jatsChecksum: targetCheck.jatsChecksum,
                validationStatus: effectiveStatus,
                errorCount,
                warningCount,
                issuesJson: validatorOutput.issues,
                reportFilePath: validatorOutput.reportFilePath?.trim().slice(0, 500) || null,
                createdByUserId: actorUserId,
            });

            await tx.updateVersionValidationStatus(currentVersion.id, effectiveStatus);

            await tx.insertAuditLog({
                productionId: production.id,
                productionVersionId: currentVersion.id,
                actorUserId,
                action: "validation_recorded",
                previousState: currentVersion.validationStatus,
                newState: effectiveStatus,
                details: {
                    errorCount,
                    warningCount,
                    validatorName: validation.validatorName,
                    jatsChecksum: targetCheck.jatsChecksum,
                },
            });

            return { validation };
        });

        if ("error" in outcome) return actionError(outcome.error);
        deps.revalidateSubmissionPaths(input.submissionId);
        return actionSuccess(outcome.validation);
    } catch (error) {
        return serverError(error, "run production JATS validation");
    }
}

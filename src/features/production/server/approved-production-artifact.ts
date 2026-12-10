import "server-only";

import { inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { productionVersions, productionReferenceSnapshots, publications } from "@/db/schema";
import type { ProductionReferenceSnapshot, ProductionVersion } from "@/db/types";
import { downloadFileFromStorage } from "@/lib/fs-utils";
import { sha256Bytes } from "@/lib/file-integrity";

export interface ApprovedProductionArtifact {
    version: ProductionVersion;
    xml: string;
    references: ProductionReferenceSnapshot[];
}

async function loadApprovedArtifact(
    version: ProductionVersion,
    references: ProductionReferenceSnapshot[],
): Promise<ApprovedProductionArtifact> {
    if (version.approvalStatus !== "approved"
        || (version.validationStatus !== "valid" && version.validationStatus !== "valid_with_warnings")
        || !version.jatsFilePath
        || !version.jatsChecksum
    ) {
        throw new Error("The approved production revision is missing a valid immutable JATS artifact.");
    }

    const bytes = await downloadFileFromStorage(version.jatsFilePath);
    const checksum = sha256Bytes(bytes);
    if (checksum !== version.jatsChecksum.toLowerCase()) {
        throw new Error("The approved JATS artifact checksum does not match its immutable production snapshot.");
    }

    let xml: string;
    try {
        xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
        throw new Error("The approved JATS artifact is not valid UTF-8.");
    }

    return { version, xml, references };
}

export async function getApprovedProductionArtifactsForSubmissions(
    submissionIds: number[],
): Promise<Map<number, ApprovedProductionArtifact>> {
    const result = new Map<number, ApprovedProductionArtifact>();
    const uniqueIds = [...new Set(submissionIds.filter((id) => Number.isInteger(id) && id > 0))];
    if (uniqueIds.length === 0) return result;

    const publicationsWithVersions = await db
        .select({
            submissionId: publications.submissionId,
            approvedVersionId: publications.approvedProductionVersionId,
        })
        .from(publications)
        .where(inArray(publications.submissionId, uniqueIds));

    const pointers = publicationsWithVersions.filter((row) => row.approvedVersionId !== null);
    if (pointers.length === 0) return result;

    const versionIds = pointers.map((row) => row.approvedVersionId as number);
    const versions = await db
        .select()
        .from(productionVersions)
        .where(inArray(productionVersions.id, versionIds));
    const versionById = new Map(versions.map((version) => [version.id, version]));
    const references = await db
        .select()
        .from(productionReferenceSnapshots)
        .where(inArray(productionReferenceSnapshots.productionVersionId, versionIds))
        .orderBy(productionReferenceSnapshots.referenceOrder);
    const referencesByVersion = new Map<number, ProductionReferenceSnapshot[]>();
    for (const reference of references) {
        const current = referencesByVersion.get(reference.productionVersionId) ?? [];
        current.push(reference);
        referencesByVersion.set(reference.productionVersionId, current);
    }

    for (let offset = 0; offset < pointers.length; offset += 4) {
        const chunk = pointers.slice(offset, offset + 4);
        const loaded = await Promise.all(chunk.map(async (pointer) => {
            const version = versionById.get(pointer.approvedVersionId as number);
            if (!version) {
                throw new Error("A publication points to a missing approved production revision.");
            }
            const artifact = await loadApprovedArtifact(
                version,
                referencesByVersion.get(version.id) ?? [],
            );
            return [pointer.submissionId, artifact] as const;
        }));
        for (const [submissionId, artifact] of loaded) {
            result.set(submissionId, artifact);
        }
    }

    return result;
}

export async function getApprovedProductionArtifactForSubmission(
    submissionId: number,
): Promise<ApprovedProductionArtifact | null> {
    const artifacts = await getApprovedProductionArtifactsForSubmissions([submissionId]);
    return artifacts.get(submissionId) ?? null;
}

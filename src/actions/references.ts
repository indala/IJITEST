"use server";
import "server-only";

import { and, asc, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
    referenceExtractionRuns,
    submissionFiles,
    submissionReferences,
    submissionVersions,
} from "@/db/schema";
import type { ReferenceExtractionRun, SubmissionReference } from "@/db/types";
import { actionError, actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import { getServerSession } from "@/lib/auth";
import { getErrorMessage } from "@/lib/utils";
import { getStorageServiceClient } from "@/lib/storage-service-client";

const STAFF_ROLES = new Set(["admin", "editor"]);

async function resolveTargetVersion(submissionId: number, versionId?: number) {
    if (versionId !== undefined) {
        const [version] = await db
            .select()
            .from(submissionVersions)
            .where(
                and(
                    eq(submissionVersions.id, versionId),
                    eq(submissionVersions.submissionId, submissionId),
                ),
            )
            .limit(1);
        return version ?? null;
    }

    const [latestVersion] = await db
        .select()
        .from(submissionVersions)
        .where(eq(submissionVersions.submissionId, submissionId))
        .orderBy(desc(submissionVersions.versionNumber))
        .limit(1);
    return latestVersion ?? null;
}

export async function extractSubmissionVersionReferences(
    submissionId: number,
    versionId?: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun; references: SubmissionReference[] }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !STAFF_ROLES.has(session.user.role)) {
            return actionError("Unauthorized");
        }

        const version = await resolveTargetVersion(submissionId, versionId);
        if (!version) {
            return actionError("Submission version not found.");
        }

        const files = await db
            .select()
            .from(submissionFiles)
            .where(eq(submissionFiles.versionId, version.id));

        const mainFile =
            files.find((f) => f.fileType === "mainManuscript") ??
            files.find((f) => f.fileType === "pdfVersion");
        const cachedPdf = files.find((f) => f.fileType === "pdfVersion");

        if (!mainFile) {
            return actionError("No manuscript file found for this submission version.");
        }

        const [insertedRun] = await db
            .insert(referenceExtractionRuns)
            .values({
                submissionId,
                versionId: version.id,
                sourceFileId: mainFile.id,
                triggeredByUserId: session.user.id,
                status: "pending",
                parserName: "grobid",
            })
            .$returningId();

        const runId = insertedRun?.id;
        if (!runId) {
            return actionError("Failed to create reference extraction run.");
        }

        try {
            const result = await getStorageServiceClient().extractReferences(
                mainFile.fileUrl,
                cachedPdf && cachedPdf.id !== mainFile.id ? cachedPdf.fileUrl : undefined,
            );

            await db.transaction(async (tx) => {
                await tx
                    .update(referenceExtractionRuns)
                    .set({
                        status: result.status,
                        parserName: result.parserName,
                        parserVersion: result.parserVersion,
                        sourceFormat: result.sourceFormat,
                        usedCachedPdf: result.usedCachedPdf,
                        pageCount: result.pageCount,
                        referenceCount: result.references.length,
                        warnings: result.warnings,
                        completedAt: new Date(),
                    })
                    .where(eq(referenceExtractionRuns.id, runId));

                if (result.references.length > 0) {
                    await tx.insert(submissionReferences).values(
                        result.references.map((ref) => ({
                            runId,
                            submissionId,
                            versionId: version.id,
                            sequenceNumber: ref.sequenceNumber,
                            rawText: ref.rawText,
                            title: ref.title,
                            authors: ref.authors,
                            year: ref.year,
                            journalOrConference: ref.journalOrConference,
                            publisher: ref.publisher,
                            volume: ref.volume,
                            issue: ref.issue,
                            pages: ref.pages,
                            doi: ref.doi,
                            normalizedDoi: ref.normalizedDoi,
                            isbn: ref.isbn,
                            issn: ref.issn,
                            url: ref.url,
                            sourceLocation: ref.sourceLocation,
                            confidence: ref.confidence,
                            warnings: ref.warnings,
                            verificationStatus: "unverified" as const,
                        })),
                    );
                }
            });

            const [savedRun] = await db
                .select()
                .from(referenceExtractionRuns)
                .where(eq(referenceExtractionRuns.id, runId))
                .limit(1);

            const savedRefs = await db
                .select()
                .from(submissionReferences)
                .where(eq(submissionReferences.runId, runId))
                .orderBy(asc(submissionReferences.sequenceNumber));

            if (!savedRun) {
                return actionError("Extraction run completed but could not be reloaded.");
            }

            revalidatePath(`/admin/submissions/${submissionId}`);
            revalidatePath(`/editor/submissions/${submissionId}`);

            return actionSuccess({ run: savedRun, references: savedRefs });
        } catch (extractionError: unknown) {
            await db
                .update(referenceExtractionRuns)
                .set({
                    status: "failed",
                    errorMessage: getErrorMessage(extractionError),
                    completedAt: new Date(),
                })
                .where(eq(referenceExtractionRuns.id, runId));
            throw extractionError;
        }
    } catch (error) {
        return serverError(error, "extract submission references");
    }
}

export async function getSubmissionVersionReferences(
    submissionId: number,
    versionId?: number,
): Promise<ActionResponse<{ run: ReferenceExtractionRun | null; references: SubmissionReference[] }>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !STAFF_ROLES.has(session.user.role)) {
            return actionError("Unauthorized");
        }

        const version = await resolveTargetVersion(submissionId, versionId);
        if (!version) {
            return actionError("Submission version not found.");
        }

        const [latestRun] = await db
            .select()
            .from(referenceExtractionRuns)
            .where(eq(referenceExtractionRuns.versionId, version.id))
            .orderBy(desc(referenceExtractionRuns.id))
            .limit(1);

        if (!latestRun) {
            return actionSuccess({ run: null, references: [] });
        }

        const references = await db
            .select()
            .from(submissionReferences)
            .where(eq(submissionReferences.runId, latestRun.id))
            .orderBy(asc(submissionReferences.sequenceNumber));

        return actionSuccess({ run: latestRun, references });
    } catch (error) {
        return serverError(error, "load submission references");
    }
}

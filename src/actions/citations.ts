"use server";
import "server-only";

import { revalidatePath } from "next/cache";
import { getServerSession } from "@/lib/auth";
import { actionError, actionSuccess, serverError, type ActionResponse } from "@/lib/action-response";
import { syncPublicationCitations, type CitationSyncSummary } from "@/lib/citation-sync";

export async function syncPublishedCitations(
    submissionId?: number,
): Promise<ActionResponse<CitationSyncSummary>> {
    try {
        const session = await getServerSession();
        if (!session?.user || !["admin", "editor"].includes(session.user.role)) {
            return actionError("Unauthorized. Admin or Editor privileges required.");
        }

        const summary = await syncPublicationCitations(
            submissionId !== undefined ? { submissionId, limit: 1 } : { limit: 100 },
        );

        if (summary.updated > 0) {
            revalidatePath("/archives");
            revalidatePath("/admin/publications");
            if (submissionId !== undefined) {
                revalidatePath(`/admin/submissions/${submissionId}`);
            }
        }

        return actionSuccess(summary);
    } catch (error) {
        console.error("syncPublishedCitations error:", error);
        return serverError(error, "sync citations");
    }
}

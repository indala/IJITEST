import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { syncPublicationCitations } from "@/lib/citation-sync";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";
import { purgeCacheTags } from "@/lib/cache-invalidation";
import { CACHE_TAGS } from "@/lib/cache-tags";

export async function GET(request: Request) {
    if (!isAuthorizedCronRequest(request)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const summary = await syncPublicationCitations({ limit: 50 });

        if (summary.updated > 0) {
            purgeCacheTags(CACHE_TAGS.ARCHIVES, CACHE_TAGS.PUBLICATIONS, CACHE_TAGS.LATEST_ISSUE);
            revalidatePath("/archives");
            revalidatePath("/admin/publications");
        }

        return NextResponse.json({
            success: true,
            checked: summary.checked,
            updated: summary.updated,
            errors: summary.errors,
        });
    } catch (error) {
        console.error("[Cron sync-citations] Error:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "Citation sync failed" },
            { status: 500 },
        );
    }
}

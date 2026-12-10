import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { syncPublicationCitations } from "@/lib/citation-sync";

export async function GET(request: Request) {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env["CRON_SECRET"];

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const summary = await syncPublicationCitations({ limit: 50 });

        if (summary.updated > 0) {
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

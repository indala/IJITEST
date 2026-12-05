import { NextResponse, type NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getServerSession } from "@/lib/auth";
import { purgeAllSystemCachesInternal } from "@/lib/cache-invalidation";

export async function POST(req: NextRequest) {
    const cronSecret = process.env["CRON_SECRET"];
    const authHeader = req.headers.get("authorization");
    let isSecretAuthorized = false;
    if (cronSecret && authHeader) {
        const expected = Buffer.from("Bearer " + cronSecret, "utf8");
        const actual = Buffer.from(authHeader, "utf8");
        isSecretAuthorized = expected.length === actual.length && timingSafeEqual(expected, actual);
    }

    if (!isSecretAuthorized) {
        const session = await getServerSession();
        if (!session?.user || !["admin", "editor"].includes(session.user.role)) {
            return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
        }
    }

    const result = await purgeAllSystemCachesInternal();
    return NextResponse.json({
        success: true,
        message: "All Next.js system caches and route trees purged successfully.",
        purgedTagsCount: result.purgedTagsCount,
        timestamp: result.timestamp,
    });
}

export async function GET() {
    return NextResponse.json(
        { error: "Method not allowed. Use POST." },
        { status: 405, headers: { Allow: "POST" } },
    );
}

import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

function isValidCronSecret(authHeader: string | null, cronSecret: string | undefined): boolean {
    if (!cronSecret || !authHeader) return false;
    const expected = Buffer.from("Bearer " + cronSecret, "utf8");
    const actual = Buffer.from(authHeader, "utf8");
    return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function GET(request: Request) {
    if (!isValidCronSecret(request.headers.get("authorization"), process.env["CRON_SECRET"])) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({
        success: false,
        disabled: true,
        deletedCount: 0,
        message: "Destructive submission cleanup is disabled pending a reviewed retention policy.",
    }, { status: 410 });
}

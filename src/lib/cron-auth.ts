import crypto from "node:crypto";

/**
 * Constant-time verification of the `Authorization: Bearer <CRON_SECRET>` header.
 */
export function isAuthorizedCronRequest(request: Request): boolean {
    const cronSecret = process.env["CRON_SECRET"];
    const authHeader = request.headers.get("authorization");
    if (!cronSecret || !authHeader) return false;

    const expected = Buffer.from(`Bearer ${cronSecret}`);
    const received = Buffer.from(authHeader);
    if (expected.length !== received.length) return false;

    return crypto.timingSafeEqual(expected, received);
}

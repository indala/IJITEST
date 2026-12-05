import crypto from "crypto";

export function normalizePaperId(paperId: string): string {
    return (paperId || "").trim().toUpperCase();
}

export function normalizeTrackingEmail(email: string): string {
    return (email || "").trim().toLowerCase();
}

export type TrackingVerificationPurpose = "tracking" | "payment" | "revision" | "final";

export function buildTrackingIdentifier(
    paperId: string,
    email: string,
    purpose: TrackingVerificationPurpose = "tracking",
): string {
    const namespace = {
        tracking: "track_verify",
        payment: "payment_verify",
        revision: "revision_submit_verify",
        final: "final_submit_verify",
    }[purpose];
    return `${namespace}:${normalizePaperId(paperId)}:${normalizeTrackingEmail(email)}`;
}

export function generateTrackingCode(): string {
    return crypto.randomInt(100000, 1000000).toString();
}

export function hashTrackingCode(code: string, identifier: string): string {
    return crypto
        .createHash("sha256")
        .update(`${identifier}:${(code || "").trim()}`)
        .digest("hex");
}

export function timingSafeEqualHex(a: string, b: string): boolean {
    if (!a || !b || a.length !== b.length) return false;
    try {
        return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
    } catch {
        return false;
    }
}

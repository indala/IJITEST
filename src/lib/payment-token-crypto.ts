import crypto from "node:crypto";

const DEFAULT_PAYMENT_TOKEN_TTL_SECONDS = 30 * 60;
export const EMAIL_PAYMENT_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

function getPaymentTokenSecret(): string {
    const secret = process.env["PAYMENT_TOKEN_SECRET"];
    if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
        throw new Error("PAYMENT_TOKEN_SECRET must be configured with at least 32 bytes of cryptographically random data.");
    }
    return secret;
}

function normalizePaymentIdentity(paperId: string, email: string) {
    return { paperId: paperId.trim().toUpperCase(), email: email.trim().toLowerCase() };
}

function tokenPayload(paperId: string, email: string, expiresAt: number, nonce: string): string {
    return ["ijitest-payment-v1", paperId, email, String(expiresAt), nonce].join(":");
}

export function getPaymentTokenIdentityPrefix(paperId: string, email: string): string {
    const identity = normalizePaymentIdentity(paperId, email);
    const digest = crypto.createHash("sha256")
        .update(identity.paperId + ":" + identity.email)
        .digest("hex");
    return "payment_access:" + digest;
}

export function getPaymentTokenIdentifier(paperId: string, email: string, nonce: string): string {
    return getPaymentTokenIdentityPrefix(paperId, email) + ":" + nonce;
}

export function hashPaymentToken(token: string): string {
    return crypto.createHash("sha256").update(token).digest("hex");
}

export function generatePaymentToken(
    paperId: string,
    email: string,
    ttlSeconds: number = DEFAULT_PAYMENT_TOKEN_TTL_SECONDS,
): string {
    if (!paperId?.trim() || !email?.trim()) {
        throw new Error("Manuscript ID and author email are required to issue a payment token.");
    }
    const secret = getPaymentTokenSecret();
    const identity = normalizePaymentIdentity(paperId, email);
    const boundedTtl = Math.min(
        EMAIL_PAYMENT_TOKEN_TTL_SECONDS,
        Math.max(1, Math.floor(ttlSeconds)),
    );
    const expiresAt = Math.floor(Date.now() / 1000) + boundedTtl;
    const nonce = crypto.randomBytes(16).toString("base64url");
    const payload = tokenPayload(identity.paperId, identity.email, expiresAt, nonce);
    const signature = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
    return [expiresAt, nonce, signature].join(".");
}

export function parsePaymentToken(paperId: string, email: string, token: string) {
    if (!paperId?.trim() || !email?.trim() || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const expiresAtText = parts[0];
    const nonce = parts[1];
    const suppliedSignature = parts[2];
    if (
        typeof expiresAtText !== "string" ||
        typeof nonce !== "string" ||
        typeof suppliedSignature !== "string" ||
        !/^\d{10}$/.test(expiresAtText) ||
        !/^[A-Za-z0-9_-]{22}$/.test(nonce) ||
        !/^[A-Za-z0-9_-]{43}$/.test(suppliedSignature)
    ) return null;

    const expiresAtSeconds = Number(expiresAtText);
    const now = Math.floor(Date.now() / 1000);
    if (!Number.isSafeInteger(expiresAtSeconds) || expiresAtSeconds <= now || expiresAtSeconds > now + EMAIL_PAYMENT_TOKEN_TTL_SECONDS) return null;

    try {
        const identity = normalizePaymentIdentity(paperId, email);
        const payload = tokenPayload(identity.paperId, identity.email, expiresAtSeconds, nonce);
        const expected = crypto.createHmac("sha256", getPaymentTokenSecret()).update(payload).digest();
        const supplied = Buffer.from(suppliedSignature, "base64url");
        if (supplied.length !== expected.length || !crypto.timingSafeEqual(expected, supplied)) return null;
        return {
            expiresAt: new Date(expiresAtSeconds * 1000),
            nonce,
            identifier: getPaymentTokenIdentifier(paperId, email, nonce),
        };
    } catch {
        return null;
    }
}

export function verifyPaymentTokenSignature(paperId: string, email: string, token: string): boolean {
    return parsePaymentToken(paperId, email, token) !== null;
}

import crypto from "node:crypto";
import { and, eq, gt, like, lt } from "drizzle-orm";
import { authVerifications } from "@/db/schema";
import { db } from "@/lib/db";
import {
    EMAIL_PAYMENT_TOKEN_TTL_SECONDS,
    generatePaymentToken,
    getPaymentTokenIdentityPrefix,
    hashPaymentToken,
    parsePaymentToken,
} from "@/lib/payment-token-crypto";

export {
    EMAIL_PAYMENT_TOKEN_TTL_SECONDS,
    generatePaymentToken,
    verifyPaymentTokenSignature,
} from "@/lib/payment-token-crypto";

/** Issue and persist a 7-day payment token for direct email payment links. */
export async function issueEmailPaymentToken(paperId: string, email: string): Promise<string> {
    const token = generatePaymentToken(paperId, email, EMAIL_PAYMENT_TOKEN_TTL_SECONDS);
    await registerPaymentToken(paperId, email, token);
    return token;
}

/** Persist token digest in the existing Better Auth verification table. */
export async function registerPaymentToken(paperId: string, email: string, token: string): Promise<void> {
    const parsed = parsePaymentToken(paperId, email, token);
    if (!parsed) throw new Error("Cannot register an invalid or expired payment token.");

    await db.delete(authVerifications).where(and(
        like(authVerifications.identifier, getPaymentTokenIdentityPrefix(paperId, email) + ":%"),
        lt(authVerifications.expiresAt, new Date()),
    ));
    await db.insert(authVerifications).values({
        id: crypto.randomUUID(),
        identifier: parsed.identifier,
        value: hashPaymentToken(token),
        expiresAt: parsed.expiresAt,
    });
}

/**
 * Verify the signed token and its live registry entry.
 * Removing its auth_verifications row revokes this individual token.
 */
export async function verifyPaymentToken(paperId: string, email: string, token: string): Promise<boolean> {
    const parsed = parsePaymentToken(paperId, email, token);
    if (!parsed) return false;
    const [record] = await db.select({ id: authVerifications.id })
        .from(authVerifications)
        .where(and(
            eq(authVerifications.identifier, parsed.identifier),
            eq(authVerifications.value, hashPaymentToken(token)),
            gt(authVerifications.expiresAt, new Date()),
        ))
        .limit(1);
    return Boolean(record);
}

/** Revoke a previously issued payment token without affecting other authors or manuscripts. */
export async function revokePaymentToken(paperId: string, email: string, token: string): Promise<void> {
    const parsed = parsePaymentToken(paperId, email, token);
    if (!parsed) return;
    await db.delete(authVerifications).where(and(
        eq(authVerifications.identifier, parsed.identifier),
        eq(authVerifications.value, hashPaymentToken(token)),
    ));
}

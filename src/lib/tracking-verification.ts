import "server-only";

import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { authVerifications } from "@/db/schema";

import {
    buildTrackingIdentifier,
    generateTrackingCode,
    hashTrackingCode,
    normalizePaperId,
    normalizeTrackingEmail,
    timingSafeEqualHex,
    type TrackingVerificationPurpose,
} from "./tracking-code";

export {
    buildTrackingIdentifier,
    generateTrackingCode,
    hashTrackingCode,
    normalizePaperId,
    normalizeTrackingEmail,
    timingSafeEqualHex,
};

const TRACKING_CODE_TTL_MS = 15 * 60 * 1000;
const MAX_VERIFICATION_ATTEMPTS = 5;

interface StoredTrackingVerification {
    hash: string;
    attempts: number;
}

export async function issueTrackingVerification(
    paperId: string,
    email: string,
    purpose: TrackingVerificationPurpose = "tracking",
): Promise<{ code: string; expiresAt: Date }> {
    const identifier = buildTrackingIdentifier(paperId, email, purpose);
    const code = generateTrackingCode();
    const payload: StoredTrackingVerification = {
        hash: hashTrackingCode(code, identifier),
        attempts: 0,
    };
    const expiresAt = new Date(Date.now() + TRACKING_CODE_TTL_MS);

    await db.transaction(async (tx) => {
        // Lock the indexed identifier range before replacing an earlier code.
        await tx
            .select({ id: authVerifications.id })
            .from(authVerifications)
            .where(eq(authVerifications.identifier, identifier))
            .for("update");
        await tx.delete(authVerifications).where(eq(authVerifications.identifier, identifier));
        await tx.insert(authVerifications).values({
            id: crypto.randomUUID(),
            identifier,
            value: JSON.stringify(payload),
            expiresAt,
        });
    });

    return { code, expiresAt };
}

export async function consumeTrackingVerification(
    paperId: string,
    email: string,
    code: string,
    purpose: TrackingVerificationPurpose = "tracking",
    consumeOnSuccess = true,
): Promise<{ valid: boolean; reason?: "missing" | "expired" | "invalid" | "too_many_attempts" }> {
    const cleanCode = (code || "").trim();
    if (!cleanCode) {
        return { valid: false, reason: "missing" };
    }

    const identifier = buildTrackingIdentifier(paperId, email, purpose);
    return db.transaction(async (tx) => {
        const [row] = await tx
            .select({
                id: authVerifications.id,
                value: authVerifications.value,
                expiresAt: authVerifications.expiresAt,
            })
            .from(authVerifications)
            .where(eq(authVerifications.identifier, identifier))
            .limit(1)
            .for("update");

        if (!row) {
            return { valid: false, reason: "missing" as const };
        }

        if (row.expiresAt.getTime() <= Date.now()) {
            await tx.delete(authVerifications).where(eq(authVerifications.id, row.id));
            return { valid: false, reason: "expired" as const };
        }

        let parsed: StoredTrackingVerification;
        try {
            parsed = JSON.parse(row.value) as StoredTrackingVerification;
            if (
                typeof parsed.hash !== "string" ||
                !/^[a-f0-9]{64}$/i.test(parsed.hash) ||
                !Number.isInteger(parsed.attempts) ||
                parsed.attempts < 0
            ) {
                throw new Error("Invalid verification payload");
            }
        } catch {
            await tx.delete(authVerifications).where(eq(authVerifications.id, row.id));
            return { valid: false, reason: "invalid" as const };
        }

        if (parsed.attempts >= MAX_VERIFICATION_ATTEMPTS) {
            await tx.delete(authVerifications).where(eq(authVerifications.id, row.id));
            return { valid: false, reason: "too_many_attempts" as const };
        }

        const candidateHash = hashTrackingCode(cleanCode, identifier);
        if (!timingSafeEqualHex(candidateHash, parsed.hash)) {
            const nextAttempts = parsed.attempts + 1;
            if (nextAttempts >= MAX_VERIFICATION_ATTEMPTS) {
                await tx.delete(authVerifications).where(eq(authVerifications.id, row.id));
                return { valid: false, reason: "too_many_attempts" as const };
            }
            await tx
                .update(authVerifications)
                .set({
                    value: JSON.stringify({ hash: parsed.hash, attempts: nextAttempts }),
                })
                .where(eq(authVerifications.id, row.id));
            return { valid: false, reason: "invalid" as const };
        }

        // The row lock makes successful consumption single-use under concurrent requests.
        if (consumeOnSuccess) {
            await tx.delete(authVerifications).where(eq(authVerifications.id, row.id));
        }
        return { valid: true };
    });
}

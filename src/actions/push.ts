"use server";
import "server-only";

import { db } from "@/lib/db";
import { pushSubscriptions } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getServerSession } from "@/lib/auth";
import { type ActionResponse, serverError } from "@/lib/action-response";

function isValidPushSubscription(endpoint: string, p256dh: string, auth: string): boolean {
    if (typeof endpoint !== "string" || typeof p256dh !== "string" || typeof auth !== "string") return false;
    if (endpoint.length < 12 || endpoint.length > 2048 || p256dh.length < 40 || p256dh.length > 256 || auth.length < 16 || auth.length > 128) return false;
    try {
        const url = new URL(endpoint);
        return url.protocol === "https:" && Boolean(url.hostname);
    } catch {
        return false;
    }
}

/**
 * Saves or updates a device's push subscription for the logged-in user.
 */
export async function savePushSubscription(
    endpoint: string,
    p256dh: string,
    auth: string
): Promise<ActionResponse<void>> {
    try {
        const session = await getServerSession();
        if (!session?.user) {
            return { success: false, error: "Authentication required" };
        }

        const userId = session.user.id;
        if (!isValidPushSubscription(endpoint, p256dh, auth)) {
            return { success: false, error: "Invalid push subscription." };
        }

        // Perform clean upsert by checking existence of endpoint
        const [existing] = await db.select()
            .from(pushSubscriptions)
            .where(eq(pushSubscriptions.endpoint, endpoint))
            .limit(1);

        if (existing && existing.userId !== userId) {
            return { success: false, error: "This push endpoint is already registered to another account." };
        }

        if (existing) {
            await db.update(pushSubscriptions)
                .set({ p256dh, auth })
                .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, userId)));
        } else {
            await db.insert(pushSubscriptions).values({
                userId,
                endpoint,
                p256dh,
                auth
            });
        }

        return { success: true };
    } catch (error) {
        return serverError(error, "subscribe to push notifications");
    }
}

/**
 * Deletes a push subscription endpoint (called on sign out or when endpoint expires).
 */
export async function deletePushSubscription(endpoint: string): Promise<ActionResponse<void>> {
    try {
        const session = await getServerSession();
        if (!session?.user) return { success: false, error: "Authentication required" };
        if (typeof endpoint !== "string" || endpoint.length < 12 || endpoint.length > 2048) {
            return { success: false, error: "Invalid push endpoint." };
        }
        await db.delete(pushSubscriptions)
            .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, session.user.id)));
        return { success: true };
    } catch (error) {
        return serverError(error, "unsubscribe from push notifications");
    }
}

import "server-only";

import { db } from "@/lib/db";
import { notifications, pushSubscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { NotificationType, PushSubscriptionRow } from "@/db/types";
import { type ActionResponse, serverError } from "@/lib/action-response";
import { updateTag, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import * as webpush from "web-push";

const vapidPublicKey = process.env["NEXT_PUBLIC_VAPID_PUBLIC_KEY"];
const vapidPrivateKey = process.env["VAPID_PRIVATE_KEY"];
if (vapidPublicKey && vapidPrivateKey) {
    webpush.setVapidDetails("mailto:support@ijitest.org", vapidPublicKey, vapidPrivateKey);
}
async function safeInvalidateTag(tag: string): Promise<void> {
    try { updateTag(tag); }
    catch {
        try { revalidateTag(tag, "max"); }
        catch { /* Cache invalidation is best-effort outside supported contexts. */ }
    }
}

export async function createNotification({
    userId,
    createdByUserId,
    type,
    message,
    actionLink,
    priority = "medium",
    metadata,
}: {
    userId: string;
    createdByUserId?: string;
    type: NotificationType;
    message: string;
    actionLink?: string;
    priority?: "low" | "medium" | "high";
    metadata?: { submissionId?: number; paperId?: string; reviewAssignmentId?: number; paymentId?: number };
}): Promise<ActionResponse<void>> {
    try {
        await db.insert(notifications).values({
            userId,
            createdByUserId,
            type,
            priority,
            message,
            actionLink,
            metadata,
        });

        // Invalidate both feed cache and unread count cache safely across Server Actions and Crons
        await safeInvalidateTag(CACHE_TAGS.USER_NOTIFICATIONS(userId));
        await safeInvalidateTag(CACHE_TAGS.USER_NOTIFICATIONS_UNREAD_COUNT(userId));

        // 🚀 Background Web Push trigger
        if (vapidPublicKey && vapidPrivateKey) {
            const subs = await db.select()
                .from(pushSubscriptions)
                .where(eq(pushSubscriptions.userId, userId));

            if (subs.length > 0) {
                const title = type.split("_").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
                const payload = JSON.stringify({
                    title,
                    body: message,
                    url: actionLink || "/"
                });

                Promise.all(
                    subs.map((sub: PushSubscriptionRow) => {
                        const pushSub = {
                            endpoint: sub.endpoint,
                            keys: {
                                p256dh: sub.p256dh,
                                auth: sub.auth
                            }
                        };
                        return webpush.sendNotification(pushSub, payload)
                            .catch((err: unknown) => {
                                const pushErr = err as { statusCode?: number; message?: string };
                                if (pushErr?.statusCode === 410 || pushErr?.statusCode === 404) {
                                    console.log("Deleting expired push subscription for user:", userId, sub.endpoint);
                                    db.delete(pushSubscriptions)
                                        .where(eq(pushSubscriptions.id, sub.id))
                                        .catch((dbErr: unknown) => console.error("Failed to delete expired push subscription:", dbErr));
                                } else {
                                    console.error("Web Push notification delivery failed:", err);
                                }
                            });
                    })
                ).catch(err => console.error("Unhandled error in push notifications parallel delivery:", err));
            }
        }

        return { success: true };
    } catch (error) {
        console.error("Failed to create notification:", error);
        return serverError(error, "create notification");
    }
}


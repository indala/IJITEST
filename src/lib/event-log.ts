import "server-only";

import { db } from "@/lib/db";
import { submissionEventLog, SUBMISSION_EVENT_TYPES } from "@/db/schema";
import type {
    SubmissionEventMetadata,
    SubmissionEventType,
} from "@/db/types";
export {
    AUTHOR_VISIBLE_EVENT_TYPES,
    filterSubmissionEventsForCaller,
    sanitizeMetadataForAuthor,
} from "./event-log-policy";

/**
 * Internal server-only submission event logger.
 * Not exported from a "use server" module, so it cannot be invoked directly by clients.
 * Never throws — catches internal errors to protect caller transactions.
 */
export async function logSubmissionEvent(data: {
    submissionId: number;
    eventType: SubmissionEventType;
    userId?: string | null;
    description: string;
    metadata?: SubmissionEventMetadata | null;
}): Promise<boolean> {
    try {
        if (!Number.isInteger(data.submissionId) || data.submissionId <= 0) {
            return false;
        }
        if (!SUBMISSION_EVENT_TYPES.includes(data.eventType)) {
            return false;
        }
        const description = (data.description || "").trim().slice(0, 2000);
        if (!description) {
            return false;
        }

        await db.insert(submissionEventLog).values({
            submissionId: data.submissionId,
            eventType: data.eventType,
            userId: data.userId || null,
            description,
            metadata: data.metadata || null,
        });
        return true;
    } catch (error) {
        console.error("Failed to log submission event:", error);
        return false;
    }
}



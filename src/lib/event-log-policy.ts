import type {
    SubmissionEventMetadata,
    SubmissionEventType,
    SubmissionEventWithActor,
} from "@/db/types";

export const AUTHOR_VISIBLE_EVENT_TYPES: ReadonlySet<SubmissionEventType> = new Set([
    "submission_created",
    "revision_requested",
    "revision_submitted",
    "galley_requested",
    "galley_approved",
    "galley_corrections_requested",
    "galley_proof_requested",
    "galley_proof_responded",
    "copyright_uploaded",
    "paper_scheduled",
    "paper_accepted",
    "paper_rejected",
    "paper_published",
    "doi_assigned",
    "doi_registered",
    "zenodo_deposited",
]);

const SENSITIVE_METADATA_KEYS: ReadonlySet<string> = new Set([
    "reviewerId",
    "outgoingReviewerId",
    "incomingReviewerId",
    "outgoingAssignmentId",
    "incomingAssignmentId",
    "replacedBy",
    "reason",
    "comments",
    "batchId",
    "depositId",
]);

export function sanitizeMetadataForAuthor(
    metadata: SubmissionEventMetadata | null | undefined,
): SubmissionEventMetadata | null {
    if (!metadata || typeof metadata !== "object") return null;
    const cleaned: SubmissionEventMetadata = {};
    for (const [key, value] of Object.entries(metadata)) {
        if (!SENSITIVE_METADATA_KEYS.has(key)) {
            cleaned[key] = value;
        }
    }
    return Object.keys(cleaned).length > 0 ? cleaned : null;
}

export function filterSubmissionEventsForCaller(
    events: SubmissionEventWithActor[],
    callerRole: "staff" | "author",
): SubmissionEventWithActor[] {
    if (callerRole === "staff") {
        return events;
    }

    return events
        .filter((event) => AUTHOR_VISIBLE_EVENT_TYPES.has(event.eventType))
        .map((event) => ({
            ...event,
            // Revision request descriptions historically embedded editorial comments.
            // Keep the milestone visible without exposing potentially confidential text.
            description:
                event.eventType === "revision_requested"
                    ? "Revision requested by the editorial office."
                    : event.description,
            userId: null,
            metadata: sanitizeMetadataForAuthor(event.metadata),
            actor: null,
        }));
}

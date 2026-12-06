export type ReviewAssignmentStatus = "assigned" | "accepted" | "declined" | "completed" | "revoked" | "expired";

export interface PreviousRoundAssignment {
    id: number;
    reviewerId: string;
    assignedBy: string;
    status: ReviewAssignmentStatus;
    reviewRound: number;
}

export type ContinuityDisposition =
    | "carry_forward"
    | "skip_pending"
    | "skip_declined"
    | "skip_revoked"
    | "skip_expired"
    | "skip_duplicate";

export interface ContinuityDecision {
    reviewerId: string;
    assignedBy: string;
    sourceAssignmentId: number;
    sourceStatus: ReviewAssignmentStatus;
    disposition: ContinuityDisposition;
}

export interface ContinuityPlan {
    carryForward: ContinuityDecision[];
    skipped: ContinuityDecision[];
}

const STATUS_PRIORITY: Record<ReviewAssignmentStatus, number> = {
    completed: 5,
    accepted: 4,
    assigned: 3,
    declined: 2,
    expired: 1,
    revoked: 0,
};

/**
 * Determines which reviewers from the preceding review round should be invited
 * to the new revision round by default, while preventing duplicate invitations
 * and respecting declined, revoked, expired, and pending states.
 */
export function planRevisionReviewerContinuity(
    previousRoundAssignments: PreviousRoundAssignment[],
    existingNextRoundReviewerIds: Iterable<string> = [],
): ContinuityPlan {
    const existingSet = new Set(existingNextRoundReviewerIds);
    const byReviewer = new Map<string, PreviousRoundAssignment>();

    for (const assignment of previousRoundAssignments) {
        const current = byReviewer.get(assignment.reviewerId);
        if (!current || (STATUS_PRIORITY[assignment.status] ?? 0) > (STATUS_PRIORITY[current.status] ?? 0)) {
            byReviewer.set(assignment.reviewerId, assignment);
        }
    }

    const carryForward: ContinuityDecision[] = [];
    const skipped: ContinuityDecision[] = [];

    for (const assignment of byReviewer.values()) {
        if (existingSet.has(assignment.reviewerId)) {
            skipped.push({
                reviewerId: assignment.reviewerId,
                assignedBy: assignment.assignedBy,
                sourceAssignmentId: assignment.id,
                sourceStatus: assignment.status,
                disposition: "skip_duplicate",
            });
            continue;
        }

        if (assignment.status === "completed" || assignment.status === "accepted") {
            carryForward.push({
                reviewerId: assignment.reviewerId,
                assignedBy: assignment.assignedBy,
                sourceAssignmentId: assignment.id,
                sourceStatus: assignment.status,
                disposition: "carry_forward",
            });
            continue;
        }

        const dispositionByStatus: Record<ReviewAssignmentStatus, ContinuityDisposition> = {
            completed: "carry_forward",
            accepted: "carry_forward",
            assigned: "skip_pending",
            declined: "skip_declined",
            revoked: "skip_revoked",
            expired: "skip_expired",
        };

        skipped.push({
            reviewerId: assignment.reviewerId,
            assignedBy: assignment.assignedBy,
            sourceAssignmentId: assignment.id,
            sourceStatus: assignment.status,
            disposition: dispositionByStatus[assignment.status],
        });
    }

    return { carryForward, skipped };
}

export function canReplaceReviewerRole(role: string | null | undefined): boolean {
    return role === "admin" || role === "editor";
}

export function canReplaceReviewerAssignmentStatus(status: ReviewAssignmentStatus): boolean {
    return status !== "revoked";
}

export function resolveOutgoingAssignmentStatusAfterReplacement(
    status: ReviewAssignmentStatus,
): ReviewAssignmentStatus {
    if (status === "assigned" || status === "accepted") {
        return "revoked";
    }
    return status;
}

export function validateReviewerReplacementInput(input: {
    submissionId: number;
    outgoingAssignmentId: number;
    incomingReviewerId: string;
    reason: string;
}): { valid: true; reason: string; incomingReviewerId: string } | { valid: false; error: string } {
    if (!Number.isSafeInteger(input.submissionId) || input.submissionId <= 0) {
        return { valid: false, error: "Invalid submission." };
    }
    if (!Number.isSafeInteger(input.outgoingAssignmentId) || input.outgoingAssignmentId <= 0) {
        return { valid: false, error: "Invalid outgoing reviewer assignment." };
    }
    const incomingReviewerId = typeof input.incomingReviewerId === "string"
        ? input.incomingReviewerId.trim()
        : "";
    if (!incomingReviewerId) {
        return { valid: false, error: "Select a replacement reviewer." };
    }
    const cleanReason = typeof input.reason === "string" ? input.reason.trim() : "";
    if (cleanReason.length < 5 || cleanReason.length > 500) {
        return { valid: false, error: "Provide a replacement reason between 5 and 500 characters." };
    }
    return { valid: true, reason: cleanReason, incomingReviewerId };
}

/** Prepared revision invitations are dispatched only after Gate D blinding verification passes, and at most once. */
export function shouldDispatchPreparedInvitation(input: {
    status: ReviewAssignmentStatus;
    invitationToken: string | null | undefined;
    gateDVerified: boolean;
}): boolean {
    return input.gateDVerified && input.status === "assigned" && !input.invitationToken;
}

export const INVITATION_DELIVERY_LEASE_TTL_MS = 120_000;

/**
 * Determines whether an invitation email delivery lease can be claimed.
 * - `reminderCount > 0` means delivery already completed -> never retry.
 * - `lastReminderSentAt === null` means no active lease -> eligible.
 * - `lastReminderSentAt !== null` with `reminderCount === 0` means an in-flight lease;
 *   only reclaimable once `now - lastReminderSentAt > leaseTtlMs` (crash recovery).
 */
export function canClaimInvitationDeliveryLease(input: {
    status: ReviewAssignmentStatus;
    invitationToken: string | null | undefined;
    deliveryLeaseToken?: string | null | undefined;
    lastReminderSentAt: Date | string | null | undefined;
    reminderCount: number;
    gateDVerified: boolean;
    isReviewerActive?: boolean;
    isExpired?: boolean;
    now?: Date;
    leaseTtlMs?: number;
}): boolean {
    if (!input.gateDVerified || input.status !== "assigned" || !input.invitationToken) {
        return false;
    }
    if (!(input.isReviewerActive ?? true) || (input.isExpired ?? false)) {
        return false;
    }
    if (input.reminderCount > 0) {
        return false;
    }
    if (!input.deliveryLeaseToken && !input.lastReminderSentAt) {
        return true;
    }
    if (!input.lastReminderSentAt) {
        return false;
    }
    const leaseStart = input.lastReminderSentAt instanceof Date
        ? input.lastReminderSentAt.getTime()
        : new Date(input.lastReminderSentAt).getTime();
    const nowMs = (input.now ?? new Date()).getTime();
    const ttl = input.leaseTtlMs ?? INVITATION_DELIVERY_LEASE_TTL_MS;
    return Number.isFinite(leaseStart) && nowMs - leaseStart > ttl;
}

/** Retries email delivery only for already-dispatched, unexpired, active-reviewer invitations whose initial email failed or had a stale lease. */
export function shouldRetryInvitationEmail(input: {
    status: ReviewAssignmentStatus;
    invitationToken: string | null | undefined;
    lastReminderSentAt: Date | string | null | undefined;
    reminderCount?: number;
    gateDVerified: boolean;
    isReviewerActive?: boolean;
    isExpired?: boolean;
    now?: Date;
    leaseTtlMs?: number;
}): boolean {
    return canClaimInvitationDeliveryLease({
        ...input,
        reminderCount: input.reminderCount ?? 0,
    });
}

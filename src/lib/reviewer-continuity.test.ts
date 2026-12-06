import assert from "node:assert/strict";
import test from "node:test";
import {
    canReplaceReviewerAssignmentStatus,
    canReplaceReviewerRole,
    planRevisionReviewerContinuity,
    resolveOutgoingAssignmentStatusAfterReplacement,
    shouldDispatchPreparedInvitation,
    shouldRetryInvitationEmail,
    validateReviewerReplacementInput,
    type PreviousRoundAssignment,
    type ReviewAssignmentStatus,
} from "./reviewer-continuity";
import { filterSubmissionEventsForCaller } from "./event-log-policy";
import { canReviewerAccessAssignment } from "./payment-policy";
import type { SubmissionEventWithActor } from "@/db/types";

test("1. existing completed and accepted reviewers are carried forward to a revision round by default", () => {
    const previousRound: PreviousRoundAssignment[] = [
        { id: 1, reviewerId: "rev-1", assignedBy: "ed-1", status: "completed", reviewRound: 1 },
        { id: 2, reviewerId: "rev-2", assignedBy: "ed-1", status: "accepted", reviewRound: 1 },
        { id: 3, reviewerId: "rev-3", assignedBy: "ed-1", status: "assigned", reviewRound: 1 },
        { id: 4, reviewerId: "rev-4", assignedBy: "ed-1", status: "declined", reviewRound: 1 },
        { id: 5, reviewerId: "rev-5", assignedBy: "ed-1", status: "revoked", reviewRound: 1 },
        { id: 6, reviewerId: "rev-6", assignedBy: "ed-1", status: "expired", reviewRound: 1 },
    ];

    const plan = planRevisionReviewerContinuity(previousRound);
    assert.deepEqual(
        plan.carryForward.map((d) => d.reviewerId),
        ["rev-1", "rev-2"],
    );
    assert.deepEqual(
        plan.skipped.map((d) => [d.reviewerId, d.disposition]),
        [
            ["rev-3", "skip_pending"],
            ["rev-4", "skip_declined"],
            ["rev-5", "skip_revoked"],
            ["rev-6", "skip_expired"],
        ],
    );
});

test("2. no duplicate assignments are created when carrying forward reviewers", () => {
    const previousRound: PreviousRoundAssignment[] = [
        { id: 1, reviewerId: "rev-1", assignedBy: "ed-1", status: "completed", reviewRound: 1 },
        { id: 2, reviewerId: "rev-1", assignedBy: "ed-1", status: "accepted", reviewRound: 1 },
        { id: 3, reviewerId: "rev-2", assignedBy: "ed-1", status: "completed", reviewRound: 1 },
    ];

    const plan = planRevisionReviewerContinuity(previousRound, ["rev-2"]);
    assert.deepEqual(plan.carryForward.map((d) => d.reviewerId), ["rev-1"]);
    assert.deepEqual(
        plan.skipped.map((d) => [d.reviewerId, d.disposition]),
        [["rev-2", "skip_duplicate"]],
    );
});

test("3. replacement without a valid reason is rejected", () => {
    for (const reason of ["", "   ", "abc", "x".repeat(501)]) {
        const result = validateReviewerReplacementInput({
            submissionId: 10,
            outgoingAssignmentId: 20,
            incomingReviewerId: "rev-2",
            reason,
        });
        assert.equal(result.valid, false);
    }

    const valid = validateReviewerReplacementInput({
        submissionId: 10,
        outgoingAssignmentId: 20,
        incomingReviewerId: "rev-2",
        reason: "Reviewer unavailable for revision round",
    });
    assert.equal(valid.valid, true);
});

test("4. unauthorized users (authors, reviewers, anonymous) cannot replace reviewers", () => {
    assert.equal(canReplaceReviewerRole("admin"), true);
    assert.equal(canReplaceReviewerRole("editor"), true);
    assert.equal(canReplaceReviewerRole("author"), false);
    assert.equal(canReplaceReviewerRole("reviewer"), false);
    assert.equal(canReplaceReviewerRole(null), false);
    assert.equal(canReplaceReviewerRole(undefined), false);
});

test("5-9. valid replacement records history, preserves completed reviews, and rejects repeated or concurrent replacements", async () => {
    interface AssignmentRow {
        id: number;
        submissionId: number;
        reviewerId: string;
        versionId: number;
        reviewRound: number;
        status: ReviewAssignmentStatus;
    }
    interface ReviewRow {
        assignmentId: number;
        decision: string;
    }
    interface EventRow {
        eventType: "reviewer_replaced";
        submissionId: number;
        userId: string;
        metadata: {
            outgoingAssignmentId: number;
            incomingAssignmentId: number;
            outgoingReviewerId: string;
            incomingReviewerId: string;
            reviewRound: number;
            reason: string;
        };
    }

    const assignments: AssignmentRow[] = [
        { id: 101, submissionId: 1, reviewerId: "rev-out-active", versionId: 10, reviewRound: 2, status: "accepted" },
        { id: 102, submissionId: 1, reviewerId: "rev-out-done", versionId: 10, reviewRound: 2, status: "completed" },
    ];
    const reviews: ReviewRow[] = [
        { assignmentId: 102, decision: "minorRevision" },
    ];
    const events: EventRow[] = [];
    let nextId = 200;
    let txChain = Promise.resolve();

    // Simulates DB row lock + transaction serialization in replaceReviewerAssignment
    const runReplacement = (actorRole: string, actorId: string, outgoingId: number, incomingReviewerId: string, reason: string) => {
        const exec = txChain.then(async () => {
            if (!canReplaceReviewerRole(actorRole)) return { success: false as const, error: "Unauthorized" };
            const valid = validateReviewerReplacementInput({
                submissionId: 1,
                outgoingAssignmentId: outgoingId,
                incomingReviewerId,
                reason,
            });
            if (!valid.valid) return { success: false as const, error: valid.error };

            const outgoing = assignments.find((a) => a.id === outgoingId);
            if (!outgoing || !canReplaceReviewerAssignmentStatus(outgoing.status)) {
                return { success: false as const, error: "Already revoked or missing" };
            }
            if (events.some((e) => e.metadata.outgoingAssignmentId === outgoing.id)) {
                return { success: false as const, error: "Already replaced" };
            }
            if (assignments.some((a) => a.submissionId === 1 && a.versionId === outgoing.versionId && a.reviewRound === outgoing.reviewRound && a.reviewerId === incomingReviewerId)) {
                return { success: false as const, error: "Duplicate assignment" };
            }

            outgoing.status = resolveOutgoingAssignmentStatusAfterReplacement(outgoing.status);
            const incomingAssignmentId = nextId++;
            assignments.push({
                id: incomingAssignmentId,
                submissionId: 1,
                reviewerId: incomingReviewerId,
                versionId: outgoing.versionId,
                reviewRound: outgoing.reviewRound,
                status: "assigned",
            });
            events.push({
                eventType: "reviewer_replaced",
                submissionId: 1,
                userId: actorId,
                metadata: {
                    outgoingAssignmentId: outgoing.id,
                    incomingAssignmentId,
                    outgoingReviewerId: outgoing.reviewerId,
                    incomingReviewerId,
                    reviewRound: outgoing.reviewRound,
                    reason: valid.reason,
                },
            });
            return { success: true as const, incomingAssignmentId };
        });
        txChain = exec.then(() => undefined, () => undefined);
        return exec;
    };

    // 5 & 6. Valid replacement of accepted assignment records outgoing/incoming & revokes outgoing
    const first = await runReplacement("editor", "ed-1", 101, "rev-in-1", "Conflict discovered");
    assert.equal(first.success, true);
    assert.equal(assignments.find((a) => a.id === 101)?.status, "revoked");
    assert.equal(events.length, 1);
    assert.equal(events[0]?.metadata.outgoingReviewerId, "rev-out-active");
    assert.equal(events[0]?.metadata.incomingReviewerId, "rev-in-1");

    // 8. Repeated replacement request on the same assignment is rejected without corrupting state
    const repeated = await runReplacement("editor", "ed-1", 101, "rev-in-2", "Another attempt");
    assert.equal(repeated.success, false);
    assert.equal(assignments.length, 3);

    // 7 & 9. Concurrent replacement requests on a completed assignment: only one succeeds, previous review remains intact
    const [c1, c2] = await Promise.all([
        runReplacement("admin", "adm-1", 102, "rev-in-3", "Need additional specialist"),
        runReplacement("editor", "ed-2", 102, "rev-in-4", "Concurrent replacement"),
    ]);
    assert.equal([c1.success, c2.success].filter(Boolean).length, 1);
    assert.equal(assignments.find((a) => a.id === 102)?.status, "completed");
    assert.equal(reviews.find((r) => r.assignmentId === 102)?.decision, "minorRevision");
    assert.equal(events.length, 2);
});

test("10. authors cannot discover reviewer identities or replacement reasons through event logs", () => {
    const events: SubmissionEventWithActor[] = [
        {
            id: 1,
            submissionId: 1,
            eventType: "revision_submitted",
            userId: "author-1",
            description: "Author submitted revision v2",
            metadata: { versionNumber: 2 },
            createdAt: new Date(),
            actor: { id: "author-1", fullName: "Author", role: "author" },
        },
        {
            id: 2,
            submissionId: 1,
            eventType: "reviewers_carried_forward",
            userId: null,
            description: "Carried forward 2 reviewer(s) to Round 2.",
            metadata: { reviewRound: 2, reviewerIds: ["rev-1", "rev-2"] },
            createdAt: new Date(),
            actor: null,
        },
        {
            id: 3,
            submissionId: 1,
            eventType: "reviewer_replaced",
            userId: "ed-1",
            description: "Reviewer replaced for Round 2. Reason: Unresponsive",
            metadata: {
                outgoingReviewerId: "rev-1",
                incomingReviewerId: "rev-3",
                reason: "Unresponsive",
                replacedBy: "ed-1",
            },
            createdAt: new Date(),
            actor: { id: "ed-1", fullName: "Editor", role: "editor" },
        },
    ];

    const authorVisible = filterSubmissionEventsForCaller(events, "author");
    assert.equal(authorVisible.length, 1);
    assert.equal(authorVisible[0]?.eventType, "revision_submitted");

    const staffVisible = filterSubmissionEventsForCaller(events, "staff");
    assert.equal(staffVisible.length, 3);
});

test("11. revoked, completed, and declined assignments retain their existing access restrictions", () => {
    const now = new Date("2026-12-06T12:00:00.000Z");
    assert.equal(canReviewerAccessAssignment("revoked", "2026-12-31", now), false);
    assert.equal(canReviewerAccessAssignment("completed", "2026-12-31", now), false);
    assert.equal(canReviewerAccessAssignment("declined", "2026-12-31", now), false);
    assert.equal(canReviewerAccessAssignment("expired", "2026-12-31", now), false);
    assert.equal(canReviewerAccessAssignment("assigned", "2026-12-31", now), false);
    assert.equal(canReviewerAccessAssignment("accepted", "2026-12-31", now), true);
});

test("12. prepared revision invitations are dispatched exactly once after Gate D verification and retry email safely", () => {
    // Before Gate D passes, prepared assignments (invitationToken: null) must not be dispatched or retried
    assert.equal(shouldDispatchPreparedInvitation({ status: "assigned", invitationToken: null, gateDVerified: false }), false);
    assert.equal(shouldRetryInvitationEmail({ status: "assigned", invitationToken: "tok-1", lastReminderSentAt: null, gateDVerified: false }), false);

    // Once Gate D passes, prepared assignment is eligible for dispatch
    assert.equal(shouldDispatchPreparedInvitation({ status: "assigned", invitationToken: null, gateDVerified: true }), true);

    // Once dispatched (token set), re-running Gate D verification does NOT dispatch again
    assert.equal(shouldDispatchPreparedInvitation({ status: "assigned", invitationToken: "tok-1", gateDVerified: true }), false);

    // If initial email failed (lastReminderSentAt is null), email retry is allowed without duplicating dispatch
    assert.equal(shouldRetryInvitationEmail({ status: "assigned", invitationToken: "tok-1", lastReminderSentAt: null, gateDVerified: true }), true);

    // Once email succeeded (lastReminderSentAt set) or assignment moved out of 'assigned', retry is skipped
    assert.equal(shouldRetryInvitationEmail({ status: "assigned", invitationToken: "tok-1", lastReminderSentAt: new Date(), gateDVerified: true }), false);
    assert.equal(shouldRetryInvitationEmail({ status: "accepted", invitationToken: "tok-1", lastReminderSentAt: null, gateDVerified: true }), false);
    assert.equal(shouldRetryInvitationEmail({ status: "declined", invitationToken: "tok-1", lastReminderSentAt: null, gateDVerified: true }), false);
    assert.equal(shouldRetryInvitationEmail({ status: "revoked", invitationToken: "tok-1", lastReminderSentAt: null, gateDVerified: true }), false);
    assert.equal(shouldRetryInvitationEmail({ status: "assigned", invitationToken: "tok-1", lastReminderSentAt: null, gateDVerified: true, isReviewerActive: false }), false);
    assert.equal(shouldRetryInvitationEmail({ status: "assigned", invitationToken: "tok-1", lastReminderSentAt: null, gateDVerified: true, isExpired: true }), false);
});

test("13. failure scenarios: crash recovery, provider error, concurrent retries, revocation, Gate D invalidation, and responded assignments", async () => {
    interface AssignmentState {
        id: number;
        reviewerId: string;
        status: ReviewAssignmentStatus;
        invitationToken: string | null;
        lastReminderSentAt: Date | null;
        isReviewerActive: boolean;
        isExpired: boolean;
    }

    const assignment: AssignmentState = {
        id: 501,
        reviewerId: "rev-1",
        status: "assigned",
        invitationToken: null,
        lastReminderSentAt: null,
        isReviewerActive: true,
        isExpired: false,
    };
    const inAppNotifications: { assignmentId: number; reviewerId: string }[] = [];
    const sentEmails: { assignmentId: number; token: string; idempotencyKey: string }[] = [];
    let gateDVerified = false;
    let txLock = Promise.resolve();

    const dispatch = async (simulateCrashBeforeEmail = false) => {
        if (!gateDVerified) return { dispatched: 0 };
        const claimPromise = txLock.then(async () => {
            if (!shouldDispatchPreparedInvitation({ status: assignment.status, invitationToken: assignment.invitationToken, gateDVerified }) || !assignment.isReviewerActive) {
                return null;
            }
            assignment.invitationToken = "stable-token-501";
            inAppNotifications.push({ assignmentId: assignment.id, reviewerId: assignment.reviewerId });
            return assignment.invitationToken;
        });
        txLock = claimPromise.then(() => undefined, () => undefined);
        const claimed = await claimPromise;
        if (!claimed || simulateCrashBeforeEmail) return { dispatched: claimed ? 1 : 0 };
        sentEmails.push({
            assignmentId: assignment.id,
            token: claimed,
            idempotencyKey: `ijitest-review-invite-${assignment.id}-${claimed.slice(0, 16)}`,
        });
        assignment.lastReminderSentAt = new Date();
        return { dispatched: 1 };
    };

    const retry = async (emailSucceeds: boolean) => {
        const res = txLock.then(async () => {
            if (!shouldRetryInvitationEmail({
                status: assignment.status,
                invitationToken: assignment.invitationToken,
                lastReminderSentAt: assignment.lastReminderSentAt,
                gateDVerified,
                isReviewerActive: assignment.isReviewerActive,
                isExpired: assignment.isExpired,
            })) {
                return false;
            }
            if (!emailSucceeds) return false;
            sentEmails.push({
                assignmentId: assignment.id,
                token: assignment.invitationToken!,
                idempotencyKey: `ijitest-review-invite-${assignment.id}-${assignment.invitationToken!.slice(0, 16)}`,
            });
            assignment.lastReminderSentAt = new Date();
            return true;
        });
        txLock = res.then(() => undefined, () => undefined);
        return res;
    };

    // Scenario 6: Gate D not verified yet -> cannot dispatch
    assert.deepEqual(await dispatch(), { dispatched: 0 });
    assert.equal(inAppNotifications.length, 0);

    // Scenario 1 & 2: Gate D verified, crash before email (or email fails) -> token & notification created once; retry recovers email without duplicate notification or new token
    gateDVerified = true;
    await dispatch(true);
    assert.equal(assignment.invitationToken, "stable-token-501");
    assert.equal(inAppNotifications.length, 1);
    assert.equal(sentEmails.length, 0);

    // Provider error on first retry -> stays recoverable
    assert.equal(await retry(false), false);
    assert.equal(assignment.lastReminderSentAt, null);

    // Scenario 4: Two staff members retry concurrently -> serialized lock ensures only one succeeds and no duplicate email
    const [r1, r2] = await Promise.all([retry(true), retry(true)]);
    assert.equal([r1, r2].filter(Boolean).length, 1);
    assert.equal(sentEmails.length, 1);
    assert.equal(inAppNotifications.length, 1);
    assert.equal(sentEmails[0]?.token, "stable-token-501");

    // Scenario 7: Retry after reviewer responded -> rejected
    assignment.status = "accepted";
    assignment.lastReminderSentAt = null;
    assert.equal(await retry(true), false);

    // Scenario 5: Revoked while waiting for dispatch -> never dispatched
    const revokedAssignment: AssignmentState = {
        id: 502,
        reviewerId: "rev-2",
        status: "revoked",
        invitationToken: null,
        lastReminderSentAt: null,
        isReviewerActive: true,
        isExpired: false,
    };
    assert.equal(shouldDispatchPreparedInvitation({
        status: revokedAssignment.status,
        invitationToken: revokedAssignment.invitationToken,
        gateDVerified: true,
    }), false);
});

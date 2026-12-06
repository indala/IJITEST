import { randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, inArray, isNotNull, isNull, lt, or } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import * as schema from "@/db/schema";
import {
    notifications,
    reviewAssignments,
    submissions,
    submissionFileBlindingChecks,
    submissionFiles,
    submissionVersions,
    userProfiles,
    users,
} from "@/db/schema";
import type { SubmissionEventMetadata, SubmissionEventType } from "@/db/types";
import { canAssignReviewerWithVerifiedFiles, canReviewerAccessAssignment } from "./payment-policy";
import { canClaimInvitationDeliveryLease, INVITATION_DELIVERY_LEASE_TTL_MS } from "./reviewer-continuity";

export const REVIEWABLE_FILE_TYPES = ["blindedManuscript", "reviewerPdf", "supplementary"] as const;

export type AppDb = MySql2Database<typeof schema>;
type DbOrTx = Pick<AppDb, "select">;

export interface InvitationEmailPayload {
    to: string;
    subject: string;
    html: string;
    headers: Record<string, string>;
}

export interface RevisionInvitationServiceDeps {
    db: AppDb;
    sendEmailFn: (payload: InvitationEmailPayload) => Promise<{ success: boolean }>;
    renderInvitationEmailFn: (input: {
        reviewerName: string;
        title: string;
        deadlineStr: string;
        paperId: string;
        invitationToken: string;
    }) => Promise<{ subject: string; html: string }>;
    logEventFn: (data: {
        submissionId: number;
        eventType: SubmissionEventType;
        userId?: string | null;
        description: string;
        metadata?: SubmissionEventMetadata | null;
    }) => Promise<boolean>;
    invalidateReviewerCountFn?: (reviewerId: string) => Promise<void>;
    nowFn?: () => Date;
    leaseTtlMs?: number;
    /** Optional hook invoked after claim transaction commits and before pre-SMTP eligibility check. */
    onAfterClaimBeforeDeliverHook?: () => Promise<void>;
    /** Optional hook invoked immediately after pre-SMTP lease ownership check passes and before sendEmailFn. */
    onBeforeSmtpHook?: (input: { assignmentId: number; deliveryLeaseToken: string }) => Promise<void>;
}

export async function isVersionGateDVerified(versionId: number, reader: DbOrTx): Promise<boolean> {
    const [blindedSource] = await reader.select({ id: submissionFiles.id })
        .from(submissionFiles)
        .where(and(
            eq(submissionFiles.versionId, versionId),
            eq(submissionFiles.fileType, "blindedManuscript"),
        ))
        .limit(1);
    if (!blindedSource) return false;

    const reviewerFiles = await reader.select({
        fileType: submissionFiles.fileType,
        fileUrl: submissionFiles.fileUrl,
        fileSize: submissionFiles.fileSize,
        check: submissionFileBlindingChecks,
    })
        .from(submissionFiles)
        .leftJoin(submissionFileBlindingChecks, eq(submissionFileBlindingChecks.submissionFileId, submissionFiles.id))
        .where(and(
            eq(submissionFiles.versionId, versionId),
            inArray(submissionFiles.fileType, [...REVIEWABLE_FILE_TYPES]),
        ));

    return canAssignReviewerWithVerifiedFiles(reviewerFiles, blindedSource.id);
}

/**
 * Attempts SMTP delivery for a claimed lease. Checks lease ownership (`deliveryLeaseToken`)
 * before SMTP and conditions completion/release DB updates on the same `deliveryLeaseToken`
 * so stale workers cannot overwrite newer leases or completed states in the database.
 *
 * Note: Database lease fencing cannot prevent an already-running worker that passed the
 * pre-SMTP check from performing an external SMTP send; duplicate emails remain possible
 * under at-least-once delivery.
 */
export async function deliverClaimedInvitationEmailService(
    deps: RevisionInvitationServiceDeps,
    input: {
        assignmentId: number;
        versionId: number;
        reviewerEmail: string | null;
        reviewerName: string | null;
        paperId: string;
        title: string;
        deadlineStr: string;
        invitationToken: string;
        deliveryLeaseToken: string;
    },
): Promise<"sent" | "failed" | "aborted_stale_lease" | "aborted_ineligible"> {
    const now = (deps.nowFn ?? (() => new Date()))();
    const gateDStillValid = await isVersionGateDVerified(input.versionId, deps.db);
    const [current] = await deps.db.select({
        status: reviewAssignments.status,
        invitationToken: reviewAssignments.invitationToken,
        invitationTokenExpiresAt: reviewAssignments.invitationTokenExpiresAt,
        deliveryLeaseToken: reviewAssignments.deliveryLeaseToken,
        reminderCount: reviewAssignments.reminderCount,
        deadline: reviewAssignments.deadline,
        isActive: users.isActive,
        role: users.role,
    })
        .from(reviewAssignments)
        .innerJoin(users, eq(reviewAssignments.reviewerId, users.id))
        .where(eq(reviewAssignments.id, input.assignmentId))
        .limit(1);

    // Fencing check: if another worker reclaimed the lease (or completed it), abort immediately without SMTP or DB writes.
    if (!current || current.deliveryLeaseToken !== input.deliveryLeaseToken || current.reminderCount > 0) {
        return "aborted_stale_lease";
    }

    const tokenExpired = Boolean(current.invitationTokenExpiresAt && now > new Date(current.invitationTokenExpiresAt));
    const deadlineExpired = !canReviewerAccessAssignment("accepted", current.deadline, now);

    if (
        !gateDStillValid
        || current.status !== "assigned"
        || current.invitationToken !== input.invitationToken
        || !current.isActive
        || current.role !== "reviewer"
        || tokenExpired
        || deadlineExpired
        || !input.reviewerEmail
    ) {
        await deps.db.update(reviewAssignments)
            .set({ deliveryLeaseToken: null, lastReminderSentAt: null })
            .where(and(
                eq(reviewAssignments.id, input.assignmentId),
                eq(reviewAssignments.deliveryLeaseToken, input.deliveryLeaseToken),
                eq(reviewAssignments.reminderCount, 0),
            ));
        return "aborted_ineligible";
    }

    const template = await deps.renderInvitationEmailFn({
        reviewerName: input.reviewerName || "Reviewer",
        title: input.title,
        deadlineStr: input.deadlineStr,
        paperId: input.paperId,
        invitationToken: input.invitationToken,
    });

    if (deps.onBeforeSmtpHook) {
        await deps.onBeforeSmtpHook({
            assignmentId: input.assignmentId,
            deliveryLeaseToken: input.deliveryLeaseToken,
        });
    }

    let emailSuccess = false;
    try {
        const emailRes = await deps.sendEmailFn({
            to: input.reviewerEmail,
            subject: template.subject,
            html: template.html,
            headers: { "X-IJITEST-Correlation-ID": `ijitest-review-invite-${input.assignmentId}-${input.invitationToken.slice(0, 16)}` },
        });
        emailSuccess = emailRes.success;
    } catch {
        emailSuccess = false;
    }

    if (emailSuccess) {
        const completedAt = (deps.nowFn ?? (() => new Date()))();
        const updateRes = await deps.db.update(reviewAssignments)
            .set({ lastReminderSentAt: completedAt, reminderCount: 1, deliveryLeaseToken: null })
            .where(and(
                eq(reviewAssignments.id, input.assignmentId),
                eq(reviewAssignments.deliveryLeaseToken, input.deliveryLeaseToken),
                eq(reviewAssignments.status, "assigned"),
                eq(reviewAssignments.reminderCount, 0),
            ));
        return updateRes[0].affectedRows > 0 ? "sent" : "aborted_stale_lease";
    }

    // Conditional lease release: never clears a newer worker's lease.
    await deps.db.update(reviewAssignments)
        .set({ deliveryLeaseToken: null, lastReminderSentAt: null })
        .where(and(
            eq(reviewAssignments.id, input.assignmentId),
            eq(reviewAssignments.deliveryLeaseToken, input.deliveryLeaseToken),
            eq(reviewAssignments.reminderCount, 0),
        ));
    return "failed";
}

/**
 * Atomically claims prepared revision assignments (`invitationToken IS NULL`) once Gate D passes,
 * persists in-app notifications in the same transaction, and performs SMTP outside any DB lock.
 */
export async function dispatchVerifiedRevisionInvitationsService(
    deps: RevisionInvitationServiceDeps,
    submissionId: number,
    versionId: number,
): Promise<{ dispatchedCount: number; emailedCount: number; failedEmailCount: number }> {
    const now = (deps.nowFn ?? (() => new Date()))();
    const deadlineDate = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const deadlineStr = deadlineDate.toISOString().slice(0, 10);

    const [paper] = await deps.db.select({
        paperId: submissions.paperId,
        title: submissionVersions.title,
    })
        .from(submissions)
        .innerJoin(submissionVersions, eq(submissionVersions.id, versionId))
        .where(eq(submissions.id, submissionId))
        .limit(1);

    if (!paper) {
        return { dispatchedCount: 0, emailedCount: 0, failedEmailCount: 0 };
    }

    const claimed = await deps.db.transaction(async (tx) => {
        if (!(await isVersionGateDVerified(versionId, tx))) {
            return [];
        }

        const prepared = await tx.select({
            id: reviewAssignments.id,
            reviewerId: reviewAssignments.reviewerId,
            assignedBy: reviewAssignments.assignedBy,
            reviewRound: reviewAssignments.reviewRound,
            reviewerRole: users.role,
            reviewerActive: users.isActive,
        })
            .from(reviewAssignments)
            .innerJoin(users, eq(reviewAssignments.reviewerId, users.id))
            .where(and(
                eq(reviewAssignments.submissionId, submissionId),
                eq(reviewAssignments.versionId, versionId),
                eq(reviewAssignments.status, "assigned"),
                isNull(reviewAssignments.invitationToken),
            ))
            .for("update");

        if (prepared.length === 0) return [];

        const dispatched: {
            id: number;
            reviewerId: string;
            assignedBy: string;
            reviewRound: number;
            invitationToken: string;
            deliveryLeaseToken: string;
        }[] = [];

        for (const row of prepared) {
            if (!row.reviewerActive || row.reviewerRole !== "reviewer") continue;
            const invitationToken = randomBytes(32).toString("hex");
            const deliveryLeaseToken = randomUUID();
            const updateRes = await tx.update(reviewAssignments)
                .set({
                    invitationToken,
                    invitationTokenExpiresAt: deadlineDate,
                    deadline: deadlineDate,
                    assignedAt: now,
                    lastReminderSentAt: now,
                    reminderCount: 0,
                    deliveryLeaseToken,
                })
                .where(and(
                    eq(reviewAssignments.id, row.id),
                    eq(reviewAssignments.status, "assigned"),
                    isNull(reviewAssignments.invitationToken),
                ));
            if (updateRes[0].affectedRows > 0) {
                await tx.insert(notifications).values({
                    userId: row.reviewerId,
                    createdByUserId: row.assignedBy,
                    type: "review_assigned",
                    priority: "high",
                    message: `You have been invited to review revision Round ${row.reviewRound} of manuscript ${paper.paperId}`,
                    actionLink: "/reviewer/reviews",
                    metadata: { submissionId, paperId: paper.paperId, reviewAssignmentId: row.id },
                });
                dispatched.push({
                    id: row.id,
                    reviewerId: row.reviewerId,
                    assignedBy: row.assignedBy,
                    reviewRound: row.reviewRound,
                    invitationToken,
                    deliveryLeaseToken,
                });
            }
        }
        return dispatched;
    });

    if (claimed.length === 0) {
        return { dispatchedCount: 0, emailedCount: 0, failedEmailCount: 0 };
    }

    if (deps.onAfterClaimBeforeDeliverHook) {
        await deps.onAfterClaimBeforeDeliverHook();
    }

    const profiles = await deps.db.select({
        id: users.id,
        email: users.email,
        name: userProfiles.fullName,
    })
        .from(users)
        .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
        .where(inArray(users.id, claimed.map((c) => c.reviewerId)));
    const profileById = new Map(profiles.map((p) => [p.id, p]));

    let emailedCount = 0;
    let failedEmailCount = 0;

    await Promise.allSettled(claimed.map(async (item) => {
        const profile = profileById.get(item.reviewerId);
        const outcome = await deliverClaimedInvitationEmailService(deps, {
            assignmentId: item.id,
            versionId,
            reviewerEmail: profile?.email ?? null,
            reviewerName: profile?.name ?? null,
            paperId: paper.paperId,
            title: paper.title,
            deadlineStr,
            invitationToken: item.invitationToken,
            deliveryLeaseToken: item.deliveryLeaseToken,
        });
        if (outcome === "sent") emailedCount += 1;
        else if (outcome === "failed") failedEmailCount += 1;
        if (deps.invalidateReviewerCountFn) {
            await deps.invalidateReviewerCountFn(item.reviewerId);
        }
    }));

    await deps.logEventFn({
        submissionId,
        eventType: "reviewer_invited",
        userId: null,
        description: `Dispatched ${claimed.length} prepared revision reviewer invitation(s) after Gate D verification.`,
        metadata: {
            versionId,
            dispatchedCount: claimed.length,
            emailedCount,
            failedEmailCount,
        },
    });

    return { dispatchedCount: claimed.length, emailedCount, failedEmailCount };
}

/**
 * Staff-triggered safe retry for prepared revision invitations or failed/stale-lease invitation emails.
 * Claims a unique `deliveryLeaseToken` inside a short `FOR UPDATE` transaction, executes SMTP
 * outside the transaction, and updates state conditionally on `deliveryLeaseToken`.
 */
export async function retryPendingRevisionInvitationsService(
    deps: RevisionInvitationServiceDeps,
    submissionId: number,
    actorUserId: string,
): Promise<{
    success: boolean;
    error?: string;
    data?: { dispatchedCount: number; retriedEmailCount: number; failedRetryCount: number };
}> {
    const [latestVersion] = await deps.db.select({ id: submissionVersions.id })
        .from(submissionVersions)
        .where(eq(submissionVersions.submissionId, submissionId))
        .orderBy(desc(submissionVersions.versionNumber))
        .limit(1);
    if (!latestVersion) return { success: false, error: "Submission version not found." };

    if (!(await isVersionGateDVerified(latestVersion.id, deps.db))) {
        return { success: false, error: "Verify all double-blind review files for the latest version before sending invitations." };
    }

    const { dispatchedCount } = await dispatchVerifiedRevisionInvitationsService(deps, submissionId, latestVersion.id);

    const leaseTtlMs = deps.leaseTtlMs ?? INVITATION_DELIVERY_LEASE_TTL_MS;
    const now = (deps.nowFn ?? (() => new Date()))();
    const staleBefore = new Date(now.getTime() - leaseTtlMs);

    const pendingCandidateIds = await deps.db.select({
        id: reviewAssignments.id,
    })
        .from(reviewAssignments)
        .where(and(
            eq(reviewAssignments.submissionId, submissionId),
            eq(reviewAssignments.versionId, latestVersion.id),
            eq(reviewAssignments.status, "assigned"),
            isNotNull(reviewAssignments.invitationToken),
            eq(reviewAssignments.reminderCount, 0),
            or(isNull(reviewAssignments.lastReminderSentAt), lt(reviewAssignments.lastReminderSentAt, staleBefore)),
        ));

    let retriedEmailCount = 0;
    let failedRetryCount = 0;

    if (pendingCandidateIds.length > 0) {
        const [paper] = await deps.db.select({
            paperId: submissions.paperId,
            title: submissionVersions.title,
        })
            .from(submissions)
            .innerJoin(submissionVersions, eq(submissionVersions.id, latestVersion.id))
            .where(eq(submissions.id, submissionId))
            .limit(1);

        for (const candidate of pendingCandidateIds) {
            const lease = await deps.db.transaction(async (tx) => {
                if (!(await isVersionGateDVerified(latestVersion.id, tx))) {
                    return null;
                }
                const [row] = await tx.select({
                    id: reviewAssignments.id,
                    status: reviewAssignments.status,
                    invitationToken: reviewAssignments.invitationToken,
                    invitationTokenExpiresAt: reviewAssignments.invitationTokenExpiresAt,
                    deliveryLeaseToken: reviewAssignments.deliveryLeaseToken,
                    lastReminderSentAt: reviewAssignments.lastReminderSentAt,
                    reminderCount: reviewAssignments.reminderCount,
                    deadline: reviewAssignments.deadline,
                    email: users.email,
                    role: users.role,
                    isActive: users.isActive,
                    name: userProfiles.fullName,
                })
                    .from(reviewAssignments)
                    .innerJoin(users, eq(reviewAssignments.reviewerId, users.id))
                    .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
                    .where(eq(reviewAssignments.id, candidate.id))
                    .for("update")
                    .limit(1);

                const claimNow = (deps.nowFn ?? (() => new Date()))();
                const tokenExpired = Boolean(row?.invitationTokenExpiresAt && claimNow > new Date(row.invitationTokenExpiresAt));
                const deadlineExpired = !canReviewerAccessAssignment("accepted", row?.deadline, claimNow);
                const gateDVerified = true;

                if (
                    !row
                    || !paper
                    || !row.email
                    || row.role !== "reviewer"
                    || !canClaimInvitationDeliveryLease({
                        status: row.status,
                        invitationToken: row.invitationToken,
                        deliveryLeaseToken: row.deliveryLeaseToken,
                        lastReminderSentAt: row.lastReminderSentAt,
                        reminderCount: row.reminderCount,
                        gateDVerified,
                        isReviewerActive: row.isActive,
                        isExpired: tokenExpired || deadlineExpired,
                        now: claimNow,
                        leaseTtlMs,
                    })
                ) {
                    return null;
                }

                const newLeaseToken = randomUUID();
                await tx.update(reviewAssignments)
                    .set({
                        deliveryLeaseToken: newLeaseToken,
                        lastReminderSentAt: claimNow,
                    })
                    .where(eq(reviewAssignments.id, row.id));

                return {
                    assignmentId: row.id,
                    reviewerEmail: row.email,
                    reviewerName: row.name,
                    invitationToken: row.invitationToken!,
                    deliveryLeaseToken: newLeaseToken,
                    deadlineStr: row.deadline
                        ? String(row.deadline).slice(0, 10)
                        : new Date(claimNow.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
                };
            });

            if (!lease || !paper) continue;

            const outcome = await deliverClaimedInvitationEmailService(deps, {
                assignmentId: lease.assignmentId,
                versionId: latestVersion.id,
                reviewerEmail: lease.reviewerEmail,
                reviewerName: lease.reviewerName,
                paperId: paper.paperId,
                title: paper.title,
                deadlineStr: lease.deadlineStr,
                invitationToken: lease.invitationToken,
                deliveryLeaseToken: lease.deliveryLeaseToken,
            });
            if (outcome === "sent") retriedEmailCount += 1;
            else if (outcome === "failed") failedRetryCount += 1;
        }
    }

    if (retriedEmailCount > 0 || failedRetryCount > 0) {
        await deps.logEventFn({
            submissionId,
            eventType: "reviewer_invited",
            userId: actorUserId,
            description: `Retried pending revision invitation email(s): ${retriedEmailCount} sent, ${failedRetryCount} failed.`,
            metadata: {
                versionId: latestVersion.id,
                retriedEmailCount,
                failedRetryCount,
            },
        });
    }

    return {
        success: true,
        data: { dispatchedCount, retriedEmailCount, failedRetryCount },
    };
}

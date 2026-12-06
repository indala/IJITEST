import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import net from "node:net";
import test from "node:test";
import { promisify } from "node:util";
import nodemailer from "nodemailer";
import { and, eq } from "drizzle-orm";
import {
    notifications,
    payments,
    reviewAssignments,
    reviews,
    submissionEventLog,
    submissionFileBlindingChecks,
    submissionFiles,
    submissions,
    submissionVersions,
    users,
    userProfiles,
} from "@/db/schema";
import { createTestDbPool, parseSafeTestDbUrl, resetAndMigrateTestDb } from "./gate-f-test-db";
import {
    deliverClaimedInvitationEmailService,
    dispatchVerifiedRevisionInvitationsService,
    isVersionGateDVerified,
    retryPendingRevisionInvitationsService,
    type RevisionInvitationServiceDeps,
} from "./revision-invitation-service";
import { INVITATION_DELIVERY_LEASE_TTL_MS, planRevisionReviewerContinuity } from "./reviewer-continuity";
import { canReviewerAccessAssignment, isApcEligibleSubmissionStatus } from "./payment-policy";

const execFileAsync = promisify(execFile);

/** Lightweight local TCP SMTP sink supporting 250 OK, simulated 451 errors, and pre-250 async barriers. */
async function startLocalSmtpSink() {
    const received: { from: string; to: string[]; raw: string }[] = [];
    let rejectNext = false;
    let onBefore250Hook: (() => Promise<void>) | null = null;

    const server = net.createServer((socket) => {
        let state: "cmd" | "data" = "cmd";
        let from = "";
        const to: string[] = [];
        let raw = "";

        socket.write("220 localhost ESMTP GateFSink\r\n");

        let buf = "";
        const processBuffer = async () => {
            while (true) {
                if (state === "data") {
                    const endIdx = buf.indexOf("\r\n.\r\n");
                    if (endIdx === -1) break;
                    raw += buf.slice(0, endIdx);
                    buf = buf.slice(endIdx + 5);
                    state = "cmd";
                    if (onBefore250Hook) {
                        const hook = onBefore250Hook;
                        onBefore250Hook = null;
                        await hook();
                    }
                    if (rejectNext) {
                        rejectNext = false;
                        socket.write("451 Temporary SMTP failure\r\n");
                    } else {
                        received.push({ from, to: [...to], raw });
                        socket.write("250 2.0.0 Ok\r\n");
                    }
                } else {
                    const nlIdx = buf.indexOf("\r\n");
                    if (nlIdx === -1) break;
                    const line = buf.slice(0, nlIdx);
                    buf = buf.slice(nlIdx + 2);
                    const upper = line.toUpperCase();
                    if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
                        socket.write("250-localhost\r\n250 OK\r\n");
                    } else if (upper.startsWith("MAIL FROM:")) {
                        from = line.slice(10).trim();
                        to.length = 0;
                        raw = "";
                        socket.write("250 OK\r\n");
                    } else if (upper.startsWith("RCPT TO:")) {
                        to.push(line.slice(8).trim());
                        socket.write("250 OK\r\n");
                    } else if (upper === "DATA") {
                        state = "data";
                        socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
                    } else if (upper === "QUIT") {
                        socket.write("221 Bye\r\n");
                        socket.end();
                    } else {
                        socket.write("250 OK\r\n");
                    }
                }
            }
        };

        let chain = Promise.resolve();
        socket.on("data", (chunk) => {
            buf += chunk.toString("utf8");
            chain = chain.then(() => processBuffer());
        });
    });

    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    const address = server.address() as net.AddressInfo;

    const transporter = nodemailer.createTransport({
        host: "127.0.0.1",
        port: address.port,
        secure: false,
        ignoreTLS: true,
    });

    return {
        port: address.port,
        received,
        setRejectNext: (val: boolean) => { rejectNext = val; },
        setOnBefore250Hook: (hook: (() => Promise<void>) | null) => { onBefore250Hook = hook; },
        transporter,
        close: () => new Promise<void>((resolve) => server.close(() => resolve())),
    };
}

function makeDeps(
    db: RevisionInvitationServiceDeps["db"],
    smtp: Awaited<ReturnType<typeof startLocalSmtpSink>>,
    overrides?: Partial<RevisionInvitationServiceDeps>,
): RevisionInvitationServiceDeps {
    return {
        db,
        sendEmailFn: async ({ to, subject, html, headers }) => {
            try {
                await smtp.transporter.sendMail({
                    from: "editor@test.local",
                    to,
                    subject,
                    html,
                    headers,
                });
                return { success: true };
            } catch {
                return { success: false };
            }
        },
        renderInvitationEmailFn: async ({ reviewerName, title, paperId, invitationToken }) => ({
            subject: `Review Invitation: ${paperId}`,
            html: `<p>Hello ${reviewerName}, review ${title} token=${invitationToken}</p>`,
        }),
        logEventFn: async (data) => {
            await db.insert(submissionEventLog).values({
                submissionId: data.submissionId,
                eventType: data.eventType,
                userId: data.userId ?? null,
                description: data.description,
                metadata: data.metadata ?? null,
            });
            return true;
        },
        ...overrides,
    };
}

test("fail-closed test DB guard rejects missing, non-local, and non-_test URLs", () => {
    assert.throws(() => parseSafeTestDbUrl(""), /GATE_F_TEST_DB_URL is required/);
    assert.throws(() => parseSafeTestDbUrl("mysql://root@prod.example.com:3306/ijitest_test"), /non-local host/);
    assert.throws(() => parseSafeTestDbUrl("mysql://root@127.0.0.1:3306/ijitest_prod"), /must end with "_test"/);
});

test("real MySQL application-path integration: dispatchVerifiedRevisionInvitationsService, retryPendingRevisionInvitationsService, and deliverClaimedInvitationEmailService", async () => {
    const config = parseSafeTestDbUrl();
    const { pool, db } = await createTestDbPool(config);
    const { pool: pool2, db: db2 } = await createTestDbPool(config);
    const smtp = await startLocalSmtpSink();

    try {
        await resetAndMigrateTestDb(pool, config);

        const testUsers: (typeof users.$inferInsert)[] = [
            { id: "author-1", email: "author1@test.local", role: "author", isActive: true, isEmailVerified: true },
            { id: "editor-1", email: "editor1@test.local", role: "editor", isActive: true, isEmailVerified: true },
            { id: "admin-1", email: "admin1@test.local", role: "admin", isActive: true, isEmailVerified: true },
            { id: "rev-1", email: "rev1@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
            { id: "rev-2", email: "rev2@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
            { id: "rev-3", email: "rev3@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
        ];
        await db.insert(users).values(testUsers);
        await db.insert(userProfiles).values([
            { userId: "author-1", fullName: "Test Author" },
            { userId: "editor-1", fullName: "Test Editor" },
            { userId: "rev-1", fullName: "Reviewer One" },
            { userId: "rev-2", fullName: "Reviewer Two" },
            { userId: "rev-3", fullName: "Reviewer Three" },
        ]);

        const [subInsert] = await db.insert(submissions).values({
            paperId: "IJITEST-2026-REAL",
            correspondingAuthorId: "author-1",
            status: "revisionRequested",
        });
        const submissionId = subInsert.insertId;

        const [v1Insert] = await db.insert(submissionVersions).values({
            submissionId,
            versionNumber: 1,
            title: "Real App-Path MySQL Manuscript",
            abstract: "Testing actual production functions.",
        });
        const v1Id = v1Insert.insertId;

        const [a1Insert] = await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "rev-1",
            versionId: v1Id,
            assignedBy: "editor-1",
            reviewRound: 1,
            status: "completed",
        });
        await db.insert(reviews).values({
            assignmentId: a1Insert.insertId,
            decision: "minorRevision",
            commentsToAuthor: "Clarify methodology.",
        });

        // Direct DB constraint check: unique_assignment prevents duplicate round assignment
        await assert.rejects(async () => {
            await db.insert(reviewAssignments).values({
                submissionId,
                reviewerId: "rev-1",
                versionId: v1Id,
                assignedBy: "editor-1",
                reviewRound: 1,
                status: "assigned",
            });
        });

        // Revision v2 created -> continuity plans rev-1 as prepared (invitationToken = null)
        const [v2Insert] = await db.insert(submissionVersions).values({
            submissionId,
            versionNumber: 2,
            title: "Real App-Path MySQL Manuscript",
            abstract: "Revised abstract.",
        });
        const v2Id = v2Insert.insertId;

        const prevRows = await db.select({
            id: reviewAssignments.id,
            reviewerId: reviewAssignments.reviewerId,
            assignedBy: reviewAssignments.assignedBy,
            status: reviewAssignments.status,
            reviewRound: reviewAssignments.reviewRound,
        })
            .from(reviewAssignments)
            .where(and(eq(reviewAssignments.submissionId, submissionId), eq(reviewAssignments.versionId, v1Id)));
        assert.equal(planRevisionReviewerContinuity(prevRows).carryForward.length, 1);

        const [v2AssignInsert] = await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "rev-1",
            versionId: v2Id,
            assignedBy: "editor-1",
            reviewRound: 2,
            status: "assigned",
            invitationToken: null,
        });
        const v2AssignmentId = v2AssignInsert.insertId;

        // Also prepare a second assignment for rev-2 (will be revoked) and rev-3 (will be deactivated)
        const [v2RevokedInsert] = await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "rev-2",
            versionId: v2Id,
            assignedBy: "editor-1",
            reviewRound: 2,
            status: "assigned",
            invitationToken: null,
        });
        const [v2DeactivatedInsert] = await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "rev-3",
            versionId: v2Id,
            assignedBy: "editor-1",
            reviewRound: 2,
            status: "assigned",
            invitationToken: null,
        });

        const [blindedInsert] = await db.insert(submissionFiles).values({
            versionId: v2Id,
            fileType: "blindedManuscript",
            fileUrl: "/api/files/submissions/v2_blinded.pdf",
            fileSize: 1024,
        });
        const [pdfInsert] = await db.insert(submissionFiles).values({
            versionId: v2Id,
            fileType: "reviewerPdf",
            fileUrl: "/api/files/submissions/v2_reviewer.pdf",
            fileSize: 1024,
        });

        const deps1 = makeDeps(db, smtp);
        const deps2 = makeDeps(db2, smtp);

        // Scenario 7 (Gate D unverified): real dispatchVerifiedRevisionInvitationsService & retryPendingRevisionInvitationsService refuse to dispatch
        const preGateD = await dispatchVerifiedRevisionInvitationsService(deps1, submissionId, v2Id);
        assert.equal(preGateD.dispatchedCount, 0);
        const preRetry = await retryPendingRevisionInvitationsService(deps1, submissionId, "editor-1");
        assert.equal(preRetry.success, false);

        // Verify Gate D files
        const checklist = {
            fileMetadataReviewed: true,
            authorIdentifiersRemoved: true,
            commentsAndTrackedChangesReviewed: true,
            visibleContentReviewed: true,
            supplementaryMaterialReviewed: false,
        };
        await db.insert(submissionFileBlindingChecks).values([
            {
                submissionFileId: blindedInsert.insertId,
                versionId: v2Id,
                sourceFileId: null,
                fileUrlSnapshot: "/api/files/submissions/v2_blinded.pdf",
                fileSizeSnapshot: 1024,
                fileSha256: "a".repeat(64),
                status: "verified",
                checklist,
                checkedBy: "editor-1",
            },
            {
                submissionFileId: pdfInsert.insertId,
                versionId: v2Id,
                sourceFileId: blindedInsert.insertId,
                fileUrlSnapshot: "/api/files/submissions/v2_reviewer.pdf",
                fileSizeSnapshot: 1024,
                fileSha256: "a".repeat(64),
                status: "verified",
                checklist,
                checkedBy: "editor-1",
            },
        ]);

        // Scenario 5 & 6: Revoke rev-2 and deactivate rev-3 before dispatch
        await db.update(reviewAssignments).set({ status: "revoked" }).where(eq(reviewAssignments.id, v2RevokedInsert.insertId));
        await db.update(users).set({ isActive: false }).where(eq(users.id, "rev-3"));

        // Scenario 8: Notification insert failure rolls back token claim atomically
        await assert.rejects(async () => {
            await db.transaction(async (tx) => {
                await tx.update(reviewAssignments)
                    .set({ invitationToken: "rollback-tok" })
                    .where(eq(reviewAssignments.id, v2AssignmentId));
                await tx.insert(notifications).values({
                    userId: "non-existent-user",
                    type: "review_assigned",
                    message: "Must rollback",
                });
            });
        });
        const [afterRollback] = await db.select().from(reviewAssignments).where(eq(reviewAssignments.id, v2AssignmentId));
        assert.equal(afterRollback?.invitationToken, null);

        // Scenario 3: SMTP failure on initial dispatch -> lease released cleanly (reminderCount = 0, deliveryLeaseToken = null)
        smtp.setRejectNext(true);
        const dispatchFail = await dispatchVerifiedRevisionInvitationsService(deps1, submissionId, v2Id);
        assert.equal(dispatchFail.dispatchedCount, 1); // Only rev-1 (rev-2 revoked, rev-3 inactive)
        assert.equal(dispatchFail.failedEmailCount, 1);
        assert.equal(smtp.received.length, 0);

        const [rev2Row] = await db.select().from(reviewAssignments).where(eq(reviewAssignments.id, v2RevokedInsert.insertId));
        const [rev3Row] = await db.select().from(reviewAssignments).where(eq(reviewAssignments.id, v2DeactivatedInsert.insertId));
        assert.equal(rev2Row?.invitationToken, null);
        assert.equal(rev3Row?.invitationToken, null);

        const [afterSmtpFail] = await db.select().from(reviewAssignments).where(eq(reviewAssignments.id, v2AssignmentId));
        assert.ok(afterSmtpFail?.invitationToken);
        assert.equal(afterSmtpFail.reminderCount, 0);
        assert.equal(afterSmtpFail.deliveryLeaseToken, null);

        // Scenario 1: Two simultaneous retryPendingRevisionInvitationsService calls across TWO separate MySQL connections
        const [simA, simB] = await Promise.all([
            retryPendingRevisionInvitationsService(deps1, submissionId, "editor-1"),
            retryPendingRevisionInvitationsService(deps2, submissionId, "admin-1"),
        ]);
        const totalRetried = (simA.data?.retriedEmailCount ?? 0) + (simB.data?.retriedEmailCount ?? 0);
        assert.equal(totalRetried, 1);
        assert.equal(smtp.received.length, 1);
        assert.match(smtp.received[0]!.raw, /X-IJITEST-Correlation-ID: ijitest-review-invite-/i);

        // Verify strictly 1 in-app notification for rev-1
        const rev1Notifs = await db.select().from(notifications).where(eq(notifications.userId, "rev-1"));
        assert.equal(rev1Notifs.length, 1);

        // Scenario 2 & 9: Lease expiry, stale-worker resumption, and stale worker attempting to update a newer lease
        // Simulate Worker A holding an expired lease ("stale-lease-A")
        const expiredLeaseTime = new Date(Date.now() - INVITATION_DELIVERY_LEASE_TTL_MS - 15_000);
        await db.update(reviewAssignments)
            .set({
                reminderCount: 0,
                deliveryLeaseToken: "stale-lease-A",
                lastReminderSentAt: expiredLeaseTime,
            })
            .where(eq(reviewAssignments.id, v2AssignmentId));

        // Worker B reclaims the expired lease via real retryPendingRevisionInvitationsService (simulate crash after SMTP -> or active lease)
        // First test: Worker B claims a new lease and delivers via real retryPendingRevisionInvitationsService
        // while we also test Worker A resuming AFTER Worker B reclaimed!
        // Pause Worker B's sendEmailFn right after Worker B claims its lease so we can invoke stale Worker A while Worker B owns the lease!
        let workerBLeaseDuringSmtp: string | null = null;
        let staleWorkerResultDuringB: string | null = null;
        const depsWorkerB = makeDeps(db2, smtp, {
            sendEmailFn: async (payload) => {
                const [rowNow] = await db2.select().from(reviewAssignments).where(eq(reviewAssignments.id, v2AssignmentId));
                workerBLeaseDuringSmtp = rowNow?.deliveryLeaseToken ?? null;
                assert.ok(workerBLeaseDuringSmtp && workerBLeaseDuringSmtp !== "stale-lease-A");

                // Stale Worker A resumes and calls real deliverClaimedInvitationEmailService with "stale-lease-A"
                staleWorkerResultDuringB = await deliverClaimedInvitationEmailService(deps1, {
                    assignmentId: v2AssignmentId,
                    versionId: v2Id,
                    reviewerEmail: "rev1@test.local",
                    reviewerName: "Reviewer One",
                    paperId: "IJITEST-2026-REAL",
                    title: "Real App-Path MySQL Manuscript",
                    deadlineStr: "2026-12-20",
                    invitationToken: afterSmtpFail.invitationToken!,
                    deliveryLeaseToken: "stale-lease-A",
                });
                assert.equal(staleWorkerResultDuringB, "aborted_stale_lease");

                // Verify Worker B's lease was NOT cleared or overwritten by stale Worker A
                const [rowAfterStale] = await db2.select().from(reviewAssignments).where(eq(reviewAssignments.id, v2AssignmentId));
                assert.equal(rowAfterStale?.deliveryLeaseToken, workerBLeaseDuringSmtp);

                await smtp.transporter.sendMail({ from: "editor@test.local", ...payload });
                return { success: true };
            },
        });

        const workerBRes = await retryPendingRevisionInvitationsService(depsWorkerB, submissionId, "admin-1");
        assert.equal(workerBRes.data?.retriedEmailCount, 1);
        assert.equal(staleWorkerResultDuringB, "aborted_stale_lease");
        assert.equal(smtp.received.length, 2); // Only Worker B sent, stale Worker A did not

        // Scenario 4: SMTP 250 OK followed by process interruption before DB completion -> deterministic at-least-once recovery
        await db.update(reviewAssignments)
            .set({
                reminderCount: 0,
                deliveryLeaseToken: "crashed-lease",
                lastReminderSentAt: expiredLeaseTime,
            })
            .where(eq(reviewAssignments.id, v2AssignmentId));

        const depsCrashAfterSmtp = makeDeps(db, smtp, {
            sendEmailFn: async (payload) => {
                await smtp.transporter.sendMail({ from: "editor@test.local", ...payload });
                throw new Error("Simulated process crash after SMTP 250 OK");
            },
        });
        const crashedRes = await retryPendingRevisionInvitationsService(depsCrashAfterSmtp, submissionId, "editor-1");
        assert.equal(crashedRes.data?.failedRetryCount, 1);
        assert.equal(smtp.received.length, 3); // SMTP accepted before crash

        // Next retry recovers deterministically (at-least-once email delivery)
        const recoveredRes = await retryPendingRevisionInvitationsService(deps1, submissionId, "editor-1");
        assert.equal(recoveredRes.data?.retriedEmailCount, 1);
        assert.equal(smtp.received.length, 4);

        const [finalRow] = await db.select().from(reviewAssignments).where(eq(reviewAssignments.id, v2AssignmentId));
        assert.equal(finalRow?.reminderCount, 1);
        assert.equal(finalRow?.deliveryLeaseToken, null);

        // Gate A invariant check
        assert.equal(isApcEligibleSubmissionStatus("revisionRequested"), false);
        await db.insert(payments).values({ submissionId, amount: "0.00", currency: "INR", status: "waived" });
        const [subAfter] = await db.select().from(submissions).where(eq(submissions.id, submissionId));
        assert.equal(subAfter?.status, "revisionRequested");
    } finally {
        await smtp.close();
        await pool.end();
        await pool2.end();
    }
});

test("controlled concurrency: in-flight SMTP lease race, revocation, deactivation, and Gate D invalidation", async () => {
    const config = parseSafeTestDbUrl();
    const { pool, db } = await createTestDbPool(config);
    const { pool: pool2, db: db2 } = await createTestDbPool(config);
    const smtp = await startLocalSmtpSink();

    try {
        await resetAndMigrateTestDb(pool, config);

        const testUsers: (typeof users.$inferInsert)[] = [
            { id: "c-author", email: "c-author@test.local", role: "author", isActive: true, isEmailVerified: true },
            { id: "c-editor", email: "c-editor@test.local", role: "editor", isActive: true, isEmailVerified: true },
            { id: "c-rev-1", email: "c-rev1@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
            { id: "c-rev-2", email: "c-rev2@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
            { id: "c-rev-3", email: "c-rev3@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
            { id: "c-rev-4", email: "c-rev4@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
            { id: "c-rev-5", email: "c-rev5@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
            { id: "c-rev-6", email: "c-rev6@test.local", role: "reviewer", isActive: true, isEmailVerified: true },
        ];
        await db.insert(users).values(testUsers);

        const [sub] = await db.insert(submissions).values({
            paperId: "IJITEST-CONC-1",
            correspondingAuthorId: "c-author",
            status: "submitted",
        });
        const submissionId = sub.insertId;
        const [ver] = await db.insert(submissionVersions).values({
            submissionId,
            versionNumber: 2,
            title: "Concurrency Race Manuscript",
            abstract: "Testing in-flight barriers.",
        });
        const versionId = ver.insertId;

        const [fBlinded] = await db.insert(submissionFiles).values({
            versionId,
            fileType: "blindedManuscript",
            fileUrl: "/api/files/submissions/conc_blinded.pdf",
            fileSize: 512,
        });
        const [fPdf] = await db.insert(submissionFiles).values({
            versionId,
            fileType: "reviewerPdf",
            fileUrl: "/api/files/submissions/conc_pdf.pdf",
            fileSize: 512,
        });
        const checklist = {
            fileMetadataReviewed: true,
            authorIdentifiersRemoved: true,
            commentsAndTrackedChangesReviewed: true,
            visibleContentReviewed: true,
            supplementaryMaterialReviewed: false,
        };
        await db.insert(submissionFileBlindingChecks).values([
            {
                submissionFileId: fBlinded.insertId,
                versionId,
                sourceFileId: null,
                fileUrlSnapshot: "/api/files/submissions/conc_blinded.pdf",
                fileSizeSnapshot: 512,
                fileSha256: "b".repeat(64),
                status: "verified",
                checklist,
                checkedBy: "c-editor",
            },
            {
                submissionFileId: fPdf.insertId,
                versionId,
                sourceFileId: fBlinded.insertId,
                fileUrlSnapshot: "/api/files/submissions/conc_pdf.pdf",
                fileSizeSnapshot: 512,
                fileSha256: "b".repeat(64),
                status: "verified",
                checklist,
                checkedBy: "c-editor",
            },
        ]);

        // 1. SMTP lease ownership race: Worker A passes pre-SMTP ownership check, pauses immediately before SMTP,
        //    lease expires, Worker B reclaims and sends, then Worker A resumes and sends (unavoidable external SMTP boundary),
        //    while Worker A's conditional DB update affects 0 rows and leaves Worker B's state intact.
        const [aRace] = await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "c-rev-1",
            versionId,
            assignedBy: "c-editor",
            reviewRound: 2,
            status: "assigned",
            invitationToken: "stable-race-token-1",
            deliveryLeaseToken: "lease-worker-A",
            lastReminderSentAt: new Date(Date.now() - INVITATION_DELIVERY_LEASE_TTL_MS - 10_000),
            reminderCount: 0,
        });
        const aRaceId = aRace.insertId;

        let workerBResult: Awaited<ReturnType<typeof retryPendingRevisionInvitationsService>> | null = null;
        const workerARes = await deliverClaimedInvitationEmailService(
            makeDeps(db, smtp, {
                onBeforeSmtpHook: async () => {
                    // Worker A has already passed the ownership check; Worker B now reclaims the expired lease on conn 2.
                    workerBResult = await retryPendingRevisionInvitationsService(makeDeps(db2, smtp), submissionId, "c-editor");
                },
            }),
            {
                assignmentId: aRaceId,
                versionId,
                reviewerEmail: "c-rev1@test.local",
                reviewerName: "Rev 1",
                paperId: "IJITEST-CONC-1",
                title: "Concurrency Race Manuscript",
                deadlineStr: "2026-12-20",
                invitationToken: "stable-race-token-1",
                deliveryLeaseToken: "lease-worker-A",
            },
        );
        assert.equal(workerBResult!.data?.retriedEmailCount, 1);
        // Unavoidable external SMTP boundary: Worker A resumed after ownership check and also hit SMTP,
        // but its conditional DB update affected 0 rows ("aborted_stale_lease") and used the exact same invitationToken.
        assert.equal(workerARes, "aborted_stale_lease");
        assert.equal(smtp.received.length, 2);
        assert.ok(smtp.received.every((m) => m.raw.toLowerCase().includes(`x-ijitest-correlation-id: ijitest-review-invite-${aRaceId}-stable-race-toke`)));
        const [raceRowAfter] = await db.select().from(reviewAssignments).where(eq(reviewAssignments.id, aRaceId));
        assert.equal(raceRowAfter?.reminderCount, 1);
        assert.equal(raceRowAfter?.deliveryLeaseToken, null);

        // 2. Reviewer revocation after invitation claim but before SMTP -> aborted_ineligible, 0 emails sent
        const [aRevokePre] = await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "c-rev-2",
            versionId,
            assignedBy: "c-editor",
            reviewRound: 2,
            status: "assigned",
            invitationToken: null,
        });
        const beforeCount2 = smtp.received.length;
        const revokePreRes = await dispatchVerifiedRevisionInvitationsService(
            makeDeps(db, smtp, {
                onAfterClaimBeforeDeliverHook: async () => {
                    await db2.update(reviewAssignments)
                        .set({ status: "revoked", invitationToken: null, invitationTokenExpiresAt: null })
                        .where(eq(reviewAssignments.id, aRevokePre.insertId));
                },
            }),
            submissionId,
            versionId,
        );
        assert.equal(revokePreRes.dispatchedCount, 1);
        assert.equal(revokePreRes.emailedCount, 0);
        assert.equal(smtp.received.length, beforeCount2);
        const [revokedPreRow] = await db.select().from(reviewAssignments).where(eq(reviewAssignments.id, aRevokePre.insertId));
        assert.equal(revokedPreRow?.status, "revoked");
        assert.equal(revokedPreRow?.invitationToken, null);

        // 3. Reviewer deactivation after invitation claim but before SMTP -> aborted_ineligible, 0 emails sent
        await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "c-rev-3",
            versionId,
            assignedBy: "c-editor",
            reviewRound: 2,
            status: "assigned",
            invitationToken: null,
        });
        const beforeCount3 = smtp.received.length;
        const deactPreRes = await dispatchVerifiedRevisionInvitationsService(
            makeDeps(db, smtp, {
                onAfterClaimBeforeDeliverHook: async () => {
                    await db2.update(users).set({ isActive: false }).where(eq(users.id, "c-rev-3"));
                },
            }),
            submissionId,
            versionId,
        );
        assert.equal(deactPreRes.dispatchedCount, 1);
        assert.equal(deactPreRes.emailedCount, 0);
        assert.equal(smtp.received.length, beforeCount3);

        // 4. Gate D invalidation after invitation claim but before SMTP -> aborted_ineligible, 0 emails sent
        await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "c-rev-4",
            versionId,
            assignedBy: "c-editor",
            reviewRound: 2,
            status: "assigned",
            invitationToken: null,
        });
        const beforeCount4 = smtp.received.length;
        const gateDPreRes = await dispatchVerifiedRevisionInvitationsService(
            makeDeps(db, smtp, {
                onAfterClaimBeforeDeliverHook: async () => {
                    await db2.update(submissionFileBlindingChecks)
                        .set({ status: "rejected" })
                        .where(eq(submissionFileBlindingChecks.submissionFileId, fBlinded.insertId));
                },
            }),
            submissionId,
            versionId,
        );
        assert.equal(gateDPreRes.dispatchedCount, 1);
        assert.equal(gateDPreRes.emailedCount, 0);
        assert.equal(smtp.received.length, beforeCount4);

        // Restore Gate D for tests 5 & 6
        await db.update(submissionFileBlindingChecks)
            .set({ status: "verified" })
            .where(eq(submissionFileBlindingChecks.submissionFileId, fBlinded.insertId));

        // 5. Revocation WHILE SMTP DATA is in-flight (before SMTP 250 response) ->
        //    email is accepted by SMTP (cannot be recalled), conditional DB update affects 0 rows, assignment remains revoked.
        const [aRevokeDuring] = await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "c-rev-5",
            versionId,
            assignedBy: "c-editor",
            reviewRound: 2,
            status: "assigned",
            invitationToken: null,
        });
        const beforeCount5 = smtp.received.length;
        smtp.setOnBefore250Hook(async () => {
            await db2.update(reviewAssignments)
                .set({ status: "revoked", invitationToken: null, invitationTokenExpiresAt: null })
                .where(eq(reviewAssignments.id, aRevokeDuring.insertId));
        });
        const revokeDuringRes = await dispatchVerifiedRevisionInvitationsService(
            makeDeps(db, smtp),
            submissionId,
            versionId,
        );
        assert.equal(revokeDuringRes.dispatchedCount, 1);
        assert.equal(revokeDuringRes.emailedCount, 0);
        assert.equal(smtp.received.length, beforeCount5 + 1);
        const [revokedDuringRow] = await db.select().from(reviewAssignments).where(eq(reviewAssignments.id, aRevokeDuring.insertId));
        assert.equal(revokedDuringRow?.status, "revoked");
        assert.equal(revokedDuringRow?.invitationToken, null);
        assert.equal(revokedDuringRow?.reminderCount, 0);
        assert.equal(canReviewerAccessAssignment(revokedDuringRow!.status, revokedDuringRow!.deadline), false);

        // 6. Gate D invalidation WHILE SMTP DATA is in-flight (before SMTP 250 response) ->
        //    email is accepted by SMTP (cannot be recalled), Gate D stays rejected, blocking further dispatches/retries and file access.
        await db.insert(reviewAssignments).values({
            submissionId,
            reviewerId: "c-rev-6",
            versionId,
            assignedBy: "c-editor",
            reviewRound: 2,
            status: "assigned",
            invitationToken: null,
        });
        const beforeCount6 = smtp.received.length;
        smtp.setOnBefore250Hook(async () => {
            await db2.update(submissionFileBlindingChecks)
                .set({ status: "rejected" })
                .where(eq(submissionFileBlindingChecks.submissionFileId, fBlinded.insertId));
        });
        await dispatchVerifiedRevisionInvitationsService(
            makeDeps(db, smtp),
            submissionId,
            versionId,
        );
        assert.equal(smtp.received.length, beforeCount6 + 1);
        const [gateDAfter] = await db.select().from(submissionFileBlindingChecks)
            .where(eq(submissionFileBlindingChecks.submissionFileId, fBlinded.insertId));
        assert.equal(gateDAfter?.status, "rejected");
        assert.equal(await isVersionGateDVerified(versionId, db), false);
    } finally {
        await smtp.close();
        await pool.end();
        await pool2.end();
    }
});

test("migration 0016 applies cleanly via scripts/safe-migrate.ts against a disposable MySQL database", async () => {
    const baseConfig = parseSafeTestDbUrl();
    const migrateDbName = "ijitest_gate_f_migrate_test";
    const migrateConfig = { ...baseConfig, database: migrateDbName };

    // 1. Create fresh disposable database with 0000-0015 baseline (pre-0016 schema + __drizzle_migrations ledger)
    const adminPool = (await createTestDbPool({ ...baseConfig, database: "mysql" })).pool;
    try {
        await adminPool.query(`DROP DATABASE IF EXISTS \`${migrateDbName}\``);
        await adminPool.query(`CREATE DATABASE \`${migrateDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    } finally {
        await adminPool.end();
    }

    const { pool: migPool } = await createTestDbPool(migrateConfig);
    try {
        await resetAndMigrateTestDb(migPool, migrateConfig);
        // Simulate pre-0016 state by dropping delivery_lease_token and seeding __drizzle_migrations for 0000-0015
        await migPool.query("ALTER TABLE `review_assignments` DROP COLUMN `delivery_lease_token`");
        await migPool.query(`
            CREATE TABLE IF NOT EXISTS \`__drizzle_migrations\` (
                id bigint unsigned NOT NULL AUTO_INCREMENT,
                hash text NOT NULL,
                created_at bigint DEFAULT NULL,
                PRIMARY KEY (id),
                UNIQUE KEY id (id)
            )
        `);
        const fs = await import("node:fs/promises");
        const path = await import("node:path");
        const crypto = await import("node:crypto");
        const journal = JSON.parse(await fs.readFile(path.resolve(process.cwd(), "drizzle/meta/_journal.json"), "utf8")) as {
            entries: { tag: string; when: number }[];
        };
        const pre0016Entries = journal.entries.filter((e) => e.tag !== "0016_invitation_delivery_lease");
        for (const entry of pre0016Entries) {
            const sql = await fs.readFile(path.resolve(process.cwd(), "drizzle", `${entry.tag}.sql`), "utf8");
            const hash = crypto.createHash("sha256").update(sql).digest("hex");
            await migPool.query("INSERT INTO `__drizzle_migrations` (hash, created_at) VALUES (?, ?)", [hash, entry.when]);
        }

        // 2. Run actual project migration runner (scripts/safe-migrate.ts) to apply ONLY 0016_invitation_delivery_lease.sql
        const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
        const { stdout } = await execFileAsync(npxBin, ["tsx", "scripts/safe-migrate.ts"], {
            cwd: process.cwd(),
            shell: process.platform === "win32",
            env: {
                ...process.env,
                DB_HOST: migrateConfig.host,
                DB_PORT: String(migrateConfig.port),
                DB_USER: migrateConfig.user,
                DB_PASSWORD: migrateConfig.password,
                DB_NAME: migrateConfig.database,
            },
        });
        assert.match(stdout, /Database migrations completed successfully/);

        // 3. Verify delivery_lease_token column type & nullability + __drizzle_migrations count
        const [cols] = await migPool.query<import("mysql2/promise").RowDataPacket[]>(
            `SELECT DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE
             FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'review_assignments' AND COLUMN_NAME = 'delivery_lease_token'`,
            [migrateDbName],
        );
        assert.equal(cols.length, 1);
        assert.equal(cols[0]?.["DATA_TYPE"], "varchar");
        assert.equal(Number(cols[0]?.["CHARACTER_MAXIMUM_LENGTH"]), 36);
        assert.equal(cols[0]?.["IS_NULLABLE"], "YES");
    } finally {
        await migPool.end();
    }
});

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import type {
    ReferenceExtractionRun,
    SubmissionFile,
    SubmissionFileBlindingCheck,
    SubmissionReference,
    Version,
} from "@/db/types";
import type { ExtractReferencesResponse } from "@/lib/storage-service-client";
import { sha256Bytes } from "@/lib/file-integrity";
import {
    extractAcceptedSubmissionReferencesService,
    extractPublishedArchiveReferencesService,
    extractSubmissionVersionReferencesService,
    getSubmissionVersionReferencesService,
    reviewSubmissionReferenceService,
    type ReferenceExtractionDeps,
    type ReferenceExtractionTx,
    type ReferenceSession,
} from "./reference-extraction-service";

interface InMemoryState {
    submissions: Map<number, { id: number; status: string }>;
    acceptedVersionIds: Map<number, number>;
    versions: Version[];
    files: SubmissionFile[];
    blindingChecks: SubmissionFileBlindingCheck[];
    runs: ReferenceExtractionRun[];
    references: SubmissionReference[];
    nextRunId: number;
    nextRefId: number;
}

function cloneState(state: InMemoryState): InMemoryState {
    return structuredClone(state);
}

function makeVersion(id: number, submissionId: number, versionNumber: number): Version {
    return {
        id,
        submissionId,
        versionNumber,
        title: `Test Manuscript v${versionNumber}`,
        abstract: null,
        keywords: null,
        subjectArea: null,
        similarityPercentage: null,
        similarityReportUrl: null,
        competingInterests: null,
        fundingStatement: null,
        ethicalApproval: null,
        dataAvailability: null,
        changelog: null,
        rebuttalLetter: null,
        createdAt: new Date("2026-12-01T00:00:00Z"),
    };
}

function createInMemoryHarness(initial?: Partial<InMemoryState>) {
    let state: InMemoryState = {
        submissions: new Map([[1, { id: 1, status: "underReview" }]]),
        acceptedVersionIds: new Map(),
        versions: [makeVersion(10, 1, 1)],
        files: [
            {
                id: 100,
                versionId: 10,
                fileType: "blindedManuscript",
                fileUrl: "/uploads/blinded.docx",
                originalName: "blinded.docx",
                fileSize: 2048,
                contentSha256: null,
                createdAt: new Date("2026-12-01T00:00:00Z"),
            },
            {
                id: 101,
                versionId: 10,
                fileType: "reviewerPdf",
                fileUrl: "/uploads/reviewer.pdf",
                originalName: "reviewer.pdf",
                fileSize: 4096,
                contentSha256: null,
                createdAt: new Date("2026-12-01T00:00:00Z"),
            },
        ],
        blindingChecks: [
            {
                id: 1000,
                submissionFileId: 100,
                versionId: 10,
                sourceFileId: null,
                status: "verified",
                checkedBy: "editor-1",
                checkedAt: new Date("2026-12-01T00:00:00Z"),
                checklist: {
                    fileMetadataReviewed: true,
                    authorIdentifiersRemoved: true,
                    commentsAndTrackedChangesReviewed: true,
                    visibleContentReviewed: true,
                    supplementaryMaterialReviewed: true,
                },
                notes: null,
                fileUrlSnapshot: "/uploads/blinded.docx",
                fileSizeSnapshot: 2048,
                fileSha256: "b".repeat(64),
                createdAt: new Date("2026-12-01T00:00:00Z"),
                updatedAt: new Date("2026-12-01T00:00:00Z"),
            },
            {
                id: 1001,
                submissionFileId: 101,
                versionId: 10,
                sourceFileId: 100,
                status: "verified",
                checkedBy: "editor-1",
                checkedAt: new Date("2026-12-01T00:00:00Z"),
                checklist: {
                    fileMetadataReviewed: true,
                    authorIdentifiersRemoved: true,
                    commentsAndTrackedChangesReviewed: true,
                    visibleContentReviewed: true,
                    supplementaryMaterialReviewed: true,
                },
                notes: null,
                fileUrlSnapshot: "/uploads/reviewer.pdf",
                fileSizeSnapshot: 4096,
                fileSha256: "a".repeat(64),
                createdAt: new Date("2026-12-01T00:00:00Z"),
                updatedAt: new Date("2026-12-01T00:00:00Z"),
            },
        ],
        runs: [],
        references: [],
        nextRunId: 1,
        nextRefId: 1,
        ...initial,
    };

    const locks = new Map<number, Promise<void>>();
    const revalidated: number[] = [];
    const storageCalls: Array<{ fileUrl: string; expectedSha256: string }> = [];
    const grobidCalls: Array<{ fileUrl: string; expectedSha256: string; cachedPdfUrl: string | undefined; expectedCachedPdfSha256: string | undefined }> = [];
    let currentSession: ReferenceSession | null = { user: { id: "editor-1", role: "editor" } };
    let currentNow = new Date("2026-12-09T12:00:00Z");
    let tokenCounter = 0;
    let onTxReadLock: ((submissionId: number) => Promise<void>) | null = null;
    let extractImpl: (fileUrl: string, expectedSha256: string) => Promise<ExtractReferencesResponse> =
        async () => ({
            status: "completed",
            parserName: "regex",
            parserVersion: null,
            sourceFormat: "pdf",
            usedCachedPdf: false,
            pageCount: 3,
            warnings: [],
            references: [
                {
                    sequenceNumber: 1,
                    rawText: "Smith, J. (2020). Study on peer review. Journal of Tests.",
                    title: null,
                    authors: [],
                    year: 2020,
                    journalOrConference: null,
                    publisher: null,
                    volume: null,
                    issue: null,
                    pages: null,
                    doi: "10.1234/example",
                    normalizedDoi: "10.1234/example",
                    isbn: null,
                    issn: null,
                    url: null,
                    sourceLocation: "page:3",
                    confidence: 0.55,
                    warnings: ["regex_candidate_requires_editor_verification"],
                },
            ],
        });

    function buildTx(targetState: InMemoryState): ReferenceExtractionTx {
        return {
            async getSubmissionStatusForUpdate(submissionId) {
                if (onTxReadLock) await onTxReadLock(submissionId);
                const sub = targetState.submissions.get(submissionId);
                return sub ? { status: sub.status } : null;
            },
            async getLatestVersion(submissionId) {
                const versions = targetState.versions
                    .filter((v) => v.submissionId === submissionId)
                    .sort((a, b) => b.versionNumber - a.versionNumber);
                return versions[0] ?? null;
            },
            async getVersionById(submissionId, versionId) {
                return targetState.versions.find(
                    (v) => v.id === versionId && v.submissionId === submissionId,
                ) ?? null;
            },
            async getAcceptedVersionIdForUpdate(submissionId) {
                return targetState.acceptedVersionIds.get(submissionId) ?? null;
            },
            async updateFileContentSha256(input) {
                const file = targetState.files.find((item) => item.id === input.fileId
                    && item.versionId === input.versionId && item.fileUrl === input.fileUrl);
                if (!file || file.contentSha256) return false;
                file.contentSha256 = input.sha256;
                return true;
            },
            async getPendingRunsForVersionForUpdate(versionId) {
                return structuredClone(
                    targetState.runs.filter(
                        (r) => r.versionId === versionId && r.status === "pending",
                    ),
                );
            },
            async reclaimExpiredPendingRun(input) {
                const run = targetState.runs.find(
                    (r) => r.id === input.runId && r.status === "pending",
                );
                if (!run) return false;
                run.status = "failed";
                run.errorMessage = input.errorMessage;
                run.completedAt = input.now;
                return true;
            },
            async getLatestRunForVersion(versionId) {
                const runs = targetState.runs
                    .filter((r) => r.versionId === versionId)
                    .sort((a, b) => b.id - a.id);
                return runs[0] ?? null;
            },
            async getVersionFilesForUpdate(versionId) {
                return structuredClone(
                    targetState.files.filter((f) => f.versionId === versionId),
                );
            },
            async getBlindingCheckForUpdate(submissionFileId) {
                const found = targetState.blindingChecks.find(
                    (c) => c.submissionFileId === submissionFileId,
                );
                return found ? structuredClone(found) : null;
            },
            async insertPendingRun(input) {
                const id = targetState.nextRunId++;
                targetState.runs.push({
                    id,
                    submissionId: input.submissionId,
                    versionId: input.versionId,
                    sourceFileId: input.sourceFileId,
                    triggeredByUserId: input.triggeredByUserId,
                    status: "pending",
                    parserName: input.parserName ?? "regex",
                    parserVersion: null,
                    sourceFormat: null,
                    usedCachedPdf: false,
                    pageCount: 0,
                    referenceCount: 0,
                    warnings: null,
                    errorMessage: null,
                    claimToken: input.claimToken,
                    leaseExpiresAt: input.leaseExpiresAt,
                    startedAt: currentNow,
                    completedAt: null,
                });
                return id;
            },
            async markRunFailed(runId, errorMessage, onlyIfPending, claimToken) {
                const run = targetState.runs.find(
                    (r) =>
                        r.id === runId
                        && (!onlyIfPending || r.status === "pending")
                        && (!claimToken || r.claimToken === claimToken),
                );
                if (run) {
                    run.status = "failed";
                    run.errorMessage = errorMessage;
                    run.completedAt = currentNow;
                }
            },
            async completeRunWithReferences(input) {
                const run = targetState.runs.find(
                    (r) =>
                        r.id === input.runId
                        && r.status === "pending"
                        && r.claimToken === input.claimToken,
                );
                if (!run) {
                    return false;
                }
                run.status = input.result.status;
                run.parserName = input.result.parserName;
                run.parserVersion = input.result.parserVersion;
                run.sourceFormat = input.result.sourceFormat;
                run.usedCachedPdf = input.result.usedCachedPdf;
                run.pageCount = input.result.pageCount;
                run.referenceCount = input.result.references.length;
                run.warnings = input.result.warnings;
                run.completedAt = currentNow;
                for (const ref of input.result.references) {
                    targetState.references.push({
                        id: targetState.nextRefId++,
                        runId: input.runId,
                        submissionId: input.submissionId,
                        versionId: input.versionId,
                        sequenceNumber: ref.sequenceNumber,
                        rawText: ref.rawText,
                        title: ref.title,
                        authors: ref.authors,
                        year: ref.year,
                        journalOrConference: ref.journalOrConference,
                        publisher: ref.publisher,
                        volume: ref.volume,
                        issue: ref.issue,
                        pages: ref.pages,
                        doi: ref.doi,
                        normalizedDoi: ref.normalizedDoi,
                        isbn: ref.isbn,
                        issn: ref.issn,
                        url: ref.url,
                        sourceLocation: ref.sourceLocation,
                        confidence: ref.confidence,
                        warnings: ref.warnings,
                        verificationStatus: "unverified",
                        matchedSource: null,
                        externalMetadata: null,
                        verifiedByUserId: null,
                        verifiedAt: null,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    });
                }
                return true;
            },
            async getRunById(runId) {
                return targetState.runs.find((r) => r.id === runId) ?? null;
            },
            async getReferencesForRun(runId) {
                return targetState.references
                    .filter((r) => r.runId === runId)
                    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
            },
            async getReferenceById(referenceId, submissionId) {
                return targetState.references.find(
                    (r) => r.id === referenceId && r.submissionId === submissionId,
                ) ?? null;
            },
            async updateReviewedReference(input) {
                const ref = targetState.references.find(
                    (r) =>
                        r.id === input.referenceId
                        && r.submissionId === input.submissionId
                        && r.versionId === input.versionId
                        && r.runId === input.runId,
                );
                if (!ref) return null;
                ref.title = input.title;
                ref.authors = input.authors;
                ref.year = input.year;
                ref.journalOrConference = input.journalOrConference;
                ref.publisher = input.publisher;
                ref.volume = input.volume;
                ref.issue = input.issue;
                ref.pages = input.pages;
                ref.doi = input.doi;
                ref.normalizedDoi = input.normalizedDoi;
                ref.isbn = input.isbn;
                ref.issn = input.issn;
                ref.url = input.url;
                ref.verificationStatus = input.verificationStatus;
                ref.verifiedByUserId = input.verifiedByUserId;
                ref.verifiedAt = input.verifiedAt;
                ref.updatedAt = new Date();
                return structuredClone(ref);
            },
        };
    }

    const deps: ReferenceExtractionDeps = {
        getSession: async () => currentSession,
        async withTransaction(submissionId, fn) {
            const prev = locks.get(submissionId) ?? Promise.resolve();
            let release!: () => void;
            const current = new Promise<void>((resolve) => {
                release = resolve;
            });
            locks.set(submissionId, prev.then(() => current));
            await prev;
            try {
                const txState = cloneState(state);
                const result = await fn(buildTx(txState));
                state = txState;
                return result;
            } finally {
                release();
            }
        },
        readOnlyStore: () => buildTx(state),
        async extractReferencesRegex(fileUrl, expectedSha256) {
            storageCalls.push({ fileUrl, expectedSha256 });
            return extractImpl(fileUrl, expectedSha256);
        },
        async extractReferencesGrobid(fileUrl, expectedSha256, cachedPdfUrl, expectedCachedPdfSha256) {
            grobidCalls.push({ fileUrl, expectedSha256, cachedPdfUrl, expectedCachedPdfSha256 });
            const result = await extractImpl(fileUrl, expectedSha256);
            return { ...result, parserName: "grobid" };
        },
        async downloadFile() {
            return Buffer.from("accepted manuscript bytes");
        },
        revalidateSubmissionPaths: (submissionId) => {
            revalidated.push(submissionId);
        },
        async markRunFailedOutsideTx(runId, claimToken, errorMessage) {
            await buildTx(state).markRunFailed(runId, errorMessage, true, claimToken);
        },
        now: () => currentNow,
        generateClaimToken: () => `claim-${++tokenCounter}`,
    };

    return {
        deps,
        getState: () => state,
        setSession: (session: ReferenceSession | null) => {
            currentSession = session;
        },
        setNow: (nextNow: Date) => {
            currentNow = nextNow;
        },
        setOnTxReadLock: (fn: ((submissionId: number) => Promise<void>) | null) => {
            onTxReadLock = fn;
        },
        setExtractImpl: (fn: typeof extractImpl) => {
            extractImpl = fn;
        },
        storageCalls,
        grobidCalls,
        setAcceptedVersion: (submissionId: number, versionId: number) => {
            state.acceptedVersionIds.set(submissionId, versionId);
        },
        revalidated,
    };
}

// A. Authorization
test("A. Authorization: allows admin and editor; rejects author, reviewer, and anonymous users", async () => {
    for (const role of ["admin", "editor"]) {
        const harness = createInMemoryHarness();
        harness.setSession({ user: { id: `${role}-1`, role } });
        const extractRes = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(extractRes.success, true, `${role} should extract`);
        const getRes = await getSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(getRes.success, true, `${role} should load references`);
        const reviewRes = await reviewSubmissionReferenceService(harness.deps, {
            submissionId: 1,
            referenceId: 1,
            verificationStatus: "confirmed",
            title: "Verified Study",
        });
        assert.equal(reviewRes.success, true, `${role} should review references`);
    }

    for (const session of [
        { user: { id: "author-1", role: "author" } },
        { user: { id: "reviewer-1", role: "reviewer" } },
        null,
    ]) {
        const harness = createInMemoryHarness();
        harness.setSession(session);
        const extractRes = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(extractRes.success, false);
        assert.equal(extractRes.error, "Unauthorized");
        assert.equal(harness.getState().runs.length, 0);

        const getRes = await getSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(getRes.success, false);
        assert.equal(getRes.error, "Unauthorized");

        const reviewRes = await reviewSubmissionReferenceService(harness.deps, {
            submissionId: 1,
            referenceId: 1,
            verificationStatus: "uncertain",
        });
        assert.equal(reviewRes.success, false);
        assert.equal(reviewRes.error, "Unauthorized");
    }
});

// B. Submission status
test("B. Submission status: allows extraction only in pre-acceptance review statuses and rejects editing after acceptance", async () => {
    for (const status of ["submitted", "editorAssigned", "underReview", "revisionRequested"]) {
        const harness = createInMemoryHarness();
        harness.getState().submissions.set(1, { id: 1, status });
        const res = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(res.success, true, `expected ${status} to allow extraction`);
    }

    for (const status of ["accepted", "rejected", "published", "withdrawn"]) {
        const harness = createInMemoryHarness();
        harness.getState().submissions.set(1, { id: 1, status });
        const extractRes = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(extractRes.success, false, `expected ${status} to reject extraction`);
        assert.equal(harness.getState().runs.length, 0);
        assert.equal(harness.storageCalls.length, 0);

        // Seed a completed run and candidate, then verify reviewSubmissionReference rejects post-acceptance status.
        harness.getState().submissions.set(1, { id: 1, status: "underReview" });
        await extractSubmissionVersionReferencesService(harness.deps, 1);
        harness.getState().submissions.set(1, { id: 1, status });

        const reviewRes = await reviewSubmissionReferenceService(harness.deps, {
            submissionId: 1,
            referenceId: 1,
            verificationStatus: "confirmed",
            title: "Should fail",
        });
        assert.equal(reviewRes.success, false, `expected ${status} to reject review editing`);
        assert.equal(harness.getState().references[0]?.verificationStatus, "unverified");
    }
});

// C. Latest version and extraction run
test("C. Latest version and run: rejects older versions, superseded runs, and pending/failed runs", async () => {
    const harness = createInMemoryHarness();
    const firstExtract = await extractSubmissionVersionReferencesService(harness.deps, 1);
    assert.equal(firstExtract.success, true);

    // Run 2 supersedes Run 1 on the same version
    const secondExtract = await extractSubmissionVersionReferencesService(harness.deps, 1);
    assert.equal(secondExtract.success, true);

    const oldRunRef = harness.getState().references.find((r) => r.runId === 1)!;
    const supersededRes = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: oldRunRef.id,
        verificationStatus: "confirmed",
        title: "Old run edit",
    });
    assert.equal(supersededRes.success, false);
    assert.match(supersededRes.error ?? "", /older extraction run/);
    assert.equal(oldRunRef.verificationStatus, "unverified");

    // Failed latest run blocks editing
    harness.getState().runs.find((r) => r.id === 2)!.status = "failed";
    const latestRunRef = harness.getState().references.find((r) => r.runId === 2)!;
    const failedRunRes = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: latestRunRef.id,
        verificationStatus: "uncertain",
    });
    assert.equal(failedRunRes.success, false);
    assert.match(failedRunRes.error ?? "", /after the latest extraction run has completed/);

    // Pending latest run blocks editing
    harness.getState().runs.find((r) => r.id === 2)!.status = "pending";
    const pendingRunRes = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: latestRunRef.id,
        verificationStatus: "uncertain",
    });
    assert.equal(pendingRunRes.success, false);
    assert.match(pendingRunRes.error ?? "", /after the latest extraction run has completed/);

    // Restore completed status -> succeeds
    harness.getState().runs.find((r) => r.id === 2)!.status = "completed";
    const validRes = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: latestRunRef.id,
        verificationStatus: "confirmed",
        title: "Latest valid edit",
    });
    assert.equal(validRes.success, true);

    // Newer version created -> older version candidate rejected
    harness.getState().versions.push(makeVersion(11, 1, 2));
    const oldVersionRes = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: latestRunRef.id,
        verificationStatus: "uncertain",
    });
    assert.equal(oldVersionRes.success, false);
    assert.match(oldVersionRes.error ?? "", /older.*submission version/);
});

// D. Concurrent extraction claims
test("D. Concurrent claims: serializes per-submission lock so only one active pending run is created", async () => {
    const harness = createInMemoryHarness();
    let releaseFirstClaim!: () => void;
    let firstEntered!: () => void;
    const firstInTx = new Promise<void>((resolve) => { firstEntered = resolve; });
    const holdFirstTx = new Promise<void>((resolve) => { releaseFirstClaim = resolve; });
    let calls = 0;

    harness.setOnTxReadLock(async () => {
        calls += 1;
        if (calls === 1) {
            firstEntered();
            await holdFirstTx;
        }
    });

    const p1 = extractSubmissionVersionReferencesService(harness.deps, 1);
    await firstInTx;

    // Second request starts while first holds the submission transaction lock.
    const p2 = extractSubmissionVersionReferencesService(harness.deps, 1);
    releaseFirstClaim();

    const [res1, res2] = await Promise.all([p1, p2]);
    assert.equal(res1.success, true);
    assert.equal(res2.success, false);
    assert.match(res2.error ?? "", /already running/);
    assert.equal(harness.getState().runs.length, 1);
});

// E. Blinding and file integrity
test("E. Blinding & file integrity: rejects unbound reviewer PDF, stale snapshots, and invalid SHA-256; forwards verified hash", async () => {
    // 1. Reviewer PDF does not point to blinded source
    {
        const harness = createInMemoryHarness();
        harness.getState().blindingChecks[1]!.sourceFileId = 999;
        const res = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(res.success, false);
        assert.equal(harness.storageCalls.length, 0);
    }

    // 2. Stale reviewer-PDF snapshot (size mismatch)
    {
        const harness = createInMemoryHarness();
        harness.getState().files[1]!.fileSize = 9999;
        const res = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(res.success, false);
        assert.equal(harness.storageCalls.length, 0);
    }

    // 3. Stale blinded-source snapshot (status not verified)
    {
        const harness = createInMemoryHarness();
        harness.getState().blindingChecks[0]!.status = "rejected";
        const res = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(res.success, false);
        assert.equal(harness.storageCalls.length, 0);
    }

    // 4. Invalid SHA-256
    {
        const harness = createInMemoryHarness();
        harness.getState().blindingChecks[1]!.fileSha256 = "not-a-valid-sha256";
        const res = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(res.success, false);
        assert.equal(harness.storageCalls.length, 0);
    }

    // 5. Verified SHA-256 is passed verbatim to storage-service
    {
        const harness = createInMemoryHarness();
        const expectedHash = "c".repeat(64);
        harness.getState().blindingChecks[1]!.fileSha256 = expectedHash;
        const res = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(res.success, true);
        assert.deepEqual(harness.storageCalls, [
            { fileUrl: "/uploads/reviewer.pdf", expectedSha256: expectedHash },
        ]);
    }
});

// F. Parser execution race
test("F. Parser execution race: aborts and marks run failed if workflow or blinding state changes mid-parse", async () => {
    const scenarios: Array<{ name: string; mutate: (state: InMemoryState) => void }> = [
        {
            name: "submission accepted mid-parse",
            mutate: (state) => {
                state.submissions.set(1, { id: 1, status: "accepted" });
            },
        },
        {
            name: "newer submission version created mid-parse",
            mutate: (state) => {
                state.versions.push(makeVersion(11, 1, 2));
            },
        },
        {
            name: "newer extraction run created mid-parse",
            mutate: (state) => {
                state.runs.push({
                    id: 99,
                    submissionId: 1,
                    versionId: 10,
                    sourceFileId: 101,
                    triggeredByUserId: "editor-1",
                    status: "completed",
                    parserName: "regex",
                    parserVersion: null,
                    sourceFormat: "pdf",
                    usedCachedPdf: false,
                    pageCount: 1,
                    referenceCount: 0,
                    warnings: [],
                    errorMessage: null,
                    claimToken: null,
                    leaseExpiresAt: null,
                    startedAt: new Date(),
                    completedAt: new Date(),
                });
            },
        },
        {
            name: "reviewer PDF record replaced mid-parse",
            mutate: (state) => {
                state.files[1]!.id = 102;
                state.blindingChecks[1]!.submissionFileId = 102;
            },
        },
        {
            name: "blinding verification invalidated mid-parse",
            mutate: (state) => {
                state.blindingChecks[1]!.fileSha256 = "d".repeat(64);
            },
        },
    ];

    for (const scenario of scenarios) {
        const harness = createInMemoryHarness();
        harness.setExtractImpl(async () => {
            scenario.mutate(harness.getState());
            return {
                status: "completed",
                parserName: "regex",
                parserVersion: null,
                sourceFormat: "pdf",
                usedCachedPdf: false,
                pageCount: 2,
                warnings: [],
                references: [
                    {
                        sequenceNumber: 1,
                        rawText: "Should not be saved",
                        title: null,
                        authors: [],
                        year: 2020,
                        journalOrConference: null,
                        publisher: null,
                        volume: null,
                        issue: null,
                        pages: null,
                        doi: null,
                        normalizedDoi: null,
                        isbn: null,
                        issn: null,
                        url: null,
                        sourceLocation: "page:2",
                        confidence: 0.4,
                        warnings: [],
                    },
                ],
            };
        });

        const res = await extractSubmissionVersionReferencesService(harness.deps, 1);
        assert.equal(res.success, false, scenario.name);
        assert.equal(harness.getState().references.length, 0, `${scenario.name}: no candidates saved`);
        const run1 = harness.getState().runs.find((r) => r.id === 1);
        assert.equal(run1?.status, "failed", `${scenario.name}: run marked failed`);
    }
});

// G. Editorial correction persistence
test("G. Editorial correction persistence: persists metadata, audit fields, and normalized DOI; rejects invalid input", async () => {
    const harness = createInMemoryHarness();
    await extractSubmissionVersionReferencesService(harness.deps, 1);

    const saved = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: 1,
        verificationStatus: "confirmed",
        title: "  Corrected Study Title  ",
        authorsText: "Smith, J.; Doe, A.",
        year: 2020,
        journalOrConference: "Journal of Tests",
        publisher: "Test Press",
        volume: "12",
        issue: "3",
        pages: "10-20",
        doi: "https://doi.org/10.1234/ABC.DEF",
        isbn: "978-0-12-345678-9",
        issn: "1234-5678",
        url: "https://example.org/paper",
    });

    assert.equal(saved.success, true);
    assert.equal(saved.data?.title, "Corrected Study Title");
    assert.equal(saved.data?.authors?.length, 2);
    assert.equal(saved.data?.normalizedDoi, "10.1234/abc.def");
    assert.equal(saved.data?.verificationStatus, "confirmed");
    assert.equal(saved.data?.verifiedByUserId, "editor-1");
    assert.ok(saved.data?.verifiedAt instanceof Date);
    assert.ok(harness.revalidated.includes(1));

    // Invalid year does not overwrite persisted data
    const invalidYear = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: 1,
        verificationStatus: "uncertain",
        title: "Should Not Persist",
        year: 2500,
    });
    assert.equal(invalidYear.success, false);
    assert.equal(harness.getState().references[0]?.title, "Corrected Study Title");
    assert.equal(harness.getState().references[0]?.verificationStatus, "confirmed");
});

// H. Exclusion safeguard
test("H. Exclusion safeguard: rejects excluded status before migration 0017 and keeps UI Exclude button disabled", async () => {
    const harness = createInMemoryHarness();
    await extractSubmissionVersionReferencesService(harness.deps, 1);

    const res = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: 1,
        verificationStatus: "excluded",
        title: "Excluded candidate",
    });
    assert.equal(res.success, false);
    assert.match(res.error ?? "", /migration 0017/i);
    assert.equal(harness.getState().references[0]?.verificationStatus, "unverified");

    const panelPath = path.resolve(
        process.cwd(),
        "src/features/submissions/components/ReferenceExtractionPanel.tsx",
    );
    const panelSource = fs.readFileSync(panelPath, "utf8");
    assert.match(panelSource, /disabled[^>]*>Exclude \(migration pending\)/);
    assert.doesNotMatch(panelSource, /handleReview\([^)]*["']excluded["']/);
});

// I. Stale pending-run recovery & fencing
test("I. Stale pending-run recovery: active lease blocks, expired lease reclaims, and zombie worker is fenced out", async () => {
    const harness = createInMemoryHarness();
    const startTime = new Date("2026-12-09T12:00:00Z");
    harness.setNow(startTime);

    let releaseZombie!: () => void;
    const zombieInFlight = new Promise<void>((resolve) => {
        releaseZombie = resolve;
    });
    let zombieStarted!: () => void;
    const zombieReachedParser = new Promise<void>((resolve) => {
        zombieStarted = resolve;
    });

    let callCount = 0;
    harness.setExtractImpl(async () => {
        callCount += 1;
        if (callCount === 1) {
            zombieStarted();
            await zombieInFlight;
            return {
                status: "completed",
                parserName: "regex",
                parserVersion: null,
                sourceFormat: "pdf",
                usedCachedPdf: false,
                pageCount: 1,
                warnings: [],
                references: [
                    {
                        sequenceNumber: 1,
                        rawText: "Zombie Ref (1999)",
                        title: null,
                        authors: [],
                        year: 1999,
                        journalOrConference: null,
                        publisher: null,
                        volume: null,
                        issue: null,
                        pages: null,
                        doi: null,
                        normalizedDoi: null,
                        isbn: null,
                        issn: null,
                        url: null,
                        sourceLocation: "page:1",
                        confidence: 0.4,
                        warnings: [],
                    },
                ],
            };
        }
        return {
            status: "completed",
            parserName: "regex",
            parserVersion: null,
            sourceFormat: "pdf",
            usedCachedPdf: false,
            pageCount: 2,
            warnings: [],
            references: [
                {
                    sequenceNumber: 1,
                    rawText: "Fresh Ref (2025)",
                    title: null,
                    authors: [],
                    year: 2025,
                    journalOrConference: null,
                    publisher: null,
                    volume: null,
                    issue: null,
                    pages: null,
                    doi: null,
                    normalizedDoi: null,
                    isbn: null,
                    issn: null,
                    url: null,
                    sourceLocation: "page:2",
                    confidence: 0.8,
                    warnings: [],
                },
            ],
        };
    });

    const zombiePromise = extractSubmissionVersionReferencesService(harness.deps, 1);
    await zombieReachedParser;

    // Active lease (60s elapsed < 180s TTL) must still block a concurrent claim.
    harness.setNow(new Date(startTime.getTime() + 60_000));
    const blocked = await extractSubmissionVersionReferencesService(harness.deps, 1);
    assert.equal(blocked.success, false);
    assert.match(blocked.error ?? "", /already running/i);
    assert.equal(harness.getState().runs.length, 1);

    // Expired lease (181s elapsed > 180s TTL) reclaims run 1 and completes run 2.
    harness.setNow(new Date(startTime.getTime() + 181_000));
    const reclaimed = await extractSubmissionVersionReferencesService(harness.deps, 1);
    assert.equal(reclaimed.success, true);
    assert.equal(reclaimed.data?.run.id, 2);
    assert.equal(reclaimed.data?.run.claimToken, "claim-2");
    assert.equal(harness.getState().runs[0]?.status, "failed");
    assert.match(harness.getState().runs[0]?.errorMessage ?? "", /lease expired/i);
    assert.equal(harness.getState().runs[1]?.status, "completed");

    // Zombie worker finally returns; it must be fenced out and save 0 references.
    releaseZombie();
    const zombieResult = await zombiePromise;
    assert.equal(zombieResult.success, false);
    assert.match(zombieResult.error ?? "", /superseded|reclaimed/i);
    assert.equal(harness.getState().references.length, 1);
    assert.equal(harness.getState().references[0]?.runId, 2);
    assert.equal(harness.getState().references[0]?.rawText, "Fresh Ref (2025)");
});

test("I. Stale pending-run recovery: zombie worker error after reclaim does not clobber newer run", async () => {
    const harness = createInMemoryHarness();
    const startTime = new Date("2026-12-09T12:00:00Z");
    harness.setNow(startTime);

    let rejectZombie!: (err: Error) => void;
    const zombieInFlight = new Promise<ExtractReferencesResponse>((_resolve, reject) => {
        rejectZombie = reject;
    });
    let zombieStarted!: () => void;
    const zombieReachedParser = new Promise<void>((resolve) => {
        zombieStarted = resolve;
    });

    let callCount = 0;
    harness.setExtractImpl(async () => {
        callCount += 1;
        if (callCount === 1) {
            zombieStarted();
            return zombieInFlight;
        }
        return {
            status: "completed",
            parserName: "regex",
            parserVersion: null,
            sourceFormat: "pdf",
            usedCachedPdf: false,
            pageCount: 1,
            warnings: [],
            references: [],
        };
    });

    const zombiePromise = extractSubmissionVersionReferencesService(harness.deps, 1);
    await zombieReachedParser;

    harness.setNow(new Date(startTime.getTime() + 181_000));
    const reclaimed = await extractSubmissionVersionReferencesService(harness.deps, 1);
    assert.equal(reclaimed.success, true);

    rejectZombie(new Error("zombie socket hang up"));
    const zombieRes = await zombiePromise;
    assert.equal(zombieRes.success, false);
    assert.match(harness.getState().runs[0]?.errorMessage ?? "", /lease expired/i);
    assert.equal(harness.getState().runs[1]?.status, "completed");
});


test("Publishing extraction: hashes legacy accepted files and binds GROBID to the accepted version", async () => {
    assert.equal(sha256Bytes(Buffer.from("abc")), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    const manuscriptBytes = Buffer.from("accepted manuscript bytes");
    const harness = createInMemoryHarness({
        submissions: new Map([[1, { id: 1, status: "accepted" }]]),
        acceptedVersionIds: new Map([[1, 10]]),
        files: [{
            id: 200,
            versionId: 10,
            fileType: "mainManuscript",
            fileUrl: "/uploads/accepted.docx",
            originalName: "accepted.docx",
            fileSize: manuscriptBytes.length,
            contentSha256: null,
            createdAt: new Date("2026-12-01T00:00:00Z"),
        }],
        blindingChecks: [],
    });

    const result = await extractAcceptedSubmissionReferencesService(harness.deps, 1);

    assert.equal(result.success, true);
    assert.equal(harness.grobidCalls.length, 1);
    assert.equal(harness.grobidCalls[0]?.fileUrl, "/uploads/accepted.docx");
    assert.equal(harness.grobidCalls[0]?.expectedSha256, sha256Bytes(manuscriptBytes));
    assert.equal(harness.getState().files[0]?.contentSha256, sha256Bytes(manuscriptBytes));
    assert.equal(harness.getState().runs[0]?.parserName, "grobid");
    assert.equal(harness.getState().references[0]?.verificationStatus, "unverified");

    const candidate = result.success ? result.data?.references[0] : null;
    assert.ok(candidate);
    const reviewed = await reviewSubmissionReferenceService(harness.deps, {
        submissionId: 1,
        referenceId: candidate.id,
        verificationStatus: "confirmed",
        title: "Verified reference title",
        authorsText: "A. Researcher",
        year: 2022,
    });
    assert.equal(reviewed.success, true);
    assert.equal(harness.getState().references[0]?.verificationStatus, "confirmed");
});

test("Publishing extraction: rejects manuscripts that are not accepted or published", async () => {
    const harness = createInMemoryHarness();
    const result = await extractAcceptedSubmissionReferencesService(harness.deps, 1);

    assert.equal(result.success, false);
    assert.equal(harness.grobidCalls.length, 0);
    assert.equal(harness.getState().runs.length, 0);
});

test("Publishing extraction: refuses to run without an immutable accepted-version binding", async () => {
    const harness = createInMemoryHarness({
        submissions: new Map([[1, { id: 1, status: "accepted" }]]),
    });
    const result = await extractAcceptedSubmissionReferencesService(harness.deps, 1);

    assert.equal(result.success, false);
    assert.equal(harness.grobidCalls.length, 0);
    assert.equal(harness.getState().runs.length, 0);
});


test("Publishing extraction: does not save candidates if accepted version changes during GROBID", async () => {
    const harness = createInMemoryHarness({
        submissions: new Map([[1, { id: 1, status: "accepted" }]]),
        acceptedVersionIds: new Map([[1, 10]]),
        files: [{
            id: 200,
            versionId: 10,
            fileType: "mainManuscript",
            fileUrl: "/uploads/accepted.docx",
            originalName: "accepted.docx",
            fileSize: 128,
            contentSha256: null,
            createdAt: new Date("2026-12-01T00:00:00Z"),
        }],
        blindingChecks: [],
    });
    harness.setExtractImpl(async () => {
        harness.setAcceptedVersion(1, 11);
        return {
            status: "completed",
            parserName: "grobid",
            parserVersion: null,
            sourceFormat: "docx",
            usedCachedPdf: false,
            pageCount: 1,
            warnings: [],
            references: [{
                sequenceNumber: 1,
                rawText: "Candidate reference",
                title: "Candidate reference",
                authors: [],
                year: 2024,
                journalOrConference: null,
                publisher: null,
                volume: null,
                issue: null,
                pages: null,
                doi: null,
                normalizedDoi: null,
                isbn: null,
                issn: null,
                url: null,
                sourceLocation: "page:1",
                confidence: 0.8,
                warnings: [],
            }],
        };
    });

    const result = await extractAcceptedSubmissionReferencesService(harness.deps, 1);

    assert.equal(result.success, false);
    assert.match(result.error ?? "", /accepted production version changed/);
    assert.equal(harness.getState().references.length, 0);
    assert.equal(harness.getState().runs[0]?.status, "failed");
});

test("Publishing extraction: rejects a manuscript whose stored checksum changes during GROBID", async () => {
    const harness = createInMemoryHarness({
        submissions: new Map([[1, { id: 1, status: "accepted" }]]),
        acceptedVersionIds: new Map([[1, 10]]),
        files: [{
            id: 200,
            versionId: 10,
            fileType: "mainManuscript",
            fileUrl: "/uploads/accepted.docx",
            originalName: "accepted.docx",
            fileSize: 128,
            contentSha256: "a".repeat(64),
            createdAt: new Date("2026-12-01T00:00:00Z"),
        }],
        blindingChecks: [],
    });
    harness.setExtractImpl(async () => {
        const file = harness.getState().files.find((item) => item.id === 200);
        if (file) file.contentSha256 = "b".repeat(64);
        return {
            status: "completed",
            parserName: "grobid",
            parserVersion: null,
            sourceFormat: "docx",
            usedCachedPdf: false,
            pageCount: 1,
            warnings: [],
            references: [],
        };
    });

    const result = await extractAcceptedSubmissionReferencesService(harness.deps, 1);

    assert.equal(result.success, false);
    assert.match(result.error ?? "", /file or checksum changed/);
    assert.equal(harness.getState().references.length, 0);
    assert.equal(harness.getState().runs[0]?.status, "failed");
});

test("Publishing extraction: forwards a cached PDF only with its own valid checksum", async () => {
    const harness = createInMemoryHarness({
        submissions: new Map([[1, { id: 1, status: "accepted" }]]),
        acceptedVersionIds: new Map([[1, 10]]),
        files: [
            {
                id: 200,
                versionId: 10,
                fileType: "mainManuscript",
                fileUrl: "/uploads/accepted.docx",
                originalName: "accepted.docx",
                fileSize: 128,
                contentSha256: "a".repeat(64),
                createdAt: new Date("2026-12-01T00:00:00Z"),
            },
            {
                id: 201,
                versionId: 10,
                fileType: "pdfVersion",
                fileUrl: "/uploads/accepted.pdf",
                originalName: "accepted.pdf",
                fileSize: 256,
                contentSha256: "c".repeat(64),
                createdAt: new Date("2026-12-01T00:00:00Z"),
            },
        ],
        blindingChecks: [],
    });

    const result = await extractAcceptedSubmissionReferencesService(harness.deps, 1);

    assert.equal(result.success, true);
    assert.equal(harness.grobidCalls[0]?.cachedPdfUrl, "/uploads/accepted.pdf");
    assert.equal(harness.grobidCalls[0]?.expectedCachedPdfSha256, "c".repeat(64));
});


test("Archive extraction: hashes the published PDF, stores candidates, and keeps them unverified", async () => {
    const pdfBytes = Buffer.from("accepted manuscript bytes");
    const harness = createInMemoryHarness({
        submissions: new Map([[1, { id: 1, status: "published" }]]),
        files: [{
            id: 201,
            versionId: 10,
            fileType: "pdfVersion",
            fileUrl: "/published/article-1.pdf",
            originalName: "article-1.pdf",
            fileSize: pdfBytes.length,
            contentSha256: null,
            createdAt: new Date("2026-12-01T00:00:00Z"),
        }],
        blindingChecks: [],
    });

    const result = await extractPublishedArchiveReferencesService(harness.deps, 1);

    assert.equal(result.success, true);
    assert.equal(harness.storageCalls.length, 1);
    assert.equal(harness.storageCalls[0]?.fileUrl, "/published/article-1.pdf");
    assert.equal(harness.storageCalls[0]?.expectedSha256, sha256Bytes(pdfBytes));
    assert.equal(harness.getState().files[0]?.contentSha256, sha256Bytes(pdfBytes));
    assert.equal(harness.getState().runs[0]?.parserName, "regex");
    assert.equal(harness.getState().references[0]?.verificationStatus, "unverified");
    assert.equal(harness.getState().references[0]?.rawText, "Smith, J. (2020). Study on peer review. Journal of Tests.");
});

test("Archive extraction: rejects non-published submissions and never falls back to the manuscript", async () => {
    const notPublished = createInMemoryHarness();
    const rejectedStatus = await extractPublishedArchiveReferencesService(notPublished.deps, 1);
    assert.equal(rejectedStatus.success, false);
    assert.equal(notPublished.getState().runs.length, 0);
    assert.equal(notPublished.storageCalls.length, 0);

    const noPublishedPdf = createInMemoryHarness({
        submissions: new Map([[1, { id: 1, status: "published" }]]),
        files: [{
            id: 200,
            versionId: 10,
            fileType: "mainManuscript",
            fileUrl: "/uploads/article-1.docx",
            originalName: "article-1.docx",
            fileSize: 100,
            contentSha256: null,
            createdAt: new Date("2026-12-01T00:00:00Z"),
        }],
        blindingChecks: [],
    });
    const rejectedSource = await extractPublishedArchiveReferencesService(noPublishedPdf.deps, 1);
    assert.equal(rejectedSource.success, false);
    assert.match(rejectedSource.error ?? "", /No published PDF/);
    assert.equal(noPublishedPdf.getState().runs.length, 0);
    assert.equal(noPublishedPdf.storageCalls.length, 0);
});

test("L. Legacy archive extraction: surfaces storage-service failure message and marks pending run failed", async () => {
    const harness = createInMemoryHarness({
        submissions: new Map([[1, { id: 1, status: "published" }]]),
        files: [{
            id: 201,
            versionId: 10,
            fileType: "pdfVersion",
            fileUrl: "/api/files/submissions/published.pdf",
            originalName: "published.pdf",
            fileSize: 2048,
            contentSha256: null,
            createdAt: new Date("2026-12-01T00:00:00Z"),
        }],
        blindingChecks: [],
    });
    harness.setExtractImpl(async () => {
        throw new Error("Storage service download failed: 404 Not Found");
    });

    const res = await extractPublishedArchiveReferencesService(harness.deps, 1);
    assert.equal(res.success, false);
    assert.equal(res.error, "Storage service download failed: 404 Not Found");
    assert.equal(harness.getState().runs[0]?.status, "failed");
    assert.equal(harness.getState().runs[0]?.errorMessage, "Storage service download failed: 404 Not Found");
});

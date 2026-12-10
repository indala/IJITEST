import assert from "node:assert/strict";
import test from "node:test";
import {
    isCurrentVerifiedBlindingSnapshot,
    isReferenceExtractionLeaseActive,
    isReferenceStaffRole,
    isReviewerPdfBoundToBlindedSource,
    isReviewStageStatus,
    REFERENCE_EXTRACTION_LEASE_TTL_MS,
    validateReferenceExtractionClaim,
    validateReferenceReviewInput,
    validateReferenceReviewState,
} from "./reference-review-policy";

const validSnapshot = {
    status: "verified",
    versionId: 7,
    fileUrlSnapshot: "/uploads/blinded.pdf",
    fileSizeSnapshot: 4096,
    fileSha256: "a".repeat(64),
};

test("authorizes only admin and editor roles for reference actions", () => {
    assert.equal(isReferenceStaffRole("admin"), true);
    assert.equal(isReferenceStaffRole("editor"), true);
    assert.equal(isReferenceStaffRole("author"), false);
    assert.equal(isReferenceStaffRole("reviewer"), false);
    assert.equal(isReferenceStaffRole(null), false);
});

test("allows regex extraction only during pre-acceptance review statuses", () => {
    for (const status of ["submitted", "editorAssigned", "underReview", "revisionRequested"]) {
        assert.equal(isReviewStageStatus(status), true, status);
        assert.equal(validateReferenceExtractionClaim(status, false), null);
    }
    for (const status of ["accepted", "rejected", "published", "withdrawn", "retracted", "corrigendum"]) {
        assert.equal(isReviewStageStatus(status), false, status);
        assert.match(validateReferenceExtractionClaim(status, false) ?? "", /before editorial acceptance/);
    }
});

test("prevents a second extraction claim while a run is pending", () => {
    assert.match(validateReferenceExtractionClaim("underReview", true) ?? "", /already running/);
    assert.equal(validateReferenceExtractionClaim("underReview", false), null);
});

test("requires the reviewer PDF to be linked to the exact blinded source", () => {
    assert.equal(isReviewerPdfBoundToBlindedSource(19, 19), true);
    assert.equal(isReviewerPdfBoundToBlindedSource(18, 19), false);
    assert.equal(isReviewerPdfBoundToBlindedSource(null, 19), false);
});

test("requires current file URL, size, version and SHA-256 in a verified blinding snapshot", () => {
    const file = { fileUrl: "/uploads/blinded.pdf", fileSize: 4096 };
    assert.equal(isCurrentVerifiedBlindingSnapshot(file, validSnapshot, 7), true);
    assert.equal(isCurrentVerifiedBlindingSnapshot(file, validSnapshot, 8), false);
    assert.equal(isCurrentVerifiedBlindingSnapshot({ ...file, fileSize: 4097 }, validSnapshot, 7), false);
    assert.equal(isCurrentVerifiedBlindingSnapshot({ ...file, fileSize: null }, validSnapshot, 7), false);
    assert.equal(isCurrentVerifiedBlindingSnapshot({ ...file, fileUrl: "/uploads/replaced.pdf" }, validSnapshot, 7), false);
    assert.equal(isCurrentVerifiedBlindingSnapshot(file, { ...validSnapshot, fileSha256: "bad" }, 7), false);
    assert.equal(isCurrentVerifiedBlindingSnapshot(file, { ...validSnapshot, status: "pending" }, 7), false);
    assert.equal(isCurrentVerifiedBlindingSnapshot(file, null, 7), false);
});

const validReviewState = {
    submissionStatus: "underReview",
    latestVersionId: 12,
    referenceVersionId: 12,
    referenceRunId: 30,
    latestRunId: 30,
    latestRunStatus: "completed",
};

test("allows review only for a candidate from the latest completed extraction run and version", () => {
    assert.equal(validateReferenceReviewState(validReviewState), null);
    assert.equal(validateReferenceReviewState({
        ...validReviewState,
        latestRunStatus: "completed_with_warnings",
    }), null);
});

test("requires an accepted-version binding before reviewing accepted or published candidates", () => {
    assert.match(validateReferenceReviewState({
        ...validReviewState,
        submissionStatus: "accepted",
    }) ?? "", /accepted production version has not been established/);

    assert.equal(validateReferenceReviewState({
        ...validReviewState,
        submissionStatus: "accepted",
        latestVersionId: null,
        acceptedVersionId: 12,
    }), null);

    assert.equal(validateReferenceReviewState({
        ...validReviewState,
        submissionStatus: "published",
        latestVersionId: null,
        acceptedVersionId: 12,
    }), null);
});

test("rejects candidates from an older version or an older or incomplete run", () => {
    assert.match(validateReferenceReviewState({
        ...validReviewState,
        latestVersionId: 13,
    }) ?? "", /older.*submission version/);
    assert.match(validateReferenceReviewState({
        ...validReviewState,
        latestRunId: 31,
    }) ?? "", /older extraction run/);
    assert.match(validateReferenceReviewState({
        ...validReviewState,
        latestRunStatus: "pending",
    }) ?? "", /completed/);
    assert.match(validateReferenceReviewState({
        ...validReviewState,
        latestRunId: null,
    }) ?? "", /older extraction run/);
});

test("rejects invalid identifiers and out-of-range years", () => {
    assert.match(validateReferenceReviewInput({
        submissionId: 0, referenceId: 2, verificationStatus: "uncertain",
    }) ?? "", /identifier/);
    assert.match(validateReferenceReviewInput({
        submissionId: 1, referenceId: 2, verificationStatus: "uncertain", year: 999,
    }) ?? "", /year/);
    assert.match(validateReferenceReviewInput({
        submissionId: 1, referenceId: 2, verificationStatus: "uncertain", year: 2101,
    }) ?? "", /year/);
});

test("requires bibliographic metadata before confirming a candidate", () => {
    assert.match(validateReferenceReviewInput({
        submissionId: 1, referenceId: 2, verificationStatus: "confirmed",
    }) ?? "", /metadata/);
    assert.equal(validateReferenceReviewInput({
        submissionId: 1, referenceId: 2, verificationStatus: "confirmed",
        title: " A verified title ",
    }), null);
    assert.equal(validateReferenceReviewInput({
        submissionId: 1, referenceId: 2, verificationStatus: "confirmed",
        authorsText: "First Author\nSecond Author",
    }), null);
});

test("keeps exclusion unavailable until migration 0017 is approved and applied", () => {
    assert.match(validateReferenceReviewInput({
        submissionId: 1, referenceId: 2, verificationStatus: "excluded",
    }) ?? "", /migration 0017/);
});

test("accepts uncertain and unmatched decisions without inventing metadata", () => {
    for (const verificationStatus of ["uncertain", "unmatched"] as const) {
        assert.equal(validateReferenceReviewInput({
            submissionId: 1, referenceId: 2, verificationStatus,
        }), null);
    }
});

test("evaluates reference extraction lease activity with explicit and legacy timestamps", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    assert.equal(
        isReferenceExtractionLeaseActive(
            { leaseExpiresAt: new Date("2026-12-09T12:00:01Z"), startedAt: now },
            now,
        ),
        true,
    );
    assert.equal(
        isReferenceExtractionLeaseActive(
            { leaseExpiresAt: new Date("2026-12-09T12:00:00Z"), startedAt: now },
            now,
        ),
        false,
    );
    assert.equal(
        isReferenceExtractionLeaseActive(
            { leaseExpiresAt: null, startedAt: new Date(now.getTime() - REFERENCE_EXTRACTION_LEASE_TTL_MS + 1000) },
            now,
        ),
        true,
    );
    assert.equal(
        isReferenceExtractionLeaseActive(
            { leaseExpiresAt: null, startedAt: new Date(now.getTime() - REFERENCE_EXTRACTION_LEASE_TTL_MS) },
            now,
        ),
        false,
    );
    assert.equal(
        isReferenceExtractionLeaseActive({ leaseExpiresAt: null, startedAt: null }, now),
        false,
    );
});

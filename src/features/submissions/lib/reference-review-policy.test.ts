import assert from "node:assert/strict";
import test from "node:test";
import {
    isCurrentVerifiedBlindingSnapshot,
    isReviewStageStatus,
    validateReferenceReviewInput,
} from "./reference-review-policy";

const validSnapshot = {
    status: "verified",
    versionId: 7,
    fileUrlSnapshot: "/uploads/blinded.pdf",
    fileSizeSnapshot: 4096,
    fileSha256: "a".repeat(64),
};

test("allows regex extraction only during pre-acceptance review statuses", () => {
    for (const status of ["submitted", "editorAssigned", "underReview", "revisionRequested"]) {
        assert.equal(isReviewStageStatus(status), true, status);
    }
    for (const status of ["accepted", "rejected", "published", "withdrawn"]) {
        assert.equal(isReviewStageStatus(status), false, status);
    }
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
});

test("accepts uncertain, unmatched and excluded decisions without inventing metadata", () => {
    for (const verificationStatus of ["uncertain", "unmatched", "excluded"] as const) {
        assert.equal(validateReferenceReviewInput({
            submissionId: 1, referenceId: 2, verificationStatus,
        }), null);
    }
});

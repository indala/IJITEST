import assert from "node:assert/strict";
import test from "node:test";
import {
    canManuallySettlePayment,
    canReviewerAccessAssignmentStatus,
    canReviewerAccessSubmissionFile,
    canTransitionPaymentStatus,
    isValidBankTransferReference,
} from "./payment-policy";

test("allows only the intended payment status transitions", () => {
    assert.equal(canTransitionPaymentStatus("pending", "paid"), true);
    assert.equal(canTransitionPaymentStatus("pending", "failed"), true);
    assert.equal(canTransitionPaymentStatus("paid", "verified"), true);

    for (const from of ["paid", "verified", "failed", "waived"] as const) {
        for (const to of ["pending", "paid", "verified", "failed", "waived"] as const) {
            if (from === "paid" && to === "verified") continue;
            assert.equal(canTransitionPaymentStatus(from, to), false, `${from} -> ${to}`);
        }
    }
    assert.equal(canTransitionPaymentStatus("pending", "verified"), false);
    assert.equal(canTransitionPaymentStatus("pending", "waived"), false);
});

test("validates optional bank transfer references without treating them as settlement", () => {
    assert.equal(isValidBankTransferReference(""), true);
    assert.equal(isValidBankTransferReference("UTR123456789"), true);
    assert.equal(isValidBankTransferReference("123456/ABC-789"), true);
    assert.equal(isValidBankTransferReference("12345"), false);
    assert.equal(isValidBankTransferReference("ABC 123456"), false);
    assert.equal(isValidBankTransferReference("x".repeat(101)), false);
});

test("reviewers cannot access payment evidence or unblinded manuscript files", () => {
    assert.equal(canReviewerAccessSubmissionFile("blindedManuscript"), true);
    assert.equal(canReviewerAccessSubmissionFile("pdfVersion"), false);
    assert.equal(canReviewerAccessSubmissionFile("reviewerPdf"), true);
    assert.equal(canReviewerAccessSubmissionFile("supplementary"), true);
    assert.equal(canReviewerAccessSubmissionFile("paymentProof"), false);
    assert.equal(canReviewerAccessSubmissionFile("mainManuscript"), false);
    assert.equal(canReviewerAccessSubmissionFile("copyrightForm"), false);
});

test("reviewer file access requires an accepted or completed assignment", () => {
    assert.equal(canReviewerAccessAssignmentStatus("assigned"), false);
    assert.equal(canReviewerAccessAssignmentStatus("declined"), false);
    assert.equal(canReviewerAccessAssignmentStatus("accepted"), true);
    assert.equal(canReviewerAccessAssignmentStatus("completed"), true);
});

test("manual settlement is limited to bank transfers and explicitly manual payments", () => {
    assert.equal(canManuallySettlePayment(null), true);
    assert.equal(canManuallySettlePayment("manual"), true);
    assert.equal(canManuallySettlePayment("bank_transfer"), true);
    assert.equal(canManuallySettlePayment("razorpay"), false);
    assert.equal(canManuallySettlePayment("paypal"), false);
});
import assert from "node:assert/strict";
import test from "node:test";
import {
    canAccessOwnPayment,
    canAssignReviewerWithVerifiedFiles,
    canIssuePaymentReceipt,
    canEditorAccessSubmissionFile,
    canManageFinance,
    canManuallySettlePayment,
    canReviewerAccessAssignment,
    canReviewerAccessAssignmentStatus,
    canReviewerAccessSubmissionFile,
    canReviewerAccessVerifiedFile,
    canReviewerDownloadVerifiedFileSet,
    canTransitionPaymentStatus,
    hasReviewerBlockedFileOverlap,
    isApcEligibleSubmissionStatus,
    isPaymentPortalEligibleSubmissionStatus,
    isValidBankTransferReference,
} from "./payment-policy";

test("allows only the intended payment status transitions", () => {
    assert.equal(canTransitionPaymentStatus("pending", "paid"), true);
    assert.equal(canTransitionPaymentStatus("pending", "failed"), true);
    assert.equal(canTransitionPaymentStatus("failed", "paid"), true);
    assert.equal(canTransitionPaymentStatus("paid", "verified"), true);

    for (const from of ["paid", "verified", "failed", "waived"] as const) {
        for (const to of ["pending", "paid", "verified", "failed", "waived"] as const) {
            if (from === "paid" && to === "verified") continue;
            if (from === "failed" && to === "paid") continue;
            assert.equal(canTransitionPaymentStatus(from, to), false, `${from} -> ${to}`);
        }
    }
    assert.equal(canTransitionPaymentStatus("pending", "verified"), false);
    assert.equal(canTransitionPaymentStatus("pending", "waived"), false);
});

test("APC invoice creation follows formal editorial acceptance", () => {
    assert.equal(isApcEligibleSubmissionStatus("submitted"), false);
    assert.equal(isApcEligibleSubmissionStatus("underReview"), false);
    assert.equal(isApcEligibleSubmissionStatus("revisionRequested"), false);
    assert.equal(isApcEligibleSubmissionStatus("rejected"), false);
    assert.equal(isApcEligibleSubmissionStatus("accepted"), true);
    assert.equal(isApcEligibleSubmissionStatus("published"), true);
    assert.equal(isApcEligibleSubmissionStatus("paymentPending"), false);
});

test("legacy paymentPending submissions can still access the payment portal", () => {
    assert.equal(isPaymentPortalEligibleSubmissionStatus("submitted"), false);
    assert.equal(isPaymentPortalEligibleSubmissionStatus("underReview"), false);
    assert.equal(isPaymentPortalEligibleSubmissionStatus("rejected"), false);
    assert.equal(isPaymentPortalEligibleSubmissionStatus("accepted"), true);
    assert.equal(isPaymentPortalEligibleSubmissionStatus("published"), true);
    assert.equal(isPaymentPortalEligibleSubmissionStatus("paymentPending"), true);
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
    assert.equal(canReviewerAccessSubmissionFile("blindedManuscript"), false);
    assert.equal(canReviewerAccessSubmissionFile("pdfVersion"), false);
    assert.equal(canReviewerAccessSubmissionFile("reviewerPdf"), true);
    assert.equal(canReviewerAccessSubmissionFile("supplementary"), true);
    assert.equal(canReviewerAccessSubmissionFile("paymentProof"), false);
    assert.equal(canReviewerAccessSubmissionFile("mainManuscript"), false);
    assert.equal(canReviewerAccessSubmissionFile("copyrightForm"), false);
});

test("reviewer file access requires an accepted assignment and an active deadline", () => {
    const now = new Date("2026-12-06T08:00:00.000Z");
    assert.equal(canReviewerAccessAssignmentStatus("assigned"), false);
    assert.equal(canReviewerAccessAssignmentStatus("declined"), false);
    assert.equal(canReviewerAccessAssignmentStatus("revoked"), false);
    assert.equal(canReviewerAccessAssignmentStatus("expired"), false);
    assert.equal(canReviewerAccessAssignmentStatus("completed"), false);
    assert.equal(canReviewerAccessAssignmentStatus("accepted"), true);
    assert.equal(canReviewerAccessAssignment("accepted", "2026-12-06", now), true);
    assert.equal(canReviewerAccessAssignment("accepted", "2026-12-05", now), false);
    assert.equal(canReviewerAccessAssignment("accepted", null, now), true);
    assert.equal(canReviewerAccessAssignment("completed", "2026-12-31", now), false);
    assert.equal(canReviewerAccessAssignment("revoked", "2026-12-31", now), false);
});

test("manual settlement is limited to bank transfers and explicitly manual payments", () => {
    assert.equal(canManuallySettlePayment(null), true);
    assert.equal(canManuallySettlePayment("manual"), true);
    assert.equal(canManuallySettlePayment("bank_transfer"), true);
    assert.equal(canManuallySettlePayment("razorpay"), false);
    assert.equal(canManuallySettlePayment("paypal"), false);
});

test("finance permissions are restricted to administrators", () => {
    assert.equal(canManageFinance("admin"), true);
    assert.equal(canManageFinance("editor"), false);
    assert.equal(canManageFinance("reviewer"), false);
    assert.equal(canManageFinance("author"), false);
});

test("editors may access editorial files but not payment evidence", () => {
    assert.equal(canEditorAccessSubmissionFile("mainManuscript"), true);
    assert.equal(canEditorAccessSubmissionFile("blindedManuscript"), true);
    assert.equal(canEditorAccessSubmissionFile("reviewerPdf"), true);
    assert.equal(canEditorAccessSubmissionFile("paymentProof"), false);
});


test("payment access is limited to admins and the corresponding author", () => {
    assert.equal(canAccessOwnPayment("author", "author-1", "author-1"), true);
    assert.equal(canAccessOwnPayment("author", "author-2", "author-1"), false);
    assert.equal(canAccessOwnPayment("editor", "author-1", "author-1"), true);
    assert.equal(canAccessOwnPayment("reviewer", "author-1", "author-1"), true);
    assert.equal(canAccessOwnPayment("reviewer", "reviewer-2", "author-1"), false);
    assert.equal(canAccessOwnPayment("admin", "admin-1", "author-1"), false);
});

test("only received payments qualify for a tax receipt", () => {
    assert.equal(canIssuePaymentReceipt("paid"), true);
    assert.equal(canIssuePaymentReceipt("verified"), true);
    assert.equal(canIssuePaymentReceipt("pending"), false);
    assert.equal(canIssuePaymentReceipt("failed"), false);
    assert.equal(canIssuePaymentReceipt("waived"), false);
});


test("reviewer files require a verified, hash-bound file snapshot", () => {
    assert.equal(canReviewerAccessVerifiedFile("reviewerPdf", "verified", true, true, true), true);
    assert.equal(canReviewerAccessVerifiedFile("supplementary", "verified", true, true, true), true);
    assert.equal(canReviewerAccessVerifiedFile("reviewerPdf", "pending", true, true, true), false);
    assert.equal(canReviewerAccessVerifiedFile("reviewerPdf", "rejected", true, true, true), false);
    assert.equal(canReviewerAccessVerifiedFile("reviewerPdf", "verified", false, true, true), false);
    assert.equal(canReviewerAccessVerifiedFile("reviewerPdf", "verified", true, false, true), false);
    assert.equal(canReviewerAccessVerifiedFile("reviewerPdf", "verified", true, true, false), false);
    assert.equal(canReviewerAccessVerifiedFile("blindedManuscript", "verified", true, true, true), false);
});


test("reviewer assignment requires current verified source, PDF, and supplements", () => {
    const verified = (fileType: "blindedManuscript" | "reviewerPdf" | "supplementary", sourceFileId: number | null = null) => ({
        fileType,
        fileUrl: `/api/files/${fileType}.pdf`,
        fileSize: 100,
        check: {
            status: "verified",
            fileUrlSnapshot: `/api/files/${fileType}.pdf`,
            fileSizeSnapshot: 100,
            fileSha256: "a".repeat(64),
            sourceFileId,
        },
    });
    const files = [verified("blindedManuscript"), verified("reviewerPdf", 10), verified("supplementary")];
    assert.equal(canAssignReviewerWithVerifiedFiles(files, 10), true);
    assert.equal(canAssignReviewerWithVerifiedFiles(files.slice(0, 2), 10), true);
    assert.equal(canAssignReviewerWithVerifiedFiles(files, 11), false);
    const sourceFile = files[0]!;
    const reviewerPdf = files[1]!;
    assert.equal(canAssignReviewerWithVerifiedFiles([sourceFile, { ...reviewerPdf, check: null }], 10), false);
    assert.equal(canAssignReviewerWithVerifiedFiles([sourceFile, { ...reviewerPdf, check: { ...reviewerPdf.check!, status: "rejected" } }], 10), false);
    assert.equal(canAssignReviewerWithVerifiedFiles([sourceFile, { ...reviewerPdf, check: { ...reviewerPdf.check!, fileUrlSnapshot: "/old.pdf" } }], 10), false);
    assert.equal(canAssignReviewerWithVerifiedFiles([sourceFile, reviewerPdf, { ...verified("supplementary"), check: null }], 10), false);
    assert.equal(canAssignReviewerWithVerifiedFiles([sourceFile, reviewerPdf, { ...verified("supplementary"), check: { ...verified("supplementary").check!, status: "rejected" } }], 10), false);
});

test("reviewer download integrity rejects hash mismatches, changed/empty files, rejected/missing checks, and unverified sources", () => {
    const validHash = "a".repeat(64);
    const otherHash = "b".repeat(64);
    const sourceCheck = {
        status: "verified",
        fileUrlSnapshot: "/api/files/submissions/blinded.pdf",
        fileSizeSnapshot: 2048,
        fileSha256: validHash,
    };
    const validReviewerPdfEntry = {
        fileType: "reviewerPdf" as const,
        fileUrl: "/api/files/submissions/reviewer.pdf",
        fileSize: 2048,
        check: {
            status: "verified",
            fileUrlSnapshot: "/api/files/submissions/reviewer.pdf",
            fileSizeSnapshot: 2048,
            fileSha256: validHash,
            sourceFileId: 10,
        },
        sourceFile: {
            id: 10,
            fileUrl: "/api/files/submissions/blinded.pdf",
            fileSize: 2048,
            check: sourceCheck,
        },
    };
    const validSupplementEntry = {
        fileType: "supplementary" as const,
        fileUrl: "/api/files/submissions/supp.zip",
        fileSize: 2048,
        check: {
            status: "verified",
            fileUrlSnapshot: "/api/files/submissions/supp.zip",
            fileSizeSnapshot: 2048,
            fileSha256: validHash,
            sourceFileId: null,
        },
    };

    // Happy paths: single file and multiple matching active files
    assert.equal(canReviewerDownloadVerifiedFileSet([validReviewerPdfEntry], 2048, validHash), true);
    assert.equal(canReviewerDownloadVerifiedFileSet([validSupplementEntry], 2048, validHash), true);
    assert.equal(canReviewerDownloadVerifiedFileSet([validReviewerPdfEntry, { ...validReviewerPdfEntry }], 2048, validHash), true);

    // Empty entries, empty bytes, hash mismatch, size mismatch
    assert.equal(canReviewerDownloadVerifiedFileSet([], 2048, validHash), false);
    assert.equal(canReviewerDownloadVerifiedFileSet([validReviewerPdfEntry], 0, validHash), false);
    assert.equal(canReviewerDownloadVerifiedFileSet([validReviewerPdfEntry], 2048, otherHash), false);
    assert.equal(canReviewerDownloadVerifiedFileSet([validReviewerPdfEntry], 1024, validHash), false);

    // Multi-file hash disagreement
    assert.equal(
        canReviewerDownloadVerifiedFileSet([
            validReviewerPdfEntry,
            { ...validReviewerPdfEntry, check: { ...validReviewerPdfEntry.check, fileSha256: otherHash } },
        ], 2048, validHash),
        false,
    );

    // Rejected file, missing verification record, changed URL/size snapshot
    assert.equal(canReviewerDownloadVerifiedFileSet([{ ...validReviewerPdfEntry, check: null }], 2048, validHash), false);
    assert.equal(
        canReviewerDownloadVerifiedFileSet([{ ...validReviewerPdfEntry, check: { ...validReviewerPdfEntry.check, status: "rejected" } }], 2048, validHash),
        false,
    );
    assert.equal(
        canReviewerDownloadVerifiedFileSet([{ ...validReviewerPdfEntry, fileUrl: "/api/files/submissions/new.pdf" }], 2048, validHash),
        false,
    );

    // Source blindedManuscript rejected, missing check, or mismatched sourceFileId
    assert.equal(
        canReviewerDownloadVerifiedFileSet([{
            ...validReviewerPdfEntry,
            sourceFile: { ...validReviewerPdfEntry.sourceFile, check: { ...sourceCheck, status: "rejected" } },
        }], 2048, validHash),
        false,
    );
    assert.equal(
        canReviewerDownloadVerifiedFileSet([{
            ...validReviewerPdfEntry,
            sourceFile: { ...validReviewerPdfEntry.sourceFile, check: null },
        }], 2048, validHash),
        false,
    );
    assert.equal(
        canReviewerDownloadVerifiedFileSet([{
            ...validReviewerPdfEntry,
            sourceFile: { ...validReviewerPdfEntry.sourceFile, id: 99 },
        }], 2048, validHash),
        false,
    );
});

test("reviewer file overlap detection blocks paths shared with private or unblinded files", () => {
    assert.equal(hasReviewerBlockedFileOverlap([{ fileType: "reviewerPdf" }, { fileType: "blindedManuscript" }]), false);
    assert.equal(hasReviewerBlockedFileOverlap([{ fileType: "supplementary" }]), false);
    assert.equal(hasReviewerBlockedFileOverlap([{ fileType: "reviewerPdf" }, { fileType: "mainManuscript" }]), true);
    assert.equal(hasReviewerBlockedFileOverlap([{ fileType: "reviewerPdf" }, { fileType: "paymentProof" }]), true);
    assert.equal(hasReviewerBlockedFileOverlap([{ fileType: "supplementary" }, { fileType: "copyrightForm" }]), true);
});

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import http from "node:http";
import test from "node:test";
import { hashSync } from "bcryptjs";
import { eq } from "drizzle-orm";
import {
    authAccounts,
    payments,
    reviewAssignments,
    submissionFileBlindingChecks,
    submissionFiles,
    submissions,
    submissionVersions,
    users,
    userProfiles,
} from "@/db/schema";
import { createTestDbPool, parseSafeTestDbUrl, resetAndMigrateTestDb } from "./gate-f-test-db";

const BASE_URL = process.env["GATE_F_APP_URL"] || "http://127.0.0.1:3100";
const STORAGE_SECRET = "gate-f-storage-secret";

async function startTestStorageServer(files: Map<string, Buffer>) {
    const server = http.createServer((req, res) => {
        if (req.headers["authorization"] !== `Bearer ${STORAGE_SECRET}`) {
            res.writeHead(401);
            res.end("Unauthorized");
            return;
        }
        const url = new URL(req.url || "/", "http://127.0.0.1:4199");
        if (url.pathname === "/storage/download") {
            const relPath = (url.searchParams.get("path") || "").replace(/^\/+/, "");
            const buf = files.get(relPath);
            if (!buf) {
                res.writeHead(404);
                res.end("Not Found");
                return;
            }
            res.writeHead(200, {
                "Content-Type": "application/pdf",
                "Content-Length": String(buf.length),
            });
            res.end(buf);
            return;
        }
        res.writeHead(404);
        res.end("Not Found");
    });

    await new Promise<void>((resolve) => server.listen(4199, "127.0.0.1", () => resolve()));
    return {
        close: () => new Promise<void>((resolve) => server.close(() => resolve())),
    };
}

async function signInAs(email: string, password: string): Promise<string> {
    const res = await fetch(`${BASE_URL}/api/auth/sign-in/email`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Origin": BASE_URL,
        },
        body: JSON.stringify({ email, password }),
    });
    assert.equal(res.status, 200, `Login failed for ${email}: HTTP ${res.status}`);
    const rawCookies = res.headers.getSetCookie();
    assert.ok(rawCookies.length > 0, `No session cookie returned for ${email}`);
    return rawCookies.map((c) => c.split(";")[0]).join("; ");
}

test("authenticated E2E HTTP & cross-role authorization matrix against live Next.js + MySQL", async () => {
    const config = parseSafeTestDbUrl();
    const { pool, db } = await createTestDbPool(config);

    const pdfBytes = (label: string) => Buffer.from(`%PDF-1.4\n% ${label}\n%%EOF\n`);
    const reviewerBytes = pdfBytes("verified-reviewer-copy");
    const blindedBytes = pdfBytes("verified-blinded-source");
    const suppBytes = pdfBytes("verified-supplementary");
    const mainBytes = pdfBytes("unblinded-main-manuscript");
    const paymentBytes = pdfBytes("confidential-payment-proof");
    const author2Bytes = pdfBytes("author2-private-manuscript");

    const storageMap = new Map<string, Buffer>([
        ["submissions/reviewer.pdf", reviewerBytes],
        ["submissions/blinded.pdf", blindedBytes],
        ["submissions/supp.pdf", suppBytes],
        ["submissions/main.pdf", mainBytes],
        ["submissions/payment.pdf", paymentBytes],
        ["submissions/author2_main.pdf", author2Bytes],
    ]);
    const storageServer = await startTestStorageServer(storageMap);

    try {
        await resetAndMigrateTestDb(pool, config);

        const testPass = "GateFTestPass!2026";
        const passHash = hashSync(testPass, 10);

        const testUsers = [
            { id: "gf-author-1", email: "gf-author1@test.local", role: "author" as const, name: "GF Author One" },
            { id: "gf-author-2", email: "gf-author2@test.local", role: "author" as const, name: "GF Author Two" },
            { id: "gf-reviewer-1", email: "gf-rev1@test.local", role: "reviewer" as const, name: "GF Reviewer One" },
            { id: "gf-reviewer-2", email: "gf-rev2@test.local", role: "reviewer" as const, name: "GF Reviewer Two" },
            { id: "gf-editor-1", email: "gf-editor1@test.local", role: "editor" as const, name: "GF Editor One" },
            { id: "gf-admin-1", email: "gf-admin1@test.local", role: "admin" as const, name: "GF Admin One" },
        ];

        await db.insert(users).values(
            testUsers.map((u) => ({
                id: u.id,
                email: u.email,
                role: u.role,
                isActive: true,
                isEmailVerified: true,
            })),
        );
        await db.insert(userProfiles).values(
            testUsers.map((u) => ({ userId: u.id, fullName: u.name })),
        );
        await db.insert(authAccounts).values(
            testUsers.map((u) => ({
                id: `acc-${u.id}`,
                accountId: u.id,
                providerId: "credential",
                userId: u.id,
                password: passHash,
            })),
        );

        // Submission 1 (Author 1, underReview, paid APC, Gate D verified, rev-1 accepted, rev-2 revoked)
        const [s1] = await db.insert(submissions).values({
            paperId: "IJITEST-GF-001",
            correspondingAuthorId: "gf-author-1",
            status: "underReview",
        });
        const sub1Id = s1.insertId;
        const [v1] = await db.insert(submissionVersions).values({
            submissionId: sub1Id,
            versionNumber: 1,
            title: "Gate F E2E Manuscript 1",
            abstract: "Testing cross-role boundaries.",
        });
        const v1Id = v1.insertId;

        const [fMain] = await db.insert(submissionFiles).values({
            versionId: v1Id,
            fileType: "mainManuscript",
            fileUrl: "/api/files/submissions/main.pdf",
            fileSize: mainBytes.length,
        });
        const [fBlinded] = await db.insert(submissionFiles).values({
            versionId: v1Id,
            fileType: "blindedManuscript",
            fileUrl: "/api/files/submissions/blinded.pdf",
            fileSize: blindedBytes.length,
        });
        const [fReviewer] = await db.insert(submissionFiles).values({
            versionId: v1Id,
            fileType: "reviewerPdf",
            fileUrl: "/api/files/submissions/reviewer.pdf",
            fileSize: reviewerBytes.length,
        });
        const [fSupp] = await db.insert(submissionFiles).values({
            versionId: v1Id,
            fileType: "supplementary",
            fileUrl: "/api/files/submissions/supp.pdf",
            fileSize: suppBytes.length,
        });
        await db.insert(submissionFiles).values({
            versionId: v1Id,
            fileType: "paymentProof",
            fileUrl: "/api/files/submissions/payment.pdf",
            fileSize: paymentBytes.length,
        });
        assert.ok(fMain.insertId > 0);

        const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");
        const checklist = {
            fileMetadataReviewed: true,
            authorIdentifiersRemoved: true,
            commentsAndTrackedChangesReviewed: true,
            visibleContentReviewed: true,
            supplementaryMaterialReviewed: true,
        };
        await db.insert(submissionFileBlindingChecks).values([
            {
                submissionFileId: fBlinded.insertId,
                versionId: v1Id,
                sourceFileId: null,
                fileUrlSnapshot: "/api/files/submissions/blinded.pdf",
                fileSizeSnapshot: blindedBytes.length,
                fileSha256: sha(blindedBytes),
                status: "verified",
                checklist,
                checkedBy: "gf-editor-1",
            },
            {
                submissionFileId: fReviewer.insertId,
                versionId: v1Id,
                sourceFileId: fBlinded.insertId,
                fileUrlSnapshot: "/api/files/submissions/reviewer.pdf",
                fileSizeSnapshot: reviewerBytes.length,
                fileSha256: sha(reviewerBytes),
                status: "verified",
                checklist,
                checkedBy: "gf-editor-1",
            },
            {
                submissionFileId: fSupp.insertId,
                versionId: v1Id,
                sourceFileId: null,
                fileUrlSnapshot: "/api/files/submissions/supp.pdf",
                fileSizeSnapshot: suppBytes.length,
                fileSha256: sha(suppBytes),
                status: "verified",
                checklist,
                checkedBy: "gf-editor-1",
            },
        ]);

        const futureDeadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await db.insert(reviewAssignments).values([
            {
                submissionId: sub1Id,
                reviewerId: "gf-reviewer-1",
                versionId: v1Id,
                assignedBy: "gf-editor-1",
                reviewRound: 1,
                status: "accepted",
                deadline: futureDeadline,
            },
            {
                submissionId: sub1Id,
                reviewerId: "gf-reviewer-2",
                versionId: v1Id,
                assignedBy: "gf-editor-1",
                reviewRound: 1,
                status: "revoked",
                deadline: futureDeadline,
            },
        ]);
        await db.insert(payments).values({
            submissionId: sub1Id,
            amount: "1500.00",
            currency: "INR",
            status: "paid",
            paidAt: new Date(),
        });

        // Submission 2 (Author 2, accepted, waived)
        const [s2] = await db.insert(submissions).values({
            paperId: "IJITEST-GF-002",
            correspondingAuthorId: "gf-author-2",
            status: "accepted",
        });
        const sub2Id = s2.insertId;
        const [v2] = await db.insert(submissionVersions).values({
            submissionId: sub2Id,
            versionNumber: 1,
            title: "Gate F E2E Manuscript 2",
            abstract: "Waived manuscript.",
        });
        await db.insert(submissionFiles).values({
            versionId: v2.insertId,
            fileType: "mainManuscript",
            fileUrl: "/api/files/submissions/author2_main.pdf",
            fileSize: author2Bytes.length,
        });
        await db.insert(payments).values({
            submissionId: sub2Id,
            amount: "0.00",
            currency: "INR",
            status: "waived",
        });

        // Authenticate all 4 roles (+ author-2 + revoked reviewer-2)
        const [author1Cookie, author2Cookie, rev1Cookie, rev2Cookie, editorCookie, adminCookie] = await Promise.all([
            signInAs("gf-author1@test.local", testPass),
            signInAs("gf-author2@test.local", testPass),
            signInAs("gf-rev1@test.local", testPass),
            signInAs("gf-rev2@test.local", testPass),
            signInAs("gf-editor1@test.local", testPass),
            signInAs("gf-admin1@test.local", testPass),
        ]);

        const req = (path: string, cookie?: string) =>
            fetch(`${BASE_URL}${path}`, {
                headers: cookie ? { Cookie: cookie } : {},
                redirect: "manual",
            });

        // Unauthenticated requests are rejected
        assert.equal((await req("/api/files/submissions/reviewer.pdf")).status, 401);
        assert.equal((await req(`/api/payments/invoice/${sub1Id}`)).status, 401);

        // Author 1: own submission & invoice allowed; Author 2's private file & invoice denied
        assert.equal((await req("/api/files/submissions/main.pdf", author1Cookie)).status, 200);
        assert.equal((await req(`/api/payments/invoice/${sub1Id}`, author1Cookie)).status, 200);
        assert.equal((await req("/api/files/submissions/author2_main.pdf", author1Cookie)).status, 403);
        assert.equal((await req(`/api/payments/invoice/${sub2Id}`, author1Cookie)).status, 403);
        assert.equal((await req("/author", author1Cookie)).status, 200);

        // Author 2: waived payment has no tax receipt
        assert.equal((await req("/api/files/submissions/author2_main.pdf", author2Cookie)).status, 200);
        assert.notEqual((await req(`/api/payments/invoice/${sub2Id}`, author2Cookie)).status, 200);

        // Reviewer 1: verified reviewerPdf & supplementary allowed; main, blinded, paymentProof, invoice denied
        assert.equal((await req("/api/files/submissions/reviewer.pdf", rev1Cookie)).status, 200);
        assert.equal((await req("/api/files/submissions/supp.pdf", rev1Cookie)).status, 200);
        assert.equal((await req("/api/files/submissions/main.pdf", rev1Cookie)).status, 403);
        assert.equal((await req("/api/files/submissions/blinded.pdf", rev1Cookie)).status, 403);
        assert.equal((await req("/api/files/submissions/payment.pdf", rev1Cookie)).status, 403);
        assert.equal((await req(`/api/payments/invoice/${sub1Id}`, rev1Cookie)).status, 403);
        assert.equal((await req("/reviewer/reviews", rev1Cookie)).status, 200);

        // Tamper check: mutate stored bytes -> SHA-256 mismatch -> 403
        storageMap.set("submissions/reviewer.pdf", pdfBytes("tampered-bytes-different-length"));
        assert.equal((await req("/api/files/submissions/reviewer.pdf", rev1Cookie)).status, 403);
        storageMap.set("submissions/reviewer.pdf", reviewerBytes);

        // Gate D invalidation: reject blindedManuscript source -> reviewerPdf returns 403
        await db.update(submissionFileBlindingChecks)
            .set({ status: "rejected" })
            .where(eq(submissionFileBlindingChecks.submissionFileId, fBlinded.insertId));
        assert.equal((await req("/api/files/submissions/reviewer.pdf", rev1Cookie)).status, 403);
        await db.update(submissionFileBlindingChecks)
            .set({ status: "verified" })
            .where(eq(submissionFileBlindingChecks.submissionFileId, fBlinded.insertId));
        assert.equal((await req("/api/files/submissions/reviewer.pdf", rev1Cookie)).status, 200);

        // Reviewer 2 (revoked): denied
        assert.equal((await req("/api/files/submissions/reviewer.pdf", rev2Cookie)).status, 403);

        // Editor 1: editorial files allowed; paymentProof & invoice denied
        assert.equal((await req("/api/files/submissions/main.pdf", editorCookie)).status, 200);
        assert.equal((await req("/api/files/submissions/reviewer.pdf", editorCookie)).status, 200);
        assert.equal((await req("/api/files/submissions/payment.pdf", editorCookie)).status, 403);
        assert.equal((await req(`/api/payments/invoice/${sub1Id}`, editorCookie)).status, 403);
        assert.equal((await req("/editor", editorCookie)).status, 200);

        // Admin 1: full access including paymentProof and paid invoice; waived invoice still rejected
        assert.equal((await req("/api/files/submissions/payment.pdf", adminCookie)).status, 200);
        assert.equal((await req(`/api/payments/invoice/${sub1Id}`, adminCookie)).status, 200);
        assert.notEqual((await req(`/api/payments/invoice/${sub2Id}`, adminCookie)).status, 200);
        assert.equal((await req("/admin/payments", adminCookie)).status, 200);
    } finally {
        await storageServer.close();
        await pool.end();
    }
});

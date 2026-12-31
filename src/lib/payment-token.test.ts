import test from "node:test";
import assert from "node:assert/strict";
import {
    EMAIL_PAYMENT_TOKEN_TTL_SECONDS,
    generatePaymentToken,
    verifyPaymentTokenSignature,
} from "./payment-token-crypto";

const SECRET = "test-payment-token-secret-32-bytes-minimum";

test("payment token requires a dedicated strong secret", () => {
    const previous = process.env["PAYMENT_TOKEN_SECRET"];
    try {
        delete process.env["PAYMENT_TOKEN_SECRET"];
        assert.throws(() => generatePaymentToken("IJITEST-2026-001", "author@example.com"), /PAYMENT_TOKEN_SECRET/);
        process.env["PAYMENT_TOKEN_SECRET"] = "short";
        assert.throws(() => generatePaymentToken("IJITEST-2026-001", "author@example.com"), /at least 32 bytes/);
    } finally {
        if (previous === undefined) delete process.env["PAYMENT_TOKEN_SECRET"];
        else process.env["PAYMENT_TOKEN_SECRET"] = previous;
    }
});

test("payment token is bound to manuscript and corresponding author", () => {
    const previous = process.env["PAYMENT_TOKEN_SECRET"];
    process.env["PAYMENT_TOKEN_SECRET"] = SECRET;
    try {
        const token = generatePaymentToken("IJITEST-2026-001", "Author@Example.com");
        assert.equal(verifyPaymentTokenSignature("ijitest-2026-001", "author@example.com", token), true);
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-002", "author@example.com", token), false);
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "other@example.com", token), false);
    } finally {
        if (previous === undefined) delete process.env["PAYMENT_TOKEN_SECRET"];
        else process.env["PAYMENT_TOKEN_SECRET"] = previous;
    }
});

test("payment token rejects tampering and malformed tokens", () => {
    const previous = process.env["PAYMENT_TOKEN_SECRET"];
    process.env["PAYMENT_TOKEN_SECRET"] = SECRET;
    try {
        const token = generatePaymentToken("IJITEST-2026-001", "author@example.com");
        const [expiresAt, nonce, signature] = token.split(".");
        assert.ok(signature);
        const changed = [expiresAt, nonce, (signature.startsWith("A") ? "B" : "A") + signature.slice(1)].join(".");
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "author@example.com", changed), false);
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "author@example.com", "bad"), false);
    } finally {
        if (previous === undefined) delete process.env["PAYMENT_TOKEN_SECRET"];
        else process.env["PAYMENT_TOKEN_SECRET"] = previous;
    }
});

test("payment token expires after its configured lifetime", () => {
    const previousSecret = process.env["PAYMENT_TOKEN_SECRET"];
    const originalNow = Date.now;
    process.env["PAYMENT_TOKEN_SECRET"] = SECRET;
    let now = 1_900_000_000_000;
    Date.now = () => now;
    try {
        const token = generatePaymentToken("IJITEST-2026-001", "author@example.com");
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "author@example.com", token), true);
        now += 31 * 60 * 1000;
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "author@example.com", token), false);
    } finally {
        Date.now = originalNow;
        if (previousSecret === undefined) delete process.env["PAYMENT_TOKEN_SECRET"];
        else process.env["PAYMENT_TOKEN_SECRET"] = previousSecret;
    }
});

test("email payment token remains valid for 7 days and expires after", () => {
    const previousSecret = process.env["PAYMENT_TOKEN_SECRET"];
    const originalNow = Date.now;
    process.env["PAYMENT_TOKEN_SECRET"] = SECRET;
    let now = 1_900_000_000_000;
    Date.now = () => now;
    try {
        const token = generatePaymentToken("IJITEST-2026-001", "author@example.com", EMAIL_PAYMENT_TOKEN_TTL_SECONDS);
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "author@example.com", token), true);
        now += 3 * 24 * 60 * 60 * 1000;
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "author@example.com", token), true);
        now += 5 * 24 * 60 * 60 * 1000;
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "author@example.com", token), false);
    } finally {
        Date.now = originalNow;
        if (previousSecret === undefined) delete process.env["PAYMENT_TOKEN_SECRET"];
        else process.env["PAYMENT_TOKEN_SECRET"] = previousSecret;
    }
});

test("payment token is invalidated when the dedicated secret rotates", () => {
    const previous = process.env["PAYMENT_TOKEN_SECRET"];
    try {
        process.env["PAYMENT_TOKEN_SECRET"] = SECRET;
        const token = generatePaymentToken("IJITEST-2026-001", "author@example.com");
        process.env["PAYMENT_TOKEN_SECRET"] = SECRET + "-rotated";
        assert.equal(verifyPaymentTokenSignature("IJITEST-2026-001", "author@example.com", token), false);
    } finally {
        if (previous === undefined) delete process.env["PAYMENT_TOKEN_SECRET"];
        else process.env["PAYMENT_TOKEN_SECRET"] = previous;
    }
});

import assert from "node:assert/strict";
import test from "node:test";
import {
    buildTrackingIdentifier,
    generateTrackingCode,
    hashTrackingCode,
    normalizePaperId,
    normalizeTrackingEmail,
    timingSafeEqualHex,
} from "./tracking-code";

test("normalizes paperId and email casing/whitespace consistently for rate limiting and identifiers", () => {
    assert.equal(normalizePaperId(" ijitest-2026-001 "), "IJITEST-2026-001");
    assert.equal(normalizeTrackingEmail(" Author@Example.COM "), "author@example.com");
    assert.equal(
        buildTrackingIdentifier("ijitest-2026-001", "Author@Example.COM"),
        buildTrackingIdentifier(" IJITEST-2026-001 ", "author@example.com"),
    );
    assert.notEqual(
        buildTrackingIdentifier("IJITEST-2026-001", "author@example.com", "tracking"),
        buildTrackingIdentifier("IJITEST-2026-001", "author@example.com", "payment"),
    );
    assert.notEqual(
        buildTrackingIdentifier("IJITEST-2026-001", "author@example.com", "revision"),
        buildTrackingIdentifier("IJITEST-2026-001", "author@example.com", "final"),
    );
    assert.notEqual(
        buildTrackingIdentifier("IJITEST-2026-001", "author@example.com", "revision"),
        buildTrackingIdentifier("IJITEST-2026-001", "author@example.com", "tracking"),
    );
});

test("verification code hashes are bound to the manuscript + email identifier", () => {
    const code = generateTrackingCode();
    assert.match(code, /^\d{6}$/);

    const id1 = buildTrackingIdentifier("IJITEST-2026-001", "author@example.com");
    const id2 = buildTrackingIdentifier("IJITEST-2026-002", "author@example.com");

    const h1 = hashTrackingCode(code, id1);
    const h2 = hashTrackingCode(code, id2);

    assert.equal(timingSafeEqualHex(h1, hashTrackingCode(code, id1)), true);
    assert.equal(timingSafeEqualHex(h1, h2), false);
    assert.equal(timingSafeEqualHex(h1, hashTrackingCode("000000", id1)), false);
});

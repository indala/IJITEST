import assert from "node:assert/strict";
import test from "node:test";
import { getArticleCanonicalUrl, tryGetArticleCanonicalUrl } from "./article-url";

test("builds the permanent archive canonical URL", () => {
    assert.equal(
        getArticleCanonicalUrl("https://ijitest.org", "IJITEST-2026-001", 1, 2),
        "https://ijitest.org/archives/volume1/issue2/IJITEST-2026-001",
    );
});

test("normalizes base URLs without protocol and with trailing slashes", () => {
    assert.equal(
        getArticleCanonicalUrl("ijitest.org///", "IJITEST-2026-001", 1, 1),
        "https://ijitest.org/archives/volume1/issue1/IJITEST-2026-001",
    );
    assert.equal(
        getArticleCanonicalUrl("https://ijitest.org/", "IJITEST-2026-001", "2", "3"),
        "https://ijitest.org/archives/volume2/issue3/IJITEST-2026-001",
    );
});

test("normalizes paper ID casing to uppercase", () => {
    assert.equal(
        getArticleCanonicalUrl("https://ijitest.org", "  ijitest-2026-007 ", 1, 1),
        "https://ijitest.org/archives/volume1/issue1/IJITEST-2026-007",
    );
});

test("throws when volume or issue coordinates are missing", () => {
    assert.throws(
        () => getArticleCanonicalUrl("https://ijitest.org", "IJITEST-2026-001", null, 1),
        /volume and issue numbers are required/,
    );
    assert.throws(
        () => getArticleCanonicalUrl("https://ijitest.org", "IJITEST-2026-001", 1, undefined),
        /volume and issue numbers are required/,
    );
    assert.throws(
        () => getArticleCanonicalUrl("https://ijitest.org", "IJITEST-2026-001", "", 1),
        /volume and issue numbers are required/,
    );
});

test("tryGetArticleCanonicalUrl returns null when coordinates are missing", () => {
    assert.equal(
        tryGetArticleCanonicalUrl("https://ijitest.org", "IJITEST-2026-001", null, 1),
        null,
    );
    assert.equal(
        tryGetArticleCanonicalUrl("https://ijitest.org", "IJITEST-2026-001", 1, null),
        null,
    );
    assert.equal(
        tryGetArticleCanonicalUrl("https://ijitest.org", "ijitest-2026-001", 1, 1),
        "https://ijitest.org/archives/volume1/issue1/IJITEST-2026-001",
    );
});

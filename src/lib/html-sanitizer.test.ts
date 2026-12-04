import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeAnnouncementHtml, sanitizeEmailHtml } from "./html-sanitizer";
import { announcementContentToHtml } from "./announcement-content";

test("announcement HTML sanitization", async (t) => {
    await t.test("removes nested HTML comment sequences and script payloads", () => {
        const result = sanitizeAnnouncementHtml(
            "<p>Visible</p><!<!----><script>alert(1)</script><!-- --!><p>Still visible</p>",
        );
        assert.ok(result.includes("Visible"));
        assert.ok(result.includes("Still visible"));
        assert.doesNotMatch(result, /<script|alert\(1\)|<!--|--!>/i);
    });

    await t.test("removes event handlers and unsafe link schemes", () => {
        const result = sanitizeAnnouncementHtml(
            '<p onclick="alert(1)">Text <a href="javascript:alert(1)">bad link</a></p>',
        );
        assert.doesNotMatch(result, /onclick|javascript:/i);
        assert.ok(result.includes("Text"));
    });

    await t.test("preserves supported formatting and safe links", () => {
        const result = sanitizeAnnouncementHtml(
            '<div><strong>Notice</strong> <a href="https://ijitest.org">Journal</a></div>',
        );
        assert.ok(result.includes("<p>"));
        assert.ok(result.includes("<strong>Notice</strong>"));
        assert.ok(result.includes('href="https://ijitest.org"'));
    });

    await t.test("escapes tag-like text in markdown input", () => {
        const result = announcementContentToHtml("Literal <script text");
        assert.ok(result.includes("&lt;script"));
        assert.doesNotMatch(result, /<script/i);
    });
});

test("email HTML sanitization", () => {
    const result = sanitizeEmailHtml(
        '<html><body><p style="color: #123456; background-color: url(javascript:alert(1))">Safe</p><img src="https://ijitest.org/logo.png" onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">Bad</a></body></html>',
    );
    assert.ok(result.includes('style="color:#123456"') || result.includes('style="color: #123456"'));
    assert.ok(result.includes('src="https://ijitest.org/logo.png"'));
    assert.doesNotMatch(result, /onerror|<script|javascript:|url\(/i);
});

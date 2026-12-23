import assert from "node:assert/strict";
import test from "node:test";
import type { PublishedPaperUI } from "@/db/types";
import { generateCrossRefXml } from "./crossref-generator";

function paper(overrides: Partial<PublishedPaperUI> = {}): PublishedPaperUI {
    return {
        paperId: "IJITEST-2026-001",
        title: "A test paper",
        doi: "10.68139/ijitest.2026.001",
        authorName: "Ada Lovelace",
        abstract: "Test abstract",
        coAuthors: [],
        issueDatePublished: "2026-03-26",
        publicationYear: 2026,
        volumeNumber: 1,
        issueNumber: 1,
        ...overrides,
    } as PublishedPaperUI;
}

test("uses the issue publication date rather than the export date", () => {
    const xml = generateCrossRefXml({
        settings: {},
        papers: [paper()],
    });

    assert.match(xml, /<journal_issue>[\s\S]*?<publication_date media_type="online">\s*<month>03<\/month>\s*<year>2026<\/year>/);
    assert.match(xml, /<publication_date media_type="online">\s*<month>03<\/month>\s*<day>26<\/day>\s*<year>2026<\/year>/);
});

test("requires a real issue publication date instead of inventing one", () => {
    assert.throws(
        () => generateCrossRefXml({
            settings: {},
            papers: [paper({ issueDatePublished: null })],
        }),
        /valid issue publication date is required/
    );
});

test("includes citation_list from the approved production reference snapshot", () => {
    const citation = {
        id: 7,
        productionId: 3,
        productionVersionId: 11,
        sourceSubmissionVersionId: 5,
        sourceRunId: 9,
        sourceReferenceId: 12,
        referenceOrder: 1,
        rawText: "A. Researcher. A test citation. Test Journal. 2024;2:1-10. doi:10.1234/example.",
        title: "A test citation",
        authors: [{ fullName: "Ada Researcher", firstName: "Ada", middleName: null, lastName: "Researcher" }],
        year: 2024,
        journalOrConference: "Test Journal",
        publisher: null,
        volume: "2",
        issue: "1",
        pages: "1-10",
        doi: "10.1234/example",
        normalizedDoi: "10.1234/example",
        isbn: null,
        issn: "1234-5678",
        url: null,
        snapshotStatus: "approved_for_publication",
        verifiedByUserId: "editor",
        verifiedAt: new Date("2026-12-01T00:00:00Z"),
        frozenByUserId: "editor",
        frozenAt: new Date("2026-12-01T00:00:00Z"),
        approvedByUserId: "editor",
        approvedAt: new Date("2026-12-02T00:00:00Z"),
    } as never;

    const xml = generateCrossRefXml({
        settings: {},
        papers: [paper()],
        citationsByPaperId: new Map([["IJITEST-2026-001", [citation]]]),
    });

    assert.match(xml, /<citation_list>/);
    assert.match(xml, /<citation key="IJITEST-2026-001-ref-1">/);
    assert.match(xml, /<author>Researcher<\/author>/);
    assert.match(xml, /<cYear>2024<\/cYear>/);
    assert.match(xml, /<journal_title>Test Journal<\/journal_title>/);
    assert.match(xml, /<doi>10\.1234\/example<\/doi>/);
});

test("includes Crossref best-practice Version of Record (VOR) and valid crawler resources", () => {
    const xml = generateCrossRefXml({
        settings: {},
        papers: [paper({ pdfUrl: "/api/files/publications/paper_001.pdf" })],
    });

    assert.match(xml, /<resource content_version="vor">https:\/\/ijitest\.org\/archives\/volume1\/issue1\/IJITEST-2026-001<\/resource>/);
    assert.match(xml, /<ai:license_ref applies_to="vor">https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/<\/ai:license_ref>/);
    assert.match(xml, /<item crawler="iParadigms">\s*<resource>https:\/\/ijitest\.org\/api\/files\/publications\/paper_001\.pdf<\/resource>\s*<\/item>/);
    assert.doesNotMatch(xml, /crawler="similarity-check"/);
});

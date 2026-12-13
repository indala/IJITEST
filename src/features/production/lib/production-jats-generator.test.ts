import assert from "node:assert/strict";
import test from "node:test";
import type { ProductionAsset, ProductionReferenceSnapshot, ProductionSection } from "@/db/types";
import { DEFAULT_JOURNAL_SETTINGS } from "@/db/settings-defaults";
import { generateProductionJatsXml } from "./production-jats-generator";

function section(overrides: Partial<ProductionSection> = {}): ProductionSection {
    return {
        id: 1,
        productionId: 10,
        parentSectionId: null,
        sectionOrder: 1,
        sectionType: "section",
        title: "Introduction",
        structuredContent: {
            version: 1,
            blocks: [{ id: "b1", type: "paragraph", text: "A & B < C." }],
        },
        createdAt: new Date("2026-12-01T00:00:00Z"),
        updatedAt: new Date("2026-12-01T00:00:00Z"),
        ...overrides,
    } as ProductionSection;
}

function input(overrides: Record<string, unknown> = {}) {
    return {
        schemaVersion: "1.3",
        settings: DEFAULT_JOURNAL_SETTINGS,
        metadataSnapshot: {
            paperId: "IJITEST-2026-001",
            title: "A Structured Article",
            subtitle: "A production snapshot",
            abstract: "First paragraph.\n\nSecond paragraph.",
            articleType: "Original Research",
            language: "English",
            keywords: "JATS, publishing; XML",
            authors: [{
                id: 1,
                name: "A. Researcher",
                email: "author@example.org",
                institution: "Example University",
                orcidId: "0000-0002-1825-0097",
                isCorresponding: true,
                orderIndex: 1,
            }],
            publicationSummary: {
                doi: "10.68139/example.1",
                volumeNumber: 1,
                issueNumber: 1,
                startPage: 1,
                endPage: 10,
                issueYear: 2026,
                issueDatePublished: new Date("2026-12-01T00:00:00Z"),
                publishedAt: null,
                licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
                copyrightHolder: "Felix Academic Publications",
                copyrightYear: 2026,
            },
            sections: [section()],
            assets: [],
            fundingInformation: "Supported by Research Fund X.",
            ethicsStatement: null,
            conflictOfInterest: null,
            dataAvailability: "Data are available on request.",
            ...overrides,
        },
        references: [{
            id: 1,
            productionId: 10,
            productionVersionId: 100,
            sourceSubmissionVersionId: 5,
            sourceRunId: 20,
            sourceReferenceId: 30,
            referenceOrder: 1,
            rawText: "A. Researcher. A reference. 2024.",
            title: "A reference",
            authors: [],
            year: 2024,
            journalOrConference: "Test Journal",
            publisher: null,
            volume: "2",
            issue: "1",
            pages: "1-10",
            doi: "10.1234/example",
            normalizedDoi: "10.1234/example",
            isbn: null,
            issn: null,
            url: null,
            snapshotStatus: "frozen_for_revision",
            verifiedByUserId: "editor",
            verifiedAt: new Date("2026-12-01T00:00:00Z"),
            frozenByUserId: "editor",
            frozenAt: new Date("2026-12-01T00:00:00Z"),
            approvedByUserId: null,
            approvedAt: null,
        } as ProductionReferenceSnapshot],
    };
}

test("generates JATS 1.3 from immutable metadata, sections and reference snapshots", () => {
    const xml = generateProductionJatsXml(input());

    assert.match(xml, /<article dtd-version="1\.3" article-type="research-article" xml:lang="en"/);
    assert.match(xml, /<article-id pub-id-type="publisher-id">IJITEST-2026-001<\/article-id>/);
    assert.match(xml, /<article-id pub-id-type="doi">10\.68139\/example\.1<\/article-id>/);
    assert.match(xml, /A\. Researcher/);
    assert.match(xml, /<aff id="aff-1"><institution>Example University<\/institution><\/aff>/);
    assert.match(xml, /A &amp; B &lt; C\./);
    assert.match(xml, /<ref id="ref-1"><label>1<\/label><mixed-citation publication-type="journal">/);
    assert.ok(xml.includes('<pub-id pub-id-type="doi">10.1234/example</pub-id>'));
    assert.match(xml, /<sec sec-type="funding">/);
    assert.match(xml, /<sec sec-type="data-availability">/);
    assert.match(xml, /<self-uri content-type="html" xlink:href="https:\/\/ijitest\.org\/archives\/volume1\/issue1\/IJITEST-2026-001"\/>/);
    assert.doesNotMatch(xml, /<!DOCTYPE/);
});

test("renders nested sections and structured tables", () => {
    const child = section({
        id: 2,
        parentSectionId: 1,
        sectionOrder: 1,
        title: "Methods",
        structuredContent: {
            version: 1,
            blocks: [{ id: "list", type: "list", ordered: true, items: ["First", "Second"] }],
        },
    });
    const table = {
        id: 5,
        productionId: 10,
        assetType: "table",
        originalFileId: null,
        generatedFilePath: null,
        assetOrder: 1,
        label: "Table 1",
        caption: "Summary values",
        accessibilityDescription: null,
        tableData: { headers: ["Name", "Value"], rows: [["A", "1"]] },
        checksum: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        sourceFile: null,
    } as unknown as ProductionAsset & { sourceFile: null };
    const figure = {
        id: 6,
        productionId: 10,
        assetType: "figure",
        originalFileId: 6,
        generatedFilePath: null,
        assetOrder: 2,
        label: "Figure 1",
        caption: "A chart",
        accessibilityDescription: "A chart with a rising trend",
        tableData: null,
        checksum: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        sourceFile: { fileUrl: "uploads/chart.png", originalName: "chart.png", contentSha256: null },
    } as unknown as ProductionAsset & { sourceFile: { fileUrl: string; originalName: string; contentSha256: null } };
    const supplementary = {
        ...figure,
        id: 7,
        assetType: "supplementary",
        assetOrder: 3,
        label: "Supplementary dataset",
        sourceFile: { fileUrl: "uploads/data.csv", originalName: "data.csv", contentSha256: null },
    } as unknown as ProductionAsset & { sourceFile: { fileUrl: string; originalName: string; contentSha256: null } };

    const xml = generateProductionJatsXml(input({ sections: [section(), child], assets: [table, figure, supplementary] }));
    assert.match(xml, /<sec id="sec-1">[\s\S]*<sec id="sec-2">/);
    assert.match(xml, /<list list-type="order">/);
    assert.match(xml, /<table-wrap id="table-5">/);
    assert.match(xml, /<th>Name<\/th>/);
    assert.match(xml, /<td>1<\/td>/);
    assert.match(xml, /<alt-text>A chart with a rising trend<\/alt-text>/);
    assert.match(xml, /<supplementary-material id="supp-7"/);
});

test("rejects missing authoritative content and malformed table dimensions", () => {
    assert.throws(() => generateProductionJatsXml(input({ sections: [] })), /at least one structured article section/);

    const invalidTable = {
        id: 8,
        productionId: 10,
        assetType: "table",
        originalFileId: null,
        generatedFilePath: null,
        assetOrder: 1,
        label: "Table 1",
        caption: null,
        accessibilityDescription: null,
        tableData: { headers: ["A", "B"], rows: [["only one"]] },
        checksum: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        sourceFile: null,
    } as unknown as ProductionAsset & { sourceFile: null };
    assert.throws(() => generateProductionJatsXml(input({ assets: [invalidTable] })), /matching column counts/);
});

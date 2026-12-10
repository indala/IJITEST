import assert from "node:assert/strict";
import test from "node:test";
import type { PublishedPaperUI } from "@/db/types";
import {
    renderOaiJatsRecord,
    renderOaiListMetadataFormats,
    type OaiRepositoryConfig,
} from "./oai-pmh";

const config: OaiRepositoryConfig = {
    repositoryName: "IJITEST",
    baseURL: "https://ijitest.org/api/oai",
    protocolVersion: "2.0",
    adminEmail: "editor@ijitest.org",
    earliestDatestamp: "2026-01-01",
    deletedRecord: "no",
    granularity: "YYYY-MM-DDThh:mm:ssZ",
    repositoryIdentifier: "ijitest.org",
};

const paper = {
    id: 1,
    paperId: "IJITEST-2026-001",
    updatedAt: new Date("2026-12-01T00:00:00Z"),
    publishedAt: new Date("2026-12-01T00:00:00Z"),
    volumeNumber: 1,
    issueNumber: 1,
} as PublishedPaperUI;

test("advertises JATS 1.3 Publishing schema rather than legacy JATS 0.4", () => {
    const xml = renderOaiListMetadataFormats();
    assert.match(xml, /<metadataPrefix>jats<\/metadataPrefix>/);
    assert.match(xml, /JATS-journalpublishing1-3\.xsd/);
    assert.match(xml, /publishing\/1\.3\//);
    assert.doesNotMatch(xml, /publishing\/0\.4/);
});

test("embeds the approved no-namespace JATS artifact without injecting an obsolete JATS namespace", () => {
    const approvedXml = `<?xml version="1.0" encoding="UTF-8"?>
<article xmlns:xlink="http://www.w3.org/1999/xlink" dtd-version="1.3">
  <front><journal-meta/><article-meta/></front>
  <body><sec><title>Approved</title></sec></body>
</article>`;
    const xml = renderOaiJatsRecord(paper, {}, config, approvedXml);

    assert.match(xml, /<article xmlns="" xmlns:xlink="http:\/\/www\.w3\.org\/1999\/xlink"/);
    assert.match(xml, /<title>Approved<\/title>/);
    assert.doesNotMatch(xml, /jats\.nlm\.nih\.gov\/publishing\/1\.1/);
});

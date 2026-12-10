# Phase 2, Task 1 — Article Production & JATS Publishing Architecture Audit

**Date:** 9 December 2026  
**Scope:** Read-only architecture and existing-code audit across `IJITEST` and `storage-service` (both on `dev`).  
**Constraint Notice:** No application code, schemas, migrations, or dependencies were modified during this audit. All "Proposed" sections below are design proposals requiring explicit approval before implementation.

---

## 1. Repository & Phase 1 Closeout Verification

- **IJITEST (`e:\mohan\lab\IJITEST`)**:
  - Branch: `dev`
  - `HEAD`: `55a5a819302200319c6c12fcffb438b8ae4fb90c` (`test(references): add editorial safeguards and server-action regression suite`)
  - Working tree: Uncommitted Phase 1 stale pending-run recovery changes (`M drizzle/meta/_journal.json`, `M src/actions/references.ts`, `M src/db/schema.ts`, `M src/features/submissions/lib/reference-extraction-service.ts`, `M src/features/submissions/lib/reference-extraction-service.test.ts`, `M src/features/submissions/lib/reference-review-policy.ts`, `M src/features/submissions/lib/reference-review-policy.test.ts`, `?? drizzle/0018_reference_extraction_lease.sql`, plus updated `.task-summaries/task-3-reference-server-action-tests.md`).
- **storage-service (`e:\mohan\lab\storage-service`)**:
  - Branch: `dev`
  - `HEAD`: `58695bf9a048417bbed839b678c75e4e6ebef940` (`feat(process): harden multi-column PDF reference extraction and parser tests`)
  - Working tree: Clean.

---

## 2. Existing Architecture Diagram (Verified Current State)

```text
+-------------------------------------------------------------------------+
| IJITEST (Next.js 16.5.0 + Drizzle ORM + MySQL)                          |
|                                                                         |
|  Submission & Review:                                                   |
|   submissions -> submission_versions -> submission_files                |
|   submission_authors / submission_file_blinding_checks                  |
|   reference_extraction_runs -> submission_references (unverified/       |
|                                  confirmed/uncertain/unmatched)         |
|                                                                         |
|  Publication & Metadata (Current):                                      |
|   assignPaperToIssue() -> volumes_issues + publications                 |
|     - Reads pdfVersion || mainManuscript + rebrands PDF via storage-svc |
|     - generateJatsXml()     -> JATS 1.3 XML (no <ref-list>, no body     |
|                                sections beyond abstract summary)        |
|     - generateCrossRefXml() -> Crossref 5.3.1 XML (no <citation_list>)  |
|     - /api/oai (oai_dc, jats) -> OAI-PMH 2.0 responses                  |
+------------------------------------+------------------------------------+
                                     | HTTPS + API Key (StorageServiceClient)
                                     v
+-------------------------------------------------------------------------+
| storage-service (NestJS 12 + Fastify)                                   |
|                                                                         |
|  POST /process/docx-to-pdf            (iLovePDF API)                    |
|  POST /process/brand-pdf              (pdf-lib + fontkit branding)      |
|  POST /process/issue-book             (pdf-lib issue compilation)       |
|  POST /process/extract-references-regex (pdfjs-dist + regex/heuristics) |
|  POST /process/extract-references     (GROBID_URL + fast-xml-parser)    |
|  GET  /process/grobid-health          (GROBID_URL /api/isalive)         |
+-------------------------------------------------------------------------+
```

---

## 3. Existing Feature Inventory (Verified vs. Missing)

| Area | Verified Existing Functionality | Missing for Phase 2 Production |
|---|---|---|
| **Acceptance & Versions** | `submissions.status` (`accepted`, `published`, etc.); `submission_versions` stores `title`, `abstract`, `keywords`, `subjectArea`, `competingInterests`, `fundingStatement`, `ethicalApproval`, `dataAvailability`. | No formal `production` workspace lock; `assignPaperToIssue()` jumps straight from `accepted` to `volumes_issues`/`publications` using `pdfVersion \|\| mainManuscript`. |
| **Authors & Files** | `submission_authors` stores `name`, `email`, `phone`, `designation`, `institution`, `orcidId`, `creditRoles`, `isCorresponding`, `orderIndex`. `submission_files` tracks immutable file rows + `submission_file_blinding_checks` SHA-256 snapshots. | No structured given/surname split in DB (`splitAuthorName()` splits at export time); no production figure/table asset records with captions/alt-text; no checksums on `publications.finalPdfUrl` or generated JATS/HTML artifacts. |
| **References** | Review-stage regex extraction (`reference_extraction_runs`, `submission_references`), editorial review/correction (`reviewSubmissionReference()`), leased claim + fencing recovery (`0018`), `excluded` enum migration (`0017`, unapplied). | No post-acceptance GROBID run; no immutable **approved reference snapshot**; references are never read by `generateJatsXml()` or `generateCrossRefXml()`. |
| **JATS Generation** | `src/lib/jats-generator.ts` emits NISO JATS 1.3 Publishing DTD XML for `PublishedPaperUI` (`journal-meta`, `article-meta`, `contrib-group`, `aff`, `permissions`, `abstract`, `<back>` declarations). | `<body>` only contains `<sec id="sec-summary">` repeating the abstract; no structured article sections, no figures/tables, no `<ref-list>`, no schema validation. |
| **JATS Validation** | None. Neither repo has an XML/XSD/DTD validator. | Required: well-formedness, JATS schema/DTD validation, semantic checks (affiliations, IDs, DOIs, references), blocking approval on errors. |
| **HTML / PDF Rendering** | Public article pages render metadata + embedded/linked branded PDF. `storage-service` brands existing PDFs (`brand-pdf`) and converts DOCX via iLovePDF (`docx-to-pdf`). | No JATS-to-HTML or JATS-to-PDF rendering pipeline. PDF comes from author DOCX/PDF + header/footer branding, not from validated JATS. |
| **Crossref & OAI-PMH** | `src/lib/crossref-generator.ts` emits Crossref 5.3.1 XML; `src/actions/doi-registration.ts` manages deposit/status/redeposit; `/api/oai` serves `oai_dc` and `jats`. | Crossref XML omits `<citation_list>`; OAI-PMH has JATS version/namespace mismatches (see Section 8). |

---

## 4. Reuse-vs-New-Development Matrix

| Component | Decision | Rationale |
|---|---|---|
| `submissions`, `submission_versions`, `submission_files`, `submission_authors` | **Reuse / Extend** | Already holds versioned title/abstract/disclosures, immutable file URLs, and author ORCID/CRediT/order data. |
| `reference_extraction_runs` & `submission_references` | **Reuse / Extend** | Already supports `parserName` (`"regex"` \| `"grobid"`), `claimToken`, `leaseExpiresAt`, and `verificationStatus`. Add snapshot/approval binding rather than duplicating reference tables. |
| `publications` & `volumes_issues` | **Reuse / Extend** | Already manages issue assignment, page numbers, Crossref/Zenodo DOIs, and licensing. Link `approvedProductionVersionId` here. |
| `src/lib/jats-generator.ts` | **Extend** | Upgrade to accept structured production sections, figures/tables, and approved references while preserving `PublishedPaperUI` compatibility. |
| `src/lib/crossref-generator.ts` | **Extend** | Add `<citation_list>` generation from the approved reference snapshot. |
| `storage-service` `GrobidService` | **Harden & Reuse** | Add `expectedSha256`, `GROBID_URL` allowlist/validation, TEI byte limit, and optional full-header/metadata extraction. |
| Production Workspace, Structured Editor, JATS Validator, JATS→HTML/PDF | **New Development** | No equivalent exists today. |

---

## 5. Database Relationship Diagram & Proposed Minimal Schema Extensions

*(Proposed only — no schema or migration changes made.)*

```text
submissions (1) ──< submission_versions (N)
     │                    │
     │                    ├──< submission_files (N)
     │                    ├──< reference_extraction_runs (N) ──< submission_references (N)
     │                    │
     │                    └── (1:1 accepted source) ──> article_productions
     │                                                       │
     ├──< submission_authors (N)                             ├──< production_sections (N)
     │                                                       ├──< production_assets (N)  [figures/tables]
     └── (1:1) publications <── (links approved version) ────┼──< production_versions (N)
                                                             │         └──< production_validations (N)
                                                             └──< production_audit_logs (N)
```

**Minimal New Tables / Extensions (avoiding duplicate author/reference tables):**
1. **`article_productions`**: `id`, `submissionId` (unique), `acceptedVersionId`, `status` (15-state production enum), `currentDraftRevision`, `approvedProductionVersionId`, `createdAt`, `updatedAt`.
2. **`production_sections`**: `id`, `productionId`, `parentSectionId`, `sectionOrder`, `sectionType`, `title`, `structuredContent` (JSON/HTML-sanitized), `updatedAt`.
3. **`production_assets`**: `id`, `productionId`, `assetType` (`figure` | `table` | `supplementary`), `sourceFileId` (FK `submission_files`), `assetOrder`, `label`, `caption`, `accessibilityDescription`, `tableData` (JSON), `checksum`.
4. **`production_versions`**: Immutable snapshot per build (`id`, `productionId`, `versionNumber`, `jatsStoragePath`, `jatsChecksum`, `htmlStoragePath`, `pdfStoragePath`, `schemaVersion`, `validationStatus`, `approvalStatus`, `approvedByUserId`, `approvedAt`, `createdByUserId`, `createdAt`).
5. **`production_validations`**: `id`, `productionVersionId`, `validatorName`, `schemaVersion`, `validationStatus`, `errorCount`, `warningCount`, `issuesJson`, `createdAt`.
6. **`production_audit_logs`**: `id`, `productionId`, `productionVersionId`, `actorUserId`, `action`, `previousState`, `newState`, `notes`, `createdAt`.
7. **Minimal column additions to existing tables**:
   - `submission_references`: `approvedSnapshotVersionId` (or `production_reference_snapshots` join table) so frozen references are immutable per `production_version`.
   - `publications`: `approvedProductionVersionId` (nullable FK to `production_versions.id`).

---

## 6. GROBID Hosting & Confidentiality Assessment

- **Verified Current Code (`storage-service/src/process/grobid/grobid.service.ts`)**:
  - Reads `GROBID_URL` directly from `ConfigService` (default `undefined`).
  - `checkHealth()` calls `${grobidUrl}/api/isalive` with a 5s timeout.
  - `extractReferencesFromStorage()` streams the file from storage, converts `.docx` via iLovePDF if needed, and POSTs to `${grobidUrl}/api/processReferences`.
  - **Existing Security Gaps (Verified)**:
    1. No `expectedSha256` verification on `extractReferencesFromStorage()` / `ExtractReferencesQueryDto`.
    2. No URL scheme/host validation on `GROBID_URL` (could accidentally point to `https://kermitt2-grobid.hf.space` or public demo if misconfigured).
    3. `await response.text()` on GROBID TEI response has no byte limit.
- **Hosting Reality & Policy (`docs/IJITEST_INTERNATIONAL_PLATFORM_GOAL_AND_ROADMAP.md`)**:
  - Shared hosting cannot run Docker or long-lived Java GROBID (`docker-compose.grobid.yml` exists for local/VPS use only).
  - Public GROBID demos must **never** receive unpublished manuscripts.
  - **Recommendation**: Require `GROBID_ALLOW_REMOTE_URL` / private host allowlist + `expectedSha256` + bounded TEI response size, and ensure the **Native Article Editor** works fully without GROBID (manual/review-stage candidate import fallback) when `GROBID_URL` is unset.

---

## 7. JATS Validator Options Compatible With Hosting

*(Current `package.json` in both repos has no XML/XSD/DTD validator; `storage-service` already has `fast-xml-parser`.)*

| Option | Hosting Compatibility | Validation Depth | Notes |
|---|---|---|---|
| **A. `fast-xml-parser` + Custom Semantic Validator (Pure JS)** | **High** (works on shared Node hosting, zero native binaries) | Well-formedness + structural/semantic rules (required tags, ID uniqueness, `aff` `rid` links, DOI format, `<ref-list>` completeness) | Insufficient alone for strict NISO JATS 1.3 XSD/DTD grammar compliance. |
| **B. `xsd-schema-validator` / `xmllint-wasm` (WASM/Node) against pinned JATS 1.3 XSD** | **Medium–High** (pure WASM `libxml2` runs in Node without OS `libxml2` or Java) | **Full XSD schema validation** + well-formedness | Requires bundling official JATS 1.3 Publishing XSD files locally (no runtime external DTD/XSD network fetches). |
| **C. Native `libxmljs2` or Java `jing`/`Saxon`** | **Low** on shared hosting | Full DTD/RNG/Schematron | Native C++ addons or JVM often fail or are unavailable on shared hosting. |

**Recommendation:** Combine **Option B (`xmllint-wasm` / bundled local JATS 1.3 XSD)** for grammar validation with **Option A** for IJITEST-specific semantic rules (author/affiliation cross-refs, DOI syntax, non-empty verified `<ref-list>`).

---

## 8. JATS-to-HTML and JATS-to-PDF Rendering Options

- **JATS-to-HTML**:
  - **Recommended:** Deterministic TypeScript/XSLT-free **JATS AST / `fast-xml-parser` → Semantic HTML5** renderer in `storage-service` (or shared package) using `sanitize-html` + structured CSS classes. Zero native dependencies, works identically on shared hosting and local dev, and keeps the HTML layout responsive and accessible.
- **JATS-to-PDF**:
  - **Option 1 (Native-free / Shared-hosting safe):** **Structured `pdf-lib` + `fontkit` generator** (extending `storage-service`'s existing `brand-pdf` infrastructure) consuming the validated JATS AST for title page, running headers/footers, sections, tables, embedded figures, and formatted references. Works everywhere Node runs, though complex multi-page table/figure layout requires careful layout code.
  - **Option 2 (Higher typographic fidelity, heavier hosting):** **Headless Chromium (`puppeteer`/`playwright`) or WeasyPrint** rendering the generated semantic HTML+CSS (`@page` print CSS) to PDF. Produces publication-grade typography and tables easily, **if** the `storage-service` host supports Chromium/WeasyPrint binaries.
  - **Decision needed:** Confirm whether `api.ijitest.org` (NestJS `storage-service`) can run headless Chromium/WeasyPrint, or if it must remain pure Node (`pdf-lib`).

---

## 9. Existing JATS / OAI-PMH Inconsistencies (Verified)

1. **`ListMetadataFormats` vs. `jats-generator.ts` Version Mismatch**:
   - [oai-pmh.ts](file:///e:/mohan/lab/IJITEST/src/lib/oai-pmh.ts#L132-L136) advertises JATS `0.4` (`https://jats.nlm.nih.gov/publishing/0.4/xsd/JATS-journalpublishing0.xsd`, namespace `http://jats.nlm.nih.gov`).
   - [jats-generator.ts](file:///e:/mohan/lab/IJITEST/src/lib/jats-generator.ts#L158-L163) emits `dtd-version="1.3"` with the JATS 1.3 DTD.
   - [oai-pmh.ts](file:///e:/mohan/lab/IJITEST/src/lib/oai-pmh.ts#L311) then injects `xmlns="https://jats.nlm.nih.gov/publishing/1.1/"` into `<article >` for OAI records!
   - **Fix needed:** Pin one JATS 1.3 declaration across `ListMetadataFormats`, `jats-generator.ts`, and `renderOaiJatsRecord`.
2. **Missing `<ref-list>` & Body Content**:
   - `jats-generator.ts` emits `<sec id="sec-summary">` with only the abstract and emits no `<ref-list>` in `<back>`.
3. **Canonical URL Divergence**:
   - `jats-generator.ts` and `oai-pmh.ts` use `${baseUrl}/archives/volume.../issue.../${paperId}`, whereas `crossref-generator.ts` uses `${baseUrl}/article/${paperId.toLowerCase()}`. Reconcile canonical URLs.

---

## 10. Proposed API Contracts (`storage-service`)

*(Proposed only — not implemented.)*

All endpoints protected by existing API-key guard, strict `inputPath` traversal checks, byte limits, and `productionVersionId` / `requestId` correlation:
- `POST /process/extract-article-metadata` — `{ inputPath, expectedSha256, cachedPdfPath?, productionVersionId }` → extracts title, abstract, keywords, authors, affiliations, and structured references via private `GROBID_URL` (`/api/processFulltextDocument` or `/api/processHeaderDocument` + `/api/processReferences`).
- `POST /process/validate-jats` — `{ jatsXmlPath, expectedSha256, schemaVersion: "1.3", productionVersionId }` → `{ valid, errorCount, warningCount, errors[], warnings[] }`.
- `POST /process/render-jats-html` — `{ jatsXmlPath, expectedSha256, productionVersionId, outputPath }` → `{ htmlPath, htmlSha256, byteSize }`.
- `POST /process/render-jats-pdf` — `{ jatsXmlPath, expectedSha256, productionVersionId, metadata, outputPath }` → `{ pdfPath, pdfSha256, pageCount }`.

---

## 11. Implementation Dependency Graph & Task Breakdown

```text
Task 1 (This Audit)
  └──> Task 2 (Production Data Model & Approved Migrations)
         ├──> Task 3 (Production Workspace & State Machine)
         │      └──> Task 4 (Native Structured Article Editor)
         │             └──> Task 5 (Harden & Integrate Post-Acceptance GROBID)
         │                    └──> Task 6 (JATS 1.3 Generator + OAI-PMH + Crossref <citation_list>)
         │                           ├──> Task 7 (JATS Validator)
         │                           └──> Task 8 (JATS -> HTML & PDF Renderers)
         │                                  └──> Task 9 (Proofing, Immutable Snapshot & Publish Gate)
         │                                         └──> Task 10 (E2E & Failure-Mode Verification)
```

---

## 12. Risks & Unresolved Architectural Decisions

1. **PDF Rendering Engine Hosting:** Confirm whether `api.ijitest.org` supports headless Chromium/WeasyPrint (HTML+CSS → PDF) or must use pure-Node `pdf-lib`.
2. **JATS 1.3 Schema Packaging:** Decide on bundling official NISO JATS 1.3 Publishing XSD files locally with `xmllint-wasm` (no runtime external network calls).
3. **GROBID Availability:** Until a private GROBID VPS is funded, `GROBID_URL` may be unset in production; the editor must support importing/promoting review-stage verified references and manual/structured editing without blocking production.
4. **Pending Migrations (`0017` & `0018`):** Approve and apply `0017_reference_excluded.sql` and `0018_reference_extraction_lease.sql` on the target dev DB before Task 2 migrations are generated.
5. **Crossref Credential Exposure:** Existing tracked docs in `storage-service/docs/` still contain a hard-coded Crossref password flagged in earlier audits; rotate and scrub before production work.

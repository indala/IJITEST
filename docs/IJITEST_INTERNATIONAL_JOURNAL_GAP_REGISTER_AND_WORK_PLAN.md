# IJITEST International Journal Readiness — Gap Register and Work Plan

**Prepared:** 8 December 2026  
**Purpose:** Persistent working record for the international-journal readiness programme. Use this document as the continuity point for future discussions and implementation sessions.  
**Audit scope:** Read-only review of the IJITEST and storage-service repositories, project documentation/task summaries, and selected public endpoints on 7 December 2026.

> **Important:** This is an evidence-based working audit, not a certification, accreditation, indexing decision, or legal opinion. “Implemented” means evidence of code/documentation was found; it does not automatically mean production-ready or externally accepted.

## 1. Project architecture and repositories

- IJITEST frontend/application repository: `E:\mohan\lab\IJITEST` — GitHub `indala/IJITEST`.
- Storage/API repository: `E:\mohan\lab\storage-service` — GitHub `indala/storage-service`.
- IJITEST is a Next.js full-stack application using MySQL. Next.js handles the website, server-side application logic, database interactions and editorial workflows.
- NestJS storage-service handles file storage, document conversion/processing, GROBID integration and related services.
- Public domains: `ijitest.org`, `www.ijitest.org`; API domain: `api.ijitest.org`.
- Deployment convention: develop on dev branches and merge to main only when production-ready; Hostinger deploys main.
- Do not switch branches automatically, overwrite local work, or deploy without explicit approval.

### Repository state observed on 7 December 2026

| Repository | Branch | HEAD | Working tree |
|---|---|---|---|
| IJITEST | `main` | `3ad0cd1` — editorial/financial state separation and secure review/payment workflows | Clean; tracking `origin/main` |
| storage-service | `dev` | `ac7bf69` — dependency/security hardening | Clean; tracking `origin/dev` |

These are point-in-time observations and must be rechecked before future edits.

## 2. Existing documentation reviewed

### IJITEST
- `docs/IJITEST_INTERNATIONAL_PLATFORM_GOAL_AND_ROADMAP.md`
- `docs/IJITEST_PHASE_1_INITIAL_RESEARCH_AND_BASELINE.md`
- `docs/IJITEST_EDITORIAL_WORKFLOW_IMPLEMENTATION_AUDIT.md`
- `docs/IJITEST_EDITORIAL_WORKFLOW_SPECIFICATION.md`
- `.task-summaries/` — nine task summaries, including Gate F, manuscript confidentiality, editorial/financial separation, author identity, payment integrity and security remediation.

### storage-service
- `docs/indexing-standards/indexing-roadmap-and-checklist.md`
- `docs/indexing-standards/doaj-application-dossier.md`
- `docs/operations/issue-publication-sop.md`
- `docs/operations/ojs-3.5-vs-ijitest-comparison.md`
- `docs/doi-database-registry.md`
- `docs/crossref/crossref-system-guide.md`
- `docs/crossref/official-crossref-api-spec.md`
- `README.md`

**Documentation consistency issue:** older roadmap material marks Gate F as pending, while the newer Gate F task summary reports substantial verification completed. Some task summaries also describe work as uncommitted even though current main contains the implementation. Reconcile status and dates rather than assuming either document is current.

## 3. What already exists

The codebase has a meaningful editorial-platform foundation:

- Submission and editorial workflow.
- Separation of editorial decisions, financial state and publication state (Gate A).
- Finance confidentiality and admin-only finance controls (Gate B).
- Reviewer lifecycle (Gate C).
- Per-file blinding verification (Gate D).
- Reviewer continuity and replacement audit (Gate E).
- Gate F integration/security verification work and tests.
- Crossref, DataCite/Zenodo and OAI-PMH code paths.
- GROBID integration and reference-related tables/actions.
- Public article DOI and citation metadata tags.

The latest Gate F task summary reported:
- 4/4 real-MySQL integration tests.
- 1/1 authenticated HTTP role/access matrix.
- 109/109 unit tests.
- TypeScript, lint and diff checks passed.

Still reported as outstanding in that summary:
- Full browser testing across all four dashboards.
- Production migration reconciliation.

Do not interpret these test results as complete end-to-end certification of the production journal.

## 4. Live public-site observations (7 December 2026)

The following endpoints responded successfully (HTTP 200):
- `https://ijitest.org/`
- `https://ijitest.org/archives`
- `https://ijitest.org/sitemap.xml`
- `https://ijitest.org/api/oai?verb=Identify`
- `https://ijitest.org/api/oai?verb=ListMetadataFormats`

Observed public metadata:
- Sitemap contained 76 URLs, including 33 article URLs and 9 issue/volume URLs.
- OAI-PMH returned 33 JATS article records.
- The 33 article sitemap URLs matched the 33 OAI-PMH article identifiers.
- All 33 OAI records contained DOI metadata and 33 distinct DOI values.
- A sampled article page exposed 24 citation metadata tags, including title, authors, publication date, ISSN, DOI and PDF URL.
- OAI-PMH Identify reported earliestDatestamp `2024-01-01`; verify that this value correctly reflects repository history and OAI datestamp semantics.

### Public interoperability gaps
1. **No JATS references:** 0 of 33 OAI JATS records contained a `<ref-list>`.
2. **JATS declaration mismatch:** ListMetadataFormats advertised an older JATS schema/namespace, while returned records used JATS Publishing namespace/version details that did not align. Select and declare one supported version consistently.
3. **OAI-PMH conformance:** verify datestamps, metadata format declaration, schema location, resumption tokens, incremental harvesting and deleted-record behavior.
4. **DOI registry reconciliation:** 33 DOI values were present in OAI output: 8 under prefix `10.68139` (Crossref) and 25 under prefix `10.5281` (DataCite/Zenodo). All eight Crossref records queried returned reference-count 0. One DOI sample recorded in the storage-service DOI registry returned HTTP 404 from Crossref. This proves that registry sample is stale/invalid, not that all eight Crossref DOIs are invalid. Reconcile every DOI against its actual registration agency and public landing page.
5. Sitemap/archive counts are not directly equivalent: the nine issue/volume pages explain part of the URL difference.

### Indexing status — do not overclaim
- A live DOAJ API query for ISSN `3139-6887` returned zero journal records. IJITEST was not found in that query and must not be described as DOAJ-listed.
- ISSN Portal verification was blocked by an anti-bot challenge; registration/title identity remains independently unverified.
- Technical integrations (OAI-PMH, DOI metadata, Google Scholar tags, etc.) are not proof of acceptance or coverage by an external index.
- DOAJ eligibility must be checked against current official criteria and evidence: publication history, qualifying research-article count, open-access licensing, peer-review practice, editorial governance and other requirements.
- PubMed/PMC readiness or acceptance must not be claimed without confirming scope eligibility and actual acceptance.

## 5. Critical security issue — highest priority

A hard-coded Crossref account password was found in tracked documentation in the public `indala/storage-service` repository:
- `docs/crossref/crossref-system-guide.md`
- `docs/crossref/official-crossref-api-spec.md`
- `docs/operations/issue-publication-sop.md`

The credential value is intentionally not reproduced in this report.

**Treat the credential as compromised unless the account owner verifies that it is a dummy/nonfunctional value.** Recommended response:
1. Rotate the Crossref password immediately through the authorized account owner.
2. Review Crossref account activity, users and recent deposits.
3. Replace all credential literals with environment-variable/configuration references.
4. Search all branches, tags and repository history for copies.
5. After invalidation, coordinate a history rewrite and force-push only with explicit repository-owner approval; communicate impact to collaborators and refresh clones.
6. Recheck that no secrets remain in current files, history, release artifacts or task summaries.

No credential rotation, repository edits or history rewrite was performed during the audit. The user must explicitly authorize any account or history-changing operation. Do not paste the credential into chat, reports or commands.

A separate task summary also recorded a `BETTER_AUTH_SECRET` warning; verify the deployment secret configuration without disclosing its value.

## 6. Reference extraction and citation workflow

### Existing implementation
Frontend:
- `src/actions/references.ts`
- `reference_extraction_runs` and `submission_references` tables in `src/db/schema.ts`.
- Extraction and retrieval actions exist, including `extractSubmissionVersionReferences()` and `getSubmissionVersionReferences()`.
- Admin/editor access checks and reference verification status fields exist.

NestJS:
- `storage-service/src/process/grobid/grobid.service.ts`.
- Uses configured `GROBID_URL`, timeout and file-size controls.
- Supports PDF processing and DOCX-to-PDF conversion; can reuse cached PDFs.
- Detects scanned/no-text PDFs and reports incomplete/no-reference extraction.
- Returns ServiceUnavailable when GROBID is not configured; no public-service fallback was identified.
- Production private-GROBID reachability/configuration was not verified. An unauthenticated direct probe returned 401, so that probe did not establish service availability.

### Gaps and policy conflict
- The frontend extraction action did not enforce formal acceptance before extraction, conflicting with the documented policy that GROBID extraction of confidential/unpublished manuscripts is deferred until formal acceptance and private processing is available.
- No complete editor-facing workflow was found for inspecting each reference, correcting fields, excluding invalid references and approving a final bibliography.
- Extraction confidence/matching statuses (unverified, confirmed, uncertain, unmatched) are not the same as editorial approval.
- No UI consuming the retrieval action was identified in the reviewed code path.
- Reference output must be tied to the exact manuscript version and extraction run used for publication.

### Target workflow
`Formally accepted manuscript ? approved private extraction ? editor verification/correction/exclusion ? immutable approved reference snapshot ? JATS <ref-list> ? Crossref citation_list / deposit ? public article metadata`

Required controls:
- Enforce formal acceptance server-side before extraction.
- Use only an approved private GROBID service for confidential manuscripts.
- Preserve original submission files and immutable versions.
- Track source version, extraction run, processing provider/version and timestamps.
- Keep machine extraction status separate from human editorial approval.
- Require editor approval before public deposit.
- Generate the public JATS reference list and structured Crossref references from the same approved snapshot.

## 7. Editorial, ethics and policy gaps

Policies reviewed in `src/features/policies/policy-data.tsx` and related public content:

1. **Transparency principles:** AI policy references older DOAJ standards and is mainly author-facing. Update the journal-wide policy framework against the current Principles of Transparency and Best Practice in Scholarly Publishing version 5.0 (October 2026), covering authors, reviewers, editors and editorial staff.
2. **Complaints and appeals:** general ethics language exists, but a complete operational process was not found. Publish routes, grounds, responsible authority, escalation, response timelines and records.
3. **Editorial independence:** public statements exist; document ownership, publisher influence boundaries, decision authority, conflicts and editor recusal.
4. **APC and waivers:** public pages contain inconsistent fee/waiver language. Approve one canonical schedule and align all pages and workflows.
5. **Editorial board:** static list exists; verify current membership, affiliations, qualifications, consent, conflicts and active participation.
6. **Preservation claims:** policy mentions PDF/A-1b, geographically distributed S3 storage and permanent preservation partners. Reviewed NestJS implementation appeared to use local filesystem storage; no S3 adapter, PDF/A validator or verified preservation agreement was identified. These may exist outside the inspected code. Obtain evidence or revise claims to match actual capability.
7. **Publication frequency:** monthly schedule is stated; reconcile against actual issue publication history.
8. **Publisher/ISSN identity:** verify official ISSN record, title, publisher identity and complete contact details.
9. **Accessibility:** no completed WCAG 2.2 audit was found. Audit public pages and authenticated author/editor/reviewer/finance workflows.
10. **Indexing roadmap:** separate implemented metadata/harvesting integrations from externally confirmed indexing/listing. A dossier or “ready” label is not acceptance evidence.

## 8. Project invariants — preserve these

- Double-blind peer review.
- Editorial decisions, finance state and publication state remain separate.
- Financial events must never influence editorial decisions.
- APC becomes payable only after formal editorial acceptance.
- Finance access is restricted to authorized finance/admin roles.
- Reviewer access is limited to verified blinded files.
- Preserve original submissions and immutable version history.
- Same reviewers by default for revisions; replacement requires a reason and audit trail.
- No silent public GROBID fallback for confidential manuscripts.
- Do not process unpublished manuscripts through a public/demo GROBID service.
- Until an approved private processor is available, use the documented manual/approved processing path.
- Do not publish unverified references or claim external indexing without evidence.

## 9. Prioritized implementation programme

### Gate 0 — Security and confidentiality (urgent)
- [ ] Rotate exposed Crossref credential and review account activity.
- [ ] Remove credential literals from docs and verify all repository history/branches.
- [ ] Coordinate approved Git history cleanup after credential invalidation.
- [ ] Verify `BETTER_AUTH_SECRET` deployment configuration securely.
- [ ] Enforce formal acceptance in the reference extraction server action.
- [ ] Verify private GROBID production configuration and access controls.
- [ ] Complete authenticated browser tests for author, reviewer, editor and admin/finance roles; verify private file and payment boundaries.

### Gate 1 — Editorial workflow certification
- [ ] End-to-end test: submission ? assignment ? review ? revision ? decision ? acceptance ? APC ? production ? publication.
- [ ] Verify two independent reviewers for research articles according to journal policy.
- [ ] Verify conflict-of-interest declarations, editor recusal and reviewer replacement audit.
- [ ] Define and test corrections, retractions, expressions of concern, complaints and appeals.
- [ ] Reconcile production migrations against actual deployed schema.

### Gate 2 — DOI and reference integrity
- [ ] Reconcile all 33 live DOI values against Crossref/DataCite and article landing pages.
- [ ] Establish canonical DOI registration policy and fix stale DOI registry.
- [ ] Complete editor-reviewed reference extraction/approval workflow.
- [ ] Generate JATS `<ref-list>` from approved immutable reference snapshots.
- [ ] Add structured Crossref `citation_list` deposits where Crossref is the registration agency.
- [ ] Validate JATS against the selected official schema/version.
- [ ] Verify Crossref/DataCite metadata against public article pages.

### Gate 3 — Publication interoperability
- [ ] Select JATS version and align namespace, schema location, DTD/schema declaration and output.
- [ ] Validate OAI-PMH 2.0 Identify, ListMetadataFormats, ListRecords, GetRecord and error behavior.
- [ ] Test resumption tokens, incremental harvests, datestamps and deleted-record behavior.
- [ ] Validate Crossref/DataCite deposits and citation metadata.
- [ ] Check Google Scholar crawlability, canonical URLs, sitemap/robots and structured metadata.
- [ ] Add automated publication metadata quality checks to release workflow.

### Gate 4 — Governance and journal policies
- [ ] Update policies to Transparency Principles v5.0.
- [ ] Verify editorial board identities, affiliations, consent and conflicts.
- [ ] Publish operational complaints, appeals, COI and recusal procedures.
- [ ] Harmonize APC, waivers and refund terms across all public pages.
- [ ] Verify preservation implementation and contracts; align public claims with evidence.
- [ ] Publish corrections, retractions and publication ethics procedures.
- [ ] Verify publisher identity, ISSN record and contact information.
- [ ] Reconcile stated publication frequency with actual publication history.

### Gate 5 — Indexing readiness and evidence
- [ ] Verify ISSN record and journal identity.
- [ ] Build DOAJ application evidence only after current criteria are met.
- [ ] Track each index as: technical integration, application submitted, under review, accepted/listed, or rejected.
- [ ] Verify actual Google Scholar coverage and Crossref/DataCite registrations.
- [ ] Evaluate PubMed/PMC only if the journal's scope and eligibility justify an application.
- [ ] Never represent an application dossier or technical endpoint as external acceptance.

### Gate 6 — International author and reader experience
- [ ] WCAG 2.2 accessibility audit and remediation.
- [ ] Mobile usability and low-bandwidth performance.
- [ ] Unicode and international names/affiliations support.
- [ ] Clear author guidelines, peer-review process, ethics, fees, licences and archiving.
- [ ] Improve article metadata completeness, discoverability and citation export.
- [ ] Validate time-zone, date, locale and language behavior.

## 10. Working method for future sessions

1. Treat this document as the shared starting point, then inspect the relevant code/docs before making implementation claims.
2. Recheck repository branch, HEAD and working tree before edits.
3. Work in small, reviewable phases with explicit acceptance criteria.
4. Preserve project invariants and confidential manuscript boundaries.
5. Do not rotate credentials, rewrite Git history, run production migrations, deploy or change production data without explicit authorization.
6. Review changes before commit/push; do not commit or push unless requested.
7. Update this register and the relevant task summary as work is completed. Record evidence, tests, affected files, unresolved risks and deployment status.
8. Distinguish local implementation, CI success, production deployment and external index acceptance as separate states.

## 11. Audit limitations and next discussion

- This audit was read-only. No code, documentation, database, credential, production setting or Git history was changed.
- Some external verification (ISSN Portal, private GROBID reachability, preservation contracts and production deployment configuration) remains incomplete.
- Public endpoint observations are a snapshot and should be rechecked before relying on them.
- Official standards and indexing criteria should be checked against their latest published versions when each gate is implemented.

**Recommended starting order:** address the exposed Crossref credential first; then close the reference-extraction acceptance-policy gap and verify private GROBID; then proceed through editorial certification and reference/DOI publication interoperability.


## 12. Confirmed GROBID and review-stage reference strategy (8 December 2026)

This section records the user's clarification and supersedes any earlier assumption that private/self-hosted GROBID is a prerequisite for review or publishing.

### Infrastructure constraint and agreed direction
- IJITEST does not have a dedicated VPS for running GROBID Docker or Java.
- The intended GROBID demo URL usage is restricted to the publishing/production stage.
- Do not make a private GROBID VPS deployment a blocking requirement in the roadmap.
- During peer review, use a separate lightweight JavaScript/regex-based reference extraction approach rather than sending review-stage manuscripts to the public GROBID demo.
- Reviewers must continue to receive and read the PDF version of the manuscript. Reference extraction is an auxiliary structured-data workflow; it must not replace the reviewer-facing PDF.

### Review-stage target flow
1. Receive manuscript and preserve the original uploaded file/version.
2. Generate or prepare the reviewer-facing blinded PDF, ensuring author-identifying information is removed as required by double-blind policy.
3. Make the blinded PDF available to assigned reviewers through the existing secure reviewer access controls. The PDF should retain the manuscript's bibliography so reviewers can inspect citations in context.
4. Separately obtain text from the source document/PDF using an approved local processing path, then use JavaScript regex/heuristics to identify the references section and split candidate reference entries.
5. Store extracted candidates as machine-generated and unverified, tied to the exact submission version and extraction run. Do not treat regex output as authoritative or editor-approved.
6. Allow editorial staff to inspect/correct/confirm/exclude candidates when structured references are needed. Do not expose extracted structured references to reviewers as a replacement for the PDF.
7. Do not deposit or publish these candidates as final citation metadata before the article is accepted and the references are approved.

### Publishing-stage target flow
1. After formal acceptance, prepare the final production manuscript/version.
2. Use the GROBID demo URL only for the publishing-stage reference extraction, subject to checking the demo service's current terms, confidentiality and retention conditions before sending any manuscript content.
3. Compare GROBID output with the review-stage regex candidates and the final manuscript; do not blindly overwrite prior editorial corrections.
4. Editor verifies/corrects/approves the final reference list.
5. Freeze an approved reference snapshot tied to the exact production version.
6. Generate JATS `<ref-list>` and the appropriate registration-agency citation metadata (for example, Crossref `citation_list` for Crossref-registered DOIs) from that same approved snapshot.

### Technical cautions for the regex approach
- JavaScript regex cannot parse raw PDF binary content. A PDF text-extraction step is required before regex processing; DOCX also requires text extraction/conversion before reference detection.
- Reference styles vary significantly (numbered, author-date, footnotes, multilingual and inconsistent formatting). Regex should identify likely section boundaries and candidate entries, not claim bibliographic correctness.
- Preserve raw extracted text, parser/extractor version, source file/version, run timestamp and confidence/diagnostic information so results can be reproduced and corrected.
- Handle missing headings, multiple columns, wrapped lines, numbered lists, references continuing across pages, and false section matches.
- Never alter the PDF presented to reviewers merely to accommodate reference extraction. Preserve the full blinded manuscript and bibliography.
- Keep the public GROBID demo out of the review-stage processing path. If the demo terms do not adequately protect accepted-but-not-yet-public material, obtain an approved processing/consent path or use the manual production route.

### Explicitly not decided yet
- Which JavaScript PDF/DOCX text extraction library or existing processing endpoint will supply text for regex extraction.
- Whether regex extraction should run at initial submission, after technical screening, or on the exact reviewer PDF/source version. The selected source must preserve the reference text and must be version-linked.
- Whether editors or production staff own final reference approval in the UI.

### Updated implementation priority
- First secure the exposed Crossref credential.
- Then implement/test review-stage PDF blinding and access independently from reference parsing.
- Build a version-linked JavaScript text-extraction + regex candidate pipeline for review-stage/internal use.
- Build the editor verification UI and immutable approval snapshot.
- Integrate GROBID demo only into the post-acceptance publishing workflow, after its terms and confidentiality conditions are checked.


## 13. Code-level review-stage reference extraction and reviewer PDF audit (8 Dec 2026)

### Confirmed repository branch state
- IJITEST workspace: `E:\\mohan\\lab\\IJITEST`, branch `dev`, HEAD `a06f173`; working tree was clean at the start of this audit.
- storage-service workspace: `E:\\mohan\\lab\\storage-service`, branch `dev`, HEAD `ac7bf69`; working tree was clean at the start of this audit.
- Both repositories have local `main` branches. Do not switch to them. All subsequent work must remain on `dev`.

### Existing reviewer PDF pipeline
- Initial and revised submissions store the original author manuscript as `mainManuscript`; the blinded source is stored separately as `blindedManuscript`.
- `autoSyncBlindedManuscriptToReviewerPdf()` in `src/actions/submissions.ts` uses only the explicit `blindedManuscript` source. For a DOCX source it asks storage-service to convert that source to PDF; for an existing PDF it reuses the blinded PDF bytes/path.
- It writes a separate `reviewerPdf` file record. Replacing that record deletes the previous reviewerPdf DB row; verify storage cleanup behavior before changing replacement semantics.
- `BlindingVerificationPanel` in `src/features/submissions/components/BlindingVerificationPanel.tsx` lets admin/editor generate the reviewer PDF and separately verify the blinded source, reviewer PDF and supplementary files.
- Reviewer assignment in `src/actions/reviews.ts` requires both `blindedManuscript` and `reviewerPdf`, plus current hash-bound editorial verification for reviewer-visible files.
- `payment-policy.ts` allows reviewers only `reviewerPdf` and `supplementary`. The secure `/api/files/[...path]` route checks assignment status/deadline, verification snapshots, SHA-256 bytes, and the reviewerPdf's verified blinded source before serving it.
- `features/reviews/server/review.repository.ts` already selects `reviewerPdf` for reviewer assignment listings.

### Reviewer detail-page mismatch to fix before rollout
- `features/submissions/server/submission.repository.ts` currently constructs `SubmissionUI.pdfUrl` from the publication final PDF or `pdfVersion`; it does not select `reviewerPdf`.
- `app/(panel)/reviewer/submissions/[id]/page.tsx` uses that `pdfUrl` for both its download button and PDF viewer.
- Since the secure file policy explicitly denies reviewer access to `pdfVersion` and permits only verified `reviewerPdf`, the reviewer detail page can point at a file the reviewer is not allowed to fetch, even though the assignment listing points at the reviewerPdf.
- Correct the reviewer-facing projection to use the current assignment's version-linked `reviewerPdf` URL, and avoid returning unblinded `mainManuscript`/other private file metadata to reviewer clients. Keep editor/admin and public publication PDF behavior unchanged. Add regression coverage for this projection and secure URL behavior.

### Existing reference extraction implementation
- `src/actions/references.ts` currently:
  - permits admin/editor only;
  - resolves the requested version (or latest version);
  - chooses `mainManuscript`, falling back to `pdfVersion`;
  - creates a `reference_extraction_runs` row with `parserName: "grobid"`;
  - calls storage-service `process/extract-references`;
  - persists returned candidate metadata as `unverified`.
- The action does not enforce formal acceptance and does not require a verified blinded reviewer PDF. This action must not remain the single generic extraction entry point for both review and publishing.
- The schema already has version-linked `reference_extraction_runs` and `submission_references`. `sourceFileId` can identify the exact source file. The existing run parser field is a varchar, while the response validator currently hardcodes `parserName: "grobid"`.
- The reference tables already retain raw reference text, parsed fields, confidence, warnings, verification status, source location and verification actor/time. No new schema migration appears necessary for an initial regex parser if existing columns are sufficient; confirm after parser contract design.
- No UI currently consumes `getSubmissionVersionReferences()` or `extractSubmissionVersionReferences()`. The existing `BlindingVerificationPanel` is a natural staff workflow location, but a dedicated editor reference-review component/action is still needed.

### Technical capability gap in storage-service
- `storage-service` currently has `pdf-lib` and a custom `pdf-inspector.ts` that inspects PDF structure/text operators; it does not extract readable page text suitable for reference parsing.
- Neither repo currently has `pdfjs-dist`, `pdf-parse` or `mammoth` installed in its local node_modules/package manifest.
- A real text extraction library is required before regex can run on PDF bytes. Do not regex-match raw PDF binary or claim that the current pdf-inspector produces extracted text.
- A Node-side PDF text extractor (for example PDF.js) should run in storage-service, where stored document processing already lives. The regex/heuristic parser should operate on extracted page text and preserve page/source locations. OCR is not currently provided by this path; scanned PDFs should return an explicit `scanned_no_text`/diagnostic result rather than silently using GROBID or another provider.

### Recommended implementation sequence
1. Fix reviewer detail projection to use the verified `reviewerPdf` for the exact assignment version and keep private source files out of reviewer response data.
2. Add Node PDF text extraction in storage-service and a separate regex reference extraction service/endpoint. It must not call GROBID.
3. Extend the storage-service client response contract to distinguish `parserName: "regex"` from `parserName: "grobid"`.
4. Change review-stage extraction to require an admin/editor and an existing `reviewerPdf` whose current blinding check is verified and hash-bound to the verified blinded source. Use that reviewerPdf as `sourceFileId`; this means candidate references correspond to the exact PDF reviewers receive.
5. Keep review-stage candidates unverified and version/run-linked. Do not make extraction a side effect of PDF verification or reviewer assignment; provide an explicit staff action so extraction failure cannot block blinding verification or invitations.
6. Add editor UI to run extraction and inspect/correct/confirm/exclude candidates. The existing verification statuses are not the same as editorial approval; define the correction/approval semantics before publication integration.
7. Keep GROBID demo processing in a separate post-acceptance publishing action only. Before uploading accepted-but-unpublished content, verify provider terms, confidentiality and retention conditions.
8. Add unit tests for heading detection, numbered and author-date references, wrapped lines, page breaks, missing/false headings, multilingual text and scanned PDFs; add action tests for role checks, source file selection, verified-blinding guard, exact version linkage and GROBID isolation.

### Audit outcome
- No code, package, dependency, database or production changes were made during this audit.
- Next implementation should begin on IJITEST `dev` and storage-service `dev` only. No branch switch, commit or push is authorized.


## 14. Implementation progress — reviewer PDF and review-stage regex extraction (8 Dec 2026)

### Branch and change-control
- All implementation remained on IJITEST `dev` and storage-service `dev`.
- No branch switch, commit, push, production deployment, production database operation or migration application occurred.
- No schema migration was needed for the initial candidate extraction pipeline.

### IJITEST implementation
- Reviewer manuscript page now selects `reviewerPdf` from the current version for reviewer users, rather than using the publication PDF / `pdfVersion` projection. Admin/editor behavior retains the existing PDF projection.
- Reviewers no longer see the admin PDF upload component when their reviewer PDF is missing; they see an unavailable message instead.
- Reviewer page assignment check now uses the sanitized `reviewAssignments` projection.
- `getSubmissionById()` now returns a reviewer-specific sanitized submission projection:
  - removes corresponding author identity, co-authors, reviewer suggestions and author contact fields;
  - removes unblinded `mainManuscript` and other non-reviewer-visible files from file arrays;
  - retains only `reviewerPdf` and supplementary file records, with generic display filenames;
  - returns only the current reviewer's active assignment and no review records.
- `extractSubmissionVersionReferences()` is now the review-stage regex action:
  - staff-only (admin/editor);
  - restricted to pre-acceptance workflow statuses;
  - requires both blinded source and reviewer PDF;
  - requires current verified blinding checks for both files, matching URL/size snapshots, SHA-256 digest format, and reviewerPdf `sourceFileId` pointing to the blinded source;
  - records `parserName: "regex"` and the exact reviewerPdf `sourceFileId`;
  - sends the verified reviewerPdf hash to storage-service, which compares it against the actual bytes before parsing;
  - persists candidates as `unverified`.
- Added `ReferenceExtractionPanel` to admin/editor submission detail pages for pre-acceptance statuses. It can run extraction and display raw candidates, heuristic confidence, DOI/year hints, source page, parser warnings and unverified status.
- The UI explicitly warns that candidate data is not editorially approved and must not be used for DOI deposits/publication metadata.
- The panel currently provides extraction and inspection only. Per-reference edit/correct/confirm/exclude controls remain to be implemented. The existing status enum does not include `excluded`; decide and migrate that state explicitly rather than overloading `unmatched`.

### storage-service implementation
- Added `pdfjs-dist@5.4.624` (Node engine requirement `>=20.16.0 || >=22.3.0`) for actual PDF page text extraction.
- Added `RegexReferenceService`:
  - reads the stored reviewer PDF with the configured extraction size limit;
  - validates PDF extension and magic bytes;
  - verifies actual SHA-256 against the editorial blinding snapshot supplied by IJITEST;
  - extracts text items per page and reconstructs ordered text lines using page coordinates;
  - returns `scanned_no_text` when there is no text layer; it does not run OCR;
  - passes text lines to the independent regex/heuristic parser.
- Added `parseRegexReferences()`:
  - recognizes explicit References/Bibliography/Works Cited/Literature Cited headings;
  - segments numbered references and uses conservative author-year / paragraph-gap heuristics for unnumbered bibliographies;
  - tracks source page, raw text, year and DOI/URL hints;
  - deliberately does not invent author/title/journal metadata when the text pattern is not reliable;
  - emits low/moderate heuristic confidence and explicit warnings requiring editorial verification.
- Added API endpoint `POST process/extract-references-regex`, protected by the existing storage-service API-key guard and requiring both relative `inputPath` and a 64-character `expectedSha256`.
- Existing `POST process/extract-references` remains the separate GROBID path. The review-stage endpoint does not call it.
- Extended the shared extraction response parser contract to accept `parserName: "regex"` as well as `"grobid"`.

### Validation
- IJITEST: `npm run typecheck` passed; `npm run lint -- --no-cache` passed; `git diff --check` passed.
- storage-service: TypeScript compile passed; Nest build passed; targeted ESLint passed; full Jest suite passed: 13 suites / 51 tests.
- New parser tests cover numbered references, continuation lines, DOI normalization, missing bibliography heading, unnumbered author-year entries, multilingual text and stopping at an appendix.
- New PDF service tests generate a real PDF, verify text extraction and DOI candidate output, and verify SHA-256 mismatch rejection.
- A prior direct `pnpm exec jest` invocation without the repository's `--experimental-vm-modules` script failed on the existing ESM/Jest setup; the correct full command `node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand` passed all 13 suites.

### Remaining work before calling this feature complete
1. Add tests for the IJITEST review-stage action guard, exact source selection, hash binding, accepted-status rejection and parser isolation.
2. [Completed in section 15] Implemented editor correction/confirmation/exclusion controls and the explicit `excluded` status migration; migration remains unapplied.
3. Add full end-to-end testing using a representative blinded manuscript PDF from a safe test submission, including multi-column layouts, wrapped bibliography entries, page breaks and no-heading formats.
4. Decide how to handle a bibliography without an explicit heading. Current behavior intentionally returns no candidates rather than guessing.
5. Build a distinct publishing-stage GROBID action with a formal acceptance guard. Do not wire the public GROBID demo into the publishing action until provider terms, retention/confidentiality, data handling and any required consent are checked.
6. Recheck reviewer access to a prior assignment when a newer submission version exists; current detail projection still resolves the latest version and the reviewer assignment check is tied to that version.

### GROBID clone supplied by the user
- User says they have cloned GROBID source code and can provide it.
- Request the clone path or relevant README/API/configuration files when beginning publishing-stage GROBID work. Do not require or copy the entire repository if only API/deployment details are needed.
- Never request or paste secrets, account tokens or private endpoint credentials.


## 15. Editorial reference review controls and exclusion state (8 Dec 2026)

### Additional implementation completed
- Added an explicit `excluded` value to `submission_references.verification_status`. It is distinct from `unmatched`; excluded candidates are intentionally omitted from editorial/production consideration, while unmatched remains a matching outcome.
- Added dev migration `drizzle/0017_reference_excluded.sql` and journal entry `0017_reference_excluded`.
- Updated Drizzle schema enum to include `excluded`.
- Added admin/editor server action `reviewSubmissionReference()`:
  - verifies staff role and that the reference belongs to the specified submission;
  - validates the requested status and year range;
  - saves corrected title, authors, year, journal/conference, publisher, volume, issue, pages, DOI, ISBN, ISSN and URL;
  - normalizes DOI for matching;
  - records `verifiedByUserId` and `verifiedAt`;
  - supports confirmed, uncertain, unmatched and excluded states.
- Expanded `ReferenceExtractionPanel` with editable metadata fields and Confirm, Uncertain and Unmatched actions. Exclude is visibly disabled until migration 0017 is applied to the development database.
- Confirming requires some bibliographic metadata beyond raw extracted text. Exclusion remains reversible by a later staff review decision.
- The panel states that a confirmed candidate is still not an immutable production snapshot; a separate publishing approval/freeze step remains required.

### Migration handling
- `pnpm exec drizzle-kit check` passed.
- Migration `0017_reference_excluded.sql` was created and journaled on IJITEST `dev`.
- **The migration has not been applied to any database**, including development or production. Do not apply it until the migration plan is reviewed and the intended dev database is explicitly selected.

### Latest validation after reference review controls
- IJITEST: `npm run typecheck`, `npm run lint -- --no-cache`, `npm test`, `pnpm exec drizzle-kit check` and `git diff --check` passed.
- storage-service: full Jest suite passed (13 suites / 51 tests), TypeScript compile passed, Nest build passed, targeted ESLint passed.
- No commit or push. No production changes.

### Remaining review items
- Add automated tests for `reviewSubmissionReference()`, including unauthorized role, cross-submission reference ID, invalid year, confirmation metadata requirements, exclusion and audit actor/timestamp.
- Add action tests for the review-stage extraction guard and hash/source binding.
- Verify editor UI behavior with a representative test submission before applying migration to a development database.


### 16. Reference workflow regression coverage â€” 8 Dec 2026

- Extracted pure policy checks used by `src/actions/references.ts` into `src/features/submissions/lib/reference-review-policy.ts`.
- Added regression tests for:
  - permitted pre-acceptance statuses versus accepted/rejected/published/withdrawn;
  - current verified blinding snapshots bound to version, URL, size and SHA-256;
  - invalid submission/reference identifiers and invalid year ranges;
  - metadata requirement before a candidate can be marked confirmed;
  - uncertain, unmatched and excluded decisions without invented metadata.
- These tests cover the policy functions used by the actions; they are not a substitute for database-backed server-action tests. Remaining work: test staff authorization, cross-submission reference ownership, persisted audit actor/time, storage-service invocation and proof that GROBID is not called by the review action.
- Test command was added to the package test script. Validation completed: full IJITEST unit suite passed (114 tests), TypeScript typecheck passed, and targeted ESLint passed. The new policy tests are included in the 114-test suite.

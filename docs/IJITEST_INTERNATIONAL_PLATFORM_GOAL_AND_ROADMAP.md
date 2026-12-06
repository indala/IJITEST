# IJITEST — International Scholarly Publishing Platform Goal & Roadmap

**Created:** 2026-12-05  
**Purpose:** Shared long-term direction and execution framework for IJITEST.

## 1. Our goal

Build IJITEST into a credible, internationally usable scholarly publishing platform and a trustworthy journal operation—not merely a journal website with indexing logos.

Success means authors, reviewers, editors, readers, libraries and scholarly infrastructure services can rely on IJITEST for:
- Ethical and transparent editorial decisions.
- Secure, dependable submission and peer-review workflows.
- Accurate article, author, affiliation, funding, reference and DOI metadata.
- Interoperable full text and machine-readable scholarly records.
- Transparent fees, licensing, corrections and complaints processes.
- Accessible, responsive and performant experiences.
- Reliable preservation, backups and operational recovery.
- Verifiable discoverability and responsible growth.

We should earn indexing and recognition through quality and evidence, not optimize for badges.

## 2. Architecture and operational context

- Next.js application: `E:\mohan\lab\IJITEST` (office environment); currently mirrored in the home workspace at `Z:\projects\IJITEST Main\IJITEST`.
- NestJS storage/document-processing service: `E:\mohan\lab\storage-service` (office environment); currently mirrored at `Z:\projects\IJITEST Main\storage-service`.
- Next.js is full-stack: UI, business logic, Drizzle ORM/MySQL access, uploads/submissions and application workflows.
- NestJS handles file storage, DOCX conversion, document processing and related service responsibilities.
- Production hosts: `ijitest.org` for Next.js and `api.ijitest.org` for the NestJS service.
- Shared hosting cannot be assumed to support Docker or long-lived Java services, and IJITEST currently has no budget for dedicated GROBID hosting.
- GROBID is **not** required for submission, technical screening, peer review, revision, or editorial acceptance.
- The official public GROBID demo may be used for development and testing with public, synthetic, or explicitly authorized non-confidential documents only.
- **Never** send unpublished author manuscripts to the public GROBID demo.
- Automated GROBID extraction is intended for final production after formal acceptance once a private processing provider is available; until then, accepted-but-unpublished manuscripts must use manual or other approved local processing methods.
- Future private VPS hosting is a possible roadmap item targeted when IJITEST has sufficient budget (potentially in 2–3 years; a target, not a commitment).
- The NestJS integration should support configurable providers, strict confidentiality checks, provider/version audit metadata, and **no automatic fallback** to the public demo.
- Published article PDF/JATS bibliography remains authoritative.

The home workspace has been verified as two independent Git repositories:
- `Z:\projects\IJITEST Main\IJITEST` → `indala/IJITEST`
- `Z:\projects\IJITEST Main\storage-service` → `indala/storage-service`

## 3. Principles

1. Editorial integrity before growth or indexing claims.
2. Evidence before compliance claims.
3. Human accountability for editorial decisions and AI-assisted work.
4. Least privilege and confidentiality for manuscripts, reviewers and editorial records.
5. Reliable workflows with explicit state transitions, audit history and recovery.
6. Interoperability through standards-based metadata and full text.
7. Accessibility, responsive design and international usability from the beginning.
8. Preserve historical scholarly records; corrections/retractions must be transparent.
9. No destructive production changes without explicit approval and a verified recovery plan.
10. Research and audit first; implement in small, testable gates.

## 4. Benchmark and standards register

Research current official versions and record dates/versions:
- COPE, DOAJ, OASPA and WAME; including the Principles of Transparency and Best Practice in Scholarly Publishing.
- DOAJ application criteria and continuing journal-quality expectations.
- Crossref DOI registration, metadata maintenance, references and Cited-by practices.
- DataCite/Zenodo metadata and version relationships where used.
- JATS (current NISO standard), OAI-PMH 2.0 and repository guidelines.
- WCAG 2.2 accessibility.
- Long-term preservation services and evidence (for example CLOCKSS, LOCKSS, Portico, Keepers Registry, Internet Archive or PubMed Central where appropriate).
- PKP/OJS editorial workflows as a comparative reference, not a mandatory template.

Distinguish requirements from recommendations and platform-specific choices. Do not claim endorsement, indexing, preservation or compliance without a verifiable record or agreement.

## 5. Programme phases

### Phase 1 — Research and baseline
- Review current official publishing standards and guidance.
- Inventory both repositories, architecture, database schema, integrations, hosting and operational constraints.
- Map current features to the scholarly publishing lifecycle.
- Compare public policies and claims with actual implementation and evidence.
- Create a prioritized gap/risk register.
- Capture baseline production metadata and public interoperability behaviour.

Deliverables: benchmark/source register, architecture map, baseline report, risk register and agreed priorities.

### Phase 2 — End-to-end functional audit
Trace every workflow across UI, server actions/controllers, database, storage, notifications, permissions and tests.

Author:
- Registration, profile, ORCID/affiliation, submission, file validation, declarations, fees, tracking, revision and withdrawal.

Editor:
- Initial checks, scope/quality screening, editor assignment, conflicts/recusal, reviewer selection, decisions, revisions, escalation and audit trail.

Reviewer:
- Invitation, acceptance/decline, confidentiality, access boundaries, review submission, deadlines, reminders and reviewer replacement.

Production/publication:
- Acceptance, copyediting, proofs, author approval, version control, issue assignment, DOI, PDF, JATS, metadata deposit, publication and indexing feeds.

Post-publication:
- Corrections, expressions of concern, retractions, complaints, appeals, citation updates and preservation.

Finance/admin:
- APC calculation, waivers, payment provider verification, refunds/disputes, receipts, reconciliation, roles and admin audit.

Test positive paths, negative paths, unauthorized access, concurrency, duplicate requests, retries, timeout/failure recovery and historical data integrity.

### Phase 3 — Security, privacy and operational readiness
- Authentication and session lifecycle.
- Authorization at every server action, route, file and database boundary.
- Manuscript/reviewer confidentiality and private file access.
- Upload validation, malware/file safety and storage permissions.
- Payment integrity, provider-side verification, idempotency and reconciliation.
- Secret management, log redaction and audit integrity.
- Rate limiting, abuse controls and data minimization.
- Retention, account deletion and legal/editorial record preservation.
- Monitoring, error reporting, backups, restore tests, disaster recovery and cron reliability.
- Dependency and supply-chain security.

Do not run destructive cleanup or production migrations without explicit approval, backup evidence and rollback/recovery planning.

### Phase 4 — Scholarly publishing maturity (after formal editorial acceptance)
- Reference extraction from DOCX/PDF during final production (using manual or approved local processing until a private GROBID provider is available; never public-demo fallback for unpublished manuscripts), preserving raw citation strings and source locations.
- DOI exact matching first; then title/author/year matching with confidence scoring.
- Crossref/OpenAlex candidate matching and editor verification for uncertain results.
- In-text citation context extraction where useful.
- Reference lists in JATS and Crossref deposits.
- DOI agency reconciliation and canonical DOI governance.
- JATS schema validation and complete article metadata.
- OAI-PMH consistency, datestamps, resumption tokens and incremental harvesting.
- Corrections/retractions and downstream metadata updates.
- Preservation arrangements with evidence, PDF/A validation where claimed, backups and tested restores.
- Citation discovery and incoming-citation views based on reliable external metadata.

Never auto-link low-confidence scholarly matches. Keep raw extracted references and provenance.

### Phase 5 — International experience
- WCAG 2.2 accessibility audit and remediation.
- Mobile/responsive layouts across public and authenticated workflows.
- International time-zone correctness and clear deadline display.
- Multilingual readiness and robust Unicode/Indic typography.
- Performance, Core Web Vitals and low-bandwidth resilience.
- Search-engine discoverability, structured metadata and clear article landing pages.
- Clear author/reviewer/editor UX, onboarding and help content.
- Consistent fee, policy and publication information.

### Phase 6 — MWS MCP improvements informed by real work
Use IJITEST audits as practical tests of MWS:
- Task-oriented cross-server discovery and orchestration.
- Consistent normalized tool results and actionable error envelopes.
- Large-output pagination, summaries and artifact retrieval.
- Evidence-linked audit output connecting code paths, DB records, API responses and tests.
- Repeatable scholarly-publishing checks (Crossref, DataCite, JATS, OAI-PMH, DOI reconciliation).
- Test execution/reporting and durable task summaries.
- Least-privilege access, explicit approval boundaries and secret redaction.
- Clear workspace/repository selection and context inheritance.

MWS observations from the first audit are hypotheses, not a final product evaluation.

## 6. Measures of success

Track evidence-based metrics, not vanity counts:
- Submission completion and failure rates.
- Time in each editorial state and overdue review rates.
- Reviewer invitation acceptance and replacement rates.
- Decision turnaround and revision cycles.
- Percentage of articles with complete validated metadata.
- DOI resolution and agency consistency.
- Percentage of references deposited and matched with confidence.
- JATS schema validation pass rate and OAI-PMH harvesting success.
- Accessibility defects by severity and responsive workflow coverage.
- Unauthorized-access test coverage and private-file access correctness.
- Payment reconciliation accuracy.
- Backup success, restore-test success and recovery objectives.
- Policy claims with current supporting evidence.
- Production incidents and mean time to recovery.

## 7. Execution and change-control rules

- Begin with read-only research and evidence gathering.
- Map a workflow before changing it.
- Preserve existing local changes and inspect Git status before work.
- Make focused changes in reviewable gates.
- Run relevant unit, integration, type, lint, build and security checks.
- Do not commit or push until the user has reviewed and approved.
- Do not change production DB, secrets, cron schedules, hosting settings, deployment or external DOI records without explicit approval.
- Never expose secrets in logs, summaries or chat.
- Record decisions, test evidence, risks and remaining gaps in durable task summaries under `.task-summaries/` where applicable.
- Keep public policies aligned with actual operational capability.

## 8. Immediate next steps

1. Establish a fresh read-only baseline on the current home workstation.
2. Verify both Git repositories and working-tree status.
3. Complete the publication lifecycle trace: submission → editorial assignment → review → decision → production → publication.
4. Build a role/permission matrix and end-to-end test plan.
5. Prioritize confirmed defects and policy inconsistencies with evidence.
6. Agree on implementation gates before making code or production changes.

## 9. Current editorial workflow implementation status (2026-12-06)

- **Gates A–E implemented locally (uncommitted; not deployed; migrations `0013`–`0015` not applied to production):**
  - **Gate A:** Editorial and financial state separation.
  - **Gate B:** Admin-only finance authorization.
  - **Gate C:** Reviewer assignment access lifecycle (`0014_review_assignment_lifecycle.sql`).
  - **Gate D:** Per-file blinding verification with SHA-256 integrity checks (`0015_submission_file_blinding_checks.sql`).
  - **Gate E:** Reviewer continuity across revisions (invitations prepared on revision submission and dispatched only after Gate D verification passes) and controlled, audited reviewer replacement.
- **Gate F (pending):** Authenticated browser and role-matrix end-to-end verification across admin, editor, reviewer, and author sessions.

**Long-term direction:** Make IJITEST a trustworthy scholarly publishing operation whose editorial processes, metadata, technology, accessibility and preservation can withstand international scrutiny.

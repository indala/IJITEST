# IJITEST — Phase 2: Production Foundation (Task 2 + Task 3)

**Date:** 9 December 2026  
**Scope:** Production database model, Drizzle migration `0019`, production lifecycle policy & service, server actions, and initial editorial production workspace UI.

---

## 1. Initial and Final Git Branch, HEAD, and Working-Tree Status

- **IJITEST (`e:\mohan\lab\IJITEST`)**:
  - Branch (initial & final): `dev`
  - `HEAD` (initial & final): `55a5a819302200319c6c12fcffb438b8ae4fb90c` (`test(references): add editorial safeguards and server-action regression suite`)
  - Preserved all existing Phase 1 uncommitted changes (`0018_reference_extraction_lease.sql`, `references.ts`, `reference-extraction-service*`, `reference-review-policy*`, `task-3-reference-server-action-tests.md`, `phase-2-task-1-publishing-architecture-audit.md`).
  - Final `git status --short`:
    - Modified: `.task-summaries/task-3-reference-server-action-tests.md`, `drizzle/meta/_journal.json`, `src/actions/archives.ts`, `src/actions/references.ts`, `src/db/schema.ts`, `src/db/types.ts`, `src/features/submissions/components/SubmissionDetailContainer.tsx`, `src/features/submissions/lib/reference-extraction-service.test.ts`, `src/features/submissions/lib/reference-extraction-service.ts`, `src/features/submissions/lib/reference-review-policy.test.ts`, `src/features/submissions/lib/reference-review-policy.ts`
    - Untracked: `.task-summaries/phase-2-task-1-publishing-architecture-audit.md`, `.task-summaries/phase-2-production-foundation.md`, `drizzle/0018_reference_extraction_lease.sql`, `drizzle/0019_production_foundation.sql`, `src/actions/production.ts`, `src/features/production/`
  - No commits, pushes, merges, branch switches, or DB migrations applied.
- **storage-service (`e:\mohan\lab\storage-service`)**:
  - Branch (initial & final): `dev`, `HEAD` `58695bf9a048417bbed839b678c75e4e6ebef940`, clean working tree (unmodified).

---

## 2. Files Created and Modified

- **Modified**:
  - `src/db/schema.ts` — Added `approvedProductionVersionId` on `publications`, structured JSON types (`ProductionSectionContent`, `ProductionTableData`, `ProductionValidationIssue`), 7 production tables, and relations.
  - `src/db/types.ts` — Exported `ProductionStatus`, `ArticleProduction`, `NewArticleProduction`, `ProductionSection`, `ProductionAsset`, `ProductionVersion`, `ProductionReferenceSnapshot`, `ProductionValidation`, `ProductionAuditLog`.
  - `src/actions/archives.ts` — Mapped `approvedProductionVersionId: pub.approvedProductionVersionId ?? null` in `PublishedPaperUI` projection.
  - `src/features/submissions/components/SubmissionDetailContainer.tsx` — Rendered `ProductionWorkspacePanel` for `accepted` and `published` submissions.
  - `drizzle/meta/_journal.json` — Fixed `0018` timestamp ordering (`1796815800000`) and added `0019_production_foundation` (`1796816700000`).
- **Created**:
  - `drizzle/0019_production_foundation.sql`
  - `src/features/production/lib/production-policy.ts`
  - `src/features/production/lib/production-service.ts`
  - `src/actions/production.ts`
  - `src/features/production/components/ProductionWorkspacePanel.tsx`
  - `.task-summaries/phase-2-production-foundation.md` (this report)

---

## 3. Production Schema and Relationship Overview

Reuses `submissions`, `submission_versions`, `submission_files`, `submission_authors`, `reference_extraction_runs`, `submission_references`, `users`, and `publications`:

- **`article_productions`**: 1:1 with `submissions` (`submission_id` unique), bound via `RESTRICT` FK to `accepted_version_id` (`submission_versions.id`), tracking `status` (15-state enum), `current_draft_revision`, `approved_version_id`, and editable draft metadata (`title`, `subtitle`, `abstract`, `article_type`, `language`, `keywords`, `funding_information`, `ethics_statement`, `conflict_of_interest`, `data_availability`).
- **`production_sections`**: Hierarchical (`parent_section_id`), ordered (`section_order`), storing structured JSON blocks (`ProductionSectionContent`: `paragraph`, `list`, `quote`, `equation`, `callout`) rather than raw HTML.
- **`production_assets`**: Tracks `figure`, `table`, and `supplementary` assets, optionally linked to `submission_files.id` (`original_file_id`), with `label`, `caption`, `accessibility_description`, `table_data` JSON, and `checksum`.
- **`production_versions`**: Immutable snapshots (`(production_id, version_number)` unique) storing `draft_revision`, `source_submission_version_id`, `metadata_snapshot`, `jats_file_path`, `jats_checksum`, `html_file_path`, `pdf_file_path`, `schema_version`, `validation_status`, `approval_status`, `approved_by_user_id`, `approved_at`.
- **`production_reference_snapshots`**: Immutable, version-bound approved-reference snapshots linked to `production_versions.id`, `submission_versions.id`, `reference_extraction_runs.id`, and `submission_references.id`.
- **`production_validations`**: Stores `validator_name`, `schema_version`, `validation_status`, `error_count`, `warning_count`, `issues_json`, and `report_file_path` per `production_version_id`.
- **`production_audit_logs`**: Records `actor_user_id`, `action`, `previous_state`, `new_state`, `production_version_id`, and `details` JSON.
- **`publications.approved_production_version_id`**: Links published records to the approved `production_versions.id`.

---

## 4. Production Lifecycle and Allowed Transitions

Implemented in `src/features/production/lib/production-policy.ts`:

- States: `accepted`, `production_pending`, `file_verification`, `metadata_extraction`, `editorial_metadata_review`, `content_editing`, `reference_verification`, `jats_generation`, `jats_validation`, `proof_generation`, `proof_review`, `approved`, `published`, `production_failed`, `correction_required`.
- Explicit transition map (`ALLOWED_PRODUCTION_TRANSITIONS`) enforced in `transitionProductionStatusService`.
- Draft edits (`updateProductionDraftMetadata`, `upsertProductionSection`, `reorderProductionSections`, `deleteProductionSection`, `upsertProductionAsset`, `deleteProductionAsset`, `prepareImmutableProductionRevision`) are blocked when `status` is `approved` or `published` (`canEditProductionDraft`). Moving from `approved`/`published` to `correction_required` is required before creating new draft revisions.

---

## 5. Authorization and Concurrency Safeguards

- **Server-side authorization**: Every service function in `production-service.ts` checks `isProductionStaffRole(session.user.role)` (`admin` | `editor`).
- **Submission acceptance gate**: `createProductionFromAcceptedSubmissionService` locks `submissions` `.for("update")` and rejects non-`accepted` submissions.
- **Optimistic concurrency**: Draft mutations and status transitions require `expectedDraftRevision` and perform conditional `UPDATE ... WHERE current_draft_revision = expectedDraftRevision` inside `db.transaction` with `.for("update")` row locking on `article_productions`.
- **Approval & publication gates**:
  - `approveProductionVersionService` requires `approvalStatus === "pending"`, `validationStatus` in `["valid", "valid_with_warnings"]`, and a 64-hex `jatsChecksum`, then atomically supersedes prior approved versions.
  - `transitionProductionStatusService` blocks entering `approved` or `published` without a valid `approvedVersionId` in `"approved"` state.

---

## 6. Approved-Reference Snapshot Design

- Extraction and editorial correction remain on `reference_extraction_runs` and `submission_references`.
- `prepareImmutableProductionRevisionService` filters `confirmed` references from the latest completed `reference_extraction_runs` row of `accepted_version_id` and writes immutable `production_reference_snapshots` rows bound to `production_version_id`, `source_submission_version_id`, `source_run_id`, and `source_reference_id`.
- Stores all bibliographic fields required by JATS `<ref-list>` and Crossref `<citation_list>` (`rawText`, `title`, `authors`, `year`, `journalOrConference`, `publisher`, `volume`, `issue`, `pages`, `doi`, `normalizedDoi`, `isbn`, `issn`, `url`, plus `verifiedByUserId`/`verifiedAt` and `approvedByUserId`/`approvedAt`).
- Subsequent corrections create a new `production_versions` row and a new set of `production_reference_snapshots` rows without mutating prior snapshots.

---

## 7. Migration Filenames and Application Prerequisites

Unapplied migrations currently in `IJITEST/drizzle/` (in order):
1. `0017_reference_excluded.sql` (Phase 1)
2. `0018_reference_extraction_lease.sql` (Phase 1)
3. `0019_production_foundation.sql` (Phase 2 — this task)

**Prerequisites before applying:** Review migration SQL against the target development database's current `_drizzle_migrations` state and schema, and obtain explicit approval before running migrations.

---

## 8. MWS TSC Watcher Results and Remaining TypeScript Errors

- Registered `e:\mohan\lab\IJITEST` (`alias: "ijitest"`, `auto_watch: true`) in the MWS `tsc` MCP server.
- Final `get_tsc_errors` result: **`total_errors: 0`**, `status: "ready"`, `compile_duration_s: 0.83s` (0 pre-existing errors, 0 new errors).

---

## 9. Static Checks Executed and Exact Results

1. MWS `tsc` (`get_tsc_errors`): **0 errors** (`total_errors: 0`).
2. Targeted ESLint (`pnpm exec eslint src/actions/production.ts src/actions/archives.ts src/features/production/lib/production-policy.ts src/features/production/lib/production-service.ts src/features/production/components/ProductionWorkspacePanel.tsx src/features/submissions/components/SubmissionDetailContainer.tsx --max-warnings=0`): **exited 0** (0 errors, 0 warnings).
3. `pnpm exec drizzle-kit check`: **exited 0** (`Everything's fine`).
4. `git diff --check`: **exited 0**.
*(Full unit test suite and `next build` were intentionally not run per task instructions.)*

---

## 10. Known Limitations and Work Intentionally Deferred

- **Deferred to subsequent Phase 2 tasks**: Full native article editor (Task 4), post-acceptance GROBID integration (Task 5), JATS 1.3 generator + Crossref `<citation_list>` + OAI-PMH alignment (Task 6), JATS schema validator (Task 7), JATS→HTML & JATS→PDF rendering (Task 8), proofing/final approval UI (Task 9), and end-to-end/server-action tests for `production-service.ts` (Task 10).
- `ProductionWorkspacePanel` currently provides workspace initialization, status/version visibility, draft metadata editing, section/asset management, and draft-revision freezing; full validation/approval UI controls will connect once Tasks 6–8 produce JATS artifacts and checksums.

---

## 11. Architectural Decisions Requiring Approval

1. **Migration Approval**: Explicit approval to apply `0017`, `0018`, and `0019` to the target development database.
2. **JATS→PDF Engine Hosting** (for Task 8): Confirm whether `api.ijitest.org` (`storage-service`) supports headless Chromium/WeasyPrint or must remain pure-Node `pdf-lib`.
3. **JATS Validator Packaging** (for Task 7): Confirm bundling official NISO JATS 1.3 Publishing XSD files locally with `xmllint-wasm` for offline schema validation.

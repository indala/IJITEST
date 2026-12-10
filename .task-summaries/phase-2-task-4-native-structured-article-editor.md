# IJITEST — Phase 2, Task 4: Native Structured Article Editor

**Date:** 9 December 2026  
**Branch / HEAD:** `dev` at `55a5a819302200319c6c12fcffb438b8ae4fb90c`

---

## 1. Files Changed and Purpose

- **Modified**:
  - `src/features/production/lib/production-service.ts` — Extended `ProductionDetailsBundle` and `ProductionTx` with read-only projections for `authors` (`submission_authors`), `acceptedFiles` (`submission_files`), `reviewReferences` (`submission_references`), and `publicationSummary` (`publications` + `volumes_issues`).
  - `src/actions/production.ts` — Implemented `getSubmissionAuthors`, `getVersionFiles`, and `getPublicationSummary` on `createDrizzleProductionTx`.
  - `src/features/production/components/ProductionWorkspacePanel.tsx` — Added `"Full Editor"` link to `/[role]/submissions/[id]/production`.
  - `src/features/submissions/components/SubmissionDetailContainer.tsx` — Passed `role` prop to `ProductionWorkspacePanel`.
- **Created**:
  - `src/features/production/components/StructuredSectionEditor.tsx` — Visual section outline (hierarchical nesting, move up/down, delete guarded against child dependencies) and structured block editor (`paragraph`, `list`, `quote`, `equation`, `callout`).
  - `src/features/production/components/ProductionAssetsManager.tsx` — Asset manager for `figure`, `table` (including structured `headers`/`rows` table grid editor), and `supplementary` assets, linked to `acceptedFiles` (`submission_files`) with captions and accessibility descriptions.
  - `src/features/production/components/NativeArticleEditor.tsx` — Full-page editorial workspace with tabs for Metadata & Authors, Sections, Assets & Tables, References, Draft Preview, and Revisions & Audit.
  - `src/app/(panel)/admin/submissions/[id]/production/page.tsx` — Admin route for the native article editor (server-side role check).
  - `src/app/(panel)/editor/submissions/[id]/production/page.tsx` — Editor route for the native article editor (server-side role check).
  - `.task-summaries/phase-2-task-4-native-structured-article-editor.md` (this report).

---

## 2. Editor Capabilities Implemented

- **Article Metadata & Authors**: Edit `title`, `subtitle`, `abstract`, `keywords`, `articleType`, `language`, `fundingInformation`, `ethicsStatement`, `conflictOfInterest`, and `dataAvailability`; view read-only `submission_authors` (order, corresponding flag, email, institution, ORCID) and read-only `publications` DOI/issue summary without duplicating records.
- **Structured Sections**: Create, rename, edit, nest (`parentSectionId`), reorder, and delete sections with academic presets (`introduction`, `methods`, `results`, `discussion`, `conclusion`, `acknowledgements`, `funding`, `conflict_of_interest`, `data_availability`, `custom`) and typed content blocks (`paragraph`, `list`, `quote`, `equation`, `callout`).
- **Assets & Tables**: View `acceptedFiles` from `submission_files`, create/edit/delete `production_assets`, bind `originalFileId`, edit captions and alt text, and edit structured `tableData` (`headers` + `rows`).
- **References**: Display `production_reference_snapshots` per revision with `frozen_for_revision` vs. `approved_for_publication` status badges alongside read-only `submission_references` verification state (linking back to the reference-review workflow for corrections).
- **Safe Draft Preview & Revisions**: Read-only draft preview rendered from structured blocks with an explicit non-publication-ready banner, plus immutable revision freezing and audit log inspection.

---

## 3. How Structured Content Is Stored and Saved

- Canonical section content is stored in `production_sections.structured_content` as typed `ProductionSectionContent` JSON (`{ version: 1, blocks: ProductionSectionBlock[] }`), never raw HTML.
- Table content is stored in `production_assets.table_data` as `ProductionTableData` JSON (`{ headers: string[], rows: string[][] }`).
- All mutations route through existing server actions (`updateProductionDraftMetadata`, `upsertProductionSection`, `reorderProductionSections`, `deleteProductionSection`, `upsertProductionAsset`, `deleteProductionAsset`, `prepareImmutableProductionRevision`) using `expectedDraftRevision` optimistic concurrency.

---

## 4. Authorization and Lifecycle Protections

- Both `/admin/submissions/[id]/production` and `/editor/submissions/[id]/production` enforce server-side session role checks (`admin` / `editor`), and every server action enforces `isProductionStaffRole(session.user.role)`.
- Approved and published productions (`!canEditProductionDraft(status)`) are locked in both UI and server actions.
- No JATS/PDF/Crossref/OAI-PMH generation, no GROBID calls, no client-callable validation persistence, and no production version approval actions are exposed in this editor.

---

## 5. Known Limitations and Deferred Features

- **In-text figure/table cross-reference linking** inside section blocks (e.g., `<xref ref-type="fig">`) is deferred to Task 6 (JATS generator).
- **Rich inline formatting** (bold/italic/inline citations inside paragraphs) is currently plain text per structured block; if needed later, it can extend `ProductionSectionBlock` without changing the table schema.
- **Browser/runtime testing** against a live MySQL instance with migrations `0017`, `0018`, and `0019` applied remains pending migration approval.

---

## 6. Exact Verification Commands and Results

- **MWS `tsc` watcher (`get_tsc_errors`)**: **`total_errors: 0`**, `status: "ready"`, `compile_duration_s: 1.99s`.
- **Targeted ESLint (`--max-warnings=0`)** across `src/actions/production.ts`, `src/features/production/**/*.ts`, `src/features/production/**/*.tsx`, `src/app/(panel)/admin/submissions/[id]/production/page.tsx`, `src/app/(panel)/editor/submissions/[id]/production/page.tsx`, and `src/features/submissions/components/SubmissionDetailContainer.tsx`: **exited 0** (0 errors, 0 warnings).
- **`git diff --check`**: **exited 0**.
- *(Schema files were not modified in this task; `pnpm build` was not re-run.)*

---

## 7. Branch, HEAD, and Working-Tree Status

- **IJITEST**: `dev` at `55a5a819302200319c6c12fcffb438b8ae4fb90c`, preserving all Phase 1 and Phase 2 uncommitted changes plus the Task 4 files listed above.
- **storage-service**: `dev` at `58695bf9a048417bbed839b678c75e4e6ebef940` (clean, untouched).

---

## 8. Database & Deployment Confirmation

- **No database migration was applied** (`0017`, `0018`, and `0019` remain unapplied).
- **No database writes or schema changes** were executed.
- **No commit, push, merge, or deployment** occurred.

## Final Hardening Addendum — 10 December 2026

- Corrected transaction ordering in `upsertProductionSectionService`, `deleteProductionSectionService`, `upsertProductionAssetService`, and `deleteProductionAssetService`.
  - Update/delete targets are now verified as belonging to the production workspace before the draft revision is incremented.
  - If an update/delete unexpectedly fails after verification and revision increment, the transaction throws so Drizzle rolls back the revision and mutation together.
  - Missing targets return before any revision change.
- Immutable `production_versions.metadataSnapshot` now includes the accepted submission's existing `submission_authors` rows. Author records remain read-only in the production editor: changing `submission_authors` directly after acceptance would mutate the accepted submission source. A separately audited author-correction workflow is required before production-level author corrections can be supported.
- Verification:
  - MWS TSC watcher: 0 errors.
  - Targeted ESLint (`--max-warnings=0`): passed, 0 warnings.
  - `git diff --check`: passed.
  - `pnpm build` (`next build --webpack`): exit 0, approximately 73 seconds.
  - Build-time database queries still log errors for `publications.approved_production_version_id` because migration `0019_production_foundation.sql` is intentionally unapplied. This is a known schema/database mismatch, not a successful runtime DB verification.
- No migration applied, database writes, commit, push, merge, or deployment.

# IJITEST — Phase 2 Production Foundation: Code Review Corrections

**Date:** 9 December 2026  
**Branch / HEAD:** `dev` at `55a5a819302200319c6c12fcffb438b8ae4fb90c` (no commits, pushes, or DB migrations applied; all existing uncommitted work preserved).

---

## 1. Exact Changes Implemented

### A. Approval Lifecycle Enforcement
- **[production-policy.ts](file:///e:/mohan/lab/IJITEST/src/features/production/lib/production-policy.ts)**: Updated `canApproveProductionVersion()` to require:
  1. `productionStatus === "proof_review"` and `canTransitionProductionStatus("proof_review", "approved")`.
  2. `targetVersion.approvalStatus === "pending"`.
  3. `targetVersion.draftRevision === production.currentDraftRevision`.
  4. `targetVersion.versionNumber === latestVersionNumber` (rejects older revisions even if previously validated).
  5. Valid 64-character hex `targetVersion.jatsChecksum`.
  6. `targetVersion.validationStatus` in `["valid", "valid_with_warnings"]`.
  7. Latest `production_validations` record for `targetVersion.id` is passing (`valid` / `valid_with_warnings`) and its `jatsChecksum` matches `targetVersion.jatsChecksum` exactly.
- **[production-service.ts](file:///e:/mohan/lab/IJITEST/src/features/production/lib/production-service.ts)**: Updated `approveProductionVersionService()` to load all versions and target validations inside the `.for("update")` transaction, enforce `canApproveProductionVersion()`, supersede prior approved versions, approve the target version, mark that version's reference snapshots `approved_for_publication`, transition `article_productions.status` from `proof_review` to `approved` via `updateProductionStatus({ expectedStatus: "proof_review", nextStatus: "approved", ... })`, and record the audit log atomically.

### B. Trusted Validation Boundary
- **[schema.ts](file:///e:/mohan/lab/IJITEST/src/db/schema.ts)** & **[0019_production_foundation.sql](file:///e:/mohan/lab/IJITEST/drizzle/0019_production_foundation.sql)**: Added `jatsChecksum` (`varchar(64) NOT NULL`) to `production_validations`.
- **[actions/production.ts](file:///e:/mohan/lab/IJITEST/src/actions/production.ts)**: Removed the client-callable `recordProductionValidation` `"use server"` action so arbitrary callers cannot submit `"valid"` validation records.
- **[production-service.ts](file:///e:/mohan/lab/IJITEST/src/features/production/lib/production-service.ts)**: Replaced `recordProductionValidationService` with `recordTrustedValidationResultService` (internal server-side boundary only), requiring `approvalStatus === "pending"`, a valid 64-hex `jatsChecksum` matching `targetVersion.jatsChecksum`, and append-only `production_validations` inserts (preserving history).
- **[actions/production.ts](file:///e:/mohan/lab/IJITEST/src/actions/production.ts)**: Ordered `getValidationsForProduction` by `desc(createdAt), desc(id)` so `latestValidation` is deterministic.

### C. Section Hierarchy & Reorder Integrity
- **[production-policy.ts](file:///e:/mohan/lab/IJITEST/src/features/production/lib/production-policy.ts)**:
  - Added `detectSectionHierarchyCycle()` to reject self-parenting, cross-production parents, and indirect parent cycles (`A → B → C → A`).
  - Added `validateSectionReorder()` to reject duplicate IDs, missing section IDs, or foreign section IDs.
- **[production-service.ts](file:///e:/mohan/lab/IJITEST/src/features/production/lib/production-service.ts)**:
  - Applied `detectSectionHierarchyCycle()` in `upsertProductionSectionService()`.
  - Applied `validateSectionReorder()` in `reorderProductionSectionsService()`.
  - Added child-dependency check in `deleteProductionSectionService()` to block deleting a parent section while child sections still reference it.

### D. Reference Snapshot Semantics
- **[schema.ts](file:///e:/mohan/lab/IJITEST/src/db/schema.ts)** & **[0019_production_foundation.sql](file:///e:/mohan/lab/IJITEST/drizzle/0019_production_foundation.sql)**: Added `snapshotStatus` (`'frozen_for_revision' | 'approved_for_publication'`), `frozenByUserId`, and `frozenAt`, and made `approvedByUserId` / `approvedAt` nullable until final proof approval.
- **[production-service.ts](file:///e:/mohan/lab/IJITEST/src/features/production/lib/production-service.ts)** & **[ProductionWorkspacePanel.tsx](file:///e:/mohan/lab/IJITEST/src/features/production/components/ProductionWorkspacePanel.tsx)**:
  - `prepareImmutableProductionRevisionService()` freezes review-confirmed references as `frozen_for_revision` (retaining `sourceSubmissionVersionId`, `sourceRunId`, `sourceReferenceId`, `verifiedByUserId`, `verifiedAt`) without marking them `approved_for_publication`.
  - Final approval in `approveProductionVersionService()` transitions only that version's snapshots to `approved_for_publication` with `approvedByUserId` and `approvedAt`, leaving prior snapshots untouched.

---

## 2. Verification Results

- **MWS `tsc` watcher (`get_tsc_errors`)**: **`total_errors: 0`**, `status: "ready"`, `compile_duration_s: 1.03s` (0 pre-existing errors, 0 new errors).
- **Targeted ESLint (`--max-warnings=0`)**: **exited 0** (0 errors, 0 warnings) across `src/actions/production.ts`, `src/actions/archives.ts`, `src/features/production/lib/production-policy.ts`, `src/features/production/lib/production-service.ts`, `src/features/production/components/ProductionWorkspacePanel.tsx`, and `src/features/submissions/components/SubmissionDetailContainer.tsx`.
- **`pnpm exec drizzle-kit check`**: **exited 0** (`Everything's fine`).
- **`git diff --check`**: **exited 0**.

---

## 3. Remaining Limitations

- Unit/integration tests for `production-policy.ts` and `production-service.ts` have not yet been added (intentionally deferred per focused-static-checks instruction).
- Full `pnpm build` was not re-run in this correction pass.
- Migrations `0017_reference_excluded.sql`, `0018_reference_extraction_lease.sql`, and `0019_production_foundation.sql` remain unapplied pending explicit approval.
- Next recommended task: **Native Structured Article Editor (Task 4)**.

---

## 4. Final Hardening Pass (Validation Trust, Snapshot Immutability & Production Build)

1. **Server-Only Validator Boundary ([production-validator-boundary.ts](file:///e:/mohan/lab/IJITEST/src/features/production/server/production-validator-boundary.ts))**:
   - Removed `recordTrustedValidationResultService` from `production-service.ts` so no caller can pass raw `validationStatus` or `issues`.
   - Created `"server-only"` module `src/features/production/server/production-validator-boundary.ts` defining `ProductionJatsValidator` and `runAndRecordProductionValidation(deps, { submissionId, productionVersionId })`. It executes `deps.validator.validate(...)` against a `pending` version's `jatsFilePath` and `jatsChecksum`, computes `errorCount`/`warningCount`/`effectiveStatus` from the validator's own output, re-checks `pending` + `jatsChecksum` under `.for("update")`, and persists the `production_validations` record.
2. **Approved Reference Snapshot Immutability**:
   - Verified via repo-wide search that `production_reference_snapshots` has no update/delete service paths other than `approveReferenceSnapshotsForVersion()`, which is called only from `approveProductionVersionService()` and conditioned on `snapshotStatus = "frozen_for_revision"`.
3. **Final Verification Results**:
   - MWS `tsc` (`get_tsc_errors`): **`total_errors: 0`** (`8.99s`).
   - Targeted ESLint (`--max-warnings=0`): **exited 0** (0 errors, 0 warnings).
   - `pnpm exec drizzle-kit check`: **exited 0** (`Everything's fine`).
   - `git diff --check`: **exited 0**.
   - `pnpm build` (`next build --webpack`): **exited 0** (`1m10s`; compiled in `24.1s`, TypeScript in `18.5s`). Note: during static prerendering, `getPublishedPapers()` logged a `Failed query` selecting `publications.approved_production_version_id` because migration `0019_production_foundation.sql` is intentionally not applied to the database yet; the build itself succeeded cleanly.

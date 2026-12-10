# Task 3 — IJITEST Reference Workflow: Server-Action Tests & Pending-Run Recovery Audit

Date: 9 December 2026

## 1. Repository & Git State Verification

- **IJITEST** (`Z:\projects\IJITEST Main\IJITEST`):
  - Initial & final branch: `dev` tracking `origin/dev`
  - Initial & final `HEAD`: `6f1fed06eda63ef1ab24e6e650aa2c16910d1036`
  - Initial working tree (carried from Task 2): modified `src/actions/references.ts`, `src/features/submissions/lib/reference-review-policy.ts`, `src/features/submissions/lib/reference-review-policy.test.ts`; untracked `.task-summaries/task-2-reference-editorial-safeguards.md` (and `.task-summaries/future-feature-bulk-manuscript-rebranding.md` present in workspace).
  - Final working tree:
    - Modified: `package.json`, `src/actions/references.ts`, `src/features/submissions/lib/reference-review-policy.ts`, `src/features/submissions/lib/reference-review-policy.test.ts`
    - Created: `src/features/submissions/lib/reference-extraction-service.ts`, `src/features/submissions/lib/reference-extraction-service.test.ts`, `.task-summaries/task-3-reference-server-action-tests.md`
  - No commits, pushes, merges, branch switches, or database migrations were performed.
- **storage-service** (`Z:\projects\IJITEST Main\storage-service`):
  - Branch `dev` tracking `origin/dev`, `HEAD` at `cce80efec76e37638f51cf43b36f8bd3fe9363af`, unchanged during Task 3.

## 2. Files Modified & Created

- Created [reference-extraction-service.ts](file:///Z:/projects/IJITEST%20Main/IJITEST/src/features/submissions/lib/reference-extraction-service.ts): Extracted the server-action orchestration (`extractSubmissionVersionReferencesService`, `getSubmissionVersionReferencesService`, `reviewSubmissionReferenceService`) behind a small, typed `ReferenceExtractionDeps` / `ReferenceExtractionTx` interface (mirroring the repo's `revision-invitation-service.ts` pattern) so `"use server"` / `"server-only"` do not block `tsx --test` execution while preserving identical business rules, locking, and error messages.
- Modified [references.ts](file:///Z:/projects/IJITEST%20Main/IJITEST/src/actions/references.ts): Thin `"use server"` wrapper delegating to `reference-extraction-service.ts` with Drizzle transactions, `.for("update")` row locks, `getServerSession`, `getStorageServiceClient`, and `revalidatePath`.
- Created [reference-extraction-service.test.ts](file:///Z:/projects/IJITEST%20Main/IJITEST/src/features/submissions/lib/reference-extraction-service.test.ts): Server-action-level regression tests using an in-memory transactional store with per-submission async mutex locking, `structuredClone` row isolation, and deterministic concurrency/race barriers.
- Modified [package.json](file:///Z:/projects/IJITEST%20Main/IJITEST/package.json): Added `src/features/submissions/lib/reference-extraction-service.test.ts` to the `"test"` script.

## 3. Tests Added & Scenarios Covered

8 test groups added in `src/features/submissions/lib/reference-extraction-service.test.ts`:

- **A. Authorization**: `admin` and `editor` succeed across extract, get, and review; `author`, `reviewer`, and `null` (anonymous) are rejected with `"Unauthorized"` and zero DB writes.
- **B. Submission status**: Extraction succeeds in `submitted`, `editorAssigned`, `underReview`, `revisionRequested`, and is rejected in `accepted`, `rejected`, `published`, `withdrawn`; editorial review editing is rejected after acceptance without modifying persisted candidates.
- **C. Latest version and extraction run**: Rejects candidates belonging to older versions, superseded runs, `pending` runs, and `failed` runs; allows editing only on the latest completed run of the latest version.
- **D. Concurrent extraction claims**: Deterministic barrier holds the first claim inside `withTransaction` while a second concurrent claim attempts to acquire the submission lock; proves the second claim blocks and then sees the `pending` run, returning `"Reference extraction is already running for this submission version."` with only 1 run created.
- **E. Blinding and file integrity**: Rejects unbound `reviewerPdf` (`sourceFileId !== blindedSource.id`), stale `reviewerPdf` snapshot, stale `blindedManuscript` snapshot, and invalid SHA-256; verifies the exact `reviewerPdfCheck.fileSha256` is passed to `extractReferencesRegex`.
- **F. Parser execution race**: Mutates state mid-parse (submission accepted, newer version created, newer run created, reviewer PDF record replaced, blinding SHA-256 changed) and verifies the original run aborts, marks itself `failed`, and saves 0 candidate references.
- **G. Editorial correction persistence**: Verifies corrected metadata, `verificationStatus`, `verifiedByUserId`, `verifiedAt`, `normalizedDoi`, and `revalidateSubmissionPaths`; verifies invalid metadata (out-of-range year) is rejected without partial DB writes.
- **H. Exclusion safeguard**: Verifies `excluded` is rejected by `reviewSubmissionReferenceService` while migration `0017` is unapplied, and verifies `ReferenceExtractionPanel.tsx` keeps `Exclude (migration pending)` `disabled` with no enabled `excluded` handler.

### Scenarios Not Covered & Why

- **Live MySQL `.for("update")` SQL execution**: `reference-extraction-service.test.ts` exercises the exact orchestration and per-submission mutex/transaction semantics in memory rather than against a live MySQL instance because `pnpm test` runs without a MySQL server. Adding a DB-backed test in `gate-f-mysql.integration.test.ts` (or a dedicated MySQL integration test using `TEST_DATABASE_URL`) would additionally verify Drizzle's generated SQL `.for("update")` clauses against MySQL InnoDB locking.

## 4. Validation Commands & Results

All commands executed in `Z:\projects\IJITEST Main\IJITEST` after final code edits:

1. `pnpm test`: **exited 0** — **128 passed, 0 failed** (`tsx --test`, including all 8 new test groups).
2. `pnpm typecheck` (`tsc --noEmit`): **exited 0**.
3. `pnpm exec drizzle-kit check`: **exited 0** (`Everything's fine`).
4. `pnpm exec eslint src/actions/references.ts src/features/submissions/lib/reference-extraction-service.ts src/features/submissions/lib/reference-extraction-service.test.ts --max-warnings=0`: **exited 0** (0 errors, 0 warnings).
5. `git diff --check`: **exited 0**.
6. `pnpm build` (`next build --webpack`): **exited 0** (`Compiled successfully in 108s`, `Finished TypeScript in 80s`, static/partial pages generated).

## 5. Stale Pending-Run Lifecycle Findings (Audit Only)

1. **Where pending runs are created**:
   - Inside the claim transaction in `extractSubmissionVersionReferencesService` (`insertPendingRun` in `src/actions/references.ts`), inserting into `reference_extraction_runs` with `status: "pending"`, `parserName: "regex"`, `startedAt: defaultNow()`, and `completedAt: null`.
2. **Every path changing a run to success or failure**:
   - Post-parse revalidation transaction (`completeRunWithReferences` -> `result.status` + `completedAt`, or `markRunFailed` -> `"failed"` + `completedAt`, both conditioned on `id = runId AND status = "pending"`).
   - `catch (extractionError)` -> `markRunFailedOutsideTx(runId, getErrorMessage(extractionError))` -> `"failed"` + `completedAt`.
3. **Timeout, process termination, and storage-service failure**:
   - Storage-service HTTP failure or `StorageServiceClient` timeout (`Math.max(timeoutMs, 120_000)`) throws into `catch (extractionError)` and marks the run `failed` as long as the Node process remains alive.
   - Process crash, OOM kill, container restart, or serverless execution timeout leaves the row in `status = "pending"` with `completedAt = NULL` indefinitely. Because `hasPendingRun` blocks whenever any `pending` row exists on `versionId`, subsequent extractions for that version are permanently blocked.
4. **Can the application reliably tell if a parser request is still active?**:
   - **No.** `reference_extraction_runs` only records `startedAt` and `completedAt` (no `claimToken`, `leaseExpiresAt`, `heartbeatAt`, or `workerId`), and `storage-service` `POST /process/extract-references-regex` is synchronous over HTTP with no job registry.

## 6. Recommended Stale Pending-Run Recovery Design (Not Implemented)

### Approach Comparison

- **Explicit timeout & failure transition only**: Already present via `StorageServiceClient` timeout, but does not survive process termination.
- **Heartbeat updates**: Unnecessary write amplification for synchronous ~120s HTTP extraction calls.
- **Background reconciliation alone**: Leaves a window between crash and sweep where editors are blocked; still needs an expiration timestamp.
- **Recommended: Leased Claim + Claim-Time Conditional Reclaim + Fencing Token**:
  1. **Schema additions** on `reference_extraction_runs` (via a future approved migration):
     - `claimToken varchar(64)` (random per-claim token)
     - `leaseExpiresAt timestamp` (set at claim time to `NOW() + LEASE_TTL_MS`, e.g., `180_000` ms — comfortably exceeding the `120_000` ms `StorageServiceClient` HTTP timeout)
  2. **Claim-time conditional reclaim** (inside the `submissions` `.for("update")` claim transaction):
     - If an existing `pending` run has `leaseExpiresAt > now`: reject as `"already running"`.
     - If an existing `pending` run has `leaseExpiresAt <= now`: atomically update it to `status = "failed"`, `errorMessage = "Extraction lease expired before completion."`, `completedAt = now` with `WHERE id = pendingRun.id AND status = "pending" AND leaseExpiresAt <= now`, then insert the new `pending` run with a fresh `claimToken` and `leaseExpiresAt`.
  3. **Fencing token on completion/failure**:
     - Condition `completeRunWithReferences`, `markRunFailed`, and `markRunFailedOutsideTx` on `WHERE id = runId AND status = "pending" AND claimToken = claimToken`. A zombie worker whose lease expired and was reclaimed cannot overwrite or fail a newer run.
  4. **Optional read-time/background cleanup**:
     - `getSubmissionVersionReferences` (or a periodic sweep) can surface expired pending runs cleanly without holding locks during reads.
  5. **Migration & regression tests needed**:
     - Future migration adding nullable/backfilled `claim_token` and `lease_expires_at` (with index on `(version_id, status, lease_expires_at)`).
     - Tests for: active lease still blocking concurrent claims, expired lease reclaimed deterministically, zombie worker fenced out by `claimToken` mismatch after reclaim, and zero duplicate candidates saved.

## 7. Remaining Risks

- Migration `0017_reference_excluded.sql` and `0018_reference_extraction_lease.sql` remain intentionally unapplied; `excluded` stays blocked at both UI and server-action layers until explicitly approved and applied.
- Live MySQL integration tests for `reference_extraction_runs` are not part of the no-DB `pnpm test` script.

## 8. Phase 1 Closeout Addendum (Stale Pending-Run Recovery & Build Verification)

- **Branch & HEAD**: `dev` at `55a5a819302200319c6c12fcffb438b8ae4fb90c` (`storage-service` on `dev` at `58695bf9a048417bbed839b678c75e4e6ebef940`, clean).
- **Implemented locally (uncommitted on `dev`)**:
  - `src/db/schema.ts`: Added `claimToken` (`varchar(64)`), `leaseExpiresAt` (`timestamp`), and `idx_ref_run_version_status_lease`.
  - `drizzle/0018_reference_extraction_lease.sql` & `drizzle/meta/_journal.json`: Added and journaled migration `0018` (not applied to DB).
  - `src/features/submissions/lib/reference-review-policy.ts`: Added `REFERENCE_EXTRACTION_LEASE_TTL_MS = 180_000` and `isReferenceExtractionLeaseActive()`.
  - `src/features/submissions/lib/reference-extraction-service.ts` & `src/actions/references.ts`: Implemented leased claim, claim-time reclaim of expired pending runs, and `claimToken` fencing on completion and failure paths.
  - `src/features/submissions/lib/reference-review-policy.test.ts` & `src/features/submissions/lib/reference-extraction-service.test.ts`: Added lease-activity unit tests and Group I recovery/fencing tests.
- **Final Verified Validation Results**:
  - `pnpm test`: **exited 0** — **131 passed, 0 failed** (including Group I recovery & fencing tests and lease policy tests).
  - `pnpm typecheck` (`tsc --noEmit`): **exited 0**.
  - `pnpm exec eslint src/actions/references.ts src/features/submissions/lib/reference-review-policy.ts src/features/submissions/lib/reference-review-policy.test.ts src/features/submissions/lib/reference-extraction-service.ts src/features/submissions/lib/reference-extraction-service.test.ts --max-warnings=0`: **exited 0**.
  - `pnpm exec drizzle-kit check`: **exited 0** (`Everything's fine`).
  - `git diff --check`: **exited 0**.
  - `pnpm build` (`next build --webpack`): **exited 0** (`Compiled successfully in 21.2s`, `Finished TypeScript in 14.0s`, duration `55s`).

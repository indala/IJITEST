# Task 2 — Reference Editorial Safeguards

Date: 8 December 2026

## Repository verification

- Repository: `Z:\projects\IJITEST Main\IJITEST`
- Branch: `dev`
- Upstream: `origin/dev`
- Starting HEAD: `6f1fed06eda63ef1ab24e6e650aa2c16910d1036`
- Working tree was clean before work began.
- No branch switching.

## Implemented

### 1. Review-stage authorization and status policy

- Extracted and tested `isReferenceStaffRole()`; only `admin` and `editor` are accepted.
- Extraction remains restricted to `submitted`, `editorAssigned`, `underReview` and `revisionRequested`.
- Reference review now rejects all post-acceptance/non-review states.

### 2. Latest-version and latest-run ownership

- `reviewSubmissionReference()` now runs its checks and update inside a transaction that locks the parent submission row.
- It reloads the latest submission version and the latest extraction run for that version.
- It rejects candidates from older versions, superseded extraction runs, pending runs and unsuccessful runs.
- The update predicate also includes the candidate's submission, version and run IDs.
- The editor's corrections, verification status, `verifiedByUserId` and `verifiedAt` are persisted together.

### 3. Concurrent extraction protection

- Extraction claim is now a transaction that locks the parent submission row.
- It checks that the requested version is the latest version.
- It checks for an existing pending run before inserting a new pending run.
- The parent-row lock serializes competing extraction claims for the same submission.
- The reviewer PDF, blinded source and their verification records are checked and locked during the claim.

### 4. Revalidation after parsing

After storage-service returns, the action locks the submission and rechecks:

- The submission is still in a pre-acceptance review state.
- The extracted version is still the latest version.
- This extraction run is still the latest run.
- The reviewer PDF record is unchanged.
- Both blinding snapshots remain current and hash-bound.
- The reviewer PDF still points to the exact blinded source.
- The reviewer PDF SHA-256 still matches the hash sent to storage-service.

If any condition changed while parsing was running, the run is marked failed and no candidate references are saved.

### 5. Exclusion remains disabled

- Migration `0017_reference_excluded.sql` remains unapplied.
- The Exclude UI control remains disabled.
- The server action now also rejects `excluded`, so a caller cannot bypass the disabled UI.
- No database was queried for migration readiness and no migration was applied. Explicit approval and target development DB verification are still required.

## Files changed

- `src/actions/references.ts`
- `src/features/submissions/lib/reference-review-policy.ts`
- `src/features/submissions/lib/reference-review-policy.test.ts`

## Verification

- `pnpm typecheck`: passed.
- `pnpm test`: passed — 120 tests, 0 failures.
- `pnpm exec drizzle-kit check`: passed.
- Targeted ESLint on all three changed files: passed, 0 warnings.
- `git diff --check`: passed.

### Build status

- `pnpm build` was attempted.
- The MWS terminal call timed out after 120 seconds and terminated the child process.
- Therefore the Next.js production build is **not verified**; this is not recorded as a successful build.

## Tests added

Policy regression tests cover:

- Admin/editor versus author/reviewer/anonymous role policy.
- Pre-acceptance status restrictions.
- Duplicate pending extraction claims.
- Reviewer PDF to blinded-source ID binding.
- File URL, size, version and SHA-256 snapshot verification.
- Latest-version and latest-run ownership.
- Rejection of pending/failed runs and accepted submissions.
- Year and confirmation metadata validation.
- Exclusion rejection while migration 0017 remains pending.

## Remaining work / limitations

1. These are policy-level regression tests. A DB-backed or dependency-injected server-action integration test suite is still needed to exercise the actual transaction/query orchestration, authorization responses and audit-field persistence.
2. A process crash after creating a pending run can leave that run pending indefinitely. The current concurrency guard intentionally blocks another run; a lease/recovery policy needs a separate design and tests before automatically expiring pending runs.
3. The Next.js production build needs to be rerun in CI or a terminal session with a longer execution window.
4. Migration 0017 must not be applied until the intended development database and its migration history/schema are verified and explicitly approved.

## Safety and Git state

- No database changes.
- No migrations applied.
- No production changes or deployment.
- No commits or pushes.
- Final branch: `dev`, tracking `origin/dev`.
- Final HEAD remains `6f1fed06eda63ef1ab24e6e650aa2c16910d1036`.
- Three modified files listed above; no staged or untracked files.

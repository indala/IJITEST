# Archive Reference Extraction — Production Debugging & Error-Surfacing Fix

**Date:** 10 December 2026  
**Branch:** `dev` (from `af140fd`, uncommitted; no commits, pushes, or DB migrations applied)

---

## 1. Root-Cause Findings

1. **DB & Storage-Service Evidence**:
   - `submissions` id `58` (`IJITEST-2026-011`, `status = 'published'`), `submission_versions` id `12`, and `submission_files` id `173` (`file_type = 'pdfVersion'`, `content_sha256 = NULL`) all satisfy `extractPublishedArchiveReferencesService()` claim preconditions.
   - `reference_extraction_runs` had **0 rows** in `u116573049_ijitest_db`, and `api.ijitest.org` (`POST /process/extract-references-regex`) had **0 incoming requests** and **0 errors** in Hostinger logs.
   - Because `extractPublishedArchiveReferencesService()` commits the `pending` row *before* calling `downloadFileFromStorage()` or `extractReferencesRegex()`, 0 rows proves execution never completed the claim transaction (either rejected at the Next.js Server Action transport/origin layer before reaching the service, or rejected at `Unauthorized` before `withTransaction`).
2. **UI & Service Error-Surfacing Gaps**:
   - `ArchiveReferencesPanel.tsx` called `extractPublishedArchiveReferences(submissionId)` inside `startTransition` without `try/catch`, so thrown Server Action/network/stale-deployment errors produced no toast or inline error.
   - `ArchiveReferencesPanel.tsx` did not render `run.errorMessage` for failed runs.
   - `extractPublishedArchiveReferencesService()` did not log auth/claim rejections and rethrew storage-service/download errors to `serverError()`, hiding the specific failure message behind a generic error string.

---

## 2. Changes Implemented (on `dev`)

- **[ArchiveReferencesPanel.tsx](file:///e:/mohan/lab/IJITEST/src/features/archives/components/ArchiveReferencesPanel.tsx)**:
  - Wrapped `extractPublishedArchiveReferences(submissionId)` in `try/catch` inside `handleExtract()`, surfacing both returned errors and thrown Server Action errors via `toast.error` and an inline error banner.
  - Displayed `run.errorMessage` when `run?.status === "failed"`.
- **[reference-extraction-service.ts](file:///e:/mohan/lab/IJITEST/src/features/submissions/lib/reference-extraction-service.ts)**:
  - Added structured `console.warn` / `console.error` diagnostics in `extractPublishedArchiveReferencesService()` (no secrets logged).
  - Returned `actionError(message)` after `markRunFailedOutsideTx()` in the `catch` block around `downloadFile` / `extractReferencesRegex` so staff see the exact error in the UI.
- **[reference-extraction-service.test.ts](file:///e:/mohan/lab/IJITEST/src/features/submissions/lib/reference-extraction-service.test.ts)**:
  - Added Test L verifying that storage-service/download failures in `extractPublishedArchiveReferencesService()` mark the run `failed` and return the exact error message.

---

## 3. Verification Results

- `pnpm test`: **exited 0** — **150 passed, 0 failed**.
- `pnpm typecheck` (`tsc --noEmit`): **exited 0**.
- Targeted ESLint (`--max-warnings=0`): **exited 0** (0 errors, 0 warnings).
- `git diff --check`: **exited 0**.
- `pnpm build` (`next build --webpack`): **exited 0** (`30s`; compiled in `11.0s`, TypeScript in `3.9s`, 177 static/partial pages generated).

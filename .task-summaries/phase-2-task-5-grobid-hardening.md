# IJITEST Phase 2 — Task 5: Post-Acceptance GROBID Hardening

**Date:** 10 December 2026
**Status:** Security hardening implemented; end-to-end publishing integration intentionally not completed because the accepted-file integrity contract is missing.

## Repository state

- IJITEST: `dev`, HEAD `55a5a819302200319c6c12fcffb438b8ae4fb90c`; existing Phase 1/2 changes preserved, additional uncommitted change in `src/lib/storage-service-client.ts`.
- storage-service: `dev`, HEAD `58695bf9a048417bbed839b678c75e4e6ebef940`; previously clean, now four uncommitted GROBID hardening files.
- No branch switches, commits, pushes, merges, deployments, database writes, or migrations applied.

## Implemented security hardening

### storage-service

- `GROBID_URL` is now fail-closed: it must be an absolute HTTPS URL, contain no credentials/query/fragment, have no non-root path, and its exact hostname must appear in `GROBID_ALLOWED_HOSTS`.
- GROBID health and extraction requests use `redirect: 'error'` so a configured endpoint cannot redirect the manuscript upload to another host.
- `process/extract-references` now requires `expectedSha256`; storage-service hashes the exact stored source bytes and rejects a mismatch before conversion or GROBID submission.
- If `cachedPdfPath` is supplied, `expectedCachedPdfSha256` is also required and verified. Invalid/mismatched cached PDFs are rejected rather than silently falling back to another file.
- GROBID TEI response reading is bounded by `GROBID_MAX_RESPONSE_BYTES` (default 20 MiB); oversized responses are cancelled and rejected.
- Added tests for HTTPS host allowlisting, source checksum mismatch, and oversized TEI responses.

Files changed:
- `src/process/grobid/grobid.service.ts`
- `src/process/grobid/grobid.service.spec.ts`
- `src/process/dto/process-path-query.dto.ts`
- `src/process/process.controller.ts`

### IJITEST client contract

- `StorageServiceClient.extractReferences()` now requires the source SHA-256 and requires a separate cached-PDF SHA-256 whenever a cached PDF URL is provided.
- No current IJITEST action calls `extractReferences()`; the method is an API client boundary only.
- `src/lib/storage-service-client.ts`

## Verification

- storage-service focused Jest: `src/process/grobid/grobid.service.spec.ts` — 1 suite, 10 tests passed.
- storage-service `pnpm exec tsc --noEmit` — passed.
- storage-service targeted ESLint with `--max-warnings=0` — passed, 0 warnings.
- storage-service `git diff --check` — passed.
- IJITEST MWS TSC watcher — 0 errors.
- IJITEST targeted ESLint on `production-service.ts` and `storage-service-client.ts` — passed, 0 warnings.
- IJITEST `git diff --check` — passed.
- IJITEST production build was run immediately before Task 5 client-contract changes and exited 0; build-time DB query errors remain expected because migration 0019 is not applied. The build was not rerun after the signature-only client change; MWS TSC verified the changed client.

## Why end-to-end publishing integration is not yet safe

- `submission_files` currently stores `fileUrl`, `fileSize`, and `versionId`, but no immutable content SHA-256.
- `submission_file_blinding_checks.fileSha256` is a blinding-review attestation, not a generic accepted-manuscript integrity record. Reusing it for accepted publishing files would conflate two different security concepts.
- The new storage-service API correctly requires a pre-existing expected checksum. IJITEST cannot currently provide a trustworthy checksum for an accepted `mainManuscript`/`pdfVersion` without adding a file-integrity snapshot at upload time or an equivalent immutable verification record.
- A hash calculated only immediately before extraction would not establish that the file matches the accepted-version snapshot; it would merely trust whatever bytes happen to be at the storage path at that moment.
- The accepted-only GROBID extraction flow also needs a claim/lease and post-parser revalidation, analogous to review-stage extraction, before inserting `parserName = 'grobid'` references.
- No private GROBID endpoint has been verified/configured. Public GROBID demos must not receive unpublished or accepted manuscripts.

## Required next step

Before adding the accepted-only extraction action, design and implement an immutable SHA-256 snapshot for `submission_files`, populated when each file is stored. Generate a migration but do not apply it without approval. Then add an accepted-only GROBID run that binds the exact accepted version and file row, uses the existing extraction lease/fencing pattern, verifies the source checksum in storage-service, and revalidates the accepted version/file binding before saving candidates.

Do not proceed to Task 6 (JATS 1.3 generation) until this publishing-stage reference import path is complete and editorially reviewed references can be frozen into the production-version snapshot.

## Environment policy

- Leave `GROBID_URL` unset until a private, confidentiality-appropriate GROBID service is provisioned.
- When provisioned, set `GROBID_ALLOWED_HOSTS` to the exact hostname only; do not allow public demo hosts.
- No public GROBID endpoint was called during this work.

---

## Follow-up implementation — accepted-version integrity and GROBID workflow

**Updated:** 10 December 2026

The original blocker is now addressed in the local dev worktree. This extends the earlier hardening work; it does not supersede the no-public-GROBID policy.

### IJITEST changes

- Added nullable submission_files.content_sha256 / Drizzle property contentSha256 and migration 0020_submission_file_content_sha256.sql.
- New upload flows capture SHA-256 from the exact uploaded bytes for:
  - initial manuscript and optional blinded manuscript;
  - author revision manuscript and optional blinded manuscript;
  - tracking-portal revision manuscript;
  - camera-ready final manuscript;
  - manually uploaded pdfVersion.
- Generated conversion PDFs without an independently captured checksum are not passed as cached PDFs to GROBID. The accepted source manuscript remains the extraction input.
- Legacy accepted manuscripts with a null checksum are downloaded from the private storage service, hashed, and conditionally persisted only after rechecking the accepted version, file row, and URL.
- Added extractAcceptedSubmissionReferencesService and the server action extractAcceptedSubmissionReferences.
  - Admin/editor only.
  - Requires submission status accepted/published and an article_productions.accepted_version_id binding.
  - Uses the existing pending-run lease, claim token fencing, expired-run recovery, and post-parser state revalidation.
  - GROBID receives the expected source SHA-256; storage-service independently verifies stored bytes.
  - Candidate references remain unverified.
- Reference review now permits accepted/published candidates only when they belong to the exact accepted production version; review-stage regex rules remain pre-acceptance only.
- The production editor now reuses ReferenceExtractionPanel for accepted-manuscript GROBID extraction and editorial correction/confirmation.

Files additionally changed include src/db/schema.ts, src/actions/references.ts, submission upload actions, reference extraction/review services and tests, and the production editor panel.

### storage-service configuration correction

- Added GROBID_ALLOWED_HOSTS and GROBID_MAX_RESPONSE_BYTES to validated Nest configuration so the GROBID service actually receives these values through ConfigService.
- Configuration now rejects HTTP GROBID URLs and requires an exact hostname match in the allowlist.
- Added configuration tests and private-GROBID setup documentation in README.md.
- .env.example is ignored by the repository's existing .gitignore; its local example was updated, and the tracked README now documents the same configuration.

### Updated verification

- IJITEST reference extraction + review policy tests: **29 passed**.
- IJITEST pnpm exec tsc --noEmit: passed.
- IJITEST targeted ESLint with --max-warnings=0: passed.
- IJITEST git diff --check: passed.
- storage-service focused Jest (configuration, GROBID service, process controller, JATS validator): **27 passed**.
- storage-service pnpm exec tsc --noEmit: passed.
- storage-service targeted ESLint with --max-warnings=0: passed.
- storage-service git diff --check: passed.

### Remaining operational gates

- Migrations 0018, 0019, and 0020 are local only and have **not** been applied to any database.
- The accepted GROBID action depends on article_productions from migration 0019 and submission_files.content_sha256 from migration 0020; it cannot run against a database that has not received those migrations.
- No private GROBID endpoint has been provisioned or verified. Keep GROBID_URL unset. The action must fail closed until a private HTTPS endpoint and exact hostname allowlist are configured.
- No database writes, migration application, commit, push, or deployment were performed.

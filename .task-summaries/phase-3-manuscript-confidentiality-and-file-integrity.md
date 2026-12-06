# Phase 3 — Manuscript confidentiality and reviewer file integrity

Date: 2026-12-06
Repository: `Z:\projects\IJITEST Main\IJITEST`
Branch: `main`
Base commit: `90e9be5` (`fix: secure public author submission verification`)

## Scope

Addressed the confirmed double-blind review file-access gaps without changing production data, credentials, or deployments.

## Changes made locally

1. Added a dedicated `reviewerPdf` submission file type.
   - Added `drizzle/0013_reviewer_pdf.sql` and a matching journal entry.
   - Migration is local only and has NOT been applied to any database.

2. Reviewer PDF generation is now isolated from publication PDFs.
   - Added `autoSyncBlindedManuscriptToReviewerPdf`.
   - The reviewer conversion action reads only `blindedManuscript`; it never falls back to `mainManuscript`.
   - Reviewer assignment requires a blinded manuscript and creates/uses `reviewerPdf`.
   - Manual reviewer PDF uploads are limited to 25 MB and checked for the PDF magic header.
   - The reviewer registry reads only `reviewerPdf`; generic `pdfVersion` records are no longer treated as reviewer-safe.
   - Existing generic `autoSyncManuscriptToPdf` remains for its admin/publication PDF workflow.

3. Tightened reviewer file authorization.
   - Reviewer file requests must match the assigned submission AND exact version.
   - The latest review round must be accepted or completed; assigned/declined rounds are denied.
   - The latest round is selected to avoid an earlier accepted round overriding a later declined round.
   - Reviewer file allowlist includes blinded manuscript, dedicated reviewer PDF, and supplementary files; excludes main manuscript, generic PDF version, payment proof, copyright form, and title page.

4. Updated assignment UI.
   - Labels the asset as a blinded reviewer PDF.
   - Shows a warning and disables PDF selection/conversion when no blinded manuscript exists.
   - Uses the dedicated reviewer PDF asset rather than any generic PDF.

5. Added policy tests for reviewer-safe file types and accepted/completed assignment status.

## Validation

- `pnpm test`: 90 passed, 0 failed.
- `pnpm typecheck`: passed.
- `pnpm lint`: passed with `--max-warnings=0`.
- `git diff --check`: passed.
- `pnpm build`: compilation and TypeScript passed, but page-data collection failed because `DB_HOST` is missing from this laptop's local environment. No environment values were changed.
- Browser MCP read-only smoke checks against production:
  - Homepage rendered with the expected IJITEST title after an initial browser-check challenge.
  - `/login` rendered with the expected Portal Access page.
  - Anonymous request to a deliberately nonexistent private submission file returned HTTP 401.
  - No authenticated reviewer workflow was exercised. Production is still on the previously deployed code, not these local Phase 3 changes.

## Important release considerations

- Apply `0013_reviewer_pdf.sql` only after review and an appropriate database backup.
- Existing reviewer assignments that rely only on legacy `pdfVersion` records will not automatically gain a `reviewerPdf`. Editors must regenerate a reviewer PDF from the blinded manuscript before those assignments can use the new reviewer-only document path.
- A manually uploaded PDF is signature-checked, but software cannot prove its contents are anonymized. Editorial staff must verify the reviewer copy before assignment.
- Browser-level tests with authenticated author, accepted reviewer, declined reviewer, and cross-version access remain outstanding.
- Storage upload and DB transaction failure recovery remains in the next file-integrity/transaction phase.

## Change boundaries

- No production DB migration was applied.
- No production files, payment records, secrets, environment values, cron jobs, or deployments were changed.
- No commit or push was performed.
- Existing Phase 2 payment-integrity changes remain uncommitted.
- The two pre-existing untracked reconstructed documents under `docs/` were not edited or included.

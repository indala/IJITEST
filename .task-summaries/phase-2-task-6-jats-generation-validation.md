# Phase 2 — Task 6: JATS 1.3 generation and schema validation

**Updated:** 10 December 2026  
**Repositories:** `indala/IJITEST`, `indala/storage-service`  
**Branch:** `dev` in both repositories

## Implemented

### IJITEST — production JATS generation

- Added `production-jats-generator.ts`, which generates JATS 1.3 from an immutable `production_versions.metadata_snapshot` plus the reference snapshot bound to that production version.
- Article front matter includes journal metadata, ISSN, article/publisher IDs, DOI, title/subtitle, contributors, ORCID, affiliations, corresponding-author email, publication/issue metadata, copyright/license, canonical HTML self-URI, abstract, and keywords.
- Body output supports hierarchical sections and structured paragraph, list, quote, equation, and callout blocks.
- Figure, table, and supplementary assets are emitted from the asset snapshot. Tables use structured row/column data; figures include alt text.
- Reference list is generated from the exact immutable production reference snapshot. Raw citation text is retained alongside parsed author/title/source/year/volume/issue/pages/DOI/ISBN/URL fields.
- Article language names such as English/Telugu are normalized to BCP 47 language tags; unknown language values are rejected instead of silently defaulting.
- Canonical article URI uses `/article/{paperId-lowercase}`, matching the existing Crossref canonical URL pattern.
- Generated artifacts are uploaded to a version-specific immutable storage path, SHA-256 hashed, attached once to the pending production version, and recorded in the production audit log.
- Generation rechecks production stage, accepted manuscript version, draft revision, and artifact state inside the final transaction. Concurrent/stale generation attempts do not attach artifacts.
- Production advances from `jats_generation` to `jats_validation` only after the artifact is attached.
- Admin/editor action now generates and validates JATS. A separate retry action is available if the storage validator is temporarily unavailable. Validation errors are shown in the revision panel; an invalid artifact is not overwritten.

### Reference freeze safeguard

- Freezing a production revision now rejects any remaining `unverified` or `uncertain` candidates.
- Editorially `confirmed` and `unmatched` candidates are retained in the immutable snapshot; `excluded` candidates are omitted.
- This prevents unmatched-but-reviewed citations from silently disappearing and prevents uncertain/unverified candidates from being frozen.

### storage-service — official JATS XSD validator

- Added `POST /process/validate-jats`, protected by the existing internal API-key guard.
- The endpoint receives only a storage-relative path and expected SHA-256, reads the stored artifact, enforces a 10 MiB size limit, validates strict UTF-8, rejects DOCTYPE/entity declarations, verifies the exact stored checksum, and validates locally.
- Bundled the official NLM/NISO JATS 1.3 Journal Publishing XSD (MathML 2 edition), including all 35 XSD modules, preserving their relative paths.
- Added `xmllint-wasm` / libxml2 XSD validation. The schema assets are copied into the Nest production build at `dist/process/jats/schema`.
- No manuscript XML is sent to a public validator.
- Added API client method `validateJats` and connected it to the server-only production validation boundary. Only validator-produced status/issues are persisted; client callers cannot submit validation results.

## Verification

### IJITEST

- Full `pnpm test`: **142 passed, 0 failed**.
- Targeted reference extraction/review tests: **29 passed**.
- JATS generator tests: **3 passed**.
- `pnpm exec tsc --noEmit`: passed.
- Targeted ESLint with `--max-warnings=0`: passed.
- `git diff --check`: passed.
- `pnpm build`: exit code 0. Build-time public-page queries still report expected schema/database errors because migration 0019 has not been applied. The build also reports the pre-existing weak `BETTER_AUTH_SECRET` warning; replace it with a strong random secret before deployment.

### storage-service

- Focused Jest (configuration, GROBID service, process controller, JATS validator): **27 passed, 0 failed**.
- `pnpm exec tsc --noEmit`: passed.
- Targeted ESLint with `--max-warnings=0`: passed.
- `pnpm build`: passed.
- Verified `dist/process/jats/schema/JATS-journalpublishing1-3.xsd` exists and all 35 XSD modules are copied into the production build.
- The actual IJITEST generator output, including figure, table, supplementary material, and a structured reference, passes the official JATS 1.3 Publishing XSD test.

## Remaining gates / not performed

- Migrations `0018`, `0019`, and `0020` remain local and unapplied. The new generation flow depends on the production tables from 0019 and file checksum column from 0020.
- No MySQL integration run was possible without applying those migrations; no migration was applied.
- No private GROBID endpoint has been provisioned or verified. Keep `GROBID_URL` unset until a private HTTPS endpoint is available and its hostname is allowlisted. The publishing extraction action fails closed when GROBID is not configured.
- The HTML renderer, JATS-to-PDF renderer, Crossref citation-list output, OAI-PMH JATS metadata alignment, and public serving of the approved immutable JATS artifact remain to be completed.
- No production database writes, commit, push, or deployment were performed.

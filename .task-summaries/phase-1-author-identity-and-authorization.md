# IJITEST Phase 1 — Author Identity and Authorization

Date: 2026-12-05
Workspace: `Z:\projects\IJITEST Main\IJITEST`
Branch at start/end: `main...origin/main`

## Scope implemented

Phase 1 was limited to author identity and authorization for initial submissions, public revisions, and public final submissions. No production database, environment secret, deployment, commit, or push operations were performed.

### 1. Initial submission account association

Files:
- `src/actions/submit-paper.ts`
- `src/lib/submission-identity.ts`
- `src/lib/submission-identity.test.ts`

Changes:
- Normalize the submitted corresponding-author email to lowercase before validation and account lookup.
- Read the current server session before associating an existing user account.
- Reuse/update an existing user profile only when the authenticated session ID and email match the existing user and submitted email, and the account is active and email-verified.
- Reject existing-account association when the submitter is unauthenticated or does not own the account. The transaction throws a dedicated internal error so account/profile/submission writes are rolled back.
- A signed-in user's submission email must match the signed-in account email.
- New email addresses can still use the existing invitation/password-setup path.

The account-association rule is isolated in a pure helper and covered by tests for legitimate owner access, anonymous access, another user's session, email mismatch, inactive accounts, and unverified accounts.

### 2. Public revision and final-submission email verification

Files:
- `src/actions/submit-multimode.ts`
- `src/lib/tracking-code.ts`
- `src/lib/tracking-verification.ts`
- `src/features/submissions/components/RevisedSubmissionForm.tsx`
- `src/features/submissions/components/FinalSubmissionForm.tsx`

Changes:
- Added separate verification namespaces for revision and final submissions, isolated from tracking and payment verification codes.
- Added request-code server actions. Codes are sent only when the manuscript ID, registered corresponding-author email, and current workflow status are eligible.
- Request responses do not disclose whether a manuscript ID/email pair exists.
- Reused the existing `auth_verifications` table; no schema migration is required.
- Verification codes use the existing 6-digit generation and hash format, expire after 15 minutes, and allow at most five incorrect attempts.
- The existing row-lock transaction preserves single-use consumption under concurrent requests.
- Added a non-consuming verification check for the UI eligibility step. The actual revision/final upload consumes the code, so a browser-side verified state cannot authorize a direct server-action call.
- Code validation happens before manuscript lookup/details are returned.
- Added request and upload rate limits (revision upload already had a limit; final upload now has one).
- Updated both public forms to request a code, accept the 6-digit code, verify eligibility, and include the code in the final upload action.
- If an upload action fails after the code is consumed, the UI returns to verification so the author can request a fresh code.

### 3. Tests added/updated

- Added `src/lib/submission-identity.test.ts`.
- Extended `src/lib/tracking-code.test.ts` to prove revision/final identifiers are distinct from each other and from tracking.
- Added the new identity test to the `pnpm test` script in `package.json`.

## Validation status

- pnpm test: passed, 80 tests / 80 passed / 0 failed / 0 skipped.
- pnpm typecheck: passed (tsc --noEmit).
- pnpm lint: passed (eslint . --max-warnings=0).
- pnpm build: user confirmed the full production build passed on the local workstation after the earlier MWS build attempt was blocked by outbound HTTPS timeouts.
- git diff --check: passed.
- PAYMENT_TOKEN_SECRET is present and non-empty in the local .env; its value was not read or recorded. .env is ignored by Git.
- Browser-level OTP delivery and submission flows have not yet been exercised with a controlled author mailbox. Invalid, expired, reused and wrong-purpose cases are covered only to the extent of the current automated tests; end-to-end mail delivery remains unverified.
- No database migration or production database mutation was performed.
- No production deployment or production secret change was performed in this phase.

## Remaining verification before full operational sign-off

1. Exercise initial submission with a new email/no session, an existing email/no session, matching authenticated author, mismatched session/email, inactive and unverified accounts.
2. Test revision and final code delivery with a controlled author mailbox.
3. Confirm invalid, expired, reused and wrong-purpose codes are rejected, and a successful upload consumes the code.
4. Verify the email provider delivers the codes reliably and that the generic response does not leak manuscript existence.

## Git state

- No files staged.
- No commit or push.
- Existing untracked research documents were preserved:
  - `docs/IJITEST_INTERNATIONAL_PLATFORM_GOAL_AND_ROADMAP.md`
  - `docs/IJITEST_PHASE_1_INITIAL_RESEARCH_AND_BASELINE.md`
- New untracked files:
  - `src/lib/submission-identity.ts`
  - `src/lib/submission-identity.test.ts`

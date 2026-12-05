# IJITEST Phase 2 — Security Remediation Summary

Date: 2026-12-05

## Scope completed locally

### D — Notifications and push subscriptions
- Moved notification creation from the client-callable Server Actions module into server-only src/lib/notification-service.ts.
- Updated all trusted server-side producers to call the internal service.
- Corrected web-push import to namespace form; removed unused push setup from the action module.
- Push unsubscribe now requires an authenticated session and deletes only the current user's endpoint.
- Push subscription payloads are validated; an endpoint already owned by another user cannot be reassigned by a different account.

### E — Retention cleanup
- Disabled both destructive cleanup cron endpoints; after valid CRON_SECRET authentication they return HTTP 410 and do not mutate database records or files.
- Replaced the shared cleanup implementation with an explicit no-op.
- Disabled the admin dashboard cleanup action while retaining its admin authorization check.
- Updated crons.md; cleanup endpoints must not be scheduled.
- No cleanup job was executed.

### F — Cron authentication
- /api/admin/purge-cache now accepts POST only.
- Removed query-string secret authentication; Bearer token comparison uses timingSafeEqual.
- Admin/editor session authorization remains available.
- Removed the hardcoded example secret from crons.md and documented header-based usage.

### G — Payment token hardening
- Removed the known hardcoded fallback and dependency on NEXTAUTH_SECRET.
- Added mandatory PAYMENT_TOKEN_SECRET validation (minimum 32 bytes).
- Tokens are HMAC-SHA256 signed, random-nonce, manuscript- and corresponding-author-bound, and expire after 30 minutes.
- Token digests are stored in the existing auth_verifications table; individual tokens can be revoked by deleting their registry row.
- The 15-minute email OTP remains single-use and is consumed before issuing the bearer token.
- Acceptance and payment reminder emails now link to the portal without embedding bearer tokens; the author completes email OTP verification there.
- Added docs/payment-token-security.md.

## Additional dependency audit
- pnpm audit exposed a new low-severity minimatch advisory in the lockfile.
- Added a scoped pnpm override to minimatch 11.0.10 and regenerated the lockfile.
- pnpm audit now reports no known vulnerabilities.

## Validation
- pnpm test: 75 passed, 0 failed.
- pnpm typecheck: passed.
- pnpm lint: passed with zero warnings.
- pnpm audit: no known vulnerabilities.
- git diff --check: passed (only existing CRLF normalization warnings).
- pnpm build: passed.

## Configuration requiring owner action
- Local .env was checked without printing secret values: PAYMENT_TOKEN_SECRET is not configured.
- Configure a cryptographically random value of at least 32 bytes in local and production environments before enabling public OTP-based payment access.
- Do not reuse BETTER_AUTH_SECRET or expose the value through a public variable.
- Build still warns that the existing BETTER_AUTH_SECRET is weak/short. No secret was changed.

## Safety / Git
- No database migrations or pushes.
- No database data operations or cleanup execution.
- No production queries, secret changes, deployment, commit, or push.
- Pre-existing and unrelated working-tree changes were preserved.

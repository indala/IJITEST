# Payment access token configuration

The payment portal requires a dedicated server-only environment variable:

- `PAYMENT_TOKEN_SECRET`: at least 32 bytes of cryptographically random data.
- Generate a value with `openssl rand -base64 48` or an equivalent cryptographically secure generator.
- Configure the same value in every application instance that validates payment access.
- Never expose this value through a `NEXT_PUBLIC_*` variable, browser bundle, source control, logs, or support messages.
- Rotating this secret immediately invalidates all outstanding payment access tokens.

Payment access tokens are manuscript- and corresponding-author-bound HMAC-SHA256 bearer credentials with a 30-minute lifetime. Their SHA-256 digests are stored in the existing Better Auth `auth_verifications` table; the raw token is never stored. Deleting the matching verification row revokes an individual token. Expired rows for the same token identifier are removed when a replacement token is registered.

Acceptance and payment reminder emails link to the payment portal without embedding a bearer token. The author must complete email verification there. The email verification code expires after 15 minutes and is single-use; the issued payment access token remains usable until expiry or revocation so the payment page and provider actions can share the verified session.

No schema migration is required because the existing verification table is reused.

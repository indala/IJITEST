# Phase 2 — Payment Integrity

Date: 2026-12-06
Repository: `indala/IJITEST`
Branch: `main`
Status: Local implementation and automated validation complete; not committed or pushed.

## Scope completed

- Razorpay checkout no longer relies on email-only author identity. Checkout requires an authorized owner/staff session or a valid payment token.
- Razorpay checkout amount is taken from configured/recorded APC data; no hardcoded INR 2,500 fallback in the Razorpay action. Razorpay is restricted to INR.
- Razorpay callback verifies the checkout signature, local pending order association, and provider-fetched payment ID, order ID, captured status, exact amount, and currency before settlement.
- Razorpay settlement uses a transaction with a row lock and pending-state recheck; duplicate successful callbacks are handled idempotently.
- Manual settlement is blocked for provider-managed payment methods such as Razorpay and PayPal. Manual settlement remains available for bank transfer/manual records and requires a transaction reference.
- Public final submission UTR/receipt evidence creates or updates a `pending` bank-transfer record; it does not mark the payment paid. Settled/waived payments cannot be replaced by final-upload evidence.
- Payment status transitions are constrained to pending→paid, pending→failed, and paid→verified. The policy is extracted into `src/lib/payment-policy.ts` and unit-tested.
- Waivers are admin-only, reject already settled/waived records, and write an audit entry.
- Admin payment listing now includes the latest version's uploaded payment proof and displays UTR/reference and receipt link.
- File proxy reviewer allowlist is centralized and tested. Reviewers cannot access `paymentProof`, unblinded `mainManuscript`, or `copyrightForm` files. Authors are still restricted to their own submission files; admin/editor retain staff access.
- Added Razorpay validation and payment policy tests; updated the `pnpm test` script.

## Validation

- `pnpm test`: 89 passed, 0 failed.
- `pnpm typecheck`: passed.
- `pnpm lint`: passed (`--max-warnings=0`).
- `pnpm build`: passed.
- `git diff --check`: passed.
- Build continues to emit the pre-existing Better Auth warning that `BETTER_AUTH_SECRET` is weak/short. No secret or environment value was changed.

## Not performed

- No production payment records or database schema changed.
- No credentials, environment variables, or payment provider settings changed.
- No deployment, commit, or push performed.
- No live/test-mode Razorpay transaction or browser-level authorization test performed.

## Remaining verification before release

1. Run a controlled Razorpay test-mode transaction: captured payment, authorized-but-not-captured, mismatched amount/currency/order, failed provider fetch, and duplicate callback.
2. Browser-test admin/editor access to a payment receipt, corresponding-author access to their own evidence, and denial for another author and an assigned reviewer.
3. Add action-level integration tests with a test database for final-upload UTR/proof persistence, pending-only status, audit actor, and payment transition transaction behavior.
4. Verify the payment-proof query returns the correct latest-version receipt for submissions with multiple versions and multiple uploaded files.

## Working tree notes

- Phase 2 changes remain uncommitted on `main`.
- These two pre-existing untracked reconstructed docs were intentionally left untouched:
  - `docs/IJITEST_PHASE_1_INITIAL_RESEARCH_AND_BASELINE.md`
  - `docs/IJITEST_INTERNATIONAL_PLATFORM_GOAL_AND_ROADMAP.md`
- No unrelated files were intentionally modified.

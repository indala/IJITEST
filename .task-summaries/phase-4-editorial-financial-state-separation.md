# Phase 4 — Gate A: Editorial and Financial State Separation

**Date:** 2026-12-06  
**Repository:** `indala/IJITEST`  
**Branch:** `main`  
**Status:** Gates A, B, and C implemented locally; not committed or pushed. Database migrations are prepared but not applied.

## Approved model

- Submission status is the editorial/publication lifecycle.
- Payment status is the APC/finance lifecycle.
- APC invoice/payment actions are available only after formal acceptance.
- Payment settlement, verification, and waiver never create or change editorial acceptance.
- Existing four-role decision remains: admin, editor, reviewer, author. Finance operations are admin-only; authors retain access to their own payment workflow.

## Changes implemented

1. **Editorial decision**
   - `decideSubmission` now writes `accepted` or `rejected` regardless of APC amount.
   - Persists `finalDecision`, `decisionAt`, and `decisionBy`.
   - Removed APC amount lookup and payment-row creation from the editorial decision transaction.
   - Acceptance event metadata contains the editorial decision only; no APC amount/free-status data.
   - Acceptance email now links to the author dashboard and no longer offers a payment CTA.
   - Acceptance notification is editorial-only (`paper_accepted`).

2. **Invoice/payment eligibility**
   - `initializePayment` requires submission status `accepted` or `published` before creating/updating a payment request.
   - Added shared `isApcEligibleSubmissionStatus` policy and tests.
   - Payment portal verification and Razorpay/PayPal order/payment paths require an accepted/published manuscript.
   - The admin accepted-unpaid list includes accepted and published submissions without payment rows, pending rows, or failed rows.

3. **Payment events are financial-only**
   - Manual payment verification no longer changes `submissions.status`.
   - PayPal and Razorpay settlement callbacks no longer change `submissions.status`.
   - Waiver requires accepted/published status and no longer changes editorial status.
   - New waiver writes clear `paid_at` instead of recording a waiver as a cash payment.
   - Added `payment_waived` notification type.

4. **Final submission**
   - Camera-ready upload, copyright form, UTR, and payment-proof submission no longer set `paymentPending`.
   - Final submission updates only `updatedAt` while the editorial status remains accepted.
   - Payment proof/UTR still creates or updates a pending financial record; it is not treated as settlement.

5. **UI and author-action indicators**
   - Removed the Payment Pending editorial tab/status display.
   - Author dashboards, progress, tracking, copyright eligibility, final-submission eligibility, and payment UI now use editorial status independently from payment status.
   - Submission detail displays editorial acceptance separately from payment state (invoice pending, payment received, verified, waived, failed, or no invoice recorded).
   - Author action count now counts revision requests plus pending/failed payment rows rather than using submission status as a proxy.

6. **Legacy compatibility**
   - Production inventory found zero current `paymentPending` submissions.
   - The MySQL enum value remains temporarily in schema to avoid an unnecessary enum migration in this gate.
   - Legacy `paymentPending` records can still progress to publication; their status label is normalized to “Accepted for Publication”.
   - No new application workflow writes or uses `paymentPending` as an editorial state.

## Validation

- `pnpm test`: **96 passed**
- `pnpm exec tsc --noEmit`: passed
- `pnpm lint`: passed (`--max-warnings=0`)
- No production database writes, migrations, deployments, or credential changes.
- `pnpm build` was not rerun after this Gate A work. The preceding local build attempt stopped at page-data collection because this laptop's `.env` lacks `DB_HOST`; no environment values were changed.

## Required integration/browser verification

- Accept a manuscript with non-zero APC: editorial status remains accepted; decision actor/time/finalDecision persist; acceptance email has no payment CTA.
- Reject a manuscript: finalDecision/reason history remains editorial and no APC invoice is issued.
- Invoice initialization on submitted/underReview/rejected manuscript is denied.
- Invoice initialization on accepted manuscript creates/sends the payment request.
- Razorpay captured callback and PayPal completed capture change only payment state.
- Manual bank-transfer verification changes only payment state.
- Waiver changes only payment state and writes `paid_at = NULL`.
- Camera-ready upload with and without UTR/receipt leaves editorial status accepted.
- Author dashboard action count updates for payment pending/failed and revision requests.
- Free APC configuration still allows editorial acceptance without an invoice.

## Remaining gates

- **Gate B:** browser/integration verification of the admin-only finance authorization and payment-evidence denial implemented locally below.
- **Gate C:** reviewer assignment completion/decline/revocation access lifecycle.
- **Gate D:** explicit per-file blinding verification.
- **Gate E:** same-reviewer continuity across revision rounds.
- **Gate F:** authenticated role-matrix and end-to-end browser tests.


### Additional correctness hardening

- Invoice setup now locks the submission row and existing payment row in a transaction before issuing/updating an invoice, so the acceptance eligibility check and financial record mutation are atomic.
- Waiver locks the submission row before validating acceptance and changing the payment record.
- The author dashboard now receives the configured APC amount and does not show a Pay Fee action for a zero-APC journal configuration.
- After Gate A edits, `pnpm test` remains 92/92, typecheck and lint pass.
- A local `pnpm build` attempt after Gate A did not return within the terminal tool's 120-second request window; the terminal child was terminated. No build success is claimed.


### Author action-count cache consistency

- Manual payment transitions now invalidate the corresponding author's action-count cache for every transition, not only the final `verified` transition.
- Final camera-ready submission invalidates the author action count after saving UTR/receipt evidence so pending financial work appears without waiting for cache expiry.


## Gate B ? Finance authorization and confidentiality (local implementation)

1. **Finance action authorization**
   - Payment listing, manual settlement/verification, invoice initialization/resend, secure payment-link generation, accepted-unpaid queries, and pending PayPal verification now require the admin role.
   - Payment receipt dispatch is available to admins and the corresponding author only.
   - Provider checkout permits admins or the corresponding author; a logged-in editor/reviewer cannot use a bearer payment token to bypass their role boundary.
   - Payment-page context is available to admins, the corresponding author, or an anonymous caller with the registered author's valid short-lived payment token. A logged-in editor/reviewer cannot use a token to bypass the role boundary.

2. **Submission data returned to editorial roles**
   - `getSubmissionById` and `getAllSubmissions` strip the `payment` relation and `paymentProof` file metadata from editor-facing results.
   - Reviewer submission detail also strips payment data and payment-proof metadata.
   - Authors retain access to their own payment data; admins retain full finance visibility.

3. **Private file proxy**
   - Admins retain full private-file access.
   - The invoice-download API now allows only admins and the corresponding author; editors are denied. Invoice PDFs are generated only for `paid`/`verified` payments, not waivers.
   - Editors must pass the editorial-file check; `paymentProof` is explicitly denied, including ambiguous paths that resolve to multiple file rows.
   - Reviewer allowlists remain separate; payment evidence is not reviewer-accessible.

4. **Editorial UI**
   - Editors see the editorial acceptance decision, not APC status or amounts.
   - Waiver controls are rendered only for admins; server-side waiver authorization remains admin-only.
   - Admins retain financial clearance and waiver controls in the submission detail.

5. **Receipt dispatch correctness**
   - Moved receipt generation/email into server-only `src/lib/payment-receipt.ts` for trusted provider callbacks and authorized actions.
   - The public `sendReceiptEmail` action performs admin/corresponding-author authorization before calling the internal helper.
   - Manual payment verification invokes the internal helper directly after its own admin authorization.
   - Tax receipts are now limited to `paid` or `verified` records. A waiver is not represented as money received and does not produce a tax receipt.
   - Razorpay/PayPal callbacks call the internal helper directly rather than invoking the user-facing server action without a session.

### Gate B validation

- `pnpm test`: **96 passed, 0 failed**.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm lint`: passed (`--max-warnings=0`) after the receipt-helper extraction and invoice/dashboard authorization changes.
- `git diff --check`: passed after the final implementation changes.
- No production DB writes, migrations, deployment, or credential changes.

## Gate C ? Reviewer assignment access lifecycle (local implementation)

1. **File-access policy**
   - Reviewer access now requires an `accepted` assignment; `assigned`, `declined`, `completed`, `revoked`, and `expired` states are denied.
   - Accepted assignments lose file access after the due date, evaluated against the journal's `Asia/Kolkata` calendar date.
   - File access remains bound to the exact submission version and the latest review round for that reviewer.
   - Reviewer submission-detail access now requires an accepted, unexpired assignment on the current latest version.
   - Completed assignments remain visible in the reviewer's history, but their manuscript download path is removed and the detail route denies access.

2. **Invitation lifecycle**
   - Invitation responses are accepted only while status is `assigned`; repeat accept/decline requests cannot change a prior response.
   - Expired invitation tokens or already-passed review deadlines transition the assignment to `expired`, clear the token, and invalidate reviewer counts.
   - Successful acceptance/decline clears the one-time invitation token and invalidates reviewer counts.
   - Review submission requires an accepted assignment and an active deadline. A preflight check prevents unauthorized/expired reviewers from uploading feedback files before the transaction-level recheck.

3. **Revocation**
   - Added `revoked` and `expired` assignment states to the schema and additive migration `drizzle/0014_review_assignment_lifecycle.sql`.
   - Added admin/editor `revokeReviewerAssignment`, which locks the assignment, permits revocation only for assigned/accepted states, clears invitation tokens, requires a reason, and records an audit event.
   - Added a Revoke action to the editorial reviewer list. Declined, completed, revoked, and expired assignments cannot be revoked again.
   - Revoked/declined/expired assignments no longer consume the six-active-reviewer assignment cap.

4. **Reviewer data scope**
   - `getActiveReviews` now always scopes reviewer-role callers to their own user ID, even if they omit the optional reviewer ID. Admin/editor callers retain staff-level access.
   - Reviewer performance metrics are scoped to the current reviewer; only admin/editor can view the full reviewer metrics set.
   - Reviewer queue and notification counts exclude expired invitations and overdue accepted assignments. Completed reviews remain visible as history without manuscript access.

### Gate C validation

- `pnpm test`: **96 passed, 0 failed**.
- `pnpm exec tsc --noEmit`: passed.
- `pnpm lint`: passed (`--max-warnings=0`).
- `git diff --check`: passed.
- Migration `0014_review_assignment_lifecycle.sql` is local only and has not been applied to any database.
- No production DB writes, deployments, or credential changes.

### Gate C remaining verification

- Authenticated browser tests for assigned ? accepted ? completed, declined, revoked, expired invitation, overdue accepted assignment, and cross-reviewer/cross-version access.
- Verify revoked reviewer loses access immediately after action and that reviewer queue counts update.
- Verify a completed reviewer can still see their own report history but cannot retrieve manuscript files or submission details.
- Confirm the new enum migration against a verified restorable backup before any deployment; do not apply it to production as part of this local work.

### Gate B remaining verification

- Authenticated browser tests with admin, editor, reviewer, and author sessions for admin payment routes/actions, payment context, receipts, submission detail payloads, and payment-proof file URLs.
- Verify anonymous OTP/payment-token access continues to work for the corresponding author and cannot be reused across manuscripts or owners.
- Razorpay/PayPal provider test-mode checks and automatic receipt email dispatch.
- Confirm no other editor-facing server action or repository returns payment rows, amounts, transaction references, invoice URLs, or payment-proof metadata.
- Full `pnpm build` and CI after all Gate A/B local changes. This workstation has no `DB_HOST` environment variable; the earlier build failed at page-data collection for that reason, so no post-Gate-B build was attempted.


## Gate D — Per-file blinding verification (local implementation)

- Added `drizzle/0015_submission_file_blinding_checks.sql` (not applied), `src/actions/blinding.ts`, and `BlindingVerificationPanel.tsx`.
- Enforces per-file checklist sign-off, SHA-256 content verification on reviewer file downloads, source `blindedManuscript` verification for `reviewerPdf`, and blocking of unverified reviewer assignments.

## Gate E — Reviewer continuity and controlled replacement (local implementation)

- `resubmitPaper` prepares carry-forward `review_assignments` for eligible (`completed` / `accepted`) previous-round reviewers with `invitationToken: null` so reviewers are not invited before Gate D verification of the new version completes.
- `verifySubmissionFileBlinding` atomically dispatches prepared revision invitations once Gate D passes, and `retryPendingRevisionInvitations` supports safe email retry without duplicate notifications or assignments.
- Added `replaceReviewerAssignment` (admin/editor only, mandatory reason, row-locked transaction, preserved outgoing history, author-redacted audit events) and UI replacement dialog.
- **GROBID policy alignment:** GROBID is not required for submission, screening, peer review, revision, or acceptance. Automated GROBID extraction is deferred to final production after formal acceptance once a private provider is available; unpublished manuscripts must never be sent to the public GROBID demo (which is restricted to public/synthetic/non-confidential dev/testing only).

### Gate D & E status
- Unit tests, `tsc --noEmit`, and `eslint --max-warnings=0` pass locally; authenticated browser and production verification (Gate F) remain pending.



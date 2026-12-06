# IJITEST Editorial Workflow — Implementation Gap Audit

**Date:** 2026-12-06  
**Repository:** `indala/IJITEST`  
**Branch:** `main`  
**Specification:** `docs/IJITEST_EDITORIAL_WORKFLOW_SPECIFICATION.md`  
**Audit type:** Read-only source inspection of the current local working tree

## 1. Executive result

The target specification is directionally sound and the Phase 2/3 work has improved payment-provider verification and reviewer-document isolation. However, the current implementation does **not** yet satisfy the approved workflow.

The highest-risk mismatches are:

1. Payment verification and payment waiver still mutate the editorial submission status to `accepted`.
2. Billing actions and data access still authorize editors; the private file route grants editors broad access to all submission files, including payment proofs.
3. There is no `finance` role in the current user-role enum.
4. Invoice initialization does not enforce formal editorial acceptance.
5. Completed reviewer assignments remain eligible for manuscript-file access.
6. Supplementary files are reviewer-allowlisted by type, without per-file blinding verification.
7. Reviewer continuity across revision rounds is not enforced or auditable in the assignment flow.

**Recommendation:** implement Gates A–C from the specification in separate reviewed changes, but first settle the finance capability model (dedicated role vs permission) and admin's default finance authority. Do not deploy or migrate production as part of this work.

## 2. Findings

### F-01 — Payment verification mutates editorial acceptance

**Severity:** Critical  
**Evidence:** `src/actions/payments.ts:114-130`

When a payment transitions to `verified`, the transaction reads the submission and sets `submissions.status = "accepted"` unless it is already published, retracted or rejected.

This makes finance settlement an editorial decision. A payment can therefore accept a manuscript regardless of the actual editorial decision history.

**Required correction:** remove all submission-status mutation from payment verification. Payment verification must update only the financial record and finance audit trail. The author notification must say financial clearance/payment verified, not imply acceptance unless the editorial state independently confirms acceptance.

### F-02 — Payment waiver mutates editorial acceptance

**Severity:** Critical  
**Evidence:** `src/actions/payments.ts:472-476`

The waiver transaction sets the submission status to `accepted` for nearly every non-terminal submission.

**Required correction:** waiver must update only the financial obligation and its audit trail. It must not create or alter an editorial decision.

### F-03 — Editors can read billing records and evidence

**Severity:** Critical  
**Evidence:**
- `src/actions/payments.ts:34-43` — `getPayments()` permits admin/editor.
- `src/actions/payments.ts:187-192` — `initializePayment()` permits admin/editor.
- `src/actions/payments.ts:371-379` — `getPaymentSecureLink()` permits admin/editor.
- `src/actions/payments.ts:387-396` — `getAcceptedUnpaidPapers()` permits admin/editor.
- `src/actions/payments.ts:541-545` — receipt generation permits admin/editor.
- `src/actions/payments.ts:841-846` — payment page context treats editor as staff-authorized.
- `src/actions/razorpay-actions.ts` and `src/actions/paypal-actions.ts` — provider order creation authorization includes editor.
- `src/features/payments/server/payment.repository.ts:22-62` — payment list includes amount, transaction reference, author identity, receipt URL and receipt filename.

The UI is not the security boundary. Direct invocation of these server actions can expose billing data to editors.

**Required correction:** create a shared finance authorization guard and use it consistently for finance reads/writes, provider order administration, receipt generation, invoice links and billing exports. Author-owned payment access remains limited to that author's own submission. Reviewers must have no billing access.

### F-04 — Private file route grants editors broad file access

**Severity:** Critical  
**Evidence:** `src/app/api/files/[...path]/route.ts:54-57`

The route immediately serves any private file to both admin and editor roles. This bypasses file-category authorization, including for `paymentProof` files stored under the submissions category.

**Required correction:** replace broad editor bypass with category-aware authorization. Editors may access editorial manuscript/review assets as required, but never payment proofs, invoices or financial evidence. Finance may access payment evidence without gaining manuscript/reviewer file access. Admin access must follow the explicitly approved audited policy.

### F-05 — No finance role/capability exists in current schema

**Severity:** High / design blocker  
**Evidence:** `src/db/schema.ts:15` user role enum currently contains `admin`, `editor`, `reviewer`, `author`. Invitation role enum at line 116 likewise has no finance role.

**Required correction:** before implementation, choose either:
- a dedicated `finance` role, with any necessary finance-scoped account administration; or
- granular finance permissions attached to selected users.

Do not add a new enum value or migrate the production database until the role design, account assignment process, invitation behavior, and migration/rollback plan are approved.

### F-06 — Invoice initialization has no formal acceptance gate

**Severity:** Critical  
**Evidence:** `src/actions/payments.ts:187-220`

`initializePayment()` checks whether an existing payment is already settled/waived, then inserts or resets a pending payment. The inspected function does not first verify that the submission has a recorded formal editorial acceptance.

**Required correction:** invoice creation must require a persisted formal acceptance decision. The gate must be enforced inside the same server-side workflow/transaction as invoice creation, not merely by filtering the admin page. Resending an existing invoice should also verify that the submission remains eligible and that the invoice is not invalidated by a later editorial state.

### F-07 — Reviewer access remains enabled after completion

**Severity:** High  
**Evidence:**
- `src/lib/payment-policy.ts:28-30` returns true for both `accepted` and `completed`.
- `src/app/api/files/[...path]/route.ts:214-223` uses this helper to authorize file access for the latest matching assignment.

**Required correction:** completed, declined, revoked and expired assignments must deny manuscript-file access by default. Only accepted/active assignments should grant access to the exact version and verified reviewer-safe assets. Any exceptional retention access must be explicit, time-limited and audited.

### F-08 — Supplementary files are not individually verified for blinding

**Severity:** High  
**Evidence:** `src/lib/payment-policy.ts:18-25` allowlists `supplementary` by file type. The file route checks the file type but does not check a per-file blinding-verification record.

**Required correction:** move from a broad type allowlist to individually verified reviewer-visible file assets. Each file must have verification status, verifier, timestamp, version identity and reviewer-safe classification. Until such verification exists, supplementary files should not be exposed to reviewers by default.

### F-09 — Revision reviewer continuity is not enforced

**Severity:** High  
**Evidence:** `src/actions/reviews.ts:90-114` derives the current review round from latest `versionNumber` and checks duplicates only for the same reviewer in that round. `src/actions/reviews.ts:193-208` creates a new assignment for the reviewer selected by the editor. No inspected logic requires previous-round reviewers to be invited again or records a replacement exception.

**Required correction:** when a revision version is submitted, create a continuity plan from the previous round's reviewers. Re-invite the same reviewers by default. If a reviewer is replaced, record the reason, authorizing editor and timestamp. This needs integration tests, not only UI defaults.

### F-10 — Reviewer PDF isolation is a positive but incomplete control

**Severity:** Positive change with residual gap  
**Evidence:** `src/actions/reviews.ts:116-190` requires `blindedManuscript`, does not fall back to `mainManuscript`, and stores a dedicated `reviewerPdf`. Reviewer PDF upload validates size and PDF magic bytes.

This is the correct direction. However, PDF signature validation does not establish anonymity. The assignment path currently accepts an uploaded PDF without a persisted editorial blinding-verification decision.

**Required correction:** add an explicit reviewer-file verification gate for every version and every reviewer-visible file. Do not equate a PDF signature check with anonymity verification.

### F-11 — Payment repository query may duplicate payment rows

**Severity:** Medium; verify with a targeted test  
**Evidence:** `src/features/payments/server/payment.repository.ts:54-60` left-joins all `paymentProof` rows for the latest submission version. If multiple proof files exist for that version, one payment can appear more than once. The code comment/intent says latest receipt, but the query does not select a single latest proof.

**Required correction:** select one deterministically latest proof per version or model multiple evidence records separately. Add a test with multiple proof uploads and multiple submission versions.

### F-12 — Financial and editorial messaging is coupled

**Severity:** Medium  
**Evidence:** `src/actions/payments.ts:153-160` sends a notification after verification stating the paper is cleared for publication. This may overstate the meaning of financial clearance if editorial/production checks remain outstanding. The receipt-generation authorization also permits editor access (F-03).

**Required correction:** use a financial-only message such as “payment verified; financial requirement cleared.” Publication readiness must be computed from all independent editorial, production and financial gates.

## 3. Positive controls observed

- Phase 2 provider verification code retrieves Razorpay payment details and checks captured status, order, amount and currency before settlement (reviewed in `src/actions/razorpay-actions.ts`).
- PayPal flow was previously audited to verify provider-side completion/capture and merchant/amount/currency, rather than trusting a client payer email.
- Bank-transfer UTR/receipt submission now creates a pending financial record rather than directly marking it paid.
- Payment status transition helper restricts transitions to pending→paid/failed and paid→verified.
- Reviewer assignment requires a blinded manuscript and no longer falls back to the unblinded main manuscript.
- Reviewer file access is version- and assignment-scoped rather than relying only on a guessed URL.
- The workflow specification explicitly prohibits production migration/deployment without separate approval.

These controls still require action-level and authenticated browser integration tests.

## 4. Scope limitations

This is a read-only source audit, not a complete workflow certification. It did not execute authenticated browser flows or mutate data. The following remain unverified:

- Whether every payment UI route/layout is independently protected for a finance-only role.
- Whether all payment-related API routes, exports, notifications and background jobs use the same authorization policy.
- Whether revision resubmission reliably creates a new immutable version in all edge cases.
- Whether assignment invitation acceptance/revocation transitions are race-safe.
- Whether reviewer-visible supplementary files can be reached through any other route or direct storage URL.
- Whether storage service itself blocks direct unauthenticated access to private files.
- Full author → editor → reviewer → revision → acceptance → finance → production → publication integration.
- Database concurrency, storage failure recovery and browser tests.

## 5. Recommended implementation order

1. **Gate A — Separate lifecycle state:** remove payment→acceptance mutations; enforce acceptance-before-invoice; correct financial-only notifications.
2. **Gate B — Finance authorization:** agree role/capability model, then enforce it across actions, repository reads, provider flows, payment context, receipt generation and file access.
3. **Gate C — Reviewer access lifecycle:** completed/declined/revoked/expired assignments lose file access; verify latest-round and exact-version checks.
4. **Gate D — Per-file blinding verification:** supplementary and reviewer PDF assets require explicit verified state.
5. **Gate E — Revision continuity:** same reviewers by default with recorded, authorized exceptions.
6. **Gate F — Integration and browser tests:** role matrix and full end-to-end workflow.

## 6. Change boundary and repository state

- No application code was changed during this audit.
- No tests/build were run because this audit made no code changes.
- No database, credentials, production files, cron jobs or deployment were changed.
- No commit or push was performed.
- Existing Phase 2/3 local modifications and pre-existing untracked documentation were preserved.
- The editorial workflow specification and this audit remain local/uncommitted.


### F-13 — `paymentPending` is embedded in the submission/editorial lifecycle

**Severity:** Critical; blocks a safe minimal Gate A patch  
**Evidence:**
- `src/actions/payments.ts:273-276` changes submission status to `paymentPending` when an invoice is initialized.
- `src/actions/submissions.ts:132-135` uses `paymentPending` as the status for a non-free editorial acceptance.
- `src/actions/submit-multimode.ts:752-760` also sets `paymentPending` during final-submission upload.
- `src/features/submissions/lib/submission-transitions.ts:10-13` models `accepted → paymentPending → published`.
- At least 22 source files reference `paymentPending`, including author dashboards, final-submission eligibility, copyright upload, tracking, payment pages, review UI and submission progress.

This confirms the application currently uses `paymentPending` for multiple meanings: an accepted manuscript awaiting APC, a payment request having been initialized, and a final-submission workflow state. A simple removal of one status write would leave UI and business rules inconsistent. A bulk conversion of all existing `paymentPending` records to `accepted` would also be unsafe because payment initialization itself can currently set that status without proving a formal editorial decision.

**Required correction:** define a migration/reconciliation plan before changing this status model:
1. Identify which current `paymentPending` records have a formal acceptance decision (for example, reliable `decisionAt`, editorial event/audit history and review decision provenance).
2. Identify records where the status was set only by invoice initialization or final-submission upload.
3. Preserve a separate financial state in the `payments` table; do not use payment state as the submission's editorial status.
4. Update all 22+ consumers (including author-facing labels, tracking/final-submission eligibility, copyright upload, submission transitions, notifications and dashboards) to read editorial and financial state independently.
5. Only after reconciliation, migrate eligible legacy records and remove the `paymentPending` submission enum/state in a separately reviewed migration.
6. Add tests for legacy records with and without acceptance provenance before applying any database migration.

**Implementation implication:** Gate A must be treated as a coordinated state-model refactor, not a two-line deletion. Do not apply a migration or rewrite existing production rows until a read-only data inventory and backup/recovery plan are approved.


## 7. Read-only legacy `paymentPending` data inventory

**Inventory date:** 2026-12-06  
**Connection:** `live_mysql_server` → Hostinger MySQL host `srv604.hstgr.io`, database `u116573049_ijitest_db`. The connection registry labels this connection `env=dev` and `mode=read_write`; the host/database match the previously identified IJITEST Hostinger database. All queries in this inventory were SELECT-only. No writes, DDL, exports or backup operations were performed.

### Current submission-state counts

| Submission status | Count | With decision timestamp | With decision actor | With final_decision |
|---|---:|---:|---:|---:|
| `underReview` | 6 | 0 | 0 | 0 |
| `published` | 31 | 31 | 0 | 0 |
| `paymentPending` | **0** | — | — | — |

There are currently **no live submission rows in `paymentPending`**. Therefore no current production submissions need conversion out of that state. This does not remove the need to refactor code paths before future records can enter the ambiguous state.

### Financial ledger counts

| Payment status | Count | Total recorded amount (INR) |
|---|---:|---:|
| `verified` | 1 | ₹2,500 |
| `waived` | 10 | ₹25,000 |
| `pending` / `paid` / `failed` | 0 | — |

All 11 payment rows belong to submissions currently marked `published`. There are no payment rows for the six `underReview` submissions. The waived rows have `paid_at` populated and a transaction reference populated despite status `waived`; this is a data-semantics issue requiring investigation before any normalization. Do not interpret `paid_at` on a waived row as proof that money was received.

### Editorial-decision provenance

- All 31 published submissions have `decision_at`, but none has `decision_by` or `final_decision` populated.
- `submission_event_log` contains 12 `paper_accepted` event rows covering 11 distinct submissions. One submission has two acceptance events.
- The acceptance event rows have an actor ID and descriptive text “Editorial decision: Accepted for publication.” This is stronger historical evidence than the submission columns, but event duplication and the other 20 published records without an acceptance event mean it is not a complete uniform decision ledger.
- The legacy table `bak_ijitest_decision_at_20261128` contains 12 published rows; all 12 match current published submissions. It does not establish acceptance provenance for all 31.
- All 31 published rows have `decision_at`, but the inventory alone cannot establish that each timestamp was generated by a formal acceptance decision rather than another historical process.

### Reviewer assignment snapshot

Current assignments are all in review round 1: 11 assigned, 1 accepted, 19 completed, across 19 distinct submissions for completed rows (assignment-level counts). No later review round was found in this grouped snapshot. This is a baseline for Gate E, not proof that revision continuity is correct.

### Reconciliation conclusion

1. **No production `paymentPending` records exist at inventory time.** Do not run a status-conversion migration.
2. Keep all 31 published records unchanged. Their existing publication state is not to be reinterpreted or rewritten as part of Gate A.
3. Preserve the 12 explicit acceptance event rows as historical evidence; do not automatically backfill `decision_by` or `final_decision` for any submission until the full event semantics and historical workflow are verified.
4. Investigate why waived payments have `paid_at` and transaction references populated. No payment rows were modified.
5. The application still has code paths that write `paymentPending`; refactor those paths and consumers before the next eligible production workflow reaches them.
6. Before any future data migration, take and verify a restorable database backup and produce a per-record reconciliation report.

### Query safety and scope

Only aggregate and narrowly scoped metadata queries were executed. No author names, email addresses, manuscript content, transaction reference values, file URLs, secrets or payment-provider credentials were retrieved. No data was modified.


## Gate A implementation progress — 2026-12-06

The local code now separates the editorial and financial lifecycles. The initial audit findings F-01, F-02, F-06, and F-13 have received a first implementation correction:

- Payment verification, PayPal settlement, Razorpay settlement, and waiver no longer write `submissions.status`.
- Waiver and invoice initialization require accepted/published status.
- Editorial acceptance writes `accepted` independently of APC and persists `finalDecision`, `decisionAt`, and `decisionBy`.
- Camera-ready upload/payment evidence no longer writes `paymentPending`.
- Payment request/settlement state is read from `payments.status`; author action counts now query pending/failed payment rows.
- Waiver no longer writes `paid_at`; existing historical waived records were not modified.
- `paymentPending` remains only as a deprecated schema enum/legacy transition compatibility value and in tests. There are no current production rows.

**Validation:** 92 tests, TypeScript, and ESLint pass. Local build remains blocked by missing `DB_HOST` in this workstation's environment (the preceding build attempt compiled successfully, then failed during page-data collection). No production writes or deployment.

**Still open:** authenticated integration/browser verification; Gate B admin-only finance authorization; Gate C reviewer access lifecycle; Gate D blinding verification; Gate E reviewer continuity; Gate F full end-to-end role matrix. Gate A changes are local and uncommitted.


### Gate A follow-up hardening

- Invoice creation now locks the submission and payment rows within one transaction before checking acceptance and writing the invoice/payment record.
- Waiver locks the submission row before acceptance validation.
- Author dashboard pay action now checks the configured APC amount, avoiding a Pay Fee button for a zero-APC configuration.
- Current validation remains 92 tests, TypeScript, and ESLint passing. A post-change local build attempt timed out at the terminal tool's 120-second response limit; it did not produce a build result.


## Gate B ? Finance authorization and confidentiality (2026-12-06)

**Local implementation status:** implemented, not committed/pushed; authenticated browser/integration tests remain outstanding.

- Finance read/write actions now require `admin`: payment listing, manual status transitions, invoice creation/resend, secure payment-link generation, accepted-unpaid list, and pending PayPal verification. Waivers were already admin-only and remain so.
- Receipt access is limited to the administrator or corresponding author. Provider callbacks use a separate server-only receipt dispatcher. Tax receipts are only generated for `paid`/`verified` records, never `waived` records.
- Razorpay/PayPal checkout and payment-page context allow admin or corresponding author; an authenticated editor/reviewer cannot bypass role checks by supplying a payment token. Anonymous registered-author token access remains available.
- Editor/reviewer submission-detail responses strip the payment relation and payment-proof file metadata. Editor-facing submission lists receive the same sanitized projection.
- Private file proxy no longer gives editors blanket private-file access. Editors retain editorial file access except `paymentProof`; admins retain full access; reviewers retain their separate blinded-file allowlist.
- Editor UI shows the editorial decision only; APC state/amounts and waiver actions are admin-only.
- Tests added for finance-role policy, corresponding-author payment access, editor file access, and receipt eligibility.

**Validation:** 96 unit tests passed; TypeScript passed. ESLint and diff-check passed before the final receipt-helper extraction and must be rerun. No production DB writes, migrations, or deployment.

**Open:** authenticated browser role matrix; inspect all editor-facing action/repository payloads for finance fields; verify author OTP/token and provider flows; run build and CI.


### Gate B follow-up findings and corrections

- The editor dashboard directly queried `payments.status = pending` and displayed a payment KPI. It now displays an editorial acceptance KPI and no longer reads the payments table.
- The invoice PDF API previously allowed editors and any session matching the corresponding-author ID. It now allows only administrators or the corresponding author with the `author` role.
- Invoice PDF generation is restricted to `paid`/`verified`; waived records are not cash receipts. The author payment UI no longer offers an invoice PDF for a waiver and labels the state as waived.
- Receipt dispatch was extracted to server-only `src/lib/payment-receipt.ts`, allowing trusted provider callbacks to send receipts without relying on an end-user session. The user-facing receipt action enforces admin/corresponding-author authorization.
- The final local validation after these corrections is 96/96 tests, TypeScript pass, ESLint pass (`--max-warnings=0`), and `git diff --check` pass. A full build was not run because `DB_HOST` is not present in this workstation environment; the previous build attempt failed during page-data collection for that missing configuration.


## Gate C ? Reviewer assignment access lifecycle (2026-12-06)

**Local implementation status:** implemented locally; not committed/pushed; migration not applied.

- Reviewer file access now requires assignment status `accepted` and an active deadline in `Asia/Kolkata`. `completed`, `declined`, `revoked`, `expired`, and `assigned` states are denied.
- File access is checked against the exact submission version and latest review round. Reviewer detail access requires an accepted, unexpired assignment on the latest version.
- Completed reviews remain in the reviewer's history without a manuscript path; the reviewer detail route and file proxy deny manuscript access after completion.
- Invitation response now requires current status `assigned`, clears the one-time token after response, and cannot be replayed to switch accept/decline. Expired invitation tokens/deadlines transition to `expired` and clear the token.
- Review submission requires an accepted, unexpired assignment and performs a preflight ownership/state check before uploading feedback, followed by a transaction-level recheck.
- Added admin/editor revocation action with row lock, mandatory reason, token invalidation, and `reviewer_revoked` audit event.
- Added `revoked` and `expired` enum values in schema and additive `drizzle/0014_review_assignment_lifecycle.sql`; journal entry added. Migration is local only, not applied.
- Reviewer `getActiveReviews` cannot list other reviewers' assignments when the caller omits a reviewer ID. Reviewer metrics are self-scoped; admin/editor retains full metrics.
- Reviewer queue/counts exclude expired invitations and overdue accepted assignments. Declined/revoked/expired assignments do not consume the six-active-reviewer cap.

**Validation:** 96/96 tests, TypeScript, ESLint (`--max-warnings=0`), and diff check pass. Full build not run because workstation `DB_HOST` is missing. No production DB writes/deployment.

**Open:** authenticated browser lifecycle matrix, provider/browser file-access tests, and review migration against a verified restorable backup before release.


## Gate D — Per-file blinding verification (2026-12-06)

**Local implementation status:** implemented locally; not committed/pushed; migration `0015_submission_file_blinding_checks.sql` not applied.

- Added `submission_file_blinding_checks` with per-file checklist, `verified`/`rejected` status, URL/size snapshots, SHA-256 content hash, and `source_file_id` binding for `reviewerPdf`.
- `assignReviewer` and `replaceReviewerAssignment` block assignment until `blindedManuscript`, `reviewerPdf`, and all `supplementary` files for the version are verified.
- Private file route verifies stored bytes against the editorial SHA-256 sign-off, blocks path overlaps with non-reviewer/private files, and requires the `blindedManuscript` source of a `reviewerPdf` to remain `verified`.

## Gate E — Reviewer continuity and controlled replacement (2026-12-06)

**Local implementation status:** implemented locally; not committed/pushed; no new migration required.

- `resubmitPaper` identifies eligible previous-round reviewers (`completed` / `accepted`), skips `assigned` (pending), `declined`, `revoked`, `expired`, and duplicates, and prepares round-scoped `review_assignments` without an `invitationToken`.
- Invitations (tokens, deadlines, emails, and in-app notifications) are dispatched once-only by `verifySubmissionFileBlinding` after the new revision version passes Gate D verification, with safe email retry (`retryPendingRevisionInvitations`) when `lastReminderSentAt` is null.
- Added `replaceReviewerAssignment` (admin/editor only) requiring a 5–500 character reason, row-locked concurrency checks, Gate D verification, COI/duplicate checks, preservation of outgoing assignment/review history, and `reviewer_replaced` audit logging hidden from authors.
- **Open:** Gate F authenticated browser/role-matrix end-to-end verification.

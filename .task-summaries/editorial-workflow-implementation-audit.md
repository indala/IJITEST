# IJITEST Editorial Workflow Implementation Audit — Task Summary

Date: 2026-12-06
Repository: `Z:\projects\IJITEST Main\IJITEST`
Branch: `main`
Base commit: `90e9be5`
Target specification: `docs/IJITEST_EDITORIAL_WORKFLOW_SPECIFICATION.md`
Audit report: `docs/IJITEST_EDITORIAL_WORKFLOW_IMPLEMENTATION_AUDIT.md`

## User-approved workflow decisions
- APC timing: after formal editorial acceptance.
- Peer-review model: double-blind.
- Finance permissions: separate finance domain; editors/reviewers must not access billing information.

## Work completed
- Inspected the 409-line editorial workflow specification.
- Inspected current local implementation in payment actions, payment repository, Razorpay/PayPal authorization paths, reviewer assignment logic, reviewer policy helper, user-role schema and private file-serving route.
- Created a read-only implementation gap audit at `docs/IJITEST_EDITORIAL_WORKFLOW_IMPLEMENTATION_AUDIT.md`.
- No application code was changed.

## Critical findings
1. Payment verification still changes submission status to `accepted` (`src/actions/payments.ts:114-130`).
2. Payment waiver still changes submission status to `accepted` (`src/actions/payments.ts:472-476`).
3. Editors can access payment reads/writes, secure links, accepted-unpaid lists, receipt generation and payment page context.
4. Private file route gives admin/editor broad access, including payment proof files (`src/app/api/files/[...path]/route.ts:54-57`).
5. Current user role enum has no finance role (`src/db/schema.ts:15`).
6. Invoice initialization does not enforce formal editorial acceptance (`src/actions/payments.ts:187-220`).
7. Completed reviewer assignments remain file-access eligible (`src/lib/payment-policy.ts:28-30`).
8. Supplementary files are allowlisted by file type, without per-file blinding verification.
9. Same-reviewer revision continuity is not enforced or audited in the assignment action.
10. Reviewer PDF isolation is a positive control, but PDF signature checks do not establish anonymity.
11. Payment-proof join can duplicate payment rows when multiple proof files exist for one version; needs a targeted test.
12. Payment verification notification wording risks implying publication readiness from financial clearance alone.

## Recommended next implementation gates
- Gate A: separate financial transitions from editorial acceptance; enforce invoice-after-acceptance; correct financial notifications.
- Gate B: approve finance role/capability model and enforce finance-only authorization across all payment actions, provider flows, repositories and file routes.
- Gate C: revoke reviewer file access after completed/declined/revoked/expired assignments.
- Gate D: per-file blinding verification for reviewer PDF and supplementary files.
- Gate E: same-reviewer revision continuity with recorded exceptions.
- Gate F: action/database integration and authenticated browser tests.

## Open design decisions before Gate B
- Dedicated `finance` role versus granular finance permissions.
- Whether administrators receive finance privileges by default or only through an explicit capability.
- Whether editors may see a minimal financial-clearance signal (without amount, invoice, transaction or evidence).

## Validation and safety
- This was a source-only read-only audit. No tests/build were run.
- No production DB, payment records, credentials, environment, cron, files or deployment changed.
- No migration applied.
- No commit or push.
- Existing Phase 2/3 modifications and unrelated untracked reconstructed docs were preserved.


## Additional Gate A blocker discovered
- `paymentPending` is used in at least 22 source files and has multiple meanings: editorial acceptance awaiting APC, invoice initialization, and final-submission workflow.
- It is written by both the editorial decision action and payment initialization/final-submission paths.
- A simple removal of the payment action's status write would leave multiple UI/business rules inconsistent.
- A bulk migration of all legacy `paymentPending` rows to `accepted` is unsafe without decision provenance; some may have been moved there only by invoice initialization.
- Audit report updated with F-13. Gate A must begin with a read-only inventory of affected code paths and legacy records, followed by a coordinated state-model migration plan. No migration or row updates performed.


## User-approved role model
- Keep exactly four roles: `admin`, `editor`, `reviewer`, `author`.
- No `finance` role or role-enum migration.
- Finance capabilities are admin-only; editors/reviewers cannot access billing or payment evidence; authors can access only their own billing/evidence.

## Read-only production data inventory (2026-12-06)
- Connection `live_mysql_server` points to Hostinger MySQL host `srv604.hstgr.io`, database `u116573049_ijitest_db`. Registry labels env=dev/mode=read_write; all operations performed were SELECT-only.
- Current submissions: 31 `published`, 6 `underReview`, **0 `paymentPending`**.
- All 31 published rows have `decision_at`, but 0 have `decision_by` or `final_decision`.
- Submission event log has 12 `paper_accepted` rows across 11 unique submissions; one submission has duplicate acceptance events. 20 published submissions have no `paper_accepted` event.
- Legacy `bak_ijitest_decision_at_20261128` has 12 rows, all match current published submissions; it does not cover all 31.
- Payments: 1 `verified` row (₹2,500) and 10 `waived` rows (₹25,000 total); no pending/paid/failed rows. All 11 payment rows belong to published submissions.
- Waived rows unexpectedly have `paid_at` and transaction references populated. Do not interpret these as proof of money received; investigate semantics before normalizing.
- All current reviewer assignments in the grouped snapshot are round 1: 11 assigned, 1 accepted, 19 completed.

## Reconciliation decision
- No live `paymentPending` rows exist, so **no production status-conversion migration is needed now**.
- Do not rewrite the 31 published rows or backfill missing decision actor/final_decision automatically. Preserve the explicit event history; investigate missing/duplicate provenance.
- Refactor application writers/consumers of `paymentPending` before future workflows can create ambiguous records.
- Any future migration requires a verified restorable backup and per-record reconciliation report.

## Safety
- All DB queries were SELECT-only; no author PII, manuscript text, transaction-reference values, file URLs or secrets retrieved.
- No production data, schema, application code, environment, deployment, commit or push changed.

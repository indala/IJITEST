# Editorial workflow specification — task summary

Date: 2026-12-06  
Repository: `Z:\projects\IJITEST Main\IJITEST`  
Branch: `main`  
Base implementation commit: `90e9be5`

## User decisions recorded

1. APC timing: after formal editorial acceptance.
2. Peer-review model: double-blind.
3. Finance permissions: separate finance permission domain; editors and reviewers must not access billing information.

## Deliverable created

- `docs/IJITEST_EDITORIAL_WORKFLOW_SPECIFICATION.md`

The specification defines:
- Role/capability matrix for authors, reviewers, editors, finance and administrators.
- Ten-stage lifecycle from submission through post-publication.
- Independent editorial, financial and production/publication state machines.
- Explicit cross-workflow gates (acceptance → invoice; verified payment/waiver + production approval → publication).
- Reviewer assignment/file-access lifecycle and version/round scoping.
- Reviewer-visible file blinding requirements.
- Audit/data-integrity requirements.
- Testable acceptance criteria for permissions, payment integrity, double-blind review, revisions and publication.
- Known implementation gaps from the current local review.
- Sequenced implementation gates and open decisions requiring confirmation.
- IJITEST public policy commitments and external standards/guidance consulted during the research discussion.

## Important workflow conclusions

- Payment verification and waivers must never set editorial acceptance.
- Invoice creation must require formal acceptance.
- Editors/reviewers must not retrieve billing records or payment evidence.
- Reviewer file access should end when the assignment is completed, declined, revoked or expired, unless a documented exception is approved.
- Supplementary files require individual blinding verification; a broad file-type allowlist is insufficient.
- Revision rounds should invite the same reviewers as the public Author Guidelines promise, with documented exceptions.
- Publication requires separate editorial/production release and financial clearance.

## Change boundaries

- Documentation only; no application code, schema, migration, production database, secrets, deployment or external DOI records changed.
- No commit or push performed.
- Existing Phase 2 and Phase 3 working-tree changes were preserved.
- Existing untracked reconstructed research documents were preserved and not edited.
- No pre-existing changes were staged or discarded.

## Next recommended work

Audit the live implementation against Sections 4–11 of the specification, beginning with Gate A (separate editorial and financial state transitions), then Gate B (finance authorization). Before implementation, resolve the open role-model questions in Section 12 where they affect authorization semantics.


## Read-only implementation audit — Gate A and Gate B

Date: 2026-12-06  
Scope: current local working tree only; no code changes made during this audit.

### Gate A — State-machine separation and invoice gate

Confirmed in `src/actions/payments.ts`:

1. `updatePaymentStatus()` still changes `submissions.status` to `accepted` when a payment transitions to `verified` (lines 114–131). It also sends a notification saying the paper is cleared for publication (lines 152–160). This directly violates the independent-state-machine rule.
2. `waivePayment()` still changes `submissions.status` to `accepted` (lines 472–476). A waiver can therefore create editorial acceptance.
3. `initializePayment()` does not first require a formal `accepted` submission. It creates/updates the payment row and changes `submissions.status` to `paymentPending` (lines 187–219, 273–276). This overloads the editorial status with a financial state.
4. `getAcceptedUnpaidPapers()` and `listAcceptedUnpaidPapers()` treat both `accepted` and `paymentPending` as submission states (actions lines 387–400; repository lines 65–100). This is coupled to the overloaded status and needs migration planning, not just removal of one update.
5. `waivePayment()` does not require the submission to be formally accepted before creating a waived payment record. Target behavior should require an eligible accepted APC obligation, while keeping the waiver financially scoped.
6. Manual payment settlement currently has a controlled transition and blocks provider-managed methods, which is a useful existing safeguard. Its authorization must move from editor/admin to the approved finance capability.

**Gate A conclusion:** the two acceptance mutations are confirmed defects. The `paymentPending` submission status is a broader data-model dependency. Before code changes, map every read/write of `submissions.status` and plan a backward-compatible financial-state migration and data reconciliation. Do not simply delete the `paymentPending` writes without updating dashboards, author actions, queries, notifications and existing records.

### Gate B — Finance authorization and file boundaries

Confirmed:

1. The users table role enum currently contains only `admin`, `editor`, `reviewer`, `author` (`src/db/schema.ts:15`). Invitation role enum, `UserRole`, role validation, user-management actions/UI and navigation also use the same four-role model. A distinct finance role requires a coordinated auth/schema/invitation/admin-UI change, not a local conditional in payment actions.
2. `getPayments()`, `updatePaymentStatus()`, `initializePayment()`, `resendPaymentRequest()`, `getPaymentSecureLink()` and `getAcceptedUnpaidPapers()` currently authorize `admin` and `editor` (`src/actions/payments.ts`). Editors can therefore retrieve and operate on billing data.
3. `waivePayment()` is admin-only. Its authorization will need a deliberate finance/admin policy rather than a blanket role replacement.
4. `sendReceiptEmail()` permits admin, editor and the corresponding author (lines 515–555). The author should retain the ability to request their own receipt; editor access should be removed. However, PayPal and Razorpay server-side settlement flows also call this exported action automatically. Refactoring should separate a trusted internal receipt-delivery service from the user-facing authorized action so provider callbacks continue to work without relying on a browser session.
5. `src/app/api/files/[...path]/route.ts` grants admin/editor unrestricted access before submission-file authorization (lines 54–57). That bypass includes `paymentProof` and all other submission files. Finance access must be a narrow file-type/record-scoped authorization, not a broad submissions-directory bypass.
6. Reviewer file access is currently evaluated separately later in the route; the broad admin/editor bypass does not itself prove reviewer access. Reviewer lifecycle remains a separate Gate C concern.
7. `payment.repository.ts:listPayments()` returns author email, payment amount/status/provider/transaction/invoice data and payment-proof URL/name. This entire query must be finance/admin protected. The current left join can also return multiple rows for multiple payment-proof files in the latest version; the finance UI should define whether it selects one canonical/latest proof or presents all evidence without duplicating payment rows.
8. `getPaymentSecureLink()` ignores its `_authorEmail` argument but still exposes payment portal link generation to editors. It should be treated as a finance operation or redesigned as an author-owned link flow.
9. `getAcceptedUnpaidPapers()` returns author names/emails and APC amounts to editors. This is billing data and should be finance-scoped.
10. A new finance role will need deliberate route/layout/navigation treatment. Current user invitation and role-management types do not support it.

**Gate B conclusion:** current role model has no finance capability. The clean target is a dedicated finance role (or an explicitly modeled finance permission set) with least-privilege access to payment rows and payment-proof files only. Editors retain editorial manuscript/review access but no billing access. Authors retain access to their own billing records/evidence. Reviewers retain no billing access. Admin access must be explicitly decided and audited.

### Additional design dependencies before implementation

- Decide whether finance is a standalone account role or a granular permission assigned to existing staff. The user selected separate finance permissions; this exact representation remains open.
- Decide whether admin automatically has finance capability or must be explicitly granted it.
- Decide whether editors may see only a non-sensitive `financial clearance: cleared/not cleared` signal needed for publication, without invoice amounts, transaction details or evidence.
- Decide whether production may begin after acceptance while APC is pending, with publication blocked until payment verification or waiver.
- Inventory all code paths that read or write `submissions.status` values `accepted` and `paymentPending` before changing the state model.

### Change boundaries

- Read-only audit only. No code, schema, migration, database, credentials, production settings or deployment changed.
- No commit or push.
- Existing Phase 2/3 changes and pre-existing untracked files remain untouched.


### Expanded Gate A dependency trace — `paymentPending` and acceptance writes

A repository-wide read-only search found that the coupling is not limited to the two payment actions:

1. `decideSubmission()` in `src/actions/submissions.ts` maps an editorial `accepted` decision to `paymentPending` whenever the journal APC is non-zero (lines 122–145). This means the editorial decision does not remain `accepted`; APC configuration changes the editorial status label.
2. PayPal settlement callback in `src/actions/paypal-actions.ts` sets the submission status to `accepted` after provider payment (lines 277–289).
3. Razorpay settlement callback in `src/actions/razorpay-actions.ts` also sets submission status to `accepted` after provider payment (lines 286–301).
4. Final/camera-ready upload flow in `src/actions/submit-multimode.ts` sets submission status to `paymentPending` after the author submits UTR/receipt evidence (lines 752–760). That is another financial event mutating the editorial lifecycle.
5. The `paymentPending` status is consumed by author submission/copyright eligibility, payment portal eligibility, payment OTP eligibility, final-submission eligibility, author dashboard counts/status badges, submission progress, notifications, editor/reviewer presentation and payment repository queries. The search returned 45 matches across 23 files.
6. The submissions table enum itself includes `paymentPending` (`src/db/schema.ts` around lines 163–166).

**Implication:** Gate A requires a deliberate cross-repository lifecycle refactor and data migration. It is unsafe to remove only the two mutations in `payments.ts`. The editorial decision should always persist as `accepted` when accepted; APC due/paid/waived should be represented by the financial lifecycle. All consumers of `paymentPending` must be migrated to derive author-facing labels/actions from editorial state plus financial state. Existing `paymentPending` rows need a reviewed reconciliation rule; do not blindly convert them until the payment row and editorial decision history are checked.

Additional acceptance writes from provider callbacks should be removed so provider settlement only updates the financial lifecycle. The original editorial decision must remain authoritative.


## Finalized role decision and production reconciliation (2026-12-06)

- The user approved exactly four roles: `admin`, `editor`, `reviewer`, `author`. No finance role or role-enum migration.
- Finance operations/evidence are admin-only; editors and reviewers have no finance access; authors can access only their own billing records/evidence.
- Read-only Hostinger database inventory found zero current `paymentPending` submissions, so no production status-conversion migration is needed.
- Do not rewrite the 31 published records or backfill missing decision actor/final-decision fields. Existing acceptance events are incomplete and one is duplicated.
- Ten waived payment rows have `paid_at` and transaction references populated; investigate semantics before normalization.
- Gate A should refactor code only initially: separate editorial/financial states and remove `paymentPending` from submission lifecycle. Any later migration requires a verified restorable backup and per-record reconciliation.

# IJITEST — Editorial Workflow Specification

**Status:** Proposed target specification — approved workflow decisions, pending implementation review  
**Date:** 2026-12-06  
**Repository:** `indala/IJITEST`  
**Scope:** Author submission, editorial screening, double-blind peer review, revision rounds, acceptance, APC/finance, production and publication.

## 1. Purpose and authority

This document defines the target workflow against which IJITEST's current application, database, storage service, permissions, public policies and tests should be audited.

It records these decisions explicitly:

1. **APC timing:** APC is requested only after formal editorial acceptance.
2. **Peer-review model:** Double-blind peer review.
3. **Finance permissions:** Finance is a separate permission domain. Editors and reviewers must not access billing information or payment evidence.

The public IJITEST Author Guidelines and APC policy currently make corresponding commitments: double-blind review; revision review by the same reviewers; APC after formal acceptance; and no editor/reviewer access to billing information. Where implementation differs, the implementation must be brought into alignment or the public policy must be changed through an explicit governance decision. Do not silently reinterpret published commitments.

This is a target specification, not evidence that the current system already complies. No production or deployment change is authorized by this document.

## 2. Governing principles

- Editorial decisions are independent of payment and financial status.
- Payment verification or waiver must never create, imply or modify editorial acceptance.
- Publication requires separate editorial/production authorization and financial clearance (verified payment or approved waiver), plus completion of publication checks.
- Confidentiality is enforced at server actions, API routes, storage/file access and database query boundaries—not only by hiding UI controls.
- Least privilege applies to every role. Administrative access is explicit, audited and limited to operational need.
- Every important transition has an actor, timestamp, reason where applicable, and immutable audit history.
- Manuscript versions and review rounds are distinct, traceable records. A later version must not silently inherit access permissions for an earlier version.
- Human editorial accountability is retained. Automated checks can assist but cannot make final editorial decisions.
- Preserve existing scholarly and audit records. No destructive migration or cleanup without explicit approval and a verified recovery plan.

## 3. Roles and access boundaries

The role names below describe capabilities. They do not prescribe the final database enum or identity-provider implementation. Before implementation, map current roles/permissions to these capabilities and identify whether a dedicated finance role can be introduced without breaking existing account administration.

| Capability | Corresponding author | Reviewer | Editor/editorial office | Finance | Administrator |
|---|---|---|---|---|---|
| View own submission and author-facing status | Yes | No | Yes, assigned/editorial scope | No | Yes, audited |
| View author identities | Own identity | No; remain blinded | Yes, where editorially required | No | Yes, audited |
| View reviewer identity | No, unless policy explicitly discloses it | Own identity | Yes, where required | No | Yes, audited |
| View reviewer reports | Author-facing reports/decision only | Own submitted report | Yes | No | Yes, audited |
| Make editorial decisions | No | Recommendation only | Authorized editor | No | Only through explicit delegated editorial authority |
| View invoice/payment status | Own submission only | No | No | Yes, finance scope | Yes, audited |
| View UTR, receipts and payment-provider details | Own submitted evidence/status | No | No | Yes, finance scope | Yes, audited |
| Create/issue APC invoice | No | No | No | Yes | Yes, audited |
| Verify/reconcile/refund payment | No | No | No | Yes, as authorized | Yes, audited |
| Assign reviewers and manage review access | No | No | Yes | No | Yes, audited |
| Publish an article | No | No | Authorized editorial/production capability | No | Only with explicit authorized capability |
| Manage roles and security configuration | No | No | No by default | No | Yes, audited |

### Permission rules

- A role name alone must not grant broader access than the capability requires.
- Editors must not retrieve payment rows, payment evidence metadata, receipt URLs, UTRs, provider transaction identifiers or billing notes.
- Reviewer access must not reveal author identity, payment state, invoice details or other reviewers' confidential reports.
- Finance must not gain manuscript/reviewer access simply because it processes an APC.
- Admin access must be deliberate and auditable. Admin convenience must not become an undocumented bypass in ordinary editor or finance workflows.
- UI hiding is supplementary; every server action, API route, repository query and file endpoint must independently enforce authorization.
- Denials should be tested for both direct API/action invocation and guessed file URLs.

## 4. End-to-end target workflow

### Stage 1 — Submission and author verification

1. The submitting author creates or uses an authenticated account.
2. Verify control of the submitting email and ownership of any existing account before associating the submission with it.
3. Validate required manuscript files, metadata, author list, declarations and submission requirements.
4. Preserve the submitted manuscript and associated files as an immutable submission version.
5. Capture co-author confirmations and individually required copyright signatures according to the journal's author policy.
6. Do not treat email OTP as proof of co-author consent, identity, authorship eligibility or copyright assignment.

**Expected state:** `Submitted`.

### Stage 2 — Editorial office screening

1. An authorized editor checks completeness, journal scope, required declarations, ethics information, plagiarism/similarity screening and review suitability.
2. Record desk-rejection or technical-correction decisions with actor, time and reason.
3. Check conflicts of interest and recusal before handling the manuscript.
4. Do not expose APC/payment information to editors.
5. A submission advances only after required technical and editorial screening gates are satisfied.

**Expected outcomes:** `Technical Correction Required`, `Desk Rejected`, or `Ready for Review`.

### Stage 3 — Double-blind file preparation

1. Create a dedicated reviewer-safe manuscript asset from the author's blinded manuscript—not from an unblinded main manuscript.
2. Do not fall back to `mainManuscript`, generic publication `pdfVersion`, or another unverified file when a blinded asset is missing.
3. Verify the reviewer PDF and every supplementary file intended for reviewer access.
4. The verification checklist must consider visible names/affiliations, acknowledgements, self-identifying language, document metadata/properties, comments, tracked changes, embedded objects, image/file metadata and supplementary content.
5. Record verification status, verifier, timestamp, file/version identity and any exception.
6. An uploaded PDF signature or MIME check proves only file type characteristics; it does not prove anonymity.
7. Do not assign reviewers until the reviewer-visible file set has passed the required check.

**Gate:** explicit editorial verification of all reviewer-visible files for the relevant manuscript version.

### Stage 4 — Reviewer invitation and assignment

1. Select reviewers based on expertise, availability and conflicts of interest.
2. Send an invitation that describes the review expectations, confidentiality obligations, deadlines and review model.
3. Do not grant manuscript-file access while an invitation is merely pending.
4. Grant access after the reviewer accepts the assignment.
5. Scope access to the exact submission, manuscript version, review round and verified reviewer-safe file set.
6. Record invitations, responses, conflict declarations, assignment changes and reasons.
7. Reviewers must not see author identity or finance information.

**Expected state:** `Under Review` once the required assignment(s) have been accepted.

### Stage 5 — Peer review and editorial decision

1. Reviewers submit independent, confidential reports and recommendations.
2. Reviewers disclose conflicts and maintain confidentiality.
3. The editor evaluates reports, manuscript quality, policy compliance and any conflicts.
4. Reviewer recommendations are advisory; the authorized editor records the journal's decision.
5. Store reviewer reports, editor-only notes, author-facing comments and decision records with distinct visibility.
6. Decision records include decision type, decision-maker, timestamp, rationale/comments and the relevant manuscript version/review round.

**Supported decision outcomes:** `Accept`, `Minor Revision`, `Major Revision`, `Reject` (exact application enum labels may differ).

### Stage 6 — Revision and re-review

1. The author submits a new immutable manuscript version and response-to-reviewers document.
2. Preserve all prior versions, reviewer reports, decisions and audit events.
3. Invite the same reviewers for revision rounds, consistent with IJITEST's currently published Author Guidelines.
4. If a previous reviewer is unavailable, declines, has a conflict or is replaced, record the reason and the editor authorizing the exception.
5. Reviewer access is version- and round-specific. A reviewer must not gain access to a new version until invited/assigned and accepted for that round.
6. Re-verify the reviewer-visible file set for every new version.
7. Do not let an earlier accepted assignment or stale access grant override a later declined, revoked or completed state.

**Expected outcome:** another review round, a further revision decision, acceptance or rejection.

### Stage 7 — Formal editorial acceptance

1. An authorized editor records a formal acceptance decision after editorial requirements are satisfied.
2. Record the decision-maker, timestamp, relevant manuscript version, decision communication and supporting review history.
3. Acceptance changes only the editorial state.
4. Acceptance enables the finance workflow to create an APC invoice/request.
5. Acceptance must not itself mark the payment paid, verified, waived or the article published.

**Expected state:** `Accepted — Awaiting APC` (or equivalent distinct editorial and finance states).

### Stage 8 — APC and finance

1. APC invoicing/payment requests are available only after formal acceptance.
2. Authors can view their own invoice, payment instructions, submitted evidence and payment status.
3. Finance staff can view and process payment records and evidence within their authorized scope.
4. Editors and reviewers cannot view billing data or payment-proof files.
5. Online payment is marked settled only after provider-side verification of the correct merchant/account, order, payment/capture status, amount and currency.
6. Bank transfer submissions create a pending financial record. A UTR or uploaded receipt is evidence submitted for verification, not proof of settlement.
7. Finance records verification actor, timestamp, transaction reference, amount/currency, provider/evidence provenance and audit event.
8. Waivers are authorized financial decisions and alter only the financial obligation.
9. Failed, duplicated, mismatched or unavailable provider verification must not result in a paid state. Retry and reconciliation paths must be explicit and idempotent.
10. Refunds, chargebacks and disputes require separately authorized and audited financial transitions.

**Financial outcomes:** `Not Yet Due`, `Invoice Issued`, `Pending`, `Paid/Verified`, `Waived`, `Failed`, and (if implemented) `Refunded` or `Disputed`.

### Stage 9 — Production and publication

1. A production/authorized editorial role initiates production after formal acceptance.
2. Complete copyediting, typesetting, metadata validation, DOI governance, JATS/PDF generation and required author proof approval.
3. Verify required copyright/licensing documents and author approvals.
4. Confirm financial clearance: verified payment or an approved waiver.
5. Confirm editorial/production release approval independently of finance.
6. Publish only when all required gates pass.
7. Deposit and expose accurate article metadata, references, DOI records, JATS and OAI-PMH records as applicable.
8. Preserve the final published version and its provenance.

**Expected states:** `In Production`, `Proof Approval`, `Ready to Publish`, `Published`.

### Stage 10 — Post-publication

1. Provide documented processes for corrections, retractions, expressions of concern, complaints and appeals.
2. Preserve article versions and transparent publication history.
3. Update DOI agency, JATS, OAI-PMH and other downstream metadata when corrections or retractions require it.
4. Retain manuscript/review records according to the journal's approved retention policy and applicable law.
5. Revoke reviewer access when the review task is complete, subject to any explicitly approved retention/access exception. Reviewers should not retain continuing access to manuscript files after completing their review.

## 5. Independent state machines and cross-workflow gates

The implementation must represent three independent lifecycles. They may be stored in separate tables or clearly separated fields, but must not be collapsed into one overloaded submission status.

### 5.1 Editorial lifecycle

Conceptual states:

- `Submitted`
- `Technical Screening`
- `Technical Correction Required`
- `Ready for Review`
- `Reviewer Invitation Pending`
- `Under Review`
- `Revision Required`
- `Re-review`
- `Accepted`
- `Rejected`
- `Withdrawn`

Only authorized editorial actions may change editorial state. Payment callbacks, UTR submissions, finance verification and waivers must never mutate it.

### 5.2 Financial lifecycle

Conceptual states:

- `Not Yet Due` (before acceptance)
- `Invoice Issued`
- `Pending`
- `Paid/Verified`
- `Waived`
- `Failed`
- Optional later states: `Refunded`, `Disputed`

Only authorized finance/provider workflows may change financial state. A financial transition must never set editorial acceptance or publication state.

### 5.3 Production/publication lifecycle

Conceptual states:

- `Not in Production`
- `In Production`
- `Proof Approval`
- `Ready to Publish`
- `Published`
- Post-publication states/events: `Corrected`, `Retracted`, `Expression of Concern`

Only authorized production/editorial release actions may change publication state.

### 5.4 Required cross-workflow gates

| Trigger/action | Required precondition | Permitted effect |
|---|---|---|
| Create APC invoice | Formal editorial acceptance recorded | Create/update financial obligation only |
| Verify online payment | Matching provider-side captured/settled transaction | Financial state becomes verified/paid |
| Verify bank transfer | Finance review of submitted evidence and transaction | Financial state becomes verified/paid |
| Approve waiver | Authorized finance/admin decision and reason | Financial state becomes waived |
| Start production | Formal acceptance and authorized production action | Production state changes only |
| Publish | Editorial/production release approval + verified payment or approved waiver + all publication checks | Publication state becomes published |

No transition may infer a different lifecycle's state from a coincidental status string. For example, a payment row marked `paid` is not evidence that the submission is editorially accepted.

## 6. Reviewer access lifecycle

Reviewer file access is a temporary, explicit authorization grant.

- `invited/pending`: no manuscript-file access.
- `accepted/active`: access to the exact assigned version and verified reviewer-safe files.
- `declined`: no access.
- `revoked`: no access.
- `completed`: no continuing file access by default.
- `expired`: no access.
- New revision round: new assignment/access grant, even if the same reviewer is invited again.

The authorization check must consider the latest applicable assignment/round and exact version. Stale earlier accepted assignments must not override later revocation, decline or completion. Any exception to post-completion access revocation must be explicit, justified, time-limited and audited.

## 7. Reviewer-visible file safety

The reviewer file set is an allowlist of individually verified assets, not a broad file-type allowlist.

Candidate file categories include the dedicated reviewer PDF and supplementary files that have individually passed blinding verification. The following must not be exposed to reviewers unless a separate, explicit policy and verification gate permits it:

- Unblinded main manuscript.
- Generic publication PDF not verified as blinded.
- Title page or author details.
- Copyright forms and author declarations containing identities.
- Payment proofs, invoices and financial evidence.
- Internal editorial correspondence and other reviewers' reports.
- Any supplementary asset that has not been checked for identifying information.

The file-access endpoint must authorize the exact file against the assignment, version, review round, reviewer identity, assignment status and file verification state. Guessing a storage URL must not bypass these checks.

## 8. Audit and data integrity requirements

For every important transition, preserve:

- Entity and previous/new state.
- Actor identity and effective role.
- Timestamp (stored consistently; rendered in the user's/journal's intended timezone).
- Reason/comment where required.
- Submission version and review round where applicable.
- Provider transaction/evidence provenance for finance actions, without logging secrets or bearer tokens.
- Correlation/idempotency key for externally retried callbacks where appropriate.

Audit events must not expose confidential manuscript content or payment credentials unnecessarily. Failed authorization attempts should be observable without leaking whether another author's private records exist.

## 9. Acceptance criteria and test plan

The workflow is not considered complete because unit tests pass. It requires action-level, database integration and authenticated browser tests.

### Editorial/finance separation

- [ ] Verifying payment does not change editorial status.
- [ ] Approving a waiver does not change editorial status.
- [ ] Submitting a UTR or receipt does not mark payment paid.
- [ ] An invoice cannot be created before formal acceptance.
- [ ] An invoice can be created after formal acceptance without altering the editorial decision.
- [ ] Publication cannot proceed with an unpaid, non-waived APC.
- [ ] Publication cannot proceed solely because payment is verified; editorial/production release gates must also pass.

### Finance permissions

- [ ] Editor cannot query payment records through UI, server action, API or direct repository path.
- [ ] Editor cannot retrieve payment-proof file URLs or bytes.
- [ ] Reviewer cannot query invoices, UTRs, receipts or payment state.
- [ ] Author A cannot retrieve Author B's payment record or evidence.
- [ ] Finance can process billing without gaining manuscript/reviewer file access.
- [ ] Admin access is explicit and audited.
- [ ] Authorization tests cover guessed IDs and direct endpoint invocation, not just hidden controls.

### Double-blind review

- [ ] Reviewer invitation pending does not grant file access.
- [ ] Accepted reviewer can access only assigned version and verified reviewer-safe files.
- [ ] Reviewer cannot retrieve main manuscript, unverified supplementary files, title page, copyright form or payment proof.
- [ ] Declined, revoked, expired and completed assignments cannot access files.
- [ ] A later declined/revoked round overrides an earlier accepted round.
- [ ] Reviewer A cannot access Reviewer B's assignment or reports.
- [ ] Author identity is not exposed in reviewer-facing UI, document metadata or downloadable assets.
- [ ] Every new revision version is re-verified for blinding.
- [ ] Same reviewers are invited for revision rounds, or an authorized exception is recorded.

### Payment integrity

- [ ] Provider callback is verified against provider-side status, order, merchant, amount and currency.
- [ ] Duplicate callbacks are idempotent.
- [ ] Failed provider lookup or mismatch never settles payment.
- [ ] Bank transfer evidence remains pending until finance verifies it.
- [ ] Manual settlement is restricted to supported methods and authorized finance staff.
- [ ] Refund/dispute transitions, if implemented, are authorized and audited.

### Production/publication

- [ ] Accepted manuscript can enter production while APC remains pending, but cannot be published until all release gates pass.
- [ ] Payment/waiver does not bypass copyediting, proof approval, metadata validation or editorial release.
- [ ] Published article metadata and files correspond to the approved final version.
- [ ] Corrections/retractions preserve history and update downstream metadata.

### Operational quality

- [ ] Database migrations have backup, rollback/recovery and compatibility plans.
- [ ] Concurrency and duplicate-request tests cover state transitions.
- [ ] Storage failures and partial upload/DB-write failures are recoverable.
- [ ] Notifications are sent only after durable state transitions.
- [ ] Authenticated browser tests cover author, reviewer, editor, finance and admin roles.
- [ ] No production migration/deployment occurs without separate explicit approval.

## 10. Current implementation gaps already identified

These are known from the current local review and must be revalidated against the live working tree before implementation:

1. `updatePaymentStatus()` currently changes submission editorial status to accepted when payment becomes verified. Remove this coupling.
2. `waivePayment()` currently changes submission editorial status to accepted. Remove this coupling.
3. Payment read/write actions currently allow editor access. Replace with explicit finance/admin capabilities.
4. Private file route currently grants admin/editor broad file access, including payment proof. Add file-category-specific finance authorization while preserving only necessary editorial access to editorial files.
5. Reviewer assignment authorization currently treats completed assignments as file-access eligible. Revoke post-completion access by default.
6. Reviewer supplementary-file authorization is too broad unless each file has a verified blinded state.
7. Invoice initialization does not yet enforce formal acceptance as a precondition.
8. Dedicated `reviewerPdf` is a positive architectural change, but anonymity verification and per-version evidence remain incomplete.
9. Same-reviewer revision continuity needs an implementation trace and integration tests.
10. Existing Phase 2 and Phase 3 changes are local/uncommitted. The `0013_reviewer_pdf` migration has not been applied to any database.

## 11. Implementation sequence

Implement in small, reviewable gates after a fresh code audit:

1. **Gate A — Separate state machines:** remove payment-to-acceptance mutations; enforce invoice-after-acceptance; define finance-only transitions.
2. **Gate B — Finance authorization:** enforce finance/admin billing access at action, repository, API and file boundaries; test cross-author and editor denials.
3. **Gate C — Reviewer access lifecycle:** revoke completed/declined/revoked/expired access; test exact version and latest round behavior.
4. **Gate D — Blinding verification:** add per-file verification state and editor checklist; remove blanket supplementary access.
5. **Gate E — Revision continuity:** preserve same reviewers across rounds with explicit replacement exceptions.
6. **Gate F — End-to-end workflow:** run authenticated browser and DB integration tests from submission through publication.
7. **Release gate:** review migration impact, backup/restore evidence, rollback, test results and deployment plan. Production changes require separate approval.

Do not combine unrelated refactors with these gates. Preserve all pre-existing local work and do not commit/push until the user has reviewed and approved the complete diff.

## 12. Decisions still requiring explicit confirmation

The three core decisions in Section 1 are recorded. The following implementation/policy details remain open and must not be guessed:

- Exact role model: dedicated `finance` role versus granular finance permissions attached to selected accounts.
- Whether admins may perform finance actions by default or only through explicit finance capability.
- Exact retention period for manuscript, reviewer reports, audit records and completed reviewer file access, taking applicable law and journal policy into account.
- Whether production may begin immediately after acceptance while APC is pending, with publication blocked until financial clearance. This specification proposes yes, but requires operational confirmation.
- Exact reviewer count, invitation timeout, deadline/reminder policy and handling of reviewer replacement.
- Exact co-author confirmation/signature timing and acceptable electronic-signature evidence.
- Whether editors may view high-level financial clearance (e.g. `cleared/not cleared`) without seeing amounts, invoices or evidence. Default proposal: expose only a minimal publication gate signal if operationally necessary.

## 13. Reference basis

### IJITEST public commitments reviewed

- IJITEST Author Guidelines: double-blind peer review, revision review by the same reviewers, editorial decision categories and stated review timelines.
- IJITEST APC policy: APC requested after successful peer review and formal acceptance; editor/reviewer access to billing information is prohibited; waivers are described.
- These public commitments were reviewed during the workflow research discussion on 2026-12-06. Recheck the live pages before changing policy text or deploying workflow behavior.

### External standards and guidance consulted

- ICMJE Recommendations, including responsibilities in submission and peer review, reviewer confidentiality and editorial responsibility.
- DOAJ Principles of Transparency and Best Practice in Scholarly Publishing, Version 4.0 (September 2022), including peer-review, fees, ethics and editorial-board transparency.
- DOAJ Guide to Applying, Version 2.9, including human oversight of automated tools and AI-related confidentiality concerns.
- COPE Ethical Guidelines for Peer Reviewers and COPE Ethics Toolkit.
- Crossref reference-deposit and reference-linking guidance.
- OpenAlex work/reference API documentation and citation matching notes.
- GROBID documentation and published extraction evaluation.

External standards are guidance and evaluation references; they are not a claim of IJITEST certification, membership, endorsement or compliance. Recheck current official versions before a compliance claim or policy revision.

---

**Change control:** This specification records the target workflow only. It does not authorize production database changes, credential changes, deployment, external DOI updates, or commit/push. Any material change to IJITEST's published commitments requires an explicit policy decision and corresponding public documentation update.


## Approved role and data-reconciliation decisions (2026-12-06)

### Four-role model

The approved role set is exactly `admin`, `editor`, `reviewer`, and `author`. Do not add a `finance` role or alter the role enum for this workflow.

- **Admin:** sole staff role with finance administration, payment verification, waivers, invoices, and access to payment evidence.
- **Editor:** full authorized editorial workflow; no invoice, payment amount, transaction reference, provider details, payment-proof URL/file, or finance administration access.
- **Reviewer:** assigned, version-scoped blinded manuscript and review access only; no finance access.

## 14. Current Gate Implementation Status & GROBID Boundary (2026-12-06)

- **Gate A (Editorial/financial separation):** Implemented locally. Acceptance/rejection are editorial decisions; APC eligibility starts after acceptance; payment/waiver actions do not mutate editorial status.
- **Gate B (Admin-only finance authorization):** Implemented locally. Finance operations, invoices, receipts, and payment proofs are restricted to admins (plus corresponding authors for their own payments); editors have no finance access.
- **Gate C (Reviewer assignment lifecycle):** Implemented locally (`0014_review_assignment_lifecycle.sql`, not applied). Completed, declined, revoked, and expired assignments lose manuscript access; access is version- and round-scoped.
- **Gate D (Per-file blinding verification):** Implemented locally (`0015_submission_file_blinding_checks.sql`, not applied). Each reviewer-visible file requires editorial checklist sign-off and SHA-256 verification before assignment or reviewer download.
- **Gate E (Reviewer continuity & controlled replacement):** Implemented locally (no new migration required). Revision submissions prepare carry-forward assignments for eligible previous-round reviewers, and invitations are dispatched only after the new version passes Gate D verification. Replacement requires admin/editor authorization, a mandatory reason, and records an audit event without exposing reviewer identities to authors.
- **Gate F (Authenticated end-to-end verification):** Pending. Authenticated browser and production verification have **not** been completed.
- **GROBID boundary:** GROBID is not required for submission, technical screening, peer review, revision, or editorial acceptance. Automated GROBID extraction is deferred to final production after formal acceptance once a private provider is available; unpublished manuscripts must never be sent to a public GROBID demo.

- **Author:** own submissions, decisions, invoices, payments, and payment evidence only.

Finance authorization must be enforced server-side across actions, repositories, route handlers, provider flows, notifications, and file access. Hiding UI controls is not sufficient.

### Production reconciliation

A read-only inventory of the Hostinger IJITEST database on 2026-12-06 found zero current `paymentPending` submission records. No production status conversion is required. Existing published submissions must not be rewritten or have decision actors/final decisions automatically backfilled. Historical acceptance event data is incomplete and includes one duplicate event.

Ten waived payment rows have `paid_at` and transaction references populated. Their meaning must be investigated before any data normalization; these fields must not be treated as proof of received funds.

### Gate A implementation boundary

The application refactor must remove payment-driven editorial status changes and stop using `paymentPending` as a submission/editorial state. It must preserve current published records and existing event history. Any future database migration requires a verified restorable backup and a per-record reconciliation report.


## Gate A implementation update — 2026-12-06

Local implementation is complete but not committed/pushed:

- Editorial acceptance/rejection now persists `status`, `finalDecision`, `decisionAt`, and `decisionBy`; APC amount is no longer read by the editorial decision action.
- Acceptance emails and notifications are editorial-only. Invoice/payment requests are a separate finance action after acceptance.
- Invoice initialization, payment portal access, Razorpay/PayPal flows, and waivers enforce accepted/published eligibility.
- Manual/provider settlement and waivers no longer modify submission status.
- Waiver writes now set `paid_at = NULL`; historical waived rows remain unchanged pending reconciliation.
- Camera-ready upload and payment evidence no longer move the submission into `paymentPending`.
- UI and author-action counters read editorial status and payment status independently.
- The legacy enum value remains temporarily for schema compatibility; no new workflow writes it. Its label is normalized to “Accepted for Publication”.

Validation after Gate A changes: 92 tests passed, TypeScript passed, ESLint passed. No production database/schema/deployment changes. Authenticated integration/browser verification remains outstanding. See `.task-summaries/phase-4-editorial-financial-state-separation.md`.


## Gate B implementation note ? finance confidentiality

The approved four-role model remains unchanged. Finance operations are restricted to administrators. Editors and reviewers do not receive payment records, APC amounts/status, invoice details, transaction references, or payment-proof metadata through submission-detail server actions. Editors retain editorial manuscript access, while the private file proxy denies `paymentProof`. Authors may access only their own payment workflow; administrators retain finance oversight. Provider callbacks use a server-only receipt dispatcher, while the public receipt action checks admin/corresponding-author authorization. A waiver is not treated as a cash receipt. These controls are implemented locally and remain subject to authenticated browser/integration verification and CI before release.


## Gate C implementation note ? reviewer assignment access lifecycle

Reviewer manuscript access is granted only while an assignment is accepted, is within its deadline, and matches the exact manuscript version and latest review round. Declined, completed, revoked, and expired assignments cannot retrieve manuscript files. Reviewers retain their own completed report history without manuscript access. Invitation tokens are one-time and cleared after response; expired invitations are transitioned to `expired`. Admins/editors can revoke outstanding assigned/accepted assignments with a required reason and an audit event. Reviewer-role data queries are scoped to the current reviewer. The additive enum migration is local only and must not be applied until migration/backup review and authenticated browser verification are complete.

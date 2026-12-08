# Future Feature Proposal — Bulk Article Page-Range Management

**Status:** Future planning only; not approved for implementation.  
**Working MCP tool name:** bulk-manuscript-rebranding (rename recommended).

## 1. Corrected problem

This is NOT a PDF/DOCX visual rebranding task.

The recent manual work updated the **start-page and end-page values for approximately 30 papers in the IJITEST database**, taking around 20–30 minutes. The goal is to make future batch page-range corrections efficient, validated and auditable.

## 2. Proposed feature

Create a bulk page-range update workflow that allows authorized staff or an AI agent through MCP to:

- Select articles by issue/volume or stable article IDs.
- Provide each article's start and end page.
- Validate article identity, page values and issue membership.
- Preview existing values against proposed values.
- Detect duplicate article IDs, invalid ranges and overlapping ranges.
- Apply explicitly confirmed updates.
- Return per-row outcomes and an audit report.
- Preserve old values and support safe correction/retry.

Do not infer page numbers from PDFs in this feature. Page ranges are supplied as structured input. Automatic PDF page detection, if desired, is a separate future feature.

## 3. Suggested workflow

1. Select the target issue/volume or provide a list of article IDs.
2. Supply structured rows containing article ID, start page and end page.
3. Resolve every ID to exactly one eligible article.
4. Validate positive integer page values and startPage <= endPage.
5. Check issue membership, duplicates, overlaps and journal-specific numbering rules.
6. Preview current and proposed values with warnings.
7. Require explicit confirmation.
8. Revalidate immediately before writing.
9. Apply changes transactionally and return a batch report.

Example input (illustrative only):

| articleId | startPage | endPage |
|---|---:|---:|
| article-id-A | 1 | 8 |
| article-id-B | 9 | 16 |

Confirm whether page ranges must be continuous, whether gaps are allowed, and how supplements/e-locators are represented.

## 4. Where the MCP tool should live

**Recommendation: extend the existing IJITEST MCP server in its existing repository/package. Do not create a separate MCP server just for this feature.**

The MCP tool should be a thin API client:

- **MCP server:** exposes the tool, validates the request shape, reads the API key from environment configuration and calls IJITEST.
- **IJITEST Next.js API/server layer:** owns authentication, role authorization, article resolution, business validation, transactions and audit logging.
- **MySQL:** remains the source of truth; only the IJITEST application layer writes to it.
- **storage-service:** not involved; this operation changes database metadata, not document bytes.

I inspected the current workspace at Z:\projects\IJITEST Main. It contains the IJITEST and storage-service repositories. A filename search did not locate an MCP-named source file in that workspace. Therefore, the actual IJITEST MCP repository/package location is **not yet verified**. It may be maintained separately or configured elsewhere. Locate and inspect the existing MCP implementation before deciding its exact file path. Do not assume it belongs inside the Next.js repository.

### API-key handling

- Read a dedicated key from an environment variable such as IJITEST_API_KEY.
- Never hard-code, commit, print or log the key.
- Validate it server-side and map it to a narrowly scoped service identity.
- Support key rotation and revocation.
- Keep authorization and business rules in the IJITEST API; MCP is not the security boundary.
- Do not expose arbitrary SQL or direct MySQL write access through this MCP tool.

## 5. MCP/API operations

The proposed name bulk-manuscript-rebranding is misleading because the task updates page metadata, not manuscript appearance. Prefer bulk-update-article-page-ranges.

Possible operations:

- validate_article_page_ranges — resolve IDs and validate without writing.
- preview_article_page_range_updates — show old/new values and warnings.
- apply_article_page_range_updates — apply a previously reviewed batch after explicit confirmation.
- get_page_range_batch_result — retrieve batch and per-row outcomes.

The API must revalidate at apply time because records may change after preview.

## 6. Integrity and audit requirements

- Confirm exact table, columns and article-to-issue relationships before implementation.
- Use stable IDs for writes; never rely on fuzzy title matching.
- Verify each article belongs to the intended issue/volume.
- Define atomic all-or-nothing versus per-row behavior. Prefer atomic updates for a single issue's page sequence unless requirements justify otherwise.
- Prevent concurrent batches from silently overwriting each other.
- Record before/after values, article ID, issue ID, actor/service identity, timestamp and batch ID.
- Ensure failed operations do not leave unexplained partial updates.
- Do not modify DOI, title, authors, publication status, manuscript files or references.

## 7. Rollout plan

**Phase 0 — Discovery**
- Identify the exact 30 records and manual procedure, if available.
- Inspect schema and current page-range columns.
- Confirm article/issue/volume relationships and numbering rules.
- Locate the existing IJITEST MCP server repository and inspect its environment-based API authentication.
- Confirm roles and audit conventions.

**Phase 1 — IJITEST API**
- Define typed batch contracts.
- Implement validation and preview.
- Add transaction/concurrency protection and audit history.
- Test authorization, invalid ranges, duplicates, overlaps, stale preview and rollback.

**Phase 2 — MCP**
- Extend the existing IJITEST MCP server.
- Read IJITEST_API_KEY from environment configuration.
- Add validate, preview, apply and result operations.
- Ensure no direct database writes from MCP.

**Phase 3 — Dev pilot**
- Dry-run against a small selected dev dataset.
- Compare every proposed change with expected page assignments.
- Apply only after explicit approval in dev.
- Verify article pages and metadata output.

**Phase 4 — Production readiness**
- Review permissions, audit, backup/rollback and logs.
- Require separate explicit production approval.
- Start with a controlled batch and reconcile results.

## 8. Success criteria

- Batch page-range updates replace repetitive per-article editing.
- Preview shows old and new values for every article.
- Ambiguous or invalid rows are rejected before writing.
- Only explicitly confirmed changes are applied.
- Updates are consistent, auditable and safely repeatable.
- MCP uses a scoped environment-provided API key and delegates writes to IJITEST.
- Measure actual time saved against the manual baseline of 20–30 minutes for 30 papers.

## 9. Questions before implementation

1. Which table and columns store start and end pages?
2. Were the 30 papers all in one issue/volume?
3. How were papers identified during the manual operation (article ID, DOI, title, manuscript number or spreadsheet)?
4. Should input come from Excel/CSV, pasted rows or JSON?
5. Must ranges be continuous and non-overlapping?
6. Where is the existing IJITEST MCP server repository/package?
7. Which roles or service scopes may validate and apply updates?

## 10. Scope boundary

This is a future feature proposal only. No code, schema, migration, API, MCP tool, database update or production operation is authorized by this document. Implementation requires confirmation of schema, numbering rules, MCP repository location and API authorization design.

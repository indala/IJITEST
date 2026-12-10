# IJITEST Automated Cron Jobs Directory

This document lists all automated cron endpoints exposed in the IJITEST application, their purposes, URL paths, file locations, and recommended trigger frequencies.

---

## 🔒 Security & Authentication

All cron endpoints are secured using a Bearer token verification. When calling any endpoint, you must supply the `CRON_SECRET` configured in your environment variables.

- **Request Method**: `GET`
- **Required Header**: `Authorization: Bearer <CRON_SECRET>`

---

## 📅 Cron Jobs Index

| Endpoint Route | Target File | Purpose | Recommended Schedule |
| :--- | :--- | :--- | :--- |
| `/api/cron/review-reminders` | `src/app/api/cron/review-reminders/route.ts` | Dispatches reviewer reminders & editor escalations | **Daily** (once a day) |
| /api/cron/cleanup-authors | src/app/api/cron/cleanup-authors/route.ts | Disabled: destructive author cleanup paused pending reviewed retention policy | Do not schedule |
| /api/cron/cleanup | src/app/api/cron/cleanup/route.ts | Disabled: destructive submission cleanup paused pending reviewed retention policy | Do not schedule |
| /api/cron/cleanup-chats | src/app/api/cron/cleanup-chats/route.ts | Prunes chat message logs older than 2 months | Monthly |
| `/api/cron/crossref-status` | `src/app/api/cron/crossref-status/route.ts` | Checks pending Crossref DOIs and marks confirmed registrations | **Hourly** |
| `/api/cron/sync-citations` | `src/app/api/cron/sync-citations/route.ts` | Syncs citation counts from Crossref & OpenAlex into `publications.citations` | **Daily** (03:00) |

---

## 🛠️ On-Demand Admin Webhooks (Not Scheduled)

These endpoints are **NOT recurring cron jobs** and should not be set on a timer. They are meant to be triggered **on-demand** by administrators or automated CLI / CI migration scripts.

| Endpoint Route | Target File | Purpose | Trigger Timing |
| :--- | :--- | :--- | :--- |
| `/api/admin/purge-cache` | `src/app/api/admin/purge-cache/route.ts` | Flushes all Next.js 16 cache tags, route trees, and React Query caches | **Manually / Scripted** whenever you perform direct database manipulation in MySQL |

**Example CLI usage after running SQL queries:**
```bash
curl -X POST "http://localhost:3000/api/admin/purge-cache" -H "Authorization: Bearer <CRON_SECRET>"
```

---

## 🔍 Detailed Cron Job Descriptions

### 1. Peer Review Deadline Reminders
* **Route**: `/api/cron/review-reminders`
* **File Location**: `ijitest/src/app/api/cron/review-reminders/route.ts`
* **Target Actions**: `processReviewReminders()` (`src/lib/review-reminders.ts`)
* **Frequency**: **Daily**
* **Detailed Behavior**:
  - Scans active review assignments (status is `assigned` or `accepted`) on papers that are in an active review stage (`submitted`, `editorAssigned`, `underReview`, `revisionRequested`).
  - Sends a gentle reminder to the reviewer **3 days before**, **1 day before**, and **on the day of the deadline**.
  - Sends overdue reminders to the reviewer **every 3 days** after the deadline.
  - Escalates to the assigning Editor/Admin **3 days** and **7 days** after a deadline passes.
  - Logs notification status in the DB and prevents sending duplicate reminders on the same day.

### 2. Inactive Author Cleanup — DISABLED
* **Route**: /api/cron/cleanup-authors
* **Status**: Returns HTTP 410 after valid cron authentication.
* **Effect**: No author, submission, database record, or storage file is deleted.
* **Re-enable only after**: A reviewed retention policy covers every submission independently, payments, reviews, editorial history, and file/database consistency.

### 3. Stale Submission and Orphan Author Cleanup — DISABLED
* **Route**: /api/cron/cleanup
* **Status**: Returns HTTP 410 after valid cron authentication.
* **Effect**: No submission, author, database record, or storage file is deleted.
* **Re-enable only after**: Per-submission retention deadlines, payment/review retention, transactional deletion, and retry-safe storage cleanup are reviewed.

### 4. Chat History Pruning
* **Frequency**: **Monthly**
* **Detailed Behavior**:
  - Deletes all chat message records in the database where `createdAt` is older than 2 months to optimize table size and performance.

### 5. Crossref DOI Registration Reconciliation
* **Route**: `/api/cron/crossref-status`
* **File Location**: `ijitest/src/app/api/cron/crossref-status/route.ts`
* **Frequency**: **Hourly**
* **Hostinger Request**: `GET https://<your-domain>/api/cron/crossref-status`
* **Required Header**: `Authorization: Bearer <CRON_SECRET>`
* **Detailed Behavior**:
  - Checks up to 50 publications marked `crossref` and `pending` against the Crossref public works API, using batches of five concurrent lookups.
  - Marks a publication `registered` only when Crossref returns the exact DOI, and logs a `doi_registered` event.
  - Leaves missing DOIs pending because Crossref indexing can lag behind deposit acceptance. Temporary lookup failures are reported so the next scheduled run can retry.
  - This verifies that the DOI is present in Crossref; it does not inspect Crossref deposit reports or identify why an unregistered deposit failed.

### 6. Citation Count Sync (Crossref + OpenAlex)
* **Route**: `/api/cron/sync-citations`
* **File Location**: `ijitest/src/app/api/cron/sync-citations/route.ts`
* **Target Actions**: `syncPublicationCitations()` (`src/lib/citation-sync.ts`)
* **Frequency**: **Daily** (`0 3 * * *`)
* **Hostinger Request**: `GET https://<your-domain>/api/cron/sync-citations`
* **Required Header**: `Authorization: Bearer <CRON_SECRET>`
* **Detailed Behavior**:
  - Queries up to 50 published papers with assigned DOIs in batches of 5.
  - Fetches `is-referenced-by-count` from Crossref and `cited_by_count` from OpenAlex (using `OPENALEX_API_KEY`).
  - Updates `publications.citations` with `Math.max(existingCitations, crossrefCount, openAlexCount)` and purges archive/paper cache tags when counts change.

-- Unique lease ownership token for safe concurrent/stale invitation email delivery; not applied to production.
ALTER TABLE `review_assignments`
  ADD COLUMN `delivery_lease_token` varchar(36) NULL AFTER `reminder_count`;

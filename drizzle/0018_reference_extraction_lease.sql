-- Lease claim token and expiration timestamp for safe stale pending-run recovery; not applied to production.
ALTER TABLE `reference_extraction_runs`
  ADD COLUMN `claim_token` varchar(64) NULL AFTER `error_message`,
  ADD COLUMN `lease_expires_at` timestamp NULL AFTER `claim_token`,
  ADD INDEX `idx_ref_run_version_status_lease` (`version_id`, `status`, `lease_expires_at`);

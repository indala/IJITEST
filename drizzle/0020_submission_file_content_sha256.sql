-- Nullable for legacy rows; new manuscript uploads persist the SHA-256 of the exact uploaded bytes.
ALTER TABLE `submission_files`
  ADD COLUMN `content_sha256` varchar(64) NULL AFTER `file_size`;

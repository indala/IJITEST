CREATE TABLE `reference_extraction_runs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `submission_id` int NOT NULL,
  `version_id` int NOT NULL,
  `source_file_id` int DEFAULT NULL,
  `triggered_by_user_id` varchar(36) DEFAULT NULL,
  `status` enum('pending','completed','completed_with_warnings','scanned_no_text','failed') NOT NULL DEFAULT 'pending',
  `parser_name` varchar(50) NOT NULL DEFAULT 'grobid',
  `parser_version` varchar(50) DEFAULT NULL,
  `source_format` enum('docx','pdf') DEFAULT NULL,
  `used_cached_pdf` tinyint(1) NOT NULL DEFAULT 0,
  `page_count` int NOT NULL DEFAULT 0,
  `reference_count` int NOT NULL DEFAULT 0,
  `warnings` json DEFAULT NULL,
  `error_message` text DEFAULT NULL,
  `started_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `completed_at` timestamp NULL DEFAULT NULL,
  CONSTRAINT `reference_extraction_runs_id` PRIMARY KEY(`id`),
  KEY `idx_ref_run_submission` (`submission_id`),
  KEY `idx_ref_run_version` (`version_id`),
  CONSTRAINT `reference_extraction_runs_submission_id_submissions_id_fk`
    FOREIGN KEY (`submission_id`) REFERENCES `submissions` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT `reference_extraction_runs_version_id_submission_versions_id_fk`
    FOREIGN KEY (`version_id`) REFERENCES `submission_versions` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT `reference_extraction_runs_source_file_id_submission_files_id_fk`
    FOREIGN KEY (`source_file_id`) REFERENCES `submission_files` (`id`) ON DELETE SET NULL ON UPDATE NO ACTION,
  CONSTRAINT `reference_extraction_runs_triggered_by_user_id_users_id_fk`
    FOREIGN KEY (`triggered_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint
CREATE TABLE `submission_references` (
  `id` int NOT NULL AUTO_INCREMENT,
  `run_id` int NOT NULL,
  `submission_id` int NOT NULL,
  `version_id` int NOT NULL,
  `sequence_number` int NOT NULL,
  `raw_text` text NOT NULL,
  `title` text DEFAULT NULL,
  `authors` json DEFAULT NULL,
  `year` int DEFAULT NULL,
  `journal_or_conference` text DEFAULT NULL,
  `publisher` varchar(255) DEFAULT NULL,
  `volume` varchar(50) DEFAULT NULL,
  `issue` varchar(50) DEFAULT NULL,
  `pages` varchar(100) DEFAULT NULL,
  `doi` varchar(255) DEFAULT NULL,
  `normalized_doi` varchar(255) DEFAULT NULL,
  `isbn` varchar(64) DEFAULT NULL,
  `issn` varchar(64) DEFAULT NULL,
  `url` varchar(1000) DEFAULT NULL,
  `source_location` varchar(100) DEFAULT NULL,
  `confidence` double NOT NULL DEFAULT 0,
  `warnings` json DEFAULT NULL,
  `verification_status` enum('unverified','confirmed','uncertain','unmatched') NOT NULL DEFAULT 'unverified',
  `matched_source` varchar(30) DEFAULT NULL,
  `external_metadata` json DEFAULT NULL,
  `verified_by_user_id` varchar(36) DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  CONSTRAINT `submission_references_id` PRIMARY KEY(`id`),
  UNIQUE KEY `idx_sub_ref_run_seq` (`run_id`,`sequence_number`),
  KEY `idx_sub_ref_version` (`version_id`),
  KEY `idx_sub_ref_submission` (`submission_id`),
  CONSTRAINT `submission_references_run_id_reference_extraction_runs_id_fk`
    FOREIGN KEY (`run_id`) REFERENCES `reference_extraction_runs` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT `submission_references_submission_id_submissions_id_fk`
    FOREIGN KEY (`submission_id`) REFERENCES `submissions` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT `submission_references_version_id_submission_versions_id_fk`
    FOREIGN KEY (`version_id`) REFERENCES `submission_versions` (`id`) ON DELETE CASCADE ON UPDATE NO ACTION,
  CONSTRAINT `submission_references_verified_by_user_id_users_id_fk`
    FOREIGN KEY (`verified_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE NO ACTION
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

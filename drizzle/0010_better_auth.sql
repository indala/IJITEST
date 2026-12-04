ALTER TABLE `users`
    ADD COLUMN `name` varchar(255) NOT NULL DEFAULT 'User' AFTER `email`,
    ADD COLUMN `image` varchar(500) DEFAULT NULL AFTER `name`;

UPDATE `users` AS u
INNER JOIN `user_profiles` AS p ON p.`user_id` = u.`id`
SET u.`name` = p.`full_name`,
    u.`image` = p.`photo_url`
WHERE u.`name` = 'User';

CREATE TABLE `auth_sessions` (
    `id` varchar(36) NOT NULL,
    `expires_at` timestamp NOT NULL,
    `token` varchar(255) NOT NULL,
    `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
    `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
    `ip_address` varchar(255) DEFAULT NULL,
    `user_agent` text DEFAULT NULL,
    `user_id` varchar(36) NOT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `auth_sessions_token_unique` (`token`),
    KEY `auth_sessions_user_id_idx` (`user_id`),
    CONSTRAINT `auth_sessions_user_id_users_id_fk`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `auth_accounts` (
    `id` varchar(36) NOT NULL,
    `account_id` varchar(255) NOT NULL,
    `provider_id` varchar(255) NOT NULL,
    `user_id` varchar(36) NOT NULL,
    `access_token` text DEFAULT NULL,
    `refresh_token` text DEFAULT NULL,
    `id_token` text DEFAULT NULL,
    `access_token_expires_at` timestamp NULL DEFAULT NULL,
    `refresh_token_expires_at` timestamp NULL DEFAULT NULL,
    `scope` text DEFAULT NULL,
    `password` text DEFAULT NULL,
    `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
    `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
    PRIMARY KEY (`id`),
    UNIQUE KEY `auth_accounts_provider_account_unique` (`provider_id`, `account_id`),
    KEY `auth_accounts_user_id_idx` (`user_id`),
    CONSTRAINT `auth_accounts_user_id_users_id_fk`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE `auth_verifications` (
    `id` varchar(36) NOT NULL,
    `identifier` varchar(255) NOT NULL,
    `value` text NOT NULL,
    `expires_at` timestamp NOT NULL,
    `created_at` timestamp NULL DEFAULT current_timestamp(),
    `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
    PRIMARY KEY (`id`),
    KEY `auth_verifications_identifier_idx` (`identifier`)
) ENGINE=InnoDB;

INSERT INTO `auth_accounts` (
    `id`, `account_id`, `provider_id`, `user_id`, `password`, `created_at`, `updated_at`
)
SELECT
    UUID(), u.`id`, 'credential', u.`id`, u.`password_hash`,
    COALESCE(u.`created_at`, CURRENT_TIMESTAMP),
    COALESCE(u.`updated_at`, CURRENT_TIMESTAMP)
FROM `users` AS u
WHERE u.`password_hash` IS NOT NULL;
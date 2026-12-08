-- ColorDrop: Color Sort Puzzle — Hostinger-Ready MySQL 8+ / MariaDB Schema (v3)
-- Import directly into database: u146850148_colordrop
-- Domain: https://colordrop.rakibalom.com

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Users (Email/Password + Google Sign-In + Admin Roles + Ban/VIP/Geo/Sync)
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(80) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `google_sub` VARCHAR(128) DEFAULT NULL,
  `provider` ENUM('email','google') NOT NULL DEFAULT 'email',
  `avatar_id` VARCHAR(32) NOT NULL DEFAULT 'cat',
  `role` ENUM('player','admin') NOT NULL DEFAULT 'player',
  `status` ENUM('active','banned') NOT NULL DEFAULT 'active',
  `ban_reason` VARCHAR(255) DEFAULT NULL,
  `ad_free_until` DATETIME DEFAULT NULL,
  `server_sync_version` INT UNSIGNED NOT NULL DEFAULT 1,
  `last_ip` VARCHAR(45) DEFAULT NULL,
  `country_code` CHAR(2) NOT NULL DEFAULT 'XX',
  `country_name` VARCHAR(64) DEFAULT NULL,
  `city` VARCHAR(64) DEFAULT NULL,
  `device_platform` VARCHAR(32) DEFAULT NULL,
  `device_model` VARCHAR(120) DEFAULT NULL,
  `device_screen` VARCHAR(32) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_login_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_google_sub` (`google_sub`),
  KEY `idx_users_country` (`country_code`),
  KEY `idx_users_platform` (`device_platform`),
  KEY `idx_users_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Bearer Auth Tokens
CREATE TABLE IF NOT EXISTS `auth_tokens` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_token_hash` (`token_hash`),
  KEY `idx_tokens_user` (`user_id`),
  CONSTRAINT `fk_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Password Reset Codes (Forgot Password Flow)
CREATE TABLE IF NOT EXISTS `password_resets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(190) NOT NULL,
  `code_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_resets_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Cloud Game Saves & Lifetime Player Stats
CREATE TABLE IF NOT EXISTS `game_saves` (
  `user_id` BIGINT UNSIGNED NOT NULL,
  `device_id` VARCHAR(80) DEFAULT NULL,
  `unlocked_level` INT UNSIGNED NOT NULL DEFAULT 1,
  `current_level` INT UNSIGNED NOT NULL DEFAULT 1,
  `coins` INT UNSIGNED NOT NULL DEFAULT 250,
  `stars` INT UNSIGNED NOT NULL DEFAULT 0,
  `best_streak` INT UNSIGNED NOT NULL DEFAULT 0,
  `levels_solved` INT UNSIGNED NOT NULL DEFAULT 0,
  `play_seconds` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `free_undo_tokens` INT UNSIGNED NOT NULL DEFAULT 2,
  `free_hint_tokens` INT UNSIGNED NOT NULL DEFAULT 2,
  `free_shuffle_tokens` INT UNSIGNED NOT NULL DEFAULT 2,
  `banner_views` INT UNSIGNED NOT NULL DEFAULT 0,
  `interstitial_views` INT UNSIGNED NOT NULL DEFAULT 0,
  `rewarded_views` INT UNSIGNED NOT NULL DEFAULT 0,
  `save_json` LONGTEXT DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  KEY `idx_saves_level` (`unlocked_level`),
  CONSTRAINT `fk_saves_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Anonymous & Logged-In Installs / Device Registry
CREATE TABLE IF NOT EXISTS `analytics_installs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `device_id` VARCHAR(80) NOT NULL,
  `user_id` BIGINT UNSIGNED DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `country_code` CHAR(2) NOT NULL DEFAULT 'XX',
  `country_name` VARCHAR(64) DEFAULT NULL,
  `city` VARCHAR(64) DEFAULT NULL,
  `platform` VARCHAR(32) NOT NULL DEFAULT 'unknown',
  `device_model` VARCHAR(120) DEFAULT NULL,
  `screen_size` VARCHAR(32) DEFAULT NULL,
  `language` VARCHAR(24) DEFAULT NULL,
  `app_version` VARCHAR(24) DEFAULT '3.0.0',
  `session_count` INT UNSIGNED NOT NULL DEFAULT 1,
  `first_seen_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_install_device` (`device_id`),
  KEY `idx_install_country` (`country_code`),
  KEY `idx_install_platform` (`platform`),
  KEY `idx_install_last_seen` (`last_seen_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Detailed Analytics & Ad Events Stream
CREATE TABLE IF NOT EXISTS `analytics_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED DEFAULT NULL,
  `device_id` VARCHAR(80) NOT NULL,
  `event_type` VARCHAR(40) NOT NULL,
  `level_num` INT UNSIGNED DEFAULT 1,
  `ad_type` VARCHAR(24) DEFAULT NULL,
  `ad_placement` VARCHAR(64) DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `country_code` CHAR(2) NOT NULL DEFAULT 'XX',
  `platform` VARCHAR(32) DEFAULT NULL,
  `payload_json` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_events_type_date` (`event_type`, `created_at`),
  KEY `idx_events_ad_type` (`ad_type`, `created_at`),
  KEY `idx_events_user` (`user_id`),
  KEY `idx_events_country` (`country_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Dynamic Multi-Period Leaderboards (Daily 50 / Weekly 100 / Monthly 500 / All-Time 10,000)
CREATE TABLE IF NOT EXISTS `leaderboard_scores` (
  `user_id` BIGINT UNSIGNED NOT NULL,
  `period_type` ENUM('daily','weekly','monthly','all_time') NOT NULL,
  `period_key` VARCHAR(16) NOT NULL,
  `score` INT UNSIGNED NOT NULL DEFAULT 0,
  `unlocked_level` INT UNSIGNED NOT NULL DEFAULT 1,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `period_type`, `period_key`),
  KEY `idx_lb_rank_lookup` (`period_type`, `period_key`, `score` DESC, `unlocked_level` DESC),
  CONSTRAINT `fk_lb_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Live App, AdMob, Web Ads, Google Pay, Maintenance & MCP Config
CREATE TABLE IF NOT EXISTS `app_config` (
  `config_key` VARCHAR(64) NOT NULL,
  `config_value` TEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. MCP Server Audit Log
CREATE TABLE IF NOT EXISTS `mcp_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tool_name` VARCHAR(64) NOT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `status` ENUM('ok','denied','error') NOT NULL DEFAULT 'ok',
  `summary` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mcp_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. IP Geolocation Cache (Fast zero-latency Country & City lookup)
CREATE TABLE IF NOT EXISTS `ip_geo_cache` (
  `ip_address` VARCHAR(45) NOT NULL,
  `country_code` CHAR(2) NOT NULL DEFAULT 'XX',
  `country_name` VARCHAR(64) DEFAULT NULL,
  `city` VARCHAR(64) DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ip_address`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Payments & Store Transactions (Google Pay + Coin Store + Ad-Free Passes)
CREATE TABLE IF NOT EXISTS `transactions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED DEFAULT NULL,
  `device_id` VARCHAR(80) DEFAULT NULL,
  `product_id` VARCHAR(64) NOT NULL,
  `product_name` VARCHAR(100) NOT NULL,
  `product_type` ENUM('coins','ad_free','bundle') NOT NULL DEFAULT 'coins',
  `amount_usd` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `coins_spent` INT UNSIGNED NOT NULL DEFAULT 0,
  `coins_granted` INT UNSIGNED NOT NULL DEFAULT 0,
  `ad_free_days` INT UNSIGNED NOT NULL DEFAULT 0,
  `payment_method` VARCHAR(32) NOT NULL DEFAULT 'gpay',
  `provider_tx_id` VARCHAR(128) DEFAULT NULL,
  `status` ENUM('completed','pending','failed','refunded') NOT NULL DEFAULT 'completed',
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `country_code` CHAR(2) NOT NULL DEFAULT 'XX',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tx_user` (`user_id`),
  KEY `idx_tx_date` (`created_at`),
  KEY `idx_tx_method` (`payment_method`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `app_config` (`config_key`, `config_value`) VALUES
  ('admob_app_id', 'ca-app-pub-8183914844375779~7314934418'),
  ('admob_banner_id', 'ca-app-pub-8183914844375779/3912756350'),
  ('admob_rewarded_id', 'ca-app-pub-8183914844375779/6347348001'),
  ('admob_interstitial_id', 'ca-app-pub-8183914844375779/3184117718'),
  ('force_interstitial_levels', '3'),
  ('web_ads_enabled', '1'),
  ('web_adsense_client', 'ca-pub-8183914844375779'),
  ('web_adsense_banner_slot', ''),
  ('gpay_enabled', '1'),
  ('gpay_environment', 'TEST'),
  ('gpay_merchant_id', 'BCR2DN4T7COLORDROP'),
  ('gpay_merchant_name', 'ColorDrop Studio'),
  ('maintenance_mode', '0'),
  ('maintenance_message', 'ColorDrop is undergoing a quick upgrade. Please check back in a few minutes!'),
  ('mcp_enabled', '1'),
  ('mcp_mode', 'full'),
  ('mcp_api_key', 'cd_mcp_live_8c74b91a6e3d502f4b8e1c9a7d204f63e8a1b5c9d2f47061'),
  ('mcp_ip_whitelist', ''),
  ('apk_version', '3.0.0');

-- Default Super Admin Account
-- Email: admin@colordrop.rakibalom.com
-- Password: ColorDrop#Admin94;
INSERT INTO `users` (`name`, `email`, `password_hash`, `provider`, `role`, `country_code`)
VALUES (
  'Super Admin',
  'admin@colordrop.rakibalom.com',
  '$2y$12$CCkKznR.XK/A4iNlJjss0eYMhFtdTaT/JidBIGe1EL54kxzXnu//i',
  'email',
  'admin',
  'BD'
)
ON DUPLICATE KEY UPDATE
  `password_hash` = VALUES(`password_hash`),
  `role` = 'admin';

SET FOREIGN_KEY_CHECKS = 1;

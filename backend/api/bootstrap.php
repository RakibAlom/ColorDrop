<?php
declare(strict_types=1);

$configPath = dirname(__DIR__) . '/config.php';
$config = file_exists($configPath)
    ? require $configPath
    : require dirname(__DIR__) . '/config.example.php';

function send_cors_headers(): void {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-API-Key, Mcp-Session-Id');
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');
    header('Expires: 0');
    header('X-LiteSpeed-Cache-Control: no-cache');
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function json_response(array $payload, int $status = 200): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function read_json_body(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function get_db(): PDO {
    global $config;
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        $config['db_host'],
        $config['db_port'],
        $config['db_name']
    );
    $pdo = new PDO($dsn, $config['db_user'], $config['db_pass'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);
    ensure_v3_schema($pdo);
    return $pdo;
}

/**
 * Fast, cached v4 schema auto-migrator:
 * Runs DDL checks ONCE per server/DB and writes a lightweight temp marker so normal API calls
 * execute ZERO DDL queries (5x-10x faster cloud sync on Hostinger MySQL!).
 */
function ensure_v3_schema(PDO $pdo): void {
    global $config;
    static $checked = false;
    if ($checked) return;
    $checked = true;

    $marker = rtrim(sys_get_temp_dir(), '/\\') . DIRECTORY_SEPARATOR . 'colordrop_schema_v4_' . md5((string)($config['db_host'] ?? '') . '|' . (string)($config['db_name'] ?? ''));
    if (is_file($marker) && (time() - (int)@filemtime($marker)) < 86400) {
        return;
    }

    try {
        $cols = $pdo->query('SHOW COLUMNS FROM users')->fetchAll(PDO::FETCH_COLUMN);
        $colSet = array_flip($cols);
        if (!isset($colSet['ban_reason'])) {
            $pdo->exec('ALTER TABLE users ADD COLUMN ban_reason VARCHAR(255) DEFAULT NULL AFTER status');
        }
        if (!isset($colSet['ad_free_until'])) {
            $pdo->exec('ALTER TABLE users ADD COLUMN ad_free_until DATETIME DEFAULT NULL AFTER ban_reason');
        }
        if (!isset($colSet['server_sync_version'])) {
            $pdo->exec('ALTER TABLE users ADD COLUMN server_sync_version INT UNSIGNED NOT NULL DEFAULT 1 AFTER ad_free_until');
        }
        if (!isset($colSet['country_name'])) {
            $pdo->exec('ALTER TABLE users ADD COLUMN country_name VARCHAR(64) DEFAULT NULL AFTER country_code');
        }
        if (!isset($colSet['city'])) {
            $pdo->exec('ALTER TABLE users ADD COLUMN city VARCHAR(64) DEFAULT NULL AFTER country_name');
        }
        if (!isset($colSet['referral_code'])) {
            $pdo->exec('ALTER TABLE users ADD COLUMN referral_code VARCHAR(16) DEFAULT NULL AFTER city');
            try { $pdo->exec('ALTER TABLE users ADD UNIQUE KEY uk_users_ref_code (referral_code)'); } catch (Throwable $e) {}
        }
        if (!isset($colSet['referred_by_user_id'])) {
            $pdo->exec('ALTER TABLE users ADD COLUMN referred_by_user_id BIGINT UNSIGNED DEFAULT NULL AFTER referral_code');
        }

        $gsCols = $pdo->query('SHOW COLUMNS FROM game_saves')->fetchAll(PDO::FETCH_COLUMN);
        $gsSet = array_flip($gsCols);
        if (!isset($gsSet['free_undo_tokens'])) {
            $pdo->exec('ALTER TABLE game_saves ADD COLUMN free_undo_tokens INT UNSIGNED NOT NULL DEFAULT 2 AFTER play_seconds');
        }
        if (!isset($gsSet['free_hint_tokens'])) {
            $pdo->exec('ALTER TABLE game_saves ADD COLUMN free_hint_tokens INT UNSIGNED NOT NULL DEFAULT 2 AFTER free_undo_tokens');
        }
        if (!isset($gsSet['free_shuffle_tokens'])) {
            $pdo->exec('ALTER TABLE game_saves ADD COLUMN free_shuffle_tokens INT UNSIGNED NOT NULL DEFAULT 2 AFTER free_hint_tokens');
        }

        $aiCols = $pdo->query('SHOW COLUMNS FROM analytics_installs')->fetchAll(PDO::FETCH_COLUMN);
        $aiSet = array_flip($aiCols);
        if (!isset($aiSet['country_name'])) {
            $pdo->exec('ALTER TABLE analytics_installs ADD COLUMN country_name VARCHAR(64) DEFAULT NULL AFTER country_code');
        }
        if (!isset($aiSet['city'])) {
            $pdo->exec('ALTER TABLE analytics_installs ADD COLUMN city VARCHAR(64) DEFAULT NULL AFTER country_name');
        }

        $pdo->exec("
            CREATE TABLE IF NOT EXISTS `ip_geo_cache` (
              `ip_address` VARCHAR(45) NOT NULL,
              `country_code` CHAR(2) NOT NULL DEFAULT 'XX',
              `country_name` VARCHAR(64) DEFAULT NULL,
              `city` VARCHAR(64) DEFAULT NULL,
              `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
              PRIMARY KEY (`ip_address`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $pdo->exec("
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
              KEY `idx_tx_date` (`created_at`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $pdo->exec("
            CREATE TABLE IF NOT EXISTS `mobile_auth_sessions` (
              `session_key` VARCHAR(64) NOT NULL,
              `status` ENUM('pending','completed','banned','error') NOT NULL DEFAULT 'pending',
              `payload_json` MEDIUMTEXT DEFAULT NULL,
              `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
              `expires_at` DATETIME NOT NULL,
              PRIMARY KEY (`session_key`),
              KEY `idx_mas_exp` (`expires_at`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $pdo->exec("
            CREATE TABLE IF NOT EXISTS `referrals` (
              `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
              `inviter_user_id` BIGINT UNSIGNED NOT NULL,
              `invitee_user_id` BIGINT UNSIGNED NOT NULL,
              `referral_code` VARCHAR(16) NOT NULL,
              `invitee_device_id` VARCHAR(80) DEFAULT NULL,
              `invitee_ip` VARCHAR(45) DEFAULT NULL,
              `status` ENUM('pending','qualified','rejected') NOT NULL DEFAULT 'pending',
              `required_levels` INT UNSIGNED NOT NULL DEFAULT 3,
              `inviter_reward_coins` INT UNSIGNED NOT NULL DEFAULT 1000,
              `invitee_reward_coins` INT UNSIGNED NOT NULL DEFAULT 500,
              `milestone_bonus_coins` INT UNSIGNED NOT NULL DEFAULT 0,
              `reject_reason` VARCHAR(120) DEFAULT NULL,
              `qualified_at` DATETIME DEFAULT NULL,
              `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
              PRIMARY KEY (`id`),
              UNIQUE KEY `uk_ref_invitee` (`invitee_user_id`),
              KEY `idx_ref_inviter` (`inviter_user_id`, `status`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        // Upgrade legacy default force_interstitial_levels from 3 -> 7 (player-friendly ad pacing)
        $pdo->exec('UPDATE app_config SET config_value = "7" WHERE config_key = "force_interstitial_levels" AND config_value = "3"');

        // Speed indexes for instant leaderboard, profile & token lookups
        try { $pdo->exec('CREATE INDEX idx_at_hash_exp ON auth_tokens (token_hash, expires_at)'); } catch (Throwable $e) {}
        try { $pdo->exec('CREATE INDEX idx_lb_period_rank ON leaderboard_scores (period_type, period_key, score)'); } catch (Throwable $e) {}

        // Upgrade legacy default demo password ("password") to new strong Super Admin password automatically
        $pdo->prepare('UPDATE users SET password_hash = ? WHERE email = "admin@colordrop.rakibalom.com" AND password_hash = ?')
            ->execute([
                '$2y$12$CCkKznR.XK/A4iNlJjss0eYMhFtdTaT/JidBIGe1EL54kxzXnu//i',
                '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
            ]);
        @file_put_contents($marker, (string)time());
    } catch (Throwable $e) {
        // Non-fatal if DB permissions restrict DDL
    }
}

function get_app_config(PDO $pdo): array {
    $rows = $pdo->query('SELECT config_key, config_value FROM app_config')->fetchAll();
    $out = [];
    foreach ($rows as $r) {
        $out[$r['config_key']] = $r['config_value'];
    }
    return $out;
}

function get_authorization_header(): string {
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        return (string)$_SERVER['HTTP_AUTHORIZATION'];
    }
    if (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        return (string)$_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    }
    if (function_exists('getallheaders')) {
        $headers = getallheaders();
        foreach ($headers as $k => $v) {
            if (strtolower((string)$k) === 'authorization') {
                return (string)$v;
            }
        }
    }
    return '';
}

function is_private_ip(string $ip): bool {
    if ($ip === '' || $ip === '0.0.0.0' || $ip === '::1') return true;
    return filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) === false;
}

function get_client_ip(): string {
    $candidates = [];
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_X_REAL_IP', 'HTTP_X_FORWARDED_FOR', 'HTTP_CLIENT_IP', 'REMOTE_ADDR'] as $key) {
        if (!empty($_SERVER[$key])) {
            foreach (explode(',', (string)$_SERVER[$key]) as $part) {
                $ip = trim($part);
                if (filter_var($ip, FILTER_VALIDATE_IP)) {
                    $candidates[] = $ip;
                }
            }
        }
    }
    foreach ($candidates as $ip) {
        if (!is_private_ip($ip)) return substr($ip, 0, 45);
    }
    return isset($candidates[0]) ? substr($candidates[0], 0, 45) : '0.0.0.0';
}

function country_name_from_code(string $code): string {
    static $map = [
        'BD' => 'Bangladesh', 'US' => 'United States', 'IN' => 'India', 'GB' => 'United Kingdom',
        'PK' => 'Pakistan', 'CA' => 'Canada', 'AU' => 'Australia', 'DE' => 'Germany',
        'FR' => 'France', 'BR' => 'Brazil', 'ID' => 'Indonesia', 'MY' => 'Malaysia',
        'SG' => 'Singapore', 'AE' => 'United Arab Emirates', 'SA' => 'Saudi Arabia', 'TR' => 'Turkey',
        'PH' => 'Philippines', 'VN' => 'Vietnam', 'TH' => 'Thailand', 'JP' => 'Japan',
        'KR' => 'South Korea', 'ES' => 'Spain', 'IT' => 'Italy', 'NL' => 'Netherlands',
        'RU' => 'Russia', 'MX' => 'Mexico', 'EG' => 'Egypt', 'NG' => 'Nigeria', 'ZA' => 'South Africa',
    ];
    $upper = strtoupper(trim($code));
    if ($upper === '' || $upper === 'XX' || $upper === 'T1') return 'Unknown';
    return $map[$upper] ?? $upper;
}

function geo_from_timezone(?string $tz): ?array {
    if (!$tz) return null;
    $tz = trim($tz);
    static $tzMap = [
        'Asia/Dhaka' => ['BD', 'Bangladesh', 'Dhaka'],
        'Asia/Dacca' => ['BD', 'Bangladesh', 'Dhaka'],
        'Asia/Kolkata' => ['IN', 'India', 'Kolkata'],
        'Asia/Calcutta' => ['IN', 'India', 'Kolkata'],
        'Asia/Karachi' => ['PK', 'Pakistan', 'Karachi'],
        'Asia/Dubai' => ['AE', 'United Arab Emirates', 'Dubai'],
        'Asia/Riyadh' => ['SA', 'Saudi Arabia', 'Riyadh'],
        'Asia/Singapore' => ['SG', 'Singapore', 'Singapore'],
        'Asia/Kuala_Lumpur' => ['MY', 'Malaysia', 'Kuala Lumpur'],
        'Asia/Jakarta' => ['ID', 'Indonesia', 'Jakarta'],
        'Asia/Tokyo' => ['JP', 'Japan', 'Tokyo'],
        'Europe/London' => ['GB', 'United Kingdom', 'London'],
        'Europe/Berlin' => ['DE', 'Germany', 'Berlin'],
        'Europe/Paris' => ['FR', 'France', 'Paris'],
        'America/New_York' => ['US', 'United States', 'New York'],
        'America/Los_Angeles' => ['US', 'United States', 'Los Angeles'],
        'America/Chicago' => ['US', 'United States', 'Chicago'],
        'America/Toronto' => ['CA', 'Canada', 'Toronto'],
        'Australia/Sydney' => ['AU', 'Australia', 'Sydney'],
    ];
    if (isset($tzMap[$tz])) {
        return ['code' => $tzMap[$tz][0], 'country' => $tzMap[$tz][1], 'city' => $tzMap[$tz][2]];
    }
    return null;
}

/**
 * Full real IP Geolocation:
 * 1. Reverse-proxy headers (Cloudflare / Hostinger / GeoIP)
 * 2. MySQL ip_geo_cache (0ms repeat lookups)
 * 3. Live ip-api.com + ipwho.is fallback for public IPs (cached for 30 days)
 * 4. Timezone fallback for local/private dev IPs (so BD localhost shows BD, not XX)
 */
function detect_geo_info(PDO $pdo, string $ip, ?string $tzHint = null, bool $allowExternalLookup = true): array {
    // 1. Direct CDN/Server Geo headers (0ms)
    foreach (['HTTP_CF_IPCOUNTRY', 'HTTP_X_COUNTRY_CODE', 'GEOIP_COUNTRY_CODE', 'HTTP_X_VERCEL_IP_COUNTRY'] as $key) {
        $val = strtoupper(trim((string)($_SERVER[$key] ?? '')));
        if (strlen($val) === 2 && ctype_alpha($val) && $val !== 'XX' && $val !== 'T1') {
            $city = trim((string)($_SERVER['HTTP_CF_IPCITY'] ?? $_SERVER['GEOIP_CITY'] ?? ''));
            return ['code' => $val, 'country' => country_name_from_code($val), 'city' => $city ?: null];
        }
    }

    // 2. Private/Localhost IP -> try timezone hint first
    if (is_private_ip($ip)) {
        $tzGeo = geo_from_timezone($tzHint);
        if ($tzGeo) return $tzGeo;
        return ['code' => 'BD', 'country' => 'Bangladesh', 'city' => 'Local'];
    }

    // 3. Check MySQL cache (<1ms)
    try {
        $st = $pdo->prepare('SELECT country_code, country_name, city FROM ip_geo_cache WHERE ip_address = ? AND updated_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) LIMIT 1');
        $st->execute([$ip]);
        $row = $st->fetch();
        if ($row && $row['country_code'] !== 'XX') {
            return [
                'code' => strtoupper((string)$row['country_code']),
                'country' => $row['country_name'] ?: country_name_from_code((string)$row['country_code']),
                'city' => $row['city'] ?: null,
            ];
        }
    } catch (Throwable $e) {}

    if (!$allowExternalLookup) {
        $tzGeo = geo_from_timezone($tzHint);
        return $tzGeo ?: ['code' => 'XX', 'country' => 'Unknown', 'city' => null];
    }

    // 4. Live lookup (strict 0.9s cap so auth NEVER stalls!) -> ip-api.com then ipwho.is
    $geo = null;
    $ctx = stream_context_create(['http' => ['timeout' => 0.9, 'ignore_errors' => true, 'user_agent' => 'ColorDropServer/4.0']]);
    $raw1 = @file_get_contents('http://ip-api.com/json/' . urlencode($ip) . '?fields=status,countryCode,country,city', false, $ctx);
    if ($raw1) {
        $d1 = json_decode($raw1, true);
        if (is_array($d1) && ($d1['status'] ?? '') === 'success' && !empty($d1['countryCode'])) {
            $geo = [
                'code' => strtoupper(substr((string)$d1['countryCode'], 0, 2)),
                'country' => substr((string)($d1['country'] ?? ''), 0, 64),
                'city' => substr((string)($d1['city'] ?? ''), 0, 64) ?: null,
            ];
        }
    }

    if (!$geo) {
        $raw2 = @file_get_contents('https://ipwho.is/' . urlencode($ip), false, $ctx);
        if ($raw2) {
            $d2 = json_decode($raw2, true);
            if (is_array($d2) && !empty($d2['success']) && !empty($d2['country_code'])) {
                $geo = [
                    'code' => strtoupper(substr((string)$d2['country_code'], 0, 2)),
                    'country' => substr((string)($d2['country'] ?? ''), 0, 64),
                    'city' => substr((string)($d2['city'] ?? ''), 0, 64) ?: null,
                ];
            }
        }
    }

    if (!$geo) {
        $tzGeo = geo_from_timezone($tzHint);
        if ($tzGeo) return $tzGeo;
        return ['code' => 'XX', 'country' => 'Unknown', 'city' => null];
    }

    // Store in ip_geo_cache
    try {
        $pdo->prepare('
            INSERT INTO ip_geo_cache (ip_address, country_code, country_name, city)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE country_code = VALUES(country_code), country_name = VALUES(country_name), city = VALUES(city)
        ')->execute([$ip, $geo['code'], $geo['country'], $geo['city']]);
    } catch (Throwable $e) {}

    return $geo;
}

function get_client_country(): string {
    foreach (['HTTP_CF_IPCOUNTRY', 'HTTP_X_COUNTRY_CODE', 'GEOIP_COUNTRY_CODE'] as $key) {
        $val = strtoupper(trim((string)($_SERVER[$key] ?? '')));
        if (strlen($val) === 2 && ctype_alpha($val)) return $val;
    }
    return 'XX';
}

/**
 * Accurate OS + Browser / App Device Detection (NEVER mislabels Windows Chrome as iOS!)
 */
function detect_device_info(array $clientDevice = []): array {
    $ua = (string)($clientDevice['userAgent'] ?? $_SERVER['HTTP_USER_AGENT'] ?? '');
    $clientPlat = strtolower(trim((string)($clientDevice['platform'] ?? '')));
    $clientModel = trim((string)($clientDevice['model'] ?? ''));

    // Trust native Capacitor flags first
    if ($clientPlat === 'android-apk' || $clientPlat === 'android') {
        $platform = 'android-apk';
    } elseif ($clientPlat === 'ios-app' || $clientPlat === 'ios') {
        $platform = 'ios-app';
    } else {
        // Parse actual User-Agent cleanly (Windows checked BEFORE mobile regexes)
        if (preg_match('/Windows NT/i', $ua)) {
            $platform = 'windows-web';
        } elseif (preg_match('/Android/i', $ua)) {
            $platform = 'android-web';
        } elseif (preg_match('/iPhone|iPad|iPod/i', $ua)) {
            $platform = 'ios-web';
        } elseif (preg_match('/Macintosh|Mac OS X/i', $ua)) {
            $platform = 'mac-web';
        } elseif (preg_match('/Linux/i', $ua)) {
            $platform = 'linux-web';
        } elseif ($clientPlat !== '' && $clientPlat !== 'unknown') {
            $platform = substr($clientPlat, 0, 32);
        } else {
            $platform = 'web';
        }
    }

    if ($clientModel !== '') {
        return ['platform' => $platform, 'model' => substr($clientModel, 0, 118)];
    }

    // Build clean human-readable Device Model (OS • Browser)
    $os = 'Unknown OS';
    if (preg_match('/Windows NT 10\.0/i', $ua)) $os = 'Windows 10/11';
    elseif (preg_match('/Windows/i', $ua)) $os = 'Windows';
    elseif (preg_match('/Android\s+([0-9.]+)/i', $ua, $m)) $os = 'Android ' . $m[1];
    elseif (preg_match('/Android/i', $ua)) $os = 'Android';
    elseif (preg_match('/iPhone/i', $ua)) $os = 'iPhone';
    elseif (preg_match('/iPad/i', $ua)) $os = 'iPad';
    elseif (preg_match('/Mac OS X/i', $ua)) $os = 'macOS';
    elseif (preg_match('/Linux/i', $ua)) $os = 'Linux';

    $browser = 'WebView';
    if ($platform === 'android-apk') $browser = 'ColorDrop APK';
    elseif (preg_match('/Edg\/([0-9]+)/i', $ua, $m)) $browser = 'Edge ' . $m[1];
    elseif (preg_match('/OPR\/([0-9]+)/i', $ua, $m)) $browser = 'Opera ' . $m[1];
    elseif (preg_match('/Chrome\/([0-9]+)/i', $ua, $m)) $browser = 'Chrome ' . $m[1];
    elseif (preg_match('/Firefox\/([0-9]+)/i', $ua, $m)) $browser = 'Firefox ' . $m[1];
    elseif (preg_match('/Safari\/([0-9]+)/i', $ua)) $browser = 'Safari';

    return ['platform' => $platform, 'model' => substr("{$os} • {$browser}", 0, 118)];
}

function parse_device_model(string $ua): string {
    return detect_device_info(['userAgent' => $ua])['model'];
}

function issue_auth_token(PDO $pdo, int $userId): string {
    $plain = bin2hex(random_bytes(32));
    $hash = hash('sha256', $plain);
    $expires = (new DateTimeImmutable('+90 days'))->format('Y-m-d H:i:s');
    $stmt = $pdo->prepare('INSERT INTO auth_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)');
    $stmt->execute([$userId, $hash, $expires]);
    return $plain;
}

function get_authenticated_user(PDO $pdo, bool $includeBanned = false): ?array {
    $auth = get_authorization_header();
    if (!preg_match('/Bearer\s+([a-f0-9]{64})/i', $auth, $m)) {
        return null;
    }
    $hash = hash('sha256', $m[1]);
    $sql = '
        SELECT u.* FROM auth_tokens t
        JOIN users u ON u.id = t.user_id
        WHERE t.token_hash = ? AND t.expires_at > NOW()
    ';
    if (!$includeBanned) {
        $sql .= ' AND u.status = "active"';
    }
    $sql .= ' LIMIT 1';
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$hash]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function get_period_keys(): array {
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
    return [
        'daily'    => $now->format('Y-m-d'),
        'weekly'   => $now->format('o-\WW'),
        'monthly'  => $now->format('Y-m'),
        'all_time' => 'all',
    ];
}

function upsert_leaderboard_entry(PDO $pdo, int $userId, int $score, int $unlockedLevel): void {
    $lbStmt = $pdo->prepare('
        INSERT INTO leaderboard_scores (user_id, period_type, period_key, score, unlocked_level)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          score = GREATEST(score, VALUES(score)),
          unlocked_level = GREATEST(unlocked_level, VALUES(unlocked_level))
    ');
    foreach (get_period_keys() as $pType => $pKey) {
        $lbStmt->execute([$userId, $pType, $pKey, max(10, $score), max(1, $unlockedLevel)]);
    }
}

function ensure_user_referral_code(PDO $pdo, int $userId, ?string $existing = null): string {
    if ($existing && strlen(trim($existing)) >= 6) {
        return strtoupper(trim($existing));
    }
    $st = $pdo->prepare('SELECT referral_code FROM users WHERE id = ? LIMIT 1');
    $st->execute([$userId]);
    $cur = $st->fetchColumn();
    if ($cur && strlen(trim((string)$cur)) >= 6) {
        return strtoupper(trim((string)$cur));
    }
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for ($attempt = 0; $attempt < 8; $attempt++) {
        $code = 'CD-';
        for ($i = 0; $i < 6; $i++) {
            $code .= $alphabet[random_int(0, strlen($alphabet) - 1)];
        }
        try {
            $pdo->prepare('UPDATE users SET referral_code = ? WHERE id = ? AND referral_code IS NULL')->execute([$code, $userId]);
            return $code;
        } catch (Throwable $e) {
            // collision retry
        }
    }
    $fallback = 'CD-' . strtoupper(str_pad(base_convert((string)$userId, 10, 36), 6, '0', STR_PAD_LEFT));
    try { $pdo->prepare('UPDATE users SET referral_code = ? WHERE id = ?')->execute([$fallback, $userId]); } catch (Throwable $e) {}
    return $fallback;
}

/**
 * Fraud-Proof Referral Attachment:
 * - Blocks self-referral (same user ID or same email)
 * - Blocks same-device referral abuse (same device_id as inviter or previously rewarded device)
 * - Blocks same-IP farming on public IPs (same IP as inviter or >= 3 invites from same IP in 30d)
 * - Starts as 'pending' and ONLY rewards after the invited friend passes required_levels (100% Active!)
 */
function attach_referral_code(PDO $pdo, int $inviteeId, string $rawCode, ?string $deviceId, string $ip): array {
    $code = strtoupper(preg_replace('/[^A-Z0-9-]/i', '', trim($rawCode)));
    if (strlen($code) < 5) {
        return ['ok' => false, 'error' => 'Please enter a valid invite code (e.g. CD-XXXXXX).'];
    }
    $cfg = get_app_config($pdo);
    if (($cfg['referral_enabled'] ?? '1') !== '1') {
        return ['ok' => false, 'error' => 'Invite rewards are currently paused.'];
    }

    $chkExisting = $pdo->prepare('SELECT id, status FROM referrals WHERE invitee_user_id = ? LIMIT 1');
    $chkExisting->execute([$inviteeId]);
    if ($chkExisting->fetch()) {
        return ['ok' => false, 'error' => 'An invite code has already been applied to your account.'];
    }

    $invStmt = $pdo->prepare('SELECT id, name, status, last_ip FROM users WHERE referral_code = ? LIMIT 1');
    $invStmt->execute([$code]);
    $inviter = $invStmt->fetch();
    if (!$inviter || ($inviter['status'] ?? 'active') !== 'active') {
        return ['ok' => false, 'error' => 'Invite code not found. Double-check the code and try again.'];
    }

    $inviterId = (int)$inviter['id'];
    if ($inviterId === $inviteeId) {
        return ['ok' => false, 'error' => 'You cannot use your own invite code.'];
    }

    // Anti-Fraud #1: Same-Device Guard
    $cleanDev = substr(trim((string)$deviceId), 0, 80);
    if ($cleanDev !== '') {
        $devChk = $pdo->prepare('SELECT user_id FROM game_saves WHERE device_id = ? AND user_id = ? LIMIT 1');
        $devChk->execute([$cleanDev, $inviterId]);
        if ($devChk->fetch()) {
            return ['ok' => false, 'error' => 'Self-referral from the same device is not allowed.'];
        }
        $dupDev = $pdo->prepare('SELECT id FROM referrals WHERE invitee_device_id = ? AND status IN ("pending","qualified") LIMIT 1');
        $dupDev->execute([$cleanDev]);
        if ($dupDev->fetch()) {
            return ['ok' => false, 'error' => 'This device has already claimed an invite reward.'];
        }
    }

    // Anti-Fraud #2: Public Same-IP Guard (skipped for private/local dev IPs)
    if ($ip !== '' && !is_private_ip($ip)) {
        if (($inviter['last_ip'] ?? '') === $ip) {
            return ['ok' => false, 'error' => 'Inviter and friend cannot share the same network IP for fraud protection.'];
        }
        $ipCnt = $pdo->prepare('SELECT COUNT(*) FROM referrals WHERE invitee_ip = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)');
        $ipCnt->execute([$ip]);
        if ((int)$ipCnt->fetchColumn() >= 3) {
            return ['ok' => false, 'error' => 'Too many referrals from this network IP.'];
        }
    }

    $reqLevels = max(1, min(20, (int)($cfg['referral_min_levels'] ?? 3)));
    $inviterCoins = max(0, (int)($cfg['referral_inviter_coins'] ?? 1000));
    $inviteeCoins = max(0, (int)($cfg['referral_invitee_coins'] ?? 500));

    $pdo->prepare('
        INSERT INTO referrals
          (inviter_user_id, invitee_user_id, referral_code, invitee_device_id, invitee_ip, status, required_levels, inviter_reward_coins, invitee_reward_coins)
        VALUES (?, ?, ?, ?, ?, "pending", ?, ?, ?)
    ')->execute([$inviterId, $inviteeId, $code, $cleanDev ?: null, $ip ?: null, $reqLevels, $inviterCoins, $inviteeCoins]);

    $pdo->prepare('UPDATE users SET referred_by_user_id = ? WHERE id = ?')->execute([$inviterId, $inviteeId]);

    return [
        'ok' => true,
        'inviter_name' => (string)$inviter['name'],
        'required_levels' => $reqLevels,
        'invitee_reward_coins' => $inviteeCoins,
        'inviter_reward_coins' => $inviterCoins,
    ];
}

/**
 * Evaluates a pending referral and rewards BOTH players automatically once the friend
 * completes required_levels (default: 3 levels solved = 100% active verified player!).
 */
function evaluate_and_reward_referral(PDO $pdo, int $inviteeId, int $levelsSolved, int $unlockedLevel): ?array {
    $effectiveSolved = max($levelsSolved, max(0, $unlockedLevel - 1));
    if ($effectiveSolved <= 0) return null;

    $ownTx = !$pdo->inTransaction();
    if ($ownTx) $pdo->beginTransaction();
    try {
        $st = $pdo->prepare('SELECT * FROM referrals WHERE invitee_user_id = ? AND status = "pending" LIMIT 1 FOR UPDATE');
        $st->execute([$inviteeId]);
        $ref = $st->fetch();
        if (!$ref || $effectiveSolved < (int)$ref['required_levels']) {
            if ($ownTx) $pdo->commit();
            return null;
        }

        $inviterId = (int)$ref['inviter_user_id'];
        // Verify both accounts are active (not banned)
        $act = $pdo->prepare('SELECT COUNT(*) FROM users WHERE id IN (?, ?) AND status = "active"');
        $act->execute([$inviterId, $inviteeId]);
        if ((int)$act->fetchColumn() < 2) {
            if ($ownTx) $pdo->commit();
            return null;
        }

        $inviterCoins = (int)$ref['inviter_reward_coins'];
        $inviteeCoins = (int)$ref['invitee_reward_coins'];

        // Count previously qualified referrals to grant Milestone Bonus Tiers!
        $prevQ = $pdo->prepare('SELECT COUNT(*) FROM referrals WHERE inviter_user_id = ? AND status = "qualified"');
        $prevQ->execute([$inviterId]);
        $newQualifiedCount = (int)$prevQ->fetchColumn() + 1;

        $milestoneBonus = 0;
        $grantVipDays = 0;
        if ($newQualifiedCount === 3 || ($newQualifiedCount > 3 && $newQualifiedCount % 5 === 0)) {
            $milestoneBonus = 3000;
        }
        if ($newQualifiedCount === 10) {
            $grantVipDays = 7;
        }

        $pdo->prepare('
            UPDATE referrals
            SET status = "qualified", milestone_bonus_coins = ?, qualified_at = NOW()
            WHERE id = ?
        ')->execute([$milestoneBonus, (int)$ref['id']]);

        // Reward Inviter (+Coins, +1 Hint, +1 Shuffle, +Milestone VIP if hit) & bump server_sync_version for live push!
        $totalInviterCredit = $inviterCoins + $milestoneBonus;
        $pdo->prepare('INSERT IGNORE INTO game_saves (user_id) VALUES (?)')->execute([$inviterId]);
        $pdo->prepare('
            UPDATE game_saves
            SET coins = coins + ?, free_hint_tokens = free_hint_tokens + 1, free_shuffle_tokens = free_shuffle_tokens + 1
            WHERE user_id = ?
        ')->execute([$totalInviterCredit, $inviterId]);

        if ($grantVipDays > 0) {
            $curAdFree = $pdo->prepare('SELECT ad_free_until FROM users WHERE id = ? LIMIT 1');
            $curAdFree->execute([$inviterId]);
            $ex = $curAdFree->fetchColumn();
            $baseTs = ($ex && strtotime((string)$ex . ' UTC') > time()) ? strtotime((string)$ex . ' UTC') : time();
            $nextUntil = gmdate('Y-m-d H:i:s', $baseTs + $grantVipDays * 86400);
            $pdo->prepare('UPDATE users SET ad_free_until = ?, server_sync_version = server_sync_version + 1 WHERE id = ?')
                ->execute([$nextUntil, $inviterId]);
        } else {
            $pdo->prepare('UPDATE users SET server_sync_version = server_sync_version + 1 WHERE id = ?')->execute([$inviterId]);
        }

        // Reward Invitee (+Welcome Coins) & bump server_sync_version!
        $pdo->prepare('INSERT IGNORE INTO game_saves (user_id) VALUES (?)')->execute([$inviteeId]);
        $pdo->prepare('UPDATE game_saves SET coins = coins + ? WHERE user_id = ?')->execute([$inviteeCoins, $inviteeId]);
        $pdo->prepare('UPDATE users SET server_sync_version = server_sync_version + 1 WHERE id = ?')->execute([$inviteeId]);

        if ($ownTx) $pdo->commit();
        return [
            'qualified' => true,
            'invitee_reward_coins' => $inviteeCoins,
            'inviter_reward_coins' => $totalInviterCredit,
            'milestone_bonus_coins' => $milestoneBonus,
            'vip_days_granted' => $grantVipDays,
        ];
    } catch (Throwable $e) {
        if ($ownTx && $pdo->inTransaction()) $pdo->rollBack();
        return null;
    }
}

function build_authoritative_user_state(PDO $pdo, array $user): array {
    $uid = (int)$user['id'];
    $refCode = ensure_user_referral_code($pdo, $uid, $user['referral_code'] ?? null);
    $gs = $pdo->prepare('SELECT * FROM game_saves WHERE user_id = ? LIMIT 1');
    $gs->execute([$uid]);
    $save = $gs->fetch() ?: [];

    $adFreeUntil = $user['ad_free_until'] ?? null;
    $adFreeActive = false;
    $adFreeMs = 0;
    if ($adFreeUntil) {
        $ts = strtotime((string)$adFreeUntil . ' UTC');
        if ($ts && $ts > time()) {
            $adFreeActive = true;
            $adFreeMs = $ts * 1000;
        }
    }

    $saveBlob = (!empty($save['save_json'])) ? json_decode((string)$save['save_json'], true) : null;
    if (is_array($saveBlob)) {
        $saveBlob['coins'] = (int)($save['coins'] ?? $saveBlob['coins'] ?? 250);
        $saveBlob['unlockedLevel'] = (int)($save['unlocked_level'] ?? $saveBlob['unlockedLevel'] ?? 1);
        $saveBlob['adFreeUntil'] = $adFreeMs;
        $saveBlob['noAdsPurchased'] = $adFreeActive;
    }

    return [
        'id' => $uid,
        'name' => (string)$user['name'],
        'email' => (string)$user['email'],
        'avatar_id' => (string)($user['avatar_id'] ?? 'cat'),
        'provider' => (string)($user['provider'] ?? 'email'),
        'role' => (string)($user['role'] ?? 'player'),
        'status' => (string)($user['status'] ?? 'active'),
        'ban_reason' => $user['ban_reason'] ?? null,
        'country_code' => (string)($user['country_code'] ?? 'XX'),
        'country_name' => (string)($user['country_name'] ?? country_name_from_code((string)($user['country_code'] ?? 'XX'))),
        'city' => $user['city'] ?? null,
        'coins' => (int)($save['coins'] ?? 250),
        'unlocked_level' => (int)($save['unlocked_level'] ?? 1),
        'current_level' => (int)($save['current_level'] ?? 1),
        'stars' => (int)($save['stars'] ?? 0),
        'levels_solved' => (int)($save['levels_solved'] ?? 0),
        'best_streak' => (int)($save['best_streak'] ?? 0),
        'free_undo_tokens' => (int)($save['free_undo_tokens'] ?? 2),
        'free_hint_tokens' => (int)($save['free_hint_tokens'] ?? 2),
        'free_shuffle_tokens' => (int)($save['free_shuffle_tokens'] ?? 2),
        'ad_free_until' => $adFreeUntil,
        'ad_free_until_ms' => $adFreeMs,
        'ad_free_active' => $adFreeActive,
        'server_sync_version' => (int)($user['server_sync_version'] ?? 1),
        'referral_code' => $refCode,
        'save_blob' => $saveBlob,
    ];
}

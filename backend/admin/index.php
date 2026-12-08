<?php
declare(strict_types=1);
session_start();
require_once dirname(__DIR__) . '/api/bootstrap.php';

if (empty($_SESSION['admin_user_id'])) {
    header('Location: login.php');
    exit;
}

$pdo = get_db();
$csrf = $_SESSION['csrf_token'] ??= bin2hex(random_bytes(24));
$tab = (string)($_GET['tab'] ?? 'overview');
$flash = '';
$adminIp = get_client_ip();

function country_flag(string $code): string {
    $c = strtoupper(trim($code));
    if (strlen($c) !== 2 || !ctype_alpha($c) || $c === 'XX' || $c === 'T1') return '🌐';
    return mb_chr(0x1F1E6 + ord($c[0]) - 65) . mb_chr(0x1F1E6 + ord($c[1]) - 65);
}

function format_country_label(?string $code, ?string $name = null, bool $withCode = true): string {
    $c = strtoupper(trim((string)$code));
    if ($c === '' || $c === 'XX' || $c === 'T1' || strlen($c) !== 2 || !ctype_alpha($c)) {
        return '🌐 Unknown';
    }
    $resolved = trim((string)$name);
    if ($resolved === '' || strtoupper($resolved) === 'XX') {
        $resolved = country_name_from_code($c);
    }
    if (strtolower($resolved) === 'unknown') {
        return '🌐 Unknown';
    }
    $flag = country_flag($c);
    return $withCode ? "{$flag} {$resolved} ({$c})" : "{$flag} {$resolved}";
}

// Ensure essential config defaults exist
$defaultCfg = [
    'admob_app_id'              => 'ca-app-pub-8183914844375779~7314934418',
    'admob_banner_id'           => 'ca-app-pub-8183914844375779/3912756350',
    'admob_rewarded_id'         => 'ca-app-pub-8183914844375779/6347348001',
    'admob_interstitial_id'     => 'ca-app-pub-8183914844375779/3184117718',
    'force_interstitial_levels' => '3',
    'web_ads_enabled'           => '1',
    'web_adsense_client'        => 'ca-pub-8183914844375779',
    'web_adsense_banner_slot'   => '',
    'gpay_enabled'              => '1',
    'gpay_environment'          => 'TEST',
    'gpay_merchant_id'          => 'BCR2DN4T7COLORDROP',
    'gpay_merchant_name'        => 'ColorDrop Studio',
    'maintenance_mode'          => '0',
    'maintenance_message'       => 'ColorDrop is undergoing a quick upgrade. Please check back soon!',
    'mcp_enabled'               => '1',
    'mcp_mode'                  => 'full',
    'mcp_api_key'               => 'cd_mcp_' . bin2hex(random_bytes(24)),
    'mcp_ip_whitelist'          => '',
    'apk_version'               => '3.2.0',
    'referral_enabled'          => '1',
    'referral_min_levels'       => '3',
    'referral_inviter_coins'    => '1000',
    'referral_invitee_coins'    => '500',
];
$insDef = $pdo->prepare('INSERT IGNORE INTO app_config (config_key, config_value) VALUES (?, ?)');
foreach ($defaultCfg as $dk => $dv) {
    $insDef->execute([$dk, $dv]);
}

function patch_player_save_json(PDO $pdo, int $uid, array $updates): void {
    $st = $pdo->prepare('SELECT save_json FROM game_saves WHERE user_id = ? LIMIT 1');
    $st->execute([$uid]);
    $raw = $st->fetchColumn();
    $blob = $raw ? json_decode((string)$raw, true) : [];
    if (!is_array($blob)) $blob = [];
    foreach ($updates as $k => $v) {
        $blob[$k] = $v;
    }
    $pdo->prepare('UPDATE game_saves SET save_json = ? WHERE user_id = ?')
        ->execute([json_encode($blob, JSON_UNESCAPED_UNICODE), $uid]);
}

// Handle Admin Actions
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($csrf, (string)($_POST['csrf'] ?? ''))) {
        die('Invalid CSRF token');
    }
    $action = (string)($_POST['action'] ?? '');
    $upsertCfg = $pdo->prepare('INSERT INTO app_config (config_key, config_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)');

    if ($action === 'grant_coins') {
        $uid = (int)($_POST['user_id'] ?? 0);
        $delta = max(-10000000, min(10000000, (int)($_POST['amount'] ?? 500)));
        if ($uid > 0 && $delta !== 0) {
            $pdo->prepare('INSERT IGNORE INTO game_saves (user_id) VALUES (?)')->execute([$uid]);
            $pdo->prepare('UPDATE game_saves SET coins = GREATEST(0, CAST(coins AS SIGNED) + ?) WHERE user_id = ?')->execute([$delta, $uid]);
            $newCoins = (int)$pdo->query("SELECT coins FROM game_saves WHERE user_id = {$uid}")->fetchColumn();
            patch_player_save_json($pdo, $uid, ['coins' => $newCoins]);
            $pdo->prepare('UPDATE users SET server_sync_version = server_sync_version + 1 WHERE id = ?')->execute([$uid]);
            $sign = $delta > 0 ? '+' : '';
            $flash = "Updated User #{$uid} coins ({$sign}" . number_format($delta) . " → " . number_format($newCoins) . " coins). Live game will sync automatically!";
        }
    } elseif ($action === 'edit_player') {
        $uid = (int)($_POST['user_id'] ?? 0);
        if ($uid > 0) {
            $name = substr(trim((string)($_POST['name'] ?? '')), 0, 80);
            $email = strtolower(trim((string)($_POST['email'] ?? '')));
            $status = ($_POST['status'] ?? 'active') === 'banned' ? 'banned' : 'active';
            $banReason = substr(trim((string)($_POST['ban_reason'] ?? '')), 0, 250);
            $coinsMode = (string)($_POST['coins_mode'] ?? 'set');
            $coinsVal = (int)($_POST['coins_value'] ?? 0);
            $unlockedLvl = max(1, min(100000, (int)($_POST['unlocked_level'] ?? 1)));
            $stars = max(0, (int)($_POST['stars'] ?? 0));
            $undos = max(0, (int)($_POST['free_undo_tokens'] ?? 0));
            $hints = max(0, (int)($_POST['free_hint_tokens'] ?? 0));
            $shuffles = max(0, (int)($_POST['free_shuffle_tokens'] ?? 0));
            $adFreeDays = (int)($_POST['ad_free_days_add'] ?? 0);
            $clearAdFree = ($_POST['clear_ad_free'] ?? '0') === '1';
            $resetPass = (string)($_POST['new_player_password'] ?? '');

            $pdo->beginTransaction();
            try {
                $pdo->prepare('INSERT IGNORE INTO game_saves (user_id) VALUES (?)')->execute([$uid]);
                $curCoins = (int)$pdo->query("SELECT coins FROM game_saves WHERE user_id = {$uid}")->fetchColumn();
                $finalCoins = $coinsMode === 'add'
                    ? max(0, $curCoins + $coinsVal)
                    : max(0, $coinsVal);

                // Ad-free expiry update
                $uCur = $pdo->prepare('SELECT role, ad_free_until FROM users WHERE id = ? LIMIT 1');
                $uCur->execute([$uid]);
                $uRow = $uCur->fetch();
                $nextAdFree = $uRow['ad_free_until'] ?? null;
                if ($clearAdFree) {
                    $nextAdFree = null;
                } elseif ($adFreeDays > 0) {
                    $baseTs = time();
                    if ($nextAdFree && strtotime((string)$nextAdFree . ' UTC') > $baseTs) {
                        $baseTs = strtotime((string)$nextAdFree . ' UTC');
                    }
                    $nextAdFree = gmdate('Y-m-d H:i:s', $baseTs + $adFreeDays * 86400);
                }

                $finalStatus = ($uRow && $uRow['role'] === 'admin') ? 'active' : $status;
                $pdo->prepare('
                    UPDATE users
                    SET name = ?, email = ?, status = ?, ban_reason = ?, ad_free_until = ?, server_sync_version = server_sync_version + 1
                    WHERE id = ?
                ')->execute([$name, $email, $finalStatus, $finalStatus === 'banned' ? ($banReason ?: 'Suspended by administrator') : null, $nextAdFree, $uid]);

                if (strlen($resetPass) >= 6) {
                    $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
                        ->execute([password_hash($resetPass, PASSWORD_DEFAULT), $uid]);
                }

                $levelsSolved = max(0, $unlockedLvl - 1);
                $pdo->prepare('
                    UPDATE game_saves
                    SET coins = ?, unlocked_level = ?, current_level = ?, stars = ?, levels_solved = GREATEST(levels_solved, ?),
                        free_undo_tokens = ?, free_hint_tokens = ?, free_shuffle_tokens = ?
                    WHERE user_id = ?
                ')->execute([$finalCoins, $unlockedLvl, $unlockedLvl, $stars, $levelsSolved, $undos, $hints, $shuffles, $uid]);

                $adFreeMs = $nextAdFree ? strtotime($nextAdFree . ' UTC') * 1000 : 0;
                patch_player_save_json($pdo, $uid, [
                    'coins' => $finalCoins,
                    'unlockedLevel' => $unlockedLvl,
                    'freeUndoTokens' => $undos,
                    'freeHintTokens' => $hints,
                    'freeShuffleTokens' => $shuffles,
                    'adFreeUntil' => $adFreeMs,
                    'noAdsPurchased' => $adFreeMs > (time() * 1000),
                ]);

                $score = max(10, $levelsSolved * 120 + $stars * 30 + ($unlockedLvl - 1) * 25);
                upsert_leaderboard_entry($pdo, $uid, $score, $unlockedLvl);

                // If banned, revoke active sessions optionally or keep token so live check triggers instant ban modal
                $pdo->commit();
                $flash = "Saved all changes for Player #{$uid} ({$name}) — Coins: " . number_format($finalCoins) . ", Lv {$unlockedLvl}, Status: {$finalStatus}.";
            } catch (Throwable $e) {
                $pdo->rollBack();
                $flash = 'Failed to update player: ' . $e->getMessage();
            }
        }
    } elseif ($action === 'toggle_status') {
        $uid = (int)($_POST['user_id'] ?? 0);
        $next = ($_POST['next_status'] ?? 'active') === 'banned' ? 'banned' : 'active';
        $reason = $next === 'banned' ? (trim((string)($_POST['ban_reason'] ?? '')) ?: 'Account suspended by administrator.') : null;
        $pdo->prepare('UPDATE users SET status = ?, ban_reason = ?, server_sync_version = server_sync_version + 1 WHERE id = ? AND role != "admin"')
            ->execute([$next, $reason, $uid]);
        $flash = $next === 'banned'
            ? "Banned User #{$uid}. Their live game will lock with a Ban Notification immediately."
            : "Unbanned User #{$uid}. They can now resume playing.";
    } elseif ($action === 'delete_player') {
        $uid = (int)($_POST['user_id'] ?? 0);
        if ($uid > 0) {
            $chk = $pdo->prepare('SELECT name, email, role FROM users WHERE id = ? LIMIT 1');
            $chk->execute([$uid]);
            $target = $chk->fetch();
            if (!$target) {
                $flash = "Player #{$uid} was not found.";
            } elseif ($target['role'] === 'admin') {
                $flash = 'Cannot delete a Super Admin account.';
            } else {
                $pdo->beginTransaction();
                try {
                    $pdo->prepare('DELETE FROM analytics_events WHERE user_id = ?')->execute([$uid]);
                    $pdo->prepare('DELETE FROM analytics_installs WHERE user_id = ?')->execute([$uid]);
                    $pdo->prepare('DELETE FROM password_resets WHERE email = ?')->execute([$target['email']]);
                    $pdo->prepare('DELETE FROM users WHERE id = ? AND role != "admin"')->execute([$uid]);
                    $pdo->commit();
                    $flash = "Permanently deleted Player #{$uid} ({$target['name']} • {$target['email']}) and all associated saves & ranks.";
                } catch (Throwable $e) {
                    $pdo->rollBack();
                    $flash = 'Failed to delete player: ' . $e->getMessage();
                }
            }
        }
    } elseif ($action === 'save_ads_config') {
        foreach (['admob_app_id', 'admob_banner_id', 'admob_rewarded_id', 'admob_interstitial_id', 'force_interstitial_levels', 'web_ads_enabled', 'web_adsense_client', 'web_adsense_banner_slot'] as $k) {
            if (isset($_POST[$k])) $upsertCfg->execute([$k, trim((string)$_POST[$k])]);
        }
        $flash = 'Saved Android AdMob & Web AdSense settings.';
    } elseif ($action === 'save_gpay_config') {
        foreach (['gpay_enabled', 'gpay_environment', 'gpay_merchant_id', 'gpay_merchant_name', 'gpay_gateway_name', 'gpay_gateway_merchant_id', 'gpay_gateway_secret'] as $k) {
            if (isset($_POST[$k])) $upsertCfg->execute([$k, trim((string)$_POST[$k])]);
        }
        $flash = 'Saved Google Pay & Live Payment Gateway configuration.';
    } elseif ($action === 'save_google_oauth') {
        $upsertCfg->execute(['google_login_enabled', ($_POST['google_login_enabled'] ?? '1') === '1' ? '1' : '0']);
        $upsertCfg->execute(['google_client_id', trim((string)($_POST['google_client_id'] ?? ''))]);
        $flash = 'Saved Google Sign-In (OAuth 2.0) configuration!';
    } elseif ($action === 'save_referral_config') {
        $upsertCfg->execute(['referral_enabled', ($_POST['referral_enabled'] ?? '1') === '1' ? '1' : '0']);
        $upsertCfg->execute(['referral_min_levels', (string)max(1, min(20, (int)($_POST['referral_min_levels'] ?? 3)))]);
        $upsertCfg->execute(['referral_inviter_coins', (string)max(0, (int)($_POST['referral_inviter_coins'] ?? 1000))]);
        $upsertCfg->execute(['referral_invitee_coins', (string)max(0, (int)($_POST['referral_invitee_coins'] ?? 500))]);
        $flash = 'Saved Invite & Referral Reward rules!';
    } elseif ($action === 'save_mcp_security') {
        $upsertCfg->execute(['mcp_enabled', ($_POST['mcp_enabled'] ?? '0') === '1' ? '1' : '0']);
        $upsertCfg->execute(['mcp_mode', ($_POST['mcp_mode'] ?? 'full') === 'readonly' ? 'readonly' : 'full']);
        $upsertCfg->execute(['mcp_ip_whitelist', trim((string)($_POST['mcp_ip_whitelist'] ?? ''))]);
        $flash = 'Saved MCP security & IP whitelist settings.';
    } elseif ($action === 'rotate_mcp_key') {
        $newKey = 'cd_mcp_' . bin2hex(random_bytes(24));
        $upsertCfg->execute(['mcp_api_key', $newKey]);
        $flash = 'MCP API Key rotated! Update your Claude Code, Codex, or Antigravity config with the new key.';
    } elseif ($action === 'save_maintenance') {
        $upsertCfg->execute(['maintenance_mode', ($_POST['maintenance_mode'] ?? '0') === '1' ? '1' : '0']);
        $upsertCfg->execute(['maintenance_message', trim((string)($_POST['maintenance_message'] ?? ''))]);
        $flash = 'Updated Maintenance Mode status.';
    } elseif ($action === 'optimize_db') {
        $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
        foreach ($tables as $t) {
            $safe = str_replace('`', '', (string)$t);
            $pdo->query("OPTIMIZE TABLE `{$safe}`")->fetchAll();
        }
        $flash = 'Optimized all ' . count($tables) . ' MySQL tables.';
    } elseif ($action === 'purge_tokens') {
        $c1 = $pdo->exec('DELETE FROM auth_tokens WHERE expires_at < NOW()');
        $c2 = $pdo->exec('DELETE FROM password_resets WHERE expires_at < NOW() OR used_at IS NOT NULL');
        $flash = "Cleaned {$c1} expired tokens and {$c2} old reset codes.";
    } elseif ($action === 'prune_events') {
        $c = $pdo->exec('DELETE FROM analytics_events WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)');
        $flash = "Pruned {$c} analytics events older than 30 days.";
    } elseif ($action === 'prune_events_7d') {
        $c = $pdo->exec('DELETE FROM analytics_events WHERE created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)');
        $flash = "Cleaned {$c} analytics & impression rows older than 7 days.";
    } elseif ($action === 'clear_all_events') {
        $c = $pdo->exec('DELETE FROM analytics_events');
        try { $pdo->query('OPTIMIZE TABLE analytics_events')->fetchAll(); } catch (Throwable $e) {}
        $flash = "Cleared all {$c} live analytics & ad impression logs from the database.";
    } elseif ($action === 'clear_ip_logs') {
        $c1 = $pdo->exec('DELETE FROM ip_geo_cache');
        $c2 = $pdo->exec('UPDATE analytics_events SET ip_address = NULL WHERE ip_address IS NOT NULL');
        $c3 = $pdo->exec('DELETE FROM analytics_installs WHERE user_id IS NULL');
        $c4 = $pdo->exec('UPDATE analytics_installs SET ip_address = NULL WHERE ip_address IS NOT NULL');
        $flash = "Cleaned IP data: {$c1} GeoIP cache rows, {$c3} anonymous guest installs, and scrubbed {$c2} event IPs + {$c4} install IPs.";
    } elseif ($action === 'clear_all_telemetry') {
        $c1 = $pdo->exec('DELETE FROM analytics_events');
        $c2 = $pdo->exec('DELETE FROM ip_geo_cache');
        $c3 = $pdo->exec('DELETE FROM analytics_installs');
        $c4 = 0;
        try { $c4 = $pdo->exec('DELETE FROM mcp_audit_logs'); } catch (Throwable $e) {}
        $flash = "Full telemetry reset complete: cleared {$c3} installs (Top Countries & Devices reset to 0), {$c1} events, {$c2} IP cache rows, and {$c4} MCP logs. Player accounts remain safe.";
    } elseif ($action === 'upload_apk') {
        $ver = trim((string)($_POST['apk_version'] ?? '3.0.0'));
        if ($ver !== '') $upsertCfg->execute(['apk_version', substr($ver, 0, 32)]);
        if (!empty($_FILES['apk_file']['tmp_name']) && is_uploaded_file($_FILES['apk_file']['tmp_name'])) {
            $origName = (string)($_FILES['apk_file']['name'] ?? '');
            $head = file_get_contents($_FILES['apk_file']['tmp_name'], false, null, 0, 4);
            if (!str_ends_with(strtolower($origName), '.apk') || $head !== "PK\x03\x04") {
                $flash = 'Upload rejected: File must be a valid Android .apk archive.';
            } else {
                $dlDir = (realpath(dirname(__DIR__)) ?: dirname(__DIR__)) . DIRECTORY_SEPARATOR . 'downloads';
                if (!is_dir($dlDir)) mkdir($dlDir, 0755, true);
                $dest = $dlDir . DIRECTORY_SEPARATOR . 'ColorDrop-latest.apk';
                if (move_uploaded_file($_FILES['apk_file']['tmp_name'], $dest)) {
                    $flash = "Uploaded new ColorDrop APK (v{$ver}) successfully!";
                } else {
                    $flash = 'Failed to save uploaded APK file. Check folder permissions on /downloads/.';
                }
            }
        } else {
            $flash = "Updated APK version label to v{$ver}.";
        }
    } elseif ($action === 'change_admin_pass') {
        $newPass = (string)($_POST['new_admin_password'] ?? '');
        if (strlen($newPass) >= 8) {
            $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($newPass, PASSWORD_DEFAULT), (int)$_SESSION['admin_user_id']]);
            $flash = 'Admin password updated successfully.';
        } else {
            $flash = 'Password must be at least 8 characters.';
        }
    }
}

$appCfg = get_app_config($pdo);

// Executive KPIs
$totalInstalls = (int)$pdo->query('SELECT COUNT(*) FROM analytics_installs')->fetchColumn();
$totalUsers = (int)$pdo->query('SELECT COUNT(*) FROM users WHERE role = "player"')->fetchColumn();
$bannedUsers = (int)$pdo->query('SELECT COUNT(*) FROM users WHERE status = "banned"')->fetchColumn();
$vipUsers = (int)$pdo->query('SELECT COUNT(*) FROM users WHERE ad_free_until IS NOT NULL AND ad_free_until > NOW()')->fetchColumn();
$dau = (int)$pdo->query('SELECT COUNT(*) FROM analytics_installs WHERE last_seen_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)')->fetchColumn();
$levelsPassed = (int)$pdo->query('SELECT COALESCE(SUM(levels_solved), 0) FROM game_saves')->fetchColumn();
$totalPlayHours = round(((int)$pdo->query('SELECT COALESCE(SUM(play_seconds), 0) FROM game_saves')->fetchColumn()) / 3600, 1);
$totalRevenue = (float)$pdo->query('SELECT COALESCE(SUM(amount_usd), 0) FROM transactions WHERE status = "completed"')->fetchColumn();
$txCount = (int)$pdo->query('SELECT COUNT(*) FROM transactions WHERE status = "completed"')->fetchColumn();

$adCounts = $pdo->query('SELECT ad_type, COUNT(*) AS cnt FROM analytics_events WHERE event_type = "ad_view" GROUP BY ad_type')->fetchAll();
$adMap = ['banner' => 0, 'interstitial' => 0, 'rewarded' => 0];
foreach ($adCounts as $r) {
    if (isset($adMap[$r['ad_type']])) $adMap[$r['ad_type']] = (int)$r['cnt'];
}
$totalAds = array_sum($adMap);

$topCountries = $pdo->query('
    SELECT country_code, MAX(country_name) AS country_name, COUNT(*) AS cnt
    FROM analytics_installs
    GROUP BY country_code
    ORDER BY cnt DESC LIMIT 12
')->fetchAll();
$topPlatforms = $pdo->query('SELECT platform, COUNT(*) AS cnt FROM analytics_installs GROUP BY platform ORDER BY cnt DESC')->fetchAll();

// Dynamic Pagination, Sorting & Filtering (Default 100 per page; selectable 50/100/250/500/1000)
$allowedPerPage = [50, 100, 250, 500, 1000];
$perPage = (int)($_GET['per_page'] ?? 100);
if (!in_array($perPage, $allowedPerPage, true)) $perPage = 100;
$page = max(1, (int)($_GET['page'] ?? 1));
$offset = ($page - 1) * $perPage;

$search = trim((string)($_GET['q'] ?? ''));
$filterStatus = (string)($_GET['status'] ?? '');
$filterCountry = strtoupper(trim((string)($_GET['country'] ?? '')));
$filterPlatform = trim((string)($_GET['platform'] ?? ''));
$sortBy = (string)($_GET['sort'] ?? 'newest');

$sortMap = [
    'newest'      => 'u.id DESC',
    'oldest'      => 'u.id ASC',
    'coins_desc'  => 'COALESCE(g.coins, 0) DESC, u.id DESC',
    'coins_asc'   => 'COALESCE(g.coins, 0) ASC, u.id DESC',
    'level_desc'  => 'COALESCE(g.unlocked_level, 1) DESC, u.id DESC',
    'play_desc'   => 'COALESCE(g.play_seconds, 0) DESC, u.id DESC',
    'name_asc'    => 'u.name ASC',
];
$orderBySql = $sortMap[$sortBy] ?? $sortMap['newest'];

$where = ['1=1'];
$params = [];
if ($search !== '') {
    $where[] = '(u.email LIKE ? OR u.name LIKE ? OR u.country_code LIKE ? OR u.country_name LIKE ? OR u.last_ip LIKE ?)';
    $like = "%{$search}%";
    array_push($params, $like, $like, $like, $like, $like);
}
if ($filterStatus === 'banned') $where[] = 'u.status = "banned"';
elseif ($filterStatus === 'active') $where[] = 'u.status = "active"';
elseif ($filterStatus === 'vip') $where[] = 'u.ad_free_until > NOW()';
if ($filterCountry !== '') {
    $where[] = 'u.country_code = ?';
    $params[] = $filterCountry;
}
if ($filterPlatform !== '') {
    $where[] = 'u.device_platform = ?';
    $params[] = $filterPlatform;
}

$whereSql = implode(' AND ', $where);
$uCountStmt = $pdo->prepare("SELECT COUNT(*) FROM users u LEFT JOIN game_saves g ON g.user_id = u.id WHERE {$whereSql}");
$uCountStmt->execute($params);
$totalFilteredUsers = (int)$uCountStmt->fetchColumn();
$totalUserPages = max(1, (int)ceil($totalFilteredUsers / $perPage));
if ($page > $totalUserPages) { $page = $totalUserPages; $offset = ($page - 1) * $perPage; }

$uSql = "
    SELECT u.*, g.unlocked_level, g.coins, g.stars, g.play_seconds, g.free_undo_tokens, g.free_hint_tokens, g.free_shuffle_tokens,
           g.banner_views, g.interstitial_views, g.rewarded_views
    FROM users u LEFT JOIN game_saves g ON g.user_id = u.id
    WHERE {$whereSql}
    ORDER BY {$orderBySql}
    LIMIT {$perPage} OFFSET {$offset}
";
$uStmt = $pdo->prepare($uSql);
$uStmt->execute($params);
$usersList = $uStmt->fetchAll();

$availableCountries = $pdo->query('SELECT DISTINCT country_code, MAX(country_name) AS country_name FROM users GROUP BY country_code ORDER BY country_code')->fetchAll();
$availablePlatforms = $pdo->query('SELECT DISTINCT device_platform FROM users WHERE device_platform IS NOT NULL AND device_platform != "" ORDER BY device_platform')->fetchAll(PDO::FETCH_COLUMN);

// Paginated Transactions & Events
$txTotal = (int)$pdo->query('SELECT COUNT(*) FROM transactions')->fetchColumn();
$txPages = max(1, (int)ceil($txTotal / $perPage));
$txPage = min($page, $txPages);
$txOffset = ($txPage - 1) * $perPage;
$recentTransactions = $pdo->query("
    SELECT t.*, u.name AS user_name, u.email AS user_email
    FROM transactions t LEFT JOIN users u ON u.id = t.user_id
    ORDER BY t.id DESC LIMIT {$perPage} OFFSET {$txOffset}
")->fetchAll();

$evTotal = (int)$pdo->query('SELECT COUNT(*) FROM analytics_events')->fetchColumn();
$evPages = max(1, (int)ceil($evTotal / $perPage));
$evPage = min($page, $evPages);
$evOffset = ($evPage - 1) * $perPage;
$recentEvents = $pdo->query("SELECT * FROM analytics_events ORDER BY id DESC LIMIT {$perPage} OFFSET {$evOffset}")->fetchAll();

function build_page_url(array $overrides): string {
    $q = array_merge($_GET, $overrides);
    return '?' . http_build_query($q);
}
$mcpLogs = [];
try { $mcpLogs = $pdo->query('SELECT * FROM mcp_audit_logs ORDER BY id DESC LIMIT 25')->fetchAll(); } catch (Throwable $e) {}
$tableStats = $pdo->query('SELECT TABLE_NAME, TABLE_ROWS, ROUND((DATA_LENGTH + INDEX_LENGTH)/1024, 1) AS size_kb FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME')->fetchAll();

$mcpUrl = 'https://colordrop.rakibalom.com/api/mcp.php';
$mcpKey = $appCfg['mcp_api_key'] ?? '';

$webRootDir = realpath(dirname(__DIR__)) ?: dirname(__DIR__);
$apkFilePath = $webRootDir . DIRECTORY_SEPARATOR . 'downloads' . DIRECTORY_SEPARATOR . 'ColorDrop-latest.apk';
$apkExists = is_file($apkFilePath);
$apkSizeMb = $apkExists ? round(filesize($apkFilePath) / 1048576, 2) : 0;
$apkUpdated = $apkExists ? gmdate('Y-m-d H:i:s', (int)filemtime($apkFilePath)) . ' UTC' : 'Not uploaded';
$apkSha256 = $apkExists ? hash_file('sha256', $apkFilePath) : '';
$apkVersion = $appCfg['apk_version'] ?? '3.2.0';
$apkPublicUrl = 'https://colordrop.rakibalom.com/downloads/ColorDrop-latest.apk';

$claudeSnippet = "claude mcp add --transport http colordrop-live {$mcpUrl} \\\n  --header \"Authorization: Bearer {$mcpKey}\"";
$codexSnippet = "[mcp_servers.colordrop_live]\nurl = \"{$mcpUrl}\"\nhttp_headers = { Authorization = \"Bearer {$mcpKey}\" }";
$antigravitySnippet = json_encode([
    'mcpServers' => [
        'colordrop-live' => [
            'serverUrl' => $mcpUrl,
            'headers' => ['Authorization' => "Bearer {$mcpKey}"],
        ],
    ],
], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
$customSnippet = "POST {$mcpUrl}\nContent-Type: application/json\nAuthorization: Bearer {$mcpKey}\n\n{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}";
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ColorDrop Studio • Admin Control Center</title>
  <link rel="icon" type="image/png" href="/logo.png" />
  <style>
    :root { --bg:#070c24; --sidebar:#0c1338; --card:#111a4d; --border:rgba(145,195,255,0.2); --gold:#fbbf24; --text:#f8fafc; --muted:#94a3b8; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,Segoe UI,sans-serif; background:var(--bg); color:var(--text); display:flex; min-height:100vh; }
    .sidebar { width:250px; background:var(--sidebar); border-right:1px solid var(--border); padding:20px 14px; flex-shrink:0; }
    .brand { display:flex; align-items:center; gap:10px; font-size:18px; font-weight:900; color:#fde047; margin-bottom:20px; }
    .brand img { width:36px; height:36px; border-radius:10px; box-shadow:0 4px 12px rgba(0,0,0,0.4); }
    .nav a { display:flex; align-items:center; gap:8px; padding:10px 12px; border-radius:10px; color:#cbd5e1; text-decoration:none; font-weight:700; margin-bottom:4px; font-size:13.5px; transition:background 0.15s; }
    .nav a.active, .nav a:hover { background:linear-gradient(90deg,#1e3a8a,#312e81); color:#fff; }
    .nav-sep { height:1px; background:var(--border); margin:12px 0; }
    .main { flex:1; padding:24px; overflow-x:auto; }
    .top { display:flex; justify-content:space-between; align-items:center; margin-bottom:18px; gap:12px; flex-wrap:wrap; }
    .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-bottom:20px; }
    .kpi { background:linear-gradient(180deg,#15205c,#0f1745); border:1px solid var(--border); border-radius:16px; padding:15px; position:relative; overflow:hidden; }
    .kpi span { font-size:11px; color:var(--muted); font-weight:800; text-transform:uppercase; letter-spacing:0.04em; }
    .kpi strong { display:block; font-size:24px; margin-top:4px; color:#fff; }
    .kpi small { font-size:11px; color:#38bdf8; font-weight:600; }
    .kpi.rev strong { color:#4ade80; }
    .grid2 { display:grid; grid-template-columns:repeat(auto-fit,minmax(340px,1fr)); gap:16px; margin-bottom:20px; }
    .panel { background:var(--card); border:1px solid var(--border); border-radius:16px; padding:18px; margin-bottom:16px; }
    .panel h3 { margin:0 0 12px; font-size:16px; color:#fde047; }
    table { width:100%; border-collapse:collapse; font-size:12.8px; }
    th, td { text-align:left; padding:10px 8px; border-bottom:1px solid rgba(255,255,255,0.08); vertical-align:middle; }
    th { color:#93c5fd; font-size:11px; text-transform:uppercase; }
    .bar-bg { background:rgba(255,255,255,0.1); height:8px; border-radius:99px; overflow:hidden; margin-top:4px; }
    .bar-fill { background:linear-gradient(90deg,#38bdf8,#fbbf24); height:100%; }
    .btn { padding:7px 12px; border-radius:9px; border:none; font-weight:700; cursor:pointer; font-size:12px; text-decoration:none; display:inline-flex; align-items:center; gap:5px; }
    .btn-green { background:#16a34a; color:#fff; }
    .btn-red { background:#dc2626; color:#fff; }
    .btn-blue { background:#2563eb; color:#fff; }
    .btn-gold { background:#d97706; color:#fff; }
    .btn-slate { background:#334155; color:#fff; }
    .flash { background:#14532d; border:1px solid #22c55e; color:#dcfce7; padding:11px 14px; border-radius:12px; margin-bottom:16px; font-weight:700; }
    input[type=text], input[type=email], input[type=number], input[type=password], select, textarea { padding:8px 10px; border-radius:9px; border:1px solid var(--border); background:#080d29; color:#fff; width:100%; font-family:inherit; font-size:13px; }
    label { display:block; font-size:12px; font-weight:700; color:#bae6fd; margin:10px 0 4px; }
    pre { background:#060a20; border:1px solid rgba(56,189,248,0.28); border-radius:10px; padding:12px; overflow-x:auto; font-size:12px; color:#e0f2fe; margin:6px 0 10px; }
    .pill { display:inline-block; padding:2px 8px; border-radius:99px; font-size:11px; font-weight:800; background:#1e293b; }
    .pill.active, .pill.ok, .pill.completed { background:#166534; color:#bbf7d0; }
    .pill.banned, .pill.denied, .pill.error { background:#7f1d1d; color:#fecaca; }
    .pill.vip { background:#854d0e; color:#fef08a; }
    .btn-group { display:flex; gap:8px; flex-wrap:wrap; margin-top:10px; }
    .inline-coin-form { display:inline-flex; gap:4px; align-items:center; }
    .inline-coin-form input { width:78px; padding:5px 7px; font-size:12px; }
    /* Modal */
    .adm-modal-bg { position:fixed; inset:0; background:rgba(3,6,20,0.82); backdrop-filter:blur(6px); display:none; align-items:center; justify-content:center; z-index:999; padding:16px; }
    .adm-modal-bg.open { display:flex; }
    .adm-modal { width:100%; max-width:560px; max-height:90vh; overflow-y:auto; background:#10194b; border:2px solid #fbbf24; border-radius:20px; padding:22px; box-shadow:0 28px 70px rgba(0,0,0,0.75); }
    .adm-modal-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
    .adm-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
    @media (max-width:820px) { body { flex-direction:column; } .sidebar { width:100%; border-right:none; border-bottom:1px solid var(--border); } .adm-grid-2 { grid-template-columns:1fr; } }
  </style>
</head>
<body>
  <aside class="sidebar">
    <div class="brand">
      <img src="/logo.png" alt="ColorDrop" />
      <span>ColorDrop Studio</span>
    </div>
    <nav class="nav">
      <a href="?tab=overview" class="<?= $tab === 'overview' ? 'active' : '' ?>">📊 Executive Overview</a>
      <a href="?tab=users" class="<?= $tab === 'users' ? 'active' : '' ?>">👥 Players &amp; Gold Editor</a>
      <a href="?tab=payments" class="<?= $tab === 'payments' ? 'active' : '' ?>">💳 Payments &amp; GPay</a>
      <a href="?tab=events" class="<?= $tab === 'events' ? 'active' : '' ?>">📺 Live Ad &amp; Event Log</a>
      <a href="?tab=mcp" class="<?= $tab === 'mcp' ? 'active' : '' ?>">🔌 MCP Setup</a>
      <a href="?tab=apk" class="<?= $tab === 'apk' ? 'active' : '' ?>">📱 App &amp; APK Download</a>
      <a href="?tab=maintenance" class="<?= $tab === 'maintenance' ? 'active' : '' ?>">🛠️ Maintenance &amp; Backups</a>
      <a href="?tab=settings" class="<?= $tab === 'settings' ? 'active' : '' ?>">⚙️ AdMob &amp; Security</a>
      <div class="nav-sep"></div>
      <a href="/" target="_blank">🎮 Play Web Game</a>
      <a href="logout.php">🚪 Sign Out</a>
    </nav>
  </aside>

  <main class="main">
    <div class="top">
      <div>
        <h2 style="margin:0;">colordrop.rakibalom.com • Studio Control Center</h2>
        <small style="color:var(--muted);">DB: <strong><?= htmlspecialchars($GLOBALS['config']['db_name']) ?></strong> • Admin IP: <code><?= htmlspecialchars($adminIp) ?></code></small>
      </div>
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <?php if ($apkExists): ?>
          <a class="btn btn-green" href="download-apk.php?csrf=<?= urlencode($csrf) ?>">⬇️ Download Latest APK (v<?= htmlspecialchars($apkVersion) ?>)</a>
        <?php endif; ?>
        <?php if (($appCfg['maintenance_mode'] ?? '0') === '1'): ?>
          <span class="pill error" style="font-size:12px;padding:5px 12px;">⚠️ MAINTENANCE ACTIVE</span>
        <?php endif; ?>
      </div>
    </div>

    <?php if ($flash): ?><div class="flash"><?= htmlspecialchars($flash) ?></div><?php endif; ?>

    <section class="kpis">
      <div class="kpi rev"><span>Store Revenue</span><strong>$<?= number_format($totalRevenue, 2) ?></strong><small><?= number_format($txCount) ?> Orders (GPay/Coins)</small></div>
      <div class="kpi"><span>Registered Players</span><strong><?= number_format($totalUsers) ?></strong><small>VIP: <?= $vipUsers ?> • Banned: <?= $bannedUsers ?></small></div>
      <div class="kpi"><span>Total Installs</span><strong><?= number_format($totalInstalls) ?></strong><small>24h Active: <?= number_format($dau) ?></small></div>
      <div class="kpi"><span>Levels Passed</span><strong><?= number_format($levelsPassed) ?></strong><small><?= $totalPlayHours ?>h Play Time</small></div>
      <div class="kpi"><span>Total Ad Views</span><strong><?= number_format($totalAds) ?></strong><small>B:<?= $adMap['banner'] ?> • I:<?= $adMap['interstitial'] ?> • R:<?= $adMap['rewarded'] ?></small></div>
    </section>

    <?php if ($tab === 'overview'): ?>
      <div class="grid2">
        <div class="panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
            <h3 style="margin:0;">🌍 Top Countries (Live IP Geolocation)</h3>
            <?php if ($totalInstalls > 0 || $evTotal > 0): ?>
              <button class="btn btn-slate" style="padding:5px 10px;font-size:11.5px;" type="button" onclick='openConfirmModal({
                title: "🧹 Reset Overview Analytics",
                message: "Clear all recorded installs (Top Countries & Devices), events, and IP cache so your dashboard starts clean at 0? Registered player accounts will NOT be affected.",
                action: "clear_all_telemetry",
                confirmLabel: "🧹 Reset to Zero",
                confirmClass: "btn-red"
              })'>🧹 Reset Stats</button>
            <?php endif; ?>
          </div>
          <?php if (!$topCountries): ?><p style="color:var(--muted);">No install data recorded yet.</p><?php endif; ?>
          <?php foreach ($topCountries as $c): $pct = $totalInstalls > 0 ? round(($c['cnt'] / $totalInstalls) * 100) : 0; ?>
            <div style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;font-size:13px;">
                <strong><?= htmlspecialchars(format_country_label((string)$c['country_code'], $c['country_name'] ?? null, true)) ?></strong>
                <span><?= number_format((int)$c['cnt']) ?> (<?= $pct ?>%)</span>
              </div>
              <div class="bar-bg"><div class="bar-fill" style="width:<?= $pct ?>%"></div></div>
            </div>
          <?php endforeach; ?>
        </div>

        <div class="panel">
          <h3>📱 Devices &amp; Platforms</h3>
          <?php if (!$topPlatforms): ?><p style="color:var(--muted);">No device data recorded yet.</p><?php endif; ?>
          <?php foreach ($topPlatforms as $p): $pct = $totalInstalls > 0 ? round(($p['cnt'] / $totalInstalls) * 100) : 0; ?>
            <div style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;font-size:13px;">
                <strong><?= htmlspecialchars(strtoupper((string)$p['platform'])) ?></strong>
                <span><?= number_format((int)$p['cnt']) ?> (<?= $pct ?>%)</span>
              </div>
              <div class="bar-bg"><div class="bar-fill" style="width:<?= $pct ?>%"></div></div>
            </div>
          <?php endforeach; ?>
        </div>
      </div>

      <div class="panel">
        <h3>🚀 Recent Registered Players</h3>
        <table>
          <thead><tr><th>Player</th><th>Location</th><th>Device</th><th>Level / Coins</th><th>Status</th></tr></thead>
          <tbody>
            <?php foreach (array_slice($usersList, 0, 8) as $u): ?>
              <tr>
                <td><strong><?= htmlspecialchars($u['name']) ?></strong> <small style="color:var(--muted);">(<?= htmlspecialchars($u['email']) ?>)</small></td>
                <td><?= htmlspecialchars(format_country_label((string)$u['country_code'], $u['country_name'] ?? null, false)) ?><?= !empty($u['city']) ? ' • ' . htmlspecialchars($u['city']) : '' ?></td>
                <td><?= htmlspecialchars((string)$u['device_platform']) ?> <small style="color:var(--muted);"><?= htmlspecialchars((string)$u['device_model']) ?></small></td>
                <td>Lv <?= (int)($u['unlocked_level'] ?? 1) ?> • <span style="color:#fde047;"><?= number_format((int)($u['coins'] ?? 0)) ?>c</span></td>
                <td><span class="pill <?= $u['status'] ?>"><?= htmlspecialchars($u['status']) ?></span></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>

    <?php elseif ($tab === 'users'): ?>
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
          <h3 style="margin:0;">👥 Players &amp; Gold Editor (<?= number_format($totalFilteredUsers) ?> Total)</h3>
          <form method="get" style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <input type="hidden" name="tab" value="users" />
            <input type="text" name="q" value="<?= htmlspecialchars($search) ?>" placeholder="Search name, email, IP..." style="width:185px;" />
            <select name="status" style="width:118px;">
              <option value="">All Status</option>
              <option value="active" <?= $filterStatus === 'active' ? 'selected' : '' ?>>Active Only</option>
              <option value="banned" <?= $filterStatus === 'banned' ? 'selected' : '' ?>>Banned Only</option>
              <option value="vip" <?= $filterStatus === 'vip' ? 'selected' : '' ?>>VIP Ad-Free</option>
            </select>
            <select name="country" style="width:118px;">
              <option value="">All Countries</option>
              <?php foreach ($availableCountries as $ac): ?>
                <option value="<?= htmlspecialchars((string)$ac['country_code']) ?>" <?= $filterCountry === $ac['country_code'] ? 'selected' : '' ?>>
                  <?= htmlspecialchars(format_country_label((string)$ac['country_code'], $ac['country_name'] ?? null, true)) ?>
                </option>
              <?php endforeach; ?>
            </select>
            <select name="platform" style="width:128px;">
              <option value="">All Devices</option>
              <?php foreach ($availablePlatforms as $ap): ?>
                <option value="<?= htmlspecialchars((string)$ap) ?>" <?= $filterPlatform === $ap ? 'selected' : '' ?>><?= htmlspecialchars((string)$ap) ?></option>
              <?php endforeach; ?>
            </select>
            <select name="sort" style="width:142px;">
              <option value="newest" <?= $sortBy === 'newest' ? 'selected' : '' ?>>Sort: Newest</option>
              <option value="oldest" <?= $sortBy === 'oldest' ? 'selected' : '' ?>>Sort: Oldest</option>
              <option value="coins_desc" <?= $sortBy === 'coins_desc' ? 'selected' : '' ?>>Sort: Highest Gold</option>
              <option value="coins_asc" <?= $sortBy === 'coins_asc' ? 'selected' : '' ?>>Sort: Lowest Gold</option>
              <option value="level_desc" <?= $sortBy === 'level_desc' ? 'selected' : '' ?>>Sort: Highest Level</option>
              <option value="play_desc" <?= $sortBy === 'play_desc' ? 'selected' : '' ?>>Sort: Most Playtime</option>
              <option value="name_asc" <?= $sortBy === 'name_asc' ? 'selected' : '' ?>>Sort: Name A–Z</option>
            </select>
            <select name="per_page" style="width:112px;" onchange="this.form.submit()">
              <?php foreach ($allowedPerPage as $pp): ?>
                <option value="<?= $pp ?>" <?= $perPage === $pp ? 'selected' : '' ?>>Show <?= $pp ?></option>
              <?php endforeach; ?>
            </select>
            <button class="btn btn-blue" type="submit">Apply</button>
            <a class="btn btn-slate" href="?tab=users">Reset</a>
          </form>
        </div>
        <table>
          <thead>
            <tr><th>ID</th><th>Player</th><th>Country / Location</th><th>Device &amp; IP</th><th>Level / Gold</th><th>VIP / Ads</th><th>Status</th><th>Actions (Live Sync)</th></tr>
          </thead>
          <tbody>
            <?php foreach ($usersList as $u):
              $adFreeActive = !empty($u['ad_free_until']) && strtotime((string)$u['ad_free_until'] . ' UTC') > time();
              $uJson = htmlspecialchars(json_encode([
                  'id' => (int)$u['id'],
                  'name' => (string)$u['name'],
                  'email' => (string)$u['email'],
                  'status' => (string)$u['status'],
                  'ban_reason' => (string)($u['ban_reason'] ?? ''),
                  'coins' => (int)($u['coins'] ?? 0),
                  'unlocked_level' => (int)($u['unlocked_level'] ?? 1),
                  'stars' => (int)($u['stars'] ?? 0),
                  'free_undo_tokens' => (int)($u['free_undo_tokens'] ?? 2),
                  'free_hint_tokens' => (int)($u['free_hint_tokens'] ?? 2),
                  'free_shuffle_tokens' => (int)($u['free_shuffle_tokens'] ?? 2),
                  'ad_free_until' => (string)($u['ad_free_until'] ?? ''),
              ]), ENT_QUOTES, 'UTF-8');
            ?>
              <tr>
                <td>#<?= (int)$u['id'] ?></td>
                <td>
                  <strong><?= htmlspecialchars($u['name']) ?></strong>
                  <?php if ($u['role'] === 'admin'): ?><span class="pill vip">ADMIN</span><?php endif; ?>
                  <br/><small style="color:var(--muted);"><?= htmlspecialchars($u['email']) ?></small>
                </td>
                <td>
                  <strong><?= htmlspecialchars(format_country_label((string)$u['country_code'], $u['country_name'] ?? null, true)) ?></strong>
                  <?php if (!empty($u['city'])): ?><br/><small style="color:var(--muted);"><?= htmlspecialchars($u['city']) ?></small><?php endif; ?>
                </td>
                <td>
                  <strong><?= htmlspecialchars((string)($u['device_platform'] ?: 'unknown')) ?></strong><br/>
                  <small style="color:#93c5fd;"><?= htmlspecialchars((string)($u['device_model'] ?: '')) ?></small><br/>
                  <small style="color:var(--muted);"><?= htmlspecialchars((string)$u['last_ip']) ?></small>
                </td>
                <td>
                  <strong>Lv <?= (int)($u['unlocked_level'] ?? 1) ?></strong> • ★<?= (int)($u['stars'] ?? 0) ?><br/>
                  <strong style="color:#fde047;"><?= number_format((int)($u['coins'] ?? 0)) ?> Gold</strong>
                </td>
                <td>
                  <?php if ($adFreeActive): ?>
                    <span class="pill vip">AD-FREE</span><br/><small style="color:#fde047;">Until <?= substr((string)$u['ad_free_until'], 0, 10) ?></small>
                  <?php else: ?>
                    <small>Ads: <?= (int)($u['banner_views'] ?? 0) + (int)($u['interstitial_views'] ?? 0) + (int)($u['rewarded_views'] ?? 0) ?></small><br/>
                    <small style="color:var(--muted);"><?= round(((int)($u['play_seconds'] ?? 0)) / 60) ?>m play</small>
                  <?php endif; ?>
                </td>
                <td><span class="pill <?= $u['status'] ?>"><?= htmlspecialchars($u['status']) ?></span></td>
                <td>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                    <button class="btn btn-blue" type="button" onclick='openEditModal(<?= $uJson ?>)'>✏️ Edit</button>
                    <form method="post" class="inline-coin-form">
                      <input type="hidden" name="csrf" value="<?= $csrf ?>" />
                      <input type="hidden" name="action" value="grant_coins" />
                      <input type="hidden" name="user_id" value="<?= (int)$u['id'] ?>" />
                      <input type="number" name="amount" value="500" step="100" title="Custom gold (+ or -)" />
                      <button class="btn btn-green" type="submit">+Gold</button>
                    </form>
                    <?php if ($u['role'] !== 'admin'): ?>
                      <?php if ($u['status'] === 'active'): ?>
                        <button class="btn btn-gold" type="button" onclick='openConfirmModal({
                          title: "🚫 Ban Player Account",
                          message: "Are you sure you want to ban " + <?= json_encode($u['name'] . ' (' . $u['email'] . ')') ?> + "? Their live game will immediately lock until unbanned.",
                          action: "toggle_status",
                          userId: <?= (int)$u['id'] ?>,
                          nextStatus: "banned",
                          showBanReason: true,
                          confirmLabel: "🚫 Confirm Ban",
                          confirmClass: "btn-red"
                        })'>🚫 Ban</button>
                      <?php else: ?>
                        <button class="btn btn-gold" type="button" onclick='openConfirmModal({
                          title: "✓ Unban Player Account",
                          message: "Restore gameplay access for " + <?= json_encode($u['name'] . ' (' . $u['email'] . ')') ?> + "?",
                          action: "toggle_status",
                          userId: <?= (int)$u['id'] ?>,
                          nextStatus: "active",
                          showBanReason: false,
                          confirmLabel: "✓ Confirm Unban",
                          confirmClass: "btn-green"
                        })'>✓ Unban</button>
                      <?php endif; ?>
                      <button class="btn btn-red" type="button" onclick='openConfirmModal({
                        title: "🗑️ Permanently Delete Player",
                        message: "WARNING: Permanently delete " + <?= json_encode($u['name'] . ' (' . $u['email'] . ')') ?> + "? Their account, coins, level progress, and leaderboard rank will be erased forever.",
                        action: "delete_player",
                        userId: <?= (int)$u['id'] ?>,
                        showBanReason: false,
                        confirmLabel: "🗑️ Delete Permanently",
                        confirmClass: "btn-red"
                      })'>🗑️ Delete</button>
                    <?php endif; ?>
                  </div>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:10px;">
          <small style="color:var(--muted);">Showing <?= count($usersList) ?> of <?= number_format($totalFilteredUsers) ?> players • Page <?= $page ?> of <?= $totalUserPages ?> (<?= $perPage ?>/page)</small>
          <div style="display:flex;gap:6px;">
            <?php if ($page > 1): ?><a class="btn btn-slate" href="<?= htmlspecialchars(build_page_url(['page' => $page - 1])) ?>">◀ Prev</a><?php endif; ?>
            <?php if ($page < $totalUserPages): ?><a class="btn btn-blue" href="<?= htmlspecialchars(build_page_url(['page' => $page + 1])) ?>">Next ▶</a><?php endif; ?>
          </div>
        </div>
      </div>

    <?php elseif ($tab === 'payments'): ?>
      <div class="grid2">
        <div class="panel">
          <h3>💳 Google Pay (GPay) Live Gateway Security</h3>
          <?php $gpayLiveReady = ($appCfg['gpay_environment'] ?? 'TEST') === 'PRODUCTION' && !empty($appCfg['gpay_gateway_name']) && !empty($appCfg['gpay_gateway_secret']); ?>
          <p style="font-size:12.5px;margin-top:0;color:<?= $gpayLiveReady ? '#86efac' : '#fde047' ?>;">
            <?= $gpayLiveReady ? '✓ Live Google Pay Gateway Active' : '🛡️ Payment Security Active: Unpaid GPay clicks are strictly blocked (HTTP 402) until a live Payment Gateway is configured below.' ?>
          </p>
          <form method="post">
            <input type="hidden" name="csrf" value="<?= $csrf ?>" />
            <input type="hidden" name="action" value="save_gpay_config" />
            <label>Enable Google Pay Store Purchases</label>
            <select name="gpay_enabled">
              <option value="1" <?= ($appCfg['gpay_enabled'] ?? '1') === '1' ? 'selected' : '' ?>>Enabled</option>
              <option value="0" <?= ($appCfg['gpay_enabled'] ?? '1') === '0' ? 'selected' : '' ?>>Disabled</option>
            </select>
            <label>Google Pay Environment</label>
            <select name="gpay_environment">
              <option value="TEST" <?= ($appCfg['gpay_environment'] ?? 'TEST') === 'TEST' ? 'selected' : '' ?>>TEST (Safe — Blocks Unpaid Credits)</option>
              <option value="PRODUCTION" <?= ($appCfg['gpay_environment'] ?? 'TEST') === 'PRODUCTION' ? 'selected' : '' ?>>PRODUCTION (Live Real Payments)</option>
            </select>
            <label>Google Pay Merchant ID</label>
            <input type="text" name="gpay_merchant_id" value="<?= htmlspecialchars($appCfg['gpay_merchant_id'] ?? '') ?>" placeholder="BCR2DN4T..." />
            <label>Merchant Display Name</label>
            <input type="text" name="gpay_merchant_name" value="<?= htmlspecialchars($appCfg['gpay_merchant_name'] ?? 'ColorDrop Studio') ?>" />
            <label>Payment Gateway Processor (e.g. stripe, braintree, adyen)</label>
            <input type="text" name="gpay_gateway_name" value="<?= htmlspecialchars($appCfg['gpay_gateway_name'] ?? '') ?>" placeholder="stripe" />
            <label>Gateway Merchant / Publishable ID</label>
            <input type="text" name="gpay_gateway_merchant_id" value="<?= htmlspecialchars($appCfg['gpay_gateway_merchant_id'] ?? '') ?>" placeholder="pk_live_..." />
            <label>Gateway Server Secret Key</label>
            <input type="password" name="gpay_gateway_secret" value="<?= htmlspecialchars($appCfg['gpay_gateway_secret'] ?? '') ?>" placeholder="sk_live_..." />
            <div class="btn-group">
              <button class="btn btn-green" type="submit">Save Google Pay Gateway</button>
            </div>
          </form>
        </div>

        <div class="panel">
          <h3>🏷️ Active Store Pricing Matrix</h3>
          <table>
            <thead><tr><th>Product</th><th>Price</th><th>Reward</th></tr></thead>
            <tbody>
              <tr><td>7-Day Ad-Free Pass</td><td><strong>$3.00 GPay</strong> or 50,000 Gold</td><td>7 Days No Banner/Force Ads</td></tr>
              <tr><td>30-Day Ad-Free Pass</td><td><strong>$9.00 GPay</strong> or 250,000 Gold</td><td>30 Days No Banner/Force Ads</td></tr>
              <tr><td>Starter Gold Pack</td><td><strong>$1.00 GPay</strong></td><td>10,000 Coins</td></tr>
              <tr><td>Value Gold Pack</td><td><strong>$5.00 GPay</strong></td><td>50,000 Coins</td></tr>
              <tr><td>Popular Gold Pack</td><td><strong>$9.00 GPay</strong></td><td>100,000 Coins</td></tr>
              <tr><td>Best Value Vault</td><td><strong>$40.00 GPay</strong></td><td>500,000 Coins</td></tr>
              <tr><td>Mega Million Pack</td><td><strong>$70.00 GPay</strong></td><td>1,000,000 Coins</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;">🧾 Store Transactions (<?= number_format($txTotal) ?> Total)</h3>
          <form method="get" style="display:flex;gap:6px;align-items:center;">
            <input type="hidden" name="tab" value="payments" />
            <select name="per_page" style="width:112px;" onchange="this.form.submit()">
              <?php foreach ($allowedPerPage as $pp): ?><option value="<?= $pp ?>" <?= $perPage === $pp ? 'selected' : '' ?>>Show <?= $pp ?></option><?php endforeach; ?>
            </select>
          </form>
        </div>
        <table>
          <thead><tr><th>Time (UTC)</th><th>Player</th><th>Product</th><th>Method</th><th>USD</th><th>Coins / Days</th><th>Country</th><th>Status</th></tr></thead>
          <tbody>
            <?php if (!$recentTransactions): ?><tr><td colspan="8" style="color:var(--muted);">No store orders recorded yet.</td></tr><?php endif; ?>
            <?php foreach ($recentTransactions as $tx): ?>
              <tr>
                <td><?= htmlspecialchars($tx['created_at']) ?></td>
                <td><?= htmlspecialchars($tx['user_name'] ?: 'Guest') ?></td>
                <td><strong><?= htmlspecialchars($tx['product_name']) ?></strong></td>
                <td><code><?= htmlspecialchars(strtoupper((string)$tx['payment_method'])) ?></code></td>
                <td style="color:#4ade80;font-weight:800;">$<?= number_format((float)$tx['amount_usd'], 2) ?></td>
                <td>
                  <?= (int)$tx['coins_granted'] > 0 ? '+' . number_format((int)$tx['coins_granted']) . 'c ' : '' ?>
                  <?= (int)$tx['coins_spent'] > 0 ? '-' . number_format((int)$tx['coins_spent']) . 'c ' : '' ?>
                  <?= (int)$tx['ad_free_days'] > 0 ? (int)$tx['ad_free_days'] . 'd Ad-Free' : '' ?>
                </td>
                <td><?= country_flag((string)$tx['country_code']) ?> <?= htmlspecialchars($tx['country_code']) ?></td>
                <td><span class="pill <?= $tx['status'] ?>"><?= htmlspecialchars($tx['status']) ?></span></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
          <small style="color:var(--muted);">Page <?= $txPage ?> of <?= $txPages ?> (<?= $perPage ?>/page)</small>
          <div style="display:flex;gap:6px;">
            <?php if ($txPage > 1): ?><a class="btn btn-slate" href="<?= htmlspecialchars(build_page_url(['page' => $txPage - 1])) ?>">◀ Prev</a><?php endif; ?>
            <?php if ($txPage < $txPages): ?><a class="btn btn-blue" href="<?= htmlspecialchars(build_page_url(['page' => $txPage + 1])) ?>">Next ▶</a><?php endif; ?>
          </div>
        </div>
      </div>

    <?php elseif ($tab === 'events'): ?>
      <?php $ipCacheCount = (int)$pdo->query('SELECT COUNT(*) FROM ip_geo_cache')->fetchColumn(); ?>
      <div class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:10px;">
          <div>
            <h3 style="margin:0;">📺 Live Analytics &amp; Ad Impressions (<?= number_format($evTotal) ?> Events • <?= number_format($ipCacheCount) ?> Cached IPs)</h3>
            <small style="color:var(--muted);">Clean old impressions, events &amp; IP logs anytime to keep your MySQL database fast and lightweight.</small>
          </div>
          <form method="get" style="display:flex;gap:6px;align-items:center;">
            <input type="hidden" name="tab" value="events" />
            <select name="per_page" style="width:112px;" onchange="this.form.submit()">
              <?php foreach ($allowedPerPage as $pp): ?><option value="<?= $pp ?>" <?= $perPage === $pp ? 'selected' : '' ?>>Show <?= $pp ?></option><?php endforeach; ?>
            </select>
          </form>
        </div>

        <div class="btn-group" style="margin:0 0 14px;padding-bottom:14px;border-bottom:1px solid var(--border);">
          <button class="btn btn-blue" type="button" onclick='openConfirmModal({
            title: "🧹 Clean Events Older Than 7 Days",
            message: "Remove all analytics & ad impression logs older than 7 days while keeping recent performance data?",
            action: "prune_events_7d",
            confirmLabel: "🧹 Clean 7d+ Events",
            confirmClass: "btn-blue"
          })'>🧹 Clean 7d+ Events</button>

          <button class="btn btn-gold" type="button" onclick='openConfirmModal({
            title: "🌐 Clean IP Logs & Anonymous Guests",
            message: "Clear IP Geo Cache (<?= number_format($ipCacheCount) ?> rows), remove anonymous non-registered install IPs, and scrub IP addresses from event logs? Registered players will NOT be deleted.",
            action: "clear_ip_logs",
            confirmLabel: "🌐 Clean IP Logs",
            confirmClass: "btn-gold"
          })'>🌐 Clean IP Logs</button>

          <button class="btn btn-red" type="button" onclick='openConfirmModal({
            title: "🗑️ Clear ALL Impressions & Events",
            message: "Delete all <?= number_format($evTotal) ?> rows from analytics_events and optimize the table to reclaim MySQL storage immediately?",
            action: "clear_all_events",
            confirmLabel: "🗑️ Clear All Events",
            confirmClass: "btn-red"
          })'>🗑️ Clear All Events &amp; Impressions</button>

          <button class="btn btn-red" type="button" onclick='openConfirmModal({
            title: "⚡ Full Telemetry Reset",
            message: "Clear ALL analytics events, IP Geo cache, anonymous guest installs, and MCP audit logs? Registered player accounts, coins, and levels will stay 100% safe.",
            action: "clear_all_telemetry",
            confirmLabel: "⚡ Reset All Telemetry",
            confirmClass: "btn-red"
          })'>⚡ Full Telemetry Reset</button>
        </div>
        <table>
          <thead><tr><th>Time (UTC)</th><th>Event</th><th>Ad Type / Placement</th><th>Level</th><th>Country / Platform</th><th>IP</th></tr></thead>
          <tbody>
            <?php foreach ($recentEvents as $ev): ?>
              <tr>
                <td><?= htmlspecialchars($ev['created_at']) ?></td>
                <td><strong><?= htmlspecialchars($ev['event_type']) ?></strong></td>
                <td><?= htmlspecialchars((string)($ev['ad_type'] ?: '-')) ?> <?= $ev['ad_placement'] ? '(' . htmlspecialchars($ev['ad_placement']) . ')' : '' ?></td>
                <td>Lv <?= (int)$ev['level_num'] ?></td>
                <td><?= htmlspecialchars(format_country_label((string)$ev['country_code'], null, false)) ?> / <?= htmlspecialchars((string)$ev['platform']) ?></td>
                <td><?= htmlspecialchars((string)$ev['ip_address']) ?></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
          <small style="color:var(--muted);">Page <?= $evPage ?> of <?= $evPages ?> (<?= $perPage ?>/page)</small>
          <div style="display:flex;gap:6px;">
            <?php if ($evPage > 1): ?><a class="btn btn-slate" href="<?= htmlspecialchars(build_page_url(['page' => $evPage - 1])) ?>">◀ Prev</a><?php endif; ?>
            <?php if ($evPage < $evPages): ?><a class="btn btn-blue" href="<?= htmlspecialchars(build_page_url(['page' => $evPage + 1])) ?>">Next ▶</a><?php endif; ?>
          </div>
        </div>
      </div>

    <?php elseif ($tab === 'mcp'): ?>
      <div class="grid2">
        <div class="panel">
          <h3>🔌 MCP Server Endpoint &amp; Security</h3>
          <label>Live MCP JSON-RPC 2.0 URL</label>
          <input type="text" readonly value="<?= htmlspecialchars($mcpUrl) ?>" />

          <label>MCP Secret API Key (Bearer Token)</label>
          <div style="display:flex;gap:8px;">
            <input type="text" readonly id="mcp-key-field" value="<?= htmlspecialchars($mcpKey) ?>" />
            <button class="btn btn-blue" type="button" onclick="copyText('mcp-key-field')">Copy</button>
          </div>
          <form method="post" style="margin-top:8px;" onsubmit="return confirm('Rotate MCP API Key? Old connected clients will stop working until updated.');">
            <input type="hidden" name="csrf" value="<?= $csrf ?>" />
            <input type="hidden" name="action" value="rotate_mcp_key" />
            <button class="btn btn-red" type="submit">🔄 Reset / Rotate MCP Key</button>
          </form>

          <form method="post" style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border);">
            <input type="hidden" name="csrf" value="<?= $csrf ?>" />
            <input type="hidden" name="action" value="save_mcp_security" />
            <label>MCP Server Status</label>
            <select name="mcp_enabled">
              <option value="1" <?= ($appCfg['mcp_enabled'] ?? '1') === '1' ? 'selected' : '' ?>>Enabled (Active)</option>
              <option value="0" <?= ($appCfg['mcp_enabled'] ?? '1') === '0' ? 'selected' : '' ?>>Disabled (Blocked)</option>
            </select>

            <label>Permission Level</label>
            <select name="mcp_mode">
              <option value="full" <?= ($appCfg['mcp_mode'] ?? 'full') === 'full' ? 'selected' : '' ?>>Full Access (Read, Write Files, DB Edit &amp; Migrate)</option>
              <option value="readonly" <?= ($appCfg['mcp_mode'] ?? 'full') === 'readonly' ? 'selected' : '' ?>>Read-Only (Safe Queries &amp; Inspection Only)</option>
            </select>

            <label>IP Whitelist (comma or newline separated; leave blank to allow any IP)</label>
            <textarea name="mcp_ip_whitelist" id="mcp-wl" rows="3" placeholder="e.g. <?= htmlspecialchars($adminIp) ?>"><?= htmlspecialchars($appCfg['mcp_ip_whitelist'] ?? '') ?></textarea>
            <div class="btn-group">
              <button class="btn btn-green" type="submit">Save MCP Security</button>
              <button class="btn btn-blue" type="button" onclick="addMyIp('<?= htmlspecialchars($adminIp) ?>')">+ Add My IP (<?= htmlspecialchars($adminIp) ?>)</button>
            </div>
          </form>
        </div>

        <div class="panel">
          <h3>🤖 Quick Client Setup (Claude Code, Codex, Antigravity &amp; Custom)</h3>
          <label>Claude Code (CLI)</label>
          <pre id="snip-claude"><?= htmlspecialchars($claudeSnippet) ?></pre>
          <button class="btn btn-blue" type="button" onclick="copyPre('snip-claude')">Copy Claude Code</button>

          <label>OpenAI Codex (~/.codex/config.toml)</label>
          <pre id="snip-codex"><?= htmlspecialchars($codexSnippet) ?></pre>
          <button class="btn btn-blue" type="button" onclick="copyPre('snip-codex')">Copy Codex Config</button>

          <label>Antigravity (mcp_config.json)</label>
          <pre id="snip-agy"><?= htmlspecialchars($antigravitySnippet) ?></pre>
          <button class="btn btn-blue" type="button" onclick="copyPre('snip-agy')">Copy Antigravity JSON</button>

          <label>Custom MCP / HTTP Client</label>
          <pre id="snip-custom"><?= htmlspecialchars($customSnippet) ?></pre>
          <button class="btn btn-blue" type="button" onclick="copyPre('snip-custom')">Copy Custom Request</button>
        </div>
      </div>

      <div class="panel">
        <h3>📜 Recent MCP Audit Log</h3>
        <table>
          <thead><tr><th>Time (UTC)</th><th>Tool</th><th>IP</th><th>Status</th><th>Summary</th></tr></thead>
          <tbody>
            <?php if (!$mcpLogs): ?><tr><td colspan="5" style="color:var(--muted);">No MCP calls logged yet.</td></tr><?php endif; ?>
            <?php foreach ($mcpLogs as $ml): ?>
              <tr>
                <td><?= htmlspecialchars($ml['created_at']) ?></td>
                <td><code><?= htmlspecialchars($ml['tool_name']) ?></code></td>
                <td><?= htmlspecialchars((string)$ml['ip_address']) ?></td>
                <td><span class="pill <?= $ml['status'] ?>"><?= htmlspecialchars($ml['status']) ?></span></td>
                <td><?= htmlspecialchars((string)$ml['summary']) ?></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>

    <?php elseif ($tab === 'apk'): ?>
      <div class="grid2">
        <div class="panel">
          <h3>📱 Latest Android APK Build</h3>
          <table>
            <tbody>
              <tr><th>Package ID</th><td><code>com.rakibalom.colordrop</code></td></tr>
              <tr><th>Version</th><td><strong>v<?= htmlspecialchars($apkVersion) ?></strong> (Target Android 16 / SDK 36)</td></tr>
              <tr><th>Status</th><td><?= $apkExists ? '<span class="pill ok">READY FOR DOWNLOAD</span>' : '<span class="pill error">NOT FOUND</span>' ?></td></tr>
              <tr><th>File Size</th><td><?= $apkExists ? htmlspecialchars((string)$apkSizeMb) . ' MB' : '-' ?></td></tr>
              <tr><th>Last Updated</th><td><?= htmlspecialchars($apkUpdated) ?></td></tr>
              <tr><th>SHA-256</th><td><code style="font-size:11px;word-break:break-all;"><?= htmlspecialchars($apkSha256 ?: '-') ?></code></td></tr>
            </tbody>
          </table>
          <div class="btn-group" style="margin-top:14px;">
            <?php if ($apkExists): ?>
              <a class="btn btn-green" href="download-apk.php?csrf=<?= urlencode($csrf) ?>">⬇️ Download ColorDrop-v<?= htmlspecialchars($apkVersion) ?>.apk</a>
              <a class="btn btn-blue" href="/downloads/ColorDrop-latest.apk" target="_blank">🔗 Direct Public Link</a>
            <?php endif; ?>
          </div>
          <label style="margin-top:14px;">Direct Phone Download URL</label>
          <div style="display:flex;gap:8px;">
            <input type="text" readonly id="apk-url-field" value="<?= htmlspecialchars($apkPublicUrl) ?>" />
            <button class="btn btn-blue" type="button" onclick="copyText('apk-url-field')">Copy</button>
          </div>
        </div>

        <div class="panel">
          <h3>⬆️ Upload / Publish New APK Build</h3>
          <form method="post" enctype="multipart/form-data">
            <input type="hidden" name="csrf" value="<?= $csrf ?>" />
            <input type="hidden" name="action" value="upload_apk" />
            <label>Release Version Label</label>
            <input type="text" name="apk_version" value="<?= htmlspecialchars($apkVersion) ?>" required />
            <label>Select Android APK File (.apk)</label>
            <input type="file" name="apk_file" accept=".apk,application/vnd.android.package-archive" style="padding:10px;background:#080d29;border:1px solid var(--border);border-radius:9px;width:100%;color:#fff;" />
            <div class="btn-group" style="margin-top:14px;">
              <button class="btn btn-gold" type="submit">🚀 Upload &amp; Update Latest APK</button>
            </div>
          </form>
        </div>
      </div>

    <?php elseif ($tab === 'maintenance'): ?>
      <div class="grid2">
        <div class="panel">
          <h3>💾 Download Full &amp; Partial Backups</h3>
          <div class="btn-group">
            <a class="btn btn-green" href="backup.php?type=db&csrf=<?= urlencode($csrf) ?>">🗄️ Download Database (.sql)</a>
            <a class="btn btn-blue" href="backup.php?type=files&csrf=<?= urlencode($csrf) ?>">📦 Download Files (.zip)</a>
            <a class="btn btn-gold" href="backup.php?type=full&csrf=<?= urlencode($csrf) ?>">🛡️ Full Backup (DB + Files .zip)</a>
          </div>
          <h3 style="margin-top:22px;">🧹 Database Cleanup &amp; Optimization</h3>
          <div class="btn-group">
            <form method="post"><input type="hidden" name="csrf" value="<?= $csrf ?>" /><input type="hidden" name="action" value="optimize_db" /><button class="btn btn-blue" type="submit">⚡ Optimize All Tables</button></form>
            <form method="post"><input type="hidden" name="csrf" value="<?= $csrf ?>" /><input type="hidden" name="action" value="purge_tokens" /><button class="btn btn-gold" type="submit">🔑 Clean Expired Tokens</button></form>
            <form method="post" onsubmit="return confirm('Delete analytics events older than 30 days?');"><input type="hidden" name="csrf" value="<?= $csrf ?>" /><input type="hidden" name="action" value="prune_events" /><button class="btn btn-red" type="submit">🗑️ Prune Events (30d+)</button></form>
          </div>
        </div>

        <div class="panel">
          <h3>🚧 Maintenance Mode Control</h3>
          <form method="post">
            <input type="hidden" name="csrf" value="<?= $csrf ?>" />
            <input type="hidden" name="action" value="save_maintenance" />
            <label>Maintenance Mode</label>
            <select name="maintenance_mode">
              <option value="0" <?= ($appCfg['maintenance_mode'] ?? '0') === '0' ? 'selected' : '' ?>>OFF — Live for All Players</option>
              <option value="1" <?= ($appCfg['maintenance_mode'] ?? '0') === '1' ? 'selected' : '' ?>>ON — Maintenance Notice Active</option>
            </select>
            <label>Maintenance Message</label>
            <textarea name="maintenance_message" rows="3"><?= htmlspecialchars($appCfg['maintenance_message'] ?? '') ?></textarea>
            <div class="btn-group"><button class="btn btn-green" type="submit">Save Maintenance Settings</button></div>
          </form>
        </div>
      </div>

      <div class="panel">
        <h3>🩺 Server Health &amp; MySQL Tables</h3>
        <p style="font-size:13px;color:var(--muted);">
          PHP <strong><?= PHP_VERSION ?></strong> • MySQL <strong><?= htmlspecialchars((string)$pdo->query('SELECT VERSION()')->fetchColumn()) ?></strong> • ZipArchive: <strong><?= class_exists('ZipArchive') ? 'Enabled' : 'Missing' ?></strong> • Free Disk: <strong><?= round((float)@disk_free_space(__DIR__) / 1048576, 1) ?> MB</strong>
        </p>
        <table>
          <thead><tr><th>Table Name</th><th>Approx Rows</th><th>Size (KB)</th></tr></thead>
          <tbody>
            <?php foreach ($tableStats as $ts): ?>
              <tr>
                <td><code><?= htmlspecialchars((string)$ts['TABLE_NAME']) ?></code></td>
                <td><?= number_format((int)$ts['TABLE_ROWS']) ?></td>
                <td><?= htmlspecialchars((string)$ts['size_kb']) ?> KB</td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>

    <?php elseif ($tab === 'settings'): ?>
      <div class="grid2">
        <div class="panel">
          <h3>⚙️ Admin-Only AdMob &amp; Web AdSense Control</h3>
          <p style="font-size:12.5px;color:#86efac;margin-top:0;">✓ AdMob status &amp; ad unit diagnostics are hidden from players and managed exclusively here.</p>
          <form method="post">
            <input type="hidden" name="csrf" value="<?= $csrf ?>" />
            <input type="hidden" name="action" value="save_ads_config" />
            <label>Android AdMob App ID</label>
            <input type="text" name="admob_app_id" value="<?= htmlspecialchars($appCfg['admob_app_id'] ?? '') ?>" />
            <label>Android Banner Unit ID</label>
            <input type="text" name="admob_banner_id" value="<?= htmlspecialchars($appCfg['admob_banner_id'] ?? '') ?>" />
            <label>Android Rewarded Interstitial Unit ID</label>
            <input type="text" name="admob_rewarded_id" value="<?= htmlspecialchars($appCfg['admob_rewarded_id'] ?? '') ?>" />
            <label>Android Interstitial Unit ID</label>
            <input type="text" name="admob_interstitial_id" value="<?= htmlspecialchars($appCfg['admob_interstitial_id'] ?? '') ?>" />
            <label>Force Short Interstitial Every N Passed Levels</label>
            <input type="number" min="1" max="20" name="force_interstitial_levels" value="<?= htmlspecialchars($appCfg['force_interstitial_levels'] ?? '3') ?>" />
            <label style="margin-top:16px;color:#fde047;">🌐 Website Monetization (AdSense &amp; H5 Games Ads)</label>
            <label>Enable Web Ads</label>
            <select name="web_ads_enabled">
              <option value="1" <?= ($appCfg['web_ads_enabled'] ?? '1') === '1' ? 'selected' : '' ?>>Enabled</option>
              <option value="0" <?= ($appCfg['web_ads_enabled'] ?? '1') === '0' ? 'selected' : '' ?>>Disabled</option>
            </select>
            <label>Google AdSense Client ID</label>
            <input type="text" name="web_adsense_client" value="<?= htmlspecialchars($appCfg['web_adsense_client'] ?? 'ca-pub-8183914844375779') ?>" />
            <label>AdSense Top Display Banner Slot ID</label>
            <input type="text" name="web_adsense_banner_slot" value="<?= htmlspecialchars($appCfg['web_adsense_banner_slot'] ?? '') ?>" />
            <div class="btn-group"><button class="btn btn-green" type="submit">Save Ad Configuration</button></div>
          </form>
        </div>

        <div>
          <div class="panel">
            <h3>🔑 Google Sign-In (OAuth 2.0) Connection</h3>
            <?php $gClientSaved = trim((string)($appCfg['google_client_id'] ?? ($GLOBALS['config']['google_client_id'] ?? ''))); ?>
            <p style="font-size:12.5px;margin-top:0;color:<?= $gClientSaved !== '' ? '#86efac' : '#fde047' ?>;">
              <?= $gClientSaved !== '' ? '✓ Google OAuth Web Client ID Connected! Existing email accounts with the same Gmail link automatically (no duplicate accounts).' : '⚠️ Paste your Google OAuth 2.0 Web Client ID below to activate live Google Sign-In.' ?>
            </p>
            <form method="post">
              <input type="hidden" name="csrf" value="<?= $csrf ?>" />
              <input type="hidden" name="action" value="save_google_oauth" />
              <label>Google Sign-In Status</label>
              <select name="google_login_enabled">
                <option value="1" <?= ($appCfg['google_login_enabled'] ?? '1') === '1' ? 'selected' : '' ?>>Enabled</option>
                <option value="0" <?= ($appCfg['google_login_enabled'] ?? '1') === '0' ? 'selected' : '' ?>>Disabled</option>
              </select>
              <label>Google OAuth 2.0 Web Client ID</label>
              <input type="text" name="google_client_id" value="<?= htmlspecialchars($gClientSaved) ?>" placeholder="1234567890-abcdefg.apps.googleusercontent.com" />
              <label>Authorized JavaScript Origin (Add this in Google Cloud Console)</label>
              <div style="display:flex;gap:8px;">
                <input type="text" readonly id="google-origin-field" value="https://colordrop.rakibalom.com" />
                <button class="btn btn-blue" type="button" onclick="copyText('google-origin-field')">Copy</button>
              </div>
              <div class="btn-group"><button class="btn btn-green" type="submit">Save Google Sign-In Settings</button></div>
            </form>
          </div>

          <div class="panel">
            <h3>🎁 Invite &amp; Referral Rewards (Anti-Fraud Active Verification)</h3>
            <?php
              $refQualified = 0; $refPending = 0; $refCoinsTotal = 0;
              try {
                $rs = $pdo->query('SELECT SUM(status="qualified") AS q, SUM(status="pending") AS p, COALESCE(SUM(CASE WHEN status="qualified" THEN inviter_reward_coins + invitee_reward_coins + milestone_bonus_coins ELSE 0 END), 0) AS c FROM referrals')->fetch();
                $refQualified = (int)($rs['q'] ?? 0);
                $refPending = (int)($rs['p'] ?? 0);
                $refCoinsTotal = (int)($rs['c'] ?? 0);
              } catch (Throwable $e) {}
            ?>
            <p style="font-size:12.5px;color:#86efac;margin-top:0;">
              ✅ Verified Active Invites: <strong><?= number_format($refQualified) ?></strong> • ⏳ Pending: <strong><?= number_format($refPending) ?></strong> • 🪙 Rewarded: <strong><?= number_format($refCoinsTotal) ?>c</strong>
            </p>
            <form method="post">
              <input type="hidden" name="csrf" value="<?= $csrf ?>" />
              <input type="hidden" name="action" value="save_referral_config" />
              <label>Invite &amp; Earn Program</label>
              <select name="referral_enabled">
                <option value="1" <?= ($appCfg['referral_enabled'] ?? '1') === '1' ? 'selected' : '' ?>>Enabled</option>
                <option value="0" <?= ($appCfg['referral_enabled'] ?? '1') === '0' ? 'selected' : '' ?>>Disabled</option>
              </select>
              <label>Minimum Levels Friend Must Pass (100% Active Check)</label>
              <input type="number" min="1" max="20" name="referral_min_levels" value="<?= htmlspecialchars($appCfg['referral_min_levels'] ?? '3') ?>" />
              <label>Inviter Reward Coins (per 100% Active Friend)</label>
              <input type="number" min="0" step="50" name="referral_inviter_coins" value="<?= htmlspecialchars($appCfg['referral_inviter_coins'] ?? '1000') ?>" />
              <label>Invited Friend Welcome Bonus Coins</label>
              <input type="number" min="0" step="50" name="referral_invitee_coins" value="<?= htmlspecialchars($appCfg['referral_invitee_coins'] ?? '500') ?>" />
              <div class="btn-group"><button class="btn btn-green" type="submit">Save Referral Settings</button></div>
            </form>
          </div>

          <div class="panel">
            <h3>🔐 Change Super Admin Password</h3>
            <form method="post">
              <input type="hidden" name="csrf" value="<?= $csrf ?>" />
              <input type="hidden" name="action" value="change_admin_pass" />
              <label>New Admin Password (min 8 chars)</label>
              <input type="password" name="new_admin_password" required minlength="8" placeholder="Enter strong new password" />
              <div class="btn-group"><button class="btn btn-gold" type="submit">Update Admin Password</button></div>
            </form>
          </div>
        </div>
      </div>
    <?php endif; ?>
  </main>

  <!-- Full Player Editor Modal -->
  <div class="adm-modal-bg" id="edit-player-modal">
    <div class="adm-modal">
      <div class="adm-modal-head">
        <h3 style="margin:0;color:#fde047;" id="em-title">Edit Player</h3>
        <button class="btn btn-slate" type="button" onclick="closeEditModal()">✕ Close</button>
      </div>
      <form method="post">
        <input type="hidden" name="csrf" value="<?= $csrf ?>" />
        <input type="hidden" name="action" value="edit_player" />
        <input type="hidden" name="user_id" id="em-uid" />

        <div class="adm-grid-2">
          <div><label>Player Name</label><input type="text" name="name" id="em-name" required /></div>
          <div><label>Email</label><input type="email" name="email" id="em-email" required /></div>
        </div>

        <div class="adm-grid-2">
          <div>
            <label>Gold / Coins Mode</label>
            <select name="coins_mode" id="em-coins-mode">
              <option value="set">Set Exact Gold Balance</option>
              <option value="add">Add / Deduct Custom Gold (+/-)</option>
            </select>
          </div>
          <div><label>Gold / Coins Value</label><input type="number" name="coins_value" id="em-coins-val" required /></div>
        </div>

        <div class="adm-grid-2">
          <div><label>Unlocked Level</label><input type="number" name="unlocked_level" id="em-lvl" min="1" required /></div>
          <div><label>Total Stars</label><input type="number" name="stars" id="em-stars" min="0" required /></div>
        </div>

        <div class="adm-grid-2" style="grid-template-columns:1fr 1fr 1fr;">
          <div><label>Undo Tokens</label><input type="number" name="free_undo_tokens" id="em-undo" min="0" /></div>
          <div><label>Hint Tokens</label><input type="number" name="free_hint_tokens" id="em-hint" min="0" /></div>
          <div><label>Shuffle Tokens</label><input type="number" name="free_shuffle_tokens" id="em-shuffle" min="0" /></div>
        </div>

        <div class="adm-grid-2">
          <div>
            <label>Account Status</label>
            <select name="status" id="em-status">
              <option value="active">Active (Can Play)</option>
              <option value="banned">Banned (Blocked from Playing)</option>
            </select>
          </div>
          <div><label>Grant Extra Ad-Free Days</label><input type="number" name="ad_free_days_add" value="0" min="0" max="3650" /></div>
        </div>

        <label>Ban Reason (Shown to player if banned)</label>
        <input type="text" name="ban_reason" id="em-ban-reason" placeholder="Optional suspension notice shown to user" />

        <div class="adm-grid-2">
          <div><label>Reset Player Password (Optional)</label><input type="password" name="new_player_password" placeholder="Leave blank to keep unchanged" /></div>
          <div>
            <label>Remove Ad-Free Status?</label>
            <select name="clear_ad_free">
              <option value="0">Keep Current Ad-Free Pass</option>
              <option value="1">Revoke Ad-Free Pass</option>
            </select>
          </div>
        </div>

        <div class="btn-group" style="margin-top:16px;justify-content:flex-end;">
          <button class="btn btn-slate" type="button" onclick="closeEditModal()">Cancel</button>
          <button class="btn btn-green" type="submit">💾 Save &amp; Push Live to Game</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Styled Confirmation Modal (Ban / Unban / Delete Player / Clean Logs) -->
  <div class="adm-modal-bg" id="confirm-action-modal">
    <div class="adm-modal" style="max-width:440px;">
      <div class="adm-modal-head">
        <h3 style="margin:0;color:#fde047;" id="cm-title">Confirm Action</h3>
        <button class="btn btn-slate" type="button" onclick="closeConfirmModal()">✕</button>
      </div>
      <p id="cm-message" style="font-size:13.5px;line-height:1.5;color:#e2e8f0;margin:0 0 14px;"></p>
      <form method="post">
        <input type="hidden" name="csrf" value="<?= $csrf ?>" />
        <input type="hidden" name="action" id="cm-action" value="" />
        <input type="hidden" name="user_id" id="cm-uid" value="" />
        <input type="hidden" name="next_status" id="cm-next-status" value="" />
        <div id="cm-ban-wrap" style="display:none;margin-bottom:12px;">
          <label style="margin-top:0;">Ban Reason (Shown to player in-game)</label>
          <input type="text" name="ban_reason" id="cm-ban-reason" placeholder="e.g. Cheating / Violation of fair play rules" />
        </div>
        <div class="btn-group" style="justify-content:flex-end;margin-top:14px;">
          <button class="btn btn-slate" type="button" onclick="closeConfirmModal()">Cancel</button>
          <button class="btn btn-red" type="submit" id="cm-submit-btn">Confirm</button>
        </div>
      </form>
    </div>
  </div>

  <script>
    function copyText(id) {
      const el = document.getElementById(id);
      if (!el) return;
      navigator.clipboard.writeText(el.value);
      alert('Copied to clipboard!');
    }
    function copyPre(id) {
      const el = document.getElementById(id);
      if (!el) return;
      navigator.clipboard.writeText(el.textContent);
      alert('Copied snippet to clipboard!');
    }
    function addMyIp(ip) {
      const ta = document.getElementById('mcp-wl');
      if (!ta) return;
      const cur = ta.value.trim();
      if (!cur.includes(ip)) ta.value = cur ? cur + '\n' + ip : ip;
    }
    function openEditModal(u) {
      document.getElementById('em-title').textContent = 'Edit Player #' + u.id + ' • ' + u.name;
      document.getElementById('em-uid').value = u.id;
      document.getElementById('em-name').value = u.name;
      document.getElementById('em-email').value = u.email;
      document.getElementById('em-coins-mode').value = 'set';
      document.getElementById('em-coins-val').value = u.coins;
      document.getElementById('em-lvl').value = u.unlocked_level;
      document.getElementById('em-stars').value = u.stars;
      document.getElementById('em-undo').value = u.free_undo_tokens;
      document.getElementById('em-hint').value = u.free_hint_tokens;
      document.getElementById('em-shuffle').value = u.free_shuffle_tokens;
      document.getElementById('em-status').value = u.status;
      document.getElementById('em-ban-reason').value = u.ban_reason || '';
      document.getElementById('edit-player-modal').classList.add('open');
    }
    function closeEditModal() {
      document.getElementById('edit-player-modal').classList.remove('open');
    }
    function openConfirmModal(opts) {
      document.getElementById('cm-title').textContent = opts.title || 'Confirm Action';
      document.getElementById('cm-message').textContent = opts.message || '';
      document.getElementById('cm-action').value = opts.action || '';
      document.getElementById('cm-uid').value = opts.userId || '';
      document.getElementById('cm-next-status').value = opts.nextStatus || '';
      document.getElementById('cm-ban-reason').value = '';
      document.getElementById('cm-ban-wrap').style.display = opts.showBanReason ? 'block' : 'none';
      const btn = document.getElementById('cm-submit-btn');
      btn.textContent = opts.confirmLabel || 'Confirm';
      btn.className = 'btn ' + (opts.confirmClass || 'btn-red');
      document.getElementById('confirm-action-modal').classList.add('open');
    }
    function closeConfirmModal() {
      document.getElementById('confirm-action-modal').classList.remove('open');
    }
  </script>
</body>
</html>

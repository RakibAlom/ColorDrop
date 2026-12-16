<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

$pdo = get_db();
$user = get_authenticated_user($pdo, true);
if (!$user) {
    json_response(['error' => 'Authentication required.'], 401);
}

// Enforce real-time Ban Lock immediately!
if (($user['status'] ?? 'active') !== 'active') {
    json_response([
        'ok' => false,
        'banned' => true,
        'error' => 'ACCOUNT_BANNED',
        'ban_reason' => $user['ban_reason'] ?: 'Your account has been suspended by an administrator.',
        'message' => 'Your account has been banned. Please contact support@colordrop.rakibalom.com.',
    ], 403);
}

$userId = (int)$user['id'];
$body = read_json_body();
$deviceId = substr(trim((string)($body['device_id'] ?? '')), 0, 80);
$clientSyncVer = (int)($body['server_sync_version'] ?? 0);
$serverSyncVer = (int)($user['server_sync_version'] ?? 1);

$unlockedLevel = max(1, (int)($body['unlocked_level'] ?? 1));
$currentLevel = max(1, (int)($body['current_level'] ?? 1));
$coins = max(0, (int)($body['coins'] ?? 0));
$stars = max(0, (int)($body['stars'] ?? 0));
$bestStreak = max(0, (int)($body['best_streak'] ?? 0));
$levelsSolved = max(0, (int)($body['levels_solved'] ?? 0));
$playSeconds = max(0, (int)($body['play_seconds'] ?? 0));
$freeUndo = max(0, (int)($body['free_undo_tokens'] ?? 2));
$freeHint = max(0, (int)($body['free_hint_tokens'] ?? 2));
$freeShuffle = max(0, (int)($body['free_shuffle_tokens'] ?? 2));
$adStats = is_array($body['ad_stats'] ?? null) ? $body['ad_stats'] : [];
$profile = is_array($body['profile'] ?? null) ? $body['profile'] : [];
$device = is_array($body['device'] ?? null) ? $body['device'] : [];
$saveBlob = isset($body['save_blob']) ? json_encode($body['save_blob']) : null;

$ip = get_client_ip();
// Never block gameplay cloud sync waiting on external GeoIP APIs (uses CDN headers + MySQL cache in <1ms!)
$geo = detect_geo_info($pdo, $ip, (string)($device['timezone'] ?? ''), false);
if ($geo['code'] === 'XX' && !empty($user['country_code']) && $user['country_code'] !== 'XX') {
    $geo = ['code' => (string)$user['country_code'], 'country' => (string)($user['country_name'] ?? ''), 'city' => $user['city'] ?? null];
}
$devInfo = detect_device_info($device);

// If Admin edited player coins/level/boosters on server, DO NOT let stale client overwrite it!
$serverOverride = ($clientSyncVer > 0 && $serverSyncVer > $clientSyncVer);

$pdo->beginTransaction();
try {
    // Always refresh IP, real GeoIP country/city, and real OS/Browser device info
    $nextName = (!$serverOverride && !empty($profile['name']))
        ? substr(trim((string)$profile['name']), 0, 80)
        : $user['name'];
    $nextAv = (!$serverOverride && !empty($profile['avatarId']))
        ? preg_replace('/[^a-z0-9_]/i', '', (string)$profile['avatarId'])
        : $user['avatar_id'];

    $pdo->prepare('
        UPDATE users
        SET name = ?, avatar_id = ?, last_ip = ?, country_code = ?, country_name = ?, city = ?, device_platform = ?, device_model = ?
        WHERE id = ?
    ')->execute([$nextName, $nextAv ?: 'cat', $ip, $geo['code'], $geo['country'], $geo['city'], $devInfo['platform'], $devInfo['model'], $userId]);

    if (!$serverOverride) {
        // Normal client-to-server cloud save
        $stmt = $pdo->prepare('
            INSERT INTO game_saves
              (user_id, device_id, unlocked_level, current_level, coins, stars, best_streak, levels_solved, play_seconds,
               free_undo_tokens, free_hint_tokens, free_shuffle_tokens, banner_views, interstitial_views, rewarded_views, save_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
              device_id = VALUES(device_id),
              unlocked_level = GREATEST(unlocked_level, VALUES(unlocked_level)),
              current_level = VALUES(current_level),
              coins = VALUES(coins),
              stars = GREATEST(stars, VALUES(stars)),
              best_streak = GREATEST(best_streak, VALUES(best_streak)),
              levels_solved = GREATEST(levels_solved, VALUES(levels_solved)),
              play_seconds = GREATEST(play_seconds, VALUES(play_seconds)),
              free_undo_tokens = VALUES(free_undo_tokens),
              free_hint_tokens = VALUES(free_hint_tokens),
              free_shuffle_tokens = VALUES(free_shuffle_tokens),
              banner_views = GREATEST(banner_views, VALUES(banner_views)),
              interstitial_views = GREATEST(interstitial_views, VALUES(interstitial_views)),
              rewarded_views = GREATEST(rewarded_views, VALUES(rewarded_views)),
              save_json = VALUES(save_json)
        ');
        $stmt->execute([
            $userId,
            $deviceId ?: null,
            $unlockedLevel,
            $currentLevel,
            $coins,
            $stars,
            $bestStreak,
            $levelsSolved,
            $playSeconds,
            $freeUndo,
            $freeHint,
            $freeShuffle,
            (int)($adStats['bannerViews'] ?? 0),
            (int)($adStats['interstitialViews'] ?? 0),
            (int)($adStats['rewardedViews'] ?? 0),
            $saveBlob,
        ]);

        // Update real player leaderboards across all 4 periods
        $baseScore = max(10, $levelsSolved * 120 + $stars * 30 + $bestStreak * 45 + ($unlockedLevel - 1) * 25);
        upsert_leaderboard_entry($pdo, $userId, $baseScore, $unlockedLevel);
    }

    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    json_response(['error' => 'Sync failed: ' . $e->getMessage()], 500);
}

// Auto-evaluate pending referral once friend completes required levels (100% active verified!)
$referralActivated = evaluate_and_reward_referral($pdo, $userId, $levelsSolved, $unlockedLevel);
if ($referralActivated) {
    $serverOverride = true;
}

$uFresh = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$uFresh->execute([$userId]);
$freshUser = $uFresh->fetch() ?: $user;
$userState = build_authoritative_user_state($pdo, $freshUser);

json_response([
    'ok' => true,
    'synced_at' => gmdate('c'),
    'server_override' => $serverOverride,
    'referral_activated' => $referralActivated,
    'server_sync_version' => (int)$userState['server_sync_version'],
    'user_state' => $userState,
]);

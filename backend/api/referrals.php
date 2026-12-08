<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
send_cors_headers();

$pdo = get_db();
$user = get_authenticated_user($pdo, true);
if (!$user) {
    json_response(['error' => 'Sign in to access your Invite & Earn link and rewards.'], 401);
}
if (($user['status'] ?? 'active') !== 'active') {
    json_response([
        'ok' => false,
        'banned' => true,
        'error' => 'ACCOUNT_BANNED',
        'ban_reason' => $user['ban_reason'] ?: 'Your account has been suspended by an administrator.',
    ], 403);
}

$uid = (int)$user['id'];
$cfg = get_app_config($pdo);
$refCode = ensure_user_referral_code($pdo, $uid, $user['referral_code'] ?? null);

// POST: Apply a friend's invite code manually
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $body = read_json_body();
    $code = (string)($body['code'] ?? '');
    $deviceId = substr(trim((string)($body['device_id'] ?? '')), 0, 80);
    $ip = get_client_ip();

    // Prevent existing veteran accounts (>10 solved levels) from retroactively farming codes
    $gs = $pdo->prepare('SELECT levels_solved, unlocked_level FROM game_saves WHERE user_id = ? LIMIT 1');
    $gs->execute([$uid]);
    $saveRow = $gs->fetch() ?: ['levels_solved' => 0, 'unlocked_level' => 1];
    $effectiveSolved = max((int)$saveRow['levels_solved'], max(0, (int)$saveRow['unlocked_level'] - 1));
    if ($effectiveSolved > 10) {
        json_response(['ok' => false, 'error' => 'Invite codes can only be applied by new players (Level 10 or below).'], 422);
    }

    $attach = attach_referral_code($pdo, $uid, $code, $deviceId, $ip);
    if (!$attach['ok']) {
        json_response($attach, 422);
    }

    // If the player already reached the activation threshold (e.g. Lv 3–10), qualify immediately!
    $rewarded = evaluate_and_reward_referral($pdo, $uid, (int)$saveRow['levels_solved'], (int)$saveRow['unlocked_level']);
    $freshUser = $pdo->query("SELECT * FROM users WHERE id = {$uid} LIMIT 1")->fetch();

    json_response([
        'ok' => true,
        'attached' => $attach,
        'rewarded_now' => $rewarded,
        'user_state' => $freshUser ? build_authoritative_user_state($pdo, $freshUser) : null,
    ]);
}

// GET: Full Invite & Earn dashboard for this player
$gs = $pdo->prepare('SELECT levels_solved, unlocked_level FROM game_saves WHERE user_id = ? LIMIT 1');
$gs->execute([$uid]);
$mySave = $gs->fetch() ?: ['levels_solved' => 0, 'unlocked_level' => 1];

// Re-evaluate in case player already passed required levels
evaluate_and_reward_referral($pdo, $uid, (int)$mySave['levels_solved'], (int)$mySave['unlocked_level']);

$statsStmt = $pdo->prepare('
    SELECT
      SUM(CASE WHEN status = "qualified" THEN 1 ELSE 0 END) AS qualified_count,
      SUM(CASE WHEN status = "pending" THEN 1 ELSE 0 END) AS pending_count,
      COALESCE(SUM(CASE WHEN status = "qualified" THEN inviter_reward_coins + milestone_bonus_coins ELSE 0 END), 0) AS total_earned
    FROM referrals
    WHERE inviter_user_id = ?
');
$statsStmt->execute([$uid]);
$stats = $statsStmt->fetch() ?: ['qualified_count' => 0, 'pending_count' => 0, 'total_earned' => 0];

$listStmt = $pdo->prepare('
    SELECT r.status, r.required_levels, r.inviter_reward_coins, r.milestone_bonus_coins, r.qualified_at, r.created_at,
           u.name AS friend_name, COALESCE(g.levels_solved, 0) AS friend_solved, COALESCE(g.unlocked_level, 1) AS friend_level
    FROM referrals r
    JOIN users u ON u.id = r.invitee_user_id
    LEFT JOIN game_saves g ON g.user_id = r.invitee_user_id
    WHERE r.inviter_user_id = ?
    ORDER BY r.id DESC
    LIMIT 25
');
$listStmt->execute([$uid]);
$friends = [];
foreach ($listStmt->fetchAll() as $row) {
    $solved = max((int)$row['friend_solved'], max(0, (int)$row['friend_level'] - 1));
    $friends[] = [
        'name' => (string)$row['friend_name'],
        'status' => (string)$row['status'],
        'levels_done' => min((int)$row['required_levels'], $solved),
        'required_levels' => (int)$row['required_levels'],
        'reward_coins' => (int)$row['inviter_reward_coins'] + (int)$row['milestone_bonus_coins'],
        'date' => substr((string)($row['qualified_at'] ?: $row['created_at']), 0, 10),
    ];
}

$myRefStmt = $pdo->prepare('
    SELECT r.status, r.required_levels, r.invitee_reward_coins, u.name AS inviter_name
    FROM referrals r
    JOIN users u ON u.id = r.inviter_user_id
    WHERE r.invitee_user_id = ?
    LIMIT 1
');
$myRefStmt->execute([$uid]);
$myRef = $myRefStmt->fetch() ?: null;

$myEffective = max((int)$mySave['levels_solved'], max(0, (int)$mySave['unlocked_level'] - 1));

json_response([
    'ok' => true,
    'referral_code' => $refCode,
    'share_url' => 'https://colordrop.rakibalom.com/?ref=' . $refCode,
    'config' => [
        'enabled' => ($cfg['referral_enabled'] ?? '1') === '1',
        'required_levels' => max(1, (int)($cfg['referral_min_levels'] ?? 3)),
        'inviter_coins' => max(0, (int)($cfg['referral_inviter_coins'] ?? 1000)),
        'invitee_coins' => max(0, (int)($cfg['referral_invitee_coins'] ?? 500)),
    ],
    'stats' => [
        'qualified_count' => (int)($stats['qualified_count'] ?? 0),
        'pending_count' => (int)($stats['pending_count'] ?? 0),
        'total_earned' => (int)($stats['total_earned'] ?? 0),
    ],
    'friends' => $friends,
    'my_referral' => $myRef ? [
        'inviter_name' => (string)$myRef['inviter_name'],
        'status' => (string)$myRef['status'],
        'levels_done' => min((int)$myRef['required_levels'], $myEffective),
        'required_levels' => (int)$myRef['required_levels'],
        'reward_coins' => (int)$myRef['invitee_reward_coins'],
    ] : null,
    'can_apply_code' => (!$myRef && $myEffective <= 10),
]);

<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

global $config;
$body = read_json_body();
$idToken = trim((string)($body['id_token'] ?? ''));
$device = is_array($body['device'] ?? null) ? $body['device'] : [];
$deviceId = substr(trim((string)($body['device_id'] ?? '')), 0, 80);

$pdo = get_db();
$cfg = get_app_config($pdo);
if (($cfg['google_login_enabled'] ?? '1') !== '1') {
    json_response(['error' => 'Google Sign-In is currently disabled by administrator.'], 403);
}
$expectedClientId = trim((string)($cfg['google_client_id'] ?? ''));
if ($expectedClientId === '') {
    $expectedClientId = trim((string)($config['google_client_id'] ?? ''));
}

if (!$idToken) {
    json_response(['error' => 'Google ID token is required. Configure Google OAuth Web Client ID in Admin Panel → AdMob & Security.'], 422);
}

$verifyUrl = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($idToken);
$ctx = stream_context_create(['http' => ['timeout' => 5]]);
$raw = @file_get_contents($verifyUrl, false, $ctx);
if (!$raw) {
    json_response(['error' => 'Unable to verify Google token.'], 401);
}
$gInfo = json_decode($raw, true);
if (!is_array($gInfo) || empty($gInfo['sub']) || empty($gInfo['email'])) {
    json_response(['error' => 'Invalid Google token payload.'], 401);
}
$emailVerified = ($gInfo['email_verified'] ?? false) === true || ($gInfo['email_verified'] ?? '') === 'true';
if (!$emailVerified) {
    json_response(['error' => 'Your Google email must be verified to sign in.'], 401);
}
if ($expectedClientId !== '' && ($gInfo['aud'] ?? '') !== $expectedClientId) {
    json_response(['error' => 'Google OAuth client mismatch. Check your Client ID in Admin Panel.'], 401);
}

$googleSub = (string)$gInfo['sub'];
$email = strtolower((string)$gInfo['email']);
$name = substr(trim((string)($gInfo['name'] ?? explode('@', $email)[0])), 0, 80);

// Matches by google_sub OR same email -> links seamlessly into the SAME account (zero duplicates!)
$stmt = $pdo->prepare('SELECT * FROM users WHERE google_sub = ? OR email = ? LIMIT 1');
$stmt->execute([$googleSub, $email]);
$user = $stmt->fetch();

$ip = get_client_ip();
$geo = detect_geo_info($pdo, $ip, (string)($device['timezone'] ?? ''));
$devInfo = detect_device_info($device);
$screen = substr((string)($device['screen'] ?? ''), 0, 32);

if (!$user) {
    $ins = $pdo->prepare('
        INSERT INTO users (name, email, google_sub, provider, avatar_id, last_ip, country_code, country_name, city, device_platform, device_model, device_screen, last_login_at)
        VALUES (?, ?, ?, "google", "cat", ?, ?, ?, ?, ?, ?, ?, NOW())
    ');
    $ins->execute([$name, $email, $googleSub, $ip, $geo['code'], $geo['country'], $geo['city'], $devInfo['platform'], $devInfo['model'], $screen]);
    $userId = (int)$pdo->lastInsertId();
    $pdo->prepare('INSERT INTO game_saves (user_id, device_id) VALUES (?, ?)')->execute([$userId, $deviceId ?: null]);
    upsert_leaderboard_entry($pdo, $userId, 10, 1);
    $refCodeInput = trim((string)($body['ref_code'] ?? ''));
    if ($refCodeInput !== '') {
        attach_referral_code($pdo, $userId, $refCodeInput, $deviceId, $ip);
    }
} else {
    if (($user['status'] ?? 'active') !== 'active') {
        json_response([
            'ok' => false,
            'banned' => true,
            'error' => 'ACCOUNT_BANNED',
            'ban_reason' => $user['ban_reason'] ?: 'Your account has been suspended by an administrator.',
        ], 403);
    }
    $userId = (int)$user['id'];
    $pdo->prepare('
        UPDATE users
        SET google_sub = ?, last_ip = ?, country_code = ?, country_name = ?, city = ?, device_platform = ?, device_model = ?, last_login_at = NOW()
        WHERE id = ?
    ')->execute([$googleSub, $ip, $geo['code'], $geo['country'], $geo['city'], $devInfo['platform'], $devInfo['model'], $userId]);
}

$uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$uStmt->execute([$userId]);
$freshUser = $uStmt->fetch();
$userState = build_authoritative_user_state($pdo, $freshUser);

$token = issue_auth_token($pdo, $userId);
json_response([
    'ok' => true,
    'token' => $token,
    'user' => $userState,
]);

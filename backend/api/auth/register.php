<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

$body = read_json_body();
$name = trim((string)($body['name'] ?? ''));
$email = strtolower(trim((string)($body['email'] ?? '')));
$password = (string)($body['password'] ?? '');
$avatarId = preg_replace('/[^a-z0-9_]/i', '', (string)($body['avatar_id'] ?? 'cat')) ?: 'cat';
$device = is_array($body['device'] ?? null) ? $body['device'] : [];
$deviceId = substr(trim((string)($body['device_id'] ?? '')), 0, 80);

if (strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
    json_response(['error' => 'Valid name, email, and 6+ char password are required.'], 422);
}

$pdo = get_db();
$check = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$check->execute([$email]);
if ($check->fetch()) {
    json_response(['error' => 'An account with this email already exists.'], 409);
}

$ip = get_client_ip();
$geo = detect_geo_info($pdo, $ip, (string)($device['timezone'] ?? ''));
$devInfo = detect_device_info($device);
$screen = substr((string)($device['screen'] ?? ''), 0, 32);
$hash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $pdo->prepare('
    INSERT INTO users
      (name, email, password_hash, provider, avatar_id, last_ip, country_code, country_name, city, device_platform, device_model, device_screen, last_login_at)
    VALUES (?, ?, ?, "email", ?, ?, ?, ?, ?, ?, ?, ?, NOW())
');
$stmt->execute([
    $name,
    $email,
    $hash,
    $avatarId,
    $ip,
    $geo['code'],
    $geo['country'],
    $geo['city'],
    $devInfo['platform'],
    $devInfo['model'],
    $screen,
]);
$userId = (int)$pdo->lastInsertId();

$pdo->prepare('INSERT INTO game_saves (user_id, device_id) VALUES (?, ?)')->execute([$userId, $deviceId ?: null]);
upsert_leaderboard_entry($pdo, $userId, 10, 1);

$refCodeInput = trim((string)($body['ref_code'] ?? ''));
if ($refCodeInput !== '') {
    attach_referral_code($pdo, $userId, $refCodeInput, $deviceId, $ip);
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
], 201);

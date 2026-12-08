<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

$body = read_json_body();
$email = strtolower(trim((string)($body['email'] ?? '')));
$password = (string)($body['password'] ?? '');
$device = is_array($body['device'] ?? null) ? $body['device'] : [];

if (!$email || !$password) {
    json_response(['error' => 'Email and password are required.'], 422);
}

$pdo = get_db();
$stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || empty($user['password_hash']) || !password_verify($password, $user['password_hash'])) {
    json_response(['error' => 'Invalid email or password.'], 401);
}
if (($user['status'] ?? 'active') !== 'active') {
    json_response([
        'ok' => false,
        'banned' => true,
        'error' => 'ACCOUNT_BANNED',
        'ban_reason' => $user['ban_reason'] ?: 'Your account has been suspended by an administrator.',
        'message' => 'Your account has been banned. Contact support@colordrop.rakibalom.com.',
    ], 403);
}

$ip = get_client_ip();
$geo = detect_geo_info($pdo, $ip, (string)($device['timezone'] ?? ''));
$devInfo = detect_device_info($device);

$pdo->prepare('
    UPDATE users
    SET last_ip = ?, country_code = ?, country_name = ?, city = ?, device_platform = ?, device_model = ?, last_login_at = NOW()
    WHERE id = ?
')->execute([$ip, $geo['code'], $geo['country'], $geo['city'], $devInfo['platform'], $devInfo['model'], (int)$user['id']]);

$uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
$uStmt->execute([(int)$user['id']]);
$freshUser = $uStmt->fetch() ?: $user;
$userState = build_authoritative_user_state($pdo, $freshUser);

$token = issue_auth_token($pdo, (int)$user['id']);

json_response([
    'ok' => true,
    'token' => $token,
    'user' => $userState,
]);

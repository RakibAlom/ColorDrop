<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

$pdo = get_db();
$user = get_authenticated_user($pdo, true);
if (!$user) {
    json_response(['error' => 'Authentication required.'], 401);
}

if (($user['status'] ?? 'active') !== 'active') {
    json_response([
        'ok' => false,
        'banned' => true,
        'error' => 'ACCOUNT_BANNED',
        'ban_reason' => $user['ban_reason'] ?: 'Your account has been suspended by an administrator.',
        'message' => 'Your account has been banned. Please contact support@colordrop.rakibalom.com.',
    ], 403);
}

$state = build_authoritative_user_state($pdo, $user);

json_response([
    'ok' => true,
    'server_sync_version' => (int)$state['server_sync_version'],
    'user_state' => $state,
]);

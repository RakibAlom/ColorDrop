<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

$body = read_json_body();
$email = strtolower(trim((string)($body['email'] ?? '')));
$code = trim((string)($body['code'] ?? ''));
$newPass = (string)($body['new_password'] ?? '');

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($code) < 4 || strlen($newPass) < 6) {
    json_response(['error' => 'Valid email, reset code, and 6+ char password are required.'], 422);
}

$pdo = get_db();
$codeHash = hash('sha256', $code);
$stmt = $pdo->prepare('
    SELECT id FROM password_resets
    WHERE email = ? AND code_hash = ? AND used_at IS NULL AND expires_at > NOW()
    ORDER BY id DESC LIMIT 1
');
$stmt->execute([$email, $codeHash]);
$reset = $stmt->fetch();

if (!$reset) {
    json_response(['error' => 'Invalid or expired reset code.'], 400);
}

$pdo->beginTransaction();
try {
    $pdo->prepare('UPDATE users SET password_hash = ? WHERE email = ?')
        ->execute([password_hash($newPass, PASSWORD_DEFAULT), $email]);
    $pdo->prepare('UPDATE password_resets SET used_at = NOW() WHERE id = ?')
        ->execute([(int)$reset['id']]);
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    json_response(['error' => 'Failed to reset password.'], 500);
}

json_response(['ok' => true, 'message' => 'Password updated successfully.']);

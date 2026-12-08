<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

global $config;
$body = read_json_body();
$email = strtolower(trim((string)($body['email'] ?? '')));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_response(['error' => 'Please enter a valid email address.'], 422);
}

$pdo = get_db();
$stmt = $pdo->prepare('SELECT id, name FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();

if ($user) {
    $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $codeHash = hash('sha256', $code);
    $expires = (new DateTimeImmutable('+15 minutes'))->format('Y-m-d H:i:s');

    $pdo->prepare('INSERT INTO password_resets (email, code_hash, expires_at) VALUES (?, ?, ?)')
        ->execute([$email, $codeHash, $expires]);

    $subject = 'ColorDrop Password Reset Code';
    $message = "Hi {$user['name']},\n\nYour ColorDrop password reset code is: {$code}\nThis code expires in 15 minutes.\n\n— ColorDrop Team (colordrop.rakibalom.com)";
    $headers = 'From: ' . ($config['mail_from'] ?? 'noreply@colordrop.rakibalom.com');
    @mail($email, $subject, $message, $headers);
}

// Always return generic confirmation to prevent email enumeration
json_response([
    'ok' => true,
    'message' => 'If an account matches this email, a 6-digit reset code has been sent.',
]);

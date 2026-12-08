<?php
declare(strict_types=1);
session_start();
require_once dirname(__DIR__) . '/api/bootstrap.php';

if (empty($_SESSION['admin_user_id'])) {
    http_response_code(403);
    exit('Admin authentication required.');
}

$csrf = (string)($_GET['csrf'] ?? '');
if (empty($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $csrf)) {
    http_response_code(403);
    exit('Invalid CSRF token.');
}

$webRoot = realpath(dirname(__DIR__)) ?: dirname(__DIR__);
$apkPath = $webRoot . DIRECTORY_SEPARATOR . 'downloads' . DIRECTORY_SEPARATOR . 'ColorDrop-latest.apk';

if (!is_file($apkPath)) {
    http_response_code(404);
    exit('APK file not found in /downloads/ColorDrop-latest.apk. Upload one in Admin Panel -> App & APK.');
}

$pdo = get_db();
$cfg = get_app_config($pdo);
$ver = preg_replace('/[^a-zA-Z0-9._-]/', '', (string)($cfg['apk_version'] ?? '2.0.0')) ?: '2.0.0';
$downloadName = "ColorDrop-v{$ver}.apk";

header('Content-Type: application/vnd.android.package-archive');
header("Content-Disposition: attachment; filename=\"{$downloadName}\"");
header('Content-Length: ' . filesize($apkPath));
header('Cache-Control: no-cache, must-revalidate');
readfile($apkPath);
exit;

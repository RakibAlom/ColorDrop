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

$type = (string)($_GET['type'] ?? 'db'); // 'db' | 'files' | 'full'
$stamp = gmdate('Y-m-d_His');
$pdo = get_db();

function generate_sql_dump(PDO $pdo): string {
    $out = "-- ColorDrop MySQL Backup ({$GLOBALS['config']['db_name']})\n";
    $out .= "-- Generated UTC: " . gmdate('c') . "\n\n";
    $out .= "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n\n";

    $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    foreach ($tables as $table) {
        $safeTable = str_replace('`', '', (string)$table);
        $createRow = $pdo->query("SHOW CREATE TABLE `{$safeTable}`")->fetch(PDO::FETCH_NUM);
        if (!$createRow) continue;
        $out .= "DROP TABLE IF EXISTS `{$safeTable}`;\n";
        $out .= $createRow[1] . ";\n\n";

        $rows = $pdo->query("SELECT * FROM `{$safeTable}`")->fetchAll(PDO::FETCH_ASSOC);
        if ($rows) {
            $cols = '`' . implode('`, `', array_keys($rows[0])) . '`';
            foreach (array_chunk($rows, 100) as $chunk) {
                $valStrings = [];
                foreach ($chunk as $row) {
                    $vals = [];
                    foreach ($row as $v) {
                        $vals[] = $v === null ? 'NULL' : $pdo->quote((string)$v);
                    }
                    $valStrings[] = '(' . implode(', ', $vals) . ')';
                }
                $out .= "INSERT INTO `{$safeTable}` ({$cols}) VALUES\n" . implode(",\n", $valStrings) . ";\n";
            }
            $out .= "\n";
        }
    }
    $out .= "SET FOREIGN_KEY_CHECKS = 1;\n";
    return $out;
}

if ($type === 'db') {
    $sql = generate_sql_dump($pdo);
    $filename = "colordrop_db_{$stamp}.sql";
    header('Content-Type: application/sql; charset=utf-8');
    header("Content-Disposition: attachment; filename=\"{$filename}\"");
    header('Content-Length: ' . strlen($sql));
    echo $sql;
    exit;
}

if (!class_exists('ZipArchive')) {
    http_response_code(500);
    exit('PHP ZipArchive extension is not enabled on this server.');
}

$webRoot = realpath(dirname(__DIR__)) ?: dirname(__DIR__);
$tmpZip = tempnam(sys_get_temp_dir(), 'cd_bak_');
$zip = new ZipArchive();
if ($zip->open($tmpZip, ZipArchive::OVERWRITE) !== true) {
    http_response_code(500);
    exit('Unable to create temporary backup archive.');
}

if ($type === 'full') {
    $zip->addFromString("database/colordrop_db_{$stamp}.sql", generate_sql_dump($pdo));
}

if ($type === 'files' || $type === 'full') {
    $it = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($webRoot, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::LEAVES_ONLY
    );
    foreach ($it as $file) {
        if (!$file->isFile()) continue;
        $fullPath = $file->getRealPath();
        if (!$fullPath) continue;
        $rel = ltrim(str_replace([$webRoot, '\\'], ['', '/'], $fullPath), '/');
        if (str_starts_with($rel, '.git/') || str_starts_with($rel, 'backups/')) continue;
        $zip->addFile($fullPath, ($type === 'full' ? 'files/' : '') . $rel);
    }
}

$zip->close();
$filename = $type === 'full' ? "colordrop_full_backup_{$stamp}.zip" : "colordrop_files_{$stamp}.zip";
header('Content-Type: application/zip');
header("Content-Disposition: attachment; filename=\"{$filename}\"");
header('Content-Length: ' . filesize($tmpZip));
readfile($tmpZip);
@unlink($tmpZip);
exit;

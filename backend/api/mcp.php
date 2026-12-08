<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
send_cors_headers();

/**
 * ColorDrop Remote MCP Server (JSON-RPC 2.0 Streamable HTTP)
 * Endpoint: https://colordrop.rakibalom.com/api/mcp.php
 * Compatible with: Claude Code, OpenAI Codex, Antigravity, and Custom MCP clients.
 */

$pdo = get_db();
$cfg = get_app_config($pdo);
$ip = get_client_ip();

function mcp_log(PDO $pdo, string $tool, string $ip, string $status, string $summary): void {
    try {
        $stmt = $pdo->prepare('INSERT INTO mcp_audit_logs (tool_name, ip_address, status, summary) VALUES (?, ?, ?, ?)');
        $stmt->execute([substr($tool, 0, 64), $ip, $status, substr($summary, 0, 250)]);
    } catch (Throwable $e) {
        // Never fail MCP response if audit log write fails
    }
}

function mcp_error($id, int $code, string $message, int $httpStatus = 200): void {
    json_response([
        'jsonrpc' => '2.0',
        'id'      => $id,
        'error'   => ['code' => $code, 'message' => $message],
    ], $httpStatus);
}

function mcp_result($id, array $result): void {
    json_response([
        'jsonrpc' => '2.0',
        'id'      => $id,
        'result'  => $result,
    ], 200);
}

function mcp_tool_ok($id, $data): void {
    mcp_result($id, [
        'content' => [[
            'type' => 'text',
            'text' => is_string($data) ? $data : json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]],
        'isError' => false,
    ]);
}

function mcp_tool_err($id, string $msg): void {
    mcp_result($id, [
        'content' => [['type' => 'text', 'text' => $msg]],
        'isError' => true,
    ]);
}

// 1. Check MCP Enabled
if (($cfg['mcp_enabled'] ?? '1') !== '1') {
    mcp_log($pdo, 'auth', $ip, 'denied', 'MCP endpoint is disabled in Admin Panel');
    mcp_error(null, -32001, 'MCP Server is currently disabled in ColorDrop Admin Panel.', 403);
}

// 2. Check IP Whitelist (comma or newline separated IPs; empty = allow all)
$wlRaw = trim((string)($cfg['mcp_ip_whitelist'] ?? ''));
if ($wlRaw !== '') {
    $allowed = array_filter(array_map('trim', preg_split('/[\s,]+/', $wlRaw) ?: []));
    if (!in_array($ip, $allowed, true)) {
        mcp_log($pdo, 'auth', $ip, 'denied', 'IP not in whitelist');
        mcp_error(null, -32002, "Access denied: IP {$ip} is not whitelisted.", 403);
    }
}

// 3. Validate Bearer / X-API-Key
$expectedKey = trim((string)($cfg['mcp_api_key'] ?? ''));
$providedKey = '';
$authHdr = get_authorization_header();
if (preg_match('/Bearer\s+(.+)$/i', $authHdr, $m)) {
    $providedKey = trim($m[1]);
} elseif (!empty($_SERVER['HTTP_X_API_KEY'])) {
    $providedKey = trim((string)$_SERVER['HTTP_X_API_KEY']);
}

if ($expectedKey === '' || $providedKey === '' || !hash_equals($expectedKey, $providedKey)) {
    mcp_log($pdo, 'auth', $ip, 'denied', 'Invalid or missing MCP API key');
    mcp_error(null, -32003, 'Unauthorized: Invalid MCP API Key.', 401);
}

$isFullMode = ($cfg['mcp_mode'] ?? 'full') === 'full';
$webRoot = realpath(dirname(__DIR__)) ?: dirname(__DIR__);

function safe_site_path(string $webRoot, string $relPath): ?string {
    $clean = ltrim(str_replace(['\\', "\0"], ['/', ''], $relPath), '/');
    if (str_contains($clean, '..')) return null;
    $full = $webRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $clean);
    $parent = dirname($full);
    if (!is_dir($parent)) return $full;
    $realParent = realpath($parent);
    if ($realParent === false || !str_starts_with($realParent, $webRoot)) return null;
    return $full;
}

$req = read_json_body();
$id = $req['id'] ?? null;
$method = (string)($req['method'] ?? '');
$params = is_array($req['params'] ?? null) ? $req['params'] : [];

if ($method === 'initialize') {
    mcp_result($id, [
        'protocolVersion' => '2025-03-26',
        'capabilities'    => ['tools' => (object)[]],
        'serverInfo'      => ['name' => 'colordrop-live-mcp', 'version' => '2.0.0'],
    ]);
}

if ($method === 'notifications/initialized' || $method === 'ping') {
    mcp_result($id, ['ok' => true]);
}

$toolSchemas = [
    [
        'name' => 'health_check',
        'description' => 'Check server PHP version, MySQL connection, disk space, table count, and maintenance status.',
        'inputSchema' => ['type' => 'object', 'properties' => (object)[]],
    ],
    [
        'name' => 'db_tables',
        'description' => 'List all tables and approximate row counts in u146850148_colordrop.',
        'inputSchema' => ['type' => 'object', 'properties' => (object)[]],
    ],
    [
        'name' => 'db_query',
        'description' => 'Run a read-only SELECT/SHOW/DESCRIBE SQL query on the MySQL database.',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'sql' => ['type' => 'string', 'description' => 'SELECT SQL query'],
                'params' => ['type' => 'array', 'items' => ['type' => 'string'], 'description' => 'Optional positional params'],
            ],
            'required' => ['sql'],
        ],
    ],
    [
        'name' => 'db_execute',
        'description' => 'Execute an INSERT, UPDATE, or DELETE statement with positional parameters (requires Full mode).',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'sql' => ['type' => 'string', 'description' => 'INSERT, UPDATE, or DELETE SQL query'],
                'params' => ['type' => 'array', 'items' => ['type' => 'string'], 'description' => 'Optional positional params'],
            ],
            'required' => ['sql'],
        ],
    ],
    [
        'name' => 'db_migrate',
        'description' => 'Execute a DDL/migration SQL batch (CREATE TABLE, ALTER TABLE, CREATE INDEX, etc.) dynamically (requires Full mode).',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'sql' => ['type' => 'string', 'description' => 'SQL migration statement(s)'],
            ],
            'required' => ['sql'],
        ],
    ],
    [
        'name' => 'file_list',
        'description' => 'List files and directories relative to the website root.',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'path' => ['type' => 'string', 'description' => 'Relative directory path (empty for root)'],
            ],
        ],
    ],
    [
        'name' => 'file_read',
        'description' => 'Read a text/code file from the website root (config.php is protected).',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'path' => ['type' => 'string', 'description' => 'Relative file path'],
            ],
            'required' => ['path'],
        ],
    ],
    [
        'name' => 'file_write',
        'description' => 'Create or overwrite a file in the website root for dynamic updates/deploys (requires Full mode).',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'path' => ['type' => 'string', 'description' => 'Relative file path'],
                'content' => ['type' => 'string', 'description' => 'Full UTF-8 file content'],
            ],
            'required' => ['path', 'content'],
        ],
    ],
    [
        'name' => 'file_delete',
        'description' => 'Delete a file in the website root (requires Full mode; core config/api files protected).',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'path' => ['type' => 'string', 'description' => 'Relative file path'],
            ],
            'required' => ['path'],
        ],
    ],
    [
        'name' => 'config_get',
        'description' => 'Read all non-secret live game & AdMob settings from app_config.',
        'inputSchema' => ['type' => 'object', 'properties' => (object)[]],
    ],
    [
        'name' => 'config_set',
        'description' => 'Update a live app_config setting (AdMob IDs, Web AdSense, maintenance_mode, force_interstitial_levels).',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'key' => ['type' => 'string'],
                'value' => ['type' => 'string'],
            ],
            'required' => ['key', 'value'],
        ],
    ],
    [
        'name' => 'users_list',
        'description' => 'Search or list registered players with levels, coins, country, IP, and ad views.',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'search' => ['type' => 'string'],
                'limit' => ['type' => 'integer'],
            ],
        ],
    ],
    [
        'name' => 'user_update',
        'description' => 'Update a player coins, unlocked_level, or status (active/banned) (requires Full mode).',
        'inputSchema' => [
            'type' => 'object',
            'properties' => [
                'user_id' => ['type' => 'integer'],
                'coins' => ['type' => 'integer'],
                'unlocked_level' => ['type' => 'integer'],
                'status' => ['type' => 'string'],
            ],
            'required' => ['user_id'],
        ],
    ],
    [
        'name' => 'analytics_summary',
        'description' => 'Get live KPIs: installs, registered users, DAU, ad views by type, top countries, and devices.',
        'inputSchema' => ['type' => 'object', 'properties' => (object)[]],
    ],
];

if ($method === 'tools/list') {
    mcp_result($id, ['tools' => $toolSchemas]);
}

if ($method !== 'tools/call') {
    mcp_error($id, -32601, "Method not found: {$method}");
}

$toolName = (string)($params['name'] ?? '');
$args = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];

try {
    switch ($toolName) {
        case 'health_check':
            $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
            $res = [
                'status'           => 'ok',
                'php_version'      => PHP_VERSION,
                'mysql_version'    => $pdo->query('SELECT VERSION()')->fetchColumn(),
                'tables_count'     => count($tables),
                'mcp_mode'         => $cfg['mcp_mode'] ?? 'full',
                'maintenance_mode' => ($cfg['maintenance_mode'] ?? '0') === '1',
                'disk_free_mb'     => round((float)@disk_free_space($webRoot) / 1048576, 1),
            ];
            mcp_log($pdo, $toolName, $ip, 'ok', 'Health check');
            mcp_tool_ok($id, $res);

        case 'db_tables':
            $stmt = $pdo->query('SELECT TABLE_NAME, TABLE_ROWS, ROUND((DATA_LENGTH + INDEX_LENGTH)/1024, 1) AS size_kb FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME');
            $rows = $stmt->fetchAll();
            mcp_log($pdo, $toolName, $ip, 'ok', count($rows) . ' tables');
            mcp_tool_ok($id, $rows);

        case 'db_query':
            $sql = trim((string)($args['sql'] ?? ''));
            if (!preg_match('/^(SELECT|SHOW|DESCRIBE|EXPLAIN)\b/i', $sql)) {
                mcp_tool_err($id, 'db_query only allows SELECT, SHOW, DESCRIBE, or EXPLAIN.');
            }
            $qParams = is_array($args['params'] ?? null) ? $args['params'] : [];
            $stmt = $pdo->prepare($sql);
            $stmt->execute($qParams);
            $rows = $stmt->fetchAll();
            mcp_log($pdo, $toolName, $ip, 'ok', 'Returned ' . count($rows) . ' rows');
            mcp_tool_ok($id, ['row_count' => count($rows), 'rows' => array_slice($rows, 0, 200)]);

        case 'db_execute':
            if (!$isFullMode) {
                mcp_log($pdo, $toolName, $ip, 'denied', 'Read-only mode');
                mcp_tool_err($id, 'MCP is in Read-Only mode. Switch to Full Mode in Admin Panel.');
            }
            $sql = trim((string)($args['sql'] ?? ''));
            if (!preg_match('/^(INSERT|UPDATE|DELETE|REPLACE)\b/i', $sql)) {
                mcp_tool_err($id, 'db_execute only allows INSERT, UPDATE, DELETE, or REPLACE.');
            }
            $qParams = is_array($args['params'] ?? null) ? $args['params'] : [];
            $stmt = $pdo->prepare($sql);
            $stmt->execute($qParams);
            $affected = $stmt->rowCount();
            mcp_log($pdo, $toolName, $ip, 'ok', "Affected {$affected} rows");
            mcp_tool_ok($id, ['ok' => true, 'affected_rows' => $affected, 'last_insert_id' => $pdo->lastInsertId()]);

        case 'db_migrate':
            if (!$isFullMode) {
                mcp_log($pdo, $toolName, $ip, 'denied', 'Read-only mode');
                mcp_tool_err($id, 'MCP is in Read-Only mode. Switch to Full Mode in Admin Panel.');
            }
            $sql = trim((string)($args['sql'] ?? ''));
            if ($sql === '' || preg_match('/\bDROP\s+DATABASE\b/i', $sql)) {
                mcp_tool_err($id, 'Invalid or forbidden migration SQL.');
            }
            $pdo->exec($sql);
            mcp_log($pdo, $toolName, $ip, 'ok', 'Executed migration SQL (' . strlen($sql) . ' bytes)');
            mcp_tool_ok($id, ['ok' => true, 'message' => 'Migration executed successfully.']);

        case 'file_list':
            $rel = trim((string)($args['path'] ?? ''));
            $target = $rel === '' ? $webRoot : safe_site_path($webRoot, $rel);
            if (!$target || !is_dir($target)) {
                mcp_tool_err($id, 'Directory not found or outside web root.');
            }
            $entries = [];
            foreach (scandir($target) ?: [] as $f) {
                if ($f === '.' || $f === '..') continue;
                $fp = $target . DIRECTORY_SEPARATOR . $f;
                $entries[] = [
                    'name' => $f,
                    'type' => is_dir($fp) ? 'dir' : 'file',
                    'size' => is_file($fp) ? filesize($fp) : 0,
                ];
            }
            mcp_log($pdo, $toolName, $ip, 'ok', 'Listed ' . ($rel ?: '/'));
            mcp_tool_ok($id, $entries);

        case 'file_read':
            $rel = trim((string)($args['path'] ?? ''));
            if (preg_match('/config\.php$/i', $rel)) {
                mcp_tool_err($id, 'Reading config.php is restricted for credential safety.');
            }
            $target = safe_site_path($webRoot, $rel);
            if (!$target || !is_file($target)) {
                mcp_tool_err($id, 'File not found.');
            }
            $content = file_get_contents($target);
            mcp_log($pdo, $toolName, $ip, 'ok', 'Read ' . $rel);
            mcp_tool_ok($id, ['path' => $rel, 'size' => strlen((string)$content), 'content' => substr((string)$content, 0, 120000)]);

        case 'file_write':
            if (!$isFullMode) {
                mcp_log($pdo, $toolName, $ip, 'denied', 'Read-only mode');
                mcp_tool_err($id, 'MCP is in Read-Only mode.');
            }
            $rel = trim((string)($args['path'] ?? ''));
            $content = (string)($args['content'] ?? '');
            if ($rel === '' || preg_match('/config\.php$/i', $rel)) {
                mcp_tool_err($id, 'Cannot overwrite protected config.php via MCP.');
            }
            $target = safe_site_path($webRoot, $rel);
            if (!$target) {
                mcp_tool_err($id, 'Invalid target path.');
            }
            $dir = dirname($target);
            if (!is_dir($dir)) mkdir($dir, 0755, true);
            file_put_contents($target, $content);
            mcp_log($pdo, $toolName, $ip, 'ok', 'Wrote ' . $rel . ' (' . strlen($content) . ' bytes)');
            mcp_tool_ok($id, ['ok' => true, 'path' => $rel, 'bytes' => strlen($content)]);

        case 'file_delete':
            if (!$isFullMode) {
                mcp_log($pdo, $toolName, $ip, 'denied', 'Read-only mode');
                mcp_tool_err($id, 'MCP is in Read-Only mode.');
            }
            $rel = trim((string)($args['path'] ?? ''));
            if (preg_match('/(config\.php|mcp\.php|bootstrap\.php)$/i', $rel)) {
                mcp_tool_err($id, 'Protected core file cannot be deleted.');
            }
            $target = safe_site_path($webRoot, $rel);
            if (!$target || !is_file($target)) {
                mcp_tool_err($id, 'File not found.');
            }
            unlink($target);
            mcp_log($pdo, $toolName, $ip, 'ok', 'Deleted ' . $rel);
            mcp_tool_ok($id, ['ok' => true, 'deleted' => $rel]);

        case 'config_get':
            $safe = $cfg;
            unset($safe['mcp_api_key']);
            mcp_log($pdo, $toolName, $ip, 'ok', 'Read app_config');
            mcp_tool_ok($id, $safe);

        case 'config_set':
            if (!$isFullMode) {
                mcp_log($pdo, $toolName, $ip, 'denied', 'Read-only mode');
                mcp_tool_err($id, 'MCP is in Read-Only mode.');
            }
            $k = preg_replace('/[^a-z0-9_]/i', '', (string)($args['key'] ?? ''));
            $v = (string)($args['value'] ?? '');
            if ($k === '' || $k === 'mcp_api_key') {
                mcp_tool_err($id, 'Invalid or protected config key.');
            }
            $pdo->prepare('INSERT INTO app_config (config_key, config_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)')
                ->execute([$k, $v]);
            mcp_log($pdo, $toolName, $ip, 'ok', "Set {$k}");
            mcp_tool_ok($id, ['ok' => true, 'key' => $k, 'value' => $v]);

        case 'users_list':
            $search = trim((string)($args['search'] ?? ''));
            $lim = min(100, max(1, (int)($args['limit'] ?? 25)));
            if ($search !== '') {
                $stmt = $pdo->prepare("SELECT u.id, u.name, u.email, u.provider, u.country_code, u.device_platform, u.last_ip, u.status, g.unlocked_level, g.coins, g.stars, g.play_seconds FROM users u LEFT JOIN game_saves g ON g.user_id = u.id WHERE u.name LIKE ? OR u.email LIKE ? ORDER BY u.id DESC LIMIT {$lim}");
                $stmt->execute(["%{$search}%", "%{$search}%"]);
                $rows = $stmt->fetchAll();
            } else {
                $rows = $pdo->query("SELECT u.id, u.name, u.email, u.provider, u.country_code, u.device_platform, u.last_ip, u.status, g.unlocked_level, g.coins, g.stars, g.play_seconds FROM users u LEFT JOIN game_saves g ON g.user_id = u.id ORDER BY u.id DESC LIMIT {$lim}")->fetchAll();
            }
            mcp_log($pdo, $toolName, $ip, 'ok', 'Listed ' . count($rows) . ' users');
            mcp_tool_ok($id, $rows);

        case 'user_update':
            if (!$isFullMode) {
                mcp_log($pdo, $toolName, $ip, 'denied', 'Read-only mode');
                mcp_tool_err($id, 'MCP is in Read-Only mode.');
            }
            $uid = (int)($args['user_id'] ?? 0);
            if ($uid <= 0) mcp_tool_err($id, 'Valid user_id required.');
            if (isset($args['coins'])) {
                $pdo->prepare('UPDATE game_saves SET coins = ? WHERE user_id = ?')->execute([max(0, (int)$args['coins']), $uid]);
            }
            if (isset($args['unlocked_level'])) {
                $pdo->prepare('UPDATE game_saves SET unlocked_level = ? WHERE user_id = ?')->execute([max(1, (int)$args['unlocked_level']), $uid]);
            }
            if (isset($args['status']) && in_array($args['status'], ['active', 'banned'], true)) {
                $pdo->prepare('UPDATE users SET status = ? WHERE id = ? AND role != "admin"')->execute([$args['status'], $uid]);
            }
            mcp_log($pdo, $toolName, $ip, 'ok', "Updated user #{$uid}");
            mcp_tool_ok($id, ['ok' => true, 'user_id' => $uid]);

        case 'analytics_summary':
            $summary = [
                'total_installs' => (int)$pdo->query('SELECT COUNT(*) FROM analytics_installs')->fetchColumn(),
                'registered_users' => (int)$pdo->query('SELECT COUNT(*) FROM users WHERE role = "player"')->fetchColumn(),
                'dau_24h' => (int)$pdo->query('SELECT COUNT(*) FROM analytics_installs WHERE last_seen_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)')->fetchColumn(),
                'levels_passed' => (int)$pdo->query('SELECT COALESCE(SUM(levels_solved), 0) FROM game_saves')->fetchColumn(),
                'ad_views' => $pdo->query('SELECT ad_type, COUNT(*) AS cnt FROM analytics_events WHERE event_type = "ad_view" GROUP BY ad_type')->fetchAll(),
                'top_countries' => $pdo->query('SELECT country_code, COUNT(*) AS cnt FROM analytics_installs GROUP BY country_code ORDER BY cnt DESC LIMIT 10')->fetchAll(),
                'top_platforms' => $pdo->query('SELECT platform, COUNT(*) AS cnt FROM analytics_installs GROUP BY platform ORDER BY cnt DESC')->fetchAll(),
            ];
            mcp_log($pdo, $toolName, $ip, 'ok', 'Fetched analytics summary');
            mcp_tool_ok($id, $summary);

        default:
            mcp_tool_err($id, "Unknown MCP tool: {$toolName}");
    }
} catch (Throwable $e) {
    mcp_log($pdo, $toolName, $ip, 'error', $e->getMessage());
    mcp_tool_err($id, 'MCP Tool Error: ' . $e->getMessage());
}

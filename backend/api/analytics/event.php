<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

$pdo = get_db();
$user = get_authenticated_user($pdo, true);
$userId = $user ? (int)$user['id'] : null;

$body = read_json_body();
$deviceId = substr(trim((string)($body['device_id'] ?? '')), 0, 80);
$eventType = preg_replace('/[^a-z0-9_]/i', '', (string)($body['event_type'] ?? 'session_start'));
$levelNum = max(1, (int)($body['level'] ?? 1));
$payload = is_array($body['payload'] ?? null) ? $body['payload'] : [];
$device = is_array($body['device'] ?? null) ? $body['device'] : [];

if (!$deviceId) {
    json_response(['error' => 'device_id required'], 422);
}

// Ignore automated bots/crawlers & Super Admin QA traffic so Executive Overview shows real players only!
$uaRaw = (string)($device['userAgent'] ?? $_SERVER['HTTP_USER_AGENT'] ?? '');
if (preg_match('/bot|crawl|spider|slurp|mediapartners|headless|lighthouse|pingdom|uptime|curl|wget|python-requests|facebookexternalhit|preview/i', $uaRaw)) {
    json_response(['ok' => true, 'ignored' => 'bot']);
}
if ($user && ($user['role'] ?? 'player') === 'admin') {
    json_response(['ok' => true, 'ignored' => 'admin']);
}

$ip = get_client_ip();
$geo = detect_geo_info($pdo, $ip, (string)($device['timezone'] ?? ''));
$devInfo = detect_device_info($device);
$screen = substr((string)($device['screen'] ?? ''), 0, 32);
$lang = substr((string)($device['language'] ?? 'en'), 0, 24);
$version = substr((string)($payload['version'] ?? '3.0.0'), 0, 24);

$incSession = $eventType === 'session_start' ? 1 : 0;
$inst = $pdo->prepare('
    INSERT INTO analytics_installs
      (device_id, user_id, ip_address, country_code, country_name, city, platform, device_model, screen_size, language, app_version, session_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    ON DUPLICATE KEY UPDATE
      user_id = COALESCE(VALUES(user_id), user_id),
      ip_address = VALUES(ip_address),
      country_code = VALUES(country_code),
      country_name = VALUES(country_name),
      city = VALUES(city),
      platform = VALUES(platform),
      device_model = VALUES(device_model),
      session_count = session_count + ?
');
$inst->execute([
    $deviceId,
    $userId,
    $ip,
    $geo['code'],
    $geo['country'],
    $geo['city'],
    $devInfo['platform'],
    $devInfo['model'],
    $screen,
    $lang,
    $version,
    $incSession,
]);

$adType = isset($payload['ad_type']) ? substr((string)$payload['ad_type'], 0, 24) : null;
$adPlacement = isset($payload['placement']) ? substr((string)$payload['placement'], 0, 64) : null;

$ev = $pdo->prepare('
    INSERT INTO analytics_events
      (user_id, device_id, event_type, level_num, ad_type, ad_placement, ip_address, country_code, platform, payload_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
');
$ev->execute([
    $userId,
    $deviceId,
    $eventType,
    $levelNum,
    $adType,
    $adPlacement,
    $ip,
    $geo['code'],
    $devInfo['platform'],
    json_encode($payload, JSON_UNESCAPED_UNICODE),
]);

json_response([
    'ok' => true,
    'country' => $geo['code'],
    'platform' => $devInfo['platform'],
]);

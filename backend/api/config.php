<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
send_cors_headers();
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');

try {
    $pdo = get_db();
    $cfg = get_app_config($pdo);
    $savedGoogleId = trim((string)($cfg['google_client_id'] ?? ''));
    if ($savedGoogleId === '') {
        $savedGoogleId = trim((string)($GLOBALS['config']['google_client_id'] ?? ''));
    }
    json_response([
        'ok' => true,
        'maintenance_mode'          => ($cfg['maintenance_mode'] ?? '0') === '1',
        'maintenance_message'       => $cfg['maintenance_message'] ?? 'Scheduled maintenance in progress.',
        'force_interstitial_levels' => max(1, (int)($cfg['force_interstitial_levels'] ?? 3)),
        'web_ads_enabled'           => ($cfg['web_ads_enabled'] ?? '1') === '1',
        'web_adsense_client'        => $cfg['web_adsense_client'] ?? '',
        'web_adsense_banner_slot'   => $cfg['web_adsense_banner_slot'] ?? '',
        'gpay_enabled'              => ($cfg['gpay_enabled'] ?? '1') === '1',
        'gpay_environment'          => ($cfg['gpay_environment'] ?? 'TEST') === 'PRODUCTION' ? 'PRODUCTION' : 'TEST',
        'gpay_merchant_id'          => $cfg['gpay_merchant_id'] ?? '',
        'gpay_merchant_name'        => $cfg['gpay_merchant_name'] ?? 'ColorDrop Studio',
        'gpay_gateway_name'         => $cfg['gpay_gateway_name'] ?? '',
        'gpay_gateway_merchant_id'  => $cfg['gpay_gateway_merchant_id'] ?? '',
        'google_login_enabled'      => ($cfg['google_login_enabled'] ?? '1') === '1',
        'google_client_id'          => $savedGoogleId,
        'apk_version'               => $cfg['apk_version'] ?? '3.1.0',
    ]);
} catch (Throwable $e) {
    json_response(['ok' => false, 'error' => 'Config unavailable'], 500);
}

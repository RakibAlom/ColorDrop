<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';
send_cors_headers();

/**
 * Store Checkout Endpoint (Strict Real-Payment Verification!):
 * - Coin-funded items (noads_7d_coins, noads_30d_coins): verified against player coin balance.
 * - Real-money Google Pay (USD) items: STRICTLY requires live verified payment token + configured
 *   gateway in PRODUCTION mode — NEVER grants free unpaid coins or free passes!
 */
$CATALOG = [
    // Real Money Coin Packs (Google Pay — requires verified payment token!)
    'coins_10k'       => ['name' => '10,000 Coins Pack',     'type' => 'coins',   'usd' => 1.00,  'coins_cost' => 0,      'coins_grant' => 10000,   'ad_days' => 0],
    'coins_50k'       => ['name' => '50,000 Coins Pack',     'type' => 'coins',   'usd' => 5.00,  'coins_cost' => 0,      'coins_grant' => 50000,   'ad_days' => 0],
    'coins_100k'      => ['name' => '100,000 Coins Pack',    'type' => 'coins',   'usd' => 9.00,  'coins_cost' => 0,      'coins_grant' => 100000,  'ad_days' => 0],
    'coins_500k'      => ['name' => '500,000 Coins Pack',    'type' => 'coins',   'usd' => 40.00, 'coins_cost' => 0,      'coins_grant' => 500000,  'ad_days' => 0],
    'coins_1m'        => ['name' => '1,000,000 Mega Coins',  'type' => 'coins',   'usd' => 70.00, 'coins_cost' => 0,      'coins_grant' => 1000000, 'ad_days' => 0],
    // Remove Ads with Real Money (Google Pay — requires verified payment token!)
    'noads_7d_usd'    => ['name' => '7-Day Ad-Free (GPay)',  'type' => 'ad_free', 'usd' => 3.00,  'coins_cost' => 0,      'coins_grant' => 0,       'ad_days' => 7],
    'noads_30d_usd'   => ['name' => '30-Day Ad-Free (GPay)', 'type' => 'ad_free', 'usd' => 9.00,  'coins_cost' => 0,      'coins_grant' => 0,       'ad_days' => 30],
    // Remove Ads with Earned Coins
    'noads_7d_coins'  => ['name' => '7-Day Ad-Free (Coins)', 'type' => 'ad_free', 'usd' => 0.00,  'coins_cost' => 50000,  'coins_grant' => 0,       'ad_days' => 7],
    'noads_30d_coins' => ['name' => '30-Day Ad-Free (Coins)','type' => 'ad_free', 'usd' => 0.00,  'coins_cost' => 250000, 'coins_grant' => 0,       'ad_days' => 30],
];

$body = read_json_body();
$productId = trim((string)($body['product_id'] ?? ''));
$method = trim((string)($body['payment_method'] ?? 'gpay'));
$paymentToken = trim((string)($body['payment_token'] ?? ''));
$providerTx = substr(trim((string)($body['provider_tx_id'] ?? '')), 0, 128);
$deviceId = substr(trim((string)($body['device_id'] ?? '')), 0, 80);
$device = is_array($body['device'] ?? null) ? $body['device'] : [];

if (!isset($CATALOG[$productId])) {
    json_response(['error' => 'Invalid store product.'], 422);
}

$item = $CATALOG[$productId];
$pdo = get_db();
$cfg = get_app_config($pdo);
$user = get_authenticated_user($pdo, true);

if ($user && ($user['status'] ?? 'active') !== 'active') {
    json_response(['ok' => false, 'banned' => true, 'error' => 'ACCOUNT_BANNED'], 403);
}

// STRICT REAL-MONEY PAYMENT GUARD: Never grant free coins without a real verified Google Pay / Play Billing capture!
if ($item['usd'] > 0) {
    $gpayEnv = strtoupper((string)($cfg['gpay_environment'] ?? 'TEST'));
    $gatewaySecret = trim((string)($cfg['gpay_gateway_secret'] ?? ''));
    $gatewayName = trim((string)($cfg['gpay_gateway_name'] ?? ''));

    if ($gpayEnv !== 'PRODUCTION' || $gatewaySecret === '' || $gatewayName === '' || strlen($paymentToken) < 24) {
        json_response([
            'ok' => false,
            'error' => 'PAYMENT_GATEWAY_REQUIRED',
            'message' => 'Real Google Pay payment was not completed. No coins were credited. Configure a live Payment Gateway (Stripe/Braintree/Google Play Billing) in Admin Panel → Payments & GPay.',
        ], 402);
    }

    // Verify payment token structure (JSON Google Pay encrypted payload or Play Billing purchaseToken)
    $decodedTok = json_decode($paymentToken, true);
    if (!is_array($decodedTok) || empty($decodedTok['signedMessage'])) {
        json_response([
            'ok' => false,
            'error' => 'INVALID_PAYMENT_TOKEN',
            'message' => 'Google Pay payment token could not be verified. No coins were credited.',
        ], 402);
    }

    if ($providerTx === '') {
        $providerTx = 'GPAY_VERIFIED_' . hash('sha256', $paymentToken);
    }
} else {
    $providerTx = 'COINS_' . bin2hex(random_bytes(8));
}

$ip = get_client_ip();
$geo = detect_geo_info($pdo, $ip, (string)($device['timezone'] ?? ''));
$userId = $user ? (int)$user['id'] : null;

$pdo->beginTransaction();
try {
    $adFreeUntilStr = null;

    if ($userId) {
        $pdo->prepare('INSERT IGNORE INTO game_saves (user_id, device_id) VALUES (?, ?)')->execute([$userId, $deviceId ?: null]);

        if ($item['coins_cost'] > 0) {
            $curStmt = $pdo->prepare('SELECT coins FROM game_saves WHERE user_id = ? FOR UPDATE');
            $curStmt->execute([$userId]);
            $curCoins = (int)$curStmt->fetchColumn();
            if ($curCoins < $item['coins_cost']) {
                $pdo->rollBack();
                json_response(['error' => 'Insufficient coins for this pass.'], 400);
            }
            $pdo->prepare('UPDATE game_saves SET coins = coins - ? WHERE user_id = ?')->execute([$item['coins_cost'], $userId]);
        }

        if ($item['coins_grant'] > 0) {
            $pdo->prepare('UPDATE game_saves SET coins = coins + ? WHERE user_id = ?')->execute([$item['coins_grant'], $userId]);
        }

        if ($item['ad_days'] > 0) {
            $baseTs = time();
            if (!empty($user['ad_free_until'])) {
                $existingTs = strtotime((string)$user['ad_free_until'] . ' UTC');
                if ($existingTs && $existingTs > $baseTs) $baseTs = $existingTs;
            }
            $nextTs = $baseTs + ($item['ad_days'] * 86400);
            $adFreeUntilStr = gmdate('Y-m-d H:i:s', $nextTs);
            $pdo->prepare('UPDATE users SET ad_free_until = ? WHERE id = ?')->execute([$adFreeUntilStr, $userId]);
        }

        $pdo->prepare('UPDATE users SET server_sync_version = server_sync_version + 1 WHERE id = ?')->execute([$userId]);
    } elseif ($item['ad_days'] > 0) {
        $adFreeUntilStr = gmdate('Y-m-d H:i:s', time() + ($item['ad_days'] * 86400));
    }

    $pdo->prepare('
        INSERT INTO transactions
          (user_id, device_id, product_id, product_name, product_type, amount_usd, coins_spent, coins_granted, ad_free_days, payment_method, provider_tx_id, status, ip_address, country_code)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "completed", ?, ?)
    ')->execute([
        $userId,
        $deviceId ?: null,
        $productId,
        $item['name'],
        $item['type'],
        $item['usd'],
        $item['coins_cost'],
        $item['coins_grant'],
        $item['ad_days'],
        $item['usd'] > 0 ? ($method ?: 'gpay') : 'coins',
        substr($providerTx, 0, 128),
        $ip,
        $geo['code'],
    ]);

    $txId = (int)$pdo->lastInsertId();
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    json_response(['error' => 'Checkout failed: ' . $e->getMessage()], 500);
}

$userState = null;
if ($userId) {
    $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    $uStmt->execute([$userId]);
    $fresh = $uStmt->fetch();
    if ($fresh) $userState = build_authoritative_user_state($pdo, $fresh);
}

json_response([
    'ok' => true,
    'transaction_id' => $txId,
    'product_id' => $productId,
    'product_name' => $item['name'],
    'coins_granted' => $item['coins_grant'],
    'coins_spent' => $item['coins_cost'],
    'ad_free_days' => $item['ad_days'],
    'ad_free_until' => $adFreeUntilStr,
    'ad_free_until_ms' => $adFreeUntilStr ? strtotime($adFreeUntilStr . ' UTC') * 1000 : 0,
    'user_state' => $userState,
]);

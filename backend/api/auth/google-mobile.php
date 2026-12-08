<?php
declare(strict_types=1);
require_once dirname(__DIR__) . '/bootstrap.php';

global $config;
$pdo = get_db();
$cfg = get_app_config($pdo);

// Clean expired relay sessions opportunistically
try {
    $pdo->exec('DELETE FROM mobile_auth_sessions WHERE expires_at < NOW()');
} catch (Throwable $e) {}

$action = trim((string)($_GET['action'] ?? $_POST['action'] ?? 'start'));
$sessionKey = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($_GET['session'] ?? $_POST['session'] ?? ''));

// 1. Poll endpoint called by the Android APK
if ($action === 'poll') {
    send_cors_headers();
    if (strlen($sessionKey) < 16) {
        json_response(['ok' => false, 'status' => 'invalid', 'error' => 'Invalid session key.'], 400);
    }
    $st = $pdo->prepare('SELECT status, payload_json FROM mobile_auth_sessions WHERE session_key = ? AND expires_at > NOW() LIMIT 1');
    $st->execute([$sessionKey]);
    $row = $st->fetch();
    if (!$row) {
        json_response(['ok' => true, 'status' => 'pending']);
    }
    if ($row['status'] === 'pending') {
        json_response(['ok' => true, 'status' => 'pending']);
    }

    // Consume single-use completed/banned/error payload immediately
    $pdo->prepare('DELETE FROM mobile_auth_sessions WHERE session_key = ?')->execute([$sessionKey]);
    $payload = json_decode((string)$row['payload_json'], true);
    if (!is_array($payload)) $payload = [];

    if ($row['status'] === 'banned') {
        json_response([
            'ok' => false,
            'status' => 'banned',
            'banned' => true,
            'error' => 'ACCOUNT_BANNED',
            'ban_reason' => $payload['ban_reason'] ?? 'Your account has been suspended by an administrator.',
        ], 403);
    }
    if ($row['status'] === 'completed' && !empty($payload['token']) && !empty($payload['user'])) {
        json_response([
            'ok' => true,
            'status' => 'completed',
            'token' => $payload['token'],
            'user' => $payload['user'],
        ]);
    }
    json_response([
        'ok' => false,
        'status' => 'error',
        'error' => $payload['error'] ?? 'Google Sign-In failed.',
    ], 400);
}

// 2. Verify callback POSTed by the browser Google Sign-In page below
if ($action === 'verify' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    send_cors_headers();
    $body = read_json_body();
    $sessionKey = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($body['session'] ?? ''));
    $idToken = trim((string)($body['id_token'] ?? ''));
    $device = is_array($body['device'] ?? null) ? $body['device'] : ['platform' => 'android-apk'];
    $deviceId = substr(trim((string)($body['device_id'] ?? '')), 0, 80);

    if (strlen($sessionKey) < 16 || !$idToken) {
        json_response(['ok' => false, 'error' => 'Missing session or Google ID token.'], 422);
    }
    if (($cfg['google_login_enabled'] ?? '1') !== '1') {
        json_response(['ok' => false, 'error' => 'Google Sign-In is disabled by administrator.'], 403);
    }

    $expectedClientId = trim((string)($cfg['google_client_id'] ?? ''));
    if ($expectedClientId === '') {
        $expectedClientId = trim((string)($config['google_client_id'] ?? ''));
    }

    $verifyUrl = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($idToken);
    $ctx = stream_context_create(['http' => ['timeout' => 6]]);
    $raw = @file_get_contents($verifyUrl, false, $ctx);
    $gInfo = $raw ? json_decode($raw, true) : null;
    if (!is_array($gInfo) || empty($gInfo['sub']) || empty($gInfo['email'])) {
        json_response(['ok' => false, 'error' => 'Could not verify Google token.'], 401);
    }
    $emailVerified = ($gInfo['email_verified'] ?? false) === true || ($gInfo['email_verified'] ?? '') === 'true';
    if (!$emailVerified) {
        json_response(['ok' => false, 'error' => 'Your Google email must be verified.'], 401);
    }
    if ($expectedClientId !== '' && ($gInfo['aud'] ?? '') !== $expectedClientId) {
        json_response(['ok' => false, 'error' => 'Google OAuth Client ID mismatch.'], 401);
    }

    $googleSub = (string)$gInfo['sub'];
    $email = strtolower((string)$gInfo['email']);
    $name = substr(trim((string)($gInfo['name'] ?? explode('@', $email)[0])), 0, 80);

    $stmt = $pdo->prepare('SELECT * FROM users WHERE google_sub = ? OR email = ? LIMIT 1');
    $stmt->execute([$googleSub, $email]);
    $user = $stmt->fetch();

    $ip = get_client_ip();
    $geo = detect_geo_info($pdo, $ip, (string)($device['timezone'] ?? ''));
    $devInfo = detect_device_info(['platform' => 'android-apk', 'model' => 'Android App • Google Auth']);
    $expires = gmdate('Y-m-d H:i:s', time() + 300);

    if (!$user) {
        $ins = $pdo->prepare('
            INSERT INTO users (name, email, google_sub, provider, avatar_id, last_ip, country_code, country_name, city, device_platform, device_model, last_login_at)
            VALUES (?, ?, ?, "google", "cat", ?, ?, ?, ?, ?, ?, NOW())
        ');
        $ins->execute([$name, $email, $googleSub, $ip, $geo['code'], $geo['country'], $geo['city'], $devInfo['platform'], $devInfo['model']]);
        $userId = (int)$pdo->lastInsertId();
        $pdo->prepare('INSERT INTO game_saves (user_id, device_id) VALUES (?, ?)')->execute([$userId, $deviceId ?: null]);
        upsert_leaderboard_entry($pdo, $userId, 10, 1);
    } else {
        if (($user['status'] ?? 'active') !== 'active') {
            $banPayload = json_encode([
                'ban_reason' => $user['ban_reason'] ?: 'Your account has been suspended by an administrator.',
            ], JSON_UNESCAPED_UNICODE);
            $pdo->prepare('
                INSERT INTO mobile_auth_sessions (session_key, status, payload_json, expires_at)
                VALUES (?, "banned", ?, ?)
                ON DUPLICATE KEY UPDATE status = "banned", payload_json = VALUES(payload_json), expires_at = VALUES(expires_at)
            ')->execute([$sessionKey, $banPayload, $expires]);
            json_response([
                'ok' => false,
                'banned' => true,
                'error' => $user['ban_reason'] ?: 'Account suspended by administrator.',
                'deep_link' => 'colordrop://auth?session=' . rawurlencode($sessionKey),
            ], 403);
        }
        $userId = (int)$user['id'];
        $pdo->prepare('
            UPDATE users
            SET google_sub = ?, last_ip = ?, country_code = ?, country_name = ?, city = ?, device_platform = ?, device_model = ?, last_login_at = NOW()
            WHERE id = ?
        ')->execute([$googleSub, $ip, $geo['code'], $geo['country'], $geo['city'], $devInfo['platform'], $devInfo['model'], $userId]);
    }

    $uStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
    $uStmt->execute([$userId]);
    $freshUser = $uStmt->fetch();
    $userState = build_authoritative_user_state($pdo, $freshUser);
    $token = issue_auth_token($pdo, $userId);

    $payloadJson = json_encode(['token' => $token, 'user' => $userState], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $pdo->prepare('
        INSERT INTO mobile_auth_sessions (session_key, status, payload_json, expires_at)
        VALUES (?, "completed", ?, ?)
        ON DUPLICATE KEY UPDATE status = "completed", payload_json = VALUES(payload_json), expires_at = VALUES(expires_at)
    ')->execute([$sessionKey, $payloadJson, $expires]);

    json_response([
        'ok' => true,
        'deep_link' => 'colordrop://auth?session=' . rawurlencode($sessionKey),
        'name' => $userState['name'],
    ]);
}

// 3. Mobile Browser Google Sign-In Page (hosted directly on https://colordrop.rakibalom.com)
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-LiteSpeed-Cache-Control: no-cache');

$clientId = trim((string)($cfg['google_client_id'] ?? ''));
if ($clientId === '') {
    $clientId = trim((string)($config['google_client_id'] ?? ''));
}
$deviceIdParam = substr(preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($_GET['device_id'] ?? '')), 0, 80);

if (strlen($sessionKey) >= 16) {
    $expires = gmdate('Y-m-d H:i:s', time() + 300);
    $pdo->prepare('
        INSERT IGNORE INTO mobile_auth_sessions (session_key, status, expires_at)
        VALUES (?, "pending", ?)
    ')->execute([$sessionKey, $expires]);
}
?><!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
  <title>ColorDrop • Sign in with Google</title>
  <script src="https://accounts.google.com/gsi/client" async defer></script>
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    body {
      margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px;
      background: radial-gradient(circle at 50% 25%, #1d3587 0%, #090e30 78%);
      color: #fff;
    }
    .card {
      width: 100%; max-width: 380px; border-radius: 26px; padding: 26px 20px; text-align: center;
      background: linear-gradient(180deg, #1b5ed6 0%, #10378e 100%);
      border: 3.5px solid #fbbf24; box-shadow: 0 24px 60px rgba(0,0,0,0.65);
    }
    .logo { width: 78px; height: 78px; border-radius: 20px; border: 2.5px solid rgba(255,255,255,0.85); box-shadow: 0 10px 24px rgba(0,0,0,0.45); margin-bottom: 12px; }
    h1 { margin: 0 0 6px; font-size: 22px; font-weight: 900; color: #fde047; }
    p { margin: 0 0 18px; font-size: 13.5px; color: #e0f2fe; line-height: 1.45; }
    .panel {
      background: linear-gradient(180deg, #fff8e6 0%, #f5e2ba 100%);
      border: 2px solid #f59e0b; border-radius: 18px; padding: 18px 14px; color: #4a1d06;
    }
    #g-btn-wrap { display: flex; justify-content: center; min-height: 46px; }
    .status { margin-top: 12px; font-size: 13px; font-weight: 800; color: #1e40af; }
    .status.ok { color: #15803d; }
    .status.err { color: #b91c1c; }
    .return-btn {
      display: none; margin-top: 14px; width: 100%; padding: 12px; border-radius: 14px; border: 2px solid #fff;
      background: linear-gradient(180deg, #3ee833 0%, #169c10 100%); color: #fff; font-size: 15px; font-weight: 900;
      text-decoration: none; box-shadow: 0 4px 0 #0b5908;
    }
  </style>
</head>
<body>
  <div class="card">
    <img src="/logo.png" alt="ColorDrop" class="logo" />
    <h1>ColorDrop Cloud Sign In</h1>
    <p>Choose your Google account below to sync your levels, coins, and rank directly into the ColorDrop app.</p>
    <div class="panel">
      <div id="g-btn-wrap"></div>
      <div id="status" class="status">Loading Google Sign-In...</div>
      <a id="return-btn" class="return-btn" href="colordrop://auth?session=<?= htmlspecialchars($sessionKey, ENT_QUOTES, 'UTF-8') ?>">Return to ColorDrop App</a>
    </div>
  </div>
  <script>
    const SESSION_KEY = <?= json_encode($sessionKey) ?>;
    const CLIENT_ID = <?= json_encode($clientId) ?>;
    const DEVICE_ID = <?= json_encode($deviceIdParam) ?>;
    const statusEl = document.getElementById('status');
    const returnBtn = document.getElementById('return-btn');

    function setStatus(msg, cls) {
      statusEl.textContent = msg;
      statusEl.className = 'status ' + (cls || '');
    }

    async function handleCredential(resp) {
      if (!resp || !resp.credential) {
        setStatus('Google Sign-In was cancelled. Try again.', 'err');
        return;
      }
      setStatus('Verifying your Google account...', '');
      try {
        const r = await fetch('/api/auth/google-mobile.php?action=verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session: SESSION_KEY,
            id_token: resp.credential,
            device_id: DEVICE_ID,
            device: {
              platform: 'android-apk',
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
            }
          })
        });
        const data = await r.json().catch(() => ({}));
        if (!r.ok || !data.ok) {
          setStatus(data.error || 'Could not complete sign-in.', 'err');
          if (data.deep_link) {
            returnBtn.href = data.deep_link;
            returnBtn.style.display = 'block';
          }
          return;
        }
        setStatus('Signed in as ' + (data.name || 'Player') + '! Returning to ColorDrop...', 'ok');
        const link = data.deep_link || ('colordrop://auth?session=' + encodeURIComponent(SESSION_KEY));
        returnBtn.href = link;
        returnBtn.style.display = 'block';
        window.location.href = link;
      } catch (e) {
        setStatus('Network error while signing in. Please retry.', 'err');
      }
    }

    function initGis() {
      if (!CLIENT_ID) {
        setStatus('Google Client ID is not configured in Admin Panel.', 'err');
        return;
      }
      if (!SESSION_KEY || SESSION_KEY.length < 16) {
        setStatus('Invalid sign-in session. Please launch from the ColorDrop app.', 'err');
        return;
      }
      if (!window.google || !window.google.accounts || !window.google.accounts.id) {
        setTimeout(initGis, 150);
        return;
      }
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleCredential,
        auto_select: false
      });
      window.google.accounts.id.renderButton(document.getElementById('g-btn-wrap'), {
        theme: 'filled_blue',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 260
      });
      setStatus('Tap "Continue with Google" above.', '');
    }
    window.addEventListener('load', initGis);
    setTimeout(initGis, 350);
  </script>
</body>
</html>

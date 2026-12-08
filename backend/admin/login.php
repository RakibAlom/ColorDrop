<?php
declare(strict_types=1);
session_start();
require_once dirname(__DIR__) . '/api/bootstrap.php';

if (!empty($_SESSION['admin_user_id'])) {
    header('Location: index.php');
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = strtolower(trim((string)($_POST['email'] ?? '')));
    $pass = (string)($_POST['password'] ?? '');
    try {
        $pdo = get_db();
        $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? AND role = "admin" AND status = "active" LIMIT 1');
        $stmt->execute([$email]);
        $admin = $stmt->fetch();
        if ($admin && !empty($admin['password_hash']) && password_verify($pass, $admin['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['admin_user_id'] = (int)$admin['id'];
            $_SESSION['admin_name'] = $admin['name'];
            $_SESSION['csrf_token'] = bin2hex(random_bytes(24));
            header('Location: index.php');
            exit;
        }
        $error = 'Invalid administrator email or password.';
    } catch (Throwable $e) {
        $error = 'Database connection error. Check backend/config.php.';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ColorDrop Admin Login</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; font-family:system-ui,-apple-system,sans-serif; background:radial-gradient(circle at top,#1d2d7c,#080d29); color:#fff; }
    .card { width:100%; max-width:380px; background:rgba(15,24,70,0.92); border:2px solid #fbbf24; border-radius:20px; padding:28px; box-shadow:0 24px 60px rgba(0,0,0,0.6); }
    h1 { margin:0 0 6px; font-size:24px; color:#fde047; }
    p { margin:0 0 18px; font-size:13px; color:#bae6fd; }
    label { display:block; font-size:12px; font-weight:700; margin-bottom:5px; color:#e0f2fe; }
    input { width:100%; box-sizing:border-box; padding:11px 12px; border-radius:10px; border:1.5px solid rgba(255,255,255,0.22); background:#0a1136; color:#fff; margin-bottom:14px; font-size:14px; }
    button { width:100%; padding:12px; border:none; border-radius:12px; background:linear-gradient(180deg,#3ee833,#169c10); color:#fff; font-weight:800; font-size:15px; cursor:pointer; }
    .err { background:#7f1d1d; border:1px solid #ef4444; color:#fecaca; padding:10px; border-radius:10px; font-size:13px; margin-bottom:14px; }
  </style>
</head>
<body>
  <form class="card" method="post">
    <h1>ColorDrop Admin</h1>
    <p>colordrop.rakibalom.com • Control Panel</p>
    <?php if ($error): ?><div class="err"><?= htmlspecialchars($error) ?></div><?php endif; ?>
    <label>Admin Email</label>
    <input type="email" name="email" required placeholder="admin@colordrop.rakibalom.com" />
    <label>Password</label>
    <input type="password" name="password" required placeholder="••••••••" />
    <button type="submit">Sign In to Dashboard</button>
  </form>
</body>
</html>

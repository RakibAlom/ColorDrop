<?php
declare(strict_types=1);
require_once __DIR__ . '/bootstrap.php';
send_cors_headers();

$caps = [
    'daily'    => 50,
    'weekly'   => 100,
    'monthly'  => 500,
    'all_time' => 10000,
];

$period = (string)($_GET['period'] ?? 'weekly');
if (!isset($caps[$period])) {
    $period = 'weekly';
}
$maxRank = $caps[$period];
$offset = max(0, (int)($_GET['offset'] ?? 0));
$limit = min(50, max(1, (int)($_GET['limit'] ?? 50)));
if ($offset >= $maxRank) {
    $limit = 0;
} else {
    $limit = min($limit, $maxRank - $offset);
}

$pdo = get_db();
$user = get_authenticated_user($pdo, false);
$periodKey = get_period_keys()[$period];

$items = [];
if ($limit > 0) {
    $stmt = $pdo->prepare("
        SELECT ls.user_id, ls.score, ls.unlocked_level, u.name, u.avatar_id, u.country_code, u.country_name
        FROM leaderboard_scores ls
        JOIN users u ON u.id = ls.user_id
        WHERE ls.period_type = ? AND ls.period_key = ? AND u.status = 'active' AND u.role = 'player'
        ORDER BY ls.score DESC, ls.unlocked_level DESC, ls.updated_at ASC
        LIMIT {$limit} OFFSET {$offset}
    ");
    $stmt->execute([$period, $periodKey]);
    $rows = $stmt->fetchAll();

    foreach ($rows as $idx => $r) {
        $items[] = [
            'rank' => $offset + $idx + 1,
            'name' => $r['name'],
            'avatarId' => $r['avatar_id'],
            'level' => (int)$r['unlocked_level'],
            'score' => (int)$r['score'],
            'country' => $r['country_code'] ?: 'XX',
            'countryName' => $r['country_name'] ?: country_name_from_code((string)($r['country_code'] ?: 'XX')),
            'isCurrentUser' => $user && (int)$user['id'] === (int)$r['user_id'],
        ];
    }
}

$countStmt = $pdo->prepare("
    SELECT COUNT(*) FROM leaderboard_scores ls
    JOIN users u ON u.id = ls.user_id
    WHERE ls.period_type = ? AND ls.period_key = ? AND u.status = 'active' AND u.role = 'player'
");
$countStmt->execute([$period, $periodKey]);
$totalRows = min($maxRank, (int)$countStmt->fetchColumn());

$currentUser = null;
if ($user) {
    $myStmt = $pdo->prepare('SELECT score, unlocked_level FROM leaderboard_scores WHERE user_id = ? AND period_type = ? AND period_key = ? LIMIT 1');
    $myStmt->execute([(int)$user['id'], $period, $periodKey]);
    $myRow = $myStmt->fetch();
    $myScore = $myRow ? (int)$myRow['score'] : 10;
    $myLevel = $myRow ? (int)$myRow['unlocked_level'] : 1;

    $rankStmt = $pdo->prepare('
        SELECT COUNT(*) + 1 FROM leaderboard_scores ls
        JOIN users u ON u.id = ls.user_id
        WHERE ls.period_type = ? AND ls.period_key = ? AND u.status = "active" AND u.role = "player" AND ls.score > ?
    ');
    $rankStmt->execute([$period, $periodKey, $myScore]);
    $myRank = (int)$rankStmt->fetchColumn();

    $currentUser = [
        'rank' => $myRank <= $maxRank ? $myRank : "{$maxRank}+",
        'numericRank' => $myRank,
        'name' => $user['name'],
        'avatarId' => $user['avatar_id'],
        'level' => $myLevel,
        'score' => $myScore,
        'country' => $user['country_code'] ?: 'XX',
        'isCurrentUser' => true,
    ];
}

json_response([
    'ok' => true,
    'period' => $period,
    'maxRank' => $maxRank,
    'offset' => $offset,
    'limit' => $limit,
    'totalPlayers' => $totalRows,
    'hasMore' => ($offset + count($items)) < $totalRows,
    'items' => $items,
    'currentUser' => $currentUser,
]);

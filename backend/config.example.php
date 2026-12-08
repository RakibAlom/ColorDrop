<?php
/**
 * ColorDrop Backend Configuration for https://colordrop.rakibalom.com
 * Rename/copy this file to config.php on your server and enter your MySQL credentials.
 */

return [
    'app_name' => 'ColorDrop: Color Sort Puzzle',
    'domain'   => 'https://colordrop.rakibalom.com',

    // MySQL Database Credentials
    'db_host'  => getenv('CD_DB_HOST') ?: '127.0.0.1',
    'db_port'  => getenv('CD_DB_PORT') ?: '3306',
    'db_name'  => getenv('CD_DB_NAME') ?: 'colordrop_db',
    'db_user'  => getenv('CD_DB_USER') ?: 'colordrop_user',
    'db_pass'  => getenv('CD_DB_PASS') ?: 'CHANGE_THIS_STRONG_PASSWORD',

    // Security & Auth
    'app_secret'       => getenv('CD_APP_SECRET') ?: 'replace-with-random-64-char-hex-secret',
    'google_client_id' => getenv('CD_GOOGLE_CLIENT_ID') ?: '', // Web/Android OAuth 2.0 Client ID
    'mail_from'        => 'noreply@colordrop.rakibalom.com',

    // Default AdMob IDs (editable live from Admin Panel)
    'admob' => [
        'app_id'                => 'ca-app-pub-8183914844375779~7314934418',
        'banner'                => 'ca-app-pub-8183914844375779/3912756350',
        'rewarded_interstitial' => 'ca-app-pub-8183914844375779/6347348001',
        'interstitial'          => 'ca-app-pub-8183914844375779/3184117718',
        'force_interstitial_levels' => 3,
    ],
];

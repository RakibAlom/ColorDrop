import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const backendDir = path.join(root, 'backend');
const outDir = path.join(root, 'deploy-web');

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}
fs.mkdirSync(outDir, { recursive: true });

// 1. Copy compiled web app + Play Store legal pages + logo + app-ads.txt
copyRecursive(distDir, outDir);

// 2. Copy PHP API, Admin Panel & Hostinger MySQL config.php
copyRecursive(path.join(backendDir, 'api'), path.join(outDir, 'api'));
copyRecursive(path.join(backendDir, 'admin'), path.join(outDir, 'admin'));
fs.copyFileSync(path.join(backendDir, 'config.php'), path.join(outDir, 'config.php'));

// 2b. Bundle Latest Android APK into deploy-web/downloads/ColorDrop-latest.apk for Admin & Direct Download
const apkCandidates = [
  path.join(root, 'ColorDrop-release.apk'),
  path.join(root, 'ColorDrop-debug.apk'),
];
const foundApk = apkCandidates.find((p) => fs.existsSync(p));
if (foundApk) {
  const dlDir = path.join(outDir, 'downloads');
  fs.mkdirSync(dlDir, { recursive: true });
  fs.copyFileSync(foundApk, path.join(dlDir, 'ColorDrop-latest.apk'));
  console.log(`Bundled latest APK (${path.basename(foundApk)}) -> deploy-web/downloads/ColorDrop-latest.apk`);
}

// 3. Write production Apache/LiteSpeed .htaccess for Hostinger (colordrop.rakibalom.com)
const htaccess = `# ColorDrop Production Rules for Hostinger (Apache/LiteSpeed)
Options -Indexes

<IfModule mod_rewrite.c>
  RewriteEngine On
  # Forward Authorization & X-API-Key headers to PHP (fixes Bearer auth & MCP on shared hosting)
  RewriteCond %{HTTP:Authorization} .
  RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]
</IfModule>

# Protect sensitive config & SQL files from direct public download
<FilesMatch "^(config\.php|config\.example\.php|.*\.sql|.*\.env)$">
  <IfModule mod_authz_core.c>
    Require all denied
  </IfModule>
  <IfModule !mod_authz_core.c>
    Order allow,deny
    Deny from all
  </IfModule>
</FilesMatch>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml
</IfModule>
`;
fs.writeFileSync(path.join(outDir, '.htaccess'), htaccess, 'utf8');

console.log('Created ready-to-upload Hostinger server package in deploy-web/');

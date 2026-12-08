# ColorDrop Full-Stack Deploy & Play Store Guide (`colordrop.rakibalom.com`)

## 1. Hosting Structure on `https://colordrop.rakibalom.com`
Upload the built web game (`dist/*`) to your public web root (`public_html/`), and place `backend/api` and `backend/admin` right alongside it:

```text
public_html/
├── index.html                 # Playable ColorDrop Web Edition (from dist/)
├── assets/                    # Vite JS/CSS bundles (from dist/assets/)
├── favicon.svg                # Colorful Bottle Icon
├── app-ads.txt                # Google AdMob verification (pub-8183914844375779)
├── privacy-policy.html        # Play Store required Privacy Policy URL
├── terms.html                 # Terms of Service URL
├── account-deletion.html      # Play Store mandatory Account Deletion URL
├── support.html               # Support URL
├── config.php                 # Copied from backend/config.example.php (MySQL credentials)
├── api/                       # Copied from backend/api/
└── admin/                     # Copied from backend/admin/
```

## 2. Import MySQL Schema
1. Create a MySQL 8 database (e.g. `colordrop_db`) and database user.
2. Import `backend/database/schema.sql` via phpMyAdmin or MySQL CLI.
3. Copy `backend/config.example.php` to `config.php` in the parent of `api/` and `admin/`, and set `db_host`, `db_name`, `db_user`, `db_pass`, `app_secret`, and `google_client_id`.
4. Log into `https://colordrop.rakibalom.com/admin/login.php` with `admin@colordrop.rakibalom.com` / `password` (the Laravel/bcrypt demo hash in `schema.sql` is `password`) and immediately change the password in MySQL!

## 3. Google Play Store Submission Checklist
- **Package ID:** `com.rakibalom.colordrop` (`targetSdkVersion = 36` / Android 16)
- **Privacy Policy URL:** `https://colordrop.rakibalom.com/privacy-policy.html`
- **Account Deletion URL:** `https://colordrop.rakibalom.com/account-deletion.html`
- **App-Ads Verification:** `https://colordrop.rakibalom.com/app-ads.txt`
- **Release Signing (`.aab`):** Generate a release keystore (`keytool -genkey -v -keystore colordrop-release.jks -alias colordrop -keyalg RSA -keysize 2048 -validity 10000`), add `signingConfigs.release` in `android/app/build.gradle`, and run `.\gradlew.bat bundleRelease`.

<div align="center">
  <img src="public/logo.png" alt="ColorDrop Logo" width="128" height="128" />
  <h1>ColorDrop: Color Sort Puzzle</h1>
  <p><strong>A Studio-Grade 3D Liquid Sort Puzzle Game for Android, Tablets &amp; Web</strong></p>

  <p>
    <a href="https://colordrop.rakibalom.com"><img src="https://img.shields.io/badge/Play%20Live-colordrop.rakibalom.com-22c55e?style=for-the-badge" alt="Play Live" /></a>
    <img src="https://img.shields.io/badge/Version-3.2.0-fbbf24?style=for-the-badge" alt="Version 3.2.0" />
    <img src="https://img.shields.io/badge/Android-SDK%2026--36-38bdf8?style=for-the-badge&logo=android&logoColor=white" alt="Android" />
    <img src="https://img.shields.io/badge/Capacitor-9.1-3b82f6?style=for-the-badge" alt="Capacitor 9" />
    <img src="https://img.shields.io/badge/Backend-PHP%208%20%2B%20MySQL-a855f7?style=for-the-badge" alt="PHP MySQL" />
  </p>

  <img src="store-assets/promotional/promo-banner-1920x1080.png" alt="ColorDrop Promotional Banner" width="100%" />
</div>

---

## Overview

**ColorDrop: Color Sort Puzzle** is a full-stack mobile & web puzzle game built with **HTML5/SVG 3D fluid graphics**, **Vite**, **Capacitor 9 Android**, and a **PHP 8 + MySQL** live backend & Studio Admin Control Center.

Players pour luminous 3D colored liquids between sculpted crystal bottles and giant centerpiece vessels with real-life pouring physics, parallel multi-bottle play, soothing procedural acoustic audio, 10,000+ deterministic & endless levels, cloud save sync, global leaderboards, and an anti-fraud **Invite & Earn** referral engine.

---

## Key Features

### Gameplay & Visual Physics
- **Real-Life 3D Liquid Pour Physics:** Bottles pivot accurately around their real glass rim (`.bottle-rim-lip`), flow liquid visually from *inside* the tilted neck with zero air gap, and pour tapered curved glossy streams with rising wave meniscuses, splash crowns, ripples, and droplets.
- **Concurrent / Parallel Multi-Bottle Pouring:** Per-bottle busy locking lets players lift and pour multiple independent bottles simultaneously without waiting for earlier pours to finish.
- **6 Giant Crystal Centerpiece Vessels (From Level 1):** Play sculpted hero vessels right in the middle of the arena — *Crystal Heart*, *Swirl Chalice*, *Crystal Amphora*, *Royal Bell*, *Crystal Dome*, and *Star Prism*.
- **100% Full Bottles & 3D Sealing Corks:** Every regular bottle and centerpiece vessel fills cleanly to the neck and seals on completion with a 3D golden-banded cork stopper and starburst celebration.
- **10,000+ Levels + Unlimited Mode:** Deterministic seeded progression featuring **Mystery `?` layers**, **5-layer tall flasks**, **Frosted Crystal Locks** (with golden shatter unlock burst), **Color Crates**, **Boss stages (3x Coins)**, and **Daily Calendar puzzles**.
- **Full Offline Play:** Zero-lag offline gameplay with local persistence and automatic cloud sync once back online.
- **Phone, Tablet & Desktop Optimized:** Dynamic auto-fit responsive stage supporting compact phones, Android/Fire tablets, iPads, and desktop browsers, plus **Colorblind Symbols** and **Fast Pour (1.5x)**.

### Customization, Retention & Soothing Audio
- **10 Sculpted 3D Bottle Skins:** *Crystal Flask, Crystal Heart, Crystal Kitty, Aero Rocket, Lucky Clover, Tropic Flute, Frost Diamond, Winged Swan, Starlight Bunny,* and *Imperial Crown*.
- **6 Atmospheric World Themes:** *Midnight Lagoon, Tropical Tiki Night, Sakura Lanterns, Aurora Crystal Vault, Golden Sunset Reef,* and *Royal Cosmic Nebula* (with a Settings toggle to enable/disable ambient particles).
- **Studio Acoustic Web Audio Engine:** Low-pass filtered woody-glass marimba taps, silky pink-noise liquid pouring with rising pentatonic bubbles, hollow cork pops, harp/celesta completion chords, crystal unlock chimes, and relaxing spa-like kalimba/Rhodes ambient music (zero external MP3 bloat).
- **Retention & Boosters:** Daily **Lucky Spin Wheel**, **7-Day Streak Bonuses**, **Daily Quests**, **Level Milestone Treasure Chests**, Undo, Smart AI Solver Hint, Shuffle, and 2-way **+1 Extra Bottle** (Watch Ad or Spend Coins).

### Cloud Accounts, Referrals & Admin Control Center
- **Google Sign-In + Email/Password Auth:** Seamless Google OAuth 2.0 on both Web (GIS) and Android APK (Google-compliant Chrome system browser + `colordrop://auth` deep link). Existing same-email accounts link automatically with zero duplicates.
- **Global Leaderboards:** Real-player-only Daily, Weekly, Monthly, and All-Time rankings with country flags and pinned personal rank bar.
- **Anti-Fraud *Invite & Earn* System:** Unique referral codes (`CD-XXXXXX`), native share sheet & WhatsApp sharing, self-referral & same-device/IP fraud guards, and automatic dual rewards (`+1,000 Coins + Boosters` for inviter, `+500 Coins` for friend, plus `3-friend` & `10-friend 7-Day VIP` milestones) triggered only after the invited friend passes Level 3.
- **Studio Admin Control Center (`/admin`):**
  - Executive KPIs, real IP Geolocation (Top Countries & Platforms, bot/admin filtering), and 1-click Overview Telemetry Reset.
  - Full Player & Gold Editor (search, sort, filter, dynamic pagination `50–1000/page`, live coin/level/VIP edits, Ban/Unban with instant live game lockout & recovery, Delete player with confirmation modals).
  - Super Admin QA Mode (`role = 'admin'` unlocks all 10,000+ levels with an in-game Level Jump bar).
  - Live Ad & Event Impressions cleanup tools, Google Pay gateway security, AdMob & Web AdSense settings, Invite reward rules, APK upload/download manager, Maintenance Mode, DB backup/optimize, and **MCP Server (`/api/mcp.php`)**.

---

## Screenshots

| Home Hub & Hero Bottles | Crystal Heart Centerpiece | Smooth Pour & 3D Cork Seal | Lucky Spin Wheel |
| :---: | :---: | :---: | :---: |
| ![Home Hub](store-assets/screenshots/01-home-hub-1920x1080.png) | ![Crystal Heart](store-assets/screenshots/02-crystal-heart-level-1920x1080.png) | ![Cork Seal](store-assets/screenshots/03-pour-cork-celebration-1920x1080.png) | ![Lucky Spin](store-assets/screenshots/04-lucky-spin-wheel-1920x1080.png) |

| 10 Crystal Bottle Skins | 10,000+ Levels Saga Map | 7-Day Streak Bonuses | Invite & Global Ranks |
| :---: | :---: | :---: | :---: |
| ![Bottle Skins](store-assets/screenshots/05-bottle-skins-shop-1920x1080.png) | ![Saga Map](store-assets/screenshots/06-10000-levels-map-1920x1080.png) | ![Daily Bonus](store-assets/screenshots/07-daily-bonus-streak-1920x1080.png) | ![Invite & Ranks](store-assets/screenshots/08-invite-and-ranks-1920x1080.png) |

---

## Project Structure

```text
ColorDrop/
├── src/
│   ├── main.js                   # App lifecycle, concurrent pour controller, cloud sync & hub
│   ├── data/catalog.js           # 13 colors, 6 centerpieces, 10 skins, 6 themes, store packs
│   ├── engine/
│   │   ├── gameLogic.js          # Pour validation, lock progression, star & reward math
│   │   ├── levelGenerator.js     # Deterministic 10,000+ level generator & AI hint solver
│   │   └── prng.js               # Seeded PRNG utilities
│   ├── services/
│   │   ├── api.js                # Cloud API client, offline fast-path & device telemetry
│   │   ├── audio.js              # Procedural acoustic Web Audio SFX & relaxing BGM
│   │   ├── googleAuth.js         # Web GIS + Android Chrome system-browser OAuth relay
│   │   ├── admob.js              # Capacitor AdMob + Web AdSense/H5 integration
│   │   ├── payments.js           # Secure Google Pay / store checkout service
│   │   ├── haptics.js            # Native Android haptic feedback
│   │   └── storage.js            # Local persistence & daily mission hydration
│   ├── ui/
│   │   ├── tubeRenderer.js       # 3D SVG bottle & centerpiece renderer + auto-fit layout
│   │   ├── pourAnimator.js       # Rim-tracked pour animation, cork burst & unlock shatter FX
│   │   ├── themeScene.js         # 6 layered SVG world backgrounds & optional particles
│   │   ├── modals.js             # Studio popups (Spin, Streak, Quests, Invite, Auth, Ban)
│   │   └── icons.js              # Vector UI icons
│   └── styles/main.css           # Mobile, tablet & desktop responsive studio styling
├── backend/
│   ├── config.example.php        # Safe database & OAuth template (copy to config.php locally)
│   ├── database/schema.sql       # MySQL v3 schema & indexes
│   ├── admin/                    # Studio Admin Control Center (login, dashboard, APK manager)
│   └── api/
│       ├── bootstrap.php         # DB connection, auto-migrations, GeoIP, referrals & auth
│       ├── app-config.php        # Public no-cache client configuration endpoint
│       ├── referrals.php         # Anti-fraud Invite & Earn API
│       ├── leaderboard.php       # 4-period global leaderboard API
│       ├── mcp.php               # JSON-RPC 2.0 MCP server for AI studio management
│       ├── auth/                 # register, login, google, google-mobile, password reset
│       ├── game/                 # sync & authoritative profile heartbeat (Ban/Unban/Gold)
│       ├── analytics/            # Bot-filtered install & ad impression event telemetry
│       └── payments/             # Verified store checkout endpoint
├── android/                      # Capacitor 9 Android native project (Gradle, Manifest, Java)
├── scripts/                      # Web deploy bundler & Capacitor Android plugin patcher
├── store-assets/                 # Icons (114x114, 512x512), 8 HD screenshots, promos & 1080p MP4
├── documentation.html            # Interactive Store Publishing Kit & 1024x500 graphic exporter
└── public/                       # App logo, legal pages (privacy, terms, account deletion, app-ads.txt)
```

---

## Local Development

### Prerequisites
- **Node.js 20+**
- **PHP 8.1+ & MySQL / MariaDB** (for backend & admin panel)
- **JDK 21 & Android SDK** (for building `.apk` and `.aab`)

### 1. Install & Run Frontend Dev Server
```bash
npm install
npm run dev
```

### 2. Configure Backend Locally
```bash
cp backend/config.example.php backend/config.php
```
Edit `backend/config.php` with your MySQL credentials and Google OAuth Web Client ID, then import `backend/database/schema.sql` into your MySQL database.

### 3. Build Web & Hostinger Production Package
```bash
npm run build:web-deploy
```
This outputs a ready-to-upload production folder in `deploy-web/` (excluded from Git via `.gitignore`).

### 4. Build Android Release `.aab` & `.apk`
1. Place your release upload keystore at `android/keystore/colordrop-release.jks` and configure `android/keystore.properties` (both are gitignored for security).
2. Sync web assets and compile signed release binaries:
```bash
npm run build
npx cap sync android
cd android
./gradlew bundleRelease assembleRelease
```
- **Google Play Console Upload Bundle:** `android/app/build/outputs/bundle/release/app-release.aab`
- **Direct Install / Website APK:** `android/app/build/outputs/apk/release/app-release.apk`

---

## Store Publishing Kit

Open [`documentation.html`](documentation.html) in any browser for the complete copy-paste **Google Play Store & Amazon Appstore Publishing Kit** (ASO titles, short/long descriptions with character counters, IAP product SKUs, Data Safety & Content Rating answers, `512×512` icon, `1024×500` feature graphic exporter, and interactive submission checklist).

---

## Security & Secrets Hygiene

Sensitive credentials and signing keys are intentionally excluded in `.gitignore`:
- `backend/config.php` (use `backend/config.example.php` as template)
- `android/keystore/` & `android/keystore.properties`
- Compiled `.apk` / `.aab` binaries (distribute via **GitHub Releases**)

---

## License & Author

Created by **Rakib Alom (ColorDrop Studio)** — [https://colordrop.rakibalom.com](https://colordrop.rakibalom.com)

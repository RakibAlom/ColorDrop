import './styles/main.css';
import { SafeArea, SystemBarsStyle } from '@capacitor-community/safe-area';
import { Capacitor } from '@capacitor/core';
import {
  AMBIENT_THEMES,
  AVATAR_CATALOG,
  BOTTLE_CATEGORIES,
  GPAY_COIN_PACKS,
  LEADERBOARD_CONFIG,
  LEVEL_MILESTONE_STEP,
  REMOVE_ADS_PLANS,
  SHOP_BOOSTER_PACKS,
  SPIN_PRIZES,
  STREAK_REWARDS,
  THEME_MAP,
  TUBE_SKINS,
  WORLD_CATEGORIES,
} from './data/catalog.js';
import {
  advanceLocksOnBottleComplete,
  calculateLevelStars,
  canPour,
  cloneRevealed,
  cloneTubes,
  computeLevelReward,
  getPourAmount,
  hasAnyValidMove,
  hasUsefulProgressMove,
  isBoardSolved,
  isTubeCompleted,
  isTubeLocked,
  revealTopIfNeeded,
} from './engine/gameLogic.js';
import {
  FIXED_LEVEL_CAP,
  generateLevel,
  getLevelConfig,
  shuffleActiveTubes,
  solveBoardHint,
} from './engine/levelGenerator.js';
import { admob } from './services/admob.js';
import { cloudApi } from './services/api.js';
import { audio } from './services/audio.js';
import { googleAuth } from './services/googleAuth.js';
import { haptics } from './services/haptics.js';
import { payments } from './services/payments.js';
import { getTodayDateKey, loadSave, persistSave } from './services/storage.js';
import { ICONS } from './ui/icons.js';
import { ModalManager } from './ui/modals.js';
import { animatePourTransition, burstConfetti, playBottleCompleteBurst, playUnlockBurst } from './ui/pourAnimator.js';
import { renderThemeScene } from './ui/themeScene.js';
import { createBottleSvgElement, refreshSingleTubeWrap, renderBoard, renderCratesTray } from './ui/tubeRenderer.js';

const AVATAR_MAP = Object.fromEntries(AVATAR_CATALOG.map((a) => [a.id, a]));

function countryCodeToFlag(code) {
  const c = String(code || '').toUpperCase().trim();
  if (!/^[A-Z]{2}$/.test(c) || c === 'XX') return '🌐';
  return String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65, 0x1f1e6 + c.charCodeAt(1) - 65);
}

function formatCoinBalance(n) {
  const num = Math.max(0, Math.floor(Number(n) || 0));
  if (num >= 10000000) return `${(num / 1000000).toFixed(1)}M`;
  return num.toLocaleString('en-US');
}

function formatPlayTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

function getCountdownLabel(period) {
  const now = new Date();
  if (period === 'daily') {
    const hrs = 23 - now.getUTCHours();
    const mins = 59 - now.getUTCMinutes();
    return `⏱ ${hrs}h ${mins}m`;
  }
  if (period === 'weekly') {
    const daysLeft = 6 - ((now.getUTCDay() + 6) % 7);
    const hrs = 23 - now.getUTCHours();
    return `⏱ ${daysLeft}d ${hrs}h`;
  }
  if (period === 'monthly') {
    const endMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
    return `⏱ ${Math.max(0, endMonth - now.getUTCDate())}d left`;
  }
  return '∞ Global Hall';
}

class ColorDropApp {
  constructor() {
    this.state = loadSave();
    this.activeScreen = 'splash'; // 'splash' | 'hub' | 'game'
    this.activeTab = 'home'; // 'home' | 'map' | 'shop' | 'ranks' | 'profile'
    this.shopTab = 'featured'; // 'featured' | 'skins' | 'themes' | 'boosters'
    this.bottleCategory = 'all';
    this.worldCategory = 'all';
    this.mapChapter = Math.floor(((this.state.unlockedLevel || 1) - 1) / 50);

    // Leaderboard state
    this.lbPeriod = 'weekly';
    this.lbItems = [];
    this.lbOffset = 0;
    this.lbHasMore = false;
    this.lbCurrentUser = null;
    this.lbSource = 'offline';
    this.lbLoading = false;

    // Gameplay runtime state (per-bottle concurrency allows smooth parallel multi-pouring!)
    this.selectedTube = -1;
    this.hintPair = null;
    this.busyTubes = new Set();
    this.activePours = 0;
    this.isAdBusy = false;
    this.isAccountBanned = false;
    this.isBoardStuck = false;
    this.newlyReceivedTube = -1;
    this.shouldAnimateIntro = false;
    this.introCleanupTimer = null;
    this.stuckModalTimer = null;
    this.syncDebounceTimer = null;
    this.toastTimer = null;
    this.comboTimer = null;
    this.levelStartTimer = null;
    this.playtimeTimer = null;
    this.profileSyncTimer = null;

    this.els = {
      splash: document.getElementById('splash-screen'),
      splashBottles: document.getElementById('splash-bottles'),
      hubScreen: document.getElementById('hub-screen'),
      gameScreen: document.getElementById('game-screen'),

      // Top bar & Home
      homeCoins: document.getElementById('home-coins'),
      homeStarsTop: document.getElementById('home-stat-stars-top'),
      homeHeroBottles: document.getElementById('home-hero-bottles'),
      homeWorldBadge: document.getElementById('home-world-badge'),
      homePlayLabel: document.getElementById('home-play-label'),
      homeStatSolved: document.getElementById('home-stat-solved'),
      homeStatLevel: document.getElementById('home-stat-level'),
      homeStatStreak: document.getElementById('home-stat-streak'),
      homeStatSkins: document.getElementById('home-stat-skins'),
      homeDotSpin: document.getElementById('home-dot-spin'),
      homeDotStreak: document.getElementById('home-dot-streak'),
      homeDotQuests: document.getElementById('home-dot-quests'),
      homeDotCalendar: document.getElementById('home-dot-calendar'),
      btnChest: document.getElementById('home-btn-chest'),
      milestoneTitle: document.getElementById('milestone-title'),
      milestoneCount: document.getElementById('milestone-count'),
      milestoneFill: document.getElementById('milestone-bar-fill'),

      // Map, Shop, Ranks, Profile
      mapSubtitle: document.getElementById('map-chapter-subtitle'),
      sagaTrail: document.getElementById('saga-trail'),
      sagaScroll: document.getElementById('saga-map-scroll'),
      shopBody: document.getElementById('shop-scroll-body'),
      lbTitle: document.getElementById('lb-title'),
      lbTimer: document.getElementById('lb-timer-pill'),
      lbRows: document.getElementById('lb-rows'),
      lbLoadMore: document.getElementById('lb-loadmore-wrap'),
      lbPinnedMe: document.getElementById('lb-pinned-me'),
      themeSceneLayer: document.getElementById('theme-scene-layer'),
      profileSyncBadge: document.getElementById('profile-sync-badge'),
      profileBody: document.getElementById('profile-scroll-body'),

      // Game screen
      board: document.getElementById('tubes-board'),
      pourSvg: document.getElementById('pour-overlay-svg'),
      confetti: document.getElementById('confetti-canvas'),
      hudLevelTitle: document.getElementById('hud-level-title'),
      hudSolvedCount: document.getElementById('hud-solved-count'),
      hudCoins: document.getElementById('hud-coins'),
      hudMoves: document.getElementById('hud-moves'),
      subTags: document.getElementById('sub-tags'),
      stuckAlertPill: document.getElementById('stuck-alert-pill'),
      cratesTray: document.getElementById('crates-tray'),
      levelStartToast: document.getElementById('level-start-toast'),
      lsEyebrow: document.getElementById('ls-eyebrow'),
      lsTitle: document.getElementById('ls-title'),
      comboBanner: document.getElementById('combo-banner'),
      comboText: document.getElementById('combo-text'),
      badgeUndo: document.getElementById('badge-undo'),
      badgeTube: document.getElementById('badge-tube'),
      badgeShuffle: document.getElementById('badge-shuffle'),
      badgeHint: document.getElementById('badge-hint'),
      badgeMagic: document.getElementById('badge-magic'),
      btnUndo: document.getElementById('btn-undo'),
      btnAddTube: document.getElementById('btn-add-tube'),
      btnShuffle: document.getElementById('btn-shuffle'),
      btnHint: document.getElementById('btn-hint'),
      btnMagic: document.getElementById('btn-magic'),
      btnSkip: document.getElementById('btn-skip'),
      toast: document.getElementById('toast'),
    };

    this.modals = new ModalManager(
      document.getElementById('modal-root'),
      document.getElementById('modal-backdrop'),
      document.getElementById('modal-card'),
      document.getElementById('ad-overlay-root'),
      document.getElementById('ad-overlay-card')
    );
  }

  init() {
    if (Capacitor.isNativePlatform()) {
      const plat = Capacitor.getPlatform();
      document.body.classList.add('native-mobile');
      if (plat === 'ios') document.body.classList.add('native-ios');
      else document.body.classList.add('native-android');
      // Non-blocking native status bar setup so startup NEVER hangs
      Promise.resolve()
        .then(() => SafeArea.setSystemBarsStyle({ style: SystemBarsStyle.Dark }))
        .catch(() => {});
    }

    admob.setSimulatedAdHandler((type, label) => this.modals.openSimulatedAd(type, label));
    admob.setStatusNotifyHandler((msg) => this.showToast(msg));
    admob.setAdEventHandler((adType, placement, mode) => this.recordAdEvent(adType, placement, mode));

    // Mount visual shell & settings IMMEDIATELY on Frame 1 (Zero startup block!)
    this.mountVectorIcons();
    this.captureIncomingReferralParam();
    this.renderSplashHero();
    this.applySettings();
    this.applyEquippedTheme();

    window.addEventListener('pointerdown', () => audio.unlockAndStart(), { once: true });
    window.addEventListener('resize', () => {
      if (this.activeScreen === 'game') this.renderAll();
    });
    window.addEventListener('focus', () => this.pollAuthoritativeProfile());
    window.addEventListener('online', () => {
      this.pollAuthoritativeProfile();
      this.scheduleCloudSync(true);
    });

    // Auto-heal empty or broken already-solved saved boards (e.g. legacy Level 60/120 saves)
    if (
      !Array.isArray(this.state.tubes) ||
      this.state.tubes.length === 0 ||
      (!this.state.isBoardCompleted && isBoardSolved(this.state.tubes, this.state.capacity))
    ) {
      this.prepareLevelData(this.state.currentLevel, this.state.boardMode, this.state.dailyDateKey);
    }

    this.bindUIEvents();
    this.renderHub();
    this.startPlaytimeTracker();
    this.startAuthoritativeProfileSync();

    // Silky smooth splash reveal — logo is already painted in static HTML!
    setTimeout(() => {
      this.els.splash.classList.add('fade-out');
      this.showHubScreen('home');
      setTimeout(() => this.els.splash.classList.add('hidden'), 340);
    }, 420);

    // Non-blocking background initialization (AdMob, live config, profile & telemetry)
    const bootBackgroundServices = async () => {
      try {
        if (this.isAdFreeActive()) {
          await admob.setNoAdsEnabled(true);
        } else {
          await admob.init({
            allowTestFallback: this.state.settings?.adFallbackEnabled !== false,
          });
        }
      } catch {}

      cloudApi.fetchPublicConfig().then((res) => {
        if (!res?.ok || !res.data) return;
        const cfg = res.data;
        payments.configure(cfg);
        googleAuth.configure({
          enabled: cfg.google_login_enabled !== false,
          clientId: cfg.google_client_id || '',
        });
        if (typeof cfg.force_interstitial_levels === 'number' && cfg.force_interstitial_levels > 0) {
          admob.setForceInterstitialLevels(cfg.force_interstitial_levels);
        }
        if (!Capacitor.isNativePlatform() && cfg.web_ads_enabled && cfg.web_adsense_client && !this.isAdFreeActive()) {
          admob.initWebAdSense(cfg.web_adsense_client, cfg.web_adsense_banner_slot || '');
        }
        if (cfg.maintenance_mode && cfg.maintenance_message) {
          this.showToast(`Notice: ${cfg.maintenance_message}`);
        }
      }).catch(() => {});

      this.pollAuthoritativeProfile();

      if (!this.state.installReported) {
        this.state.installReported = true;
        this.saveState();
        cloudApi.trackEvent(this.state, 'app_install', { version: '4.1.3' }).catch(() => {});
      }
      cloudApi.trackEvent(this.state, 'session_start', { version: '4.1.3' }).catch(() => {});
    };

    setTimeout(bootBackgroundServices, 60);
  }

  isSuperAdmin() {
    return this.state.account?.role === 'admin';
  }

  isAdFreeActive() {
    if (this.state.adFreeUntil && Date.now() < this.state.adFreeUntil) return true;
    if (this.state.adFreeUntil && Date.now() >= this.state.adFreeUntil) {
      this.state.adFreeUntil = 0;
      this.state.noAdsPurchased = false;
    }
    return Boolean(this.state.noAdsPurchased);
  }

  startAuthoritativeProfileSync() {
    clearInterval(this.profileSyncTimer);
    this.profileSyncTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && this.state.account?.token) {
        this.pollAuthoritativeProfile();
      }
    }, 8000);
  }

  handleBannedState(reason) {
    if (this.isAccountBanned) return;
    this.isAccountBanned = true;
    this.modals.openBannedModal({
      reason: reason || 'Your account has been suspended by an administrator.',
      onCheckStatus: async () => {
        await this.pollAuthoritativeProfile();
        return !this.isAccountBanned;
      },
      onSignOut: () => {
        this.isAccountBanned = false;
        this.state.account = null;
        this.state.serverSyncVersion = 0;
        this.saveState();
        this.showHubScreen('home');
        this.showToast('Signed out of account.');
      },
    });
  }

  handleUnbannedState() {
    if (!this.isAccountBanned) return;
    this.isAccountBanned = false;
    this.modals.close();
    this.renderTopBar();
    if (this.activeScreen === 'game') this.renderHUD();
    else this.renderHub();
    this.showToast('Welcome back! Your account has been reactivated.');
  }

  applyAuthoritativeServerState(userState, { silent = false } = {}) {
    if (!userState || typeof userState !== 'object') return;
    if (userState.status === 'banned') {
      this.handleBannedState(userState.ban_reason);
      return;
    }
    // If the player was previously banned and Admin unbanned them, unlock IMMEDIATELY!
    if (this.isAccountBanned) {
      this.handleUnbannedState();
    }
    const prevCoins = this.state.coins;
    const prevVer = this.state.serverSyncVersion || 0;
    const nextVer = Number(userState.server_sync_version || 1);

    if (nextVer > prevVer || prevVer === 0) {
      this.state.serverSyncVersion = nextVer;
      if (typeof userState.coins === 'number') this.state.coins = userState.coins;
      if (typeof userState.unlocked_level === 'number' && userState.unlocked_level >= 1) {
        this.state.unlockedLevel = userState.unlocked_level;
      }
      if (typeof userState.free_undo_tokens === 'number') this.state.freeUndoTokens = userState.free_undo_tokens;
      if (typeof userState.free_hint_tokens === 'number') this.state.freeHintTokens = userState.free_hint_tokens;
      if (typeof userState.free_shuffle_tokens === 'number') this.state.freeShuffleTokens = userState.free_shuffle_tokens;
      if (typeof userState.ad_free_until_ms === 'number') {
        this.state.adFreeUntil = userState.ad_free_until_ms;
        this.state.noAdsPurchased = userState.ad_free_until_ms > Date.now();
        admob.setNoAdsEnabled(this.state.noAdsPurchased);
      }
      if (userState.name) {
        this.state.profile.name = userState.name;
        if (this.state.account) this.state.account.name = userState.name;
      }
      if (userState.role && this.state.account) {
        this.state.account.role = userState.role;
      }
      this.saveState();
      this.renderTopBar();
      if (this.activeScreen === 'game') this.renderHUD();
      else this.renderHub();

      if (!silent && prevVer > 0 && this.state.coins !== prevCoins) {
        const diff = this.state.coins - prevCoins;
        this.showToast(
          diff > 0
            ? `🎁 Admin updated your Gold (+${diff.toLocaleString()} Coins)!`
            : `Account Gold updated to ${this.state.coins.toLocaleString()} Coins`
        );
      }
    }
  }

  async pollAuthoritativeProfile() {
    if (!this.state.account?.token) return;
    const res = await cloudApi.fetchAuthoritativeProfile(this.state);
    if (res.banned) {
      this.handleBannedState(res.banReason);
      return;
    }
    if (res.ok && res.data?.user_state) {
      this.applyAuthoritativeServerState(res.data.user_state, { silent: false });
    }
  }

  scheduleCloudSync(immediate = false) {
    if (!this.state.account?.token) return;
    clearTimeout(this.syncDebounceTimer);
    if (immediate) {
      this.syncCloudSafe();
      return;
    }
    this.syncDebounceTimer = setTimeout(() => {
      this.syncCloudSafe();
    }, 900);
  }

  async syncCloudSafe() {
    if (!this.state.account?.token) return { ok: false, guestOnly: true };
    const res = await cloudApi.syncGameSave(this.state);
    if (res.banned) {
      this.handleBannedState(res.banReason);
      return res;
    }
    if (res.ok && res.data?.user_state) {
      this.applyAuthoritativeServerState(res.data.user_state, { silent: !res.data.server_override });
      if (res.data.referral_activated?.qualified) {
        const rc = res.data.referral_activated.invitee_reward_coins || 500;
        audio.playWin();
        this.showToast(`🎉 Referral Activated! +${rc.toLocaleString()} Welcome Coins!`);
      }
    }
    return res;
  }

  captureIncomingReferralParam() {
    try {
      const params = new URLSearchParams(window.location.search || '');
      const ref = (params.get('ref') || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
      if (ref.length >= 5) {
        localStorage.setItem('colordrop_pending_ref', ref);
        if (window.history?.replaceState) {
          params.delete('ref');
          const clean = window.location.pathname + (params.toString() ? `?${params.toString()}` : '');
          window.history.replaceState({}, '', clean);
        }
      }
    } catch {}
  }

  getPendingReferralCode() {
    try {
      return (localStorage.getItem('colordrop_pending_ref') || '').trim().toUpperCase();
    } catch {
      return '';
    }
  }

  async openInviteModal() {
    audio.playSelect();
    const isSignedIn = Boolean(this.state.account?.token);
    const pendingRef = this.getPendingReferralCode();
    let data = null;

    if (isSignedIn) {
      const res = await cloudApi.fetchReferrals(this.state);
      if (res.banned) {
        this.handleBannedState(res.banReason);
        return;
      }
      if (res.ok && res.data) {
        data = res.data;
      } else {
        this.showToast('Internet connection required to view live Invite rewards.');
        return;
      }
    }

    this.modals.openInviteModal({
      data,
      isSignedIn,
      pendingRefCode: pendingRef,
      onOpenSignIn: () => this.openAuthFlow('register'),
      onCopy: async (shareUrl, code) => {
        try {
          await navigator.clipboard.writeText(shareUrl);
          this.showToast(`Copied invite link (${code})!`);
        } catch {
          this.showToast(`Invite Code: ${code}`);
        }
      },
      onShare: async (shareUrl, code, channel) => {
        const text = `Join me in ColorDrop: Color Sort Puzzle! Use my invite code ${code} & pass Level 3 to get +500 FREE Coins: ${shareUrl}`;
        if (channel === 'whatsapp') {
          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
          return;
        }
        if (navigator.share) {
          try {
            await navigator.share({ title: 'ColorDrop: Color Sort Puzzle', text, url: shareUrl });
            return;
          } catch {}
        }
        try {
          await navigator.clipboard.writeText(text);
          this.showToast('Invite message copied! Paste & share anywhere.');
        } catch {
          this.showToast(`Share code: ${code}`);
        }
      },
      onApplyCode: async (code) => {
        const res = await cloudApi.applyReferralCode(this.state, code);
        if (res.ok) {
          try { localStorage.removeItem('colordrop_pending_ref'); } catch {}
          if (res.data?.user_state) {
            this.applyAuthoritativeServerState(res.data.user_state, { silent: true });
          }
          if (res.data?.rewarded_now?.qualified) {
            audio.playWin();
            this.showToast(`🎉 Invite Activated! +${res.data.rewarded_now.invitee_reward_coins} Coins Credited!`);
          } else {
            audio.playCoin();
            const req = res.data?.attached?.required_levels || 3;
            this.showToast(`✓ Invite linked! Pass Level ${req} to unlock your +500 Welcome Coins!`);
          }
          return { ok: true };
        }
        return { ok: false, error: res.error || 'Could not apply invite code.' };
      },
    });
  }

  startPlaytimeTracker() {
    clearInterval(this.playtimeTimer);
    this.playtimeTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.state.playerStats.totalPlaySeconds = (this.state.playerStats.totalPlaySeconds || 0) + 15;
        this.saveState();
      }
    }, 15000);
  }

  recordAdEvent(adType, placement, mode) {
    if (!this.state.adStats) {
      this.state.adStats = { bannerViews: 0, interstitialViews: 0, rewardedViews: 0 };
    }
    if (adType === 'banner') this.state.adStats.bannerViews++;
    else if (adType === 'interstitial') {
      this.state.adStats.interstitialViews++;
      this.state.levelsSinceLastAd = 0;
      this.state.lastInterstitialAt = Date.now();
    } else if (adType === 'rewarded') {
      this.state.adStats.rewardedViews++;
      this.state.levelsSinceLastAd = 0;
      this.state.rewardedWatchedThisLevel = true;
    }
    this.saveState();
    cloudApi.trackEvent(this.state, 'ad_view', { ad_type: adType, placement, mode });
  }

  mountVectorIcons() {
    const map = {
      'home-coin-icon': ICONS.coin,
      'home-star-ico': ICONS.star,
      'home-btn-sound': ICONS.sound,
      'home-btn-settings': ICONS.settings,
      'ico-spin': ICONS.spin,
      'ico-streak': ICONS.streak,
      'ico-quests': ICONS.quests,
      'ico-daily': ICONS.calendar,
      'ico-milestone-chest': ICONS.chestGold,
      'home-play-icon': ICONS.play,
      'dock-ico-home': ICONS.home,
      'dock-ico-map': ICONS.map,
      'dock-ico-shop': ICONS.shop,
      'dock-ico-ranks': ICONS.trophy,
      'dock-ico-profile': ICONS.user,
      'hud-coin-icon': ICONS.coin,
      'btn-home': ICONS.home,
      'btn-restart': ICONS.restart,
      'btn-settings': ICONS.settings,
      'ico-undo': ICONS.undo,
      'ico-hint': ICONS.hint,
      'ico-add-tube': ICONS.addTube,
      'ico-shuffle': ICONS.shuffle,
      'ico-magic': ICONS.magic,
      'ico-skip': ICONS.skip,
    };
    Object.entries(map).forEach(([id, svg]) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = svg;
    });
  }

  renderSplashHero() {
    // Keep pre-rendered static logo in index.html untouched so there is zero logo flicker on open!
    if (this.els.splashBottles.querySelector('.splash-logo-img')) return;
    this.els.splashBottles.innerHTML = `
      <div class="splash-logo-orb">
        <div class="splash-orb-ring"></div>
        <img src="/logo.png" alt="ColorDrop" class="splash-logo-img" decoding="sync" fetchpriority="high" />
      </div>
    `;
  }

  /* ===========================================================
     HUB NAVIGATION & TAB RENDERERS (Home / Map / Shop / Ranks / Profile)
     =========================================================== */
  showHubScreen(tab = null) {
    this.activeScreen = 'hub';
    this.els.gameScreen.classList.add('hidden');
    this.els.hubScreen.classList.remove('hidden');
    if (tab) this.switchHubTab(tab);
    else this.renderHub();
  }

  switchHubTab(tab) {
    this.activeTab = tab;
    ['home', 'map', 'shop', 'ranks', 'profile'].forEach((t) => {
      document.getElementById(`tab-${t}`)?.classList.toggle('hidden', t !== tab);
    });
    document.querySelectorAll('#hub-bottom-nav .dock-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    this.renderTopBar();
    if (tab === 'home') this.renderHomeTab();
    else if (tab === 'map') this.renderMapTab();
    else if (tab === 'shop') this.renderShopTab();
    else if (tab === 'ranks') this.loadLeaderboard(this.lbPeriod, true);
    else if (tab === 'profile') this.renderProfileTab();
  }

  renderHub() {
    this.renderTopBar();
    if (this.activeTab === 'home') this.renderHomeTab();
    else if (this.activeTab === 'map') this.renderMapTab();
    else if (this.activeTab === 'shop') this.renderShopTab();
    else if (this.activeTab === 'ranks') this.renderLeaderboardUI();
    else if (this.activeTab === 'profile') this.renderProfileTab();
  }

  renderTopBar() {
    const totalStars = Object.values(this.state.levelStars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    this.els.homeCoins.textContent = formatCoinBalance(this.state.coins);
    this.els.homeStarsTop.textContent = String(totalStars);
  }

  renderHomeTab() {
    const unlocked = Math.max(1, this.state.unlockedLevel || 1);
    const passed = (this.state.completedLevels || []).length;
    this.els.homeStatSolved.textContent = String(passed);
    this.els.homeStatLevel.textContent = String(unlocked);
    this.els.homeStatStreak.textContent = String(this.state.playerStats?.winStreak || 0);
    this.els.homeStatSkins.textContent = `${this.state.unlockedTubeSkins.length}/${TUBE_SKINS.length}`;
    this.els.homeWorldBadge.textContent =
      unlocked > FIXED_LEVEL_CAP
        ? 'Unlimited Mode • Infinite Puzzles'
        : `Chapter ${Math.floor((unlocked - 1) / 50) + 1} • 10,000+ Levels`;

    const isMidLevel =
      !this.state.isBoardCompleted &&
      this.state.moveCount > 0 &&
      this.state.boardMode === 'standard';
    const targetPlayLevel = isMidLevel ? this.state.currentLevel : unlocked;
    this.els.homePlayLabel.textContent = isMidLevel
      ? `RESUME LEVEL ${targetPlayLevel}`
      : `PLAY LEVEL ${targetPlayLevel}`;

    // Milestone Chest Progress
    const claimedChests = this.state.milestoneChestClaimedCount || 0;
    const earnedChests = Math.floor(passed / LEVEL_MILESTONE_STEP);
    const hasReadyChest = earnedChests > claimedChests;
    const progressInStep = hasReadyChest ? LEVEL_MILESTONE_STEP : passed % LEVEL_MILESTONE_STEP;
    this.els.milestoneTitle.textContent = hasReadyChest
      ? 'Treasure Chest Ready! Tap to Claim'
      : 'Level Milestone Chest (+200 Coins)';
    this.els.milestoneCount.textContent = `${progressInStep} / ${LEVEL_MILESTONE_STEP}`;
    this.els.milestoneFill.style.width = `${Math.round((progressInStep / LEVEL_MILESTONE_STEP) * 100)}%`;
    this.els.btnChest.classList.toggle('ready', hasReadyChest);

    // 3 Glowing Deep-Juice Hero Bottles on Luminous Pedestal
    this.els.homeHeroBottles.innerHTML = '';
    const b1 = createBottleSvgElement({
      tube: ['crimson', 'tangerine', 'amber', 'amber'],
      mysteryRow: [true, true, true, true],
      capacity: 4,
      skinId: this.state.equippedTubeSkin,
      showBubbles: true,
    });
    const b2 = createBottleSvgElement({
      tube: ['indigo', 'azure', 'cyan', 'magenta'],
      mysteryRow: [true, true, true, true],
      capacity: 4,
      skinId: this.state.equippedTubeSkin,
      isCompleted: true,
      showBubbles: true,
    });
    b2.classList.add('showcase-center');
    const b3 = createBottleSvgElement({
      tube: ['violet', 'magenta', 'emerald', 'lime'],
      mysteryRow: [true, true, true, true],
      capacity: 4,
      skinId: this.state.equippedTubeSkin,
      showBubbles: true,
    });
    this.els.homeHeroBottles.append(b1, b2, b3);

    // Notification Dots
    const today = getTodayDateKey();
    this.els.homeDotSpin.classList.toggle('hidden', this.state.lastFreeSpinDate === today);
    this.els.homeDotStreak.classList.toggle('hidden', this.state.lastStreakClaimDate === today);
    const hasClaimableQuest = (this.state.dailyMissions?.quests || []).some(
      (q) => q.progress >= q.target && !q.claimed
    );
    this.els.homeDotQuests.classList.toggle('hidden', !hasClaimableQuest);
    const todayDone = (this.state.dailyCalendarCompleted || []).includes(today);
    this.els.homeDotCalendar.classList.toggle('hidden', todayDone);
  }

  renderMapTab() {
    const isAdmin = this.isSuperAdmin();
    const unlocked = isAdmin ? 999999 : Math.max(1, this.state.unlockedLevel || 1);
    const maxChapter = Math.max(200, Math.floor(((this.state.unlockedLevel || 1) + 49) / 50));
    this.mapChapter = Math.max(0, Math.min(maxChapter, this.mapChapter));
    const startLvl = this.mapChapter * 50 + 1;
    const endLvl = startLvl + 49;

    this.els.mapSubtitle.textContent = isAdmin
      ? `👑 Super Admin QA Mode • ALL 10,000+ Levels Unlocked`
      : startLvl > FIXED_LEVEL_CAP
        ? `Unlimited Realm • Levels ${startLvl} – ${endLvl}`
        : `Chapter ${this.mapChapter + 1} • Levels ${startLvl} – ${endLvl} of 10,000+`;

    const completedSet = new Set(this.state.completedLevels || []);
    const starsMap = this.state.levelStars || {};
    const rowsHtml = [];

    if (isAdmin) {
      rowsHtml.push(`
        <div class="admin-jump-bar">
          <span>👑 Admin Jump:</span>
          <input type="number" id="admin-lvl-jump-input" min="1" max="99999" value="${this.state.currentLevel || 1}" />
          <button class="btn-green-3d sm" id="admin-lvl-jump-btn" style="width:auto;padding:0 14px;">Play Lv</button>
        </div>
      `);
    }

    for (let lvl = startLvl; lvl <= endLvl; lvl += 3) {
      const rowIdx = Math.floor((lvl - startLvl) / 3);
      const offsetCls = rowIdx % 3 === 1 ? 'offset-right' : rowIdx % 3 === 2 ? 'offset-left' : '';
      const rowItems = [];

      for (let k = 0; k < 3 && lvl + k <= endLvl; k++) {
        const cur = lvl + k;
        const cfg = getLevelConfig(cur);
        const isSolved = completedSet.has(cur) || (!isAdmin && cur < unlocked);
        const isCurrent = isAdmin ? cur === (this.state.currentLevel || 1) : cur === unlocked;
        const isLocked = !isAdmin && cur > unlocked;
        const stars = starsMap[cur] || (isSolved ? 3 : 0);

        let badge = '';
        if (cfg.isBoss) badge = '<span class="saga-badge boss">BOSS</span>';
        else if (cfg.isTall) badge = '<span class="saga-badge tall">5x</span>';

        rowItems.push(`
          <button
            class="saga-node ${isSolved ? 'solved' : ''} ${isCurrent ? 'current' : ''} ${isLocked ? 'locked' : ''}"
            data-saga-lvl="${cur}"
          >
            ${badge}
            <span class="saga-node-num">${cur}</span>
            <span class="saga-node-sub">${isSolved ? '★'.repeat(stars) : isLocked ? '🔒' : 'PLAY'}</span>
          </button>
        `);
      }
      rowsHtml.push(`<div class="saga-row ${offsetCls}">${rowItems.join('')}</div>`);
    }

    this.els.sagaTrail.innerHTML = rowsHtml.join('');

    const jumpBtn = document.getElementById('admin-lvl-jump-btn');
    if (jumpBtn) {
      jumpBtn.onclick = () => {
        const val = Math.max(1, parseInt(document.getElementById('admin-lvl-jump-input')?.value || '1', 10) || 1);
        audio.playSelect();
        this.startLevel(val, 'standard', null);
      };
    }

    this.els.sagaTrail.querySelectorAll('[data-saga-lvl]').forEach((btn) => {
      btn.onclick = () => {
        const target = Number(btn.dataset.sagaLvl);
        if (!isAdmin && target > unlocked) {
          audio.playInvalid();
          haptics.warning();
          this.showToast(`Pass Level ${target - 1} to unlock Level ${target}!`);
          return;
        }
        audio.playSelect();
        this.startLevel(target, 'standard', null);
      };
    });
  }

  renderShopTab() {
    document.querySelectorAll('#shop-subtabs .shop-subtab').forEach((b) => {
      b.classList.toggle('active', b.dataset.shopTab === this.shopTab);
    });

    if (this.shopTab === 'featured') {
      const adFreeActive = this.isAdFreeActive();
      const adFreeDaysLeft = adFreeActive && this.state.adFreeUntil
        ? Math.max(1, Math.ceil((this.state.adFreeUntil - Date.now()) / 86400000))
        : 0;

      const adFreeCardsHtml = REMOVE_ADS_PLANS.map((plan) => `
        <div class="shop-banner-card vip-card">
          <div class="shop-banner-head">
            <div>
              <span class="shop-tag-pill">${plan.badge}</span>
              <div class="shop-banner-title">🚫 ${plan.title}</div>
              <div class="cream-muted">${plan.subtitle}</div>
            </div>
            <div style="width:36px;height:36px;flex-shrink:0;">${ICONS.noAds}</div>
          </div>
          <div class="btn-row" style="margin-top:8px;">
            <button class="btn-orange-3d sm" data-noads-coin="${plan.id}">
              🪙 ${plan.coinPrice.toLocaleString()} Coins
            </button>
            <button class="btn-gpay-3d sm" data-noads-gpay="${plan.id}">
              <span class="gpay-mini-ico">${ICONS.gpay}</span>
              <span>$${plan.usdPrice.toFixed(2)}</span>
            </button>
          </div>
        </div>
      `).join('');

      const coinPacksHtml = GPAY_COIN_PACKS.map((pk) => `
        <div class="gpay-coin-row ${pk.highlight ? 'hot' : ''}">
          <div class="gpay-coin-left">
            <span class="gpay-coin-ico">${ICONS.coin}</span>
            <div>
              <div class="gpay-coin-title">${pk.coins.toLocaleString()} Coins</div>
              <span class="gpay-coin-tag">${pk.tag}</span>
            </div>
          </div>
          <button class="btn-gpay-3d sm" style="width:auto;min-width:108px;" data-buy-coins="${pk.id}">
            <span class="gpay-mini-ico">${ICONS.gpay}</span>
            <span>$${pk.usd.toFixed(2)}</span>
          </button>
        </div>
      `).join('');

      this.els.shopBody.innerHTML = `
        ${
          adFreeActive
            ? `<div class="vip-active-banner">✓ VIP AD-FREE ACTIVE ${adFreeDaysLeft ? `• ${adFreeDaysLeft} Days Remaining` : ''}</div>`
            : ''
        }

        <div class="shop-banner-card">
          <div class="shop-banner-head">
            <div>
              <div class="shop-banner-title">🎁 Free Coins Chest</div>
              <div class="cream-muted">Watch a quick Rewarded Ad for +150 Coins</div>
            </div>
            <div style="width:36px;height:36px;">${ICONS.coin}</div>
          </div>
          <button class="btn-orange-3d" id="shop-free-ad-coins">
            <span class="btn-ico-sm">${ICONS.adVideo}</span>
            <span>Watch Ad • Claim +150 Coins</span>
          </button>
        </div>

        <div class="shop-section-heading">🚫 Remove Banner &amp; Force Ads</div>
        ${adFreeCardsHtml}

        <div class="shop-section-heading">💰 Buy Gold Coins with Google Pay</div>
        <div class="gpay-coin-list">${coinPacksHtml}</div>
      `;

      document.getElementById('shop-free-ad-coins').onclick = async () => {
        const ok = await admob.showRewarded('+150 Shop Coins');
        if (ok) {
          this.state.coins += 150;
          audio.playCoin();
          this.saveState();
          this.renderTopBar();
          this.syncCloudSafe();
          this.showToast('+150 Coins Added!');
        }
      };

      // Buy 7d / 30d Ad-Free Pass with Coins (50K / 250K)
      this.els.shopBody.querySelectorAll('[data-noads-coin]').forEach((btn) => {
        btn.onclick = async () => {
          const plan = REMOVE_ADS_PLANS.find((p) => p.id === btn.dataset.noadsCoin);
          if (!plan) return;
          if (this.state.coins < plan.coinPrice) {
            audio.playInvalid();
            this.showToast(`Need ${(plan.coinPrice - this.state.coins).toLocaleString()} more coins!`);
            return;
          }
          btn.disabled = true;
          this.state.coins -= plan.coinPrice;
          const baseTs = Math.max(Date.now(), this.state.adFreeUntil || 0);
          this.state.adFreeUntil = baseTs + plan.days * 86400000;
          this.state.noAdsPurchased = true;
          await admob.setNoAdsEnabled(true);
          this.saveState();
          cloudApi.checkoutStoreProduct({ productId: plan.coinProductId, paymentMethod: 'coins', state: this.state })
            .then((r) => r.ok && r.data?.user_state && this.applyAuthoritativeServerState(r.data.user_state, { silent: true }));
          audio.playWin();
          this.renderTopBar();
          this.renderShopTab();
          this.showToast(`🎉 ${plan.days}-Day Ad-Free Pass Activated!`);
        };
      });

      // Buy 7d / 30d Ad-Free Pass with Google Pay ($3 / $9)
      this.els.shopBody.querySelectorAll('[data-noads-gpay]').forEach((btn) => {
        btn.onclick = async () => {
          const plan = REMOVE_ADS_PLANS.find((p) => p.id === btn.dataset.noadsGpay);
          if (!plan) return;
          btn.disabled = true;
          const res = await payments.purchaseWithGooglePay({
            productId: plan.usdProductId,
            productName: plan.title,
            amountUsd: plan.usdPrice,
            rewardSummary: `${plan.days} Days Zero Banner & Force Ads`,
            state: this.state,
          });
          if (res.ok) {
            if (res.data?.user_state) {
              this.applyAuthoritativeServerState(res.data.user_state, { silent: true });
            } else {
              const baseTs = Math.max(Date.now(), this.state.adFreeUntil || 0);
              this.state.adFreeUntil = baseTs + plan.days * 86400000;
              this.state.noAdsPurchased = true;
            }
            await admob.setNoAdsEnabled(true);
            audio.playWin();
            this.saveState();
            this.renderTopBar();
            this.renderShopTab();
            this.showToast(`🎉 Google Pay Success! ${plan.days} Days Ad-Free Active!`);
          } else {
            btn.disabled = false;
            if (!res.cancelled) this.showToast(res.error || 'Payment failed');
          }
        };
      });

      // Buy Coin Packs with Google Pay ($1 / $5 / $9 / $40 / $70)
      this.els.shopBody.querySelectorAll('[data-buy-coins]').forEach((btn) => {
        btn.onclick = async () => {
          const pk = GPAY_COIN_PACKS.find((x) => x.id === btn.dataset.buyCoins);
          if (!pk) return;
          btn.disabled = true;
          const res = await payments.purchaseWithGooglePay({
            productId: pk.id,
            productName: `${pk.coins.toLocaleString()} Gold Coins`,
            amountUsd: pk.usd,
            rewardSummary: `Instant +${pk.coins.toLocaleString()} Coins added to your balance`,
            state: this.state,
          });
          if (res.ok) {
            if (res.data?.user_state) {
              this.applyAuthoritativeServerState(res.data.user_state, { silent: true });
            } else {
              this.state.coins += pk.coins;
            }
            audio.playWin();
            this.saveState();
            this.renderTopBar();
            this.renderShopTab();
            this.showToast(`🪙 +${pk.coins.toLocaleString()} Coins Credited via Google Pay!`);
          } else {
            btn.disabled = false;
            if (!res.cancelled) this.showToast(res.error || 'Payment failed');
          }
        };
      });
      return;
    }

    if (this.shopTab === 'skins') {
      const cat = this.bottleCategory || 'all';
      const filtered = cat === 'all' ? TUBE_SKINS : TUBE_SKINS.filter((s) => s.category === cat);
      const catsHtml = BOTTLE_CATEGORIES.map(
        (c) => `<button class="shop-cat-pill ${cat === c.id ? 'active' : ''}" data-bcat="${c.id}">${c.label}</button>`
      ).join('');

      this.els.shopBody.innerHTML = `
        <div class="shop-collection-bar">
          <span>🧪 Crystal Bottle Collection</span>
          <strong>${this.state.unlockedTubeSkins.length} / ${TUBE_SKINS.length} Owned</strong>
        </div>
        <div class="shop-cat-pills">${catsHtml}</div>
        <div class="shop-grid-2">
          ${filtered.map((skin) => {
            const unlocked = this.state.unlockedTubeSkins.includes(skin.id);
            const equipped = this.state.equippedTubeSkin === skin.id;
            return `
              <div class="shop-item-card ${equipped ? 'equipped' : ''}">
                <div class="shop-bottle-preview" data-preview-skin="${skin.id}"></div>
                <strong style="font-size:12.5px;line-height:1.2;">${skin.name}</strong>
                <span style="font-size:10px;color:#bae6fd;line-height:1.25;">${skin.desc}</span>
                <button class="${equipped ? 'btn-blue-3d' : unlocked ? 'btn-green-3d' : 'btn-orange-3d'} sm" data-skin="${skin.id}" style="margin-top:auto;">
                  ${equipped ? 'Equipped' : unlocked ? 'Equip' : `${skin.price.toLocaleString()} Coins`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;

      this.els.shopBody.querySelectorAll('[data-bcat]').forEach((b) => {
        b.onclick = () => {
          this.bottleCategory = b.dataset.bcat;
          audio.playSelect();
          this.renderShopTab();
        };
      });

      this.els.shopBody.querySelectorAll('[data-preview-skin]').forEach((box) => {
        box.appendChild(
          createBottleSvgElement({
            tube: ['azure', 'amber', 'crimson'],
            mysteryRow: [true, true, true],
            capacity: 4,
            skinId: box.dataset.previewSkin,
            showBubbles: false,
          })
        );
      });

      this.els.shopBody.querySelectorAll('[data-skin]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.skin;
          const skin = TUBE_SKINS.find((s) => s.id === id);
          if (!skin) return;
          if (this.state.unlockedTubeSkins.includes(id)) {
            this.state.equippedTubeSkin = id;
            audio.playSelect();
          } else if (this.state.coins >= skin.price) {
            this.state.coins -= skin.price;
            this.state.unlockedTubeSkins.push(id);
            this.state.equippedTubeSkin = id;
            audio.playCoin();
            this.showToast(`Unlocked ${skin.name}!`);
          } else {
            audio.playInvalid();
            this.showToast(`Need ${(skin.price - this.state.coins).toLocaleString()} more coins!`);
            return;
          }
          this.saveState();
          this.renderTopBar();
          this.renderShopTab();
        };
      });
      return;
    }

    if (this.shopTab === 'themes') {
      const cat = this.worldCategory || 'all';
      const filtered = cat === 'all' ? AMBIENT_THEMES : AMBIENT_THEMES.filter((t) => t.category === cat);
      const catsHtml = WORLD_CATEGORIES.map(
        (c) => `<button class="shop-cat-pill ${cat === c.id ? 'active' : ''}" data-wcat="${c.id}">${c.label}</button>`
      ).join('');

      this.els.shopBody.innerHTML = `
        <div class="shop-collection-bar">
          <span>🌍 Patterned Worlds Collection</span>
          <strong>${this.state.unlockedThemes.length} / ${AMBIENT_THEMES.length} Owned</strong>
        </div>
        <div class="shop-cat-pills">${catsHtml}</div>
        <div class="shop-grid-2">
          ${filtered.map((t) => {
            const unlocked = this.state.unlockedThemes.includes(t.id);
            const equipped = this.state.equippedTheme === t.id;
            return `
              <div class="shop-item-card ${equipped ? 'equipped' : ''}">
                <div class="theme-swatch" data-world-preview="${t.id}" style="background:${t.bgGrad || t.preview};">
                  <span class="theme-swatch-badge">${t.badge || 'WORLD'}</span>
                </div>
                <strong style="font-size:12.5px;line-height:1.2;">${t.name}</strong>
                <span style="font-size:10px;color:#bae6fd;line-height:1.25;">${t.desc || ''}</span>
                <button class="${equipped ? 'btn-blue-3d' : unlocked ? 'btn-green-3d' : 'btn-orange-3d'} sm" data-theme="${t.id}" style="margin-top:auto;">
                  ${equipped ? 'Equipped' : unlocked ? 'Equip' : `${t.price.toLocaleString()} Coins`}
                </button>
              </div>
            `;
          }).join('')}
        </div>
      `;

      this.els.shopBody.querySelectorAll('[data-wcat]').forEach((b) => {
        b.onclick = () => {
          this.worldCategory = b.dataset.wcat;
          audio.playSelect();
          this.renderShopTab();
        };
      });

      this.els.shopBody.querySelectorAll('[data-world-preview]').forEach((box) => {
        const layer = document.createElement('div');
        layer.className = 'theme-swatch-scene';
        renderThemeScene(layer, box.dataset.worldPreview);
        box.prepend(layer);
      });

      this.els.shopBody.querySelectorAll('[data-theme]').forEach((btn) => {
        btn.onclick = () => {
          const id = btn.dataset.theme;
          const theme = AMBIENT_THEMES.find((t) => t.id === id);
          if (!theme) return;
          if (this.state.unlockedThemes.includes(id)) {
            this.state.equippedTheme = id;
            this.applyEquippedTheme();
            audio.playSelect();
          } else if (this.state.coins >= theme.price) {
            this.state.coins -= theme.price;
            this.state.unlockedThemes.push(id);
            this.state.equippedTheme = id;
            this.applyEquippedTheme();
            audio.playCoin();
            this.showToast(`Unlocked ${theme.name}!`);
          } else {
            audio.playInvalid();
            this.showToast(`Need ${(theme.price - this.state.coins).toLocaleString()} more coins!`);
            return;
          }
          this.saveState();
          this.renderTopBar();
          this.renderShopTab();
        };
      });
      return;
    }

    // Boosters sub-tab (includes Live Inventory Strip + Break Seal & Color Magnet!)
    this.els.shopBody.innerHTML = `
      <div class="shop-collection-bar">
        <span>🎒 Your Boosters</span>
        <strong>↩️${this.state.freeUndoTokens || 0} • 💡${this.state.freeHintTokens || 0} • 🔀${this.state.freeShuffleTokens || 0} • 🔑${this.state.freeUnlockTokens || 0} • 🪄${this.state.freeMagnetTokens || 0}</strong>
      </div>
      <div class="cream-list-stack">${SHOP_BOOSTER_PACKS.map(
        (p) => `
        <div class="cream-card-row">
          <div class="cream-row-top">
            <div style="min-width:0;flex:1;padding-right:6px;">
              <strong>${p.name}</strong>
              <div class="cream-muted">${p.desc}</div>
            </div>
            <button class="btn-green-3d sm" style="width:auto;min-width:96px;flex-shrink:0;" data-pack="${p.id}">${p.price.toLocaleString()} Coins</button>
          </div>
        </div>
      `
      ).join('')}</div>
    `;

    this.els.shopBody.querySelectorAll('[data-pack]').forEach((btn) => {
      btn.onclick = () => {
        const pack = SHOP_BOOSTER_PACKS.find((x) => x.id === btn.dataset.pack);
        if (!pack) return;
        if (this.state.coins < pack.price) {
          audio.playInvalid();
          this.showToast(`Need ${(pack.price - this.state.coins).toLocaleString()} more coins!`);
          return;
        }
        this.state.coins -= pack.price;
        if (pack.type === 'undo') this.state.freeUndoTokens = (this.state.freeUndoTokens || 0) + pack.amount;
        else if (pack.type === 'hint') this.state.freeHintTokens = (this.state.freeHintTokens || 0) + pack.amount;
        else if (pack.type === 'shuffle') this.state.freeShuffleTokens = (this.state.freeShuffleTokens || 0) + pack.amount;
        else if (pack.type === 'unlock') this.state.freeUnlockTokens = (this.state.freeUnlockTokens || 0) + pack.amount;
        else if (pack.type === 'magnet') this.state.freeMagnetTokens = (this.state.freeMagnetTokens || 0) + pack.amount;
        else if (pack.type === 'bundle') {
          this.state.freeUndoTokens = (this.state.freeUndoTokens || 0) + pack.amount;
          this.state.freeHintTokens = (this.state.freeHintTokens || 0) + pack.amount;
          this.state.freeShuffleTokens = (this.state.freeShuffleTokens || 0) + pack.amount;
          this.state.freeUnlockTokens = (this.state.freeUnlockTokens || 0) + 3;
          this.state.freeMagnetTokens = (this.state.freeMagnetTokens || 0) + 2;
        }
        audio.playCoin();
        this.saveState();
        this.renderTopBar();
        this.renderShopTab();
        this.showToast(`Purchased ${pack.name}!`);
      };
    });
  }

  async loadLeaderboard(period = 'weekly', reset = true) {
    if (this.lbLoading) return;
    this.lbLoading = true;
    this.lbPeriod = period;
    if (reset) {
      this.lbItems = [];
      this.lbOffset = 0;
    }

    document.querySelectorAll('#lb-period-tabs .lb-ptab').forEach((b) => {
      b.classList.toggle('active', b.dataset.period === period);
    });
    const cfg = LEADERBOARD_CONFIG[period] || LEADERBOARD_CONFIG.weekly;
    this.els.lbTitle.textContent = `${cfg.label} Rating`;
    this.els.lbTimer.textContent = getCountdownLabel(period);

    const data = await cloudApi.fetchLeaderboard({
      period,
      offset: this.lbOffset,
      limit: cfg.pageSize,
      state: this.state,
    });

    this.lbItems = reset ? data.items : [...this.lbItems, ...data.items];
    this.lbOffset = this.lbItems.length;
    this.lbHasMore = Boolean(data.hasMore);
    this.lbCurrentUser = data.currentUser;
    this.lbSource = data.source || 'offline';
    this.lbLoading = false;
    this.renderLeaderboardUI();
  }

  renderLeaderboardUI() {
    if (!this.lbItems || this.lbItems.length === 0) {
      this.els.lbRows.innerHTML = `
        <div class="lb-empty-card">
          <div style="font-size:32px;margin-bottom:6px;">🏆</div>
          <strong>No Players Ranked Yet</strong>
          <div style="font-size:12px;opacity:0.82;margin-top:4px;">Sign in &amp; pass Level 1 to claim #1 on the live leaderboard!</div>
        </div>
      `;
    } else {
      // Strictly sleek horizontal ROW CARDS for ALL ranks (#1, #2, #3, #4...) — NO column grid!
      this.els.lbRows.innerHTML = this.lbItems
        .map((p) => {
          const av = AVATAR_MAP[p.avatarId] || AVATAR_CATALOG[0];
          const flag = countryCodeToFlag(p.country);
          const rankClass =
            p.rank === 1 ? 'top-1' : p.rank === 2 ? 'top-2' : p.rank === 3 ? 'top-3' : '';
          const rankLabel =
            p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `#${p.rank}`;
          return `
            <div class="lb-row ${rankClass} ${p.isCurrentUser ? 'is-me' : ''}">
              <span class="lb-row-rank ${p.rank <= 3 ? 'medal' : ''}">${rankLabel}</span>
              <div class="lb-row-av" style="background:${av.bg};">${av.emoji}</div>
              <div class="lb-row-info">
                <div class="lb-row-name">${p.name} <span class="lb-flag">${flag}</span></div>
                <div class="lb-row-lvl">Level ${p.level}${p.isCurrentUser ? ' • You' : ''}</div>
              </div>
              <div class="lb-row-score">
                <span class="lb-row-score-ico">${ICONS.trophy}</span>
                <span>${Number(p.score).toLocaleString()}</span>
              </div>
            </div>
          `;
        })
        .join('');
    }

    const cfg = LEADERBOARD_CONFIG[this.lbPeriod] || LEADERBOARD_CONFIG.weekly;
    if (this.lbHasMore) {
      this.els.lbLoadMore.innerHTML = `
        <button class="btn-orange-3d sm" id="lb-btn-loadmore" style="max-width:220px;">
          Load More (+50) • ${this.lbItems.length}/${cfg.maxRank.toLocaleString()}
        </button>
      `;
      document.getElementById('lb-btn-loadmore').onclick = () => this.loadLeaderboard(this.lbPeriod, false);
    } else {
      this.els.lbLoadMore.innerHTML = `<div style="font-size:11px;color:#bae6fd;font-weight:700;">Live Players Ranked: ${this.lbItems.length.toLocaleString()} (${cfg.label} • Top ${cfg.maxRank.toLocaleString()})</div>`;
    }

    // Sticky Fixed Current Player Rank Bar (ALWAYS pinned directly below!)
    const me = this.lbCurrentUser || {
      rank: this.state.account ? 'Unranked' : 'Guest',
      name: this.state.account?.name || this.state.profile?.name || 'You',
      avatarId: this.state.account?.avatarId || this.state.profile?.avatarId || 'cat',
      level: this.state.unlockedLevel || 1,
      score: Math.max(10, (this.state.completedLevels || []).length * 120),
      country: 'BD',
    };
    const av = AVATAR_MAP[me.avatarId] || AVATAR_CATALOG[0];
    const flag = countryCodeToFlag(me.country);
    this.els.lbPinnedMe.innerHTML = `
      <div class="lb-row is-me" style="margin:0;">
        <span class="lb-row-rank">${typeof me.rank === 'number' ? `#${me.rank}` : me.rank}</span>
        <div class="lb-row-av" style="background:${av.bg};">${av.emoji}</div>
        <div class="lb-row-info">
          <div class="lb-row-name">${me.name} (You) <span class="lb-flag">${flag}</span></div>
          <div class="lb-row-lvl">Level ${me.level} • ${this.state.account ? 'Cloud Ranked' : 'Sign in to join Global Ranks'}</div>
        </div>
        <div class="lb-row-score">
          <span class="lb-row-score-ico">${ICONS.trophy}</span>
          <span>${Number(me.score).toLocaleString()}</span>
        </div>
      </div>
    `;
  }

  renderProfileTab() {
    const acc = this.state.account;
    const prof = this.state.profile || { name: 'Crystal Player', avatarId: 'cat' };
    const av = AVATAR_MAP[prof.avatarId] || AVATAR_CATALOG[0];
    const totalStars = Object.values(this.state.levelStars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const totalAds =
      (this.state.adStats?.bannerViews || 0) +
      (this.state.adStats?.interstitialViews || 0) +
      (this.state.adStats?.rewardedViews || 0);

    this.els.profileSyncBadge.textContent = acc
      ? `Signed in (${acc.provider === 'google' ? 'Google' : 'Email'}) • Cloud Synced`
      : 'Guest Mode • Saved on This Device';

    this.els.profileBody.innerHTML = `
      <div class="cream-list-stack">
        <div class="cream-card-row">
          <div class="cream-row-top">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="podium-avatar" style="background:${av.bg};width:50px;height:50px;">${av.emoji}</div>
              <div>
                <strong style="font-size:15px;">${acc ? acc.name : prof.name}</strong>
                <div class="cream-muted">${acc ? acc.email : 'Playing as Guest (LocalStorage)'}</div>
              </div>
            </div>
          </div>

          <div class="btn-row">
            ${
              acc
                ? `<button class="btn-green-3d sm" id="prof-sync-now">Sync Cloud</button>
                   <button class="btn-orange-3d sm" id="prof-sign-out">Sign Out</button>`
                : `<button class="btn-green-3d sm" id="prof-open-login">Sign In / Google</button>
                   <button class="btn-blue-3d sm" id="prof-open-reg">Create Account</button>`
            }
          </div>
        </div>

        <div class="cream-card-row" style="text-align:center;">
          <strong style="font-size:14px;color:#581c87;">🎁 Invite Friends &amp; Earn +1,000 Coins</strong>
          <div class="cream-muted" style="margin:4px 0 8px;">Share your link — earn Coins, Boosters &amp; VIP when friends pass Level 3!</div>
          <button class="btn-green-3d sm" id="prof-open-invite">🎁 Open Invite &amp; Rewards</button>
        </div>

        <div class="cream-card-row">
          <strong>Choose Avatar & Nickname</strong>
          <div style="display:flex;gap:6px;margin-top:8px;">
            <input class="studio-input" id="prof-name-input" value="${prof.name}" maxlength="22" style="height:36px;" />
            <button class="btn-green-3d sm" id="prof-save-name" style="width:auto;min-width:74px;">Save</button>
          </div>
          <div class="avatar-picker-grid">
            ${AVATAR_CATALOG.map(
              (a) =>
                `<button class="av-pick-btn ${prof.avatarId === a.id ? 'active' : ''}" data-av="${a.id}" style="background:${a.bg};">${a.emoji}</button>`
            ).join('')}
          </div>
        </div>

        <div class="cream-card-row">
          <strong>Player Analytics & Stats</strong>
          <div class="profile-stats-grid">
            <div class="pstat-box"><strong>${(this.state.completedLevels || []).length}</strong><span>Levels Passed</span></div>
            <div class="pstat-box"><strong>${totalStars}</strong><span>Stars Earned</span></div>
            <div class="pstat-box"><strong>${this.state.playerStats?.bestWinStreak || 0}</strong><span>Best Streak</span></div>
            <div class="pstat-box"><strong>${this.state.playerStats?.totalPours || 0}</strong><span>Total Pours</span></div>
            <div class="pstat-box"><strong>${formatPlayTime(this.state.playerStats?.totalPlaySeconds || 0)}</strong><span>Play Time</span></div>
            <div class="pstat-box"><strong>${totalAds}</strong><span>Ads Viewed</span></div>
          </div>
        </div>
      </div>
    `;

    const loginBtn = document.getElementById('prof-open-login');
    const regBtn = document.getElementById('prof-open-reg');
    const syncBtn = document.getElementById('prof-sync-now');
    const outBtn = document.getElementById('prof-sign-out');
    const invBtn = document.getElementById('prof-open-invite');

    if (loginBtn) loginBtn.onclick = () => this.openAuthFlow('login');
    if (regBtn) regBtn.onclick = () => this.openAuthFlow('register');
    if (invBtn) invBtn.onclick = () => this.openInviteModal();
    if (syncBtn) {
      syncBtn.onclick = async () => {
        const res = await this.syncCloudSafe();
        if (!res.banned) {
          this.showToast(res.ok ? 'Cloud Save & Gold Synced!' : 'Saved locally (server offline).');
        }
      };
    }
    if (outBtn) {
      outBtn.onclick = () => {
        this.state.account = null;
        this.saveState();
        this.renderProfileTab();
        this.showToast('Signed out — local progress preserved.');
      };
    }

    document.getElementById('prof-save-name').onclick = () => {
      const next = document.getElementById('prof-name-input').value.trim();
      if (next.length >= 2) {
        this.state.profile.name = next;
        if (this.state.account) this.state.account.name = next;
        this.saveState();
        cloudApi.syncGameSave(this.state);
        this.renderProfileTab();
        this.showToast('Nickname Updated!');
      }
    };

    this.els.profileBody.querySelectorAll('[data-av]').forEach((btn) => {
      btn.onclick = () => {
        this.state.profile.avatarId = btn.dataset.av;
        if (this.state.account) this.state.account.avatarId = btn.dataset.av;
        audio.playSelect();
        this.saveState();
        cloudApi.syncGameSave(this.state);
        this.renderProfileTab();
      };
    });
  }

  openAuthFlow(mode = 'login') {
    const mergeCloudSave = (userData, token, provider) => {
      this.state.account = {
        id: userData.id,
        name: userData.name || this.state.profile.name,
        email: userData.email,
        avatarId: userData.avatar_id || this.state.profile.avatarId,
        role: userData.role || 'player',
        provider,
        token,
        lastSyncedAt: Date.now(),
      };
      this.state.profile.name = this.state.account.name;
      this.state.profile.avatarId = this.state.account.avatarId;
      this.state.serverSyncVersion = Number(userData.server_sync_version || 1);

      if (typeof userData.coins === 'number') {
        this.state.coins = Math.max(this.state.coins || 0, userData.coins);
      }
      if (typeof userData.unlocked_level === 'number' && userData.unlocked_level > (this.state.unlockedLevel || 1)) {
        this.state.unlockedLevel = userData.unlocked_level;
      }
      if (typeof userData.ad_free_until_ms === 'number' && userData.ad_free_until_ms > Date.now()) {
        this.state.adFreeUntil = userData.ad_free_until_ms;
        this.state.noAdsPurchased = true;
        admob.setNoAdsEnabled(true);
      }

      const remote = userData.save_blob;
      if (remote && typeof remote === 'object') {
        if ((remote.unlockedLevel || 1) > (this.state.unlockedLevel || 1)) {
          this.state.unlockedLevel = remote.unlockedLevel;
          this.state.completedLevels = remote.completedLevels || this.state.completedLevels;
          this.state.levelStars = remote.levelStars || this.state.levelStars;
        }
        if (typeof remote.coins === 'number') {
          this.state.coins = Math.max(this.state.coins || 0, remote.coins);
        }
      }
      this.saveState();
      this.syncCloudSafe();
      this.renderHub();
      this.showToast(`Welcome, ${this.state.account.name}! Cloud Synced.`);
    };

    this.modals.openAuthModal({
      mode,
      onLoginEmail: async ({ email, password }) => {
        if (!email || !password) return { ok: false, error: 'Enter email and password.' };
        const res = await cloudApi.loginEmail({ email, password, state: this.state });
        if (res.banned) {
          this.modals.close();
          this.handleBannedState(res.banReason);
          return { ok: false, error: res.banReason || 'Account suspended.' };
        }
        if (res.ok && res.data?.user) {
          this.isAccountBanned = false;
          mergeCloudSave(res.data.user, res.data.token, 'email');
          return { ok: true };
        }
        return { ok: false, error: res.error || 'Could not reach colordrop.rakibalom.com' };
      },
      onRegisterEmail: async ({ name, email, password }) => {
        if (!name || !email || password.length < 6) {
          return { ok: false, error: 'Name, valid email, and 6+ char password required.' };
        }
        const res = await cloudApi.registerEmail({
          name,
          email,
          password,
          refCode: this.getPendingReferralCode(),
          state: this.state,
        });
        if (res.ok && res.data?.user) {
          try { localStorage.removeItem('colordrop_pending_ref'); } catch {}
          this.isAccountBanned = false;
          mergeCloudSave(res.data.user, res.data.token, 'email');
          return { ok: true };
        }
        return { ok: false, error: res.error || 'Registration failed' };
      },
      onLoginGoogle: async () => {
        // Always pull fresh non-cached server config so newly saved Admin Client ID works instantly!
        const liveCfg = await cloudApi.fetchPublicConfig();
        if (liveCfg?.ok && liveCfg.data) {
          googleAuth.configure({
            enabled: liveCfg.data.google_login_enabled !== false,
            clientId: liveCfg.data.google_client_id || '',
          });
        }
        const gRes = await googleAuth.requestIdToken({ deviceId: this.state.deviceId });
        if (gRes.banned) {
          this.modals.close();
          this.handleBannedState(gRes.banReason);
          return { ok: false, error: gRes.banReason || 'Account suspended.' };
        }
        // Native Android APK completes server verification directly in Chrome and returns live session!
        if (gRes.ok && gRes.directSession?.user && gRes.directSession?.token) {
          this.isAccountBanned = false;
          mergeCloudSave(gRes.directSession.user, gRes.directSession.token, 'google');
          return { ok: true };
        }
        if (!gRes.ok || !gRes.idToken) {
          return { ok: false, error: gRes.error || 'Google Sign-In cancelled.' };
        }
        const res = await cloudApi.loginGoogle({
          idToken: gRes.idToken,
          profileFallback: { name: this.state.profile.name, avatarId: this.state.profile.avatarId },
          refCode: this.getPendingReferralCode(),
          state: this.state,
        });
        if (res.banned) {
          this.modals.close();
          this.handleBannedState(res.banReason);
          return { ok: false, error: res.banReason || 'Account suspended.' };
        }
        if (res.ok && res.data?.user) {
          try { localStorage.removeItem('colordrop_pending_ref'); } catch {}
          this.isAccountBanned = false;
          mergeCloudSave(res.data.user, res.data.token, 'google');
          return { ok: true };
        }
        return {
          ok: false,
          error: res.error || 'Google Sign-In verification failed.',
        };
      },
      onForgotPassword: async ({ email }) => {
        if (!email) return { ok: false, error: 'Enter your account email.' };
        const res = await cloudApi.forgotPassword({ email });
        return res.ok ? { ok: true, message: res.data?.message } : { ok: false, error: res.error };
      },
      onResetPassword: async ({ email, code, newPassword }) => {
        if (!email || !code || newPassword.length < 6) {
          return { ok: false, error: 'Enter email, reset code, and 6+ char new password.' };
        }
        const res = await cloudApi.resetPassword({ email, code, newPassword });
        return res.ok ? { ok: true } : { ok: false, error: res.error };
      },
    });
  }

  /* ===========================================================
     LUCKY SPIN, MILESTONE CHEST, DAILY BONUS, QUESTS
     =========================================================== */
  pickWeightedSpinIndex() {
    const total = SPIN_PRIZES.reduce((s, p) => s + p.weight, 0);
    let r = Math.random() * total;
    for (let i = 0; i < SPIN_PRIZES.length; i++) {
      r -= SPIN_PRIZES[i].weight;
      if (r <= 0) return i;
    }
    return 0;
  }

  grantSpinPrize(idx) {
    const prize = SPIN_PRIZES[idx];
    if (!prize) return;
    if (prize.type === 'coins') this.state.coins += prize.amount;
    else if (prize.type === 'undo') this.state.freeUndoTokens = (this.state.freeUndoTokens || 0) + prize.amount;
    else if (prize.type === 'hint') this.state.freeHintTokens = (this.state.freeHintTokens || 0) + prize.amount;
    else if (prize.type === 'shuffle') this.state.freeShuffleTokens = (this.state.freeShuffleTokens || 0) + prize.amount;
    this.state.playerStats.totalSpins = (this.state.playerStats.totalSpins || 0) + 1;
    this.incrementQuestProgress('spins', 1);
    audio.playWin();
    haptics.success();
    this.saveState();
    this.renderHub();
    cloudApi.trackEvent(this.state, 'lucky_spin', { prize: prize.id });
  }

  openSpinModal() {
    this.modals.openSpinWheel({
      state: this.state,
      onSpinFree: async () => {
        const today = getTodayDateKey();
        if (this.state.lastFreeSpinDate === today) return null;
        this.state.lastFreeSpinDate = today;
        const idx = this.pickWeightedSpinIndex();
        this.grantSpinPrize(idx);
        return idx;
      },
      onSpinAd: async () => {
        const ok = await admob.showRewarded('Lucky Spin Bonus');
        if (!ok) return null;
        this.state.extraSpinsUsedToday = (this.state.extraSpinsUsedToday || 0) + 1;
        const idx = this.pickWeightedSpinIndex();
        this.grantSpinPrize(idx);
        return idx;
      },
    });
  }

  claimMilestoneChest() {
    const passed = (this.state.completedLevels || []).length;
    const claimed = this.state.milestoneChestClaimedCount || 0;
    const earned = Math.floor(passed / LEVEL_MILESTONE_STEP);
    if (earned <= claimed) {
      this.showToast(`Pass ${LEVEL_MILESTONE_STEP - (passed % LEVEL_MILESTONE_STEP)} more levels to unlock!`);
      return;
    }
    this.state.milestoneChestClaimedCount = claimed + 1;
    this.state.coins += 200;
    this.state.freeUndoTokens = (this.state.freeUndoTokens || 0) + 1;
    this.state.freeHintTokens = (this.state.freeHintTokens || 0) + 1;
    audio.playWin();
    haptics.success();
    this.saveState();
    this.renderHub();
    this.showToast('🎁 Chest Opened! +200 Coins, +1 Undo, +1 Hint!');
  }

  /* ===========================================================
     GAMEPLAY ENGINE, ANIMATIONS & SMART 7-LEVEL AD FLOW
     =========================================================== */
  showGameScreen({ showLevelIntro = true } = {}) {
    // Safety auto-heal in case a stale already-solved board was loaded
    if (
      !Array.isArray(this.state.tubes) ||
      this.state.tubes.length === 0 ||
      (!this.state.isBoardCompleted && isBoardSolved(this.state.tubes, this.state.capacity))
    ) {
      this.prepareLevelData(this.state.currentLevel, this.state.boardMode, this.state.dailyDateKey);
    }
    this.activeScreen = 'game';
    this.els.hubScreen.classList.add('hidden');
    this.els.gameScreen.classList.remove('hidden');
    this.shouldAnimateIntro = showLevelIntro;
    this.renderAll();
    this.shouldAnimateIntro = false;
    this.checkAndHandleStuck({ openModal: false });
    if (showLevelIntro) this.playLevelStartBanner();
  }

  playLevelStartBanner() {
    const cfg = this.getCurrentLevelConfig();
    this.els.lsEyebrow.textContent =
      cfg.mode === 'daily'
        ? 'DAILY CHALLENGE'
        : cfg.isBoss
          ? 'GRAND BOSS • 3X COINS'
          : cfg.isUnlimited
            ? 'UNLIMITED MODE'
            : (cfg.title || 'READY TO POUR').toUpperCase();
    this.els.lsTitle.textContent = cfg.mode === 'daily' ? cfg.dateKey : `LEVEL ${cfg.level}`;
    this.els.levelStartToast.classList.remove('hidden');
    this.els.levelStartToast.style.animation = 'none';
    this.els.levelStartToast.getBoundingClientRect();
    this.els.levelStartToast.style.animation = '';
    clearTimeout(this.levelStartTimer);
    this.levelStartTimer = setTimeout(() => {
      this.els.levelStartToast.classList.add('hidden');
    }, 1100);
  }

  applySettings() {
    const s = this.state.settings;
    audio.applySettings(s);
    haptics.setEnabled(s.hapticsEnabled);
    document.body.classList.toggle('colorblind-mode', !!s.colorblindMode);
    document.body.classList.toggle('fast-anim', !!s.fastAnimations);
    document.body.classList.toggle('no-ambient-fx', !s.ambientEffectsEnabled);
    this.updateSoundButtonIcon();
  }

  updateSoundButtonIcon() {
    const btn = document.getElementById('home-btn-sound');
    if (!btn) return;
    const isMuted = !this.state.settings.bgmEnabled && !this.state.settings.sfxEnabled;
    btn.innerHTML = isMuted ? ICONS.soundMuted : ICONS.sound;
    btn.classList.toggle('is-muted', isMuted);
    btn.setAttribute('aria-label', isMuted ? 'Sound Muted' : 'Sound On');
  }

  applyEquippedTheme() {
    const theme = THEME_MAP[this.state.equippedTheme] || AMBIENT_THEMES[0];
    if (theme.bgGrad) {
      document.body.style.setProperty('--bg-grad', theme.bgGrad);
      document.documentElement.style.setProperty('--bg-grad', theme.bgGrad);
    }
    renderThemeScene(this.els.themeSceneLayer, theme.id);
  }

  getCurrentLevelConfig() {
    return getLevelConfig(this.state.currentLevel, this.state.boardMode, this.state.dailyDateKey);
  }

  prepareLevelData(levelNum, mode = 'standard', dateKey = null) {
    const lvlData = generateLevel(levelNum, mode, dateKey);
    this.state.currentLevel = mode === 'standard' ? levelNum : this.state.currentLevel;
    this.state.boardMode = mode;
    this.state.dailyDateKey = dateKey;
    this.state.tubes = lvlData.tubes;
    this.state.mysteryRevealed = lvlData.mysteryRevealed;
    this.state.veiledCounts = lvlData.veiledCounts || lvlData.tubes.map(() => 0);
    this.state.stoneCounts = lvlData.stoneCounts || lvlData.tubes.map(() => 0);
    this.state.crateTargets = lvlData.crateTargets || [];
    this.state.cratesCompleted = lvlData.cratesCompleted || [];
    this.state.showcaseSkin = lvlData.showcaseSkin || null;
    this.state.centerpieceVessel = lvlData.centerpieceVessel || null;
    this.state.centerpieceIndex = typeof lvlData.centerpieceIndex === 'number' ? lvlData.centerpieceIndex : -1;
    this.state.capacity = lvlData.capacity;
    this.state.undoStack = [];
    this.state.extraTubesAdded = 0;
    this.state.moveCount = 0;
    this.state.isBoardCompleted = false;
    this.state.freeUndosLeft = 3;
    this.state.restartsOnCurrentLevel = 0;
    this.state.rewardedWatchedThisLevel = false;
    this.state.usedUndoThisLevel = false;
    this.state.consecutiveNoUndoBottles = 0;
    this.state.bestComboThisLevel = 0;
    this.selectedTube = -1;
    this.hintPair = null;
    this.busyTubes.clear();
    this.activePours = 0;
    this.newlyReceivedTube = -1;
    this.saveState();
  }

  startLevel(levelNum, mode = 'standard', dateKey = null) {
    this.prepareLevelData(levelNum, mode, dateKey);
    this.showGameScreen({ showLevelIntro: true });
    cloudApi.trackEvent(this.state, 'level_start', { level: levelNum, mode });
  }

  restartCurrentLevel() {
    const cfg = this.getCurrentLevelConfig();
    const lvlData = generateLevel(cfg.level, cfg.mode, cfg.dateKey);
    this.state.tubes = lvlData.tubes;
    this.state.mysteryRevealed = lvlData.mysteryRevealed;
    this.state.veiledCounts = lvlData.veiledCounts || lvlData.tubes.map(() => 0);
    this.state.stoneCounts = lvlData.stoneCounts || lvlData.tubes.map(() => 0);
    this.state.crateTargets = lvlData.crateTargets || [];
    this.state.cratesCompleted = lvlData.cratesCompleted || [];
    this.state.showcaseSkin = lvlData.showcaseSkin || null;
    this.state.centerpieceVessel = lvlData.centerpieceVessel || null;
    this.state.centerpieceIndex = typeof lvlData.centerpieceIndex === 'number' ? lvlData.centerpieceIndex : -1;
    this.state.capacity = lvlData.capacity;
    this.state.undoStack = [];
    this.state.extraTubesAdded = 0;
    this.state.moveCount = 0;
    this.state.isBoardCompleted = false;
    this.state.freeUndosLeft = 3;
    this.state.restartsOnCurrentLevel = (this.state.restartsOnCurrentLevel || 0) + 1;
    this.state.usedUndoThisLevel = false;
    this.state.consecutiveNoUndoBottles = 0;
    this.state.bestComboThisLevel = 0;
    this.selectedTube = -1;
    this.hintPair = null;
    this.busyTubes.clear();
    this.activePours = 0;
    this.newlyReceivedTube = -1;

    audio.playDeselect();
    haptics.tap();
    this.saveState();
    this.shouldAnimateIntro = true;
    this.renderAll();
    this.shouldAnimateIntro = false;
    this.checkAndHandleStuck({ openModal: false });

    if (this.state.restartsOnCurrentLevel >= 3) {
      this.showToast('Skip Level unlocked in the bottom bar!');
    }
  }

  saveState() {
    persistSave(this.state);
  }

  showToast(msg) {
    this.els.toast.textContent = msg;
    this.els.toast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.els.toast.classList.add('hidden'), 2400);
  }

  showComboBanner(comboCount, bonusCoins) {
    this.els.comboText.textContent = `${comboCount}x FLOW COMBO! +${bonusCoins} Coins`;
    this.els.comboBanner.classList.remove('hidden');
    this.els.comboBanner.style.animation = 'none';
    this.els.comboBanner.getBoundingClientRect();
    this.els.comboBanner.style.animation = '';
    clearTimeout(this.comboTimer);
    this.comboTimer = setTimeout(() => this.els.comboBanner.classList.add('hidden'), 1800);
  }

  incrementQuestProgress(type, amount = 1) {
    const quests = this.state.dailyMissions?.quests;
    if (!quests) return;
    for (const q of quests) {
      if (q.type === type && !q.claimed) {
        q.progress = Math.min(q.target, q.progress + amount);
      }
    }
  }

  renderHUD() {
    const cfg = this.getCurrentLevelConfig();
    this.els.hudLevelTitle.textContent =
      cfg.mode === 'daily' ? `Daily ${cfg.dateKey.slice(5)}` : `Level ${cfg.level}`;
    this.els.hudSolvedCount.textContent = `${(this.state.completedLevels || []).length} Passed`;
    this.els.hudMoves.textContent = `${this.state.moveCount} Moves`;
    this.els.hudCoins.textContent = formatCoinBalance(this.state.coins);

    const tags = [];
    if (cfg.mode === 'daily') tags.push('<span class="tag-chip daily">Daily Challenge</span>');
    if (cfg.isBoss) tags.push('<span class="tag-chip boss">Boss • 3x Coins</span>');
    if (cfg.isUnlimited) tags.push('<span class="tag-chip daily">Unlimited</span>');
    if (cfg.isTall) tags.push('<span class="tag-chip tall">5-Layer Tall</span>');
    if (cfg.hasCrates) tags.push('<span class="tag-chip daily">Color Crates</span>');
    if ((this.state.veiledCounts || []).some((v) => v > 0)) tags.push('<span class="tag-chip mystery">Rope Veil</span>');
    if ((this.state.stoneCounts || []).some((s) => s > 0)) tags.push('<span class="tag-chip tall">Vine Seal</span>');
    if (cfg.hasMystery) tags.push('<span class="tag-chip mystery">Mystery ?</span>');
    this.els.subTags.innerHTML = tags.join('');

    renderCratesTray({
      trayEl: this.els.cratesTray,
      crateTargets: this.state.crateTargets || [],
      cratesCompleted: this.state.cratesCompleted || [],
    });

    const totalUndos = this.state.freeUndosLeft + (this.state.freeUndoTokens || 0);
    this.els.badgeUndo.textContent = totalUndos > 0 ? String(totalUndos) : '+5 AD';
    this.els.badgeUndo.classList.toggle('ad-tag', totalUndos <= 0);
    this.els.btnUndo.disabled = this.state.undoStack.length === 0;

    const totalHints = this.state.freeHintTokens || 0;
    this.els.badgeHint.textContent = totalHints > 0 ? String(totalHints) : 'AD';
    this.els.badgeHint.classList.toggle('ad-tag', totalHints <= 0);

    const extraLeft = 2 - (this.state.extraTubesAdded || 0);
    this.els.btnAddTube.disabled = extraLeft <= 0;
    this.els.badgeTube.textContent = extraLeft > 0 ? 'AD/COIN' : 'MAX';

    const totalShuf = this.state.freeShuffleTokens || 0;
    this.els.badgeShuffle.textContent = totalShuf > 0 ? String(totalShuf) : 'AD';
    this.els.badgeShuffle.classList.toggle('ad-tag', totalShuf <= 0);

    const totalMagic = (this.state.freeUnlockTokens || 0) + (this.state.freeMagnetTokens || 0);
    if (this.els.badgeMagic) {
      this.els.badgeMagic.textContent = totalMagic > 0 ? String(totalMagic) : 'COIN';
      this.els.badgeMagic.classList.toggle('ad-tag', totalMagic <= 0);
    }

    this.els.btnSkip.classList.toggle(
      'hidden',
      (this.state.restartsOnCurrentLevel || 0) < 3 || cfg.mode === 'daily'
    );
  }

  renderAll() {
    this.renderHUD();
    const cfg = this.getCurrentLevelConfig();
    const animateIntroNow = this.shouldAnimateIntro;
    renderBoard({
      boardEl: this.els.board,
      tubes: this.state.tubes,
      mysteryRevealed: this.state.mysteryRevealed,
      veiledCounts: this.state.veiledCounts || [],
      stoneCounts: this.state.stoneCounts || [],
      capacity: this.state.capacity,
      selectedIndex: this.selectedTube,
      hintPair: this.hintPair,
      equippedSkin: this.state.equippedTubeSkin,
      centerpieceVessel: this.state.centerpieceVessel ?? cfg.centerpieceVessel ?? null,
      centerpieceIndex:
        typeof this.state.centerpieceIndex === 'number' && this.state.centerpieceIndex >= 0
          ? this.state.centerpieceIndex
          : (cfg.centerpieceVessel ? this.state.tubes.length - 1 : -1),
      newlyReceivedTubeIndex: this.newlyReceivedTube,
      animateIntro: animateIntroNow,
      onTubeClick: (idx) => this.handleTubeClick(idx),
    });
    this.newlyReceivedTube = -1;

    // Crucial fix: strip .level-intro right after intro finishes so animation fill-mode NEVER blocks the 1st pour!
    clearTimeout(this.introCleanupTimer);
    if (animateIntroNow) {
      this.introCleanupTimer = setTimeout(() => {
        this.els.board?.classList.remove('level-intro');
      }, 540);
    }
  }

  refreshTubeInPlace(idx, { justCompleted = false, justUnlocked = false } = {}) {
    const cfg = this.getCurrentLevelConfig();
    const cpIdx =
      typeof this.state.centerpieceIndex === 'number' && this.state.centerpieceIndex >= 0
        ? this.state.centerpieceIndex
        : (cfg.centerpieceVessel ? this.state.tubes.length - 1 : -1);
    const cpVessel = this.state.centerpieceVessel ?? cfg.centerpieceVessel ?? null;
    const isCp = Boolean(cpVessel) && idx === cpIdx;
    return refreshSingleTubeWrap({
      boardEl: this.els.board,
      idx,
      tube: this.state.tubes[idx],
      mysteryRow: this.state.mysteryRevealed[idx] || [],
      capacity: this.state.capacity,
      selectedIndex: this.selectedTube,
      hintPair: this.hintPair,
      equippedSkin: this.state.equippedTubeSkin,
      veilCount: this.state.veiledCounts?.[idx] || 0,
      stoneCount: this.state.stoneCounts?.[idx] || 0,
      locked: isTubeLocked(idx, this.state.veiledCounts, this.state.stoneCounts),
      isCenterpiece: isCp,
      centerpieceVessel: cpVessel,
      justCompleted,
      justUnlocked,
      onTubeClick: (clickedIdx) => this.handleTubeClick(clickedIdx),
    });
  }

  /**
   * Instant <1ms DOM selection update — clean minimal lift, ZERO target spoilers so the puzzle stays brain-teasing!
   */
  updateSelectionVisuals() {
    this.els.board?.classList.remove('level-intro');
    const wraps = this.els.board.querySelectorAll('.tube-wrap');
    wraps.forEach((w) => {
      const i = Number(w.dataset.index);
      if (this.busyTubes.has(i)) return;
      const isSel = i === this.selectedTube;
      w.classList.toggle('selected', isSel);
      w.classList.remove('valid-target');
      const outline = w.querySelector('.bottle-outline');
      if (outline) {
        outline.setAttribute('stroke', isSel ? 'rgba(255, 244, 185, 0.96)' : 'rgba(232, 246, 255, 0.94)');
        outline.setAttribute('stroke-width', isSel ? '2.8' : '2.4');
      }
    });
  }

  /**
   * Bulletproof Always-On Deadlock & Ping-Pong Loop Detection:
   * Shows the pulsing Stuck Warning Pill AND pops up the Rescue Modal (Watch Ad OR Coins +1 Bottle).
   */
  checkAndHandleStuck({ openModal = false } = {}) {
    clearTimeout(this.stuckModalTimer);
    if (this.state.isBoardCompleted || !Array.isArray(this.state.tubes) || this.state.tubes.length === 0) {
      this.isBoardStuck = false;
      this.els.stuckAlertPill?.classList.add('hidden');
      return false;
    }

    const cap = this.state.capacity;
    if (isBoardSolved(this.state.tubes, cap)) {
      this.isBoardStuck = false;
      this.els.stuckAlertPill?.classList.add('hidden');
      return false;
    }

    const stuck = !hasUsefulProgressMove(
      this.state.tubes,
      cap,
      this.state.veiledCounts || [],
      this.state.stoneCounts || []
    );

    this.isBoardStuck = stuck;
    this.els.stuckAlertPill?.classList.toggle('hidden', !stuck);

    if (stuck && openModal && this.activeScreen === 'game' && !this.isAccountBanned) {
      this.stuckModalTimer = setTimeout(() => {
        if (this.isBoardStuck && !this.state.isBoardCompleted && this.activePours === 0) {
          audio.playInvalid();
          haptics.warning();
          this.openRescueStuckModal();
        }
      }, 240);
    }
    return stuck;
  }

  openRescueStuckModal() {
    if (this.isAccountBanned || this.state.isBoardCompleted) return;
    const used = this.state.extraTubesAdded || 0;
    const coinCost = used === 0 ? 300 : 500;
    this.modals.openStuckModal({
      coinCost,
      currentCoins: this.state.coins || 0,
      extraAdded: used,
      onWatchAdTube: () => this.executeWatchAdExtraTube(),
      onBuyCoinTube: () => this.executeBuyCoinExtraTube(coinCost),
      onAddTube: () => this.handleAddExtraTube(),
      onShuffle: () => this.handleShuffle(),
      onUndo: () => this.handleUndo(),
      onRestart: () => this.restartCurrentLevel(),
    });
  }

  handleTubeClick(idx) {
    if (this.isAccountBanned || this.state.isBoardCompleted) return;

    // Concurrent multi-pour rule: ONLY block bottles currently participating in an active pour!
    // All other bottles remain 100% interactive so you can chain multiple pours in parallel!
    if (this.busyTubes.has(idx)) return;

    const tubes = this.state.tubes;
    const cap = this.state.capacity;
    const veiled = this.state.veiledCounts || [];
    const stones = this.state.stoneCounts || [];

    if (isTubeLocked(idx, veiled, stones)) {
      audio.playInvalid();
      haptics.warning();
      const wrap = this.els.board.querySelector(`.tube-wrap[data-index="${idx}"]`);
      if (wrap) {
        wrap.classList.remove('invalid-shake');
        void wrap.offsetWidth;
        wrap.classList.add('invalid-shake');
      }
      return;
    }

    if (this.selectedTube === -1) {
      if (tubes[idx].length === 0 || isTubeCompleted(tubes[idx], cap)) {
        if (this.isBoardStuck) this.openRescueStuckModal();
        return;
      }
      // If board is completely out of useful moves, pop up rescue help right away on tap!
      if (this.isBoardStuck && !hasAnyValidMove(tubes, cap, veiled, stones)) {
        audio.playInvalid();
        haptics.warning();
        this.openRescueStuckModal();
        return;
      }
      this.selectedTube = idx;
      audio.playSelect();
      haptics.tap();
      this.updateSelectionVisuals();
      return;
    }

    if (this.selectedTube === idx) {
      this.selectedTube = -1;
      audio.playDeselect();
      this.updateSelectionVisuals();
      return;
    }

    const srcIdx = this.selectedTube;
    const dstIdx = idx;
    if (this.busyTubes.has(srcIdx) || this.busyTubes.has(dstIdx)) {
      this.selectedTube = -1;
      this.updateSelectionVisuals();
      return;
    }

    if (!canPour(tubes, srcIdx, dstIdx, cap, veiled, stones)) {
      audio.playInvalid();
      haptics.warning();
      const dstWrap = this.els.board.querySelector(`.tube-wrap[data-index="${dstIdx}"]`);
      if (dstWrap) {
        dstWrap.classList.remove('invalid-shake');
        void dstWrap.offsetWidth;
        dstWrap.classList.add('invalid-shake');
      }
      this.selectedTube = tubes[dstIdx].length > 0 && !isTubeCompleted(tubes[dstIdx], cap) ? dstIdx : -1;
      this.updateSelectionVisuals();
      if (this.isBoardStuck) {
        this.openRescueStuckModal();
      }
      return;
    }

    // Snapshot undo BEFORE mutating state so parallel pours stay 100% atomic!
    this.state.undoStack.push({
      tubes: cloneTubes(tubes),
      mysteryRevealed: cloneRevealed(this.state.mysteryRevealed),
      veiledCounts: (this.state.veiledCounts || []).slice(),
      stoneCounts: (this.state.stoneCounts || []).slice(),
      cratesCompleted: (this.state.cratesCompleted || []).slice(),
    });
    if (this.state.undoStack.length > 40) this.state.undoStack.shift();

    const amount = getPourAmount(tubes[srcIdx], tubes[dstIdx], cap);
    const pouringColor = tubes[srcIdx][tubes[srcIdx].length - 1];
    const targetBeforeLen = tubes[dstIdx].length;
    const dstSkinId =
      this.els.board.querySelector(`.tube-wrap[data-index="${dstIdx}"]`)?.dataset.skinId ||
      this.state.equippedTubeSkin;

    // Commit logical move immediately so other parallel moves see exact valid board state!
    const movedColors = this.state.tubes[srcIdx].splice(this.state.tubes[srcIdx].length - amount, amount);
    this.state.tubes[dstIdx].push(...movedColors);
    this.state.mysteryRevealed[srcIdx].splice(this.state.mysteryRevealed[srcIdx].length - amount, amount);
    for (let k = 0; k < amount; k++) this.state.mysteryRevealed[dstIdx].push(true);
    revealTopIfNeeded(this.state.tubes, this.state.mysteryRevealed, srcIdx);

    this.state.moveCount++;
    this.state.playerStats.totalPours++;
    this.incrementQuestProgress('pours', 1);

    // Check bottle completion & lock breaks atomically
    let didCompleteDst = false;
    let doneColor = null;
    let comboVal = 1;
    let comboBonus = 0;
    let unlockedIndices = [];

    if (isTubeCompleted(this.state.tubes[dstIdx], cap)) {
      didCompleteDst = true;
      doneColor = this.state.tubes[dstIdx][0];
      this.state.playerStats.totalBottlesCompleted++;
      this.incrementQuestProgress('tubes_completed', 1);
      this.state.consecutiveNoUndoBottles = (this.state.consecutiveNoUndoBottles || 0) + 1;
      comboVal = Math.min(4, this.state.consecutiveNoUndoBottles);

      if ((this.state.crateTargets || []).includes(doneColor)) {
        if (!this.state.cratesCompleted.includes(doneColor)) {
          this.state.cratesCompleted.push(doneColor);
        }
      }

      unlockedIndices = advanceLocksOnBottleComplete(this.state.veiledCounts, this.state.stoneCounts);

      if (comboVal >= 2) {
        this.state.bestComboThisLevel = Math.max(this.state.bestComboThisLevel || 0, comboVal);
        comboBonus = comboVal * 10;
        this.state.coins += comboBonus;
        this.incrementQuestProgress('combos', 1);
      }
    }

    // Lock ONLY these two bottles while their real-life pour animates!
    this.busyTubes.add(srcIdx);
    this.busyTubes.add(dstIdx);
    this.activePours++;
    this.selectedTube = -1;
    this.hintPair = null;
    this.saveState();
    this.renderHUD();

    const speedFactor = this.state.settings.fastAnimations ? 0.62 : 1;
    const pourDurationMs = Math.round(Math.min(660, (380 + amount * 85) * speedFactor));
    setTimeout(() => audio.playPour(pourDurationMs), Math.round(160 * speedFactor));
    haptics.tap();

    // Launch non-blocking concurrent pour animation!
    this.runConcurrentPourAnimation({
      srcIdx,
      dstIdx,
      pouringColor,
      amount,
      cap,
      targetBeforeLen,
      dstSkinId,
      didCompleteDst,
      doneColor,
      comboVal,
      comboBonus,
      unlockedIndices,
    });
  }

  async runConcurrentPourAnimation({
    srcIdx,
    dstIdx,
    pouringColor,
    amount,
    cap,
    targetBeforeLen,
    dstSkinId,
    didCompleteDst,
    doneColor,
    comboVal,
    comboBonus,
    unlockedIndices,
  }) {
    try {
      await animatePourTransition({
        boardEl: this.els.board,
        svgEl: this.els.pourSvg,
        sourceIdx: srcIdx,
        targetIdx: dstIdx,
        colorId: pouringColor,
        amount,
        capacity: cap,
        targetBeforeLen,
        skinId: dstSkinId,
        fastMode: this.state.settings.fastAnimations,
      });

      // Refresh ONLY the two affected bottles in-place (keeps any other active parallel pours untouched!)
      this.refreshTubeInPlace(srcIdx);
      this.refreshTubeInPlace(dstIdx, { justCompleted: didCompleteDst });

      if (didCompleteDst) {
        audio.playTubeComplete(comboVal);
        haptics.bottleComplete();
        playBottleCompleteBurst(this.els.board, this.els.pourSvg, dstIdx, doneColor);

        if (comboBonus > 0) {
          this.showComboBanner(comboVal, comboBonus);
        }

        // Update any locked bottles whose counter changed or broke open — gorgeous visual burst, NO ugly text!
        const allLockedOrUnlocked = new Set(unlockedIndices);
        for (let i = 0; i < this.state.tubes.length; i++) {
          if (i !== srcIdx && i !== dstIdx && !this.busyTubes.has(i)) {
            const w = this.els.board.querySelector(`.tube-wrap[data-index="${i}"]`);
            if (w && (w.classList.contains('tube-locked') || allLockedOrUnlocked.has(i))) {
              const justUnl = allLockedOrUnlocked.has(i);
              this.refreshTubeInPlace(i, { justUnlocked: justUnl });
              if (justUnl) {
                playUnlockBurst(this.els.board, this.els.pourSvg, i);
              }
            }
          }
        }
        if (unlockedIndices.length > 0) {
          audio.playUnlock();
        }
      }
    } finally {
      this.busyTubes.delete(srcIdx);
      this.busyTubes.delete(dstIdx);
      this.activePours = Math.max(0, this.activePours - 1);
      this.renderHUD();

      if (this.activePours === 0 && !this.state.isBoardCompleted) {
        if (isBoardSolved(this.state.tubes, cap)) {
          this.isBoardStuck = false;
          this.els.stuckAlertPill?.classList.add('hidden');
          this.handleLevelWin();
        } else {
          this.checkAndHandleStuck({ openModal: true });
        }
      }
    }
  }

  handleLevelWin() {
    const cfg = this.getCurrentLevelConfig();
    const reward = computeLevelReward(cfg, this.state.bestComboThisLevel);
    const starsEarned = calculateLevelStars(
      this.state.moveCount,
      cfg.colorCount,
      this.state.usedUndoThisLevel
    );

    this.state.coins += reward;
    this.state.isBoardCompleted = true;
    this.state.playerStats.levelsSolved++;
    this.state.playerStats.winStreak++;
    this.state.playerStats.bestWinStreak = Math.max(
      this.state.playerStats.bestWinStreak,
      this.state.playerStats.winStreak
    );

    // Track consecutive levels without ads for Smart Force-Interstitial every 7 levels
    // (Resets to 0 immediately if the player watched ANY rewarded ad!)
    if (this.state.rewardedWatchedThisLevel) {
      this.state.levelsSinceLastAd = 0;
    } else {
      this.state.levelsSinceLastAd = (this.state.levelsSinceLastAd || 0) + 1;
    }

    if (cfg.mode === 'standard') {
      if (!this.state.completedLevels.includes(cfg.level)) {
        this.state.completedLevels.push(cfg.level);
      }
      const prevStars = this.state.levelStars[cfg.level] || 0;
      this.state.levelStars[cfg.level] = Math.max(prevStars, starsEarned);
      this.state.unlockedLevel = Math.max(this.state.unlockedLevel || 1, cfg.level + 1);
    }

    this.incrementQuestProgress('levels_won', 1);
    if (!this.state.usedUndoThisLevel) this.incrementQuestProgress('no_undo_wins', 1);
    if (cfg.isBoss) this.incrementQuestProgress('boss_wins', 1);

    if (cfg.mode === 'daily' && cfg.dateKey) {
      if (!this.state.dailyCalendarCompleted.includes(cfg.dateKey)) {
        this.state.dailyCalendarCompleted.push(cfg.dateKey);
      }
    }

    this.saveState();
    cloudApi.trackEvent(this.state, 'level_complete', {
      level: cfg.level,
      mode: cfg.mode,
      moves: this.state.moveCount,
      stars: starsEarned,
      coins: reward,
    });
    this.syncCloudSafe();

    audio.playWin();
    haptics.success();
    burstConfetti(this.els.confetti);

    setTimeout(() => {
      this.modals.openLevelComplete({
        levelConfig: cfg,
        baseCoins: reward,
        starsEarned,
        bestCombo: this.state.bestComboThisLevel || 0,
        moves: this.state.moveCount,
        totalSolved: (this.state.completedLevels || []).length,
        onDoubleCoins: async (extra) => {
          const ok = await admob.showRewarded(`2x Coins (+${extra})`);
          if (ok) {
            this.state.coins += extra;
            this.state.levelsSinceLastAd = 0;
            audio.playCoin();
            this.saveState();
            this.renderHUD();
            cloudApi.syncGameSave(this.state);
          }
          return ok;
        },
        onNextLevel: async () => {
          // Force short interstitial after 7 consecutive passed levels ONLY if player watched zero rewarded ads!
          await admob.showInterstitialIfEligible({
            levelsSinceLastAd: this.state.levelsSinceLastAd || 0,
            rewardedWatchedThisLevel: this.state.rewardedWatchedThisLevel,
            noAdsPurchased: this.isAdFreeActive(),
          });
          if (cfg.mode === 'daily') {
            this.prepareLevelData(this.state.unlockedLevel || 1, 'standard', null);
            this.showHubScreen('map');
          } else {
            this.startLevel(cfg.level + 1, 'standard', null);
          }
        },
        onReplay: () => this.startLevel(cfg.level, cfg.mode, cfg.dateKey),
        onGoHome: () => {
          if (cfg.mode === 'standard') {
            this.prepareLevelData(cfg.level + 1, 'standard', null);
          } else {
            this.prepareLevelData(this.state.unlockedLevel || 1, 'standard', null);
          }
          this.mapChapter = Math.floor(((this.state.unlockedLevel || 1) - 1) / 50);
          this.showHubScreen('map');
        },
      });
    }, 480);
  }

  async handleUndo() {
    if (this.activePours > 0 || this.state.undoStack.length === 0) return;

    if (this.state.freeUndosLeft > 0) {
      this.state.freeUndosLeft--;
    } else if ((this.state.freeUndoTokens || 0) > 0) {
      this.state.freeUndoTokens--;
    } else {
      const earned = await admob.showRewarded('+5 Undos');
      if (!earned) return;
      this.state.freeUndosLeft += 4;
      this.showToast('+5 Undos Added!');
    }

    const snap = this.state.undoStack.pop();
    this.state.tubes = snap.tubes;
    this.state.mysteryRevealed = snap.mysteryRevealed;
    if (snap.veiledCounts) this.state.veiledCounts = snap.veiledCounts;
    if (snap.stoneCounts) this.state.stoneCounts = snap.stoneCounts;
    if (snap.cratesCompleted) this.state.cratesCompleted = snap.cratesCompleted;
    this.state.consecutiveNoUndoBottles = 0;
    this.state.usedUndoThisLevel = true;
    this.selectedTube = -1;

    audio.playDeselect();
    haptics.tap();
    this.saveState();
    this.renderAll();
    this.checkAndHandleStuck({ openModal: false });
  }

  commitAddSingleEmptyTube(label = 'Added +1 Empty Bottle!') {
    this.state.extraTubesAdded = (this.state.extraTubesAdded || 0) + 1;
    this.state.tubes.push([]);
    this.state.mysteryRevealed.push([]);
    if (Array.isArray(this.state.veiledCounts)) this.state.veiledCounts.push(0);
    if (Array.isArray(this.state.stoneCounts)) this.state.stoneCounts.push(0);
    this.selectedTube = -1;
    audio.playCoin();
    haptics.success();
    this.saveState();
    this.renderAll();
    this.checkAndHandleStuck({ openModal: false });
    this.showToast(label);
  }

  async executeWatchAdExtraTube() {
    if (this.isAdBusy || this.activePours > 0 || this.isAccountBanned) return;
    if ((this.state.extraTubesAdded || 0) >= 2) {
      this.showToast('Maximum 2 extra bottles per level!');
      return;
    }
    this.isAdBusy = true;
    this.els.btnAddTube.disabled = true;
    try {
      const earned = await admob.showRewarded('+1 Extra Bottle');
      if (!earned) return;
      this.commitAddSingleEmptyTube('Added +1 Empty Bottle!');
    } finally {
      this.isAdBusy = false;
      this.renderHUD();
    }
  }

  executeBuyCoinExtraTube(coinCost) {
    if (this.activePours > 0 || this.isAccountBanned) return;
    if ((this.state.extraTubesAdded || 0) >= 2) {
      this.showToast('Maximum 2 extra bottles per level!');
      return;
    }
    if ((this.state.coins || 0) < coinCost) {
      audio.playInvalid();
      this.showToast(`Need ${coinCost - (this.state.coins || 0)} more coins!`);
      return;
    }
    this.state.coins -= coinCost;
    this.commitAddSingleEmptyTube(`Bought +1 Empty Bottle (-${coinCost} Coins)!`);
    this.scheduleCloudSync(true);
  }

  async handleAddExtraTube() {
    if (this.activePours > 0 || this.isAdBusy || this.isAccountBanned) return;
    const used = this.state.extraTubesAdded || 0;
    if (used >= 2) {
      this.showToast('Maximum 2 extra bottles per level!');
      return;
    }

    const coinCost = used === 0 ? 300 : 500;
    this.modals.openAddTubeModal({
      coinCost,
      currentCoins: this.state.coins || 0,
      extraAdded: used,
      onWatchAd: () => this.executeWatchAdExtraTube(),
      onBuyCoins: () => this.executeBuyCoinExtraTube(coinCost),
    });
  }

  async handleShuffle() {
    if (this.activePours > 0) return;

    let authorized = false;
    if ((this.state.freeShuffleTokens || 0) > 0) {
      this.state.freeShuffleTokens--;
      authorized = true;
    } else {
      const earned = await admob.showRewarded('Shuffle Board');
      if (earned) authorized = true;
    }

    if (!authorized) return;

    const next = shuffleActiveTubes(
      this.state.tubes,
      this.state.capacity,
      `${Date.now()}-${this.state.moveCount}`,
      this.state.veiledCounts,
      this.state.stoneCounts
    );

    if (!next) {
      this.showToast('Board cannot be shuffled further!');
      return;
    }

    this.state.tubes = next;
    this.state.mysteryRevealed = next.map((t) =>
      t.map((_, segIdx) => segIdx === t.length - 1 || !this.getCurrentLevelConfig().hasMystery)
    );
    this.selectedTube = -1;
    this.hintPair = null;

    audio.playCoin();
    haptics.success();
    this.saveState();
    this.shouldAnimateIntro = true;
    this.renderAll();
    this.shouldAnimateIntro = false;
    this.checkAndHandleStuck({ openModal: false });
    this.showToast('Board Shuffled!');
  }

  async handleHint() {
    if (this.activePours > 0) return;

    // If board is already stuck, don't waste the player's Hint — open Rescue Options directly!
    if (this.checkAndHandleStuck({ openModal: false })) {
      this.openRescueStuckModal();
      return;
    }

    if ((this.state.freeHintTokens || 0) > 0) {
      this.state.freeHintTokens--;
    } else {
      const earned = await admob.showRewarded('Smart Hint');
      if (!earned) return;
    }

    const solution = solveBoardHint(
      this.state.tubes,
      this.state.capacity,
      8000,
      this.state.veiledCounts,
      this.state.stoneCounts
    );
    if (!solution || solution.length === 0) {
      this.showToast('No direct path left — Add +1 Bottle or Shuffle!');
      this.renderHUD();
      this.openRescueStuckModal();
      return;
    }

    const [fromIdx, toIdx] = solution[0];
    this.hintPair = [fromIdx, toIdx];
    this.selectedTube = fromIdx;
    audio.playSelect();
    haptics.tap();
    this.saveState();
    this.renderAll();
    this.showToast(`Hint: Pour Bottle ${fromIdx + 1} → Bottle ${toIdx + 1}`);
  }

  async handleSkipLevel() {
    const cfg = this.getCurrentLevelConfig();
    if (cfg.mode !== 'standard') return;
    const earned = await admob.showRewarded('Skip Level');
    if (!earned) return;
    this.state.unlockedLevel = Math.max(this.state.unlockedLevel || 1, cfg.level + 1);
    this.startLevel(cfg.level + 1, 'standard', null);
  }

  handleOpenMagicModal() {
    if (this.activePours > 0 || this.isAccountBanned || this.state.isBoardCompleted) return;
    const hasLocks =
      (this.state.veiledCounts || []).some((v) => v > 0) ||
      (this.state.stoneCounts || []).some((s) => s > 0);
    audio.playSelect();
    this.modals.openMagicBoostersModal({
      unlockTokens: this.state.freeUnlockTokens || 0,
      magnetTokens: this.state.freeMagnetTokens || 0,
      unlockCoinCost: 1500,
      magnetCoinCost: 2500,
      currentCoins: this.state.coins || 0,
      hasLocks,
      onUseUnlock: () => this.executeBreakSealBooster(),
      onUseMagnet: () => this.executeColorMagnetBooster(),
    });
  }

  executeBreakSealBooster() {
    if (this.activePours > 0 || this.isAccountBanned) return;
    const veiled = this.state.veiledCounts || [];
    const stones = this.state.stoneCounts || [];
    let targetIdx = -1;
    for (let i = 0; i < this.state.tubes.length; i++) {
      if ((veiled[i] || 0) > 0 || (stones[i] || 0) > 0) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) {
      this.showToast('No locked bottles on this level!');
      return;
    }

    const coinCost = 1500;
    if ((this.state.freeUnlockTokens || 0) > 0) {
      this.state.freeUnlockTokens--;
    } else if ((this.state.coins || 0) >= coinCost) {
      this.state.coins -= coinCost;
      this.scheduleCloudSync(true);
    } else {
      audio.playInvalid();
      this.showToast(`Need ${(coinCost - (this.state.coins || 0)).toLocaleString()} more Coins!`);
      return;
    }

    this.state.undoStack.push({
      tubes: cloneTubes(this.state.tubes),
      mysteryRevealed: cloneRevealed(this.state.mysteryRevealed),
      veiledCounts: veiled.slice(),
      stoneCounts: stones.slice(),
      cratesCompleted: (this.state.cratesCompleted || []).slice(),
    });

    if (veiled[targetIdx] > 0) veiled[targetIdx] = 0;
    if (stones[targetIdx] > 0) stones[targetIdx] = 0;
    this.selectedTube = -1;
    this.saveState();
    this.renderHUD();
    this.refreshTubeInPlace(targetIdx, { justUnlocked: true });
    playUnlockBurst(this.els.board, this.els.pourSvg, targetIdx);
    audio.playUnlock();
    haptics.success();
    this.checkAndHandleStuck({ openModal: false });
    this.showToast('🔑 Seal Broken! Bottle Unlocked!');
  }

  async executeColorMagnetBooster() {
    if (this.activePours > 0 || this.isAccountBanned || this.state.isBoardCompleted) return;
    const tubes = this.state.tubes;
    const cap = this.state.capacity;
    const veiled = this.state.veiledCounts || [];
    const stones = this.state.stoneCounts || [];

    const colorCounts = {};
    for (let i = 0; i < tubes.length; i++) {
      if (isTubeLocked(i, veiled, stones) || isTubeCompleted(tubes[i], cap)) continue;
      for (const c of tubes[i]) colorCounts[c] = (colorCounts[c] || 0) + 1;
    }
    const candidateColor = Object.keys(colorCounts).find((c) => colorCounts[c] >= cap);
    if (!candidateColor) {
      this.showToast('Unlock sealed bottles first to use Color Magnet!');
      return;
    }

    let dstIdx = tubes.findIndex((t, i) => t.length === 0 && !isTubeLocked(i, veiled, stones));
    if (dstIdx === -1) {
      let bestScore = -1;
      for (let i = 0; i < tubes.length; i++) {
        if (isTubeLocked(i, veiled, stones) || isTubeCompleted(tubes[i], cap)) continue;
        const cnt = tubes[i].filter((c) => c === candidateColor).length;
        if (cnt > bestScore) {
          bestScore = cnt;
          dstIdx = i;
        }
      }
    }
    if (dstIdx === -1) {
      this.showToast('No available bottle for Color Magnet!');
      return;
    }

    const displaced = tubes[dstIdx].filter((c) => c !== candidateColor);
    let freeOtherSlots = 0;
    for (let i = 0; i < tubes.length; i++) {
      if (i === dstIdx || isTubeLocked(i, veiled, stones) || isTubeCompleted(tubes[i], cap)) continue;
      const nonCand = tubes[i].filter((c) => c !== candidateColor).length;
      freeOtherSlots += cap - nonCand;
    }
    if (freeOtherSlots < displaced.length) {
      this.showToast('Add +1 Bottle first so Color Magnet has space!');
      return;
    }

    const coinCost = 2500;
    if ((this.state.freeMagnetTokens || 0) > 0) {
      this.state.freeMagnetTokens--;
    } else if ((this.state.coins || 0) >= coinCost) {
      this.state.coins -= coinCost;
      this.scheduleCloudSync(true);
    } else {
      audio.playInvalid();
      this.showToast(`Need ${(coinCost - (this.state.coins || 0)).toLocaleString()} more Coins!`);
      return;
    }

    this.state.undoStack.push({
      tubes: cloneTubes(tubes),
      mysteryRevealed: cloneRevealed(this.state.mysteryRevealed),
      veiledCounts: veiled.slice(),
      stoneCounts: stones.slice(),
      cratesCompleted: (this.state.cratesCompleted || []).slice(),
    });

    let collected = 0;
    for (let i = 0; i < tubes.length; i++) {
      if (isTubeLocked(i, veiled, stones) || isTubeCompleted(tubes[i], cap)) continue;
      const kept = [];
      for (const c of tubes[i]) {
        if (c === candidateColor && collected < cap) collected++;
        else kept.push(c);
      }
      tubes[i] = kept;
    }
    const leftovers = tubes[dstIdx].slice();
    tubes[dstIdx] = Array(cap).fill(candidateColor);
    for (const drop of leftovers) {
      for (let i = 0; i < tubes.length; i++) {
        if (i === dstIdx || isTubeLocked(i, veiled, stones) || isTubeCompleted(tubes[i], cap)) continue;
        if (tubes[i].length < cap) {
          tubes[i].push(drop);
          break;
        }
      }
    }

    for (let i = 0; i < tubes.length; i++) {
      const row = this.state.mysteryRevealed[i] || [];
      this.state.mysteryRevealed[i] = tubes[i].map((_, idx) =>
        idx === tubes[i].length - 1 ? true : row[idx] !== false
      );
    }

    if ((this.state.crateTargets || []).includes(candidateColor) && !this.state.cratesCompleted.includes(candidateColor)) {
      this.state.cratesCompleted.push(candidateColor);
    }
    const unlockedNow = advanceLocksOnBottleComplete(this.state.veiledCounts, this.state.stoneCounts);

    this.selectedTube = -1;
    this.hintPair = null;
    this.saveState();
    this.renderAll();
    playBottleCompleteBurst(this.els.board, this.els.pourSvg, dstIdx, candidateColor);
    unlockedNow.forEach((ui) => playUnlockBurst(this.els.board, this.els.pourSvg, ui));
    audio.playTubeComplete(2);
    haptics.bottleComplete();
    this.showToast('🪄 Color Magnet Sealed 1 Bottle!');

    if (isBoardSolved(this.state.tubes, cap)) {
      this.handleLevelWin();
    } else {
      this.checkAndHandleStuck({ openModal: true });
    }
  }

  openSettingsModal() {
    const openFn = () => {
      this.modals.openSettings({
        state: this.state,
        onSettingsChange: () => {
          this.applySettings();
          this.saveState();
        },
        onManagePrivacy: async () => {
          const res = await admob.openPrivacyOptions();
          if (res?.simulated) this.showToast('UMP Ad Consent opens natively on Android.');
          else if (!res?.ok) this.showToast('Ad consent form not required in your region.');
        },
        onRateApp: () => this.showToast('Thank you for rating ColorDrop!'),
        onShowPrivacyPolicy: () => this.modals.openPrivacyPolicy(openFn),
      });
    };
    openFn();
  }

  openQuestsModal() {
    this.modals.openQuests({
      state: this.state,
      onClaimQuest: (questId) => {
        const q = (this.state.dailyMissions?.quests || []).find((x) => x.id === questId);
        if (!q || q.claimed || q.progress < q.target) return;
        q.claimed = true;
        this.state.coins += q.reward;
        audio.playCoin();
        haptics.success();
        this.saveState();
        this.renderHub();
        this.showToast(`Claimed +${q.reward} Coins!`);
      },
    });
  }

  openStreakModal() {
    const applyClaim = (multiplier = 1) => {
      const today = getTodayDateKey();
      if (this.state.lastStreakClaimDate === today) return;
      const reward = STREAK_REWARDS[Math.min(6, (this.state.dailyStreakCount || 1) - 1)];
      this.state.coins += reward.coins * multiplier;
      this.state.freeUndoTokens = (this.state.freeUndoTokens || 0) + (reward.freeUndos || 0) * multiplier;
      this.state.freeShuffleTokens = (this.state.freeShuffleTokens || 0) + (reward.freeShuffles || 0) * multiplier;
      this.state.freeHintTokens = (this.state.freeHintTokens || 0) + (reward.freeHints || 0) * multiplier;
      if (reward.skinUnlock && !this.state.unlockedTubeSkins.includes(reward.skinUnlock)) {
        this.state.unlockedTubeSkins.push(reward.skinUnlock);
        this.state.equippedTubeSkin = reward.skinUnlock;
      }
      this.state.lastStreakClaimDate = today;
      audio.playWin();
      haptics.success();
      this.saveState();
      this.renderHub();
      this.showToast(`Day ${reward.day} Bonus Claimed${multiplier > 1 ? ' (2x!)' : ''}!`);
    };

    this.modals.openStreak({
      state: this.state,
      onClaimStreak: () => applyClaim(1),
      onDoubleStreak: async () => {
        const ok = await admob.showRewarded('2x Daily Bonus');
        if (ok) applyClaim(2);
        return ok;
      },
    });
  }

  openCalendarModal() {
    this.modals.openDailyCalendar({
      state: this.state,
      onSelectDate: (dateKey) => this.startLevel(1, 'daily', dateKey),
    });
  }

  bindUIEvents() {
    // Bottom 5-Tab Navigation Dock
    document.querySelectorAll('#hub-bottom-nav .dock-btn').forEach((btn) => {
      btn.onclick = () => {
        audio.playSelect();
        this.switchHubTab(btn.dataset.tab);
      };
    });

    // Top Bar
    document.getElementById('home-btn-settings').onclick = () => this.openSettingsModal();
    document.getElementById('home-btn-sound').onclick = () => {
      const next = !(this.state.settings.bgmEnabled || this.state.settings.sfxEnabled);
      this.state.settings.bgmEnabled = next;
      this.state.settings.sfxEnabled = next;
      this.applySettings();
      this.saveState();
      this.showToast(next ? 'Sound & Music On' : 'Sound & Music Muted');
    };
    document.getElementById('home-btn-free-coins').onclick = async () => {
      const ok = await admob.showRewarded('+100 Free Coins');
      if (ok) {
        this.state.coins += 100;
        audio.playCoin();
        this.saveState();
        this.renderTopBar();
        this.showToast('+100 Coins Added!');
      }
    };

    // Home Tab Actions
    document.getElementById('home-btn-play').onclick = () => {
      if (this.isAccountBanned) {
        this.isAccountBanned = false;
        this.handleBannedState('Your account has been suspended by an administrator.');
        return;
      }
      audio.playSelect();
      haptics.tap();
      const isMid =
        !this.state.isBoardCompleted &&
        this.state.moveCount > 0 &&
        this.state.boardMode === 'standard';
      if (isMid) this.showGameScreen({ showLevelIntro: true });
      else this.startLevel(this.state.unlockedLevel || 1, 'standard', null);
    };
    document.getElementById('home-btn-spin').onclick = () => this.openSpinModal();
    document.getElementById('home-btn-streak').onclick = () => this.openStreakModal();
    document.getElementById('home-btn-invite').onclick = () => this.openInviteModal();
    document.getElementById('home-btn-quests').onclick = () => this.openQuestsModal();
    document.getElementById('home-btn-daily').onclick = () => this.openCalendarModal();
    document.getElementById('home-btn-chest').onclick = () => this.claimMilestoneChest();

    // Map Chapter Navigation
    document.getElementById('map-prev-chap').onclick = () => {
      if (this.mapChapter > 0) {
        this.mapChapter--;
        this.renderMapTab();
      }
    };
    document.getElementById('map-next-chap').onclick = () => {
      this.mapChapter++;
      this.renderMapTab();
    };
    document.getElementById('map-jump-cur').onclick = () => {
      this.mapChapter = Math.floor(((this.state.unlockedLevel || 1) - 1) / 50);
      this.renderMapTab();
    };

    // Shop Sub-tabs
    document.querySelectorAll('#shop-subtabs .shop-subtab').forEach((b) => {
      b.onclick = () => {
        this.shopTab = b.dataset.shopTab;
        this.renderShopTab();
      };
    });

    // Leaderboard Period Tabs
    document.querySelectorAll('#lb-period-tabs .lb-ptab').forEach((b) => {
      b.onclick = () => this.loadLeaderboard(b.dataset.period, true);
    });

    // Gameplay Screen Actions
    document.getElementById('btn-home').onclick = () => {
      audio.playDeselect();
      if (this.state.isBoardCompleted || this.state.boardMode === 'daily') {
        this.prepareLevelData(this.state.unlockedLevel || 1, 'standard', null);
      } else {
        this.saveState();
      }
      this.showHubScreen('home');
    };
    document.getElementById('btn-settings').onclick = () => this.openSettingsModal();
    document.getElementById('btn-restart').onclick = () => this.restartCurrentLevel();
    this.els.btnUndo.onclick = () => this.handleUndo();
    this.els.btnHint.onclick = () => this.handleHint();
    this.els.btnAddTube.onclick = () => this.handleAddExtraTube();
    this.els.btnShuffle.onclick = () => this.handleShuffle();
    if (this.els.btnMagic) {
      this.els.btnMagic.onclick = () => this.handleOpenMagicModal();
    }
    this.els.btnSkip.onclick = () => this.handleSkipLevel();
    if (this.els.stuckAlertPill) {
      this.els.stuckAlertPill.onclick = () => this.openRescueStuckModal();
    }
  }
}

const app = new ColorDropApp();
app.init();

import { Capacitor } from '@capacitor/core';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (!Capacitor.isNativePlatform() &&
  typeof window !== 'undefined' &&
  window.location?.origin &&
  !window.location.origin.includes(':5173')
    ? `${window.location.origin}/api`
    : 'https://colordrop.rakibalom.com/api');

/**
 * Accurate OS + Browser / App Telemetry:
 * Checks Windows BEFORE mobile regexes so Windows Chrome NEVER reports as iOS-Web!
 */
export function getDeviceTelemetry() {
  const ua = navigator.userAgent || '';
  const uaPlat = (navigator.userAgentData?.platform || navigator.platform || '').toLowerCase();

  let platform = 'web';
  let osLabel = 'Desktop';

  if (Capacitor.isNativePlatform()) {
    const capPlat = Capacitor.getPlatform();
    const isAmazonFire = /\b(KF[A-Z0-9]{4,}|Silk|Amazon)\b/i.test(ua);
    if (capPlat === 'android') {
      platform = isAmazonFire ? 'amazon-fire' : 'android-apk';
      osLabel = isAmazonFire ? 'Amazon Fire OS' : 'Android APK';
    } else if (capPlat === 'ios') {
      platform = 'ios-app';
      osLabel = 'iOS App';
    } else {
      platform = capPlat;
      osLabel = capPlat;
    }
  } else if (/win/i.test(uaPlat) || /Windows NT/i.test(ua)) {
    platform = 'windows-web';
    osLabel = 'Windows 10/11';
  } else if (/\b(KF[A-Z0-9]{4,}|Silk)\b/i.test(ua)) {
    platform = 'amazon-fire';
    osLabel = 'Amazon Fire OS';
  } else if (/Android/i.test(ua)) {
    platform = 'android-web';
    const m = ua.match(/Android\s+([0-9.]+)/i);
    osLabel = m ? `Android ${m[1]}` : 'Android';
  } else if (/iPhone|iPad|iPod/i.test(ua) || (uaPlat.includes('mac') && navigator.maxTouchPoints > 1)) {
    platform = 'ios-web';
    osLabel = /iPad/i.test(ua) || uaPlat.includes('mac') ? 'iPadOS' : 'iPhone iOS';
  } else if (/mac/i.test(uaPlat) || /Mac OS X/i.test(ua)) {
    platform = 'mac-web';
    osLabel = 'macOS';
  } else if (/Linux/i.test(ua)) {
    platform = 'linux-web';
    osLabel = 'Linux';
  }

  let browserLabel = 'WebView';
  if (platform === 'android-apk' || platform === 'ios-app' || platform === 'amazon-fire') {
    browserLabel = 'ColorDrop App';
  }
  else if (/Edg\/([0-9]+)/i.test(ua)) browserLabel = `Edge ${RegExp.$1}`;
  else if (/OPR\/([0-9]+)/i.test(ua)) browserLabel = `Opera ${RegExp.$1}`;
  else if (/Chrome\/([0-9]+)/i.test(ua)) browserLabel = `Chrome ${RegExp.$1}`;
  else if (/Firefox\/([0-9]+)/i.test(ua)) browserLabel = `Firefox ${RegExp.$1}`;
  else if (/Safari/i.test(ua)) browserLabel = 'Safari';

  return {
    platform,
    model: `${osLabel} • ${browserLabel}`,
    userAgent: ua.slice(0, 240),
    screen: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
    language: navigator.language || 'en-US',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  };
}

class CloudApiService {
  async request(path, { method = 'GET', body = null, token = null, timeoutMs = 3200 } = {}) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, offline: true, error: 'Offline mode' };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          banned: Boolean(data?.banned || data?.error === 'ACCOUNT_BANNED'),
          banReason: data?.ban_reason || data?.message || null,
          error: data.error || data.message || `HTTP ${res.status}`,
          data,
        };
      }
      return { ok: true, status: res.status, data };
    } catch (err) {
      return { ok: false, offline: true, error: err?.message || 'Network unavailable' };
    } finally {
      clearTimeout(timer);
    }
  }

  async trackEvent(state, eventType, payload = {}) {
    const body = {
      device_id: state.deviceId,
      event_type: eventType,
      level: state.currentLevel || 1,
      unlocked_level: state.unlockedLevel || 1,
      payload,
      device: getDeviceTelemetry(),
    };
    return this.request('/analytics/event.php', {
      method: 'POST',
      body,
      token: state.account?.token || null,
      timeoutMs: 4500,
    });
  }

  /**
   * Authoritative Heartbeat Pull (checks live Ban/Unban Status + Admin Gold/Level Edits!)
   */
  async fetchAuthoritativeProfile(state) {
    if (!state.account?.token) return { ok: false, guestOnly: true };
    return this.request(`/game/profile.php?_ts=${Date.now()}`, {
      method: 'GET',
      token: state.account.token,
      timeoutMs: 4500,
    });
  }

  async syncGameSave(state) {
    if (!state.account?.token) return { ok: false, guestOnly: true };
    const totalStars = Object.values(state.levelStars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    return this.request('/game/sync.php', {
      method: 'POST',
      token: state.account.token,
      body: {
        device_id: state.deviceId,
        server_sync_version: state.serverSyncVersion || 1,
        unlocked_level: state.unlockedLevel,
        current_level: state.currentLevel,
        coins: state.coins,
        stars: totalStars,
        best_streak: state.playerStats?.bestWinStreak || 0,
        levels_solved: (state.completedLevels || []).length,
        play_seconds: state.playerStats?.totalPlaySeconds || 0,
        free_undo_tokens: state.freeUndoTokens || 0,
        free_hint_tokens: state.freeHintTokens || 0,
        free_shuffle_tokens: state.freeShuffleTokens || 0,
        ad_stats: state.adStats || {},
        profile: state.profile,
        save_blob: {
          unlockedLevel: state.unlockedLevel,
          completedLevels: state.completedLevels,
          levelStars: state.levelStars,
          coins: state.coins,
          unlockedTubeSkins: state.unlockedTubeSkins,
          equippedTubeSkin: state.equippedTubeSkin,
          unlockedThemes: state.unlockedThemes,
          equippedTheme: state.equippedTheme,
          freeUndoTokens: state.freeUndoTokens,
          freeHintTokens: state.freeHintTokens,
          freeShuffleTokens: state.freeShuffleTokens,
          adFreeUntil: state.adFreeUntil || 0,
          noAdsPurchased: state.noAdsPurchased,
          playerStats: state.playerStats,
        },
        device: getDeviceTelemetry(),
      },
    });
  }

  async checkoutStoreProduct({ productId, paymentMethod = 'gpay', paymentToken = '', providerTxId = '', state }) {
    return this.request('/payments/checkout.php', {
      method: 'POST',
      token: state.account?.token || null,
      body: {
        product_id: productId,
        payment_method: paymentMethod,
        payment_token: paymentToken,
        provider_tx_id: providerTxId,
        device_id: state.deviceId,
        device: getDeviceTelemetry(),
      },
    });
  }

  async registerEmail({ name, email, password, avatarId, refCode = '', state }) {
    return this.request('/auth/register.php', {
      method: 'POST',
      body: {
        name,
        email,
        password,
        avatar_id: avatarId || state.profile?.avatarId || 'cat',
        ref_code: refCode || '',
        device_id: state.deviceId,
        device: getDeviceTelemetry(),
      },
    });
  }

  async loginEmail({ email, password, state }) {
    return this.request('/auth/login.php', {
      method: 'POST',
      body: {
        email,
        password,
        device_id: state.deviceId,
        device: getDeviceTelemetry(),
      },
    });
  }

  async loginGoogle({ idToken, profileFallback, refCode = '', state }) {
    return this.request('/auth/google.php', {
      method: 'POST',
      body: {
        id_token: idToken,
        fallback_profile: profileFallback || null,
        ref_code: refCode || '',
        device_id: state.deviceId,
        device: getDeviceTelemetry(),
      },
    });
  }

  async fetchReferrals(state) {
    if (!state.account?.token) return { ok: false, guestOnly: true };
    return this.request(`/referrals.php?_ts=${Date.now()}`, {
      method: 'GET',
      token: state.account.token,
      timeoutMs: 4500,
    });
  }

  async applyReferralCode(state, code) {
    if (!state.account?.token) return { ok: false, error: 'Sign in first to apply an invite code.' };
    return this.request('/referrals.php', {
      method: 'POST',
      token: state.account.token,
      body: {
        code,
        device_id: state.deviceId,
      },
      timeoutMs: 4500,
    });
  }

  async forgotPassword({ email }) {
    return this.request('/auth/forgot-password.php', {
      method: 'POST',
      body: { email },
    });
  }

  async resetPassword({ email, code, newPassword }) {
    return this.request('/auth/reset-password.php', {
      method: 'POST',
      body: { email, code, new_password: newPassword },
    });
  }

  async fetchPublicConfig() {
    return this.request(`/app-config.php?_ts=${Date.now()}`, { method: 'GET', timeoutMs: 3500 });
  }

  /**
   * Real Leaderboard Only: NEVER invents fake unknown players when server is reachable!
   */
  async fetchLeaderboard({ period = 'weekly', offset = 0, limit = 50, state }) {
    const res = await this.request(
      `/leaderboard.php?period=${encodeURIComponent(period)}&offset=${offset}&limit=${limit}`,
      {
        method: 'GET',
        token: state.account?.token || null,
        timeoutMs: 4500,
      }
    );

    if (res.ok && res.data && Array.isArray(res.data.items)) {
      return { source: 'live', ...res.data };
    }

    // Offline fallback: show ONLY the real local player cleanly (never fake bot lists!)
    const passed = Math.max(
      (state.completedLevels || []).length,
      Math.max(0, (state.unlockedLevel || 1) - 1)
    );
    const stars = Object.values(state.levelStars || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const myScore = Math.max(10, passed * 120 + stars * 30 + (state.playerStats?.bestWinStreak || 0) * 45);
    const me = {
      rank: 1,
      numericRank: 1,
      name: state.account?.name || state.profile?.name || 'You',
      avatarId: state.account?.avatarId || state.profile?.avatarId || 'cat',
      level: state.unlockedLevel || 1,
      score: myScore,
      country: 'BD',
      isCurrentUser: true,
    };
    return {
      source: 'offline',
      period,
      maxRank: 50,
      offset: 0,
      limit,
      totalPlayers: 1,
      hasMore: false,
      items: [me],
      currentUser: me,
    };
  }
}

export const cloudApi = new CloudApiService();

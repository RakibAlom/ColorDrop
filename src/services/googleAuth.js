import { Capacitor } from '@capacitor/core';
import { API_BASE_URL } from './api.js';

/**
 * Live Google Identity Services (GIS) OAuth Sign-In Service
 * - Web: Uses official Google Identity Services JS client right in the page.
 * - Android APK: Opens real Android Chrome at https://colordrop.rakibalom.com/api/auth/google-mobile.php
 *   (Google-compliant system browser OAuth using the exact Web Client ID — zero google-services.json needed!)
 *   and bounces straight back into the APK via colordrop://auth deep link + session polling.
 */
class GoogleAuthService {
  constructor() {
    this.enabled = true;
    this.clientId = '1077919100826-v3r14t9r36gv9p8oi4d8rn5nnvhee6ri.apps.googleusercontent.com';
    this.sdkPromise = null;
  }

  configure({ enabled = true, clientId = '' } = {}) {
    this.enabled = Boolean(enabled);
    const trimmed = String(clientId || '').trim();
    if (trimmed) this.clientId = trimmed;
  }

  loadGisSdk() {
    if (typeof window === 'undefined' || !navigator.onLine) return Promise.resolve(null);
    if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
    if (this.sdkPromise) return this.sdkPromise;

    this.sdkPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve(window.google?.accounts?.id || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
      setTimeout(() => resolve(window.google?.accounts?.id || null), 4000);
    });
    return this.sdkPromise;
  }

  createSessionKey() {
    const bytes = new Uint8Array(18);
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  async requestNativeAndroidLogin(deviceId = '') {
    const sessionKey = this.createSessionKey();
    const startUrl = `${API_BASE_URL}/auth/google-mobile.php?action=start&session=${encodeURIComponent(sessionKey)}&device_id=${encodeURIComponent(deviceId || '')}`;
    const pollUrl = `${API_BASE_URL}/auth/google-mobile.php?action=poll&session=${encodeURIComponent(sessionKey)}`;

    // Launch real system Chrome browser (Google-approved OAuth path on Android!)
    try {
      if (window.AndroidAuthBridge && typeof window.AndroidAuthBridge.openSystemBrowser === 'function') {
        window.AndroidAuthBridge.openSystemBrowser(startUrl);
      } else {
        window.open(startUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      window.open(startUrl, '_blank');
    }

    return new Promise((resolve) => {
      let settled = false;
      let pollInFlight = false;

      const host = document.createElement('div');
      host.style.cssText =
        'position:fixed;inset:0;z-index:9999;background:rgba(4,8,24,0.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
      host.innerHTML = `
        <div style="background:#10194b;border:2.5px solid #fbbf24;border-radius:22px;padding:22px 18px;max-width:340px;width:100%;text-align:center;color:#fff;box-shadow:0 24px 60px rgba(0,0,0,0.75);">
          <div style="font-size:18px;font-weight:900;color:#fde047;margin-bottom:6px;">Continue with Google</div>
          <div style="font-size:12.5px;color:#bae6fd;line-height:1.45;margin-bottom:16px;">
            Finish choosing your Google account in your browser. You will return to ColorDrop automatically.
          </div>
          <div id="cd-native-auth-status" style="font-size:12px;color:#86efac;font-weight:800;margin-bottom:14px;">Waiting for Google Sign-In...</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <button id="cd-native-check" style="padding:10px 14px;border-radius:12px;border:2px solid #fff;background:linear-gradient(180deg,#3ee833,#169c10);color:#fff;font-weight:900;cursor:pointer;">I Signed In • Continue</button>
            <button id="cd-native-reopen" style="padding:9px 14px;border-radius:12px;border:1.5px solid #38bdf8;background:rgba(56,189,248,0.18);color:#e0f2fe;font-weight:800;cursor:pointer;">Re-Open Google Browser</button>
            <button id="cd-native-cancel" style="padding:8px 14px;border-radius:12px;border:1px solid rgba(255,255,255,0.28);background:transparent;color:#e2e8f0;font-weight:700;cursor:pointer;">Cancel</button>
          </div>
        </div>
      `;
      document.body.appendChild(host);

      const statusEl = host.querySelector('#cd-native-auth-status');

      const cleanup = () => {
        clearInterval(pollTimer);
        clearTimeout(timeoutTimer);
        window.removeEventListener('focus', checkNow);
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('colordrop-auth-return', checkNow);
        if (host.parentNode) host.remove();
      };

      const done = (res) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(res);
      };

      const checkNow = async () => {
        if (settled || pollInFlight) return;
        pollInFlight = true;
        try {
          const r = await fetch(`${pollUrl}&_ts=${Date.now()}`, { cache: 'no-store' });
          const data = await r.json().catch(() => ({}));
          if (data.banned || data.status === 'banned') {
            done({
              ok: false,
              banned: true,
              banReason: data.ban_reason || 'Your account has been suspended by an administrator.',
              error: data.ban_reason || 'Account suspended.',
            });
            return;
          }
          if (data.ok && data.status === 'completed' && data.token && data.user) {
            done({ ok: true, directSession: { token: data.token, user: data.user } });
            return;
          }
          if (data.status === 'error') {
            done({ ok: false, error: data.error || 'Google Sign-In failed.' });
          }
        } catch {
          // keep waiting until user cancels or timeout
        } finally {
          pollInFlight = false;
        }
      };

      const onVis = () => {
        if (document.visibilityState === 'visible') checkNow();
      };

      host.querySelector('#cd-native-check').onclick = () => {
        if (statusEl) statusEl.textContent = 'Checking sign-in status...';
        checkNow();
      };
      host.querySelector('#cd-native-reopen').onclick = () => {
        if (window.AndroidAuthBridge && typeof window.AndroidAuthBridge.openSystemBrowser === 'function') {
          window.AndroidAuthBridge.openSystemBrowser(startUrl);
        } else {
          window.open(startUrl, '_blank');
        }
      };
      host.querySelector('#cd-native-cancel').onclick = () =>
        done({ ok: false, error: 'Google Sign-In cancelled.' });

      window.addEventListener('focus', checkNow);
      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('colordrop-auth-return', checkNow);

      const pollTimer = setInterval(checkNow, 1500);
      const timeoutTimer = setTimeout(() => {
        done({ ok: false, error: 'Google Sign-In timed out. Please try again.' });
      }, 180000);
    });
  }

  async requestIdToken({ deviceId = '' } = {}) {
    if (!this.enabled) {
      return { ok: false, error: 'Google Sign-In is currently disabled by administrator.' };
    }
    if (!this.clientId) {
      return {
        ok: false,
        error: 'Google Sign-In is not configured yet. Paste your Google OAuth Web Client ID in Admin Panel → AdMob & Security → Google Sign-In.',
      };
    }
    if (window.__GOOGLE_ID_TOKEN__) {
      const t = window.__GOOGLE_ID_TOKEN__;
      window.__GOOGLE_ID_TOKEN__ = null;
      return { ok: true, idToken: t };
    }
    if (!navigator.onLine) {
      return { ok: false, error: 'Internet connection required for Google Sign-In.' };
    }
    if (Capacitor.isNativePlatform()) {
      return this.requestNativeAndroidLogin(deviceId);
    }

    const gsi = await this.loadGisSdk();
    if (!gsi) {
      return { ok: false, error: 'Could not load Google Sign-In SDK. Check internet or ad blocker.' };
    }

    return new Promise((resolve) => {
      let settled = false;
      const done = (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (host && host.parentNode) host.remove();
        resolve(res);
      };

      const timeout = setTimeout(() => {
        done({ ok: false, error: 'Google Sign-In timed out or was cancelled.' });
      }, 60000);

      const host = document.createElement('div');
      host.style.cssText =
        'position:fixed;inset:0;z-index:9999;background:rgba(4,8,24,0.78);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;';
      host.innerHTML = `
        <div style="background:#10194b;border:2px solid #fbbf24;border-radius:20px;padding:22px;max-width:340px;width:100%;text-align:center;color:#fff;box-shadow:0 24px 60px rgba(0,0,0,0.7);">
          <div style="font-size:17px;font-weight:900;color:#fde047;margin-bottom:6px;">Continue with Google</div>
          <div style="font-size:12px;color:#bae6fd;margin-bottom:16px;">Click the official Google button below to sign in securely. Existing accounts with the same email link automatically.</div>
          <div id="cd-gis-btn-slot" style="display:flex;justify-content:center;min-height:44px;margin-bottom:14px;"></div>
          <button id="cd-gis-cancel" style="padding:8px 18px;border-radius:10px;border:1px solid rgba(255,255,255,0.28);background:transparent;color:#e2e8f0;font-weight:700;cursor:pointer;">Cancel</button>
        </div>
      `;
      document.body.appendChild(host);
      host.querySelector('#cd-gis-cancel').onclick = () => done({ ok: false, error: 'Google Sign-In cancelled.' });

      try {
        gsi.initialize({
          client_id: this.clientId,
          callback: (resp) => {
            if (resp?.credential) done({ ok: true, idToken: resp.credential });
            else done({ ok: false, error: 'No Google credential returned.' });
          },
        });
        gsi.renderButton(host.querySelector('#cd-gis-btn-slot'), {
          theme: 'filled_blue',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 260,
        });
      } catch (err) {
        done({ ok: false, error: err?.message || 'Google Sign-In initialization failed.' });
      }
    });
  }
}

export const googleAuth = new GoogleAuthService();

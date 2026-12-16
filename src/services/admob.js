import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardInterstitialAdPluginEvents,
} from '@capacitor-community/admob';

export const ADMOB_IDS = {
  APP_ID: 'ca-app-pub-8183914844375779~7314934418',
  BANNER: 'ca-app-pub-8183914844375779/3912756350',
  REWARDED_INTERSTITIAL: 'ca-app-pub-8183914844375779/6347348001',
  INTERSTITIAL: 'ca-app-pub-8183914844375779/3184117718',
};

const INTERSTITIAL_COOLDOWN_MS = 180 * 1000;

class AdMobService {
  constructor() {
    this.isNative = Capacitor.isNativePlatform();
    this.initialized = false;
    this.bannerVisible = false;
    this.pendingBannerHeight = 52;
    this.bannerFallbackTried = false;
    this.bannerRetryCount = 0;
    this.bannerRetryTimer = null;
    this.bannerRequestIsTesting = false;
    this.allowTestFallback = true;
    this.interstitialReady = false;
    this.rewardedReady = false;
    this.onSimulatedAdHandler = null;
    this.onStatusNotify = null;
    this.onAdEvent = null;
    this.noAdsEnabled = false;
    this.forceInterstitialLevels = 7; // Default: short interstitial every 7 levels (resets to 0 on ANY rewarded ad!)
    this.webAdSenseClient = '';
    this.webAdSenseBannerSlot = '';
    this.webAdSenseReady = false;
    this.lastAdMode = 'live'; // 'live' | 'test-fallback' | 'no-fill' | 'web' | 'web-adsense'
    this.diagnostics = {
      bannerStatus: 'pending',
      bannerError: null,
      bannerSize: '320x50 Adaptive',
      interstitialStatus: 'pending',
      interstitialError: null,
      rewardedStatus: 'pending',
      rewardedError: null,
      consentStatus: 'unknown',
    };
  }

  setForceInterstitialLevels(n) {
    const val = Math.max(1, Math.min(30, parseInt(n, 10) || 7));
    this.forceInterstitialLevels = val;
  }

  setAllowTestFallback(enabled) {
    this.allowTestFallback = Boolean(enabled);
  }

  getDiagnostics() {
    return {
      isNative: this.isNative,
      appId: ADMOB_IDS.APP_ID,
      bannerId: ADMOB_IDS.BANNER,
      interstitialId: ADMOB_IDS.INTERSTITIAL,
      rewardedId: ADMOB_IDS.REWARDED_INTERSTITIAL,
      lastAdMode: this.lastAdMode,
      allowTestFallback: this.allowTestFallback,
      bannerVisible: this.bannerVisible,
      interstitialReady: this.interstitialReady,
      rewardedReady: this.rewardedReady,
      ...this.diagnostics,
    };
  }

  _formatAdError(err) {
    if (!err) return 'Unknown error';
    if (typeof err === 'string') return err;
    const code = err.code !== undefined ? `Code ${err.code}` : '';
    const msg = err.message || err.error || JSON.stringify(err);
    return code ? `${code}: ${msg}` : msg;
  }

  setSimulatedAdHandler(fn) {
    this.onSimulatedAdHandler = fn;
  }

  setStatusNotifyHandler(fn) {
    this.onStatusNotify = fn;
  }

  setAdEventHandler(fn) {
    this.onAdEvent = fn;
  }

  async setNoAdsEnabled(enabled) {
    this.noAdsEnabled = Boolean(enabled);
    if (this.noAdsEnabled) {
      this.setTopBannerOffsetPx(0);
      document.body.classList.remove('web-ad-preview');
      if (this.isNative) {
        try {
          await AdMob.removeBanner();
        } catch {}
      }
    }
  }

  _normalizeBannerHeight(rawHeight) {
    const num = Number(rawHeight) || 0;
    if (num <= 0) return 0;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const logical = num > 120 && dpr > 1.25 ? num / dpr : num;
    return Math.max(48, Math.min(96, Math.round(logical)));
  }

  setTopBannerOffsetPx(px) {
    const safePx = Math.max(0, Math.round(Number(px) || 0));
    document.documentElement.style.setProperty('--admob-top-offset', `${safePx}px`);
  }

  async init(options = {}) {
    if (typeof options.allowTestFallback === 'boolean') {
      this.allowTestFallback = options.allowTestFallback;
    }
    if (this.initialized) return;
    this.initialized = true;

    if (!this.isNative) {
      this.lastAdMode = 'web';
      this.diagnostics.bannerStatus = 'Dynamic (Zero Empty Space Until Live Ad Loads)';
      this.diagnostics.interstitialStatus = 'Web H5 Ads / Preview';
      this.diagnostics.rewardedStatus = 'Web H5 Ads / Preview';
      // NEVER reserve ugly empty top space when no real banner is loaded!
      document.body.classList.remove('web-ad-preview');
      this.setTopBannerOffsetPx(0);
      if (options.webAdSenseClient) {
        this.initWebAdSense(options.webAdSenseClient, options.webAdSenseBannerSlot || '');
      }
      return;
    }

    document.body.classList.add('native-android');
    // Start at 0px so there is ZERO empty gap while banner is loading or offline!
    this.setTopBannerOffsetPx(0);

    try {
      await AdMob.initialize({
        initializeForTesting: false,
      });

      // UMP GDPR Consent check (non-blocking)
      try {
        const consentInfo = await AdMob.requestConsentInfo();
        this.diagnostics.consentStatus = consentInfo?.status || 'checked';
        if (consentInfo?.isConsentFormAvailable && consentInfo?.status === 'REQUIRED') {
          await AdMob.showConsentForm();
        }
      } catch (e) {
        this.diagnostics.consentStatus = `skipped (${this._formatAdError(e)})`;
        console.warn('[AdMob] Consent check skipped:', e);
      }

      await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (info) => {
        if (info && typeof info.height === 'number') {
          if (info.height <= 0) {
            this.bannerVisible = false;
            this.setTopBannerOffsetPx(0);
            return;
          }
          const normalizedHeight = this._normalizeBannerHeight(info.height);
          this.pendingBannerHeight = normalizedHeight;
          if (this.bannerVisible) {
            this.setTopBannerOffsetPx(normalizedHeight);
          }
          if (info.width && info.height) {
            this.diagnostics.bannerSize = `${info.width}x${normalizedHeight}`;
          }
        }
      });

      await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
        this.bannerVisible = true;
        this.bannerRetryCount = 0;
        clearTimeout(this.bannerRetryTimer);
        // Reserve exact top spacing ONLY once the real banner has genuinely loaded!
        this.setTopBannerOffsetPx(this.pendingBannerHeight || 54);
        if (this.bannerRequestIsTesting) {
          this.lastAdMode = 'test-fallback';
          this.diagnostics.bannerStatus = 'Google Test Banner (Test Mode Enabled)';
        } else {
          this.lastAdMode = 'live';
          this.diagnostics.bannerStatus = 'Live AdMob Banner Active';
          this.diagnostics.bannerError = null;
        }
        if (this.onAdEvent) this.onAdEvent('banner', 'top_adaptive', this.lastAdMode);
      });

      await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, async (err) => {
        const formattedErr = this._formatAdError(err);
        console.warn('[AdMob] Banner failed:', formattedErr);
        // Immediately collapse top offset to 0px so there is NEVER an empty gap!
        this.bannerVisible = false;
        this.setTopBannerOffsetPx(0);
        if (!this.bannerRequestIsTesting) {
          this.diagnostics.bannerError = formattedErr;
        }
        // Only fall back to Google Test Banner if user explicitly enabled Test-Ad Fallback
        if (!this.bannerFallbackTried && this.allowTestFallback) {
          this.bannerFallbackTried = true;
          this.lastAdMode = 'test-fallback';
          this.diagnostics.bannerStatus = `Live failed (${formattedErr}); showing Google Test Banner`;
          await this.showTopBanner(true);
        } else {
          this.lastAdMode = 'no-fill';
          this.diagnostics.bannerStatus = `Live No-Fill (${formattedErr})`;
          if (this.bannerRetryCount < 3) {
            this.bannerRetryCount++;
            clearTimeout(this.bannerRetryTimer);
            this.bannerRetryTimer = setTimeout(() => {
              this.showTopBanner(false);
            }, 15000);
          }
        }
      });

      await this.showTopBanner(false);
      this.preloadInterstitial();
      this.preloadRewardedInterstitial();
    } catch (err) {
      this.diagnostics.bannerStatus = `Init error (${this._formatAdError(err)})`;
      console.warn('[AdMob] Init error:', err);
      this.setTopBannerOffsetPx(0);
    }
  }

  async retryLiveAds() {
    if (!this.isNative) return this.getDiagnostics();
    this.bannerFallbackTried = false;
    this.bannerVisible = false;
    this.diagnostics.bannerError = null;
    this.diagnostics.bannerStatus = 'Retrying live banner...';
    try {
      await AdMob.removeBanner();
    } catch {}
    await this.showTopBanner(false);
    await this.preloadInterstitial();
    await this.preloadRewardedInterstitial();
    return this.getDiagnostics();
  }

  async showTopBanner(useTesting = false) {
    if (!this.isNative) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.bannerVisible = false;
      this.setTopBannerOffsetPx(0);
      return;
    }
    this.bannerRequestIsTesting = Boolean(useTesting);
    try {
      try {
        const adaptive = await AdMob.getAdaptiveBannerSize();
        if (adaptive?.height) {
          // Cache logical height only — DO NOT reserve empty gap until BannerAdPluginEvents.Loaded fires!
          this.pendingBannerHeight = this._normalizeBannerHeight(adaptive.height);
        }
      } catch {}

      await AdMob.showBanner({
        adId: ADMOB_IDS.BANNER,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.TOP_CENTER,
        margin: 0,
        isTesting: this.bannerRequestIsTesting,
      });
    } catch (err) {
      this.bannerVisible = false;
      this.setTopBannerOffsetPx(0);
      this.diagnostics.bannerError = this._formatAdError(err);
      console.warn('[AdMob] showTopBanner error:', err);
    }
  }

  async preloadInterstitial() {
    if (!this.isNative) return;
    try {
      await AdMob.prepareInterstitial({
        adId: ADMOB_IDS.INTERSTITIAL,
        isTesting: false,
      });
      this.interstitialReady = true;
      this.diagnostics.interstitialStatus = 'Live Interstitial Ready';
      this.diagnostics.interstitialError = null;
    } catch (err) {
      const formattedErr = this._formatAdError(err);
      this.diagnostics.interstitialError = formattedErr;
      console.warn('[AdMob] Live interstitial failed:', formattedErr);
      if (this.allowTestFallback) {
        try {
          await AdMob.prepareInterstitial({
            adId: ADMOB_IDS.INTERSTITIAL,
            isTesting: true,
          });
          this.interstitialReady = true;
          this.lastAdMode = 'test-fallback';
          this.diagnostics.interstitialStatus = `Test Interstitial Ready (Live: ${formattedErr})`;
        } catch (err2) {
          this.interstitialReady = false;
          this.diagnostics.interstitialStatus = `Failed (${this._formatAdError(err2)})`;
          console.warn('[AdMob] Test interstitial also failed:', err2);
        }
      } else {
        this.interstitialReady = false;
        this.diagnostics.interstitialStatus = `Live Failed (${formattedErr})`;
      }
    }
  }

  async preloadRewardedInterstitial() {
    if (!this.isNative) return false;
    try {
      await AdMob.prepareRewardInterstitialAd({
        adId: ADMOB_IDS.REWARDED_INTERSTITIAL,
        isTesting: false,
      });
      this.rewardedReady = true;
      this.diagnostics.rewardedStatus = 'Live Rewarded Interstitial Ready';
      this.diagnostics.rewardedError = null;
      return true;
    } catch (err) {
      const formattedErr = this._formatAdError(err);
      this.diagnostics.rewardedError = formattedErr;
      console.warn('[AdMob] Live rewarded interstitial failed:', formattedErr);
      if (this.allowTestFallback) {
        try {
          await AdMob.prepareRewardInterstitialAd({
            adId: ADMOB_IDS.REWARDED_INTERSTITIAL,
            isTesting: true,
          });
          this.rewardedReady = true;
          this.lastAdMode = 'test-fallback';
          this.diagnostics.rewardedStatus = `Test Rewarded Ready (Live: ${formattedErr})`;
          return true;
        } catch (err2) {
          this.rewardedReady = false;
          this.diagnostics.rewardedStatus = `Failed (${this._formatAdError(err2)})`;
          console.warn('[AdMob] Test rewarded interstitial also failed:', err2);
          return false;
        }
      } else {
        this.rewardedReady = false;
        this.diagnostics.rewardedStatus = `Live Failed (${formattedErr})`;
        return false;
      }
    }
  }

  /**
   * Shows a Rewarded Interstitial Ad (with automatic Google Test Ad fallback if live unit has No Fill),
   * properly waiting until the user earns the reward & dismisses the ad.
   */
  initWebAdSense(clientId, bannerSlot = '') {
    if (this.isNative || !clientId || this.webAdSenseReady) return;
    this.webAdSenseClient = clientId;
    this.webAdSenseBannerSlot = bannerSlot;
    this.webAdSenseReady = true;
    this.lastAdMode = 'web-adsense';
    this.diagnostics.bannerStatus = 'Google AdSense Web Banner Active';
    this.diagnostics.rewardedStatus = 'Google H5 Games Ad Placement API';
    this.diagnostics.interstitialStatus = 'Google H5 Games Ad Placement API';

    // Load Google AdSense + H5 Games Ad Placement API (adBreak)
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
    document.head.appendChild(script);

    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak =
      window.adBreak ||
      function (o) {
        window.adsbygoogle.push(o);
      };
    window.adConfig =
      window.adConfig ||
      function (o) {
        window.adsbygoogle.push(o);
      };
    try {
      window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
    } catch {}

    // Mount live AdSense responsive banner inside #ad-top-rail ONLY when a slot fills (zero empty space if unfilled!)
    const rail = document.getElementById('ad-top-rail');
    if (rail && bannerSlot && !this.noAdsEnabled) {
      rail.style.pointerEvents = 'auto';
      rail.innerHTML = `<ins class="adsbygoogle" style="display:inline-block;width:100%;height:50px" data-ad-client="${clientId}" data-ad-slot="${bannerSlot}"></ins>`;
      const ins = rail.querySelector('ins.adsbygoogle');
      if (ins && typeof MutationObserver !== 'undefined') {
        const obs = new MutationObserver(() => {
          const st = ins.getAttribute('data-ad-status');
          if (st === 'filled') {
            document.body.classList.add('web-ad-preview');
            this.setTopBannerOffsetPx(52);
          } else if (st === 'unfilled') {
            document.body.classList.remove('web-ad-preview');
            this.setTopBannerOffsetPx(0);
          }
        });
        obs.observe(ins, { attributes: true, attributeFilter: ['data-ad-status'] });
      }
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        if (this.onAdEvent) this.onAdEvent('banner', 'web_adsense_top', 'web-adsense');
      } catch {}
    }
  }

  async showRewarded(rewardLabel = 'Reward') {
    if (!this.isNative) {
      if (this.webAdSenseReady && typeof window.adBreak === 'function') {
        const h5Result = await new Promise((resolve) => {
          let settled = false;
          const finish = (val) => {
            if (settled) return;
            settled = true;
            resolve(val);
          };
          const guard = setTimeout(() => finish(null), 2500);
          try {
            window.adBreak({
              type: 'reward',
              name: rewardLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
              beforeReward: (showAdFn) => {
                clearTimeout(guard);
                showAdFn();
              },
              adViewed: () => finish(true),
              adDismissed: () => finish(false),
              adBreakDone: (info) => {
                clearTimeout(guard);
                if (info?.breakStatus !== 'viewed' && !settled) finish(null);
              },
            });
          } catch {
            clearTimeout(guard);
            finish(null);
          }
        });
        if (h5Result !== null) {
          if (h5Result && this.onAdEvent) this.onAdEvent('rewarded', rewardLabel, 'web-adsense');
          return h5Result;
        }
      }
      if (this.onSimulatedAdHandler) {
        const res = await this.onSimulatedAdHandler('rewarded', rewardLabel);
        if (res && this.onAdEvent) this.onAdEvent('rewarded', rewardLabel, 'web');
        return res;
      }
      return true;
    }

    if (!this.rewardedReady) {
      const prepared = await this.preloadRewardedInterstitial();
      if (!prepared) {
        if (this.onStatusNotify) {
          const errHint = this.diagnostics.rewardedError
            ? ` (${this.diagnostics.rewardedError})`
            : '';
          this.onStatusNotify(`Live AdMob unavailable${errHint}`);
        }
        return false;
      }
    }

    return new Promise(async (resolve) => {
      let earned = false;
      let settled = false;
      const handles = [];

      const cleanup = async () => {
        for (const h of handles) {
          try {
            await h.remove();
          } catch {}
        }
      };

      const finish = async (result) => {
        if (settled) return;
        settled = true;
        await cleanup();
        this.rewardedReady = false;
        if (result && this.onAdEvent) {
          this.onAdEvent('rewarded', rewardLabel, this.lastAdMode);
        }
        // Preload next ad silently for instant future use
        this.preloadRewardedInterstitial();
        resolve(result);
      };

      try {
        handles.push(
          await AdMob.addListener(RewardInterstitialAdPluginEvents.Rewarded, () => {
            earned = true;
          })
        );
        handles.push(
          await AdMob.addListener(RewardInterstitialAdPluginEvents.Dismissed, () => {
            finish(earned);
          })
        );
        handles.push(
          await AdMob.addListener(RewardInterstitialAdPluginEvents.FailedToShow, (err) => {
            console.warn('[AdMob] Rewarded FailedToShow:', err);
            finish(false);
          })
        );

        // showRewardInterstitialAd resolves when user earns reward and rejects if cancelled early
        const item = await AdMob.showRewardInterstitialAd();
        if (item && typeof item.amount === 'number') {
          earned = true;
        }
        // Wait for Dismissed event (with safety fallback 1500ms only if native Dismissed doesn't arrive)
        setTimeout(() => {
          if (!settled && earned) finish(true);
        }, 1500);
      } catch (err) {
        console.warn('[AdMob] Rewarded show error or dismissed early:', err);
        if (!earned && this.onStatusNotify && err?.code !== 'REWARDED_AD_CANCELLED') {
          this.onStatusNotify('Ad closed or unavailable.');
        }
        await finish(earned);
      }
    });
  }

  /**
   * Smart Player-Friendly Force Interstitial Rule:
   * - Never shown if player owns No-Ads Pack.
   * - Never shown if player watched ANY Rewarded Ad (resets counter back to 0!).
   * - Automatically triggers a short/skippable Interstitial after every 7 consecutive
   *   completed levels (configurable in Admin Panel) with zero ads watched.
   */
  shouldShowPostLevelInterstitial({ levelsSinceLastAd = 0, rewardedWatchedThisLevel = false, noAdsPurchased = false }) {
    if (noAdsPurchased || this.noAdsEnabled) return false;
    if (rewardedWatchedThisLevel) return false;
    return levelsSinceLastAd >= (this.forceInterstitialLevels || 7);
  }

  async showInterstitialIfEligible(context) {
    if (!this.shouldShowPostLevelInterstitial(context)) {
      return false;
    }

    const placementTag = `every_${this.forceInterstitialLevels || 7}_levels`;
    if (!this.isNative) {
      if (this.onSimulatedAdHandler) {
        await this.onSimulatedAdHandler('interstitial', 'Quick Level Break');
      }
      if (this.onAdEvent) this.onAdEvent('interstitial', placementTag, 'web');
      return true;
    }

    if (!this.interstitialReady) {
      await this.preloadInterstitial();
      if (!this.interstitialReady) return false;
    }

    return new Promise(async (resolve) => {
      let settled = false;
      const handles = [];

      const finish = async (shown) => {
        if (settled) return;
        settled = true;
        for (const h of handles) {
          try {
            await h.remove();
          } catch {}
        }
        this.interstitialReady = false;
        if (shown && this.onAdEvent) {
          this.onAdEvent('interstitial', placementTag, this.lastAdMode);
        }
        this.preloadInterstitial();
        resolve(shown);
      };

      try {
        handles.push(
          await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => finish(true))
        );
        handles.push(
          await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => finish(false))
        );

        await AdMob.showInterstitial();
      } catch (err) {
        console.warn('[AdMob] Interstitial show error:', err);
        await finish(false);
      }
    });
  }

  async openPrivacyOptions() {
    if (!this.isNative) {
      return { simulated: true };
    }
    try {
      await AdMob.showPrivacyOptionsForm();
      return { ok: true };
    } catch (err) {
      console.warn('[AdMob] Privacy options form unavailable:', err);
      return { ok: false, error: err?.message || 'Unavailable outside EEA/UK' };
    }
  }
}

export const admob = new AdMobService();

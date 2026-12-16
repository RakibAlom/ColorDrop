import { DAILY_QUEST_TEMPLATES, TUBE_SKINS } from '../data/catalog.js';
import { createRng, shuffleArray } from '../engine/prng.js';

const SKIN_VALID_SET = new Set(TUBE_SKINS.map((s) => s.id));
export const SAVE_KEY = 'colorSort_save_v1';

export function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey() {
  const d = new Date(Date.now() - 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function generateDeviceId() {
  return 'cd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
}

export function buildDailyMissionsForDate(dateKey) {
  const rng = createRng(`missions-${dateKey}`);
  const picked = shuffleArray(rng, DAILY_QUEST_TEMPLATES).slice(0, 4);
  return {
    dateKey,
    quests: picked.map((q) => ({
      id: q.id,
      type: q.type,
      title: q.title,
      target: q.target,
      reward: q.reward,
      progress: 0,
      claimed: false,
    })),
  };
}

export function createDefaultSave() {
  const today = getTodayDateKey();
  return {
    version: 3,
    paletteVersion: 11,
    serverSyncVersion: 0,
    deviceId: generateDeviceId(),
    installReported: false,

    // Guest or Authenticated Cloud Account
    account: null, // { id, name, email, avatarId, provider, token, lastSyncedAt }
    profile: {
      name: 'Crystal Player',
      avatarId: 'cat',
    },

    // Sequential progression across Levels 1–10,000 + Unlimited 10,001+
    unlockedLevel: 1,
    completedLevels: [],
    levelStars: {},
    currentLevel: 1,
    isBoardCompleted: false,
    boardMode: 'standard',
    dailyDateKey: null,
    tubes: null,
    mysteryRevealed: null,
    veiledCounts: [],
    stoneCounts: [],
    crateTargets: [],
    cratesCompleted: [],
    showcaseSkin: null,
    centerpieceVessel: null,
    centerpieceIndex: -1,
    capacity: 4,
    undoStack: [],
    extraTubesAdded: 0,
    moveCount: 0,
    freeUndosLeft: 3,
    restartsOnCurrentLevel: 0,
    rewardedWatchedThisLevel: false,
    usedUndoThisLevel: false,
    consecutiveNoUndoBottles: 0,
    bestComboThisLevel: 0,

    // Economy, Boosters & Cosmetics
    coins: 250,
    freeUndoTokens: 2,
    freeHintTokens: 2,
    freeShuffleTokens: 2,
    freeUnlockTokens: 0,
    freeMagnetTokens: 0,
    noAdsPurchased: false,
    adFreeUntil: 0,
    unlockedTubeSkins: ['classic'],
    equippedTubeSkin: 'classic',
    unlockedThemes: ['midnight_aurora'],
    equippedTheme: 'midnight_aurora',

    // Retention, Spin Wheel, Milestone Chests & Daily Bonus
    dailyStreakCount: 1,
    lastLoginDate: today,
    lastStreakClaimDate: null,
    lastFreeSpinDate: null,
    extraSpinsDate: today,
    extraSpinsUsedToday: 0,
    milestoneChestClaimedCount: 0,
    dailyMissions: buildDailyMissionsForDate(today),
    dailyCalendarCompleted: [],

    // Smart Ad Frequency Tracking (Force short interstitial every 3 passed levels if no ad seen)
    levelsSinceLastAd: 0,
    lastInterstitialAt: 0,
    adStats: {
      bannerViews: 0,
      interstitialViews: 0,
      rewardedViews: 0,
    },

    // Lifetime Stats
    playerStats: {
      levelsSolved: 0,
      winStreak: 0,
      bestWinStreak: 0,
      totalPours: 0,
      totalBottlesCompleted: 0,
      totalPlaySeconds: 0,
      totalSpins: 0,
    },

    // Preferences
    settings: {
      bgmEnabled: true,
      bgmVolume: 0.4,
      sfxEnabled: true,
      sfxVolume: 0.85,
      hapticsEnabled: true,
      colorblindMode: false,
      fastAnimations: false,
      ambientEffectsEnabled: false,
      adFallbackEnabled: true,
    },
  };
}

export function loadSave() {
  const defaults = createDefaultSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const merged = {
      ...defaults,
      ...parsed,
      deviceId: parsed.deviceId || defaults.deviceId,
      profile: {
        ...defaults.profile,
        ...(parsed.profile || {}),
      },
      adStats: {
        ...defaults.adStats,
        ...(parsed.adStats || {}),
      },
      playerStats: {
        ...defaults.playerStats,
        ...(parsed.playerStats || {}),
      },
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
      },
    };

    const today = getTodayDateKey();
    if (!merged.dailyMissions || merged.dailyMissions.dateKey !== today) {
      merged.dailyMissions = buildDailyMissionsForDate(today);
    }
    if (merged.extraSpinsDate !== today) {
      merged.extraSpinsDate = today;
      merged.extraSpinsUsedToday = 0;
    }

    if (merged.lastLoginDate !== today) {
      const yesterday = getYesterdayDateKey();
      if (merged.lastLoginDate === yesterday) {
        if (merged.lastStreakClaimDate === yesterday) {
          merged.dailyStreakCount = merged.dailyStreakCount >= 7 ? 1 : merged.dailyStreakCount + 1;
        }
      } else if (merged.lastStreakClaimDate) {
        merged.dailyStreakCount = 1;
      }
      merged.lastLoginDate = today;
    }

    if (!Array.isArray(merged.completedLevels)) merged.completedLevels = [];
    if (!merged.levelStars || typeof merged.levelStars !== 'object') merged.levelStars = {};
    merged.unlockedLevel = Math.max(1, merged.unlockedLevel || 1, merged.currentLevel || 1);
    for (let i = 1; i < Math.min(merged.unlockedLevel, 2000); i++) {
      if (!merged.completedLevels.includes(i)) merged.completedLevels.push(i);
      if (!merged.levelStars[i]) merged.levelStars[i] = 3;
    }

    if (parsed.paletteVersion !== 11) {
      merged.paletteVersion = 11;
      // Refresh board cleanly onto new Level 1+ Centerpiece 3D system if untouched or upgrading
      if ((parsed.paletteVersion || 0) < 11) {
        merged.tubes = null;
        merged.undoStack = [];
        merged.moveCount = 0;
        merged.isBoardCompleted = false;
      }
      if (typeof merged.serverSyncVersion !== 'number') merged.serverSyncVersion = 0;
      if (typeof merged.adFreeUntil !== 'number') merged.adFreeUntil = 0;
      if (typeof merged.freeHintTokens !== 'number') merged.freeHintTokens = 2;
      if (typeof merged.freeUnlockTokens !== 'number') merged.freeUnlockTokens = 0;
      if (typeof merged.freeMagnetTokens !== 'number') merged.freeMagnetTokens = 0;
      if (typeof merged.levelsSinceLastAd !== 'number') merged.levelsSinceLastAd = 0;
      if (!merged.unlockedTubeSkins.includes('classic')) merged.unlockedTubeSkins = ['classic'];
      if (!SKIN_VALID_SET.has(merged.equippedTubeSkin)) merged.equippedTubeSkin = 'classic';
      persistSave(merged);
    }

    // Recompute timed Ad-Free pass validity
    if (merged.adFreeUntil && Date.now() < merged.adFreeUntil) {
      merged.noAdsPurchased = true;
    } else if (merged.adFreeUntil && Date.now() >= merged.adFreeUntil) {
      merged.noAdsPurchased = false;
      merged.adFreeUntil = 0;
    }

    return merged;
  } catch (err) {
    console.warn('[Storage] Failed to parse save, resetting:', err);
    return defaults;
  }
}

export function persistSave(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('[Storage] Failed to save state:', err);
  }
}

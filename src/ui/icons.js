/**
 * Studio-grade multi-color glossy SVG icons modeled after top casual mobile puzzle games.
 */
export const ICONS = {
  // Golden Water-Drop Coin (matching UI Examples top-left HUD coin)
  coin: `<svg viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="16" r="14.5" fill="url(#cdCoinOut)" stroke="#FFF2A6" stroke-width="2"/>
    <circle cx="16" cy="16" r="11" fill="url(#cdCoinIn)"/>
    <path d="M16 7.5C16 7.5 10.5 14 10.5 18.2a5.5 5.5 0 0011 0C21.5 14 16 7.5 16 7.5z" fill="#FFF4B8" stroke="#B45309" stroke-width="1.2"/>
    <path d="M13.8 18.2a2.2 2.2 0 012.2-2.2" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round"/>
    <defs>
      <linearGradient id="cdCoinOut" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FFE96B"/><stop offset="0.55" stop-color="#F59E0B"/><stop offset="1" stop-color="#B45309"/>
      </linearGradient>
      <linearGradient id="cdCoinIn" x1="7" y1="6" x2="25" y2="26" gradientUnits="userSpaceOnUse">
        <stop stop-color="#FDE047"/><stop offset="1" stop-color="#D97706"/>
      </linearGradient>
    </defs>
  </svg>`,

  // Golden Trophy (Leaderboard & Victory)
  trophy: `<svg viewBox="0 0 32 32" fill="none">
    <path d="M9 6h14v7a7 7 0 01-14 0V6z" fill="url(#trGold)" stroke="#92400E" stroke-width="1.5"/>
    <path d="M9 8H5.5v3a4 4 0 004 4M23 8h3.5v3a4 4 0 01-4 4" stroke="#FBBF24" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="14" y="19.5" width="4" height="5" fill="#F59E0B"/>
    <rect x="10" y="24" width="12" height="3.5" rx="1.6" fill="#D97706" stroke="#92400E" stroke-width="1.2"/>
    <path d="M16 9l1.3 2.5 2.7.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.7-.4L16 9z" fill="#FFFBEB"/>
    <defs><linearGradient id="trGold" x1="9" y1="6" x2="23" y2="20" gradientUnits="userSpaceOnUse"><stop stop-color="#FEF08A"/><stop offset="1" stop-color="#D97706"/></linearGradient></defs>
  </svg>`,

  // Treasure Chests (Gold / Silver / Bronze for Podium & Milestones)
  chestGold: `<svg viewBox="0 0 40 36" fill="none">
    <rect x="4" y="13" width="32" height="19" rx="4" fill="#7E22CE" stroke="#FBBF24" stroke-width="2.4"/>
    <path d="M4 15c0-6 6-10 16-10s16 4 16 10H4z" fill="#A855F7" stroke="#FDE047" stroke-width="2.4"/>
    <rect x="10" y="6" width="4.5" height="26" fill="#FBBF24"/>
    <rect x="25.5" y="6" width="4.5" height="26" fill="#FBBF24"/>
    <rect x="16" y="13" width="8" height="9" rx="2.5" fill="#FDE047" stroke="#92400E" stroke-width="1.4"/>
    <path d="M20 15.2c0 0-2 2.2-2 3.4a2 2 0 004 0c0-1.2-2-3.4-2-3.4z" fill="#9333EA"/>
  </svg>`,

  chestSilver: `<svg viewBox="0 0 40 36" fill="none">
    <rect x="4" y="13" width="32" height="19" rx="4" fill="#2563EB" stroke="#E2E8F0" stroke-width="2.4"/>
    <path d="M4 15c0-6 6-10 16-10s16 4 16 10H4z" fill="#3B82F6" stroke="#F8FAFC" stroke-width="2.4"/>
    <rect x="10" y="6" width="4.5" height="26" fill="#CBD5E1"/>
    <rect x="25.5" y="6" width="4.5" height="26" fill="#CBD5E1"/>
    <rect x="16" y="13" width="8" height="9" rx="2.5" fill="#F1F5F9" stroke="#475569" stroke-width="1.4"/>
    <path d="M20 15.2c0 0-2 2.2-2 3.4a2 2 0 004 0c0-1.2-2-3.4-2-3.4z" fill="#0EA5E9"/>
  </svg>`,

  chestBronze: `<svg viewBox="0 0 40 36" fill="none">
    <rect x="4" y="13" width="32" height="19" rx="4" fill="#9A3412" stroke="#FDBA74" stroke-width="2.4"/>
    <path d="M4 15c0-6 6-10 16-10s16 4 16 10H4z" fill="#C2410C" stroke="#FED7AA" stroke-width="2.4"/>
    <rect x="10" y="6" width="4.5" height="26" fill="#FB923C"/>
    <rect x="25.5" y="6" width="4.5" height="26" fill="#FB923C"/>
    <rect x="16" y="13" width="8" height="9" rx="2.5" fill="#FED7AA" stroke="#7C2D12" stroke-width="1.4"/>
    <path d="M20 15.2c0 0-2 2.2-2 3.4a2 2 0 004 0c0-1.2-2-3.4-2-3.4z" fill="#22C55E"/>
  </svg>`,

  // Lucky Spin Wheel Icon
  spin: `<svg viewBox="0 0 32 32" fill="none">
    <circle cx="16" cy="17" r="12" fill="#FDE047" stroke="#B45309" stroke-width="1.6"/>
    <path d="M16 17L16 7a10 10 0 0110 10H16z" fill="#EF4444"/>
    <path d="M16 17L26 17a10 10 0 01-10 10V17z" fill="#22C55E"/>
    <path d="M16 17L16 27A10 10 0 016 17h10z" fill="#3B82F6"/>
    <path d="M16 17L6 17A10 10 0 0116 7v10z" fill="#A855F7"/>
    <circle cx="16" cy="17" r="3.5" fill="#FFFBEB" stroke="#B45309" stroke-width="1.4"/>
    <path d="M16 2l3 5h-6l3-5z" fill="#EF4444" stroke="#FFFFFF" stroke-width="1"/>
  </svg>`,

  // Video Clapper (Rewarded Ad Icon matching UI Examples)
  adVideo: `<svg viewBox="0 0 28 28" fill="none">
    <rect x="3" y="7" width="22" height="16" rx="4" fill="#6366F1" stroke="#FFFFFF" stroke-width="1.8"/>
    <path d="M3 11h22" stroke="#FFFFFF" stroke-width="1.6"/>
    <path d="M11.5 14l6 3.5-6 3.5V14z" fill="#FDE047"/>
    <path d="M7 7l3 4M13 7l3 4M19 7l3 4" stroke="#E0E7FF" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,

  // Glossy Purple Booster Icons (matching unnamed (4).webp)
  undo: `<svg viewBox="0 0 28 28" fill="none">
    <path d="M10 11L4.5 15.5L10 20" stroke="#FDE047" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5.5 15.5H17.5a5.5 5.5 0 000-11H12" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  hint: `<svg viewBox="0 0 28 28" fill="none">
    <path d="M14 4a7 7 0 00-4.4 12.4c.8.7 1.4 1.6 1.6 2.6h5.6c.2-1 .8-1.9 1.6-2.6A7 7 0 0014 4z" fill="#FDE047" stroke="#FFFFFF" stroke-width="1.6"/>
    <path d="M11 22h6M12 25h4" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  addTube: `<svg viewBox="0 0 28 28" fill="none">
    <path d="M7 5h8v14a4 4 0 01-8 0V5z" fill="rgba(255,255,255,0.22)" stroke="#FFFFFF" stroke-width="2.1"/>
    <path d="M5.5 5h11" stroke="#BAE6FD" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="20.5" cy="18.5" r="5.5" fill="#22C55E" stroke="#FFFFFF" stroke-width="1.6"/>
    <path d="M20.5 16v5M18 18.5h5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  shuffle: `<svg viewBox="0 0 28 28" fill="none">
    <path d="M18 5h5v5M5 23L23 5M23 18v5h-5M17 17l6 6M5 5l6 6" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="14" cy="14" r="3" fill="#38BDF8"/>
  </svg>`,

  skip: `<svg viewBox="0 0 28 28" fill="none"><path d="M6 6l11 8-11 8V6zM21 6v16" fill="#FDE047" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`,

  magic: `<svg viewBox="0 0 28 28" fill="none">
    <path d="M6 22L17 11" stroke="#FDE047" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M18 4l1.4 3.6L23 9l-3.6 1.4L18 14l-1.4-3.6L13 9l3.6-1.4L18 4z" fill="#FEF08A" stroke="#FFFFFF" stroke-width="1"/>
    <circle cx="8" cy="9" r="1.6" fill="#7DD3FC"/>
    <circle cx="22" cy="18" r="1.8" fill="#F472B6"/>
  </svg>`,

  // Core Navigation & Controls
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1V9.5"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z"/><path d="M9 3v15M15 6v15"/></svg>`,
  shop: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9l1.5-5h13L20 9"/><path d="M4 9v10a2 2 0 002 2h12a2 2 0 002-2V9"/><path d="M4 9a3 3 0 006 0 3 3 0 006 0 3 3 0 004 0"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 010 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/><circle cx="12" cy="15.5" r="1.5" fill="currentColor"/></svg>`,
  quests: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>`,
  streak: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.2 2.2c.3 2.4-.7 4.4-2.3 5.9-1.1 1-1.8 2.1-1.8 3.5 0 1.3.9 2.4 2.1 2.7-.4-.9-.2-2 .6-2.8.8-.8 1.4-1.7 1.6-2.9 1.9 1.4 3.4 3.7 3.4 6.2 0 3.7-2.9 6.6-6.6 6.6-3.7 0-6.7-3-6.7-6.8 0-3.4 2.1-6.2 5.2-8.4 1.6-1.1 3.3-2.5 4.5-4z"/></svg>`,
  restart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 103-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.2v13.6c0 .9 1 1.4 1.8.9l10.4-6.8c.7-.4.7-1.4 0-1.8L8.8 4.3C8 3.8 7 4.3 7 5.2z"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z"/></svg>`,
  music: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
  sound: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14"/></svg>`,
  soundMuted: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6" stroke="#fecaca"/></svg>`,
  gpay: `<svg viewBox="0 0 42 20" fill="none"><rect width="42" height="20" rx="6" fill="#ffffff"/><path d="M11.7 10.2c0-.4 0-.7-.1-1H7.5v1.9h2.4c-.1.6-.5 1.1-1 1.4v1.2h1.6c.9-.8 1.2-2 1.2-3.5z" fill="#4285F4"/><path d="M7.5 14.5c1.2 0 2.2-.4 3-1.1l-1.6-1.2c-.4.3-.9.5-1.5.5-1.1 0-2.1-.8-2.4-1.8H3.4v1.2c.8 1.5 2.3 2.4 4.1 2.4z" fill="#34A853"/><path d="M5.1 10.9c-.1-.3-.1-.6-.1-.9s.1-.6.1-.9V7.9H3.4C3.1 8.5 3 9.2 3 10s.1 1.5.4 2.1l1.7-1.2z" fill="#FBBC05"/><path d="M7.5 7.3c.7 0 1.3.2 1.7.7l1.3-1.3C9.7 5.9 8.7 5.5 7.5 5.5c-1.8 0-3.3.9-4.1 2.4l1.7 1.2c.3-1 1.3-1.8 2.4-1.8z" fill="#EA4335"/><text x="15" y="13.5" fill="#1e293b" font-size="9.5" font-weight="800" font-family="system-ui,sans-serif">Pay</text></svg>`,
  vibrate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="4" width="10" height="16" rx="2"/><path d="M3 8v8M21 8v8"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>`,
  google: `<svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"/></svg>`,
  noAds: `<svg viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="11" fill="#EF4444" stroke="#FFFFFF" stroke-width="2"/><text x="14" y="17" text-anchor="middle" fill="#FFFFFF" font-size="8.5" font-weight="900">ADS</text><path d="M6.5 6.5L21.5 21.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/></svg>`,
};

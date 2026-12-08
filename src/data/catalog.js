/**
 * ColorDrop v3 Studio Catalog
 * - 13 Deep Juice luminous 3D liquid colors (cylindrical shading + bright wave meniscus + subsurface glow)
 * - 6 Giant Special Centerpiece Vessels (Heart Duck, Ice Cream Sundae, Crystal Bunny, Royal Bell, Pumpkin Dome, Snowflake Star)
 * - 10 Sculpted 3D Crystal Bottle Skins with premium progression pricing
 * - 6 Rich Animated Scene Themes (layered SVG scenery + ambient particle effects)
 * - Google Pay Coin Packs ($1–$70) & Remove Ads Passes (7d / 30d via Coins or Google Pay)
 */

export const LIQUID_COLORS = [
  { id: 'azure',     name: 'Electric Sky',   color: '#19A7FF', deep: '#0365D6', highlight: '#78DCFF', surface: '#9BE8FF', glow: 'rgba(25, 167, 255, 0.65)',  symbol: '▲' },
  { id: 'crimson',   name: 'Berry Ruby',     color: '#FF2A5B', deep: '#B80B3B', highlight: '#FF7EA0', surface: '#FFA6BE', glow: 'rgba(255, 42, 91, 0.65)',   symbol: '★' },
  { id: 'amber',     name: 'Mango Gold',     color: '#FFD414', deep: '#E09200', highlight: '#FFF07A', surface: '#FFF6A8', glow: 'rgba(255, 212, 20, 0.65)',  symbol: '●' },
  { id: 'emerald',   name: 'Juicy Lime',     color: '#2BE052', deep: '#0E9E31', highlight: '#8CF79E', surface: '#B4FFBF', glow: 'rgba(43, 224, 82, 0.65)',   symbol: '◆' },
  { id: 'violet',    name: 'Royal Berry',    color: '#A23DFF', deep: '#6314C7', highlight: '#D294FF', surface: '#E4BDFF', glow: 'rgba(162, 61, 255, 0.65)',  symbol: '✚' },
  { id: 'tangerine', name: 'Sunset Mango',   color: '#FF7B19', deep: '#C94400', highlight: '#FFB46E', surface: '#FFD0A1', glow: 'rgba(255, 123, 25, 0.65)',  symbol: '⬡' },
  { id: 'magenta',   name: 'Dragon Pink',    color: '#FF36B8', deep: '#BD0E7D', highlight: '#FF90DA', surface: '#FFB8E8', glow: 'rgba(255, 54, 184, 0.65)',  symbol: '♥' },
  { id: 'cyan',      name: 'Lagoon Aqua',    color: '#00E3E8', deep: '#0095A8', highlight: '#8AFBFF', surface: '#BAFDFF', glow: 'rgba(0, 227, 232, 0.65)',   symbol: '✦' },
  { id: 'lime',      name: 'Kiwi Splash',    color: '#93EE16', deep: '#55A800', highlight: '#CCFF75', surface: '#E2FFA8', glow: 'rgba(147, 238, 22, 0.65)',  symbol: '■' },
  { id: 'indigo',    name: 'Deep Sapphire',  color: '#4860FF', deep: '#1F30BD', highlight: '#91A3FF', surface: '#B8C4FF', glow: 'rgba(72, 96, 255, 0.65)',   symbol: '◈' },
  { id: 'jade',      name: 'Mint Mojito',    color: '#0FD4A8', deep: '#06856C', highlight: '#7DF7DB', surface: '#B0FFEC', glow: 'rgba(15, 212, 168, 0.65)',  symbol: '✿' },
  { id: 'cocoa',     name: 'Warm Caramel',   color: '#D67B35', deep: '#8C4312', highlight: '#F2B27A', surface: '#FFD1A6', glow: 'rgba(214, 123, 53, 0.58)',  symbol: '☀' },
  { id: 'pearl',     name: 'Cream Vanilla',  color: '#FCE7D2', deep: '#D4B090', highlight: '#FFF7ED', surface: '#FFFFFF', glow: 'rgba(252, 231, 210, 0.60)', symbol: '☾' },
];

export const COLOR_MAP = Object.fromEntries(LIQUID_COLORS.map((c) => [c.id, c]));

/**
 * 6 Giant 3D Crystal Centerpiece Vessels (Starting right at Level 1!)
 * Directly inspired by top-grossing water-sort centerpiece levels.
 */
export const CENTERPIECE_VESSELS = [
  { id: 'heart_duck',     name: 'Crystal Heart',   subtitle: 'Pure Crystal Heart Vessel' },
  { id: 'sundae_cup',     name: 'Swirl Chalice',   subtitle: 'Sculpted Crystal Chalice' },
  { id: 'bunny_jar',      name: 'Crystal Amphora', subtitle: 'Sculpted Crystal Jar' },
  { id: 'holiday_bell',   name: 'Royal Bell',      subtitle: 'Crystal Bell Vessel' },
  { id: 'pumpkin_dome',   name: 'Crystal Dome',    subtitle: 'Curved Crystal Cloche' },
  { id: 'snowflake_star', name: 'Star Prism',      subtitle: 'Faceted Crystal Star' },
];

export const CENTERPIECE_MAP = Object.fromEntries(CENTERPIECE_VESSELS.map((v) => [v.id, v]));

export const TUBE_SKINS = [
  {
    id: 'classic',
    name: 'Crystal Flask',
    price: 0,
    desc: 'Ultra-clear rounded 3D juice bottle',
    bodyPath: 'M 30 24 L 70 24 L 70 36 Q 86 45 86 65 L 86 222 Q 86 250 50 250 Q 14 250 14 222 L 14 65 Q 14 45 30 36 Z',
    rimCx: 50, rimCy: 22, rimRx: 22, rimRy: 5.8,
    liquidTopY: 39, liquidBottomY: 247, liquidRx: 34,
    strokeColor: 'rgba(232, 246, 255, 0.96)', rimColor: '#e2f4ff',
    ornament: 'screw_collar',
  },
  {
    id: 'heart_duck',
    name: 'Crystal Heart',
    price: 15000,
    desc: 'Pure sculpted crystal heart glass vessel',
    bodyPath: 'M 35 26 L 65 26 L 65 46 C 82 38 96 60 94 104 C 92 158 64 206 50 248 C 36 206 8 158 6 104 C 4 60 18 38 35 46 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2,
    liquidTopY: 42, liquidBottomY: 245, liquidRx: 30,
    strokeColor: 'rgba(232, 246, 255, 0.96)', rimColor: '#e2f4ff',
    ornament: 'none',
  },
  {
    id: 'cat_jar',
    name: 'Crystal Kitty',
    price: 35000,
    desc: 'Cute glowing crystal cat collector jar',
    bodyPath: 'M 34 26 L 66 26 L 66 44 L 84 35 L 86 72 C 94 104 94 162 86 218 Q 84 248 50 250 Q 16 248 14 218 C 6 162 6 104 14 72 L 16 35 L 34 44 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2,
    liquidTopY: 44, liquidBottomY: 247, liquidRx: 31,
    strokeColor: 'rgba(224, 238, 255, 0.98)', rimColor: '#e0eeff',
    ornament: 'cat_face',
  },
  {
    id: 'rocket',
    name: 'Aero Rocket',
    price: 60000,
    desc: 'Space crystal rocket with glowing fins',
    bodyPath: 'M 32 26 L 68 26 L 68 42 Q 82 60 82 134 Q 82 216 66 246 L 34 246 Q 18 216 18 134 Q 18 60 32 42 Z',
    rimCx: 50, rimCy: 24, rimRx: 20, rimRy: 5.4,
    liquidTopY: 42, liquidBottomY: 244, liquidRx: 29,
    strokeColor: 'rgba(210, 242, 255, 0.98)', rimColor: '#d8f4ff',
    ornament: 'rocket_fins',
  },
  {
    id: 'clover',
    name: 'Lucky Clover',
    price: 95000,
    desc: 'Four-leaf glowing emerald glass vessel',
    bodyPath: 'M 36 26 L 64 26 L 64 50 C 88 42 97 72 86 114 C 97 154 88 196 67 224 C 58 236 54 247 50 249 C 46 247 42 236 33 224 C 12 196 3 154 14 114 C 3 72 12 42 36 50 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2,
    liquidTopY: 46, liquidBottomY: 247, liquidRx: 29,
    strokeColor: 'rgba(200, 255, 220, 0.98)', rimColor: '#d8ffe5',
    ornament: 'screw_collar',
  },
  {
    id: 'cocktail',
    name: 'Tropic Flute',
    price: 140000,
    desc: 'Tall stemmed glass with fresh lime garnish',
    bodyPath: 'M 17 28 L 83 28 L 76 194 Q 72 214 50 216 Q 28 214 24 194 Z',
    rimCx: 50, rimCy: 27, rimRx: 33, rimRy: 6.4,
    liquidTopY: 38, liquidBottomY: 214, liquidRx: 28,
    strokeColor: 'rgba(235, 255, 246, 0.98)', rimColor: '#e2fff2',
    ornament: 'cocktail_stem',
  },
  {
    id: 'snowflake',
    name: 'Frost Diamond',
    price: 200000,
    desc: 'Icy faceted snowflake collector bottle',
    bodyPath: 'M 35 26 L 65 26 L 65 52 L 94 96 L 78 152 L 90 216 L 50 250 L 10 216 L 22 152 L 6 96 L 35 52 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2,
    liquidTopY: 44, liquidBottomY: 247, liquidRx: 29,
    strokeColor: 'rgba(195, 242, 255, 0.98)', rimColor: '#d4f5ff',
    ornament: 'frost_gem',
  },
  {
    id: 'swan',
    name: 'Winged Swan',
    price: 280000,
    desc: 'Graceful crystal winged vessel',
    bodyPath: 'M 35 26 L 65 26 L 65 56 C 90 54 97 96 88 154 C 80 202 68 242 50 250 C 32 242 20 202 12 154 C 3 96 10 54 35 56 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2,
    liquidTopY: 48, liquidBottomY: 247, liquidRx: 29,
    strokeColor: 'rgba(220, 247, 255, 0.98)', rimColor: '#dff7ff',
    ornament: 'swan_wings',
  },
  {
    id: 'bunny',
    name: 'Starlight Bunny',
    price: 400000,
    desc: 'Playful crystal bunny-eared flask',
    bodyPath: 'M 35 26 L 65 26 L 65 44 C 88 64 94 126 86 200 Q 82 248 50 250 Q 18 248 14 200 C 6 126 12 64 35 44 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2,
    liquidTopY: 44, liquidBottomY: 247, liquidRx: 30,
    strokeColor: 'rgba(255, 228, 246, 0.98)', rimColor: '#ffe6f6',
    ornament: 'bunny_ears',
  },
  {
    id: 'royal_crystal',
    name: 'Imperial Crown',
    price: 600000,
    desc: 'Ultimate crowned diamond collector vessel',
    bodyPath: 'M 29 26 L 71 26 L 75 62 L 90 120 L 85 224 Q 50 252 15 224 L 10 120 L 25 62 Z',
    rimCx: 50, rimCy: 24, rimRx: 23, rimRy: 5.8,
    liquidTopY: 42, liquidBottomY: 249, liquidRx: 32,
    strokeColor: '#ffe894', rimColor: '#ffe27a',
    ornament: 'crown',
  },
];

export const SKIN_MAP = Object.fromEntries(TUBE_SKINS.map((s) => [s.id, s]));

/**
 * 6 Rich Animated World Themes — each renders custom atmospheric scenery & live particles!
 */
export const AMBIENT_THEMES = [
  {
    id: 'midnight_aurora',
    name: 'Midnight Lagoon',
    desc: 'Starlit twilight sky, shimmering moon waves & crystal sparkles',
    price: 0,
    className: 'theme-midnight-aurora',
    preview: 'radial-gradient(circle at 30% 20%, #38bdf8 0%, #1d3587 42%, #090e30 100%)',
    badge: 'STARTER',
  },
  {
    id: 'tropical_tiki',
    name: 'Tropical Tiki Night',
    desc: 'Glowing beach tiki hut, palms, crescent moon & warm fairy lights',
    price: 25000,
    className: 'theme-tropical-tiki',
    preview: 'linear-gradient(180deg, #0b2c5c 0%, #16527d 45%, #f59e0b 85%, #071936 100%)',
    badge: 'POPULAR',
  },
  {
    id: 'sakura_zen',
    name: 'Sakura Lanterns',
    desc: 'Drifting cherry blossom petals, pink twilight & warm lantern glow',
    price: 55000,
    className: 'theme-sakura-zen',
    preview: 'linear-gradient(180deg, #3b0d4c 0%, #83186d 52%, #f472b6 100%)',
    badge: 'ANIMATED',
  },
  {
    id: 'amethyst_dusk',
    name: 'Aurora Crystal Vault',
    desc: 'Flowing emerald-violet northern lights & diamond frost shimmer',
    price: 90000,
    className: 'theme-amethyst-dusk',
    preview: 'linear-gradient(160deg, #0f172a 0%, #0d9488 45%, #7c3aed 100%)',
    badge: 'FX WORLD',
  },
  {
    id: 'emerald_vault',
    name: 'Golden Sunset Reef',
    desc: 'Glowing coral ocean sunset, sunlit caustics & rising gold bubbles',
    price: 150000,
    className: 'theme-emerald-vault',
    preview: 'linear-gradient(180deg, #431407 0%, #c2410c 46%, #f59e0b 100%)',
    badge: 'LUXURY',
  },
  {
    id: 'obsidian_gold',
    name: 'Royal Cosmic Nebula',
    desc: 'Deep velvet galaxy, shooting stars & golden imperial palace glow',
    price: 250000,
    className: 'theme-obsidian-gold',
    preview: 'radial-gradient(circle at 70% 25%, #fbbf24 0%, #581c87 48%, #09061a 100%)',
    badge: 'MYTHIC',
  },
];

/**
 * Remove Banner & Forced Ads Passes (Coins OR Real Money Google Pay)
 */
export const REMOVE_ADS_PLANS = [
  {
    id: 'noads_7d',
    title: '7 Days Ad-Free Pass',
    subtitle: 'Zero banner & forced interstitial ads for 7 full days',
    days: 7,
    coinProductId: 'noads_7d_coins',
    coinPrice: 50000,
    usdProductId: 'noads_7d_usd',
    usdPrice: 3.00,
    badge: 'WEEKLY VIP',
  },
  {
    id: 'noads_30d',
    title: '30 Days (1 Month) Ad-Free',
    subtitle: 'Full month ad-free experience! Rewarded bonuses stay optional.',
    days: 30,
    coinProductId: 'noads_30d_coins',
    coinPrice: 250000,
    usdProductId: 'noads_30d_usd',
    usdPrice: 9.00,
    badge: 'BEST VIP',
  },
];

/**
 * Real-Money Google Pay (GPay) Coin Store Packs
 */
export const GPAY_COIN_PACKS = [
  { id: 'coins_10k',  coins: 10000,   usd: 1.00,  label: '10K Coins',  tag: 'STARTER' },
  { id: 'coins_50k',  coins: 50000,   usd: 5.00,  label: '50K Coins',  tag: 'VALUE' },
  { id: 'coins_100k', coins: 100000,  usd: 9.00,  label: '100K Coins', tag: 'POPULAR', highlight: true },
  { id: 'coins_500k', coins: 500000,  usd: 40.00, label: '500K Coins', tag: 'SAVE 20%' },
  { id: 'coins_1m',   coins: 1000000, usd: 70.00, label: '1M Coins',   tag: 'MEGA 30% OFF', highlight: true },
];

export const SPIN_PRIZES = [
  { id: 'coins_100', label: '+100', sub: 'Coins', type: 'coins', amount: 100, color: '#3b82f6', weight: 22 },
  { id: 'undo_2', label: '+2', sub: 'Undos', type: 'undo', amount: 2, color: '#a855f7', weight: 16 },
  { id: 'coins_250', label: '+250', sub: 'Coins', type: 'coins', amount: 250, color: '#22c55e', weight: 18 },
  { id: 'hint_2', label: '+2', sub: 'Hints', type: 'hint', amount: 2, color: '#f97316', weight: 14 },
  { id: 'coins_500', label: '+500', sub: 'Coins', type: 'coins', amount: 500, color: '#ec4899', weight: 11 },
  { id: 'shuffle_2', label: '+2', sub: 'Shuffles', type: 'shuffle', amount: 2, color: '#06b6d4', weight: 10 },
  { id: 'coins_1000', label: '+1000', sub: 'Chest', type: 'coins', amount: 1000, color: '#6366f1', weight: 6 },
  { id: 'jackpot_2500', label: '2500', sub: 'JACKPOT', type: 'coins', amount: 2500, color: '#eab308', weight: 3 },
];

export const STREAK_REWARDS = [
  { day: 1, coins: 150, freeUndos: 2, freeShuffles: 0, freeHints: 1, label: '150 Coins + 2 Undos' },
  { day: 2, coins: 250, freeUndos: 2, freeShuffles: 0, freeHints: 1, label: '250 Coins + 1 Hint' },
  { day: 3, coins: 400, freeUndos: 0, freeShuffles: 2, freeHints: 0, label: '400 Coins + 2 Shuffles' },
  { day: 4, coins: 600, freeUndos: 3, freeShuffles: 0, freeHints: 2, label: '600 Coins + Boosters' },
  { day: 5, coins: 850, freeUndos: 0, freeShuffles: 2, freeHints: 2, label: '850 Coins + Boosters' },
  { day: 6, coins: 1200, freeUndos: 3, freeShuffles: 2, freeHints: 2, label: '1,200 Coins + Pack' },
  { day: 7, coins: 2500, freeUndos: 5, freeShuffles: 3, freeHints: 3, label: '2,500 Coins + Mega Pack' },
];

export const DAILY_QUEST_TEMPLATES = [
  { id: 'pour_40', type: 'pours', target: 40, reward: 200, title: 'Pour liquid 40 times' },
  { id: 'solve_3', type: 'levels_won', target: 3, reward: 350, title: 'Pass 3 puzzle levels' },
  { id: 'no_undo_2', type: 'no_undo_wins', target: 2, reward: 400, title: 'Clear 2 levels without Undo' },
  { id: 'combo_3', type: 'combos', target: 3, reward: 300, title: 'Trigger 3 Flow Combos (2x+)' },
  { id: 'tubes_10', type: 'tubes_completed', target: 10, reward: 280, title: 'Seal 10 full bottles' },
  { id: 'hard_1', type: 'boss_wins', target: 1, reward: 500, title: 'Defeat 1 Special / Boss level' },
  { id: 'spin_1', type: 'spins', target: 1, reward: 150, title: 'Spin the Lucky Wheel once' },
];

export const SHOP_BOOSTER_PACKS = [
  { id: 'pack_undo', name: 'Undo x5', desc: 'Step back 5 tricky pours', price: 600, type: 'undo', amount: 5, accent: '#3b82f6' },
  { id: 'pack_hint', name: 'Smart Hint x3', desc: 'Instant AI solver guidance', price: 750, type: 'hint', amount: 3, accent: '#f59e0b' },
  { id: 'pack_shuffle', name: 'Shuffle x3', desc: 'Remix stuck bottles cleanly', price: 900, type: 'shuffle', amount: 3, accent: '#a855f7' },
  { id: 'pack_mega', name: 'Alchemist Bundle', desc: '5 Undos + 5 Hints + 5 Shuffles', price: 2200, type: 'bundle', amount: 5, accent: '#22c55e' },
];

export const AVATAR_CATALOG = [
  { id: 'cat', name: 'Wizard Cat', bg: '#6366f1', accent: '#fbbf24', emoji: '🐱' },
  { id: 'toucan', name: 'Tropic Bird', bg: '#0ea5e9', accent: '#f97316', emoji: '🦜' },
  { id: 'pug', name: 'Lucky Pup', bg: '#8b5cf6', accent: '#f472b6', emoji: '🐶' },
  { id: 'frog', name: 'Aqua Frog', bg: '#10b981', accent: '#fde047', emoji: '🐸' },
  { id: 'fox', name: 'Amber Fox', bg: '#f97316', accent: '#fef08a', emoji: '🦊' },
  { id: 'bunny', name: 'Star Bunny', bg: '#ec4899', accent: '#bae6fd', emoji: '🐰' },
  { id: 'panda', name: 'Zen Panda', bg: '#14b8a6', accent: '#ffffff', emoji: '🐼' },
  { id: 'owl', name: 'Wise Owl', bg: '#4f46e5', accent: '#38bdf8', emoji: '🦉' },
];

export const LEADERBOARD_CONFIG = {
  daily: { label: 'Daily', maxRank: 50, pageSize: 50, prize: '1,000 Coins' },
  weekly: { label: 'Weekly', maxRank: 100, pageSize: 50, prize: '5,000 Coins' },
  monthly: { label: 'Monthly', maxRank: 500, pageSize: 50, prize: '15,000 Coins' },
  all_time: { label: 'All-Time', maxRank: 10000, pageSize: 50, prize: '50,000 Coins' },
};

export const LEVEL_MILESTONE_STEP = 5;

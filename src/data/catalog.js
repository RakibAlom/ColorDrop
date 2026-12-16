/**
 * ColorDrop v4.1 Studio Catalog
 * - 13 Deep Juice luminous 3D liquid colors
 * - 6 Giant Special Centerpiece Vessels
 * - 62 Sculpted 3D Crystal Bottle Skins across 6 collectible categories (10 originals + 52 new!)
 * - 36 Full-Patterned Animated World Themes across 5 categories (6 originals + 30 new!)
 * - 6 Tactical Booster Packs (including Break Seal & Color Magnet)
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

export const CENTERPIECE_VESSELS = [
  { id: 'heart_duck',     name: 'Crystal Heart',   subtitle: 'Pure Crystal Heart Vessel' },
  { id: 'sundae_cup',     name: 'Swirl Chalice',   subtitle: 'Sculpted Crystal Chalice' },
  { id: 'bunny_jar',      name: 'Crystal Amphora', subtitle: 'Sculpted Crystal Jar' },
  { id: 'holiday_bell',   name: 'Royal Bell',      subtitle: 'Crystal Bell Vessel' },
  { id: 'pumpkin_dome',   name: 'Crystal Dome',    subtitle: 'Curved Crystal Cloche' },
  { id: 'snowflake_star', name: 'Star Prism',      subtitle: 'Faceted Crystal Star' },
];

export const CENTERPIECE_MAP = Object.fromEntries(CENTERPIECE_VESSELS.map((v) => [v.id, v]));

/**
 * 18 Sculptural Crystal Bottle Silhouettes (reused cleanly with distinct finishes, trims & ornaments across 62 skins)
 */
const SHAPES = {
  classic: {
    bodyPath: 'M 30 24 L 70 24 L 70 36 Q 86 45 86 65 L 86 222 Q 86 250 50 250 Q 14 250 14 222 L 14 65 Q 14 45 30 36 Z',
    rimCx: 50, rimCy: 22, rimRx: 22, rimRy: 5.8, liquidTopY: 39, liquidBottomY: 247, liquidRx: 34,
  },
  slim_vial: {
    bodyPath: 'M 33 24 L 67 24 L 67 42 Q 78 52 78 72 L 78 226 Q 78 250 50 250 Q 22 250 22 226 L 22 72 Q 22 52 33 42 Z',
    rimCx: 50, rimCy: 22, rimRx: 19, rimRy: 5.2, liquidTopY: 41, liquidBottomY: 247, liquidRx: 28,
  },
  potion_bulb: {
    bodyPath: 'M 35 24 L 65 24 L 65 62 C 88 76 94 128 91 178 C 88 226 74 250 50 250 C 26 250 12 226 9 178 C 6 128 12 76 35 62 Z',
    rimCx: 50, rimCy: 22, rimRx: 18, rimRy: 5.2, liquidTopY: 46, liquidBottomY: 247, liquidRx: 36,
  },
  amphora: {
    bodyPath: 'M 32 24 L 68 24 L 64 56 C 88 74 92 124 80 182 Q 72 232 66 248 L 34 248 Q 28 232 20 182 C 8 124 12 74 36 56 Z',
    rimCx: 50, rimCy: 22, rimRx: 21, rimRy: 5.5, liquidTopY: 44, liquidBottomY: 246, liquidRx: 33,
  },
  diamond_cut: {
    bodyPath: 'M 32 24 L 68 24 L 68 42 L 90 88 L 86 210 L 50 250 L 14 210 L 10 88 L 32 42 Z',
    rimCx: 50, rimCy: 22, rimRx: 21, rimRy: 5.4, liquidTopY: 42, liquidBottomY: 247, liquidRx: 33,
  },
  heart: {
    bodyPath: 'M 35 26 L 65 26 L 65 46 C 82 38 96 60 94 104 C 92 158 64 206 50 248 C 36 206 8 158 6 104 C 4 60 18 38 35 46 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2, liquidTopY: 42, liquidBottomY: 245, liquidRx: 30,
  },
  cat_jar: {
    bodyPath: 'M 34 26 L 66 26 L 66 44 L 84 35 L 86 72 C 94 104 94 162 86 218 Q 84 248 50 250 Q 16 248 14 218 C 6 162 6 104 14 72 L 16 35 L 34 44 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2, liquidTopY: 44, liquidBottomY: 247, liquidRx: 31,
  },
  rocket: {
    bodyPath: 'M 32 26 L 68 26 L 68 42 Q 82 60 82 134 Q 82 216 66 246 L 34 246 Q 18 216 18 134 Q 18 60 32 42 Z',
    rimCx: 50, rimCy: 24, rimRx: 20, rimRy: 5.4, liquidTopY: 42, liquidBottomY: 244, liquidRx: 29,
  },
  clover: {
    bodyPath: 'M 36 26 L 64 26 L 64 50 C 88 42 97 72 86 114 C 97 154 88 196 67 224 C 58 236 54 247 50 249 C 46 247 42 236 33 224 C 12 196 3 154 14 114 C 3 72 12 42 36 50 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2, liquidTopY: 46, liquidBottomY: 247, liquidRx: 29,
  },
  flute: {
    bodyPath: 'M 17 28 L 83 28 L 76 194 Q 72 214 50 216 Q 28 214 24 194 Z',
    rimCx: 50, rimCy: 27, rimRx: 33, rimRy: 6.4, liquidTopY: 38, liquidBottomY: 214, liquidRx: 28,
  },
  snowflake: {
    bodyPath: 'M 35 26 L 65 26 L 65 52 L 94 96 L 78 152 L 90 216 L 50 250 L 10 216 L 22 152 L 6 96 L 35 52 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2, liquidTopY: 44, liquidBottomY: 247, liquidRx: 29,
  },
  swan: {
    bodyPath: 'M 35 26 L 65 26 L 65 56 C 90 54 97 96 88 154 C 80 202 68 242 50 250 C 32 242 20 202 12 154 C 3 96 10 54 35 56 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2, liquidTopY: 48, liquidBottomY: 247, liquidRx: 29,
  },
  bunny: {
    bodyPath: 'M 35 26 L 65 26 L 65 44 C 88 64 94 126 86 200 Q 82 248 50 250 Q 18 248 14 200 C 6 126 12 64 35 44 Z',
    rimCx: 50, rimCy: 24, rimRx: 19, rimRy: 5.2, liquidTopY: 44, liquidBottomY: 247, liquidRx: 30,
  },
  royal_urn: {
    bodyPath: 'M 29 26 L 71 26 L 75 62 L 90 120 L 85 224 Q 50 252 15 224 L 10 120 L 25 62 Z',
    rimCx: 50, rimCy: 24, rimRx: 23, rimRy: 5.8, liquidTopY: 42, liquidBottomY: 249, liquidRx: 32,
  },
  hourglass: {
    bodyPath: 'M 26 24 L 74 24 L 84 68 C 86 102 66 124 66 138 C 66 152 86 174 84 218 Q 82 250 50 250 Q 18 250 16 218 C 14 174 34 152 34 138 C 34 124 14 102 16 68 Z',
    rimCx: 50, rimCy: 22, rimRx: 24, rimRy: 5.6, liquidTopY: 40, liquidBottomY: 247, liquidRx: 31,
  },
  lantern: {
    bodyPath: 'M 33 24 L 67 24 L 69 44 C 92 66 94 124 88 176 C 84 216 74 236 66 248 L 34 248 C 26 236 16 216 12 176 C 6 124 8 66 31 44 Z',
    rimCx: 50, rimCy: 22, rimRx: 19, rimRy: 5.2, liquidTopY: 42, liquidBottomY: 246, liquidRx: 34,
  },
  bamboo: {
    bodyPath: 'M 28 24 L 72 24 L 74 88 L 78 96 L 74 104 L 74 166 L 78 174 L 74 182 L 74 234 Q 72 250 50 250 Q 28 250 26 234 L 26 182 L 22 174 L 26 166 L 26 104 L 22 96 L 26 88 Z',
    rimCx: 50, rimCy: 22, rimRx: 22, rimRy: 5.5, liquidTopY: 38, liquidBottomY: 247, liquidRx: 26,
  },
  teardrop: {
    bodyPath: 'M 37 24 L 63 24 L 66 64 C 82 110 92 164 88 206 C 84 238 69 250 50 250 C 31 250 16 238 12 206 C 8 164 18 110 34 64 Z',
    rimCx: 50, rimCy: 22, rimRx: 16, rimRy: 5.0, liquidTopY: 48, liquidBottomY: 247, liquidRx: 33,
  },
  hex_prism: {
    bodyPath: 'M 30 24 L 70 24 L 88 64 L 88 214 L 70 248 L 30 248 L 12 214 L 12 64 Z',
    rimCx: 50, rimCy: 22, rimRx: 21, rimRy: 5.4, liquidTopY: 40, liquidBottomY: 246, liquidRx: 35,
  },
  pagoda: {
    bodyPath: 'M 34 24 L 66 24 L 76 58 L 68 70 L 86 112 L 76 126 L 90 176 L 80 236 Q 50 252 20 236 L 10 176 L 24 126 L 14 112 L 32 70 L 24 58 Z',
    rimCx: 50, rimCy: 22, rimRx: 18, rimRy: 5.2, liquidTopY: 44, liquidBottomY: 248, liquidRx: 32,
  },
  goblet: {
    bodyPath: 'M 22 26 L 78 26 L 84 118 C 84 170 68 206 58 220 L 72 246 L 28 246 L 42 220 C 32 206 16 170 16 118 Z',
    rimCx: 50, rimCy: 24, rimRx: 28, rimRy: 6.0, liquidTopY: 38, liquidBottomY: 218, liquidRx: 30,
  },
  perfume: {
    bodyPath: 'M 34 24 L 66 24 L 66 56 L 88 74 L 88 232 Q 88 248 70 248 L 30 248 Q 12 248 12 232 L 12 74 L 34 56 Z',
    rimCx: 50, rimCy: 22, rimRx: 18, rimRy: 5.2, liquidTopY: 54, liquidBottomY: 245, liquidRx: 35,
  },
};

function makeSkin(id, name, category, price, desc, shapeKey, opts = {}) {
  const sh = SHAPES[shapeKey] || SHAPES.classic;
  return {
    id,
    name,
    category,
    price,
    desc,
    bodyPath: sh.bodyPath,
    rimCx: sh.rimCx,
    rimCy: sh.rimCy,
    rimRx: sh.rimRx,
    rimRy: sh.rimRy,
    liquidTopY: sh.liquidTopY,
    liquidBottomY: sh.liquidBottomY,
    liquidRx: sh.liquidRx,
    strokeColor: opts.stroke || 'rgba(232, 246, 255, 0.96)',
    rimColor: opts.rim || '#e2f4ff',
    ornament: opts.ornament || 'none',
    accent: opts.accent || '#fde047',
    glassTint: opts.tint || null,
  };
}

export const BOTTLE_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'classic', label: 'Classic' },
  { id: 'royal', label: 'Royal' },
  { id: 'nature', label: 'Nature' },
  { id: 'mystic', label: 'Mystic' },
  { id: 'scifi', label: 'Sci-Fi' },
  { id: 'festive', label: 'Artisan' },
];

/**
 * 62 Sculpted 3D Crystal Bottle Skins (10 originals preserved + 52 brand-new collectibles!)
 */
export const TUBE_SKINS = [
  // --- Original 10 Preserved (Backwards Compatible with Existing Saves) ---
  makeSkin('classic',       'Crystal Flask',     'classic', 0,      'Ultra-clear rounded 3D juice bottle',         'classic',    { ornament: 'screw_collar' }),
  makeSkin('heart_duck',    'Crystal Heart',     'festive', 2500,   'Pure sculpted crystal heart vessel',          'heart',      { ornament: 'none' }),
  makeSkin('cat_jar',       'Crystal Kitty',     'festive', 4500,   'Cute glowing crystal cat collector jar',      'cat_jar',    { ornament: 'cat_face', rim: '#e0eeff' }),
  makeSkin('rocket',        'Aero Rocket',       'scifi',   7000,   'Space crystal rocket with glowing fins',      'rocket',     { ornament: 'rocket_fins', rim: '#d8f4ff' }),
  makeSkin('clover',        'Lucky Clover',      'nature',  9500,   'Four-leaf glowing emerald glass vessel',      'clover',     { ornament: 'screw_collar', rim: '#d8ffe5', accent: '#4ade80' }),
  makeSkin('cocktail',      'Tropic Flute',      'classic', 12000,  'Tall stemmed glass with fresh lime garnish',  'flute',      { ornament: 'cocktail_stem', rim: '#e2fff2' }),
  makeSkin('snowflake',     'Frost Diamond',     'nature',  16000,  'Icy faceted snowflake collector bottle',      'snowflake',  { ornament: 'frost_gem', rim: '#d4f5ff' }),
  makeSkin('swan',          'Winged Swan',       'royal',   22000,  'Graceful crystal winged vessel',              'swan',       { ornament: 'swan_wings', rim: '#dff7ff' }),
  makeSkin('bunny',         'Starlight Bunny',   'festive', 28000,  'Playful crystal bunny-eared flask',           'bunny',      { ornament: 'bunny_ears', rim: '#ffe6f6' }),
  makeSkin('royal_crystal', 'Imperial Crown',    'royal',   45000,  'Crowned diamond collector vessel',            'royal_urn',  { ornament: 'crown', rim: '#ffe27a', accent: '#ffd60a' }),

  // --- 52 Brand-New Crafted Bottle Designs! ---
  // Classic & Artisan Glassware (10)
  makeSkin('slim_elixir',    'Lab Vial',          'classic', 1200,   'Precision borosilicate alchemist tube',       'slim_vial',  { ornament: 'measure_marks', rim: '#e0f2fe', accent: '#38bdf8' }),
  makeSkin('potion_round',   'Alchemist Bulb',    'classic', 1800,   'Classic rounded tabletop elixir bottle',      'potion_bulb',{ ornament: 'screw_collar', rim: '#fde68a', accent: '#f59e0b' }),
  makeSkin('greek_amphora',  'Aegean Amphora',    'classic', 2200,   'Ancient twin-handled Greek crystal urn',      'amphora',    { ornament: 'gold_filigree', rim: '#fef08a', accent: '#fbbf24' }),
  makeSkin('sand_hourglass', 'Chrono Glass',      'classic', 3000,   'Cinched hourglass collector decanter',        'hourglass',  { ornament: 'silver_rings', rim: '#f1f5f9', accent: '#94a3b8' }),
  makeSkin('perfume_paris',  'Parisian Flacon',   'classic', 3600,   'Square shoulder luxury atelier bottle',       'perfume',    { ornament: 'gold_filigree', rim: '#fde047', accent: '#f59e0b' }),
  makeSkin('crystal_drop',   'Morning Dewdrop',   'classic', 4200,   'Graceful sculpted crystal teardrop',          'teardrop',   { ornament: 'pearl_beads', rim: '#e0f7ff', accent: '#7dd3fc' }),
  makeSkin('champagne_gold', 'Golden Chalice',    'classic', 5200,   'Celebratory gilded crystal goblet',           'goblet',     { ornament: 'gold_filigree', rim: '#fde047', accent: '#f59e0b' }),
  makeSkin('venetian_vase',  'Murano Decanter',   'classic', 6400,   'Hand-blown Venetian ribbed glass vessel',     'amphora',    { ornament: 'ribbon_swirl', rim: '#fbcfe8', accent: '#f472b6' }),
  makeSkin('smoked_quartz',  'Obsidian Smoke',    'classic', 7800,   'Tinted charcoal crystal collector flask',     'perfume',    { ornament: 'silver_rings', rim: '#cbd5e1', tint: 'rgba(15,23,42,0.34)', accent: '#e2e8f0' }),
  makeSkin('prism_flute',    'Prism Carafe',      'classic', 9200,   'Faceted crystal banquet water carafe',        'diamond_cut',{ ornament: 'diamond_facet', rim: '#e0f2fe', accent: '#38bdf8' }),

  // Royal & Luxury Collection (10)
  makeSkin('pharaoh_urn',    'Pharaoh Canopic',   'royal',   6000,   'Egyptian gold-banded sun temple urn',         'amphora',    { ornament: 'sun_burst', rim: '#fde047', accent: '#fbbf24' }),
  makeSkin('sultan_lantern', 'Sultan Lamp',       'royal',   8500,   'Arabian crescent-etched gold lantern',        'lantern',    { ornament: 'moon_crest', rim: '#fef08a', accent: '#f59e0b' }),
  makeSkin('ruby_empress',   'Ruby Empress',      'royal',   11500,  'Crimson-jeweled sovereign decanter',          'royal_urn',  { ornament: 'gem_medallion', rim: '#fecdd3', accent: '#fb7185' }),
  makeSkin('sapphire_duke',  'Sapphire Baron',    'royal',   14500,  'Deep-cut sapphire faceted trophy flask',      'diamond_cut',{ ornament: 'crown', rim: '#bae6fd', accent: '#38bdf8' }),
  makeSkin('emerald_queen',  'Emerald Sovereign', 'royal',   18000,  'Crowned emerald imperial filigree vial',      'goblet',     { ornament: 'crown', rim: '#bbf7d0', accent: '#34d399' }),
  makeSkin('rose_tiara',     'Rose Gold Flacon',  'royal',   21000,  'Warm rose-gold trimmed perfume vessel',       'perfume',    { ornament: 'rose_vine', rim: '#fbcfe8', accent: '#f472b6' }),
  makeSkin('pagoda_emperor', 'Jade Pagoda',       'royal',   26000,  'Tiered imperial temple porcelain jar',        'pagoda',     { ornament: 'gold_filigree', rim: '#a7f3d0', accent: '#10b981' }),
  makeSkin('baroque_chalice','Baroque Grail',     'royal',   34000,  'Ornate golden winged royal chalice',          'goblet',     { ornament: 'swan_wings', rim: '#fde047', accent: '#fbbf24' }),
  makeSkin('diamond_tiara',  'Starlight Tiara',   'royal',   48000,  'Crowned star-cut diamond centerpiece',        'snowflake',  { ornament: 'crown', rim: '#ffffff', accent: '#fde047' }),
  makeSkin('sovereign_orb',  'Monarch Scepter',   'royal',   65000,  'Masterpiece royal orb gilded decanter',       'potion_bulb',{ ornament: 'crown', rim: '#fde047', accent: '#f59e0b' }),

  // Nature & Botanical Collection (10)
  makeSkin('zen_bamboo',     'Zen Bamboo',        'nature',  2600,   'Segmented crystal emerald bamboo stalk',      'bamboo',     { ornament: 'bamboo_nodes', rim: '#bbf7d0', accent: '#4ade80' }),
  makeSkin('sakura_vial',    'Sakura Blossom',    'nature',  3800,   'Delicate cherry-petal etched pink glass',     'teardrop',   { ornament: 'sakura_bloom', rim: '#fbcfe8', accent: '#f472b6' }),
  makeSkin('honey_jar',      'Golden Honeycomb',  'nature',  5000,   'Hexagonal honeybee glass nectar jar',         'hex_prism',  { ornament: 'honey_band', rim: '#fef08a', accent: '#f59e0b' }),
  makeSkin('lotus_bloom',    'Sacred Lotus',      'nature',  6800,   'Blossoming temple pond lotus vessel',         'lantern',    { ornament: 'lotus_petal', rim: '#f5d0fe', accent: '#e879f9' }),
  makeSkin('coral_shell',    'Ocean Coral',       'nature',  8800,   'Tidal wave etched marine sea-glass jar',      'amphora',    { ornament: 'coral_wave', rim: '#a5f3fc', accent: '#22d3ee' }),
  makeSkin('pearl_oyster',   'Mermaid Pearl',     'nature',  11000,  'Iridescent pearl-collared sea droplet',       'teardrop',   { ornament: 'pearl_beads', rim: '#e0f2fe', accent: '#67e8f9' }),
  makeSkin('forest_leaf',    'Sylvan Ivy',        'nature',  13500,  'Climbing woodland vine crystal flask',        'classic',    { ornament: 'rose_vine', rim: '#bbf7d0', accent: '#22c55e' }),
  makeSkin('glacier_spire',  'Glacier Icicle',    'nature',  17500,  'Sharp polar crystal frost spire',             'diamond_cut',{ ornament: 'frost_gem', rim: '#cffafe', accent: '#38bdf8' }),
  makeSkin('autumn_acorn',   'Maple Amber',       'nature',  23000,  'Warm autumn leaf gilded amber jar',           'potion_bulb',{ ornament: 'lotus_petal', rim: '#fed7aa', accent: '#fb923c' }),
  makeSkin('aurora_crystal', 'Borealis Prism',    'nature',  32000,  'Northern lights frosted crystal vessel',      'pagoda',     { ornament: 'frost_gem', rim: '#99f6e4', accent: '#2dd4bf' }),

  // Mystic & Fantasy Collection (10)
  makeSkin('witch_brew',     'Arcane Cauldron',   'mystic',  3200,   'Runic sorcerer rounded potion bulb',          'potion_bulb',{ ornament: 'rune_seal', rim: '#e9d5ff', accent: '#c084fc' }),
  makeSkin('luna_crescent',  'Lunar Eclipse',     'mystic',  5400,   'Silver moon-crest nocturnal crystal vial',    'teardrop',   { ornament: 'moon_crest', rim: '#e0e7ff', accent: '#818cf8' }),
  makeSkin('solar_orb',      'Helios Sunjar',     'mystic',  7600,   'Radiant solar flare golden elixir urn',       'lantern',    { ornament: 'sun_burst', rim: '#fef08a', accent: '#fbbf24' }),
  makeSkin('dragon_scale',   'Dragon Chalice',    'mystic',  10500,  'Armored mythic dragon-scale goblet',          'royal_urn',  { ornament: 'dragon_scales', rim: '#fecaca', accent: '#f87171' }),
  makeSkin('fairy_lantern',  'Fae Firefly Jar',   'mystic',  14000,  'Enchanted woodland star-sparkle lantern',     'lantern',    { ornament: 'star_halo', rim: '#fef08a', accent: '#fde047' }),
  makeSkin('phoenix_feather','Phoenix Plume',     'mystic',  19000,  'Fiery winged crystal rebirth vessel',         'swan',       { ornament: 'swan_wings', rim: '#fed7aa', accent: '#fb923c' }),
  makeSkin('astro_celestial','Astrolabe Vial',    'mystic',  25000,  'Brass celestial ring observatory flask',      'hourglass',  { ornament: 'star_halo', rim: '#fde68a', accent: '#eab308' }),
  makeSkin('rune_obelisk',   'Runic Obelisk',     'mystic',  35000,  'Ancient glowing glyph crystal monolith',      'hex_prism',  { ornament: 'rune_seal', rim: '#c4b5fd', accent: '#a855f7' }),
  makeSkin('nebula_star',    'Nebula Relic',      'mystic',  52000,  'Star-forged cosmic crystalline relic',        'snowflake',  { ornament: 'star_halo', rim: '#ddd6fe', accent: '#c084fc' }),
  makeSkin('ethereal_lotus', 'Celestial Shrine',  'mystic',  75000,  'Mythic sky-temple radiant pagoda vessel',     'pagoda',     { ornament: 'moon_crest', rim: '#fef08a', accent: '#fde047' }),

  // Sci-Fi & Cyber Collection (6)
  makeSkin('cyber_cell',     'Neon Energy Cell',  'scifi',   4400,   'Glowing hexagonal cyberpunk power core',      'hex_prism',  { ornament: 'cyber_grid', rim: '#67e8f9', accent: '#06b6d4' }),
  makeSkin('plasma_capsule', 'Plasma Cryo Tube',  'scifi',   6800,   'High-tech sealed plasma containment vial',    'slim_vial',  { ornament: 'cyber_grid', rim: '#a5f3fc', accent: '#22d3ee' }),
  makeSkin('steampunk_gear', 'Clockwork Brass',   'scifi',   9800,   'Victorian brass-geared alchemy decanter',     'potion_bulb',{ ornament: 'brass_gears', rim: '#fde68a', accent: '#d97706' }),
  makeSkin('quantum_core',   'Quantum Reactor',   'scifi',   15500,  'Twin-ringed antimatter hourglass vessel',     'hourglass',  { ornament: 'cyber_grid', rim: '#c4b5fd', accent: '#8b5cf6' }),
  makeSkin('starship_pod',   'Hyperdrive Pod',    'scifi',   24000,  'Sleek interstellar winged star-rocket',       'rocket',     { ornament: 'rocket_fins', rim: '#93c5fd', accent: '#3b82f6' }),
  makeSkin('chrono_brass',   'Aether Turbine',    'scifi',   38000,  'Masterwork clockwork crystal turbine',        'hex_prism',  { ornament: 'brass_gears', rim: '#fcd34d', accent: '#f59e0b' }),

  // Artisan & Festive Collection (6)
  makeSkin('valentine_rose', 'Velvet Heart',      'festive', 3400,   'Romantic rose-trimmed crystal heart',         'heart',      { ornament: 'rose_vine', rim: '#fbcfe8', accent: '#f43f5e' }),
  makeSkin('festival_paper', 'Festival Lantern',  'festive', 5800,   'Festive glowing night-market lantern jar',    'lantern',    { ornament: 'ribbon_swirl', rim: '#fde047', accent: '#ef4444' }),
  makeSkin('candy_swirl',    'Sugar Ribbon',      'festive', 8200,   'Playful candy-ribbon glass collector jar',    'classic',    { ornament: 'ribbon_swirl', rim: '#fbcfe8', accent: '#ec4899' }),
  makeSkin('sakura_kitty',   'Sakura Neko',       'festive', 13000,  'Blossom-charmed crystal kitty flask',         'cat_jar',    { ornament: 'sakura_bloom', rim: '#fbcfe8', accent: '#f472b6' }),
  makeSkin('winter_bell',    'Solstice Bell',     'festive', 20000,  'Frost-trimmed holiday crystal goblet',        'goblet',     { ornament: 'frost_gem', rim: '#e0f2fe', accent: '#7dd3fc' }),
  makeSkin('golden_bunny',   'Royal Rabbit',      'festive', 42000,  'Gilded golden-eared festival bunny jar',      'bunny',      { ornament: 'crown', rim: '#fef08a', accent: '#fbbf24' }),
];

export const SKIN_MAP = Object.fromEntries(TUBE_SKINS.map((s) => [s.id, s]));

export const WORLD_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'cosmic', label: 'Cosmic' },
  { id: 'nature', label: 'Nature' },
  { id: 'culture', label: 'Culture' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'modern', label: 'Modern' },
];

/**
 * 36 Full-Patterned Animated World Themes (6 upgraded originals + 30 brand-new worlds!)
 * EVERY world has a unique full-screen repeating SVG structural pattern + custom landmark scenery + color gradient + particles!
 */
export const AMBIENT_THEMES = [
  // --- Original 6 Preserved & Upgraded with Full Unique Background Patterns ---
  {
    id: 'midnight_aurora', name: 'Midnight Lagoon', category: 'cosmic', price: 0, badge: 'STARTER',
    desc: 'Starlit indigo sky, constellation geometry & tranquil lagoon waves',
    bgGrad: 'linear-gradient(175deg, #0a123d 0%, #162673 50%, #1c1a63 100%)',
    pattern: 'constellation', patternColor: '#93c5fd', scene: 'moon_lagoon', accent: '#38bdf8', accent2: '#818cf8', particles: 'p-stars',
    preview: 'radial-gradient(circle at 30% 20%, #38bdf8 0%, #1d3587 42%, #090e30 100%)',
  },
  {
    id: 'tropical_tiki', name: 'Tropical Tiki Night', category: 'nature', price: 4500, badge: 'POPULAR',
    desc: 'Polynesian wave lattice, moonlit beach tiki hut & glowing palms',
    bgGrad: 'linear-gradient(180deg, #061c3d 0%, #0d446e 50%, #061733 100%)',
    pattern: 'seigaiha', patternColor: '#7dd3fc', scene: 'tiki_beach', accent: '#fbbf24', accent2: '#38bdf8', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #0b2c5c 0%, #16527d 45%, #f59e0b 85%, #071936 100%)',
  },
  {
    id: 'sakura_zen', name: 'Sakura Lanterns', category: 'culture', price: 7500, badge: 'ZEN',
    desc: 'Japanese hemp-leaf Asanoha lattice, cherry boughs & paper lanterns',
    bgGrad: 'linear-gradient(180deg, #2b0938 0%, #631465 52%, #2f0940 100%)',
    pattern: 'asanoha', patternColor: '#fbcfe8', scene: 'sakura_shrine', accent: '#f472b6', accent2: '#fde047', particles: 'p-petals',
    preview: 'linear-gradient(180deg, #3b0d4c 0%, #83186d 52%, #f472b6 100%)',
  },
  {
    id: 'amethyst_dusk', name: 'Aurora Crystal Vault', category: 'nature', price: 11000, badge: 'FX WORLD',
    desc: 'Faceted polar diamond lattice, northern lights ribbons & ice peaks',
    bgGrad: 'linear-gradient(175deg, #0a142d 0%, #163052 48%, #22104b 100%)',
    pattern: 'facets', patternColor: '#5eead4', scene: 'aurora_peaks', accent: '#2dd4bf', accent2: '#a855f7', particles: 'p-crystals',
    preview: 'linear-gradient(160deg, #0f172a 0%, #0d9488 45%, #7c3aed 100%)',
  },
  {
    id: 'emerald_vault', name: 'Golden Sunset Reef', category: 'nature', price: 15000, badge: 'LUXURY',
    desc: 'Concentric reef rings, glowing amber sun & warm coral ocean swells',
    bgGrad: 'linear-gradient(180deg, #36100a 0%, #7d2d12 48%, #3a1208 100%)',
    pattern: 'coral_rings', patternColor: '#fed7aa', scene: 'sunset_ocean', accent: '#fbbf24', accent2: '#fb923c', particles: 'p-bubbles',
    preview: 'linear-gradient(180deg, #431407 0%, #c2410c 46%, #f59e0b 100%)',
  },
  {
    id: 'obsidian_gold', name: 'Royal Cosmic Nebula', category: 'cosmic', price: 24000, badge: 'MYTHIC',
    desc: 'Imperial gold astrological rings, deep galaxy clouds & starlight',
    bgGrad: 'linear-gradient(180deg, #08051a 0%, #24104c 52%, #0e0624 100%)',
    pattern: 'orbits', patternColor: '#fde047', scene: 'cosmic_rings', accent: '#fbbf24', accent2: '#c084fc', particles: 'p-cosmic',
    preview: 'radial-gradient(circle at 70% 25%, #fbbf24 0%, #581c87 48%, #09061a 100%)',
  },

  // --- 30 Brand-New Worlds with Completely Distinct Full Background Structural Patterns! ---
  // Nature Worlds (7)
  {
    id: 'bamboo_mist', name: 'Emerald Bamboo Grove', category: 'nature', price: 3200, badge: 'CALM',
    desc: 'Vertical bamboo grove lattice, misty jade hills & drifting fireflies',
    bgGrad: 'linear-gradient(180deg, #06281e 0%, #0f4c3a 52%, #072219 100%)',
    pattern: 'bamboo', patternColor: '#6ee7b7', scene: 'bamboo_hills', accent: '#34d399', accent2: '#a7f3d0', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #06281e 0%, #10b981 65%, #064e3b 100%)',
  },
  {
    id: 'alpine_snow', name: 'Nordic Snow Peaks', category: 'nature', price: 5000, badge: 'WINTER',
    desc: 'Crystalline snowflake lattice, pine mountain ridges & crisp snowlight',
    bgGrad: 'linear-gradient(180deg, #0c1f3d 0%, #1e426e 52%, #102342 100%)',
    pattern: 'snowflakes', patternColor: '#e0f2fe', scene: 'pine_alps', accent: '#bae6fd', accent2: '#38bdf8', particles: 'p-stars',
    preview: 'linear-gradient(180deg, #0c1f3d 0%, #38bdf8 55%, #1e3a5f 100%)',
  },
  {
    id: 'sahara_dunes', name: 'Sahara Star Dunes', category: 'nature', price: 6200, badge: 'DESERT',
    desc: 'Woven desert chevron dunes, golden twilight horizon & oasis stars',
    bgGrad: 'linear-gradient(180deg, #2e1508 0%, #78350f 48%, #451a03 100%)',
    pattern: 'chevrons', patternColor: '#fcd34d', scene: 'desert_dunes', accent: '#f59e0b', accent2: '#fef08a', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #451a03 0%, #d97706 55%, #78350f 100%)',
  },
  {
    id: 'abyssal_reef', name: 'Deep Sea Atlantis', category: 'nature', price: 8500, badge: 'OCEAN',
    desc: 'Shimmering fish-scale caustic mesh, sun rays & swaying sea kelp',
    bgGrad: 'linear-gradient(180deg, #03192e 0%, #073b5c 50%, #021426 100%)',
    pattern: 'scales', patternColor: '#67e8f9', scene: 'underwater_rays', accent: '#22d3ee', accent2: '#38bdf8', particles: 'p-bubbles',
    preview: 'linear-gradient(180deg, #03192e 0%, #0891b2 55%, #021426 100%)',
  },
  {
    id: 'autumn_maple', name: 'Kyoto Autumn Canopy', category: 'nature', price: 9800, badge: 'AUTUMN',
    desc: 'Crisp diagonal autumn plaid, glowing crimson maple boughs & dusk hills',
    bgGrad: 'linear-gradient(180deg, #330d0b 0%, #7f1d1d 48%, #431407 100%)',
    pattern: 'tartan_diag', patternColor: '#fca5a5', scene: 'autumn_ridge', accent: '#f97316', accent2: '#fde047', particles: 'p-petals',
    preview: 'linear-gradient(180deg, #450a0a 0%, #dc2626 52%, #ea580c 100%)',
  },
  {
    id: 'honey_meadow', name: 'Golden Hive Meadow', category: 'nature', price: 12000, badge: 'HONEY',
    desc: 'Warm golden honeycomb hex grid, sunbeams & glowing meadow hills',
    bgGrad: 'linear-gradient(180deg, #2d1b04 0%, #713f12 50%, #3b2006 100%)',
    pattern: 'honeycomb', patternColor: '#fde047', scene: 'meadow_sun', accent: '#fbbf24', accent2: '#facc15', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #422006 0%, #eab308 55%, #713f12 100%)',
  },
  {
    id: 'volcano_ember', name: 'Obsidian Caldera', category: 'nature', price: 16500, badge: 'MAGMA',
    desc: 'Cracked basalt magma grid, glowing volcanic peaks & rising embers',
    bgGrad: 'linear-gradient(180deg, #1c0809 0%, #5c1212 52%, #1a0608 100%)',
    pattern: 'cracked_geo', patternColor: '#fb923c', scene: 'volcano_peaks', accent: '#f97316', accent2: '#ef4444', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #1c0809 0%, #b91c1c 50%, #f97316 100%)',
  },

  // Culture & Architecture Worlds (7)
  {
    id: 'moroccan_night', name: 'Marrakech Star Court', category: 'culture', price: 5500, badge: 'MOSAIC',
    desc: 'Ornate 8-point Moroccan tilework, palace arches & hanging brass lamps',
    bgGrad: 'linear-gradient(180deg, #141242 0%, #2e1d6e 52%, #141038 100%)',
    pattern: 'moroccan', patternColor: '#fbbf24', scene: 'palace_arches', accent: '#f59e0b', accent2: '#38bdf8', particles: 'p-stars',
    preview: 'linear-gradient(180deg, #1e1b4b 0%, #4338ca 52%, #f59e0b 100%)',
  },
  {
    id: 'cairo_pyramids', name: 'Giza Sun Temple', category: 'culture', price: 7200, badge: 'ANCIENT',
    desc: 'Egyptian sacred lotus-chevron relief, Great Pyramids & golden moon',
    bgGrad: 'linear-gradient(180deg, #1b1338 0%, #4c2854 48%, #78350f 100%)',
    pattern: 'egyptian', patternColor: '#fde047', scene: 'pyramids', accent: '#fbbf24', accent2: '#f97316', particles: 'p-stars',
    preview: 'linear-gradient(180deg, #1e1b4b 0%, #92400e 58%, #fbbf24 100%)',
  },
  {
    id: 'art_deco_gatsby', name: 'Emerald Deco Gala', category: 'culture', price: 9000, badge: 'DECO',
    desc: '1920s golden Art Deco fan sunbursts & geometric emerald ballroom',
    bgGrad: 'linear-gradient(180deg, #05211c 0%, #0c3d35 50%, #051c18 100%)',
    pattern: 'art_deco', patternColor: '#fde047', scene: 'deco_arch', accent: '#fbbf24', accent2: '#34d399', particles: 'p-cosmic',
    preview: 'linear-gradient(180deg, #064e3b 0%, #047857 52%, #fbbf24 100%)',
  },
  {
    id: 'zen_garden', name: 'Kyoto Sand Garden', category: 'culture', price: 10500, badge: 'SERENE',
    desc: 'Raked Zen concentric stone-garden ripples, torii silhouette & calm sky',
    bgGrad: 'linear-gradient(180deg, #182032 0%, #2c3e50 52%, #1a2433 100%)',
    pattern: 'zen_ripples', patternColor: '#cbd5e1', scene: 'torii_moon', accent: '#f87171', accent2: '#e2e8f0', particles: 'p-petals',
    preview: 'linear-gradient(180deg, #1e293b 0%, #475569 55%, #f87171 100%)',
  },
  {
    id: 'gothic_cathedral', name: 'Cathedral Rose Glass', category: 'culture', price: 14000, badge: 'ROYAL',
    desc: 'Stained-glass cathedral lancet arches & luminous sapphire-rose tracery',
    bgGrad: 'linear-gradient(180deg, #12092e 0%, #2e1065 50%, #1a0b38 100%)',
    pattern: 'gothic_arch', patternColor: '#c4b5fd', scene: 'rose_window', accent: '#e879f9', accent2: '#60a5fa', particles: 'p-crystals',
    preview: 'linear-gradient(180deg, #1e1b4b 0%, #6d28d9 52%, #ec4899 100%)',
  },
  {
    id: 'venice_canal', name: 'Venetian Starlight', category: 'culture', price: 17000, badge: 'ROMANCE',
    desc: 'Venetian diamond quatrefoil fresco, domed skyline & lagoon reflections',
    bgGrad: 'linear-gradient(180deg, #0b1838 0%, #1d356b 48%, #102047 100%)',
    pattern: 'quatrefoil', patternColor: '#93c5fd', scene: 'venice_dome', accent: '#fbbf24', accent2: '#60a5fa', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #0f172a 0%, #1d4ed8 54%, #fbbf24 100%)',
  },
  {
    id: 'aztec_gold', name: 'Mayan Sun Pyramid', category: 'culture', price: 21000, badge: 'TEMPLE',
    desc: 'Stepped Mesoamerican fretwork pattern, jungle pyramid & golden sun',
    bgGrad: 'linear-gradient(180deg, #0c2618 0%, #1e4d30 48%, #2e1d08 100%)',
    pattern: 'aztec_step', patternColor: '#fcd34d', scene: 'step_pyramid', accent: '#f59e0b', accent2: '#4ade80', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #14532d 0%, #ca8a04 60%, #422006 100%)',
  },

  // Cosmic & Space Worlds (6)
  {
    id: 'solar_eclipse', name: 'Crimson Eclipse', category: 'cosmic', price: 6800, badge: 'ECLIPSE',
    desc: 'Concentric eclipse rings, blazing corona ring & dark velvet cosmos',
    bgGrad: 'linear-gradient(180deg, #12061c 0%, #3b0a2a 50%, #14051a 100%)',
    pattern: 'eclipse_rings', patternColor: '#fb7185', scene: 'eclipse_sun', accent: '#f43f5e', accent2: '#fbbf24', particles: 'p-stars',
    preview: 'radial-gradient(circle at 50% 35%, #f43f5e 0%, #4c0519 52%, #09030f 100%)',
  },
  {
    id: 'saturn_rings', name: 'Saturnian Orbit', category: 'cosmic', price: 10000, badge: 'PLANET',
    desc: 'Celestial longitude grid, ringed gas giant & shimmering orbital stardust',
    bgGrad: 'linear-gradient(180deg, #070d29 0%, #172554 50%, #1e1b4b 100%)',
    pattern: 'meridian', patternColor: '#7dd3fc', scene: 'ringed_planet', accent: '#38bdf8', accent2: '#fde047', particles: 'p-stars',
    preview: 'linear-gradient(160deg, #020617 0%, #1d4ed8 52%, #f59e0b 100%)',
  },
  {
    id: 'supernova_mint', name: 'Emerald Supernova', category: 'cosmic', price: 13500, badge: 'GALAXY',
    desc: 'Starburst ray lattice, turquoise nebula spiral & cosmic dust',
    bgGrad: 'linear-gradient(180deg, #041c24 0%, #0b4a54 50%, #081e30 100%)',
    pattern: 'starburst', patternColor: '#5eead4', scene: 'spiral_galaxy', accent: '#2dd4bf', accent2: '#38bdf8', particles: 'p-crystals',
    preview: 'radial-gradient(circle at 40% 30%, #2dd4bf 0%, #0e7490 48%, #041c24 100%)',
  },
  {
    id: 'lunar_observatory', name: 'Lunar Observatory', category: 'cosmic', price: 18500, badge: 'ASTRO',
    desc: 'Astronomer star-chart grid, full silver moon & brass dome silhouette',
    bgGrad: 'linear-gradient(180deg, #0b1126 0%, #1c2a54 50%, #0c132b 100%)',
    pattern: 'star_chart', patternColor: '#cbd5e1', scene: 'observatory', accent: '#e2e8f0', accent2: '#38bdf8', particles: 'p-stars',
    preview: 'linear-gradient(180deg, #0f172a 0%, #334155 55%, #94a3b8 100%)',
  },
  {
    id: 'andromeda_rose', name: 'Andromeda Rose', category: 'cosmic', price: 26000, badge: 'NEBULA',
    desc: 'Cosmic diamond-constellation mesh, magenta star nursery & comets',
    bgGrad: 'linear-gradient(180deg, #1f0629 0%, #58125c 50%, #1b0729 100%)',
    pattern: 'constellation', patternColor: '#f9a8d4', scene: 'cosmic_rings', accent: '#ec4899', accent2: '#a855f7', particles: 'p-cosmic',
    preview: 'radial-gradient(circle at 60% 25%, #ec4899 0%, #6b21a8 52%, #1a0526 100%)',
  },
  {
    id: 'astral_temple', name: 'Astral Infinity', category: 'cosmic', price: 42000, badge: 'LEGEND',
    desc: 'Sacred Metatron hex-star cosmos, golden portals & infinite galaxies',
    bgGrad: 'linear-gradient(180deg, #060417 0%, #1e104d 50%, #0a0826 100%)',
    pattern: 'sacred_hex', patternColor: '#fde047', scene: 'astral_portal', accent: '#fbbf24', accent2: '#38bdf8', particles: 'p-cosmic',
    preview: 'radial-gradient(circle at 50% 25%, #fde047 0%, #4c1d95 45%, #060417 100%)',
  },

  // Fantasy & Enchanted Worlds (5)
  {
    id: 'crystal_cavern', name: 'Amethyst Crystal Cave', category: 'fantasy', price: 6500, badge: 'CRYSTAL',
    desc: 'Crystalline shard tessellation, glowing cave spires & gem shimmer',
    bgGrad: 'linear-gradient(180deg, #160933 0%, #3b1775 50%, #180a36 100%)',
    pattern: 'facets', patternColor: '#d8b4fe', scene: 'crystal_spires', accent: '#c084fc', accent2: '#38bdf8', particles: 'p-crystals',
    preview: 'linear-gradient(180deg, #1e1042 0%, #7c3aed 52%, #38bdf8 100%)',
  },
  {
    id: 'enchanted_forest', name: 'Bioluminescent Woods', category: 'fantasy', price: 9500, badge: 'FAIRY',
    desc: 'Botanical vine filigree pattern, glowing spirit trees & cyan spores',
    bgGrad: 'linear-gradient(180deg, #061c24 0%, #0d3d47 50%, #09242e 100%)',
    pattern: 'vine_weave', patternColor: '#5eead4', scene: 'glow_forest', accent: '#2dd4bf', accent2: '#4ade80', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #042f2e 0%, #0d9488 52%, #4ade80 100%)',
  },
  {
    id: 'cloud_kingdom', name: 'Sky Cloud Citadel', category: 'fantasy', price: 13000, badge: 'SKY',
    desc: 'Scalloped cloud-scroll pattern, floating sky towers & sunlit clouds',
    bgGrad: 'linear-gradient(180deg, #102a63 0%, #2563eb 52%, #1e3a8a 100%)',
    pattern: 'cloud_scroll', patternColor: '#e0f2fe', scene: 'floating_castle', accent: '#fde047', accent2: '#bae6fd', particles: 'p-stars',
    preview: 'linear-gradient(180deg, #1d4ed8 0%, #60a5fa 55%, #fde047 100%)',
  },
  {
    id: 'candy_kingdom', name: 'Pastel Sugar Swirl', category: 'fantasy', price: 16000, badge: 'SWEET',
    desc: 'Playful diagonal lollipop stripes, frosting hills & glowing sprinkles',
    bgGrad: 'linear-gradient(180deg, #4a1242 0%, #9d174d 50%, #581c87 100%)',
    pattern: 'candy_stripe', patternColor: '#fbcfe8', scene: 'candy_hills', accent: '#f472b6', accent2: '#fde047', particles: 'p-petals',
    preview: 'linear-gradient(135deg, #db2777 0%, #f472b6 50%, #a855f7 100%)',
  },
  {
    id: 'dragon_sanctuary', name: 'Dragon Rune Keep', category: 'fantasy', price: 29000, badge: 'EPIC',
    desc: 'Interlocking dragon-scale armor weave, fortress spires & amber glow',
    bgGrad: 'linear-gradient(180deg, #1f0a14 0%, #521322 50%, #1c0b17 100%)',
    pattern: 'scales', patternColor: '#fda4af', scene: 'volcano_peaks', accent: '#fb7185', accent2: '#fbbf24', particles: 'p-cosmic',
    preview: 'linear-gradient(180deg, #2e0712 0%, #9f1239 55%, #f59e0b 100%)',
  },

  // Modern, Retro & Sci-Fi Worlds (5)
  {
    id: 'cyber_tokyo', name: 'Neo Tokyo Circuit', category: 'modern', price: 7800, badge: 'CYBER',
    desc: 'Glowing microchip PCB circuit traces, neon skyline & cyan pulses',
    bgGrad: 'linear-gradient(180deg, #070921 0%, #131c4a 52%, #0a0924 100%)',
    pattern: 'circuit', patternColor: '#22d3ee', scene: 'neon_skyline', accent: '#06b6d4', accent2: '#ec4899', particles: 'p-crystals',
    preview: 'linear-gradient(160deg, #020617 0%, #0891b2 48%, #db2777 100%)',
  },
  {
    id: 'synthwave_80s', name: 'Synthwave Outrun', category: 'modern', price: 11500, badge: 'RETRO',
    desc: '80s laser perspective horizon grid, striped retro sun & violet mist',
    bgGrad: 'linear-gradient(180deg, #140533 0%, #4a126b 50%, #170838 100%)',
    pattern: 'synth_grid', patternColor: '#f472b6', scene: 'synth_sun', accent: '#f472b6', accent2: '#38bdf8', particles: 'p-cosmic',
    preview: 'linear-gradient(180deg, #1e0647 0%, #c026d3 52%, #fb923c 100%)',
  },
  {
    id: 'steampunk_clock', name: 'Brass Clockwork Hall', category: 'modern', price: 15500, badge: 'BRASS',
    desc: 'Interlocking Victorian brass gears, warm copper glow & steam vents',
    bgGrad: 'linear-gradient(180deg, #1f140d 0%, #4d2f18 50%, #24160d 100%)',
    pattern: 'gears', patternColor: '#fcd34d', scene: 'clock_face', accent: '#f59e0b', accent2: '#fb923c', particles: 'p-fireflies',
    preview: 'linear-gradient(180deg, #291a0e 0%, #92400e 52%, #fbbf24 100%)',
  },
  {
    id: 'bauhaus_prism', name: 'Nordic Geometric Art', category: 'modern', price: 19500, badge: 'STUDIO',
    desc: 'Minimalist Bauhaus quarter-circle mosaic & crisp indigo-coral balance',
    bgGrad: 'linear-gradient(180deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
    pattern: 'bauhaus', patternColor: '#94a3b8', scene: 'deco_arch', accent: '#38bdf8', accent2: '#fb7185', particles: 'p-stars',
    preview: 'linear-gradient(135deg, #0f172a 0%, #3b82f6 50%, #f43f5e 100%)',
  },
  {
    id: 'hologram_matrix', name: 'Quantum Holo Grid', category: 'modern', price: 32000, badge: 'FUTURE',
    desc: 'Isometric 3D cube tessellation, holographic prism beam & data sparks',
    bgGrad: 'linear-gradient(180deg, #041326 0%, #0d2b52 50%, #101740 100%)',
    pattern: 'iso_cubes', patternColor: '#67e8f9', scene: 'astral_portal', accent: '#22d3ee', accent2: '#a855f7', particles: 'p-crystals',
    preview: 'linear-gradient(135deg, #041326 0%, #06b6d4 52%, #7c3aed 100%)',
  },
];

export const THEME_MAP = Object.fromEntries(AMBIENT_THEMES.map((t) => [t.id, t]));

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
  { id: 'pack_undo',    name: '↩️ Undo x5',           desc: 'Step back 5 tricky pours',                             price: 600,  type: 'undo',    amount: 5, accent: '#3b82f6' },
  { id: 'pack_hint',    name: '💡 Smart Hint x3',     desc: 'Instant solver move when you ask for help',            price: 750,  type: 'hint',    amount: 3, accent: '#f59e0b' },
  { id: 'pack_shuffle', name: '🔀 Shuffle x3',        desc: 'Remix stuck unlocked bottles cleanly',                 price: 900,  type: 'shuffle', amount: 3, accent: '#a855f7' },
  { id: 'pack_unlock',  name: '🔑 Break Seal x3',     desc: 'Instantly unlock 1 Rope Veil or Vine Lock on Boss levels', price: 4000, type: 'unlock', amount: 3, accent: '#eab308' },
  { id: 'pack_magnet',  name: '🪄 Color Magnet x2',   desc: 'Gather & complete 1 entire color into a sealed bottle',    price: 4500, type: 'magnet', amount: 2, accent: '#ec4899' },
  { id: 'pack_mega',    name: '⚡ Grand Master Pack', desc: '5 Undos + 5 Hints + 5 Shuffles + 3 Keys + 2 Magnets',      price: 9500, type: 'bundle', amount: 5, accent: '#22c55e' },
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

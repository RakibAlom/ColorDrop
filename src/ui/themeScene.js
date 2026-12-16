import { THEME_MAP } from '../data/catalog.js';

/**
 * 22 Distinct Repeating Architectural & Geometric Full-Screen Background Patterns
 * Each World Theme renders its own FULL background pattern structure (zero shared static watermark!).
 */
function buildPatternDef(patternType, patId, color) {
  const c = color || '#ffffff';
  const defs = {
    constellation: `
      <pattern id="${patId}" width="96" height="96" patternUnits="userSpaceOnUse">
        <path d="M12 18 L52 34 L82 14 M52 34 L36 78 L86 72" fill="none" stroke="${c}" stroke-opacity="0.11" stroke-width="1"/>
        <circle cx="12" cy="18" r="2.2" fill="${c}" fill-opacity="0.24"/>
        <circle cx="52" cy="34" r="2.8" fill="${c}" fill-opacity="0.28"/>
        <circle cx="82" cy="14" r="1.8" fill="${c}" fill-opacity="0.22"/>
        <circle cx="36" cy="78" r="2.2" fill="${c}" fill-opacity="0.24"/>
        <circle cx="86" cy="72" r="1.8" fill="${c}" fill-opacity="0.2"/>
      </pattern>`,
    seigaiha: `
      <pattern id="${patId}" width="64" height="32" patternUnits="userSpaceOnUse">
        <path d="M0 32 A32 32 0 0 1 64 32 M10 32 A22 22 0 0 1 54 32 M20 32 A12 12 0 0 1 44 32" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.2"/>
        <path d="M-32 16 A32 32 0 0 1 32 16 M32 16 A32 32 0 0 1 96 16" fill="none" stroke="${c}" stroke-opacity="0.11" stroke-width="1.1"/>
      </pattern>`,
    asanoha: `
      <pattern id="${patId}" width="60" height="60" patternUnits="userSpaceOnUse">
        <path d="M30 0 L60 30 L30 60 L0 30 Z M30 0 L30 60 M0 30 L60 30 M15 15 L45 45 M45 15 L15 45" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="1"/>
        <circle cx="30" cy="30" r="2.2" fill="${c}" fill-opacity="0.2"/>
      </pattern>`,
    facets: `
      <pattern id="${patId}" width="72" height="72" patternUnits="userSpaceOnUse">
        <polygon points="36,4 68,26 56,68 16,68 4,26" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="1.1"/>
        <path d="M36 4 L36 38 L68 26 M36 38 L4 26 M36 38 L56 68 M36 38 L16 68" fill="none" stroke="${c}" stroke-opacity="0.11" stroke-width="1"/>
      </pattern>`,
    coral_rings: `
      <pattern id="${patId}" width="76" height="76" patternUnits="userSpaceOnUse">
        <circle cx="38" cy="38" r="28" fill="none" stroke="${c}" stroke-opacity="0.12" stroke-width="1.2"/>
        <circle cx="38" cy="38" r="16" fill="none" stroke="${c}" stroke-opacity="0.1" stroke-width="1"/>
        <circle cx="0" cy="0" r="22" fill="none" stroke="${c}" stroke-opacity="0.09" stroke-width="1"/>
        <circle cx="76" cy="76" r="22" fill="none" stroke="${c}" stroke-opacity="0.09" stroke-width="1"/>
      </pattern>`,
    orbits: `
      <pattern id="${patId}" width="110" height="110" patternUnits="userSpaceOnUse">
        <ellipse cx="55" cy="55" rx="46" ry="20" transform="rotate(-24 55 55)" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="1.1"/>
        <ellipse cx="55" cy="55" rx="46" ry="20" transform="rotate(36 55 55)" fill="none" stroke="${c}" stroke-opacity="0.1" stroke-width="1"/>
        <circle cx="55" cy="55" r="3" fill="${c}" fill-opacity="0.22"/>
      </pattern>`,
    bamboo: `
      <pattern id="${patId}" width="54" height="90" patternUnits="userSpaceOnUse">
        <path d="M14 0 L14 90 M22 0 L22 90 M42 0 L42 90" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="1.4"/>
        <path d="M11 30 L25 30 M11 64 L25 64 M39 46 L49 46" fill="none" stroke="${c}" stroke-opacity="0.18" stroke-width="1.8"/>
        <path d="M22 30 Q33 22 36 14 Q28 24 22 30 Z" fill="${c}" fill-opacity="0.14"/>
      </pattern>`,
    snowflakes: `
      <pattern id="${patId}" width="80" height="80" patternUnits="userSpaceOnUse">
        <g stroke="${c}" stroke-opacity="0.15" stroke-width="1.2" stroke-linecap="round">
          <path d="M40 16 L40 64 M16 40 L64 40 M23 23 L57 57 M57 23 L23 57" fill="none"/>
          <path d="M36 22 L40 26 L44 22 M36 58 L40 54 L44 58 M22 36 L26 40 L22 44 M58 36 L54 40 L58 44" fill="none"/>
        </g>
      </pattern>`,
    chevrons: `
      <pattern id="${patId}" width="48" height="36" patternUnits="userSpaceOnUse">
        <path d="M0 18 L24 4 L48 18 M0 34 L24 20 L48 34" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.4"/>
      </pattern>`,
    scales: `
      <pattern id="${patId}" width="48" height="42" patternUnits="userSpaceOnUse">
        <path d="M0 21 Q12 42 24 21 Q36 42 48 21 M-24 0 Q-12 21 0 0 Q12 21 24 0 Q36 21 48 0" fill="none" stroke="${c}" stroke-opacity="0.15" stroke-width="1.25"/>
      </pattern>`,
    tartan_diag: `
      <pattern id="${patId}" width="56" height="56" patternUnits="userSpaceOnUse">
        <path d="M0 28 L28 0 L56 28 L28 56 Z" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="1.2"/>
        <path d="M0 0 L56 56 M56 0 L0 56" fill="none" stroke="${c}" stroke-opacity="0.08" stroke-width="1"/>
      </pattern>`,
    honeycomb: `
      <pattern id="${patId}" width="56" height="48" patternUnits="userSpaceOnUse">
        <polygon points="14,2 42,2 56,24 42,46 14,46 0,24" fill="none" stroke="${c}" stroke-opacity="0.15" stroke-width="1.3"/>
      </pattern>`,
    cracked_geo: `
      <pattern id="${patId}" width="84" height="84" patternUnits="userSpaceOnUse">
        <path d="M0 20 L26 12 L52 34 L84 20 M26 12 L18 54 L56 68 L84 54 M18 54 L0 74 M52 34 L56 68" fill="none" stroke="${c}" stroke-opacity="0.15" stroke-width="1.3"/>
      </pattern>`,
    moroccan: `
      <pattern id="${patId}" width="64" height="64" patternUnits="userSpaceOnUse">
        <polygon points="32,4 40,24 60,32 40,40 32,60 24,40 4,32 24,24" fill="none" stroke="${c}" stroke-opacity="0.16" stroke-width="1.2"/>
        <rect x="18" y="18" width="28" height="28" fill="none" stroke="${c}" stroke-opacity="0.1" stroke-width="1"/>
      </pattern>`,
    egyptian: `
      <pattern id="${patId}" width="60" height="48" patternUnits="userSpaceOnUse">
        <path d="M0 44 L30 6 L60 44 Z M14 44 L30 22 L46 44" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.2"/>
        <circle cx="30" cy="36" r="3" fill="${c}" fill-opacity="0.18"/>
      </pattern>`,
    art_deco: `
      <pattern id="${patId}" width="64" height="48" patternUnits="userSpaceOnUse">
        <path d="M32 48 L32 8 M32 48 L12 14 M32 48 L52 14 M32 48 L2 28 M32 48 L62 28" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="1"/>
        <path d="M0 48 A32 32 0 0 1 64 48 M12 48 A20 20 0 0 1 52 48" fill="none" stroke="${c}" stroke-opacity="0.16" stroke-width="1.3"/>
      </pattern>`,
    zen_ripples: `
      <pattern id="${patId}" width="88" height="44" patternUnits="userSpaceOnUse">
        <path d="M0 11 Q22 2 44 11 T88 11 M0 22 Q22 13 44 22 T88 22 M0 33 Q22 24 44 33 T88 33" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.2"/>
      </pattern>`,
    gothic_arch: `
      <pattern id="${patId}" width="56" height="84" patternUnits="userSpaceOnUse">
        <path d="M4 84 L4 34 Q4 8 28 4 Q52 8 52 34 L52 84" fill="none" stroke="${c}" stroke-opacity="0.15" stroke-width="1.3"/>
        <circle cx="28" cy="28" r="9" fill="none" stroke="${c}" stroke-opacity="0.12" stroke-width="1"/>
      </pattern>`,
    quatrefoil: `
      <pattern id="${patId}" width="58" height="58" patternUnits="userSpaceOnUse">
        <path d="M29 6 A12 12 0 0 1 46 23 A12 12 0 0 1 29 52 A12 12 0 0 1 12 23 A12 12 0 0 1 29 6 Z" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.2"/>
      </pattern>`,
    aztec_step: `
      <pattern id="${patId}" width="64" height="48" patternUnits="userSpaceOnUse">
        <path d="M0 36 H14 V24 H26 V12 H38 V24 H50 V36 H64" fill="none" stroke="${c}" stroke-opacity="0.15" stroke-width="1.4"/>
        <rect x="28" y="28" width="8" height="8" fill="none" stroke="${c}" stroke-opacity="0.12" stroke-width="1"/>
      </pattern>`,
    eclipse_rings: `
      <pattern id="${patId}" width="92" height="92" patternUnits="userSpaceOnUse">
        <circle cx="46" cy="46" r="32" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.3"/>
        <circle cx="52" cy="44" r="24" fill="none" stroke="${c}" stroke-opacity="0.1" stroke-width="1"/>
      </pattern>`,
    meridian: `
      <pattern id="${patId}" width="72" height="72" patternUnits="userSpaceOnUse">
        <path d="M0 36 H72 M36 0 V72" fill="none" stroke="${c}" stroke-opacity="0.1" stroke-width="1"/>
        <circle cx="36" cy="36" r="24" fill="none" stroke="${c}" stroke-opacity="0.12" stroke-width="1" stroke-dasharray="4 5"/>
      </pattern>`,
    starburst: `
      <pattern id="${patId}" width="76" height="76" patternUnits="userSpaceOnUse">
        <path d="M38 10 L42 34 L66 38 L42 42 L38 66 L34 42 L10 38 L34 34 Z" fill="none" stroke="${c}" stroke-opacity="0.15" stroke-width="1.1"/>
      </pattern>`,
    star_chart: `
      <pattern id="${patId}" width="84" height="84" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="84" height="84" fill="none" stroke="${c}" stroke-opacity="0.08" stroke-width="0.9"/>
        <circle cx="42" cy="42" r="28" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="1"/>
        <path d="M42 14 V70 M14 42 H70" fill="none" stroke="${c}" stroke-opacity="0.1" stroke-width="0.8"/>
      </pattern>`,
    sacred_hex: `
      <pattern id="${patId}" width="76" height="76" patternUnits="userSpaceOnUse">
        <polygon points="38,6 66,54 10,54" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.1"/>
        <polygon points="38,70 66,22 10,22" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.1"/>
        <circle cx="38" cy="38" r="22" fill="none" stroke="${c}" stroke-opacity="0.1" stroke-width="1"/>
      </pattern>`,
    vine_weave: `
      <pattern id="${patId}" width="64" height="80" patternUnits="userSpaceOnUse">
        <path d="M16 0 Q38 20 16 40 Q-6 60 16 80 M48 0 Q26 20 48 40 Q70 60 48 80" fill="none" stroke="${c}" stroke-opacity="0.15" stroke-width="1.3"/>
      </pattern>`,
    cloud_scroll: `
      <pattern id="${patId}" width="92" height="52" patternUnits="userSpaceOnUse">
        <path d="M10 34 Q10 20 24 20 Q30 10 46 12 Q60 10 66 20 Q80 20 80 34 Z" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.2"/>
      </pattern>`,
    candy_stripe: `
      <pattern id="${patId}" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
        <rect x="0" y="0" width="12" height="44" fill="${c}" fill-opacity="0.08"/>
        <line x1="26" y1="0" x2="26" y2="44" stroke="${c}" stroke-opacity="0.12" stroke-width="1.5" stroke-dasharray="6 6"/>
      </pattern>`,
    circuit: `
      <pattern id="${patId}" width="80" height="80" patternUnits="userSpaceOnUse">
        <path d="M10 10 H36 L48 22 H72 M14 48 H34 L46 60 V76 M62 10 V42 L74 54" fill="none" stroke="${c}" stroke-opacity="0.16" stroke-width="1.3"/>
        <circle cx="10" cy="10" r="2.6" fill="${c}" fill-opacity="0.22"/>
        <circle cx="72" cy="22" r="2.6" fill="${c}" fill-opacity="0.22"/>
        <circle cx="14" cy="48" r="2.6" fill="${c}" fill-opacity="0.22"/>
        <circle cx="74" cy="54" r="2.6" fill="${c}" fill-opacity="0.22"/>
      </pattern>`,
    synth_grid: `
      <pattern id="${patId}" width="46" height="46" patternUnits="userSpaceOnUse">
        <path d="M0 46 H46 M46 0 V46" fill="none" stroke="${c}" stroke-opacity="0.16" stroke-width="1.1"/>
      </pattern>`,
    gears: `
      <pattern id="${patId}" width="76" height="76" patternUnits="userSpaceOnUse">
        <circle cx="38" cy="38" r="22" fill="none" stroke="${c}" stroke-opacity="0.15" stroke-width="2.2" stroke-dasharray="6 5"/>
        <circle cx="38" cy="38" r="12" fill="none" stroke="${c}" stroke-opacity="0.13" stroke-width="1.2"/>
        <circle cx="38" cy="38" r="4" fill="${c}" fill-opacity="0.18"/>
      </pattern>`,
    bauhaus: `
      <pattern id="${patId}" width="64" height="64" patternUnits="userSpaceOnUse">
        <path d="M0 32 A32 32 0 0 1 32 0 L32 32 Z" fill="${c}" fill-opacity="0.06"/>
        <path d="M64 32 A32 32 0 0 1 32 64 L32 32 Z" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.2"/>
        <circle cx="48" cy="16" r="6" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.2"/>
      </pattern>`,
    iso_cubes: `
      <pattern id="${patId}" width="60" height="52" patternUnits="userSpaceOnUse">
        <path d="M30 0 L60 15 L60 37 L30 52 L0 37 L0 15 Z M30 0 L30 26 L60 15 M30 26 L0 15 M30 26 L30 52" fill="none" stroke="${c}" stroke-opacity="0.14" stroke-width="1.1"/>
      </pattern>`,
  };
  return defs[patternType] || defs.constellation;
}

/**
 * 20 Scenic Landmark Silhouettes & Atmospheric Lighting Overlays
 */
function buildSceneArtwork(sceneType, a1, a2) {
  const scenes = {
    moon_lagoon: `
      <path d="M 312 72 A 22 22 0 1 0 336 100 A 17 17 0 1 1 312 72 Z" fill="#fef9c3" opacity="0.72"/>
      <path d="M 0 695 Q 100 668 200 692 T 400 684 L 400 850 L 0 850 Z" fill="${a1}" fill-opacity="0.11"/>
      <path d="M 0 745 Q 120 720 240 746 T 400 738 L 400 850 L 0 850 Z" fill="${a2}" fill-opacity="0.14"/>`,
    tiki_beach: `
      <path d="M 136 58 A 18 18 0 1 0 156 80 A 14 14 0 1 1 136 58 Z" fill="#fffbeb" opacity="0.88"/>
      <path d="M 0 28 Q 95 62 190 22" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="1.5"/>
      <circle cx="34" cy="40" r="4.5" fill="#fde047"/><circle cx="78" cy="48" r="4.5" fill="#f472b6"/>
      <circle cx="122" cy="43" r="4.5" fill="#38bdf8"/><circle cx="164" cy="30" r="4.5" fill="#fb923c"/>
      <path d="M 0 740 Q 110 710 210 740 T 400 732 L 400 850 L 0 850 Z" fill="${a2}" fill-opacity="0.18"/>`,
    sakura_shrine: `
      <path d="M 0 112 Q 90 130 162 84" stroke="#581c87" stroke-width="5.5" fill="none" stroke-linecap="round"/>
      <path d="M 400 98 Q 312 132 248 90" stroke="#581c87" stroke-width="5.5" fill="none" stroke-linecap="round"/>
      <circle cx="92" cy="116" r="15" fill="${a1}" fill-opacity="0.48"/>
      <circle cx="308" cy="112" r="17" fill="${a1}" fill-opacity="0.48"/>
      <g transform="translate(46,120)"><line x1="12" y1="0" x2="12" y2="12" stroke="${a2}" stroke-width="1.4"/><ellipse cx="12" cy="26" rx="10" ry="14" fill="#fb7185" stroke="${a2}" stroke-width="1.4"/></g>
      <g transform="translate(330,115)"><line x1="12" y1="0" x2="12" y2="12" stroke="${a2}" stroke-width="1.4"/><ellipse cx="12" cy="26" rx="10" ry="14" fill="#fb7185" stroke="${a2}" stroke-width="1.4"/></g>`,
    aurora_peaks: `
      <path class="aurora-ribbon" d="M -20 140 Q 110 60 220 155 T 430 110 L 430 265 Q 260 205 140 280 T -20 225 Z" fill="${a1}" fill-opacity="0.22"/>
      <path class="aurora-ribbon delay" d="M -20 215 Q 140 145 260 240 T 430 185 L 430 340 Q 250 295 120 355 T -20 305 Z" fill="${a2}" fill-opacity="0.18"/>
      <polygon points="0,850 75,715 155,850" fill="rgba(15,23,42,0.5)"/>
      <polygon points="115,850 225,685 340,850" fill="rgba(30,41,59,0.45)"/>
      <polygon points="270,850 365,715 430,850" fill="rgba(15,23,42,0.52)"/>`,
    sunset_ocean: `
      <circle cx="200" cy="195" r="52" fill="${a1}" fill-opacity="0.24"/>
      <circle cx="200" cy="195" r="34" fill="#fffbeb" fill-opacity="0.34"/>
      <path d="M 0 680 Q 100 652 200 682 T 400 672 L 400 850 L 0 850 Z" fill="${a2}" fill-opacity="0.2"/>`,
    cosmic_rings: `
      <ellipse cx="200" cy="425" rx="170" ry="290" fill="none" stroke="${a1}" stroke-opacity="0.16" stroke-width="1.4" stroke-dasharray="6 10"/>
      <path d="M 32 76 L 36 84 L 44 87 L 36 90 L 32 98 L 28 90 L 20 87 L 28 84 Z" fill="${a1}" opacity="0.72"/>
      <path d="M 342 132 L 345 139 L 352 142 L 345 145 L 342 152 L 339 145 L 332 142 L 339 139 Z" fill="#fef08a" opacity="0.78"/>`,
    bamboo_hills: `
      <path d="M 0 710 Q 120 640 240 700 T 400 680 L 400 850 L 0 850 Z" fill="${a1}" fill-opacity="0.14"/>
      <path d="M 0 760 Q 140 710 270 755 T 400 740 L 400 850 L 0 850 Z" fill="#022c22" fill-opacity="0.5"/>`,
    pine_alps: `
      <polygon points="0,850 90,680 185,850" fill="rgba(224,242,254,0.14)"/>
      <polygon points="140,850 250,655 370,850" fill="rgba(186,230,253,0.16)"/>
      <polygon points="275,850 360,700 430,850" fill="rgba(224,242,254,0.12)"/>`,
    desert_dunes: `
      <circle cx="290" cy="145" r="36" fill="${a2}" fill-opacity="0.26"/>
      <path d="M 0 710 Q 130 655 260 715 T 400 695 L 400 850 L 0 850 Z" fill="${a1}" fill-opacity="0.18"/>
      <path d="M 0 760 Q 160 725 320 770 L 400 760 L 400 850 L 0 850 Z" fill="rgba(69,26,3,0.45)"/>`,
    underwater_rays: `
      <polygon points="60,0 130,0 210,850 90,850" fill="${a1}" fill-opacity="0.06"/>
      <polygon points="220,0 285,0 370,850 265,850" fill="${a2}" fill-opacity="0.06"/>
      <path d="M 0 740 Q 90 705 180 738 T 400 725 L 400 850 L 0 850 Z" fill="${a1}" fill-opacity="0.15"/>`,
    autumn_ridge: `
      <circle cx="200" cy="180" r="46" fill="${a2}" fill-opacity="0.22"/>
      <path d="M 0 720 Q 120 670 240 718 T 400 695 L 400 850 L 0 850 Z" fill="${a1}" fill-opacity="0.18"/>`,
    meadow_sun: `
      <circle cx="200" cy="160" r="48" fill="${a1}" fill-opacity="0.22"/>
      <path d="M 0 730 Q 130 675 260 725 T 400 710 L 400 850 L 0 850 Z" fill="${a2}" fill-opacity="0.15"/>`,
    volcano_peaks: `
      <polygon points="20,850 135,665 255,850" fill="rgba(15,6,8,0.52)"/>
      <polygon points="180,850 300,685 420,850" fill="rgba(30,8,10,0.48)"/>
      <ellipse cx="135" cy="668" rx="22" ry="6" fill="${a1}" fill-opacity="0.45"/>`,
    palace_arches: `
      <path d="M 0 850 L 0 710 Q 50 660 100 710 Q 150 660 200 710 Q 250 660 300 710 Q 350 660 400 710 L 400 850 Z" fill="rgba(15,10,48,0.42)" stroke="${a1}" stroke-opacity="0.25" stroke-width="1.5"/>`,
    pyramids: `
      <circle cx="310" cy="135" r="28" fill="${a1}" fill-opacity="0.34"/>
      <polygon points="20,850 140,685 260,850" fill="rgba(120,53,15,0.45)" stroke="${a1}" stroke-opacity="0.22"/>
      <polygon points="185,850 285,715 390,850" fill="rgba(92,38,10,0.5)"/>`,
    deco_arch: `
      <path d="M 24 850 L 24 120 Q 200 20 376 120 L 376 850" fill="none" stroke="${a1}" stroke-opacity="0.2" stroke-width="2"/>
      <path d="M 42 850 L 42 136 Q 200 44 358 136 L 358 850" fill="none" stroke="${a2}" stroke-opacity="0.14" stroke-width="1.2"/>`,
    torii_moon: `
      <circle cx="200" cy="185" r="52" fill="${a1}" fill-opacity="0.24"/>
      <path d="M 110 725 H 290 M 130 745 H 270 M 148 725 V 850 M 252 725 V 850" fill="none" stroke="rgba(15,23,42,0.55)" stroke-width="10" stroke-linecap="round"/>`,
    rose_window: `
      <circle cx="200" cy="210" r="90" fill="none" stroke="${a1}" stroke-opacity="0.18" stroke-width="2"/>
      <circle cx="200" cy="210" r="62" fill="none" stroke="${a2}" stroke-opacity="0.16" stroke-width="1.5" stroke-dasharray="8 8"/>`,
    venice_dome: `
      <path d="M 120 850 L 120 750 Q 200 660 280 750 L 280 850 Z" fill="rgba(15,23,42,0.45)" stroke="${a1}" stroke-opacity="0.22"/>
      <rect x="196" y="654" width="8" height="24" fill="${a1}" fill-opacity="0.3"/>`,
    step_pyramid: `
      <path d="M 40 850 V 810 H 80 V 770 H 120 V 730 H 160 V 690 H 240 V 730 H 280 V 770 H 320 V 810 H 360 V 850 Z" fill="rgba(20,40,18,0.48)" stroke="${a1}" stroke-opacity="0.22"/>`,
    eclipse_sun: `
      <circle cx="200" cy="195" r="54" fill="${a1}" fill-opacity="0.28"/>
      <circle cx="200" cy="195" r="42" fill="#09030f" stroke="${a2}" stroke-width="2.5" stroke-opacity="0.72"/>`,
    ringed_planet: `
      <circle cx="285" cy="155" r="34" fill="${a1}" fill-opacity="0.22"/>
      <ellipse cx="285" cy="155" rx="68" ry="16" transform="rotate(-18 285 155)" fill="none" stroke="${a2}" stroke-opacity="0.45" stroke-width="3"/>`,
    spiral_galaxy: `
      <ellipse cx="200" cy="220" rx="140" ry="52" transform="rotate(-22 200 220)" fill="none" stroke="${a1}" stroke-opacity="0.22" stroke-width="2"/>
      <ellipse cx="200" cy="220" rx="92" ry="34" transform="rotate(-22 200 220)" fill="none" stroke="${a2}" stroke-opacity="0.2" stroke-width="1.5"/>`,
    observatory: `
      <circle cx="295" cy="128" r="30" fill="${a1}" fill-opacity="0.28"/>
      <path d="M 80 850 L 80 760 Q 150 695 220 760 L 220 850 Z" fill="rgba(15,23,42,0.52)"/>`,
    astral_portal: `
      <polygon points="200,90 315,280 85,280" fill="none" stroke="${a1}" stroke-opacity="0.16" stroke-width="1.6"/>
      <polygon points="200,340 315,150 85,150" fill="none" stroke="${a2}" stroke-opacity="0.16" stroke-width="1.6"/>`,
    crystal_spires: `
      <polygon points="10,850 45,670 85,850" fill="${a1}" fill-opacity="0.18"/>
      <polygon points="315,850 355,660 395,850" fill="${a2}" fill-opacity="0.18"/>
      <polygon points="150,850 200,720 250,850" fill="${a1}" fill-opacity="0.12"/>`,
    glow_forest: `
      <ellipse cx="90" cy="760" rx="70" ry="90" fill="${a1}" fill-opacity="0.12"/>
      <ellipse cx="310" cy="750" rx="80" ry="95" fill="${a2}" fill-opacity="0.12"/>`,
    floating_castle: `
      <path d="M 35 760 Q 75 720 125 742 Q 165 712 225 740 Q 285 710 340 742 Q 375 730 400 752 L 400 850 L 0 850 L 0 765 Z" fill="${a2}" fill-opacity="0.2"/>`,
    candy_hills: `
      <path d="M 0 725 Q 100 665 200 725 T 400 720 L 400 850 L 0 850 Z" fill="${a1}" fill-opacity="0.22"/>
      <path d="M 0 770 Q 120 725 240 770 T 400 760 L 400 850 L 0 850 Z" fill="${a2}" fill-opacity="0.16"/>`,
    neon_skyline: `
      <path d="M 0 850 V 740 H 42 V 690 H 78 V 755 H 120 V 665 H 168 V 735 H 222 V 680 H 272 V 748 H 320 V 705 H 362 V 750 H 400 V 850 Z" fill="rgba(5,8,28,0.62)" stroke="${a1}" stroke-opacity="0.34" stroke-width="1.4"/>`,
    synth_sun: `
      <circle cx="200" cy="210" r="62" fill="${a1}" fill-opacity="0.24"/>
      <line x1="138" y1="215" x2="262" y2="215" stroke="#140533" stroke-width="4"/>
      <line x1="142" y1="229" x2="258" y2="229" stroke="#140533" stroke-width="5"/>
      <line x1="150" y1="244" x2="250" y2="244" stroke="#140533" stroke-width="6"/>`,
    clock_face: `
      <circle cx="200" cy="210" r="88" fill="none" stroke="${a1}" stroke-opacity="0.2" stroke-width="3" stroke-dasharray="4 10"/>
      <circle cx="200" cy="210" r="66" fill="none" stroke="${a2}" stroke-opacity="0.16" stroke-width="1.5"/>
      <path d="M 200 210 L 200 158 M 200 210 L 238 228" fill="none" stroke="${a1}" stroke-opacity="0.26" stroke-width="3" stroke-linecap="round"/>`,
  };
  return scenes[sceneType] || scenes.moon_lagoon;
}

/**
 * Rich Full-Patterned Animated World Theme Scenery & Live Particle FX Renderer
 * Transforms each of the 36 Shop Themes into a distinct architectural pattern + atmospheric world!
 */
export function renderThemeScene(containerEl, themeId) {
  if (!containerEl) return;
  const theme = THEME_MAP[themeId] || THEME_MAP.midnight_aurora;
  const uid = `wt${Math.random().toString(36).slice(2, 7)}`;
  const patId = `pat-${uid}`;
  const glowId = `glw-${uid}`;

  const patternMarkup = buildPatternDef(theme.pattern, patId, theme.patternColor);
  const sceneMarkup = buildSceneArtwork(theme.scene, theme.accent, theme.accent2);

  containerEl.innerHTML = `
    <svg class="scene-bg-svg" viewBox="0 0 400 850" preserveAspectRatio="xMidYMid slice">
      <defs>
        ${patternMarkup}
        <radialGradient id="${glowId}" cx="50%" cy="22%" r="62%">
          <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.28"/>
          <stop offset="55%" stop-color="${theme.accent2}" stop-opacity="0.11"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="400" height="850" fill="url(#${patId})"/>
      <rect width="400" height="850" fill="url(#${glowId})"/>
      ${sceneMarkup}
    </svg>
    <div class="scene-particles ${theme.particles || 'p-stars'}">
      <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
    </div>
  `;
}

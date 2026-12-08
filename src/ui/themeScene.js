/**
 * Rich Animated World Theme Scenery & Live Particle FX Renderer
 * Transforms each of the 6 Shop Themes into a distinct animated atmospheric world!
 */
export function renderThemeScene(containerEl, themeId) {
  if (!containerEl) return;

  const scenes = {
    midnight_aurora: `
      <svg class="scene-bg-svg" viewBox="0 0 400 850" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="maGlow" cx="50%" cy="22%" r="60%">
            <stop offset="0%" stop-color="rgba(56,189,248,0.34)"/>
            <stop offset="55%" stop-color="rgba(37,99,235,0.14)"/>
            <stop offset="100%" stop-color="rgba(11,16,56,0)"/>
          </radialGradient>
        </defs>
        <rect width="400" height="850" fill="url(#maGlow)"/>
        <path d="M 310 74 A 24 24 0 1 0 336 104 A 19 19 0 1 1 310 74 Z" fill="#fef9c3" opacity="0.88"/>
        <circle cx="62" cy="88" r="2" fill="#fff" opacity="0.8"/>
        <circle cx="138" cy="64" r="1.5" fill="#7dd3fc" opacity="0.9"/>
        <circle cx="242" cy="95" r="2.2" fill="#fde047" opacity="0.75"/>
        <circle cx="358" cy="140" r="1.6" fill="#fff" opacity="0.7"/>
        <circle cx="94" cy="155" r="1.4" fill="#bae6fd" opacity="0.7"/>
        <path d="M 0 680 Q 100 652 200 676 T 400 670 L 400 850 L 0 850 Z" fill="rgba(56,189,248,0.12)"/>
        <path d="M 0 735 Q 110 708 220 734 T 400 725 L 400 850 L 0 850 Z" fill="rgba(99,102,241,0.16)"/>
      </svg>
      <div class="scene-particles p-stars">
        <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
    `,

    tropical_tiki: `
      <svg class="scene-bg-svg" viewBox="0 0 400 850" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ttSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#072245" stop-opacity="0"/>
            <stop offset="45%" stop-color="#0d4b78" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#051329" stop-opacity="0.85"/>
          </linearGradient>
          <radialGradient id="ttHutGlow" cx="80%" cy="18%" r="32%">
            <stop offset="0%" stop-color="rgba(251,191,36,0.68)"/>
            <stop offset="55%" stop-color="rgba(249,115,22,0.22)"/>
            <stop offset="100%" stop-color="rgba(249,115,22,0)"/>
          </radialGradient>
        </defs>
        <rect width="400" height="850" fill="url(#ttHutGlow)"/>
        <!-- Crescent Moon & Hanging Fairy Lights (Images 1-3!) -->
        <path d="M 136 58 A 18 18 0 1 0 156 80 A 14 14 0 1 1 136 58 Z" fill="#fffbeb" opacity="0.92"/>
        <path d="M 0 28 Q 95 62 190 22" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
        <circle cx="34" cy="40" r="5" fill="#fde047"/><circle cx="78" cy="48" r="5" fill="#f472b6"/>
        <circle cx="122" cy="43" r="5" fill="#38bdf8"/><circle cx="164" cy="30" r="5" fill="#fb923c"/>
        <!-- Distant Island & Glowing Beach Tiki Hut -->
        <path d="M 0 185 Q 80 165 160 182 Q 250 172 400 188 L 400 250 L 0 250 Z" fill="rgba(14,74,118,0.52)"/>
        <g transform="translate(274,98)">
          <rect x="18" y="38" width="62" height="36" rx="4" fill="#92400e"/>
          <rect x="28" y="46" width="42" height="24" rx="3" fill="#fde047" opacity="0.9"/>
          <path d="M 6 42 Q 49 6 92 42 Z" fill="#b45309" stroke="#f59e0b" stroke-width="2"/>
          <path d="M -8 62 Q -18 32 -32 18 M -8 62 Q -22 36 -8 12" stroke="#166534" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M 96 64 Q 108 32 122 18 M 96 64 Q 104 34 88 14" stroke="#166534" stroke-width="4" fill="none" stroke-linecap="round"/>
        </g>
        <rect y="185" width="400" height="665" fill="url(#ttSea)"/>
        <path d="M 0 760 Q 100 725 200 755 T 400 745 L 400 850 L 0 850 Z" fill="rgba(56,189,248,0.22)"/>
      </svg>
      <div class="scene-particles p-fireflies">
        <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
    `,

    sakura_zen: `
      <svg class="scene-bg-svg" viewBox="0 0 400 850" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="skGlow" cx="50%" cy="20%" r="65%">
            <stop offset="0%" stop-color="rgba(244,114,182,0.42)"/>
            <stop offset="55%" stop-color="rgba(168,85,247,0.18)"/>
            <stop offset="100%" stop-color="rgba(45,11,54,0)"/>
          </radialGradient>
        </defs>
        <rect width="400" height="850" fill="url(#skGlow)"/>
        <!-- Sakura Branches & Glowing Paper Lanterns -->
        <path d="M 0 110 Q 90 128 165 82" stroke="#581c87" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M 400 95 Q 310 130 245 88" stroke="#581c87" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="88" cy="116" r="16" fill="rgba(244,114,182,0.55)"/>
        <circle cx="132" cy="96" r="13" fill="rgba(251,207,232,0.5)"/>
        <circle cx="310" cy="112" r="18" fill="rgba(244,114,182,0.55)"/>
        <circle cx="268" cy="98" r="12" fill="rgba(251,207,232,0.5)"/>
        <g transform="translate(46,120)">
          <line x1="12" y1="0" x2="12" y2="14" stroke="#fde047" stroke-width="1.5"/>
          <ellipse cx="12" cy="28" rx="11" ry="15" fill="#fb7185" stroke="#fde047" stroke-width="1.5"/>
          <ellipse cx="12" cy="28" rx="5" ry="11" fill="#fef08a" opacity="0.6"/>
        </g>
        <g transform="translate(330,115)">
          <line x1="12" y1="0" x2="12" y2="14" stroke="#fde047" stroke-width="1.5"/>
          <ellipse cx="12" cy="28" rx="11" ry="15" fill="#fb7185" stroke="#fde047" stroke-width="1.5"/>
          <ellipse cx="12" cy="28" rx="5" ry="11" fill="#fef08a" opacity="0.6"/>
        </g>
      </svg>
      <div class="scene-particles p-petals">
        <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
    `,

    amethyst_dusk: `
      <svg class="scene-bg-svg" viewBox="0 0 400 850" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="auRib1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.55"/>
            <stop offset="50%" stop-color="#818cf8" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#c084fc" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="auRib2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#34d399" stop-opacity="0.45"/>
            <stop offset="60%" stop-color="#a855f7" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path class="aurora-ribbon" d="M -20 140 Q 110 60 220 155 T 430 110 L 430 270 Q 260 210 140 285 T -20 230 Z" fill="url(#auRib1)"/>
        <path class="aurora-ribbon delay" d="M -20 220 Q 140 150 260 245 T 430 190 L 430 350 Q 250 300 120 360 T -20 310 Z" fill="url(#auRib2)"/>
        <polygon points="0,850 75,710 155,850" fill="rgba(15,23,42,0.55)"/>
        <polygon points="115,850 225,680 340,850" fill="rgba(30,41,59,0.5)"/>
        <polygon points="270,850 365,715 430,850" fill="rgba(15,23,42,0.58)"/>
      </svg>
      <div class="scene-particles p-crystals">
        <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
    `,

    emerald_vault: `
      <svg class="scene-bg-svg" viewBox="0 0 400 850" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="sunGlow" cx="50%" cy="24%" r="55%">
            <stop offset="0%" stop-color="rgba(254,240,138,0.68)"/>
            <stop offset="38%" stop-color="rgba(251,146,60,0.34)"/>
            <stop offset="100%" stop-color="rgba(124,45,18,0)"/>
          </radialGradient>
        </defs>
        <rect width="400" height="850" fill="url(#sunGlow)"/>
        <circle cx="200" cy="195" r="54" fill="rgba(254,240,138,0.34)"/>
        <circle cx="200" cy="195" r="36" fill="rgba(255,251,235,0.55)"/>
        <path d="M 0 650 Q 100 615 200 648 T 400 640 L 400 850 L 0 850 Z" fill="rgba(249,115,22,0.22)"/>
        <path d="M 0 720 Q 120 692 240 722 T 400 712 L 400 850 L 0 850 Z" fill="rgba(234,88,12,0.26)"/>
      </svg>
      <div class="scene-particles p-bubbles">
        <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
    `,

    obsidian_gold: `
      <svg class="scene-bg-svg" viewBox="0 0 400 850" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="neb1" cx="72%" cy="22%" r="55%">
            <stop offset="0%" stop-color="rgba(250,204,21,0.38)"/>
            <stop offset="48%" stop-color="rgba(147,51,234,0.26)"/>
            <stop offset="100%" stop-color="rgba(9,6,26,0)"/>
          </radialGradient>
          <radialGradient id="neb2" cx="24%" cy="68%" r="55%">
            <stop offset="0%" stop-color="rgba(56,189,248,0.25)"/>
            <stop offset="60%" stop-color="rgba(88,28,135,0.18)"/>
            <stop offset="100%" stop-color="rgba(9,6,26,0)"/>
          </radialGradient>
        </defs>
        <rect width="400" height="850" fill="url(#neb1)"/>
        <rect width="400" height="850" fill="url(#neb2)"/>
        <path d="M 28 74 L 32 82 L 40 85 L 32 88 L 28 96 L 24 88 L 16 85 L 24 82 Z" fill="#fde047" opacity="0.8"/>
        <path d="M 340 132 L 343 139 L 350 142 L 343 145 L 340 152 L 337 145 L 330 142 L 337 139 Z" fill="#fef08a" opacity="0.85"/>
        <ellipse cx="200" cy="430" rx="170" ry="300" fill="none" stroke="rgba(250,204,21,0.14)" stroke-width="1.5" stroke-dasharray="6 10"/>
      </svg>
      <div class="scene-particles p-cosmic">
        <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
    `,
  };

  containerEl.innerHTML = scenes[themeId] || scenes.midnight_aurora;
}

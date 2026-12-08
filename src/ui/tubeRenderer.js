import { CENTERPIECE_MAP, COLOR_MAP, SKIN_MAP } from '../data/catalog.js';
import { isTubeCompleted, isTubeLocked } from '../engine/gameLogic.js';

/**
 * Studio v3 3D Deep-Juice Crystal Bottle & Giant Centerpiece Vessel Renderer
 * - Multi-stop cylindrical deep-juice gradients (translucent jewel glow, zero muddy black)
 * - Organic wavy liquid meniscus + bright foam highlight + rising crystal bubbles
 * - Double-rim 3D crystal glass specular highlights & curved base lens refraction
 * - 6 Giant Special Centerpiece Vessels (Heart Duck, Swirl Sundae, Crystal Bunny, Royal Bell, Harvest Dome, Starlight Prism)
 * - Dynamic auto-fit responsive layout engine so adding +1/+2 extra bottles NEVER overflows mobile!
 */

function appendDeepJuiceLayer(ns, defs, waterWorld, {
  uid,
  runIdx,
  colorId,
  isVisible,
  isTopRun,
  yTop,
  yBot,
  startIdx,
  endIdx,
  segH,
  liquidBottomY,
  capacity,
  centerX = 50,
  widthSpan = 100,
  showBubbles = true,
}) {
  const h = yBot - yTop;
  const segGroup = document.createElementNS(ns, 'g');
  segGroup.setAttribute('class', 'water-layer');
  segGroup.dataset.segIndex = String(endIdx);
  segGroup.dataset.yTop = String(yTop);
  segGroup.dataset.yBot = String(yBot);

  if (!isVisible) {
    const gradId = `mys-${uid}-${runIdx}`;
    const lg = document.createElementNS(ns, 'linearGradient');
    lg.setAttribute('id', gradId);
    lg.setAttribute('x1', '0%');
    lg.setAttribute('y1', '0%');
    lg.setAttribute('x2', '100%');
    lg.setAttribute('y2', '0%');
    lg.innerHTML = `
      <stop offset="0%" stop-color="#171f42"/>
      <stop offset="32%" stop-color="#2b386b"/>
      <stop offset="72%" stop-color="#1f2954"/>
      <stop offset="100%" stop-color="#111733"/>
    `;
    defs.appendChild(lg);

    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', String(centerX - widthSpan));
    rect.setAttribute('y', String(yTop));
    rect.setAttribute('width', String(widthSpan * 2));
    rect.setAttribute('height', String(h + 1.2));
    rect.setAttribute('fill', `url(#${gradId})`);
    segGroup.appendChild(rect);

    for (let idx = startIdx; idx <= endIdx; idx++) {
      const segTop = liquidBottomY - (idx + 1) * segH;
      const qText = document.createElementNS(ns, 'text');
      qText.setAttribute('x', String(centerX));
      qText.setAttribute('y', String(segTop + segH * 0.66));
      qText.setAttribute('text-anchor', 'middle');
      qText.setAttribute('fill', '#e2e8f0');
      qText.setAttribute('font-size', capacity >= 5 ? '15' : '19');
      qText.setAttribute('font-weight', '900');
      qText.textContent = '?';
      segGroup.appendChild(qText);
    }
    waterWorld.appendChild(segGroup);
    return;
  }

  const cInfo = COLOR_MAP[colorId] || {
    color: '#19A7FF',
    deep: '#0365D6',
    highlight: '#78DCFF',
    surface: '#9BE8FF',
    symbol: '●',
  };

  // Rich 3D cylindrical deep-juice horizontal gradient (luminous inner core + vibrant curved edges)
  const gradId = `jg-${uid}-${runIdx}`;
  const lg = document.createElementNS(ns, 'linearGradient');
  lg.setAttribute('id', gradId);
  lg.setAttribute('x1', '0%');
  lg.setAttribute('y1', '0%');
  lg.setAttribute('x2', '100%');
  lg.setAttribute('y2', '0%');
  lg.innerHTML = `
    <stop offset="0%" stop-color="${cInfo.deep}"/>
    <stop offset="18%" stop-color="${cInfo.color}"/>
    <stop offset="36%" stop-color="${cInfo.highlight}"/>
    <stop offset="56%" stop-color="${cInfo.color}"/>
    <stop offset="86%" stop-color="${cInfo.color}"/>
    <stop offset="100%" stop-color="${cInfo.deep}"/>
  `;
  defs.appendChild(lg);

  const rect = document.createElementNS(ns, 'rect');
  rect.setAttribute('x', String(centerX - widthSpan));
  rect.setAttribute('y', String(yTop));
  rect.setAttribute('width', String(widthSpan * 2));
  rect.setAttribute('height', String(h + 1.4));
  rect.setAttribute('fill', `url(#${gradId})`);
  segGroup.appendChild(rect);

  // Subtle horizontal liquid-layer boundary sheen between different colors
  if (!isTopRun) {
    const seam = document.createElementNS(ns, 'path');
    seam.setAttribute('d', `M ${centerX - widthSpan} ${yTop + 0.6} Q ${centerX} ${yTop + 3.2} ${centerX + widthSpan} ${yTop + 0.6}`);
    seam.setAttribute('fill', 'none');
    seam.setAttribute('stroke', 'rgba(255,255,255,0.28)');
    seam.setAttribute('stroke-width', '1.4');
    segGroup.appendChild(seam);
  }

  // Organic wavy glossy 3D meniscus crest on topmost layer (matching Images 5 & 6)
  if (isTopRun) {
    const leftX = centerX - widthSpan * 0.62;
    const rightX = centerX + widthSpan * 0.62;
    const waveBack = document.createElementNS(ns, 'path');
    waveBack.setAttribute('class', 'water-meniscus');
    waveBack.setAttribute(
      'd',
      `M ${leftX} ${yTop + 1} Q ${centerX - widthSpan * 0.22} ${yTop - 5.5} ${centerX} ${yTop - 0.5} T ${rightX} ${yTop + 1} L ${rightX} ${yTop + 9} L ${leftX} ${yTop + 9} Z`
    );
    waveBack.setAttribute('fill', cInfo.surface);
    waveBack.setAttribute('opacity', '0.88');
    segGroup.appendChild(waveBack);

    const waveRim = document.createElementNS(ns, 'path');
    waveRim.setAttribute('class', 'water-meniscus-sheen');
    waveRim.setAttribute(
      'd',
      `M ${leftX} ${yTop + 1} Q ${centerX - widthSpan * 0.22} ${yTop - 5.5} ${centerX} ${yTop - 0.5} T ${rightX} ${yTop + 1}`
    );
    waveRim.setAttribute('fill', 'none');
    waveRim.setAttribute('stroke', 'rgba(255,255,255,0.82)');
    waveRim.setAttribute('stroke-width', '2.1');
    waveRim.setAttribute('stroke-linecap', 'round');
    segGroup.appendChild(waveRim);

    const glossBlob = document.createElementNS(ns, 'ellipse');
    glossBlob.setAttribute('cx', String(centerX - widthSpan * 0.16));
    glossBlob.setAttribute('cy', String(yTop + 1.8));
    glossBlob.setAttribute('rx', String(widthSpan * 0.14));
    glossBlob.setAttribute('ry', '2.4');
    glossBlob.setAttribute('fill', 'rgba(255,255,255,0.68)');
    segGroup.appendChild(glossBlob);
  }

  if (showBubbles) {
    const b1 = document.createElementNS(ns, 'circle');
    b1.setAttribute('class', 'svg-bubble');
    b1.setAttribute('cx', String(centerX - 14 + ((runIdx * 17) % 28)));
    b1.setAttribute('cy', String(yTop + h * 0.58));
    b1.setAttribute('r', '2.3');
    b1.setAttribute('fill', 'rgba(255,255,255,0.58)');
    segGroup.appendChild(b1);

    const b2 = document.createElementNS(ns, 'circle');
    b2.setAttribute('class', 'svg-bubble');
    b2.style.animationDelay = '0.9s';
    b2.setAttribute('cx', String(centerX + 10 - ((runIdx * 11) % 22)));
    b2.setAttribute('cy', String(yTop + h * 0.34));
    b2.setAttribute('r', '1.5');
    b2.setAttribute('fill', 'rgba(255,255,255,0.48)');
    segGroup.appendChild(b2);
  }

  for (let idx = startIdx; idx <= endIdx; idx++) {
    const segTop = liquidBottomY - (idx + 1) * segH;
    const sym = document.createElementNS(ns, 'text');
    sym.setAttribute('class', 'svg-cb-symbol');
    sym.setAttribute('x', String(centerX));
    sym.setAttribute('y', String(segTop + segH * 0.64));
    sym.setAttribute('text-anchor', 'middle');
    sym.setAttribute('fill', '#ffffff');
    sym.setAttribute('stroke', 'rgba(10, 16, 48, 0.45)');
    sym.setAttribute('stroke-width', '0.8');
    sym.setAttribute('font-size', capacity >= 5 ? '14' : '17');
    sym.setAttribute('font-weight', '800');
    sym.textContent = cInfo.symbol;
    segGroup.appendChild(sym);
  }

  waterWorld.appendChild(segGroup);
}

/**
 * Standard 3D Crystal Bottle SVG (Images 5, 6, 7 style)
 */
export function createBottleSvgElement({
  tube,
  mysteryRow = [],
  capacity = 4,
  skinId = 'classic',
  isCompleted = false,
  isSelected = false,
  veilCount = 0,
  stoneCount = 0,
  showBubbles = true,
}) {
  const skin = SKIN_MAP[skinId] || SKIN_MAP.classic;
  const uid = `b${Math.random().toString(36).slice(2, 9)}`;

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 274');
  svg.setAttribute('class', 'bottle-svg');
  svg.setAttribute('overflow', 'visible');

  const defs = document.createElementNS(ns, 'defs');
  const clip = document.createElementNS(ns, 'clipPath');
  clip.setAttribute('id', `clip-${uid}`);
  const clipPathEl = document.createElementNS(ns, 'path');
  clipPathEl.setAttribute('d', skin.bodyPath);
  clip.appendChild(clipPathEl);
  defs.appendChild(clip);

  // Crystal glass vertical inner sheen gradient
  const glassGrad = document.createElementNS(ns, 'linearGradient');
  glassGrad.setAttribute('id', `gl-${uid}`);
  glassGrad.setAttribute('x1', '0%');
  glassGrad.setAttribute('y1', '0%');
  glassGrad.setAttribute('x2', '100%');
  glassGrad.setAttribute('y2', '0%');
  glassGrad.innerHTML = `
    <stop offset="0%" stop-color="rgba(180,225,255,0.34)"/>
    <stop offset="16%" stop-color="rgba(255,255,255,0.16)"/>
    <stop offset="50%" stop-color="rgba(130,190,255,0.06)"/>
    <stop offset="86%" stop-color="rgba(165,220,255,0.16)"/>
    <stop offset="100%" stop-color="rgba(215,242,255,0.34)"/>
  `;
  defs.appendChild(glassGrad);
  svg.appendChild(defs);

  // Rear ornament layer
  if (skin.ornament === 'cocktail_stem') {
    const stem = document.createElementNS(ns, 'g');
    stem.innerHTML = `
      <rect x="46.5" y="212" width="7" height="36" rx="3" fill="rgba(220,245,255,0.45)" stroke="rgba(255,255,255,0.94)" stroke-width="1.4"/>
      <ellipse cx="50" cy="250" rx="22" ry="5" fill="rgba(220,245,255,0.52)" stroke="rgba(255,255,255,0.95)" stroke-width="1.4"/>
    `;
    svg.appendChild(stem);
  } else if (skin.ornament === 'rocket_fins') {
    const fins = document.createElementNS(ns, 'g');
    fins.innerHTML = `
      <path d="M 24 184 L 7 236 L 28 224 Z" fill="rgba(175,220,255,0.28)" stroke="rgba(255,255,255,0.94)" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M 76 184 L 93 236 L 72 224 Z" fill="rgba(175,220,255,0.28)" stroke="rgba(255,255,255,0.94)" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M 41 244 L 59 244 L 56 255 L 44 255 Z" fill="rgba(175,220,255,0.30)" stroke="rgba(255,255,255,0.9)" stroke-width="1.4"/>
    `;
    svg.appendChild(fins);
  } else if (skin.ornament === 'bunny_ears') {
    const ears = document.createElementNS(ns, 'g');
    ears.innerHTML = `
      <ellipse cx="32" cy="24" rx="8" ry="20" transform="rotate(-14 32 24)" fill="rgba(255,220,242,0.28)" stroke="#ffffff" stroke-width="1.8"/>
      <ellipse cx="32" cy="25" rx="4" ry="12" transform="rotate(-14 32 25)" fill="rgba(244,114,182,0.52)"/>
      <ellipse cx="68" cy="24" rx="8" ry="20" transform="rotate(14 68 24)" fill="rgba(255,220,242,0.28)" stroke="#ffffff" stroke-width="1.8"/>
      <ellipse cx="68" cy="25" rx="4" ry="12" transform="rotate(14 68 25)" fill="rgba(244,114,182,0.52)"/>
    `;
    svg.appendChild(ears);
  }

  // Luminous crystal glass interior
  const interior = document.createElementNS(ns, 'path');
  interior.setAttribute('d', skin.bodyPath);
  interior.setAttribute('fill', `url(#gl-${uid})`);
  svg.appendChild(interior);

  const liquidClipGroup = document.createElementNS(ns, 'g');
  liquidClipGroup.setAttribute('clip-path', `url(#clip-${uid})`);

  const waterWorld = document.createElementNS(ns, 'g');
  waterWorld.setAttribute('class', 'water-world');

  const totalSpan = skin.liquidBottomY - skin.liquidTopY;
  const segH = totalSpan / capacity;

  const runs = [];
  for (let i = 0; i < tube.length; i++) {
    const colorId = tube[i];
    const isVisible = mysteryRow[i] !== false;
    const prev = runs[runs.length - 1];
    if (isVisible && prev && prev.isVisible && prev.colorId === colorId) {
      prev.endIdx = i;
    } else {
      runs.push({ colorId, isVisible, startIdx: i, endIdx: i });
    }
  }

  let topSurfaceY = null;
  runs.forEach((run, runIdx) => {
    const isTopRun = runIdx === runs.length - 1;
    const yBot = skin.liquidBottomY - run.startIdx * segH;
    const yTop = skin.liquidBottomY - (run.endIdx + 1) * segH;
    if (isTopRun) topSurfaceY = yTop;

    appendDeepJuiceLayer(ns, defs, waterWorld, {
      uid,
      runIdx,
      colorId: run.colorId,
      isVisible: run.isVisible,
      isTopRun,
      yTop,
      yBot,
      startIdx: run.startIdx,
      endIdx: run.endIdx,
      segH,
      liquidBottomY: skin.liquidBottomY,
      capacity,
      centerX: 50,
      widthSpan: 80,
      showBubbles,
    });
  });

  if (skin.ornament === 'duck_float' && topSurfaceY !== null) {
    const dy = Math.max(66, topSurfaceY - 4);
    const duck = document.createElementNS(ns, 'g');
    duck.setAttribute('pointer-events', 'none');
    duck.innerHTML = `
      <ellipse cx="50" cy="${dy}" rx="12" ry="7" fill="#FFD60A" stroke="#D97706" stroke-width="1"/>
      <circle cx="53" cy="${dy - 7.5}" r="6.5" fill="#FFE033" stroke="#D97706" stroke-width="1"/>
      <polygon points="59,${dy - 7.5} 64,${dy - 5.5} 59,${dy - 4}" fill="#FF7A14"/>
      <circle cx="55.5" cy="${dy - 9}" r="1.3" fill="#0F172A"/>
    `;
    waterWorld.appendChild(duck);
  }

  liquidClipGroup.appendChild(waterWorld);

  // Double crystal glass specular highlights (wider balanced crystal bottle)
  const glassHighlights = document.createElementNS(ns, 'g');
  glassHighlights.setAttribute('pointer-events', 'none');
  glassHighlights.innerHTML = `
    <path d="M 22 58 L 22 224" stroke="rgba(255,255,255,0.48)" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M 29 68 L 29 144" stroke="rgba(255,255,255,0.22)" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M 78 66 L 78 218" stroke="rgba(186,230,253,0.34)" stroke-width="2.5" stroke-linecap="round"/>
    <ellipse cx="50" cy="242" rx="28" ry="5.8" fill="rgba(255,255,255,0.22)"/>
  `;
  liquidClipGroup.appendChild(glassHighlights);
  svg.appendChild(liquidClipGroup);

  // Foreground sculpted vessel ornaments
  if (skin.ornament === 'cat_face') {
    const cat = document.createElementNS(ns, 'g');
    cat.setAttribute('pointer-events', 'none');
    cat.innerHTML = `
      <circle cx="35" cy="86" r="7" fill="rgba(220,235,255,0.32)" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="35" cy="86" r="3" fill="#0f172a"/>
      <circle cx="65" cy="86" r="7" fill="rgba(220,235,255,0.32)" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="65" cy="86" r="3" fill="#0f172a"/>
      <polygon points="47,96 53,96 50,100" fill="#f472b6"/>
    `;
    svg.appendChild(cat);
  } else if (skin.ornament === 'rocket_fins') {
    const port = document.createElementNS(ns, 'g');
    port.setAttribute('pointer-events', 'none');
    port.innerHTML = `<circle cx="50" cy="96" r="10" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.8)" stroke-width="2"/>`;
    svg.appendChild(port);
  } else if (skin.ornament === 'swan_wings') {
    const wings = document.createElementNS(ns, 'g');
    wings.setAttribute('pointer-events', 'none');
    wings.innerHTML = `<path d="M 22 96 Q 40 122 50 158 Q 60 122 78 96" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="2.2" stroke-linecap="round"/>`;
    svg.appendChild(wings);
  } else if (skin.ornament === 'frost_gem') {
    const frost = document.createElementNS(ns, 'g');
    frost.setAttribute('pointer-events', 'none');
    frost.innerHTML = `<path d="M 50 80 L 50 108 M 36 94 L 64 94 M 40 84 L 60 104 M 60 84 L 40 104" stroke="rgba(224,247,255,0.72)" stroke-width="1.8" stroke-linecap="round"/>`;
    svg.appendChild(frost);
  } else if (skin.ornament === 'crown') {
    const crown = document.createElementNS(ns, 'g');
    crown.setAttribute('pointer-events', 'none');
    crown.innerHTML = `<path d="M 33 17 L 38 6 L 50 12 L 62 6 L 67 17 Z" fill="#FFD60A" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>`;
    svg.appendChild(crown);
  }

  // Crisp bright crystal glass wall outline (no colored outer border!)
  const outline = document.createElementNS(ns, 'path');
  outline.setAttribute('class', 'bottle-outline');
  outline.setAttribute('d', skin.bodyPath);
  outline.setAttribute('fill', 'none');
  outline.setAttribute('stroke', isSelected ? '#FFE047' : 'rgba(232, 246, 255, 0.94)');
  outline.setAttribute('stroke-width', isSelected ? '3.4' : '2.4');
  outline.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(outline);

  // Heavy curved crystal glass bottom refraction
  const baseShine = document.createElementNS(ns, 'path');
  baseShine.setAttribute('d', 'M 30 241 Q 50 250 70 241');
  baseShine.setAttribute('fill', 'none');
  baseShine.setAttribute('stroke', 'rgba(255,255,255,0.72)');
  baseShine.setAttribute('stroke-width', '2.6');
  baseShine.setAttribute('stroke-linecap', 'round');
  baseShine.setAttribute('pointer-events', 'none');
  svg.appendChild(baseShine);

  if (skin.ornament === 'screw_collar' || skin.ornament === 'rocket_fins') {
    const collar = document.createElementNS(ns, 'g');
    collar.setAttribute('pointer-events', 'none');
    collar.innerHTML = `
      <rect x="26" y="25" width="48" height="5.5" rx="2.7" fill="rgba(220,242,255,0.44)" stroke="rgba(255,255,255,0.95)" stroke-width="1.3"/>
      <rect x="27" y="32" width="46" height="4.2" rx="2" fill="rgba(200,235,255,0.28)" stroke="rgba(255,255,255,0.82)" stroke-width="1.1"/>
    `;
    svg.appendChild(collar);
  }

  // 3D Glass Rim Lip (tagged with .bottle-rim-lip for exact real-time pour lip alignment!)
  const rimOuter = document.createElementNS(ns, 'ellipse');
  rimOuter.setAttribute('class', 'bottle-rim-lip');
  rimOuter.setAttribute('cx', String(skin.rimCx));
  rimOuter.setAttribute('cy', String(skin.rimCy));
  rimOuter.setAttribute('rx', String(skin.rimRx));
  rimOuter.setAttribute('ry', String(skin.rimRy));
  rimOuter.setAttribute('fill', skin.rimColor);
  rimOuter.setAttribute('stroke', '#ffffff');
  rimOuter.setAttribute('stroke-width', '1.6');
  svg.appendChild(rimOuter);

  const rimInner = document.createElementNS(ns, 'ellipse');
  rimInner.setAttribute('cx', String(skin.rimCx));
  rimInner.setAttribute('cy', String(skin.rimCy));
  rimInner.setAttribute('rx', String(Math.max(8, skin.rimRx - 5)));
  rimInner.setAttribute('ry', String(Math.max(2, skin.rimRy - 2.2)));
  rimInner.setAttribute('fill', 'rgba(11, 18, 56, 0.78)');
  svg.appendChild(rimInner);

  // Completed celebration sparkles & 3D sealing stopper cork
  if (isCompleted) {
    const sparkles = document.createElementNS(ns, 'g');
    sparkles.setAttribute('class', 'complete-sparkles');
    sparkles.innerHTML = `
      <path d="M 50 -24 L 53 -15 L 62 -12 L 53 -9 L 50 0 L 47 -9 L 38 -12 L 47 -15 Z" fill="#FEF08A"/>
      <path d="M 24 -12 L 26.5 -6.5 L 32 -4 L 26.5 -1.5 L 24 4 L 21.5 -1.5 L 16 -4 L 21.5 -6.5 Z" fill="#FFFFFF" opacity="0.92"/>
      <path d="M 76 -10 L 78 -5 L 83 -3 L 78 -1 L 76 4 L 74 -1 L 69 -3 L 74 -5 Z" fill="#7DD3FC" opacity="0.92"/>
    `;
    svg.appendChild(sparkles);

    if (skin.ornament === 'cocktail_stem') {
      const lime = document.createElementNS(ns, 'g');
      lime.setAttribute('class', 'svg-cork');
      lime.innerHTML = `
        <path d="M 24 14 L 76 14 L 72 28 Q 50 32 28 28 Z" fill="#d97736" stroke="#7c2d12" stroke-width="1.6"/>
        <ellipse cx="50" cy="14" rx="26" ry="5" fill="#f7b267" stroke="#7c2d12" stroke-width="1.5"/>
        <circle cx="80" cy="24" r="12" fill="#22c55e" stroke="#ffffff" stroke-width="2"/>
        <circle cx="80" cy="24" r="8" fill="#bbf7d0"/>
      `;
      svg.appendChild(lime);
    } else {
      const corkW = Math.max(16, skin.rimRx - 2);
      const corkTopY = skin.rimCy - 18;
      const corkBotY = skin.rimCy + 3;
      const cork = document.createElementNS(ns, 'g');
      cork.setAttribute('class', 'svg-cork');
      cork.innerHTML = `
        <defs>
          <linearGradient id="ck-${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#9a4a18"/>
            <stop offset="28%" stop-color="#e5954b"/>
            <stop offset="56%" stop-color="#f8c17d"/>
            <stop offset="84%" stop-color="#c96b27"/>
            <stop offset="100%" stop-color="#873e12"/>
          </linearGradient>
        </defs>
        <path d="M ${skin.rimCx - corkW} ${corkTopY} L ${skin.rimCx + corkW} ${corkTopY} L ${skin.rimCx + corkW - 3.5} ${corkBotY} Q ${skin.rimCx} ${corkBotY + 4} ${skin.rimCx - corkW + 3.5} ${corkBotY} Z" fill="url(#ck-${uid})" stroke="#6b2b0d" stroke-width="1.6" stroke-linejoin="round"/>
        <ellipse cx="${skin.rimCx}" cy="${corkTopY}" rx="${corkW}" ry="4.5" fill="#fbd196" stroke="#7c2d12" stroke-width="1.5"/>
        <ellipse cx="${skin.rimCx - 4}" cy="${corkTopY - 0.8}" rx="${corkW * 0.42}" ry="1.6" fill="rgba(255,255,255,0.45)"/>
        <path d="M ${skin.rimCx - corkW + 1.5} ${corkTopY + 7} Q ${skin.rimCx} ${corkTopY + 10.5} ${skin.rimCx + corkW - 1.5} ${corkTopY + 7}" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
      `;
      svg.appendChild(cork);
    }
  }

  // Refined Frosted Crystal Seal + Sleek Golden Padlock (Veil / Vine Lock)
  if (veilCount > 0 || stoneCount > 0) {
    const lockNum = Math.max(veilCount, stoneCount);
    const isVine = stoneCount > 0 && veilCount === 0;
    const accent = isVine ? '#4ade80' : '#c084fc';
    const sealBg = isVine ? 'rgba(20, 83, 45, 0.56)' : 'rgba(59, 7, 100, 0.56)';
    const lockGroup = document.createElementNS(ns, 'g');
    lockGroup.setAttribute('class', 'svg-lock-seal');
    lockGroup.innerHTML = `
      <path d="${skin.bodyPath}" fill="${sealBg}" stroke="${accent}" stroke-width="2.2" stroke-opacity="0.72"/>
      <path d="M 18 110 Q 50 124 82 110 M 18 152 Q 50 138 82 152" fill="none" stroke="${accent}" stroke-width="2.4" stroke-opacity="0.7" stroke-linecap="round"/>
      <g transform="translate(50, 130)">
        <path d="M -11 -8 L -11 -16 A 11 11 0 0 1 11 -16 L 11 -8" fill="none" stroke="#fde047" stroke-width="4.2" stroke-linecap="round"/>
        <rect x="-17" y="-9" width="34" height="30" rx="8" fill="url(#gl-${uid})" stroke="#fbbf24" stroke-width="2.4"/>
        <rect x="-15" y="-7" width="30" height="26" rx="6.5" fill="#1e1b4b" fill-opacity="0.86"/>
        <text x="0" y="13" text-anchor="middle" fill="#fef08a" font-size="18" font-weight="900">${lockNum}</text>
      </g>
    `;
    svg.appendChild(lockGroup);
  }

  return svg;
}

export const CENTERPIECE_SHAPES = {
  heart_duck: {
    body: 'M 70 30 L 110 30 L 110 54 C 140 34 172 60 166 108 C 160 156 118 192 90 218 C 62 192 20 156 14 108 C 8 60 40 34 70 54 Z',
    rim: { cx: 90, cy: 28, rx: 24, ry: 6.5 },
    topY: 42, botY: 218,
  },
  sundae_cup: {
    body: 'M 72 26 L 108 26 L 108 44 C 132 50 144 68 136 86 C 152 96 156 112 144 128 L 122 206 Q 90 218 58 206 L 36 128 C 24 112 28 96 44 86 C 36 68 48 50 72 44 Z',
    rim: { cx: 90, cy: 24, rx: 22, ry: 6.2 },
    topY: 40, botY: 214,
  },
  bunny_jar: {
    body: 'M 72 30 L 108 30 L 108 54 C 134 62 144 88 134 108 C 158 126 164 174 142 204 Q 90 224 38 204 C 16 174 22 126 46 108 C 36 88 46 62 72 54 Z',
    rim: { cx: 90, cy: 28, rx: 22, ry: 6.2 },
    topY: 44, botY: 218,
  },
  holiday_bell: {
    body: 'M 72 24 L 108 24 L 108 44 C 136 54 144 94 148 142 C 152 170 162 186 164 196 Q 90 216 16 196 C 18 186 28 170 32 142 C 36 94 44 54 72 44 Z',
    rim: { cx: 90, cy: 22, rx: 22, ry: 6.2 },
    topY: 36, botY: 208,
  },
  pumpkin_dome: {
    body: 'M 72 30 L 108 30 L 108 50 C 146 58 166 104 162 158 C 160 186 134 206 90 208 C 46 206 20 186 18 158 C 14 104 34 58 72 50 Z',
    rim: { cx: 90, cy: 28, rx: 22, ry: 6.2 },
    topY: 44, botY: 208,
  },
  snowflake_star: {
    body: 'M 72 24 L 108 24 L 108 50 L 166 76 L 130 132 L 154 204 L 90 178 L 26 204 L 50 132 L 14 76 L 72 50 Z',
    rim: { cx: 90, cy: 22, rx: 22, ry: 6.2 },
    topY: 38, botY: 202,
  },
};

/**
 * Giant 3D Crystal Centerpiece Vessel SVG
 * ViewBox: 0 0 180 230 — Hero vessel playable right in the middle of the level from Level 1!
 * Now fills 100% cleanly up to the neck AND seals with a 3D stopper cork when completed!
 */
export function createCenterpieceSvgElement({
  vesselId = 'heart_duck',
  tube = [],
  mysteryRow = [],
  capacity = 4,
  isCompleted = false,
  isSelected = false,
}) {
  const uid = `cp${Math.random().toString(36).slice(2, 9)}`;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 180 230');
  svg.setAttribute('class', 'bottle-svg centerpiece-svg');
  svg.setAttribute('overflow', 'visible');

  const sh = CENTERPIECE_SHAPES[vesselId] || CENTERPIECE_SHAPES.heart_duck;
  const defs = document.createElementNS(ns, 'defs');
  const clip = document.createElementNS(ns, 'clipPath');
  clip.setAttribute('id', `cpclip-${uid}`);
  const cpPath = document.createElementNS(ns, 'path');
  cpPath.setAttribute('d', sh.body);
  clip.appendChild(cpPath);
  defs.appendChild(clip);

  const glassG = document.createElementNS(ns, 'radialGradient');
  glassG.setAttribute('id', `cpgl-${uid}`);
  glassG.setAttribute('cx', '35%');
  glassG.setAttribute('cy', '28%');
  glassG.setAttribute('r', '75%');
  glassG.innerHTML = `
    <stop offset="0%" stop-color="rgba(255,255,255,0.34)"/>
    <stop offset="55%" stop-color="rgba(140,205,255,0.12)"/>
    <stop offset="100%" stop-color="rgba(90,150,255,0.28)"/>
  `;
  defs.appendChild(glassG);
  svg.appendChild(defs);

  // Clean sculpted crystal glass interior (NO animals, NO colored glow/border!)
  const interior = document.createElementNS(ns, 'path');
  interior.setAttribute('d', sh.body);
  interior.setAttribute('fill', `url(#cpgl-${uid})`);
  svg.appendChild(interior);

  const liquidClipGroup = document.createElementNS(ns, 'g');
  liquidClipGroup.setAttribute('clip-path', `url(#cpclip-${uid})`);

  const waterWorld = document.createElementNS(ns, 'g');
  waterWorld.setAttribute('class', 'water-world');

  const totalSpan = sh.botY - sh.topY;
  const segH = totalSpan / capacity;
  const runs = [];
  for (let i = 0; i < tube.length; i++) {
    const colorId = tube[i];
    const isVisible = mysteryRow[i] !== false;
    const prev = runs[runs.length - 1];
    if (isVisible && prev && prev.isVisible && prev.colorId === colorId) {
      prev.endIdx = i;
    } else {
      runs.push({ colorId, isVisible, startIdx: i, endIdx: i });
    }
  }

  runs.forEach((run, runIdx) => {
    const isTopRun = runIdx === runs.length - 1;
    const yBot = sh.botY - run.startIdx * segH;
    const yTop = sh.botY - (run.endIdx + 1) * segH;

    appendDeepJuiceLayer(ns, defs, waterWorld, {
      uid,
      runIdx,
      colorId: run.colorId,
      isVisible: run.isVisible,
      isTopRun,
      yTop,
      yBot,
      startIdx: run.startIdx,
      endIdx: run.endIdx,
      segH,
      liquidBottomY: sh.botY,
      capacity,
      centerX: 90,
      widthSpan: 110,
      showBubbles: true,
    });
  });

  liquidClipGroup.appendChild(waterWorld);

  // Pure curved crystal glass highlights
  const cpSheen = document.createElementNS(ns, 'g');
  cpSheen.setAttribute('pointer-events', 'none');
  cpSheen.innerHTML = `
    <path d="M 38 88 Q 30 132 48 174" fill="none" stroke="rgba(255,255,255,0.44)" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M 142 94 Q 148 134 132 172" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2.6" stroke-linecap="round"/>
  `;
  liquidClipGroup.appendChild(cpSheen);
  svg.appendChild(liquidClipGroup);

  // Pure clean clear crystal glass outline (matching normal bottles — ZERO colored border!)
  const outline = document.createElementNS(ns, 'path');
  outline.setAttribute('class', 'bottle-outline');
  outline.setAttribute('d', sh.body);
  outline.setAttribute('fill', 'none');
  outline.setAttribute('stroke', isSelected ? '#FFE047' : 'rgba(232, 246, 255, 0.94)');
  outline.setAttribute('stroke-width', isSelected ? '3.6' : '2.6');
  outline.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(outline);

  // Clean Top Glass Rim Lip (tagged with .bottle-rim-lip on ALL 6 centerpiece vessels!)
  const rimO = document.createElementNS(ns, 'ellipse');
  rimO.setAttribute('class', 'bottle-rim-lip');
  rimO.setAttribute('cx', String(sh.rim.cx));
  rimO.setAttribute('cy', String(sh.rim.cy));
  rimO.setAttribute('rx', String(sh.rim.rx));
  rimO.setAttribute('ry', String(sh.rim.ry));
  rimO.setAttribute('fill', '#e2f4ff');
  rimO.setAttribute('stroke', '#ffffff');
  rimO.setAttribute('stroke-width', '1.8');
  svg.appendChild(rimO);

  const rimI = document.createElementNS(ns, 'ellipse');
  rimI.setAttribute('cx', String(sh.rim.cx));
  rimI.setAttribute('cy', String(sh.rim.cy));
  rimI.setAttribute('rx', String(sh.rim.rx - 5));
  rimI.setAttribute('ry', String(sh.rim.ry - 2.4));
  rimI.setAttribute('fill', 'rgba(11,18,56,0.78)');
  svg.appendChild(rimI);

  // Completed Celebration Sparkles + 3D Sealing Cork Stopper on Special Centerpiece Bottle!
  if (isCompleted) {
    const sp = document.createElementNS(ns, 'g');
    sp.setAttribute('class', 'complete-sparkles');
    sp.innerHTML = `
      <path d="M 90 -18 L 95 -6 L 107 -1 L 95 4 L 90 16 L 85 4 L 73 -1 L 85 -6 Z" fill="#FDE047"/>
      <path d="M 38 10 L 41 17 L 48 20 L 41 23 L 38 30 L 35 23 L 28 20 L 35 17 Z" fill="#FFFFFF"/>
      <path d="M 142 10 L 145 17 L 152 20 L 145 23 L 142 30 L 139 23 L 132 20 L 139 17 Z" fill="#7DD3FC"/>
    `;
    svg.appendChild(sp);

    const cw = sh.rim.rx - 2;
    const cTopY = sh.rim.cy - 20;
    const cBotY = sh.rim.cy + 3.5;
    const cpCork = document.createElementNS(ns, 'g');
    cpCork.setAttribute('class', 'svg-cork');
    cpCork.innerHTML = `
      <defs>
        <linearGradient id="cpck-${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#9a4a18"/>
          <stop offset="28%" stop-color="#e5954b"/>
          <stop offset="56%" stop-color="#f8c17d"/>
          <stop offset="84%" stop-color="#c96b27"/>
          <stop offset="100%" stop-color="#873e12"/>
        </linearGradient>
      </defs>
      <path d="M ${sh.rim.cx - cw} ${cTopY} L ${sh.rim.cx + cw} ${cTopY} L ${sh.rim.cx + cw - 4} ${cBotY} Q ${sh.rim.cx} ${cBotY + 4.5} ${sh.rim.cx - cw + 4} ${cBotY} Z" fill="url(#cpck-${uid})" stroke="#6b2b0d" stroke-width="1.8" stroke-linejoin="round"/>
      <ellipse cx="${sh.rim.cx}" cy="${cTopY}" rx="${cw}" ry="5.2" fill="#fbd196" stroke="#7c2d12" stroke-width="1.6"/>
      <ellipse cx="${sh.rim.cx - 4.5}" cy="${cTopY - 0.8}" rx="${cw * 0.42}" ry="1.8" fill="rgba(255,255,255,0.45)"/>
      <path d="M ${sh.rim.cx - cw + 2} ${cTopY + 8} Q ${sh.rim.cx} ${cTopY + 12} ${sh.rim.cx + cw - 2} ${cTopY + 8}" fill="none" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/>
    `;
    svg.appendChild(cpCork);
  }

  return svg;
}

export function renderCratesTray({ trayEl, crateTargets = [], cratesCompleted = [] }) {
  if (!trayEl) return;
  if (!crateTargets || crateTargets.length === 0) {
    trayEl.classList.add('hidden');
    trayEl.innerHTML = '';
    return;
  }
  trayEl.classList.remove('hidden');
  const doneSet = new Set(cratesCompleted);
  trayEl.innerHTML = `
    <div class="crates-shelf">
      ${crateTargets
        .map((colorId) => {
          const cInfo = COLOR_MAP[colorId] || { color: '#19A7FF', surface: '#9BE8FF' };
          const done = doneSet.has(colorId);
          return `
            <div class="crate-box ${done ? 'done' : ''}" style="--crate-color:${cInfo.color};--crate-surface:${cInfo.surface};">
              <div class="crate-handle left"></div>
              <div class="crate-handle right"></div>
              <div class="crate-tag">
                ${
                  done
                    ? '<span class="crate-check">✓</span>'
                    : `<svg viewBox="0 0 24 24" class="crate-drop"><path d="M12 2.5C12 2.5 5 10.4 5 15.2a7 7 0 0014 0C19 10.4 12 2.5 12 2.5z" fill="${cInfo.color}"/></svg>`
                }
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function splitIntoBalancedRows(count) {
  if (count <= 5) return [count];
  if (count === 6) return [3, 3];
  if (count === 7) return [4, 3];
  if (count === 8) return [4, 4];
  if (count === 9) return [5, 4];
  if (count === 10) return [5, 5];
  if (count === 11) return [4, 4, 3];
  if (count === 12) return [4, 4, 4];
  if (count === 13) return [5, 4, 4];
  if (count === 14) return [5, 5, 4];
  return [5, 5, count - 10];
}

export function buildTubeWrap({
  idx,
  tube,
  mysteryRow,
  capacity,
  selectedIndex,
  hintPair,
  equippedSkin,
  veilCount,
  stoneCount,
  locked,
  newlyReceivedTubeIndex,
  animateIntro,
  isCenterpiece,
  centerpieceVessel,
  onTubeClick,
}) {
  const completed = isTubeCompleted(tube, capacity);
  const wrap = document.createElement('div');
  wrap.className = isCenterpiece ? 'tube-wrap centerpiece-wrap' : 'tube-wrap';
  wrap.dataset.index = String(idx);
  wrap.dataset.isCenterpiece = isCenterpiece ? '1' : '0';

  if (animateIntro) wrap.style.animationDelay = `${idx * 28}ms`;
  if (locked) wrap.classList.add('tube-locked');
  if (idx === selectedIndex) wrap.classList.add('selected');
  if (hintPair && (hintPair[0] === idx || hintPair[1] === idx)) wrap.classList.add('hint-glow');
  if (completed) {
    wrap.classList.add('completed');
    const cInfo = COLOR_MAP[tube[0]];
    if (cInfo) wrap.style.setProperty('--complete-glow', cInfo.glow);
  }
  if (idx === newlyReceivedTubeIndex) wrap.classList.add('settled-receive');

  const skinId = isCenterpiece ? centerpieceVessel : equippedSkin;
  wrap.dataset.skinId = skinId;
  if (isCenterpiece) {
    const sh = CENTERPIECE_SHAPES[centerpieceVessel] || CENTERPIECE_SHAPES.heart_duck;
    wrap.dataset.liquidTopY = String(sh.topY);
    wrap.dataset.liquidBotY = String(sh.botY);
    wrap.dataset.vbH = '230';
    wrap.dataset.vbW = '180';
  } else {
    const sk = SKIN_MAP[equippedSkin] || SKIN_MAP.classic;
    wrap.dataset.liquidTopY = String(sk.liquidTopY);
    wrap.dataset.liquidBotY = String(sk.liquidBottomY);
    wrap.dataset.vbH = '274';
    wrap.dataset.vbW = '100';
  }

  const svgEl = isCenterpiece
    ? createCenterpieceSvgElement({
        vesselId: centerpieceVessel,
        tube,
        mysteryRow,
        capacity,
        isCompleted: completed,
        isSelected: idx === selectedIndex,
      })
    : createBottleSvgElement({
        tube,
        mysteryRow,
        capacity,
        skinId: equippedSkin,
        isCompleted: completed,
        isSelected: idx === selectedIndex,
        veilCount,
        stoneCount,
        showBubbles: !locked,
      });

  wrap.appendChild(svgEl);
  wrap.addEventListener('click', () => onTubeClick(idx));
  return wrap;
}

/**
 * In-Place Single Bottle DOM Refresh (enables silky Concurrent/Parallel Pouring without wiping other active pours!)
 */
export function refreshSingleTubeWrap({
  boardEl,
  idx,
  tube,
  mysteryRow,
  capacity,
  selectedIndex,
  hintPair,
  equippedSkin,
  veilCount,
  stoneCount,
  locked,
  isCenterpiece,
  centerpieceVessel,
  justCompleted = false,
  justUnlocked = false,
  onTubeClick,
}) {
  const oldWrap = boardEl?.querySelector(`.tube-wrap[data-index="${idx}"]`);
  if (!oldWrap || !oldWrap.parentElement) return null;
  const nextWrap = buildTubeWrap({
    idx,
    tube,
    mysteryRow,
    capacity,
    selectedIndex,
    hintPair,
    equippedSkin,
    veilCount,
    stoneCount,
    locked,
    newlyReceivedTubeIndex: -1,
    animateIntro: false,
    isCenterpiece,
    centerpieceVessel,
    onTubeClick,
  });
  if (justCompleted) nextWrap.classList.add('just-completed');
  if (justUnlocked) nextWrap.classList.add('just-unlocked');
  oldWrap.parentElement.replaceChild(nextWrap, oldWrap);
  return nextWrap;
}

/**
 * Dynamic Auto-Scaling Board Renderer:
 * - Supports Giant Centerpiece Arena Layouts (starting right at Level 1!)
 * - Computes exact responsive bottle width/height from the live .playfield container
 *   so adding +1/+2 extra bottles NEVER overflows or breaks the mobile HUD!
 */
export function renderBoard({
  boardEl,
  tubes,
  mysteryRevealed,
  veiledCounts = [],
  stoneCounts = [],
  capacity,
  selectedIndex,
  hintPair = null,
  equippedSkin,
  centerpieceVessel = null,
  centerpieceIndex = -1,
  newlyReceivedTubeIndex = -1,
  animateIntro = false,
  onTubeClick,
}) {
  const total = tubes.length;
  const playfield = boardEl.parentElement;
  const availW = Math.max(300, (playfield?.clientWidth || 380) - 20);
  const availH = Math.max(280, (playfield?.clientHeight || 480) - 24);

  boardEl.className = 'tubes-board';
  if (animateIntro) boardEl.classList.add('level-intro');
  boardEl.innerHTML = '';

  const hasCenterpiece = Boolean(centerpieceVessel) && centerpieceIndex >= 0 && centerpieceIndex < total;

  if (hasCenterpiece) {
    boardEl.classList.add('arena-mode');

    // Partition surrounding bottles symmetrically: Left Wing, Right Wing, Top Row (if many), Bottom Row!
    const others = [];
    for (let i = 0; i < total; i++) {
      if (i !== centerpieceIndex) others.push(i);
    }

    const topIds = [];
    const leftIds = [];
    const rightIds = [];
    const bottomIds = [];

    if (others.length <= 4) {
      // e.g. Level 1 (4 side bottles + Giant Heart Duck in center, or 2 left + 2 right)
      others.forEach((id, k) => (k < Math.ceil(others.length / 2) ? leftIds : rightIds).push(id));
    } else if (others.length <= 8) {
      // 2 on top-left/right wings + bottom row
      leftIds.push(others[0], others[1]);
      rightIds.push(others[2], others[3]);
      for (let k = 4; k < others.length; k++) bottomIds.push(others[k]);
    } else {
      // Large special level (9–14 bottles): Top row + Left/Right columns flanking Centerpiece + Bottom row!
      const topCount = Math.min(4, others.length - 6);
      for (let k = 0; k < topCount; k++) topIds.push(others[k]);
      const rem = others.slice(topCount);
      leftIds.push(rem[0], rem[1]);
      rightIds.push(rem[2], rem[3]);
      for (let k = 4; k < rem.length; k++) bottomIds.push(rem[k]);
    }

    // Dynamic responsive math so EVERYTHING fits comfortably inside availW × availH with safe breathing room on ALL 4 sides!
    const hasTop = topIds.length > 0;
    const hasBottom = bottomIds.length > 0;
    const wingSideCount = Math.max(leftIds.length, rightIds.length, 1);
    const totalWingBottles = leftIds.length + rightIds.length;
    const maxRowCols = Math.max(topIds.length, bottomIds.length, totalWingBottles + 2.5);
    const verticalBands = (hasTop ? 1 : 0) + (hasBottom ? 1 : 0) + 1.45;
    const maxHFromHeight = Math.floor((availH - 26) / verticalBands);

    // Reserve exact horizontal space for left wing + right wing + centerpiece + safe side padding (mobile + tablet!)
    const isTablet = availW >= 540;
    const middleGaps = (isTablet ? 28 : 16) + Math.max(0, leftIds.length - 1) * (isTablet ? 10 : 6) + Math.max(0, rightIds.length - 1) * (isTablet ? 10 : 6) + (isTablet ? 28 : 16);
    const usableMiddleW = Math.max(260, availW - middleGaps);
    const heroRatio = wingSideCount >= 2 ? 2.45 : 2.7;
    const maxTubeFromMiddle = Math.floor(usableMiddleW / (totalWingBottles + heroRatio));
    const maxWFromRows = Math.floor((availW - (maxRowCols - 1) * (isTablet ? 14 : 8)) / Math.max(maxRowCols, 5));

    const aspect = 2.40;
    const maxTubeCap = isTablet ? 78 : 60;
    const maxTubeHCap = isTablet ? 186 : 148;
    const tubeW = Math.max(38, Math.min(maxTubeCap, maxTubeFromMiddle, maxWFromRows, Math.floor(maxHFromHeight / aspect)));
    const tubeH = Math.max(94, Math.min(maxTubeHCap, Math.round(tubeW * aspect)));

    const maxHeroCap = isTablet ? 198 : 148;
    const maxHeroHCap = isTablet ? 242 : 186;
    const heroW = Math.max(106, Math.min(maxHeroCap, Math.floor(usableMiddleW - totalWingBottles * tubeW)));
    const heroH = Math.max(130, Math.min(maxHeroHCap, Math.round(heroW * 1.24), Math.floor(availH * (hasTop && hasBottom ? 0.38 : 0.48))));

    boardEl.style.setProperty('--tube-w', `${tubeW}px`);
    boardEl.style.setProperty('--tube-h', `${tubeH}px`);
    boardEl.style.setProperty('--hero-w', `${heroW}px`);
    boardEl.style.setProperty('--hero-h', `${heroH}px`);
    boardEl.style.setProperty('--row-gap', `${hasTop && hasBottom ? (isTablet ? 14 : 8) : (isTablet ? 22 : 14)}px`);

    const makeWrap = (idx, isCp = false) =>
      buildTubeWrap({
        idx,
        tube: tubes[idx],
        mysteryRow: mysteryRevealed[idx] || [],
        capacity,
        selectedIndex,
        hintPair,
        equippedSkin,
        veilCount: veiledCounts?.[idx] || 0,
        stoneCount: stoneCounts?.[idx] || 0,
        locked: isTubeLocked(idx, veiledCounts, stoneCounts),
        newlyReceivedTubeIndex,
        animateIntro,
        isCenterpiece: isCp,
        centerpieceVessel,
        onTubeClick,
      });

    if (hasTop) {
      const topRow = document.createElement('div');
      topRow.className = 'bottles-row';
      topIds.forEach((id) => topRow.appendChild(makeWrap(id, false)));
      boardEl.appendChild(topRow);
    }

    // Middle Arena Stage: Left Wing + Giant Centerpiece Vessel + Right Wing
    const middleArena = document.createElement('div');
    middleArena.className = 'arena-middle-stage';

    const leftCol = document.createElement('div');
    leftCol.className = leftIds.length >= 2 ? 'arena-wing-pair' : 'arena-wing-single';
    leftIds.forEach((id) => leftCol.appendChild(makeWrap(id, false)));

    const centerSlot = document.createElement('div');
    centerSlot.className = 'arena-center-slot';
    centerSlot.appendChild(makeWrap(centerpieceIndex, true));

    const rightCol = document.createElement('div');
    rightCol.className = rightIds.length >= 2 ? 'arena-wing-pair' : 'arena-wing-single';
    rightIds.forEach((id) => rightCol.appendChild(makeWrap(id, false)));

    middleArena.append(leftCol, centerSlot, rightCol);
    boardEl.appendChild(middleArena);

    if (hasBottom) {
      const botRow = document.createElement('div');
      botRow.className = 'bottles-row';
      bottomIds.forEach((id) => botRow.appendChild(makeWrap(id, false)));
      boardEl.appendChild(botRow);
    }
    return;
  }

  // Standard Multi-Row Auto-Scaling Layout (Plumper balanced bottles + Tablet & Mobile optimized!)
  const isTablet = availW >= 540;
  const rowSizes = splitIntoBalancedRows(total);
  const numRows = rowSizes.length;
  const maxCols = Math.max(...rowSizes);
  const rowGap = numRows >= 3 ? (isTablet ? 16 : 10) : (isTablet ? 26 : 18);
  const colGap = maxCols >= 5 ? (isTablet ? 14 : 8) : (isTablet ? 18 : 11);

  const aspect = 2.40;
  const maxTubeCap = isTablet ? 82 : 68;
  const maxTubeHCap = isTablet ? 196 : 168;
  const maxHByHeight = Math.floor((availH - (numRows - 1) * rowGap - 18) / numRows);
  const maxWByWidth = Math.floor((availW - (maxCols - 1) * colGap) / maxCols);
  const tubeW = Math.max(44, Math.min(maxTubeCap, maxWByWidth, Math.floor(maxHByHeight / aspect)));
  const tubeH = Math.max(106, Math.min(maxTubeHCap, Math.round(tubeW * aspect), maxHByHeight));

  boardEl.style.setProperty('--tube-w', `${tubeW}px`);
  boardEl.style.setProperty('--tube-h', `${tubeH}px`);
  boardEl.style.setProperty('--row-gap', `${rowGap}px`);

  let cursor = 0;
  rowSizes.forEach((rowLen) => {
    const bottlesRow = document.createElement('div');
    bottlesRow.className = 'bottles-row';
    bottlesRow.style.gap = `${colGap}px`;
    for (let r = 0; r < rowLen; r++) {
      const idx = cursor++;
      bottlesRow.appendChild(
        buildTubeWrap({
          idx,
          tube: tubes[idx],
          mysteryRow: mysteryRevealed[idx] || [],
          capacity,
          selectedIndex,
          hintPair,
          equippedSkin,
          veilCount: veiledCounts?.[idx] || 0,
          stoneCount: stoneCounts?.[idx] || 0,
          locked: isTubeLocked(idx, veiledCounts, stoneCounts),
          newlyReceivedTubeIndex,
          animateIntro,
          isCenterpiece: false,
          centerpieceVessel: null,
          onTubeClick,
        })
      );
    }
    boardEl.appendChild(bottlesRow);
  });
}

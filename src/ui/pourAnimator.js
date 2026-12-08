import { COLOR_MAP, SKIN_MAP } from '../data/catalog.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Studio Real-Life Fluid-Physics Pour Animation (Concurrent Multi-Pour Safe!):
 * 1. Pivots EXACTLY around the source bottle's mouth rim (.bottle-rim-lip) so zero 20px jump or air-gap ever occurs
 * 2. Internal clipped neck-flow slides liquid visually UP inside the tilted bottle to its lip
 * 3. Live per-frame rim tracking anchors the glossy liquid stream DIRECTLY inside the tilted bottle mouth
 * 4. Smoothly drains source & fills target with undulating meniscus, splash crown, ripples & droplets
 */
export async function animatePourTransition({
  boardEl,
  svgEl,
  sourceIdx,
  targetIdx,
  colorId,
  amount,
  capacity,
  targetBeforeLen,
  skinId,
  fastMode,
}) {
  if (!boardEl || !svgEl) return;

  // Defensive fix: ensure intro keyframe fill-mode NEVER blocks inline transform on the 1st pour!
  boardEl.classList.remove('level-intro');

  const srcWrap = boardEl.querySelector(`.tube-wrap[data-index="${sourceIdx}"]`);
  const dstWrap = boardEl.querySelector(`.tube-wrap[data-index="${targetIdx}"]`);
  if (!srcWrap || !dstWrap) return;

  const isSourceCenterpiece = srcWrap.dataset.isCenterpiece === '1';
  const isTargetCenterpiece = dstWrap.dataset.isCenterpiece === '1';
  const skin = SKIN_MAP[skinId] || SKIN_MAP.classic;
  const cInfo = COLOR_MAP[colorId] || {
    color: '#19A7FF',
    deep: '#0365D6',
    highlight: '#78DCFF',
    surface: '#9BE8FF',
  };

  // Capture lifted pose if selected, then measure true resting geometry cleanly (zero jump!)
  const wasSelected = srcWrap.classList.contains('selected');
  const startLiftY = wasSelected ? (isSourceCenterpiece ? -12 : -20) : 0;
  const startScale = wasSelected ? 1.05 : 1;

  srcWrap.classList.remove('selected', 'hint-glow', 'invalid-shake');
  srcWrap.style.animation = 'none';
  srcWrap.style.transition = 'none';
  srcWrap.style.transform = 'none';

  const playRect = svgEl.getBoundingClientRect();
  const srcRect = srcWrap.getBoundingClientRect();
  const dstRect = dstWrap.getBoundingClientRect();
  const srcRimEl = srcWrap.querySelector('.bottle-rim-lip');
  const dstRimEl = dstWrap.querySelector('.bottle-rim-lip');

  const srcRimRect = srcRimEl ? srcRimEl.getBoundingClientRect() : null;
  const dstRimRect = dstRimEl ? dstRimEl.getBoundingClientRect() : null;

  const srcRimCx = srcRimRect ? srcRimRect.left + srcRimRect.width / 2 : srcRect.left + srcRect.width / 2;
  const srcRimCy = srcRimRect ? srcRimRect.top + srcRimRect.height / 2 : srcRect.top + srcRect.height * 0.09;
  const dstRimCx = dstRimRect ? dstRimRect.left + dstRimRect.width / 2 : dstRect.left + dstRect.width / 2;
  const dstRimCy = dstRimRect ? dstRimRect.top + dstRimRect.height / 2 : dstRect.top + dstRect.height * 0.09;

  // Pivot rotation right around the actual bottle mouth rim!
  const originPctX = srcRect.width > 0 ? ((srcRimCx - srcRect.left) / srcRect.width) * 100 : 50;
  const originPctY = srcRect.height > 0 ? ((srcRimCy - srcRect.top) / srcRect.height) * 100 : 9;

  const pourRight = dstRimCx >= srcRimCx;
  const rimWidthPx = dstRimRect ? dstRimRect.width : dstRect.width * 0.42;

  // Position tilted bottle mouth directly above the inner rim of the target bottle (real-life vertical pour!)
  const mouthTargetX = dstRimCx + (pourRight ? -rimWidthPx * 0.14 : rimWidthPx * 0.14);
  const mouthTargetY = dstRimCy - (isTargetCenterpiece ? 16 : 16);

  const dx = mouthTargetX - srcRimCx;
  const dy = mouthTargetY - srcRimCy;
  const baseTiltDeg = pourRight ? 74 : -74;
  const deepTiltDeg = pourRight ? 86 : -86;

  const speed = fastMode ? 0.62 : 1;
  const moveMs = Math.round(245 * speed);
  const pourMs = Math.round(Math.min(660, (380 + amount * 85) * speed));
  const returnMs = Math.round(225 * speed);

  srcWrap.classList.add('pouring');
  srcWrap.style.transformOrigin = `${originPctX.toFixed(1)}% ${originPctY.toFixed(1)}%`;
  srcWrap.style.transform = `translate3d(0px, ${startLiftY}px, 0) scale(${startScale})`;

  const srcWaterWorld = srcWrap.querySelector('.water-world');
  const srcVbW = parseFloat(srcWrap.dataset.vbW || (isSourceCenterpiece ? '180' : '100'));
  const srcVbH = parseFloat(srcWrap.dataset.vbH || (isSourceCenterpiece ? '230' : '274'));
  const srcLiqTop = parseFloat(srcWrap.dataset.liquidTopY || (isSourceCenterpiece ? '42' : String(skin.liquidTopY)));
  const srcLiqBot = parseFloat(srcWrap.dataset.liquidBotY || (isSourceCenterpiece ? '218' : String(skin.liquidBottomY)));
  const srcCx = srcVbW / 2;

  const srcLayers = Array.from(srcWrap.querySelectorAll('.water-layer'));
  const topLayer = srcLayers[srcLayers.length - 1];
  const topLayerYTop = topLayer ? parseFloat(topLayer.dataset.yTop || String(srcLiqTop)) : srcLiqTop;

  // Clipped internal liquid neck-flow inside source bottle so liquid visibly pours FROM INSIDE the bottle!
  let srcNeckFlow = null;
  if (srcWaterWorld) {
    srcWaterWorld.style.transformOrigin = `${srcCx}px ${Math.round(srcVbH * 0.56)}px`;
    srcNeckFlow = document.createElementNS(SVG_NS, 'path');
    srcNeckFlow.setAttribute('fill', cInfo.color);
    srcNeckFlow.setAttribute('opacity', '0');
    const neckHalfW = isSourceCenterpiece ? 20 : 18;
    const pourSide = pourRight ? 1 : -1;
    // Runs from inside the bottle body up along the pouring side wall right through the mouth lip!
    srcNeckFlow.setAttribute(
      'd',
      `M ${srcCx - neckHalfW * 0.6} ${topLayerYTop + 18}
       L ${srcCx + pourSide * (neckHalfW + 18)} ${topLayerYTop + 18}
       L ${srcCx + pourSide * (neckHalfW + 4)} 18
       L ${srcCx - pourSide * (neckHalfW * 0.35)} 22
       Z`
    );
    srcWaterWorld.appendChild(srcNeckFlow);
  }

  // Phase 1: Silky parabolic glide & tilt into mouth-to-mouth pouring pose
  await runAnimationLoop(moveMs, (p) => {
    const ease = easeInOutCubic(p);
    const arcLift = Math.sin(p * Math.PI) * -26;
    const curX = dx * ease;
    const curY = startLiftY * (1 - ease) + dy * ease + arcLift;
    const curScale = startScale + (1 - startScale) * ease;
    const curDeg = baseTiltDeg * easeOutCubic(p);

    srcWrap.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) rotate(${curDeg.toFixed(2)}deg) scale(${curScale.toFixed(3)})`;
    if (srcWaterWorld) {
      const counter = (pourRight ? -52 : 52) * ease;
      srcWaterWorld.style.transform = `rotate(${counter.toFixed(2)}deg) scale(${(1 + 0.2 * ease).toFixed(3)})`;
    }
    if (srcNeckFlow) {
      const neckVis = p > 0.55 ? (p - 0.55) / 0.45 : 0;
      srcNeckFlow.setAttribute('opacity', String(Math.min(0.96, neckVis)));
    }
  });

  // Phase 2: Real-time liquid stream anchored INSIDE tilted bottle lip + rising wave inside target
  const dstWaterWorld = dstWrap.querySelector('.water-world');
  const dstVbW = parseFloat(dstWrap.dataset.vbW || (isTargetCenterpiece ? '180' : '100'));
  const dstVbH = parseFloat(dstWrap.dataset.vbH || (isTargetCenterpiece ? '230' : '274'));
  const dstCx = dstVbW / 2;
  const liquidTopY = parseFloat(dstWrap.dataset.liquidTopY || (isTargetCenterpiece ? '42' : String(skin.liquidTopY)));
  const liquidBottomY = parseFloat(dstWrap.dataset.liquidBotY || (isTargetCenterpiece ? '218' : String(skin.liquidBottomY)));

  const totalSpan = liquidBottomY - liquidTopY;
  const segH = totalSpan / capacity;
  const dstYBot = liquidBottomY - targetBeforeLen * segH;
  const dstFinalTop = liquidBottomY - (targetBeforeLen + amount) * segH;
  const dstGrowHeight = dstYBot - dstFinalTop;

  let risingRect = null;
  let risingWave = null;
  let risingWaveHighlight = null;

  if (dstWaterWorld) {
    const oldMeniscus = dstWaterWorld.querySelector('.water-meniscus');
    const oldSheen = dstWaterWorld.querySelector('.water-meniscus-sheen');
    if (oldMeniscus) oldMeniscus.style.opacity = '0';
    if (oldSheen) oldSheen.style.opacity = '0';

    risingRect = document.createElementNS(SVG_NS, 'rect');
    risingRect.setAttribute('x', '-80');
    risingRect.setAttribute('width', '360');
    risingRect.setAttribute('y', String(dstYBot));
    risingRect.setAttribute('height', '0');
    risingRect.setAttribute('fill', cInfo.color);
    dstWaterWorld.appendChild(risingRect);

    risingWave = document.createElementNS(SVG_NS, 'path');
    risingWave.setAttribute('fill', cInfo.surface);
    dstWaterWorld.appendChild(risingWave);

    risingWaveHighlight = document.createElementNS(SVG_NS, 'path');
    risingWaveHighlight.setAttribute('fill', 'none');
    risingWaveHighlight.setAttribute('stroke', 'rgba(255,255,255,0.85)');
    risingWaveHighlight.setAttribute('stroke-width', '2.2');
    dstWaterWorld.appendChild(risingWaveHighlight);
  }

  // Isolated per-pour SVG FX group (100% safe for multiple simultaneous pours!)
  const fxGroup = document.createElementNS(SVG_NS, 'g');
  const uid = `ps${Math.random().toString(36).slice(2, 8)}`;

  const defs = document.createElementNS(SVG_NS, 'defs');
  defs.innerHTML = `
    <linearGradient id="sg-${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${cInfo.deep}"/>
      <stop offset="32%" stop-color="${cInfo.color}"/>
      <stop offset="62%" stop-color="${cInfo.highlight}"/>
      <stop offset="100%" stop-color="${cInfo.color}"/>
    </linearGradient>
  `;
  fxGroup.appendChild(defs);

  const streamRibbon = document.createElementNS(SVG_NS, 'path');
  streamRibbon.setAttribute('fill', `url(#sg-${uid})`);
  streamRibbon.style.filter = `drop-shadow(0 0 6px ${cInfo.surface})`;

  const streamGloss = document.createElementNS(SVG_NS, 'path');
  streamGloss.setAttribute('fill', 'none');
  streamGloss.setAttribute('stroke', 'rgba(255,255,255,0.78)');
  streamGloss.setAttribute('stroke-linecap', 'round');

  const lipPool = document.createElementNS(SVG_NS, 'ellipse');
  lipPool.setAttribute('fill', cInfo.color);

  const splashCrown = document.createElementNS(SVG_NS, 'path');
  splashCrown.setAttribute('fill', cInfo.surface);
  splashCrown.setAttribute('opacity', '0.92');

  const rippleOuter = document.createElementNS(SVG_NS, 'ellipse');
  rippleOuter.setAttribute('fill', 'none');
  rippleOuter.setAttribute('stroke', 'rgba(255,255,255,0.78)');
  rippleOuter.setAttribute('stroke-width', '1.8');

  const rippleInner = document.createElementNS(SVG_NS, 'ellipse');
  rippleInner.setAttribute('fill', cInfo.highlight);
  rippleInner.setAttribute('opacity', '0.58');

  const droplets = Array.from({ length: 6 }, (_, i) => {
    const el = document.createElementNS(SVG_NS, 'circle');
    el.setAttribute('fill', i % 2 === 0 ? cInfo.surface : '#ffffff');
    el.setAttribute('r', String(i % 2 === 0 ? 2.5 : 1.8));
    return {
      el,
      dirX: (i - 2.5) * 6.2,
      peakY: 11 + (i % 3) * 6.5,
      phase: (i * 0.19) % 1,
    };
  });

  fxGroup.append(streamRibbon, streamGloss, lipPool, rippleInner, rippleOuter, splashCrown);
  droplets.forEach((d) => fxGroup.appendChild(d.el));
  svgEl.appendChild(fxGroup);

  const livePlayRect = svgEl.getBoundingClientRect();
  const liveDstRect = dstWrap.getBoundingClientRect();
  const endX = dstRimCx - livePlayRect.left;
  const dstMouthPxY = dstRimCy - livePlayRect.top;
  const dstBasePxY = liveDstRect.top - livePlayRect.top + liveDstRect.height * (liquidBottomY / dstVbH);
  const dstTopPxY = liveDstRect.top - livePlayRect.top + liveDstRect.height * (liquidTopY / dstVbH);
  const dstHeightSpanPx = dstBasePxY - dstTopPxY;

  const srcTotalSpan = srcLiqBot - srcLiqTop;
  const srcSegH = srcTotalSpan / capacity;
  const exactDrainPx = amount * srcSegH;

  await runAnimationLoop(pourMs, (p) => {
    const eased = 1 - Math.pow(1 - p, 2);

    // Gently deepen tilt as liquid empties (74° -> 86°)
    const curTilt = baseTiltDeg + (deepTiltDeg - baseTiltDeg) * eased;
    srcWrap.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${curTilt.toFixed(2)}deg)`;
    if (srcWaterWorld) {
      const counter = (pourRight ? -52 : 52) + (pourRight ? -10 : 10) * eased;
      srcWaterWorld.style.transform = `rotate(${counter.toFixed(2)}deg) scale(${(1.2 - 0.05 * eased).toFixed(3)})`;
    }

    // Drain source top liquid layer smoothly
    if (topLayer) {
      const yTop = parseFloat(topLayer.dataset.yTop || '0');
      const yBot = parseFloat(topLayer.dataset.yBot || '0');
      const maxH = Math.max(1, yBot - yTop);
      const shiftY = Math.min(maxH, exactDrainPx) * eased;
      topLayer.setAttribute('transform', `translate(0, ${shiftY.toFixed(2)})`);
      if (exactDrainPx >= maxH - 1.5) {
        topLayer.style.opacity = String(Math.max(0, 1 - eased * 0.92));
      }
    }

    // Fade internal neck stream gently at very end of pour
    if (srcNeckFlow) {
      const neckOut = p < 0.8 ? 0.96 : Math.max(0, ((1 - p) / 0.2) * 0.96);
      srcNeckFlow.setAttribute('opacity', String(neckOut));
    }

    // Read LIVE screen coordinates of source bottle's tilted mouth rim on EVERY frame!
    const liveRim = srcRimEl ? srcRimEl.getBoundingClientRect() : null;
    const lipX = liveRim
      ? liveRim.left + liveRim.width * (pourRight ? 0.64 : 0.36) - livePlayRect.left
      : mouthTargetX - livePlayRect.left;
    const lipY = liveRim
      ? liveRim.top + liveRim.height * 0.56 - livePlayRect.top
      : mouthTargetY - livePlayRect.top;

    // Target rising wave surface inside target bottle
    const curFillFrac = (targetBeforeLen + amount * eased) / capacity;
    const curSurfacePxY = dstBasePxY - dstHeightSpanPx * curFillFrac;

    if (risingRect && risingWave && risingWaveHighlight) {
      const curH = dstGrowHeight * eased;
      const curTop = dstYBot - curH;
      risingRect.setAttribute('y', String(curTop));
      risingRect.setAttribute('height', String(curH + 1.5));

      const waveAmp = Math.sin(p * Math.PI * 8) * 4.8 * (1 - p * 0.3);
      const wD = `M ${dstCx - 120} ${curTop} Q ${dstCx - 36} ${curTop - waveAmp} ${dstCx} ${curTop + waveAmp * 0.35} T ${dstCx + 120} ${curTop}`;
      risingWave.setAttribute('d', `${wD} L ${dstCx + 120} ${curTop + 12} L ${dstCx - 120} ${curTop + 12} Z`);
      risingWaveHighlight.setAttribute('d', wD);
    }

    // Stream thickness ramps in gently at start and pinches cleanly at end
    const introW = Math.min(1, p * 6.5);
    const outroW = p < 0.78 ? 1 : Math.max(0.04, (1 - p) / 0.22);
    const flowW = introW * outroW;

    // Seamless lip bead right inside the tilted glass rim
    lipPool.setAttribute('cx', String(lipX));
    lipPool.setAttribute('cy', String(lipY));
    lipPool.setAttribute('rx', String(5.2 * flowW));
    lipPool.setAttribute('ry', String(3.2 * flowW));
    lipPool.setAttribute('opacity', String(0.95 * flowW));

    // Parabolic gravity liquid arc curving smoothly from INSIDE bottle lip straight down through target neck onto target liquid!
    const wobble = Math.sin(p * Math.PI * 10) * 1.1;
    const ctrlX = endX + (pourRight ? -1.5 : 1.5) + wobble;
    const ctrlY = Math.max(lipY + 4, dstMouthPxY + 4);
    const halfTop = 4.6 * flowW;
    const halfMid = 3.1 * flowW;
    const halfBot = 2.7 * flowW;

    const ribbonPath = `
      M ${lipX - halfTop} ${lipY - 1}
      Q ${ctrlX - halfMid} ${ctrlY} ${endX - halfBot} ${curSurfacePxY + 1}
      L ${endX + halfBot} ${curSurfacePxY + 1}
      Q ${ctrlX + halfMid} ${ctrlY} ${lipX + halfTop} ${lipY - 1}
      Z
    `;
    streamRibbon.setAttribute('d', ribbonPath);

    const glossPath = `M ${lipX + (pourRight ? 1.1 : -1.1)} ${lipY + 1} Q ${ctrlX + 0.9} ${ctrlY} ${endX + 0.8} ${curSurfacePxY - 1}`;
    streamGloss.setAttribute('d', glossPath);
    streamGloss.setAttribute('stroke-width', String(Math.max(0.5, 2.0 * flowW)));

    // Dynamic impact splash crown at rising water surface inside destination bottle
    const sCycle = Math.abs(Math.sin(p * Math.PI * 7.5));
    const crownH = (6.5 + sCycle * 7.5) * flowW;
    const crownW = (8.5 + sCycle * 4.5) * flowW;
    splashCrown.setAttribute(
      'd',
      `M ${endX - crownW} ${curSurfacePxY + 1}
       Q ${endX - crownW * 0.65} ${curSurfacePxY - crownH} ${endX - crownW * 0.28} ${curSurfacePxY - crownH * 0.35}
       Q ${endX} ${curSurfacePxY - crownH * 1.15} ${endX + crownW * 0.28} ${curSurfacePxY - crownH * 0.35}
       Q ${endX + crownW * 0.65} ${curSurfacePxY - crownH} ${endX + crownW} ${curSurfacePxY + 1}
       Z`
    );

    const ripPulse = (p * 3.4) % 1;
    rippleOuter.setAttribute('cx', String(endX));
    rippleOuter.setAttribute('cy', String(curSurfacePxY + 1));
    rippleOuter.setAttribute('rx', String((4.5 + ripPulse * 13) * flowW));
    rippleOuter.setAttribute('ry', String((1.8 + ripPulse * 3.0) * flowW));
    rippleOuter.setAttribute('opacity', String((1 - ripPulse) * 0.85 * flowW));

    rippleInner.setAttribute('cx', String(endX));
    rippleInner.setAttribute('cy', String(curSurfacePxY + 1));
    rippleInner.setAttribute('rx', String((4.5 + sCycle * 3.5) * flowW));
    rippleInner.setAttribute('ry', String(2.2 * flowW));

    droplets.forEach((d) => {
      const t = (p * 2.5 + d.phase) % 1;
      const px = endX + d.dirX * t;
      const py = curSurfacePxY - Math.sin(t * Math.PI) * d.peakY;
      d.el.setAttribute('cx', String(px));
      d.el.setAttribute('cy', String(py));
      d.el.setAttribute('opacity', String(Math.sin(t * Math.PI) * flowW));
    });
  });

  fxGroup.remove();
  if (srcNeckFlow) srcNeckFlow.remove();

  // Phase 3: Smoothly glide & upright source bottle back into its resting slot
  await runAnimationLoop(returnMs, (p) => {
    const ease = easeOutCubic(p);
    const rem = 1 - ease;
    const arcLift = Math.sin(p * Math.PI) * -10;
    srcWrap.style.transform = `translate3d(${(dx * rem).toFixed(2)}px, ${(dy * rem + arcLift).toFixed(2)}px, 0) rotate(${(deepTiltDeg * rem).toFixed(2)}deg)`;
    if (srcWaterWorld) {
      const counter = (pourRight ? -62 : 62) * rem;
      srcWaterWorld.style.transform = `rotate(${counter.toFixed(2)}deg) scale(${(1 + 0.15 * rem).toFixed(3)})`;
    }
  });

  srcWrap.style.transform = '';
  srcWrap.style.transformOrigin = '';
  srcWrap.style.transition = '';
  srcWrap.style.animation = '';
  if (srcWaterWorld) srcWaterWorld.style.transform = '';
  srcWrap.classList.remove('pouring');
}

/**
 * Gorgeous Bottle-Complete Celebration Burst (expanding color halo + golden stars + rising glossy bubbles!)
 */
export function playBottleCompleteBurst(boardEl, svgEl, tubeIdx, colorId) {
  if (!boardEl || !svgEl) return;
  const wrap = boardEl.querySelector(`.tube-wrap[data-index="${tubeIdx}"]`);
  if (!wrap) return;

  const cInfo = COLOR_MAP[colorId] || { color: '#38bdf8', surface: '#bae6fd', highlight: '#7dd3fc' };
  const playRect = svgEl.getBoundingClientRect();
  const rect = wrap.getBoundingClientRect();
  const cx = rect.left + rect.width / 2 - playRect.left;
  const mouthY = rect.top + rect.height * 0.12 - playRect.top;
  const midY = rect.top + rect.height * 0.45 - playRect.top;

  const g = document.createElementNS(SVG_NS, 'g');
  const ring = document.createElementNS(SVG_NS, 'circle');
  ring.setAttribute('cx', String(cx));
  ring.setAttribute('cy', String(midY));
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', cInfo.surface);
  ring.setAttribute('stroke-width', '3.5');
  g.appendChild(ring);

  const sparks = Array.from({ length: 16 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
    const dist = 34 + Math.random() * 44;
    const isStar = i % 2 === 0;
    const el = document.createElementNS(SVG_NS, isStar ? 'path' : 'circle');
    if (isStar) {
      el.setAttribute('d', 'M 0 -6 L 1.8 -1.8 L 6 0 L 1.8 1.8 L 0 6 L -1.8 1.8 L -6 0 L -1.8 -1.8 Z');
      el.setAttribute('fill', i % 4 === 0 ? '#FEF08A' : '#FFFFFF');
    } else {
      el.setAttribute('r', String(2.6 + Math.random() * 2.4));
      el.setAttribute('fill', i % 3 === 0 ? '#FEF08A' : cInfo.highlight);
    }
    g.appendChild(el);
    return {
      el,
      isStar,
      sx: cx + (Math.random() - 0.5) * 14,
      sy: mouthY + (Math.random() - 0.5) * 16,
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist - 22,
      rot: (Math.random() - 0.5) * 260,
    };
  });

  svgEl.appendChild(g);

  runAnimationLoop(620, (p) => {
    const ease = easeOutCubic(p);
    ring.setAttribute('r', String(12 + ease * 58));
    ring.setAttribute('opacity', String(Math.max(0, (1 - p) * 0.85)));
    ring.setAttribute('stroke-width', String(Math.max(0.6, 3.8 * (1 - p))));

    sparks.forEach((s) => {
      const px = s.sx + s.dx * ease;
      const py = s.sy + s.dy * ease + p * p * 18;
      const op = p < 0.25 ? p / 0.25 : Math.max(0, 1 - (p - 0.25) / 0.75);
      if (s.isStar) {
        const sc = 0.7 + Math.sin(p * Math.PI) * 0.55;
        s.el.setAttribute('transform', `translate(${px.toFixed(1)}, ${py.toFixed(1)}) rotate(${(s.rot * p).toFixed(1)}) scale(${sc.toFixed(2)})`);
      } else {
        s.el.setAttribute('cx', px.toFixed(1));
        s.el.setAttribute('cy', py.toFixed(1));
      }
      s.el.setAttribute('opacity', op.toFixed(2));
    });
  }).then(() => g.remove());
}

/**
 * Gorgeous Crystal-Shatter Unlock Burst (NO ugly text toast — pure visual magic!)
 */
export function playUnlockBurst(boardEl, svgEl, tubeIdx) {
  if (!boardEl || !svgEl) return;
  const wrap = boardEl.querySelector(`.tube-wrap[data-index="${tubeIdx}"]`);
  if (!wrap) return;

  const playRect = svgEl.getBoundingClientRect();
  const rect = wrap.getBoundingClientRect();
  const cx = rect.left + rect.width / 2 - playRect.left;
  const cy = rect.top + rect.height * 0.5 - playRect.top;

  const g = document.createElementNS(SVG_NS, 'g');
  const ringOuter = document.createElementNS(SVG_NS, 'circle');
  ringOuter.setAttribute('cx', String(cx));
  ringOuter.setAttribute('cy', String(cy));
  ringOuter.setAttribute('fill', 'none');
  ringOuter.setAttribute('stroke', '#FDE047');
  ringOuter.setAttribute('stroke-width', '4');
  g.appendChild(ringOuter);

  const ringInner = document.createElementNS(SVG_NS, 'circle');
  ringInner.setAttribute('cx', String(cx));
  ringInner.setAttribute('cy', String(cy));
  ringInner.setAttribute('fill', 'rgba(253, 224, 71, 0.28)');
  g.appendChild(ringInner);

  const shards = Array.from({ length: 16 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.2;
    const dist = 36 + Math.random() * 48;
    const el = document.createElementNS(SVG_NS, 'polygon');
    el.setAttribute('points', '0,-6 4.5,0 0,6 -4.5,0');
    el.setAttribute('fill', i % 3 === 0 ? '#FEF08A' : i % 3 === 1 ? '#7DD3FC' : '#E9D5FF');
    el.setAttribute('stroke', '#FFFFFF');
    el.setAttribute('stroke-width', '0.8');
    g.appendChild(el);
    return {
      el,
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      rot: (Math.random() - 0.5) * 320,
    };
  });

  svgEl.appendChild(g);

  runAnimationLoop(580, (p) => {
    const ease = easeOutCubic(p);
    ringOuter.setAttribute('r', String(10 + ease * 64));
    ringOuter.setAttribute('opacity', String(Math.max(0, 1 - p)));
    ringOuter.setAttribute('stroke-width', String(Math.max(0.5, 4.2 * (1 - p))));

    ringInner.setAttribute('r', String(8 + ease * 36));
    ringInner.setAttribute('opacity', String(Math.max(0, (1 - p) * 0.45)));

    shards.forEach((s) => {
      const px = cx + s.dx * ease;
      const py = cy + s.dy * ease + p * p * 14;
      const sc = Math.max(0.15, 1.15 - p * 0.9);
      s.el.setAttribute('transform', `translate(${px.toFixed(1)}, ${py.toFixed(1)}) rotate(${(s.rot * p).toFixed(1)}) scale(${sc.toFixed(2)})`);
      s.el.setAttribute('opacity', String(Math.max(0, 1 - p * 1.05)));
    });
  }).then(() => g.remove());
}

function runAnimationLoop(durationMs, onFrame) {
  return new Promise((resolve) => {
    const start = performance.now();
    function frame(now) {
      const p = Math.min(1, (now - start) / durationMs);
      onFrame(p);
      if (p < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}

export function burstConfetti(canvas, count = 95) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;

  const colors = ['#FF2A5B', '#19A7FF', '#FFD414', '#2BE052', '#A23DFF', '#FF7B19', '#FF36B8'];
  const particles = Array.from({ length: count }, () => ({
    x: canvas.width * (0.15 + Math.random() * 0.7),
    y: canvas.height * 0.35,
    vx: (Math.random() - 0.5) * 10.5,
    vy: -Math.random() * 9.5 - 2,
    size: 5 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.28,
    life: 1,
  }));

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25;
      p.rot += p.vrot;
      p.life -= 0.013;
      if (p.life > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
        ctx.restore();
      }
    }
    if (alive) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(tick);
}

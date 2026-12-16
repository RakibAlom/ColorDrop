import { COLOR_MAP, SKIN_MAP } from '../data/catalog.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}

function easeInQuad(t) {
  return t * t;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Studio v4.1 True Flowing-Liquid Parabolic Pour Physics (Zero-Reflow 60fps, Concurrent-Safe):
 * - Source bottle glides gracefully BESIDE the target rim (never hovering stiffly on top like a tap!)
 * - Internal source liquid remains horizontal (gravity counter-rotation) and glides smoothly to the spout
 * - Flowing multi-segment parabolic gravity arc curves naturally outward from the tilted rim,
 *   leading head descends into the target liquid BEFORE surface rises, organic flowing shimmer ribbon
 *   streams down the curve, and the tail cleanly peels off the spout and falls into the pool!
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

  // Capture minimal selected lift cleanly before measuring resting layout ONCE
  const wasSelected = srcWrap.classList.contains('selected');
  const startLiftY = wasSelected ? (isSourceCenterpiece ? -10 : -14) : 0;

  srcWrap.classList.remove('selected', 'hint-glow', 'invalid-shake', 'valid-target');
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
  const srcRimHalfW = srcRimRect ? srcRimRect.width * 0.5 : srcRect.width * 0.22;

  const dstRimCx = dstRimRect ? dstRimRect.left + dstRimRect.width / 2 : dstRect.left + dstRect.width / 2;
  const dstRimCy = dstRimRect ? dstRimRect.top + dstRimRect.height / 2 : dstRect.top + dstRect.height * 0.09;
  const dstRimWidthPx = dstRimRect ? dstRimRect.width : dstRect.width * 0.42;

  // Pivot around the bottle mouth rim center
  const originPctX = srcRect.width > 0 ? ((srcRimCx - srcRect.left) / srcRect.width) * 100 : 50;
  const originPctY = srcRect.height > 0 ? ((srcRimCy - srcRect.top) / srcRect.height) * 100 : 9;

  // Pick pouring side (flip gracefully if target is near screen edge so bottle stays inside viewport)
  let pourRight = dstRimCx >= srcRimCx;
  if (Math.abs(dstRimCx - srcRimCx) < 12) {
    pourRight = dstRimCx - playRect.left > playRect.width * 0.5;
  }
  const dirSign = pourRight ? 1 : -1;

  // Position tilted bottle spout naturally BESIDE & slightly above target rim so water flows in a TRUE curved arc!
  const sideOffsetPx = Math.max(15, Math.min(28, dstRimWidthPx * 0.55 + 9));
  const mouthTargetX = dstRimCx - dirSign * sideOffsetPx;
  const mouthTargetY = dstRimCy - (isTargetCenterpiece ? 18 : 16);

  const dx = mouthTargetX - srcRimCx;
  const dy = mouthTargetY - srcRimCy;
  const approachTiltDeg = dirSign * 56;
  const deepTiltDeg = dirSign * 78;

  // Natural liquid flow pacing
  const speed = fastMode ? 0.62 : 1;
  const moveMs = Math.round(230 * speed);
  const pourMs = Math.round(Math.min(720, (440 + amount * 92) * speed));
  const returnMs = Math.round(230 * speed);

  srcWrap.classList.add('pouring');
  srcWrap.style.transformOrigin = `${originPctX.toFixed(2)}% ${originPctY.toFixed(2)}%`;
  srcWrap.style.transform = `translate3d(0px, ${startLiftY}px, 0)`;

  const srcWaterWorld = srcWrap.querySelector('.water-world');
  const srcVbW = parseFloat(srcWrap.dataset.vbW || (isSourceCenterpiece ? '180' : '100'));
  const srcVbH = parseFloat(srcWrap.dataset.vbH || (isSourceCenterpiece ? '230' : '274'));
  const srcLiqTop = parseFloat(srcWrap.dataset.liquidTopY || (isSourceCenterpiece ? '42' : String(skin.liquidTopY)));
  const srcLiqBot = parseFloat(srcWrap.dataset.liquidBotY || (isSourceCenterpiece ? '218' : String(skin.liquidBottomY)));
  const srcCx = srcVbW / 2;

  const srcLayers = Array.from(srcWrap.querySelectorAll('.water-layer'));
  const topLayer = srcLayers[srcLayers.length - 1];
  const topLayerYTop = topLayer ? parseFloat(topLayer.dataset.yTop || String(srcLiqTop)) : srcLiqTop;

  // Smooth internal liquid stream gliding along the lower inner glass wall straight up to the spout lip
  let srcNeckFlow = null;
  if (srcWaterWorld) {
    srcWaterWorld.style.transformOrigin = `${srcCx}px ${Math.round(srcVbH * 0.54)}px`;
    srcNeckFlow = document.createElementNS(SVG_NS, 'path');
    srcNeckFlow.setAttribute('fill', cInfo.color);
    srcNeckFlow.setAttribute('opacity', '0');
    const neckHalfW = isSourceCenterpiece ? 24 : 21;
    srcNeckFlow.setAttribute(
      'd',
      `M ${srcCx - dirSign * (neckHalfW * 0.35)} ${topLayerYTop + 26}
       L ${srcCx + dirSign * (neckHalfW + 26)} ${topLayerYTop + 26}
       L ${srcCx + dirSign * (neckHalfW + 10)} 14
       L ${srcCx - dirSign * (neckHalfW * 0.15)} 18
       Z`
    );
    srcWaterWorld.appendChild(srcNeckFlow);
  }

  // Phase 1: Silky curved glide beside target opening + natural tilt as liquid flows toward lip
  await runAnimationLoop(moveMs, (p) => {
    const posEase = easeInOutCubic(p);
    const tiltEase = easeOutCubic(clamp01((p - 0.1) / 0.9));
    const arcLift = Math.sin(p * Math.PI) * -22;
    const curX = dx * posEase;
    const curY = startLiftY * (1 - posEase) + dy * posEase + arcLift;
    const curDeg = approachTiltDeg * tiltEase;

    srcWrap.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) rotate(${curDeg.toFixed(2)}deg)`;
    if (srcWaterWorld) {
      // Counter-rotate liquid to stay naturally level with gravity as bottle tilts
      const counter = -curDeg * 0.78;
      srcWaterWorld.style.transform = `rotate(${counter.toFixed(2)}deg) scale(${(1 + 0.18 * tiltEase).toFixed(3)})`;
    }
    if (srcNeckFlow) {
      const neckVis = p > 0.45 ? (p - 0.45) / 0.55 : 0;
      srcNeckFlow.setAttribute('opacity', String(Math.min(0.95, neckVis)));
    }
  });

  // Phase 2: Real-life parabolic flowing liquid arc (Head Descent -> Continuous Stream -> Tail Detach)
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
  let risingBubbles = [];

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
    risingWaveHighlight.setAttribute('stroke', 'rgba(255,255,255,0.84)');
    risingWaveHighlight.setAttribute('stroke-width', '2.1');
    dstWaterWorld.appendChild(risingWaveHighlight);

    risingBubbles = Array.from({ length: 5 }, (_, bi) => {
      const b = document.createElementNS(SVG_NS, 'circle');
      b.setAttribute('fill', 'rgba(255,255,255,0.65)');
      b.setAttribute('r', String(bi % 2 === 0 ? 2.2 : 1.5));
      dstWaterWorld.appendChild(b);
      return { el: b, ox: (bi - 2) * 9, phase: bi * 0.19 };
    });
  }

  // Per-pour isolated SVG overlay
  const fxGroup = document.createElementNS(SVG_NS, 'g');
  const uid = `ps${Math.random().toString(36).slice(2, 8)}`;

  const defs = document.createElementNS(SVG_NS, 'defs');
  defs.innerHTML = `
    <linearGradient id="sg-${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${cInfo.deep}"/>
      <stop offset="28%" stop-color="${cInfo.color}"/>
      <stop offset="64%" stop-color="${cInfo.highlight}"/>
      <stop offset="100%" stop-color="${cInfo.color}"/>
    </linearGradient>
  `;
  fxGroup.appendChild(defs);

  const streamRibbon = document.createElementNS(SVG_NS, 'path');
  streamRibbon.setAttribute('fill', `url(#sg-${uid})`);

  const streamCoreGloss = document.createElementNS(SVG_NS, 'path');
  streamCoreGloss.setAttribute('fill', 'none');
  streamCoreGloss.setAttribute('stroke', 'rgba(255,255,255,0.72)');
  streamCoreGloss.setAttribute('stroke-linecap', 'round');

  const streamShimmer = document.createElementNS(SVG_NS, 'path');
  streamShimmer.setAttribute('fill', 'none');
  streamShimmer.setAttribute('stroke', 'rgba(255,255,255,0.55)');
  streamShimmer.setAttribute('stroke-linecap', 'round');
  streamShimmer.setAttribute('stroke-dasharray', '10 14');

  const lipMeniscus = document.createElementNS(SVG_NS, 'ellipse');
  lipMeniscus.setAttribute('fill', cInfo.color);

  // Soft liquid impact ripples (realistic glossy pool ripples, NOT harsh cartoon spikes)
  const rippleOuter = document.createElementNS(SVG_NS, 'ellipse');
  rippleOuter.setAttribute('fill', 'none');
  rippleOuter.setAttribute('stroke', 'rgba(255,255,255,0.78)');
  rippleOuter.setAttribute('stroke-width', '1.6');

  const rippleInner = document.createElementNS(SVG_NS, 'ellipse');
  rippleInner.setAttribute('fill', cInfo.surface);
  rippleInner.setAttribute('opacity', '0');

  const droplets = Array.from({ length: 4 }, (_, i) => {
    const el = document.createElementNS(SVG_NS, 'circle');
    el.setAttribute('fill', i % 2 === 0 ? cInfo.highlight : 'rgba(255,255,255,0.9)');
    el.setAttribute('r', String(i % 2 === 0 ? 2.0 : 1.4));
    el.setAttribute('opacity', '0');
    return {
      el,
      dirX: (i - 1.5) * 6.5,
      peakY: 8 + (i % 2) * 5.5,
      phase: (i * 0.27) % 1,
    };
  });

  fxGroup.append(streamRibbon, streamCoreGloss, streamShimmer, lipMeniscus, rippleInner, rippleOuter);
  droplets.forEach((d) => fxGroup.appendChild(d.el));
  svgEl.appendChild(fxGroup);

  const pivotPxX = mouthTargetX - playRect.left;
  const pivotPxY = mouthTargetY - playRect.top;
  const endX = dstRimCx - playRect.left;
  const dstBasePxY = dstRect.top - playRect.top + dstRect.height * (liquidBottomY / dstVbH);
  const dstTopPxY = dstRect.top - playRect.top + dstRect.height * (liquidTopY / dstVbH);
  const dstHeightSpanPx = dstBasePxY - dstTopPxY;

  const srcTotalSpan = srcLiqBot - srcLiqTop;
  const srcSegH = srcTotalSpan / capacity;
  const exactDrainPx = amount * srcSegH;

  // Helper: evaluate true gravity-curved parabolic streamline at parameter s in [0, 1]
  // Horizontal exit momentum shoots smoothly outward from tilted rim, bending smoothly downward into target center!
  const evalArc = (s, lx, ly, ex, ey) => {
    const x = lx + (ex - lx) * (1 - Math.pow(1 - s, 1.9));
    const y = ly + (ey - ly) * Math.pow(s, 1.68);
    return [x, y];
  };

  await runAnimationLoop(pourMs, (p) => {
    // 1. Natural tilt progression: deepens smoothly during flow, then starts straightening as tail detaches
    const tiltProgress = p < 0.8 ? easeOutCubic(p / 0.8) : 1 - easeInQuad((p - 0.8) / 0.2) * 0.32;
    const curTilt = approachTiltDeg + (deepTiltDeg - approachTiltDeg) * tiltProgress;
    srcWrap.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${curTilt.toFixed(2)}deg)`;

    // Source drains smoothly between p=0.05 and p=0.82
    const drainP = easeInOutCubic(clamp01((p - 0.04) / 0.78));
    if (srcWaterWorld) {
      const counter = -curTilt * 0.78;
      srcWaterWorld.style.transform = `rotate(${counter.toFixed(2)}deg) scale(${(1.18 - 0.05 * drainP).toFixed(3)})`;
    }

    if (topLayer) {
      const yTop = parseFloat(topLayer.dataset.yTop || '0');
      const yBot = parseFloat(topLayer.dataset.yBot || '0');
      const maxH = Math.max(1, yBot - yTop);
      const shiftY = Math.min(maxH, exactDrainPx) * drainP;
      topLayer.setAttribute('transform', `translate(0, ${shiftY.toFixed(2)})`);
      if (exactDrainPx >= maxH - 1.5) {
        topLayer.style.opacity = String(Math.max(0, 1 - drainP * 0.95));
      }
    }

    if (srcNeckFlow) {
      const neckOut = p < 0.78 ? 0.95 : Math.max(0, ((0.88 - p) / 0.1) * 0.95);
      srcNeckFlow.setAttribute('opacity', String(neckOut));
    }

    // Exact rotated pouring spout coordinate (pure trig, zero reflow)
    const rad = (curTilt * Math.PI) / 180;
    const lipX = pivotPxX + dirSign * srcRimHalfW * 0.54 * Math.cos(rad);
    const lipY = pivotPxY + dirSign * srcRimHalfW * 0.54 * Math.sin(rad) + 1.5;

    // 2. Head descent (p: 0 -> 0.16) & Tail detach fall (p: 0.80 -> 1.0)
    const sHead = easeOutCubic(clamp01(p / 0.16));
    const sTail = p > 0.80 ? easeInQuad(clamp01((p - 0.80) / 0.20)) : 0;

    // Receiving liquid rises ONLY after the curved stream head touches the surface (p: 0.14 -> 0.96)!
    const fillP = easeOutCubic(clamp01((p - 0.14) / 0.82));
    const curFillFrac = (targetBeforeLen + amount * fillP) / capacity;
    const curSurfacePxY = dstBasePxY - dstHeightSpanPx * curFillFrac;

    // Update rising water surface inside destination bottle with organic gentle liquid waves
    if (risingRect && risingWave && risingWaveHighlight) {
      const curH = dstGrowHeight * fillP;
      const curTop = dstYBot - curH;
      risingRect.setAttribute('y', String(curTop));
      risingRect.setAttribute('height', String(curH + 1.5));

      const waveFade = fillP > 0 ? Math.sin(clamp01(fillP) * Math.PI) * 0.55 + 0.45 : 0;
      const waveAmp = Math.sin(p * Math.PI * 10) * 3.8 * waveFade;
      const wD = `M ${dstCx - 120} ${curTop} Q ${dstCx - 38} ${curTop - waveAmp} ${dstCx} ${curTop + waveAmp * 0.35} T ${dstCx + 120} ${curTop}`;
      risingWave.setAttribute('d', `${wD} L ${dstCx + 120} ${curTop + 12} L ${dstCx - 120} ${curTop + 12} Z`);
      risingWaveHighlight.setAttribute('d', wD);

      risingBubbles.forEach((b) => {
        const bt = (p * 1.8 + b.phase) % 1;
        const by = dstYBot - curH * (0.14 + bt * 0.78);
        b.el.setAttribute('cx', String(dstCx + b.ox + Math.sin(bt * Math.PI * 3) * 2.2));
        b.el.setAttribute('cy', String(by));
        b.el.setAttribute('opacity', curH > 8 ? String(Math.sin(bt * Math.PI) * 0.72) : '0');
      });
    }

    // 3. Build true curved multi-segment fluid ribbon between sTail and sHead!
    const STEPS = 14;
    if (sHead - sTail > 0.015) {
      const leftPts = [];
      const rightPts = [];
      const centerPts = [];
      const flowMod = p < 0.78 ? 1 : Math.max(0.35, 1 - (p - 0.78) * 2.5);

      for (let k = 0; k <= STEPS; k++) {
        const u = k / STEPS;
        const s = sTail + (sHead - sTail) * u;
        const [x, y] = evalArc(s, lipX, lipY, endX, curSurfacePxY + 2);
        const sNext = Math.min(1, s + 0.02);
        const [x2, y2] = evalArc(sNext, lipX, lipY, endX, curSurfacePxY + 2);
        const tx = x2 - x;
        const ty = y2 - y;
        const len = Math.hypot(tx, ty) || 1;
        // Normal perpendicular to streamline tangent
        const nx = -ty / len;
        const ny = tx / len;

        // Organic fluid thickness: fuller at spout, smoothly narrows under gravity, rounded tip at head/tail!
        let hw = (4.8 - s * 1.9 + Math.sin(s * 14 - p * 26) * 0.35) * flowMod;
        if (sHead < 0.99 && k === STEPS) hw *= 0.45; // rounded falling leading drop tip
        if (sTail > 0.01 && k === 0) hw *= 0.38; // tapered falling tail tip

        leftPts.push(`${(x + nx * hw).toFixed(1)},${(y + ny * hw).toFixed(1)}`);
        rightPts.push(`${(x - nx * hw).toFixed(1)},${(y - ny * hw).toFixed(1)}`);
        centerPts.push(`${(x + nx * (hw * 0.25)).toFixed(1)},${(y + ny * (hw * 0.25)).toFixed(1)}`);
      }

      const dRibbon = `M ${leftPts.join(' L ')} L ${rightPts.reverse().join(' L ')} Z`;
      streamRibbon.setAttribute('d', dRibbon);
      streamRibbon.setAttribute('opacity', '0.96');

      const dGloss = `M ${centerPts.join(' L ')}`;
      streamCoreGloss.setAttribute('d', dGloss);
      streamCoreGloss.setAttribute('stroke-width', (1.7 * flowMod).toFixed(2));
      streamCoreGloss.setAttribute('opacity', '0.7');

      streamShimmer.setAttribute('d', dGloss);
      streamShimmer.setAttribute('stroke-width', (1.25 * flowMod).toFixed(2));
      streamShimmer.setAttribute('stroke-dashoffset', String((-p * 110).toFixed(1)));
      streamShimmer.setAttribute('opacity', '0.55');
    } else {
      streamRibbon.setAttribute('opacity', '0');
      streamCoreGloss.setAttribute('opacity', '0');
      streamShimmer.setAttribute('opacity', '0');
    }

    // Soft glossy liquid bead clinging to bottle spout while pouring
    const lipVis = sTail > 0.02 ? 0 : Math.min(1, p * 8) * (p < 0.76 ? 1 : Math.max(0, (0.82 - p) / 0.06));
    lipMeniscus.setAttribute('cx', lipX.toFixed(1));
    lipMeniscus.setAttribute('cy', lipY.toFixed(1));
    lipMeniscus.setAttribute('rx', (4.8 * lipVis).toFixed(1));
    lipMeniscus.setAttribute('ry', (3.0 * lipVis).toFixed(1));
    lipMeniscus.setAttribute('opacity', (0.94 * lipVis).toFixed(2));

    // Gentle liquid pool ripples ONLY while stream is impacting the receiving surface!
    const impactActive = sHead >= 0.94 && sTail < 0.92;
    const impactStrength = impactActive ? (sTail > 0.4 ? (0.92 - sTail) / 0.52 : 1) : 0;

    if (impactStrength > 0.02) {
      const ripPulse = (p * 3.8) % 1;
      rippleOuter.setAttribute('cx', endX.toFixed(1));
      rippleOuter.setAttribute('cy', (curSurfacePxY + 1).toFixed(1));
      rippleOuter.setAttribute('rx', ((3.5 + ripPulse * 11.5) * impactStrength).toFixed(1));
      rippleOuter.setAttribute('ry', ((1.4 + ripPulse * 2.6) * impactStrength).toFixed(1));
      rippleOuter.setAttribute('opacity', ((1 - ripPulse) * 0.76 * impactStrength).toFixed(2));

      rippleInner.setAttribute('cx', endX.toFixed(1));
      rippleInner.setAttribute('cy', (curSurfacePxY + 1).toFixed(1));
      rippleInner.setAttribute('rx', ((4.2 + Math.sin(p * Math.PI * 12) * 1.8) * impactStrength).toFixed(1));
      rippleInner.setAttribute('ry', (1.9 * impactStrength).toFixed(1));
      rippleInner.setAttribute('opacity', (0.52 * impactStrength).toFixed(2));

      droplets.forEach((d) => {
        const t = (p * 2.4 + d.phase) % 1;
        const px = endX + d.dirX * t;
        const py = curSurfacePxY - Math.sin(t * Math.PI) * d.peakY;
        d.el.setAttribute('cx', px.toFixed(1));
        d.el.setAttribute('cy', py.toFixed(1));
        d.el.setAttribute('opacity', (Math.sin(t * Math.PI) * 0.75 * impactStrength).toFixed(2));
      });
    } else {
      rippleOuter.setAttribute('opacity', '0');
      rippleInner.setAttribute('opacity', '0');
      droplets.forEach((d) => d.el.setAttribute('opacity', '0'));
    }
  });

  fxGroup.remove();
  if (srcNeckFlow) srcNeckFlow.remove();

  // Phase 3: Smooth upright return glide + damped glossy liquid surface settle inside target
  const returnStartTilt = approachTiltDeg + (deepTiltDeg - approachTiltDeg) * 0.68;
  await runAnimationLoop(returnMs, (p) => {
    const ease = easeOutQuart(p);
    const rem = 1 - ease;
    const arcLift = Math.sin(p * Math.PI) * -10;
    const curDeg = returnStartTilt * rem;
    srcWrap.style.transform = `translate3d(${(dx * rem).toFixed(2)}px, ${(dy * rem + arcLift).toFixed(2)}px, 0) rotate(${curDeg.toFixed(2)}deg)`;
    if (srcWaterWorld) {
      srcWaterWorld.style.transform = `rotate(${(-curDeg * 0.78).toFixed(2)}deg) scale(${(1 + 0.13 * rem).toFixed(3)})`;
    }
    if (risingWave && risingWaveHighlight) {
      const dampedWave = Math.sin(p * Math.PI * 3.5) * 2.8 * (1 - p);
      const wD = `M ${dstCx - 120} ${dstFinalTop} Q ${dstCx - 38} ${dstFinalTop - dampedWave} ${dstCx} ${dstFinalTop + dampedWave * 0.35} T ${dstCx + 120} ${dstFinalTop}`;
      risingWave.setAttribute('d', `${wD} L ${dstCx + 120} ${dstFinalTop + 12} L ${dstCx - 120} ${dstFinalTop + 12} Z`);
      risingWaveHighlight.setAttribute('d', wD);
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

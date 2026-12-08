import { getLevelConfig } from '../engine/levelGenerator.js';
import { ICONS } from './icons.js';

/**
 * Renders a Candy Crush-style winding vertical Saga Level Map inside containerEl.
 * Enforces sequential unlocking: levels > unlockedLevel remain locked until prior levels are passed.
 * Completed levels show 1-3 earned stars and can be replayed anytime.
 */
export function renderSagaMap({
  containerEl,
  unlockedLevel,
  currentLevel,
  completedLevels = [],
  levelStars = {},
  onPlayLevel,
  onLockedTap,
}) {
  const totalLevels = Math.max(30, Math.ceil((unlockedLevel + 12) / 10) * 10);
  const completedSet = new Set(completedLevels);

  const rowHeight = 86;
  const topPad = 48;
  const totalHeight = topPad + totalLevels * rowHeight + 40;

  containerEl.innerHTML = '';

  const stage = document.createElement('div');
  stage.className = 'saga-stage';
  stage.style.height = `${totalHeight}px`;

  // Compute node positions along a smooth sinusoidal winding trail
  const points = [];
  for (let i = 0; i < totalLevels; i++) {
    const lvl = i + 1;
    // X oscillates gently between 22% and 78%
    const xPct = 50 + Math.sin(i * 0.85) * 28;
    const yPx = topPad + i * rowHeight;
    points.push({ lvl, xPct, yPx });
  }

  // Draw winding SVG path connecting all nodes
  const svgNs = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNs, 'svg');
  svg.setAttribute('class', 'saga-path-svg');
  svg.setAttribute('viewBox', `0 0 360 ${totalHeight}`);
  svg.setAttribute('preserveAspectRatio', 'none');

  if (points.length > 1) {
    let unlockedD = '';
    let lockedD = '';

    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const x1 = (p1.xPct / 100) * 360;
      const y1 = p1.yPx;
      const x2 = (p2.xPct / 100) * 360;
      const y2 = p2.yPx;
      const midY = (y1 + y2) / 2;
      const seg = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2} `;

      if (p2.lvl <= unlockedLevel) unlockedD += seg;
      else lockedD += seg;
    }

    if (lockedD) {
      const lockedPath = document.createElementNS(svgNs, 'path');
      lockedPath.setAttribute('d', lockedD);
      lockedPath.setAttribute('fill', 'none');
      lockedPath.setAttribute('stroke', 'rgba(255,255,255,0.16)');
      lockedPath.setAttribute('stroke-width', '8');
      lockedPath.setAttribute('stroke-dasharray', '10 10');
      lockedPath.setAttribute('stroke-linecap', 'round');
      svg.appendChild(lockedPath);
    }

    if (unlockedD) {
      const glowPath = document.createElementNS(svgNs, 'path');
      glowPath.setAttribute('d', unlockedD);
      glowPath.setAttribute('fill', 'none');
      glowPath.setAttribute('stroke', 'rgba(66, 245, 155, 0.35)');
      glowPath.setAttribute('stroke-width', '14');
      glowPath.setAttribute('stroke-linecap', 'round');
      svg.appendChild(glowPath);

      const activePath = document.createElementNS(svgNs, 'path');
      activePath.setAttribute('d', unlockedD);
      activePath.setAttribute('fill', 'none');
      activePath.setAttribute('stroke', '#42f59b');
      activePath.setAttribute('stroke-width', '6');
      activePath.setAttribute('stroke-linecap', 'round');
      svg.appendChild(activePath);
    }
  }

  stage.appendChild(svg);

  // Render clickable level nodes
  let activeNodeEl = null;

  points.forEach(({ lvl, xPct, yPx }) => {
    const cfg = getLevelConfig(lvl);
    const isUnlocked = lvl <= unlockedLevel;
    const isCompleted = completedSet.has(lvl) || lvl < unlockedLevel;
    const isCurrentTarget = lvl === unlockedLevel;
    const isSelected = lvl === currentLevel;
    const stars = levelStars[lvl] || (isCompleted ? 3 : 0);

    const node = document.createElement('button');
    node.className = 'saga-node';
    if (isCompleted) node.classList.add('completed');
    if (isCurrentTarget) node.classList.add('current-target');
    if (isSelected && !isCurrentTarget) node.classList.add('selected-replay');
    if (!isUnlocked) node.classList.add('locked');
    if (cfg.isBoss) node.classList.add('boss');
    else if (cfg.isTall) node.classList.add('tall');

    node.style.left = `${xPct}%`;
    node.style.top = `${yPx}px`;
    node.dataset.lvl = String(lvl);

    let badgeHtml = '';
    if (isCurrentTarget) {
      badgeHtml = `<span class="saga-pin">NEXT</span>`;
    } else if (cfg.isBoss) {
      badgeHtml = `<span class="saga-milestone boss-tag">BOSS</span>`;
    } else if (cfg.isTall) {
      badgeHtml = `<span class="saga-milestone tall-tag">5x</span>`;
    } else if (cfg.levelType === 'crates') {
      badgeHtml = `<span class="saga-milestone crate-tag">BOX</span>`;
    } else if (cfg.levelType === 'veiled') {
      badgeHtml = `<span class="saga-milestone veil-tag">SEAL</span>`;
    } else if (cfg.levelType === 'stone') {
      badgeHtml = `<span class="saga-milestone stone-tag">ROCK</span>`;
    }

    let starsHtml = '';
    if (isCompleted) {
      starsHtml = `<div class="saga-stars">${[1, 2, 3]
        .map((s) => `<span class="s-star ${s <= stars ? 'lit' : ''}">★</span>`)
        .join('')}</div>`;
    } else if (!isUnlocked) {
      starsHtml = `<div class="saga-lock-ico">${ICONS.lock}</div>`;
    }

    node.innerHTML = `
      ${badgeHtml}
      <span class="saga-num">${lvl}</span>
      ${starsHtml}
    `;

    node.onclick = () => {
      if (!isUnlocked) {
        node.classList.remove('invalid-shake');
        void node.offsetWidth;
        node.classList.add('invalid-shake');
        onLockedTap(lvl);
      } else {
        onPlayLevel(lvl);
      }
    };

    if (isCurrentTarget) activeNodeEl = node;
    stage.appendChild(node);
  });

  containerEl.appendChild(stage);

  // Smoothly center the active unlocked level in the scrollable map
  if (activeNodeEl) {
    requestAnimationFrame(() => {
      const targetTop = Math.max(0, activeNodeEl.offsetTop - containerEl.clientHeight * 0.42);
      containerEl.scrollTop = targetTop;
    });
  }
}

/**
 * Pure Color Sort game rules & state helpers (supports veiled & stone-sealed bottles).
 */

export function cloneTubes(tubes) {
  return tubes.map((t) => t.slice());
}

export function cloneRevealed(revealed) {
  return revealed.map((r) => r.slice());
}

export function isTubeLocked(idx, veiledCounts = null, stoneCounts = null) {
  const v = veiledCounts && veiledCounts[idx] ? veiledCounts[idx] : 0;
  const s = stoneCounts && stoneCounts[idx] ? stoneCounts[idx] : 0;
  return v > 0 || s > 0;
}

export function isTubeCompleted(tube, capacity) {
  if (tube.length !== capacity) return false;
  const first = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== first) return false;
  }
  return true;
}

export function isBoardSolved(tubes, capacity) {
  for (let i = 0; i < tubes.length; i++) {
    const tube = tubes[i];
    if (tube.length === 0) continue;
    if (!isTubeCompleted(tube, capacity)) return false;
  }
  return true;
}

export function getPourAmount(sourceTube, targetTube, capacity) {
  if (!sourceTube || !targetTube || sourceTube === targetTube) return 0;
  if (sourceTube.length === 0) return 0;
  if (targetTube.length >= capacity) return 0;
  if (isTubeCompleted(sourceTube, capacity)) return 0;

  const topColor = sourceTube[sourceTube.length - 1];
  if (targetTube.length > 0 && targetTube[targetTube.length - 1] !== topColor) {
    return 0;
  }

  let run = 0;
  for (let i = sourceTube.length - 1; i >= 0; i--) {
    if (sourceTube[i] === topColor) run++;
    else break;
  }

  const space = capacity - targetTube.length;
  return Math.min(run, space);
}

export function canPour(tubes, sourceIdx, targetIdx, capacity, veiledCounts = null, stoneCounts = null) {
  if (sourceIdx === targetIdx) return false;
  if (isTubeLocked(sourceIdx, veiledCounts, stoneCounts)) return false;
  if (isTubeLocked(targetIdx, veiledCounts, stoneCounts)) return false;

  const src = tubes[sourceIdx];
  const dst = tubes[targetIdx];
  const amount = getPourAmount(src, dst, capacity);
  if (amount <= 0) return false;

  return true;
}

export function revealTopIfNeeded(tubes, revealed, idx) {
  const tube = tubes[idx];
  if (!tube || tube.length === 0) return false;
  const topIdx = tube.length - 1;
  if (!revealed[idx][topIdx]) {
    revealed[idx][topIdx] = true;
    return true;
  }
  return false;
}

/**
 * Decrements active veiled & stone seal counters whenever a bottle is completed.
 * Returns array of tube indices that just unlocked.
 */
export function advanceLocksOnBottleComplete(veiledCounts, stoneCounts) {
  const unlocked = [];
  if (Array.isArray(veiledCounts)) {
    for (let i = 0; i < veiledCounts.length; i++) {
      if (veiledCounts[i] > 0) {
        veiledCounts[i]--;
        if (veiledCounts[i] === 0 && !(stoneCounts && stoneCounts[i] > 0)) {
          unlocked.push(i);
        }
      }
    }
  }
  if (Array.isArray(stoneCounts)) {
    for (let i = 0; i < stoneCounts.length; i++) {
      if (stoneCounts[i] > 0) {
        stoneCounts[i]--;
        if (stoneCounts[i] === 0 && !(veiledCounts && veiledCounts[i] > 0)) {
          unlocked.push(i);
        }
      }
    }
  }
  return unlocked;
}

export function hasAnyValidMove(tubes, capacity, veiledCounts = null, stoneCounts = null) {
  for (let i = 0; i < tubes.length; i++) {
    if (isTubeLocked(i, veiledCounts, stoneCounts)) continue;
    for (let j = 0; j < tubes.length; j++) {
      if (i === j || !canPour(tubes, i, j, capacity, veiledCounts, stoneCounts)) continue;
      const src = tubes[i];
      const dst = tubes[j];
      const amt = getPourAmount(src, dst, capacity);
      // Ignore meaningless whole-monochrome-into-empty moves when checking stuck state
      if (dst.length === 0 && amt === src.length) continue;
      return true;
    }
  }
  return false;
}

export function computeLevelReward(levelConfig, comboBest = 0) {
  const base = 30 + Math.min(60, Math.floor(levelConfig.colorCount * 5));
  const multiplier = levelConfig.isBoss ? 3 : levelConfig.isTall ? 1.5 : 1;
  const comboBonus = comboBest >= 2 ? (comboBest - 1) * 10 : 0;
  return Math.round(base * multiplier + comboBonus);
}

export function calculateLevelStars(moveCount, colorCount, usedUndo) {
  const optimalMax = colorCount * 4 + 5;
  if (!usedUndo && moveCount <= optimalMax) return 3;
  if (moveCount <= optimalMax + 9) return 2;
  return 1;
}

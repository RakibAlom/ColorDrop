import { CENTERPIECE_VESSELS, LIQUID_COLORS } from '../data/catalog.js';
import { createRng, hashSeed, shuffleArray } from './prng.js';
import {
  advanceLocksOnBottleComplete,
  getPourAmount,
  isBoardSolved,
  isTubeCompleted,
  isTubeLocked,
} from './gameLogic.js';

export const FIXED_LEVEL_CAP = 10000;

const VESSEL_IDS = CENTERPIECE_VESSELS.map((v) => v.id);

/**
 * Assigns breathtaking Giant Centerpiece 3D Vessel layouts starting RIGHT FROM LEVEL 1!
 * - Level 1: Crystal Heart Lagoon (Duck Heart centerpiece — Image 4!)
 * - Level 2: Berry Swirl Sundae Glass (Image 1!)
 * - Level 3: Crystal Bunny Jar (Image 2!)
 * - Level 4: Royal Crystal Bell (Image 7!)
 * - Level 5: Harvest Pumpkin Dome (Image 3!)
 * - Level 6: Starlight Snowflake Prism (Image 7!)
 * - Cycles across all 10,000 fixed deterministic levels + unlimited 10,001+ levels!
 */
export function getLevelConfig(levelNumber, mode = 'standard', dateKey = null, randomSalt = null) {
  if (mode === 'daily') {
    const daySeed = hashSeed(`daily:${dateKey || '2026-01-01'}`);
    const dayNum = (daySeed % 30) + 1;
    const isTall = dayNum % 3 === 0;
    const colorCount = 6 + (daySeed % 4);
    return {
      level: levelNumber,
      mode: 'daily',
      dateKey,
      levelType: 'crates',
      title: 'Daily Special Arena',
      colorCount,
      capacity: isTall ? 5 : 4,
      emptyTubes: 2,
      hasMystery: true,
      hasCrates: true,
      veiledTargetCount: 0,
      stoneTargetCount: 0,
      centerpieceVessel: VESSEL_IDS[dayNum % VESSEL_IDS.length],
      isTall,
      isBoss: true,
      isUnlimited: false,
      seed: `daily-puzzle-${dateKey}`,
    };
  }

  const lvl = Math.max(1, Math.floor(levelNumber));
  const isUnlimited = lvl > FIXED_LEVEL_CAP;
  const isBoss = lvl >= 10 && lvl % 10 === 0;
  const isTall = lvl >= 5 && lvl % 5 === 0;
  const capacity = isTall ? 5 : 4;

  let colorCount;
  if (lvl === 1) colorCount = 3;
  else if (lvl <= 3) colorCount = 4;
  else if (lvl <= 6) colorCount = 5;
  else if (lvl <= 14) colorCount = 6;
  else if (lvl <= 28) colorCount = 7;
  else if (lvl <= 50) colorCount = 8;
  else if (lvl <= 90) colorCount = 9;
  else if (lvl <= 160) colorCount = 10;
  else if (lvl <= 350) colorCount = 11;
  else if (lvl <= 1000) colorCount = 12;
  else {
    const cycle = [8, 9, 10, 11, 12, 9, 10, 12, 13, 12];
    colorCount = cycle[(lvl - 1) % cycle.length];
  }

  // Every level 1–6 showcases all 6 signature Giant Centerpiece Vessels right away,
  // then 75% of all levels feature rotating centerpiece arenas (and classic rows on breathing levels)!
  const useCenterpiece = lvl <= 6 || lvl % 4 !== 0;
  const vesselObj = CENTERPIECE_VESSELS[(lvl - 1) % CENTERPIECE_VESSELS.length];
  const centerpieceVessel = useCenterpiece ? vesselObj.id : null;

  let levelType = useCenterpiece ? 'centerpiece' : 'standard';
  let title = useCenterpiece ? vesselObj.name : 'Crystal Sort';
  let hasCrates = false;
  let veiledTargetCount = 0;
  let stoneTargetCount = 0;
  let hasMystery = false;

  if (isBoss) {
    levelType = 'boss';
    title = isUnlimited ? 'Unlimited Boss' : 'Grand Boss';
    hasMystery = true;
    hasCrates = true;
    veiledTargetCount = lvl >= 20 ? 2 : 1;
  } else if (lvl >= 3 && lvl % 4 === 3) {
    levelType = 'crates';
    title = 'Color Crates Arena';
    hasCrates = true;
  } else if (lvl >= 6 && lvl % 6 === 0) {
    levelType = 'veiled';
    title = 'Unveil Sealed Bottles';
    veiledTargetCount = lvl >= 18 ? 2 : 1;
  } else if (lvl >= 9 && lvl % 7 === 2) {
    levelType = 'stone';
    title = 'Clear Vine Seals';
    stoneTargetCount = lvl >= 23 ? 2 : 1;
  } else if (lvl >= 4 && lvl % 3 === 1) {
    levelType = 'mystery';
    title = useCenterpiece ? `${vesselObj.name} • Mystery` : 'Hidden Depths';
    hasMystery = true;
  }

  const seed = isUnlimited
    ? `colordrop-unlim-${lvl}-${randomSalt || Date.now()}-${Math.floor(Math.random() * 1e6)}`
    : `colordrop-fixed10k-${lvl}-v5`;

  return {
    level: lvl,
    mode: 'standard',
    levelType,
    title,
    colorCount,
    capacity,
    emptyTubes: 2,
    hasMystery,
    hasCrates,
    veiledTargetCount,
    stoneTargetCount,
    centerpieceVessel,
    showcaseSkin: centerpieceVessel,
    isTall,
    isBoss,
    isUnlimited,
    seed,
  };
}

function canonicalBoardKey(tubes, veiledCounts, stoneCounts) {
  const tKey = tubes
    .map((t, i) => `${t.join(',')}[${veiledCounts[i] || 0},${stoneCounts[i] || 0}]`)
    .sort()
    .join('|');
  return tKey;
}

function isMonochrome(tube) {
  if (tube.length <= 1) return true;
  const c = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== c) return false;
  }
  return true;
}

/**
 * Lock-aware Heuristic DFS Solver:
 * Respects veiled & stone-sealed bottles and unlocks them as bottles complete.
 * Guarantees 100% solvability for every generated board and powers Smart Hint!
 */
export function solveBoardHint(
  initialTubes,
  capacity,
  maxNodes = 8000,
  initialVeiled = null,
  initialStone = null
) {
  const visited = new Set();
  let nodes = 0;

  const startVeiled = initialVeiled ? initialVeiled.slice() : initialTubes.map(() => 0);
  const startStone = initialStone ? initialStone.slice() : initialTubes.map(() => 0);

  function dfs(tubes, veiled, stone) {
    if (nodes++ > maxNodes) return null;
    if (isBoardSolved(tubes, capacity)) return [];

    const key = canonicalBoardKey(tubes, veiled, stone);
    if (visited.has(key)) return null;
    visited.add(key);

    const moves = [];
    let usedEmptyTarget = false;

    for (let i = 0; i < tubes.length; i++) {
      if (isTubeLocked(i, veiled, stone)) continue;
      const src = tubes[i];
      if (src.length === 0 || isTubeCompleted(src, capacity)) continue;

      const srcMono = isMonochrome(src);

      for (let j = 0; j < tubes.length; j++) {
        if (i === j || isTubeLocked(j, veiled, stone)) continue;
        const dst = tubes[j];
        const amt = getPourAmount(src, dst, capacity);
        if (amt <= 0) continue;

        if (dst.length === 0 && srcMono) continue;
        if (dst.length === 0) {
          if (usedEmptyTarget) continue;
          usedEmptyTarget = true;
        }

        let score = 0;
        if (dst.length > 0) {
          score += 50 + amt * 5;
          if (dst.length + amt === capacity && isMonochrome(dst)) score += 120;
          if (amt === src.length) score += 20;
        } else {
          score += 10;
        }

        moves.push({ i, j, amt, score });
      }
    }

    moves.sort((a, b) => b.score - a.score);

    for (let m = 0; m < moves.length; m++) {
      const { i, j, amt } = moves[m];
      const nextTubes = tubes.map((t) => t.slice());
      const nextVeiled = veiled.slice();
      const nextStone = stone.slice();

      const moved = nextTubes[i].splice(nextTubes[i].length - amt, amt);
      nextTubes[j].push(...moved);

      if (isTubeCompleted(nextTubes[j], capacity)) {
        advanceLocksOnBottleComplete(nextVeiled, nextStone);
      }

      const rest = dfs(nextTubes, nextVeiled, nextStone);
      if (rest !== null) {
        return [[i, j], ...rest];
      }
    }

    return null;
  }

  return dfs(initialTubes, startVeiled, startStone);
}

export function isBoardSolvable(initialTubes, capacity, maxNodes = 8000, veiled = null, stone = null) {
  return solveBoardHint(initialTubes, capacity, maxNodes, veiled, stone) !== null;
}

function hasGoodMixing(tubes, levelNum) {
  if (levelNum <= 1) return true;
  for (const t of tubes) {
    if (t.length === 0) continue;
    let run = 1;
    for (let i = 1; i < t.length; i++) {
      if (t[i] === t[i - 1]) {
        run++;
        if (run >= 3) return false;
      } else {
        run = 1;
      }
    }
  }
  return true;
}

export function generateLevel(levelNumber, mode = 'standard', dateKey = null) {
  const config = getLevelConfig(levelNumber, mode, dateKey);
  const {
    colorCount,
    capacity,
    emptyTubes,
    hasMystery,
    hasCrates,
    veiledTargetCount,
    stoneTargetCount,
    seed,
    level,
  } = config;

  const chosenColors = LIQUID_COLORS.slice(0, colorCount).map((c) => c.id);
  let finalTubes = null;
  let finalVeiled = null;
  let finalStone = null;

  for (let attempt = 0; attempt < 55; attempt++) {
    const rng = createRng(`${seed}-attempt-${attempt}`);
    const candidate = buildMixedBoard(rng, chosenColors, capacity, emptyTubes, attempt < 36);

    if (!candidate) continue;
    if (candidate.some((t) => t.length > 0 && isTubeCompleted(t, capacity))) continue;
    if (attempt < 28 && !hasGoodMixing(candidate, level)) continue;

    // Assign veiled / stone seals onto filled bottles and verify lock-aware solvability!
    const vArr = candidate.map(() => 0);
    const sArr = candidate.map(() => 0);
    const filledIndices = candidate
      .map((t, idx) => (t.length > 0 ? idx : -1))
      .filter((idx) => idx >= 0);
    const shuffledFilled = shuffleArray(rng, filledIndices);

    let ptr = 0;
    for (let v = 0; v < veiledTargetCount && ptr < shuffledFilled.length; v++) {
      vArr[shuffledFilled[ptr++]] = v + 1;
    }
    for (let s = 0; s < stoneTargetCount && ptr < shuffledFilled.length; s++) {
      sArr[shuffledFilled[ptr++]] = s + 1;
    }

    if (isBoardSolvable(candidate, capacity, 7500, vArr, sArr)) {
      finalTubes = candidate;
      finalVeiled = vArr;
      finalStone = sArr;
      break;
    }
  }

  if (!finalTubes) {
    finalTubes = buildStrictReverseShuffle(createRng(`${seed}-fallback`), chosenColors, capacity, emptyTubes);
    finalVeiled = finalTubes.map(() => 0);
    finalStone = finalTubes.map(() => 0);
  }

  const mysteryRevealed = finalTubes.map((tube) => {
    if (tube.length === 0) return [];
    if (!hasMystery) return tube.map(() => true);
    return tube.map((_, idx) => idx === tube.length - 1);
  });

  // Crate Mission targets: pick up to 4 colors to pack into Color Crates!
  const crateRng = createRng(`${seed}-crates`);
  const crateTargets = hasCrates
    ? shuffleArray(crateRng, chosenColors).slice(0, Math.min(4, colorCount))
    : [];

  // Designate the last empty bottle as the Giant 3D Centerpiece Vessel!
  const centerpieceIndex = config.centerpieceVessel ? finalTubes.length - 1 : -1;

  return {
    ...config,
    colors: chosenColors,
    tubes: finalTubes,
    mysteryRevealed,
    veiledCounts: finalVeiled,
    stoneCounts: finalStone,
    crateTargets,
    cratesCompleted: [],
    centerpieceIndex,
  };
}

function buildMixedBoard(rng, colors, capacity, emptyTubes, useBalancedPool) {
  const n = colors.length;
  if (useBalancedPool) {
    const pool = [];
    for (const c of colors) {
      for (let k = 0; k < capacity; k++) pool.push(c);
    }
    const mixed = shuffleArray(rng, pool);
    const tubes = [];
    for (let i = 0; i < n; i++) {
      tubes.push(mixed.slice(i * capacity, (i + 1) * capacity));
    }
    for (let e = 0; e < emptyTubes; e++) tubes.push([]);
    return tubes;
  }

  return buildStrictReverseShuffle(rng, colors, capacity, emptyTubes);
}

function buildStrictReverseShuffle(rng, colors, capacity, emptyTubes) {
  const tubes = colors.map((c) => Array(capacity).fill(c));
  const steps = colors.length * capacity * 6;

  for (let step = 0; step < steps; step++) {
    const candidatesA = [];
    for (let i = 0; i < tubes.length; i++) {
      const t = tubes[i];
      if (t.length === 0) continue;
      const top = t[t.length - 1];
      if (t.length === 1 || t[t.length - 2] === top) {
        candidatesA.push(i);
      }
    }
    if (candidatesA.length === 0) break;
    const aIdx = candidatesA[Math.floor(rng() * candidatesA.length)];
    const a = tubes[aIdx];
    const c = a[a.length - 1];

    const candidatesB = [];
    for (let j = 0; j < tubes.length; j++) {
      if (j === aIdx) continue;
      const b = tubes[j];
      if (b.length < capacity && (b.length === 0 || b[b.length - 1] !== c)) {
        candidatesB.push(j);
      }
    }
    if (candidatesB.length === 0) continue;
    const bIdx = candidatesB[Math.floor(rng() * candidatesB.length)];

    tubes[bIdx].push(a.pop());
  }

  for (let e = 0; e < emptyTubes; e++) tubes.push([]);
  return tubes;
}

export function shuffleActiveTubes(currentTubes, capacity, seedStr, veiledCounts = null, stoneCounts = null) {
  const activeIndices = [];
  const pool = [];

  for (let i = 0; i < currentTubes.length; i++) {
    const t = currentTubes[i];
    if (isTubeLocked(i, veiledCounts, stoneCounts)) continue;
    if (t.length > 0 && isTubeCompleted(t, capacity)) continue;
    activeIndices.push(i);
    for (const seg of t) pool.push(seg);
  }

  if (pool.length === 0) return null;
  const lengths = activeIndices.map((idx) => currentTubes[idx].length);

  for (let attempt = 0; attempt < 30; attempt++) {
    const rng = createRng(`${seedStr}-shuffle-${attempt}`);
    const mixed = shuffleArray(rng, pool);
    const nextTubes = currentTubes.map((t) => t.slice());
    let cursor = 0;
    for (let k = 0; k < activeIndices.length; k++) {
      const idx = activeIndices[k];
      const len = lengths[k];
      nextTubes[idx] = mixed.slice(cursor, cursor + len);
      cursor += len;
    }

    const changed = activeIndices.some(
      (idx) => nextTubes[idx].join(',') !== currentTubes[idx].join(',')
    );
    if (!changed) continue;
    if (isBoardSolvable(nextTubes, capacity, 6500, veiledCounts, stoneCounts)) {
      return nextTubes;
    }
  }

  return null;
}

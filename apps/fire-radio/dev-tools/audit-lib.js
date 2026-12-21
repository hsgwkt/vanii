import { generatePuzzleParts } from '../src/engine/generate.js';
import { analyzePuzzle } from '../src/engine/deduce.js';
import { buildHintPlan } from '../src/play/hint-plan.js';

/**
 * @param {number} size
 * @param {Partial<Spec>} patch
 * @returns {Spec}
 */
export function spec(size, patch) {
  return {
    size,
    regionType: 'normal',
    knight: false,
    colorCell: false,
    colorDiff: false,
    colorSame: false,
    colorSum: false,
    secretRank: false,
    secretSum: false,
    minCellCount: 0,
    minClueCount: 0,
    ...patch,
  };
}

/**
 * @param {Spec} s
 * @param {Puzzle} puzzle
 */
export function evaluate(s, puzzle) {
  const analysis = analyzePuzzle(s.size, puzzle.regions, s.knight, puzzle.start, puzzle.clues, {
    maxAssumeDepth: 1,
    maxSteps: 50,
  });
  let planOk = analysis.solved && !analysis.aborted;
  let tier = 0;
  let missing = '';
  /** @type {Set<number>} */
  const usedClues = new Set();
  const cells = puzzle.start.slice();
  if (planOk) {
    for (const step of analysis.steps) {
      const plan = buildHintPlan(step, {
        size: s.size,
        regionType: s.regionType,
        regions: puzzle.regions,
        knight: s.knight,
        cells,
        clues: puzzle.clues,
      });
      if (plan == null) {
        planOk = false;
        missing = `${step.proof[step.proof.length - 1]?.rule ?? '?'}@${step.index}`;
        break;
      }
      tier = Math.max(tier, plan.tier);
      for (const clue of plan.usedClues) usedClues.add(clue);
      cells[step.index] = step.digit;
    }
  }
  return {
    planOk,
    missing,
    tier,
    moves: analysis.steps.length,
    maxSteps: analysis.maxSteps,
    usedClues: usedClues.size,
  };
}

/**
 * @param {Spec} s
 * @param {number} seed
 */
export function run(s, seed) {
  const t0 = performance.now();
  const parts = generatePuzzleParts(s, seed);
  const result = evaluate(s, parts.puzzle);
  return { ...result, seed, ms: performance.now() - t0 };
}

/**
 * @param {number} p
 */
export function attemptsFor95(p) {
  if (p >= 1) return 1;
  if (p <= 0) return Infinity;
  return Math.ceil(Math.log(0.05) / Math.log(1 - p));
}

/**
 * @typedef {{
 *   minTier: number,
 *   maxTier: number,
 *   minUsed: number,
 *   maxMoves: number,
 * }} Profile
 */

/**
 * @param {ReturnType<typeof run>} row
 * @param {Profile} profile
 */
export function accepted(row, profile) {
  return (
    row.planOk &&
    row.tier >= profile.minTier &&
    row.tier <= profile.maxTier &&
    row.usedClues >= profile.minUsed &&
    row.moves <= profile.maxMoves
  );
}

/**
 * 1問出るまでの合計待ち時間を、実測の1回時間からシミュレーションする。
 * @param {ReturnType<typeof run>[]} rows
 * @param {Profile} profile
 * @param {number} [trials]
 * @returns {{ p50: number, p95: number, failRate: number }}
 */
export function simulateWait(rows, profile, trials = 2000) {
  /** @type {number[]} */
  const totals = [];
  let fails = 0;
  for (let trial = 0; trial < trials; trial++) {
    let total = 0;
    let ok = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      const row = rows[Math.floor(Math.random() * rows.length)];
      total += row.ms;
      if (accepted(row, profile)) {
        ok = true;
        break;
      }
    }
    if (!ok) {
      fails++;
      continue;
    }
    totals.push(total);
  }
  totals.sort((a, b) => a - b);
  const quantile = (/** @type {number} */ q) => totals[Math.min(totals.length - 1, Math.floor(totals.length * q))] ?? Infinity;
  return {
    p50: totals.length === 0 ? Infinity : quantile(0.5),
    p95: totals.length === 0 ? Infinity : quantile(0.95),
    failRate: fails / trials,
  };
}

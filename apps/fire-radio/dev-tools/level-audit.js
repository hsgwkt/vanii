import { generatePuzzleParts } from '../src/engine/generate.js';
import { analyzePuzzle } from '../src/engine/deduce.js';
import { buildHintPlan } from '../src/play/hint-plan.js';

/**
 * @param {number} size
 * @param {Partial<Spec>} patch
 * @returns {Spec}
 */
function spec(size, patch) {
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
function evaluate(s, puzzle) {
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
function run(s, seed) {
  const t0 = performance.now();
  const parts = generatePuzzleParts(s, seed);
  const result = evaluate(s, parts.puzzle);
  return { ...result, seed, ms: performance.now() - t0 };
}

/**
 * @param {number} p
 */
function attemptsFor95(p) {
  if (p >= 1) return 1;
  if (p <= 0) return Infinity;
  return Math.ceil(Math.log(0.05) / Math.log(1 - p));
}

const BANDS = [
  { name: 'L1', minTier: 1, maxTier: 2 },
  { name: 'L2', minTier: 3, maxTier: 3 },
  { name: 'L3', minTier: 4, maxTier: 4 },
];

const CASES = [
  {
    name: '4x4 vanilla',
    spec: spec(4),
    seeds: 20,
    maxMoves: 16,
    minUsed: 0,
  },
  {
    name: '4x4 色マス＋ジグソー',
    spec: spec(4, { colorCell: true, regionType: 'jigsaw' }),
    seeds: 20,
    maxMoves: 16,
    minUsed: 0,
  },
  {
    name: '4x4 秘密和',
    spec: spec(4, { secretSum: true, minClueCount: 4 }),
    seeds: 20,
    maxMoves: 16,
    minUsed: 1,
  },
  {
    name: '4x4 異色＋領域なし',
    spec: spec(4, { colorDiff: true, regionType: 'none', minClueCount: 4 }),
    seeds: 20,
    maxMoves: 16,
    minUsed: 1,
  },
  {
    name: '4x4 秘密和＋不等号',
    spec: spec(4, { secretSum: true, secretRank: true, minClueCount: 4 }),
    seeds: 20,
    maxMoves: 16,
    minUsed: 1,
  },
  {
    name: '6x6 色マス＋ジグソー',
    spec: spec(6, { colorCell: true, regionType: 'jigsaw' }),
    seeds: 8,
    maxMoves: 36,
    minUsed: 0,
  },
  {
    name: '6x6 秘密和＋ジグソー',
    spec: spec(6, { secretSum: true, regionType: 'jigsaw', minClueCount: 4 }),
    seeds: 8,
    maxMoves: 36,
    minUsed: 1,
  },
  {
    name: '6x6 秘密和＋ナイト',
    spec: spec(6, { secretSum: true, knight: true, minClueCount: 4 }),
    seeds: 8,
    maxMoves: 36,
    minUsed: 1,
  },
  {
    name: '6x6 異色＋ジグソー',
    spec: spec(6, { colorDiff: true, regionType: 'jigsaw', minClueCount: 4 }),
    seeds: 8,
    maxMoves: 36,
    minUsed: 1,
  },
  {
    name: '6x6 色マス＋ナイト',
    spec: spec(6, { colorCell: true, knight: true }),
    seeds: 8,
    maxMoves: 36,
    minUsed: 0,
  },
];

for (const item of CASES) {
  const rows = [];
  for (let seed = 1; seed <= item.seeds; seed++) rows.push(run(item.spec, seed));
  const avgMs = rows.reduce((sum, row) => sum + row.ms, 0) / rows.length;
  const p95 = rows
    .map((row) => row.ms)
    .sort((a, b) => a - b)
    .at(Math.max(0, Math.ceil(rows.length * 0.95) - 1));
  const tiers = rows.map((row) => row.tier).join(',');
  console.log(`\n## ${item.name}`);
  console.log(`avg ${avgMs.toFixed(0)}ms, p95 ${p95.toFixed(0)}ms, tier [${tiers}]`);

  for (const band of BANDS) {
    const accepted = rows.filter(
      (row) =>
        row.planOk && row.usedClues >= item.minUsed && row.moves <= item.maxMoves && row.tier >= band.minTier && row.tier <= band.maxTier,
    );
    const passRate = accepted.length / rows.length;
    const attempts95 = attemptsFor95(passRate);
    const expectedAttempts = passRate > 0 ? 1 / passRate : Infinity;
    const expectedMs = passRate > 0 ? expectedAttempts * avgMs : Infinity;
    console.log(
      `${band.name} (tier ${band.minTier}-${band.maxTier}): accepted ${accepted.length}/${rows.length} (pass ${(passRate * 100).toFixed(0)}%, attempts95 ${Number.isFinite(attempts95) ? attempts95 : '-'}, expected ${Number.isFinite(expectedMs) ? expectedMs.toFixed(0) : '-'}ms)`,
    );
  }

  const usedSteps = item.minUsed === 0 ? [0, 1, 2] : [1, 2, 3];
  for (const maxTier of [2, 3, 4]) {
    const counts = usedSteps.map((minUsed) => {
      const count = rows.filter(
        (row) => row.planOk && row.usedClues >= minUsed && row.moves <= item.maxMoves && row.tier <= maxTier,
      ).length;
      return `used>=${minUsed}:${count}`;
    });
    console.log(`matrix tier<=${maxTier} ${counts.join(' ')}`);
  }
}

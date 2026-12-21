import { spec, run, attemptsFor95, accepted, simulateWait } from './audit-lib.js';

/**
 * @param {number} minTier
 * @param {number} maxTier
 * @param {number} minUsed
 * @param {number} budgetMs
 * @returns {Profile & { budgetMs: number }}
 */
function profile(minTier, maxTier, minUsed, budgetMs) {
  return { minTier, maxTier, minUsed, maxMoves: 36, budgetMs };
}

/**
 * @param {number} minUsed
 * @param {number} budgetMs
 */
function clueProfile(minUsed, budgetMs) {
  return profile(1, 2, minUsed, budgetMs);
}

const CASES = [
  {
    name: '4x4 秘密和',
    spec: spec(4, { secretSum: true, minClueCount: 4 }),
    seeds: 20,
    maxMoves: 16,
    profiles: [
      { name: 'L1', ...clueProfile(1, 1000) },
      { name: 'L2', ...clueProfile(2, 1000) },
      { name: 'L3', ...clueProfile(3, 2000) },
    ],
  },
  {
    name: '4x4 秘密和＋不等号',
    spec: spec(4, { secretSum: true, secretRank: true, minClueCount: 4 }),
    seeds: 20,
    maxMoves: 16,
    profiles: [
      { name: 'L1', ...clueProfile(1, 1000) },
      { name: 'L2', ...clueProfile(2, 1000) },
      { name: 'L3', ...clueProfile(3, 2000) },
    ],
  },
  {
    name: '4x4 異色＋領域なし',
    spec: spec(4, { colorDiff: true, regionType: 'none', minClueCount: 4 }),
    seeds: 20,
    maxMoves: 16,
    profiles: [
      { name: 'L1', ...clueProfile(1, 1000) },
      { name: 'L2', ...clueProfile(2, 1000) },
      { name: 'L3', ...profile(3, 4, 1, 2000) },
    ],
  },
  {
    name: '4x4 色マス＋ジグソー',
    spec: spec(4, { colorCell: true, regionType: 'jigsaw' }),
    seeds: 20,
    maxMoves: 16,
    profiles: [
      { name: 'L1', ...profile(1, 2, 0, 1000) },
      { name: 'L2', ...profile(3, 3, 0, 1000) },
      { name: 'L3', ...profile(4, 4, 0, 2000) },
    ],
  },
  {
    name: '6x6 色マス＋ジグソー',
    spec: spec(6, { colorCell: true, regionType: 'jigsaw' }),
    seeds: 8,
    maxMoves: 36,
    profiles: [
      { name: 'L1', ...profile(1, 2, 0, 1000) },
      { name: 'L2', ...profile(3, 3, 0, 1000) },
      { name: 'L3', ...profile(4, 4, 0, 2000) },
    ],
  },
  {
    name: '6x6 色マス＋ナイト',
    spec: spec(6, { colorCell: true, knight: true }),
    seeds: 8,
    maxMoves: 36,
    profiles: [
      { name: 'L1', ...profile(1, 2, 0, 1000) },
      { name: 'L2', ...profile(3, 3, 0, 1000) },
      { name: 'L3', ...profile(4, 4, 0, 2000) },
    ],
  },
  {
    name: '6x6 秘密和＋ジグソー',
    spec: spec(6, { secretSum: true, regionType: 'jigsaw', minClueCount: 4 }),
    seeds: 8,
    maxMoves: 36,
    profiles: [
      { name: 'L1', ...profile(1, 2, 1, 1000) },
      { name: 'L2', ...profile(3, 3, 1, 1000) },
      { name: 'L3', ...profile(4, 4, 1, 2000) },
    ],
  },
  {
    name: '6x6 秘密和＋ナイト',
    spec: spec(6, { secretSum: true, knight: true, minClueCount: 4 }),
    seeds: 8,
    maxMoves: 36,
    profiles: [
      { name: 'L1', ...profile(1, 2, 1, 1000) },
      { name: 'L2', ...profile(3, 3, 1, 1000) },
      { name: 'L3', ...profile(4, 4, 1, 2000) },
    ],
  },
  {
    name: '6x6 異色＋ジグソー',
    spec: spec(6, { colorDiff: true, regionType: 'jigsaw', minClueCount: 4 }),
    seeds: 8,
    maxMoves: 36,
    profiles: [
      { name: 'L1', ...profile(1, 2, 1, 1000) },
      { name: 'L2', ...profile(3, 3, 1, 1000) },
      { name: 'L3', ...profile(4, 4, 1, 2000) },
    ],
  },
];

for (const item of CASES) {
  const rows = [];
  for (let seed = 1; seed <= item.seeds; seed++) rows.push(run(item.spec, seed));
  console.log(`\n## ${item.name}`);
  for (const band of item.profiles) {
    const { name, budgetMs, ...rule } = band;
    const pass = rows.filter((row) => accepted(row, { ...rule, maxMoves: item.maxMoves }));
    const p = pass.length / rows.length;
    const attempts95 = attemptsFor95(p);
    const wait = simulateWait(rows, { ...rule, maxMoves: item.maxMoves }, 1000);
    const budget = wait.p95 <= budgetMs ? 'OK' : 'NG';
    console.log(
      `${name}: pass ${pass.length}/${rows.length} (${(p * 100).toFixed(0)}%), attempts95 ${Number.isFinite(attempts95) ? attempts95 : '-'}, p50 ${Number.isFinite(wait.p50) ? wait.p50.toFixed(0) : '-'}ms, p95 ${Number.isFinite(wait.p95) ? wait.p95.toFixed(0) : '-'}ms, fail ${(wait.failRate * 100).toFixed(1)}%, budget ${budget} (${budgetMs}ms)`,
    );
  }
}

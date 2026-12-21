import { spec, run, attemptsFor95, simulateWait } from './audit-lib.js';

/**
 * @param {Spec} s
 * @param {number} seeds
 * @param {number} maxMoves
 */
function audit(s, seeds, maxMoves) {
  const rows = [];
  for (let seed = 1; seed <= seeds; seed++) rows.push(run(s, seed));
  const profile = { minTier: 1, maxTier: 2, minUsed: 0, maxMoves };
  const pass = rows.filter((row) => row.planOk && row.tier <= 2 && row.moves <= maxMoves);
  const p = pass.length / rows.length;
  const wait = simulateWait(rows, profile, 500);
  const avgMoves = rows.reduce((sum, row) => sum + row.moves, 0) / rows.length;
  const p95Attempt = rows
    .map((row) => row.ms)
    .sort((a, b) => a - b)
    .at(Math.max(0, Math.ceil(rows.length * 0.95) - 1));
  return {
    pass: pass.length,
    total: rows.length,
    p,
    attempts95: attemptsFor95(p),
    wait,
    avgMoves,
    p95Attempt,
  };
}

const CASES = [
  {
    name: '4x4 vanilla',
    spec: spec(4),
    seeds: 20,
    maxMoves: 16,
    floors: [10, 8, 6, 4, 2, 0],
  },
  {
    name: '6x6 vanilla',
    spec: spec(6),
    seeds: 8,
    maxMoves: 36,
    floors: [28, 24, 20, 16, 12, 8, 0],
  },
];

for (const item of CASES) {
  console.log(`\n## ${item.name}`);
  for (const floor of item.floors) {
    const s = { ...item.spec, minCellCount: floor };
    const result = audit(s, item.seeds, item.maxMoves);
    console.log(
      `given>=${floor}: pass ${result.pass}/${result.total}, avg moves ${result.avgMoves.toFixed(1)}, p95 attempt ${result.p95Attempt.toFixed(0)}ms, wait p50 ${Number.isFinite(result.wait.p50) ? result.wait.p50.toFixed(0) : '-'}ms / p95 ${Number.isFinite(result.wait.p95) ? result.wait.p95.toFixed(0) : '-'}ms`,
    );
  }
}

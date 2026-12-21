import { run } from './audit-lib.js';

/**
 * @param {number} size
 * @param {string[]} rules
 * @param {'normal'|'jigsaw'|'none'} regionType
 * @returns {Spec}
 */
function makeSpec(size, rules, regionType) {
  return {
    size,
    regionType,
    knight: rules.includes('knight'),
    colorCell: rules.includes('colorCell'),
    colorDiff: rules.includes('colorDiff'),
    colorSame: rules.includes('colorSame'),
    colorSum: rules.includes('colorSum'),
    secretRank: rules.includes('secretRank'),
    secretSum: rules.includes('secretSum'),
    minCellCount: 0,
    minClueCount: 0,
  };
}

/**
 * @param {string[]} all
 * @param {number} count
 * @returns {string[][]}
 */
function combinations(all, count) {
  const out = [];
  const walk = (start, picked) => {
    if (picked.length === count) {
      out.push(picked.slice());
      return;
    }
    for (let i = start; i < all.length; i++) {
      picked.push(all[i]);
      walk(i + 1, picked);
      picked.pop();
    }
  };
  walk(0, []);
  return out;
}

/**
 * @param {number} size
 * @param {string[]} rules
 * @param {'normal'|'jigsaw'|'none'} regionType
 * @param {number} seeds
 * @param {number} maxSteps
 */
function audit(size, rules, regionType, seeds, maxSteps) {
  const spec = makeSpec(size, rules, regionType);
  const rows = [];
  for (let seed = 1; seed <= seeds; seed++) rows.push(run(spec, seed, { maxSteps }));
  const ok = rows.filter((row) => row.planOk);
  const tiers = {};
  for (const row of ok) tiers[row.tier] = (tiers[row.tier] ?? 0) + 1;
  const p95 = rows
    .map((row) => row.ms)
    .sort((a, b) => a - b)
    .at(Math.max(0, Math.ceil(rows.length * 0.95) - 1));
  return { ok: ok.length, seeds, tiers, p95 };
}

const regionTypes = /** @type {const} */ (['normal', 'jigsaw', 'none']);
const rules4 = ['colorDiff', 'colorSame', 'colorSum', 'secretRank', 'secretSum'];
const rules6 = ['knight', 'colorDiff', 'colorSame', 'colorSum', 'secretRank', 'secretSum'];

const candidates = [];

for (const rules of combinations(rules4, 2)) {
  for (const region of regionTypes) {
    candidates.push({ size: 4, rules, region, seeds: 6, maxSteps: 40 });
  }
}
for (const rules of combinations(rules4, 3)) {
  for (const region of regionTypes) {
    candidates.push({ size: 4, rules, region, seeds: 5, maxSteps: 40 });
  }
}
for (const rules of combinations(rules6, 2)) {
  for (const region of regionTypes) {
    candidates.push({ size: 6, rules, region, seeds: 4, maxSteps: 40 });
  }
}
for (const rules of combinations(rules6, 3)) {
  if (rules.includes('colorSum') && rules.length > 2) {
    candidates.push({ size: 6, rules, region: 'normal', seeds: 2, maxSteps: 40 });
    continue;
  }
  for (const region of regionTypes) {
    candidates.push({ size: 6, rules, region, seeds: 3, maxSteps: 40 });
  }
}

const results = candidates.map((item) => ({
  ...item,
  ...audit(item.size, item.rules, item.region, item.seeds, item.maxSteps),
}));

for (const item of results) {
  if (item.ok === 0) continue;
  const high = (item.tiers[3] ?? 0) + (item.tiers[4] ?? 0);
  const label = `${item.size}x${item.size} ${item.rules.join('+')} / ${item.region}`;
  console.log(
    `${label} | plan ${item.ok}/${item.seeds} | tiers ${JSON.stringify(item.tiers)} | high ${high} | p95 ${item.p95.toFixed(0)}ms`,
  );
}

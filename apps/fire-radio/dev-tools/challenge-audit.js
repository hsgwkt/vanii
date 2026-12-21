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
 * @returns {string[][]}
 */
function pairs(all) {
  const out = [];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) out.push([all[i], all[j]]);
  }
  return out;
}

/**
 * @param {string[]} all
 * @returns {string[][]}
 */
function triples(all) {
  const out = [];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      for (let k = j + 1; k < all.length; k++) out.push([all[i], all[j], all[k]]);
    }
  }
  return out;
}

const regions = /** @type {const} */ (['normal', 'jigsaw', 'none']);
const rules4 = ['colorCell', 'colorDiff', 'colorSame', 'colorSum', 'secretRank', 'secretSum'];
const rules6 = ['knight', 'colorCell', 'colorDiff', 'colorSame', 'colorSum', 'secretRank', 'secretSum'];

const cases = [];
for (const rules of [...pairs(rules4), ...triples(rules4)]) {
  for (const region of regions) cases.push({ size: 4, rules, region, seeds: 6 });
}
for (const rules of [...pairs(rules6), ...triples(rules6)]) {
  if (!rules.includes('knight')) continue;
  for (const region of regions) {
    const seeds = rules.includes('colorSum') ? 3 : 5;
    cases.push({ size: 6, rules, region, seeds });
  }
}

for (const item of cases) {
  const spec = makeSpec(item.size, item.rules, item.region);
  const rows = [];
  for (let seed = 1; seed <= item.seeds; seed++) rows.push(run(spec, seed));
  const ok = rows.filter((row) => row.planOk);
  const tiers = {};
  for (const row of ok) tiers[row.tier] = (tiers[row.tier] ?? 0) + 1;
  console.log(`${item.size}|${item.region}|${item.rules.join('+')}|${ok.length}/${item.seeds}|${JSON.stringify(tiers)}`);
}

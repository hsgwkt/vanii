import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { analyzePuzzle } from '../engine/deduce.js';
import { generatePuzzle } from '../engine/generate.js';
import { AUX_MARKER, buildHintPlan, coarseHintText } from './hint-plan.js';

/**
 * @param {Partial<Spec>} [patch]
 * @returns {Spec}
 */
function spec(patch = {}) {
  return {
    size: 4,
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
 * @param {number} seed
 */
function plansFor(s, seed) {
  const puzzle = generatePuzzle(s, seed);
  const analysis = analyzePuzzle(s.size, puzzle.regions, s.knight, puzzle.start, puzzle.clues);
  const cells = puzzle.start.slice();
  const plans = [];
  for (const step of analysis.steps) {
    const plan = buildHintPlan(step, {
      size: s.size,
      regionType: s.regionType,
      regions: puzzle.regions,
      knight: s.knight,
      cells,
      clues: puzzle.clues,
    });
    if (plan == null) return { puzzle, plans, missing: step };
    plans.push(plan);
    cells[step.index] = step.digit;
  }
  return { puzzle, plans, missing: null };
}

/**
 * @param {Spec} s
 * @param {number} seed
 * @param {HintPlan['support']} support
 */
function findSupportPlan(s, seed, support) {
  const puzzle = generatePuzzle(s, seed);
  const analysis = analyzePuzzle(s.size, puzzle.regions, s.knight, puzzle.start, puzzle.clues);
  const cells = puzzle.start.slice();
  for (const step of analysis.steps) {
    const plan = buildHintPlan(step, {
      size: s.size,
      regionType: s.regionType,
      regions: puzzle.regions,
      knight: s.knight,
      cells,
      clues: puzzle.clues,
    });
    if (plan == null) return null;
    if (plan.support === support) return { plan, puzzle };
    cells[step.index] = step.digit;
  }
  return null;
}

describe('buildHintPlan', () => {
  it('explains every step of a 4×4 vanilla puzzle in 1 short line without 2×2', () => {
    const result = plansFor(spec(), 1);
    assert.equal(result.missing, null);
    assert.ok(result.plans.length > 0);
    for (const plan of result.plans) {
      assert.ok(plan.text.length > 0 && !plan.text.includes('\n'));
      assert.match(plan.text, /^((行|列|領域|行と列|行と領域|列と領域|行・列・領域)を見ると他に候補がない|(行|列|領域)を見るとここだけ)$/);
      assert.doesNotMatch(plan.text, /2×2|ため|この/);
      assert.deepEqual(plan.auxCells, []);
      assert.ok(plan.index >= 0 && plan.index < 16);
      assert.deepEqual(plan.usedClues, []);
      assert.equal(plan.tier, 1);
    }
  });

  it('explains a 6×6 knight hint', () => {
    const result = plansFor(spec({ size: 6, knight: true }), 2);
    assert.equal(result.missing, null);
    assert.ok(result.plans.some((plan) => plan.text === 'ナイトで絞られる'));
    for (const plan of result.plans) {
      assert.doesNotMatch(plan.text, /2×2/);
    }
  });

  it('explains a color-cell hint when color cell narrows candidates', () => {
    let found = false;
    for (let seed = 1; seed <= 20 && !found; seed++) {
      const result = plansFor(spec({ colorCell: true, minClueCount: 2 }), seed);
      if (result.plans.some((plan) => plan.text === '色マスで絞られる')) found = true;
    }
    assert.equal(found, true);
  });

  it('never uses 2×2 for 4×4 jigsaw regions', () => {
    /** @type {HintPlan[]} */
    let plans = [];
    for (let seed = 1; seed <= 20 && plans.length === 0; seed++) {
      plans = plansFor(spec({ regionType: 'jigsaw', secretSum: true }), seed).plans;
    }
    assert.ok(plans.length > 0);
    for (const plan of plans) {
      assert.doesNotMatch(plan.text, /2×2/);
    }
  });

  it('explains a blank quota hint without aux cells', () => {
    /** @type {HintPlan | null} */
    let found = null;
    for (let seed = 1; seed <= 30 && found == null; seed++) {
      const result = plansFor(spec({ size: 6 }), seed);
      found = result.plans.find((plan) => plan.support === 'blank') ?? null;
    }
    if (found == null) assert.fail('blank quota hint not found');
    assert.match(found.text, /^((行|列|領域)の)?空白数で絞られる$/);
    assert.deepEqual(found.auxCells, []);
  });

  it('names the clue concisely without aux cells', () => {
    /** @type {{ plan: HintPlan, puzzle: Puzzle } | null} */
    let found = null;
    for (let seed = 1; seed <= 20 && found == null; seed++) {
      const result = plansFor(spec({ secretSum: true }), seed);
      const plan = result.plans.find((item) => item.support === 'clue');
      if (plan) found = { plan, puzzle: result.puzzle };
    }
    if (found == null) assert.fail('clue hint not found');
    const { plan, puzzle } = found;
    assert.equal(plan.tier, 2);
    assert.equal(plan.text, '秘密和で絞られる');
    assert.deepEqual(plan.auxCells, []);
    assert.ok(plan.usedClues.length > 0);
    for (const index of plan.usedClues) {
      assert.ok(index >= 0 && index < puzzle.clues.length);
    }
  });

  it('marks supporting cells with AUX_MARKER for pointing/pair hints', () => {
    const found = findSupportPlan(spec({ regionType: 'jigsaw', secretSum: true }), 9, 'pattern');
    if (found == null) assert.fail('pattern hint not found');
    const { plan } = found;
    assert.equal(plan.tier, 3);
    assert.ok(plan.auxCells.length >= 2);
    assert.ok(plan.text.startsWith(AUX_MARKER));
    assert.match(plan.text, /(のどれかに[♠♥♦♣]が入るため|2つが.+と.+で埋まるため)$/);
  });

  it('explains a depth-1 assumption and marks another cell only when assumed elsewhere', () => {
    const found = findSupportPlan(spec({ colorSum: true }), 4, 'assumption');
    if (found == null) assert.fail('assumption hint not found');
    const { plan } = found;
    assert.equal(plan.tier, 4);
    assert.match(plan.text, /仮置きすると矛盾するため$/);
    if (plan.text.startsWith(AUX_MARKER)) {
      assert.equal(plan.auxCells.length, 1);
      assert.notEqual(plan.auxCells[0], plan.index);
    } else {
      assert.deepEqual(plan.auxCells, []);
    }
  });

  it('distinguishes same-cell and other-cell assumptions and supports blank assumption', () => {
    const baseContext = {
      size: 6,
      regionType: /** @type {RegionType} */ ('normal'),
      regions: null,
      knight: false,
      cells: Array(36).fill(-1),
      clues: [],
    };
    const sameCell = buildHintPlan(
      {
        index: 5,
        digit: 2,
        steps: 2,
        assumeDepth: 1,
        proof: [
          { rule: 'contradiction', index: 5, digit: 1, cost: 1, deps: [] },
          { rule: 'naked-single', index: 5, digit: 2, cost: 1, deps: [] },
        ],
      },
      baseContext,
    );
    assert.equal(sameCell?.text, '♠を仮置きすると矛盾するため');
    assert.deepEqual(sameCell?.auxCells, []);

    const otherCellBlank = buildHintPlan(
      {
        index: 5,
        digit: 2,
        steps: 2,
        assumeDepth: 1,
        proof: [
          { rule: 'contradiction', index: 12, digit: 0, cost: 1, deps: [] },
          { rule: 'hidden-single', index: 5, digit: 2, house: 'row', houseIndex: 0, cost: 1, deps: [] },
        ],
      },
      baseContext,
    );
    assert.equal(otherCellBlank?.text, `${AUX_MARKER}に空白を仮置きすると矛盾するため`);
    assert.deepEqual(otherCellBlank?.auxCells, [12]);
  });

  it('picks the minimal houses for a naked single', () => {
    const regions = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3];
    const makePlan = (/** @type {number[]} */ cells) =>
      buildHintPlan(
        {
          index: 0,
          digit: 4,
          steps: 1,
          assumeDepth: 0,
          proof: [{ rule: 'naked-single', index: 0, digit: 4, cost: 1, deps: [] }],
        },
        { size: 4, regionType: 'normal', regions, knight: false, cells, clues: [] },
      );

    // 同じ行に 1,2,3 が揃う → 行だけ
    assert.equal(makePlan([-1, 1, 2, 3, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1])?.text, '行を見ると他に候補がない');
    // 行に 1,2、列に 3 → 行と列
    assert.equal(makePlan([-1, 1, 2, -1, 3, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1])?.text, '行と列を見ると他に候補がない');
    // 行に 1、列に 2、領域に 3 → 行・列・領域
    assert.equal(makePlan([-1, -1, 1, -1, -1, 3, -1, -1, 2, -1, -1, -1, -1, -1, -1, -1])?.text, '行・列・領域を見ると他に候補がない');
  });

  it('still builds a concrete hint plan when a proof has multiple patterns', () => {
    const plan = buildHintPlan(
      {
        index: 0,
        digit: 4,
        steps: 3,
        assumeDepth: 0,
        proof: [
          { rule: 'pointing', digit: 3, cells: [4, 5], cost: 1, deps: [] },
          { rule: 'pair', cells: [1, 2], digits: [1, 2], cost: 1, deps: [] },
          { rule: 'naked-single', index: 0, digit: 4, cost: 1, deps: [] },
        ],
      },
      {
        size: 6,
        regionType: 'normal',
        regions: null,
        knight: false,
        cells: Array(36).fill(-1),
        clues: [],
      },
    );
    assert.equal(plan?.text, `${AUX_MARKER}2つが♠と♥で埋まるため`);
    assert.deepEqual(plan?.auxCells, [1, 2]);
  });

  it('uses the short sentence when the proof is not a placeable single', () => {
    /** @type {Deduction} */
    const hint = {
      index: 0,
      digit: 1,
      steps: 1,
      assumeDepth: 1,
      proof: [{ rule: 'assume', index: 0, digit: 1, cost: 1, deps: [] }],
    };
    assert.equal(
      buildHintPlan(hint, {
        size: 4,
        regionType: 'normal',
        regions: null,
        knight: false,
        cells: Array(16).fill(-1),
        clues: [],
      }),
      null,
    );
    assert.equal(coarseHintText(hint), '仮置きすると矛盾するため');
    assert.equal(coarseHintText({ ...hint, assumeDepth: 0, proof: [{ rule: 'pointing', cost: 1, deps: [] }] }), '候補の集まり方で絞られる');
    assert.equal(coarseHintText({ ...hint, assumeDepth: 0, proof: [{ rule: 'blank-quota', cost: 1, deps: [] }] }), '空白数で絞られる');
    assert.equal(coarseHintText({ ...hint, assumeDepth: 0, proof: [{ rule: 'clue-eliminate', cost: 1, deps: [] }] }), '手がかりで絞られる');
    assert.equal(
      coarseHintText({ ...hint, assumeDepth: 0, proof: [{ rule: 'hidden-single', cost: 1, deps: [] }] }),
      '行・列・領域で絞られる',
    );
    assert.equal(coarseHintText({ ...hint, assumeDepth: 0, proof: [{ rule: 'naked-single', cost: 1, deps: [] }] }), '他に候補がない');
  });
});

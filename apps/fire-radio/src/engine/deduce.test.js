import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapRange } from '../lib/array.js';
import { analyzePuzzle, nextDeduction } from './deduce.js';
import { generatePuzzle } from './generate.js';
import { stageList } from '../game/stages.js';
import { specAt } from '../game/start.js';

/**
 * @param {Partial<Spec>} [patch]
 * @returns {Spec}
 */
function spec4(patch = {}) {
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

const COMPLETE4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];

function regions4() {
  return mapRange(16, (index) => {
    const row = Math.floor(index / 4);
    const col = index % 4;
    return Math.floor(row / 2) * 2 + Math.floor(col / 2);
  });
}

function regions6() {
  return mapRange(36, (index) => {
    const row = Math.floor(index / 6);
    const col = index % 6;
    return Math.floor(row / 2) * 2 + Math.floor(col / 3);
  });
}

describe('nextDeduction', () => {
  it('finds a naked single in 1 step', () => {
    const cells = COMPLETE4.slice();
    cells[3] = -1;
    const d = nextDeduction(4, regions4(), false, cells, []);
    assert.ok(d);
    assert.equal(d.index, 3);
    assert.equal(d.digit, 4);
    assert.equal(d.steps, 1);
    assert.equal(d.assumeDepth, 0);
    assert.equal(d.proof[0].rule, 'naked-single');
  });

  it('prefers naked single over hidden single at the same step count', () => {
    // 2 は {1, 3} の2候補だが行0の隠れ単騎 (3)。6 は {1} の裸単騎。
    // index が大きい 6 の方が ruleWeight が軽いため優先される。
    const cells = [-1, -1, -1, 4, 3, 4, -1, 2, -1, -1, 4, 3, 4, 3, 2, 1];
    const d = nextDeduction(4, regions4(), false, cells, []);
    assert.ok(d);
    assert.equal(d.index, 6);
    assert.equal(d.digit, 1);
    assert.equal(d.steps, 1);
    assert.equal(d.proof[0].rule, 'naked-single');
  });

  it('finds hidden single when no naked single exists', () => {
    const spec = spec4({ regionType: 'jigsaw' });
    const puzzle = generatePuzzle(spec, 10);
    const d = nextDeduction(4, puzzle.regions, false, puzzle.start, puzzle.clues);
    assert.ok(d);
    assert.equal(d.index, 2);
    assert.equal(d.digit, puzzle.completed[2]);
    assert.equal(d.steps, 1);
    assert.equal(d.assumeDepth, 0);
    assert.equal(d.proof[0].rule, 'hidden-single');
  });

  it('does not add unrelated deductions to the proof step count', () => {
    const puzzle = generatePuzzle(spec4({ size: 6 }), 1);
    const cells = puzzle.completed.slice();
    const suitIdx = cells.findIndex((d) => d > 0);
    assert.ok(suitIdx >= 0);
    const row0 = Math.floor(suitIdx / 6);
    const otherRow = (row0 + 1) % 6;
    const blanks = [];
    for (let c = 0; c < 6; c++) {
      const idx = otherRow * 6 + c;
      if (cells[idx] === 0) blanks.push(idx);
    }
    const expectedSuit = cells[suitIdx];
    cells[suitIdx] = -1;
    cells[blanks[0]] = -1;
    cells[blanks[1]] = -1;

    const d = nextDeduction(6, puzzle.regions, false, cells, puzzle.clues);
    assert.ok(d);
    assert.equal(d.index, suitIdx);
    assert.equal(d.digit, expectedSuit);
    assert.equal(d.steps, 1);
  });

  it('deduces a suit through blank quota in 6×6', () => {
    const regions = [0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 4, 4, 4, 5, 5, 5];
    const start = [
      -1, -1, -1, 1, -1, 2, -1, -1, -1, -1, -1, -1, -1, 0, -1, -1, -1, -1, 2, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 0, -1, -1, -1, -1, -1,
      -1,
    ];
    const completed = [0, 3, 4, 1, 0, 2, 0, 2, 1, 3, 4, 0, 1, 0, 3, 2, 0, 4, 2, 4, 0, 0, 1, 3, 4, 1, 2, 0, 3, 0, 3, 0, 0, 4, 2, 1];
    const clues = /** @type {Clue[]} */ ([
      { kind: 'color-diff', idx1: 8, idx2: 14 },
      { kind: 'color-diff', idx1: 9, idx2: 10 },
      { kind: 'color-diff', idx1: 12, idx2: 18 },
      { kind: 'color-diff', idx1: 18, idx2: 19 },
      { kind: 'color-diff', idx1: 18, idx2: 24 },
      { kind: 'color-diff', idx1: 24, idx2: 30 },
      { kind: 'color-diff', idx1: 34, idx2: 35 },
    ]);
    const d = nextDeduction(6, regions, false, start, clues);
    assert.ok(d);
    assert.equal(d.digit, completed[d.index]);
    assert.equal(d.steps, 2);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['blank-quota', 'hidden-single'],
    );
  });

  it('deduces across color-diff clues', () => {
    const start = [-1, -1, -1, -1, -1, 4, -1, -1, -1, -1, -1, -1, -1, -1, -1, 2];
    const completed = [2, 1, 4, 3, 3, 4, 2, 1, 1, 2, 3, 4, 4, 3, 1, 2];
    const clues = /** @type {Clue[]} */ ([
      { kind: 'color-diff', idx1: 2, idx2: 3 },
      { kind: 'color-diff', idx1: 2, idx2: 6 },
      { kind: 'color-diff', idx1: 4, idx2: 8 },
      { kind: 'color-diff', idx1: 5, idx2: 6 },
    ]);
    const d = nextDeduction(4, regions4(), false, start, clues);
    assert.ok(d);
    assert.equal(d.digit, completed[d.index]);
    assert.equal(d.steps, 2);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['clue-eliminate', 'hidden-single'],
    );
  });

  it('propagates secret-sum rank patterns across clues', () => {
    const start = [1, -1, 2, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 3, -1];
    const completed = [1, 4, 2, 3, 3, 2, 1, 4, 2, 3, 4, 1, 4, 1, 3, 2];
    const clues = /** @type {Clue[]} */ ([
      { kind: 'secret-sum', idx1: 5, idx2: 6, sum: 7 },
      { kind: 'secret-sum', idx1: 10, idx2: 14, sum: 3 },
      { kind: 'secret-sum', idx1: 13, idx2: 14, sum: 5 },
    ]);
    const d = nextDeduction(4, regions4(), false, start, clues);
    assert.ok(d);
    assert.equal(d.digit, completed[d.index]);
    assert.equal(d.steps, 3);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['clue-eliminate', 'clue-eliminate', 'naked-single'],
    );
  });

  it('applies pointing deduction in jigsaw 6×6', () => {
    const regions = [5, 5, 4, 4, 3, 3, 5, 0, 0, 4, 3, 3, 5, 0, 0, 4, 4, 3, 5, 5, 0, 2, 4, 3, 1, 1, 0, 2, 2, 2, 1, 1, 1, 1, 2, 2];
    const start = [
      -1, -1, 4, -1, 1, -1, -1, -1, 2, -1, -1, -1, -1, -1, -1, 1, -1, -1, 4, -1, -1, -1, -1, -1, -1, -1, 3, -1, -1, 1, -1, -1, -1, -1, -1,
      -1,
    ];
    const completed = [0, 3, 4, 2, 1, 0, 1, 4, 2, 0, 0, 3, 2, 0, 0, 1, 3, 4, 4, 0, 1, 3, 0, 2, 0, 2, 3, 0, 4, 1, 3, 1, 0, 4, 2, 0];
    const d = nextDeduction(6, regions, false, start, []);
    assert.ok(d);
    assert.equal(d.digit, completed[d.index]);
    assert.equal(d.steps, 2);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['pointing', 'hidden-single'],
    );
  });

  it('applies naked pair deduction in 6×6', () => {
    const start = [
      -1, -1, -1, -1, -1, -1, 0, -1, -1, -1, -1, -1, 2, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 1, -1, 2, 4, 3, -1, -1, -1, -1, -1, -1,
      -1,
    ];
    const clues = /** @type {Clue[]} */ ([
      { kind: 'color-same', idx1: 2, idx2: 7 },
      { kind: 'color-same', idx1: 8, idx2: 15 },
      { kind: 'color-same', idx1: 10, idx2: 17 },
      { kind: 'color-same', idx1: 15, idx2: 22 },
      { kind: 'color-same', idx1: 19, idx2: 24 },
      { kind: 'color-same', idx1: 20, idx2: 27 },
    ]);
    const d = nextDeduction(6, regions6(), false, start, clues);
    assert.ok(d);
    assert.equal(d.index, 22);
    assert.equal(d.digit, 2);
    assert.equal(d.steps, 2);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['pair', 'naked-single'],
    );
  });

  it('applies naked pair deduction with clue chain in 6×6', () => {
    const start = [
      -1, -1, -1, -1, -1, 3, 0, -1, 3, 2, -1, -1, -1, -1, -1, 0, 3, -1, 3, -1, -1, -1, -1, -1, -1, -1, 2, 3, -1, -1, 1, 3, -1, -1, -1, -1,
    ];
    const clues = /** @type {Clue[]} */ ([
      { kind: 'color-same', idx1: 9, idx2: 16 },
      { kind: 'color-same', idx1: 13, idx2: 20 },
      { kind: 'color-same', idx1: 17, idx2: 22 },
      { kind: 'color-same', idx1: 26, idx2: 31 },
    ]);
    const d = nextDeduction(6, regions6(), false, start, clues);
    assert.ok(d);
    assert.equal(d.index, 12);
    assert.equal(d.digit, 2);
    assert.equal(d.steps, 5);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['clue-eliminate', 'pair', 'naked-single', 'blank-quota', 'naked-single'],
    );
  });

  it('applies hidden pair deduction in 6×6', () => {
    const start = [
      -1, -1, -1, -1, -1, 0, -1, -1, 4, 3, 0, 0, 0, 0, 2, 1, 4, 3, -1, -1, -1, -1, 2, 1, -1, -1, 1, 2, -1, 4, -1, -1, 0, 0, 1, 2,
    ];
    const d = nextDeduction(6, null, false, start, []);
    assert.ok(d);
    assert.equal(d.index, 3);
    assert.equal(d.digit, 4);
    assert.equal(d.steps, 2);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['pair', 'hidden-single'],
    );
  });

  it('deduces across color-same clues', () => {
    const start = [1, -1, -1, 3, -1, -1, -1, 1, 2, 1, 3, 4, -1, -1, 1, 2];
    const clues = /** @type {Clue[]} */ ([
      { kind: 'color-same', idx1: 2, idx2: 5 },
      { kind: 'color-same', idx1: 5, idx2: 10 },
      { kind: 'color-same', idx1: 9, idx2: 14 },
      { kind: 'color-same', idx1: 11, idx2: 14 },
    ]);
    const d = nextDeduction(4, regions4(), false, start, clues);
    assert.ok(d);
    assert.equal(d.index, 2);
    assert.equal(d.digit, 2);
    assert.equal(d.steps, 2);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['clue-eliminate', 'naked-single'],
    );
  });

  it('propagates secret-rank patterns across clues', () => {
    const start = [3, -1, -1, -1, 2, -1, 3, -1, 1, 2, 4, 3, 4, 3, -1, -1];
    const clues = /** @type {Clue[]} */ ([
      { kind: 'secret-rank', greater: 1, less: 5 },
      { kind: 'secret-rank', greater: 5, less: 9 },
      { kind: 'secret-rank', greater: 12, less: 8 },
      { kind: 'secret-rank', greater: 14, less: 15 },
    ]);
    const d = nextDeduction(4, regions4(), false, start, clues);
    assert.ok(d);
    assert.equal(d.index, 1);
    assert.equal(d.digit, 4);
    assert.equal(d.steps, 2);
    assert.deepEqual(
      d.proof.map((s) => s.rule),
      ['clue-eliminate', 'naked-single'],
    );
  });

  it('uses contradiction (assumption) when non-assumption rules cannot proceed', () => {
    const spec = spec4({ size: 6, colorSum: true });
    const puzzle = generatePuzzle(spec, 1);
    const d = nextDeduction(6, puzzle.regions, false, puzzle.start, puzzle.clues);
    assert.ok(d);
    assert.equal(d.digit, puzzle.completed[d.index]);
    assert.ok(d.assumeDepth >= 1);
    assert.ok(d.steps > 1);
  });

  it('uses nested assumption (depth 2) when depth 1 cannot proceed', () => {
    const start = [-1, -1, -1, -1, -1, -1, -1, -1, 1, -1, -1, -1, 2, -1, -1, -1];
    const clues = /** @type {Clue[]} */ ([
      { kind: 'color-sum', idx: 6, sum: 4 },
      { kind: 'color-sum', idx: 7, sum: 3 },
      { kind: 'color-sum', idx: 10, sum: 5 },
      { kind: 'color-sum', idx: 13, sum: 3 },
    ]);
    assert.equal(nextDeduction(4, regions4(), false, start, clues, { maxAssumeDepth: 1 }), null);
    const d = nextDeduction(4, regions4(), false, start, clues, { maxAssumeDepth: 2 });
    assert.ok(d);
    assert.equal(d.index, 5);
    assert.equal(d.digit, 2);
    assert.equal(d.assumeDepth, 2);
    assert.equal(d.steps, 25);
  });

  it('returns null when multiple solutions remain or board is inconsistent', () => {
    const swap = COMPLETE4.slice();
    swap[0] = -1;
    swap[1] = -1;
    swap[8] = -1;
    swap[9] = -1;
    assert.equal(nextDeduction(4, regions4(), false, swap, []), null);

    const broken = COMPLETE4.slice();
    broken[0] = 2;
    broken[3] = -1;
    assert.equal(nextDeduction(4, regions4(), false, broken, []), null);
  });
});

describe('analyzePuzzle', () => {
  it('solves puzzles across all stages and matches completed grids', () => {
    for (const stage of stageList) {
      const spec = specAt(stage, 1);
      const puzzle = generatePuzzle(spec, 1);
      const result = analyzePuzzle(spec.size, puzzle.regions, spec.knight, puzzle.start, puzzle.clues);
      assert.equal(result.solved, true, `failed to solve ${stage.key}`);
      for (const step of result.steps) {
        assert.equal(step.digit, puzzle.completed[step.index], `mismatch on ${stage.key} cell ${step.index}`);
      }
      assert.ok(result.totalSteps >= result.steps.length);
      assert.ok(result.maxSteps >= 1);
    }
  });

  it('computes maxSteps, totalSteps, and maxAssumeDepth accurately', () => {
    const puzzle = generatePuzzle(spec4({ colorSum: true }), 28);
    const result = analyzePuzzle(4, puzzle.regions, false, puzzle.start, puzzle.clues);
    assert.equal(result.solved, true);
    assert.equal(result.steps.length, 14);
    assert.equal(result.maxSteps, 25);
    assert.equal(result.totalSteps, 59);
    assert.equal(result.maxAssumeDepth, 2);
    assert.equal(
      result.totalSteps,
      result.steps.reduce((acc, s) => acc + s.steps, 0),
    );
    assert.equal(result.maxSteps, Math.max(...result.steps.map((s) => s.steps)));
    assert.equal(result.maxAssumeDepth, Math.max(...result.steps.map((s) => s.assumeDepth)));
  });

  it('records which clue produced each clue elimination', () => {
    const spec = spec4({ regionType: 'none', colorDiff: true });
    const puzzle = generatePuzzle(spec, 4);
    const result = analyzePuzzle(4, puzzle.regions, false, puzzle.start, puzzle.clues);
    const clueSteps = result.steps.flatMap((step) => step.proof).filter((step) => step.rule === 'clue-eliminate');
    assert.ok(clueSteps.length > 0);
    for (const step of clueSteps) {
      const clue = step.clue;
      if (clue == null) {
        assert.fail('clue elimination has no clue index');
        continue;
      }
      assert.ok(clue >= 0 && clue < puzzle.clues.length);
      assert.equal(puzzle.clues[clue].kind, 'color-diff');
    }
  });
});

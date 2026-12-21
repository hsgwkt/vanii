import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapRange } from '../lib/array.js';
import { clueSettled } from './clues/index.js';
import { generatePuzzle, generatePuzzleParts } from './generate.js';
import { isSolved } from './solver.js';
import { generateRegions } from './regions.js';
import { setRngSeed } from '../lib/random.js';

const COMPLETE = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];

function regions4() {
  return mapRange(16, (index) => {
    const row = Math.floor(index / 4);
    const col = index % 4;
    return Math.floor(row / 2) * 2 + Math.floor(col / 2);
  });
}

describe('solver', () => {
  it('accepts a filled 4×4 and rejects a cleared cell', () => {
    const regions = regions4();
    assert.equal(isSolved(4, regions, false, COMPLETE, []), true);
    const cells = COMPLETE.slice();
    cells[0] = -1;
    assert.equal(isSolved(4, regions, false, cells, []), false);
  });
});

const jigsaw4Patterns = [
  [0, 0, 0, 1, 0, 1, 1, 1, 2, 2, 2, 3, 2, 3, 3, 3],
  [0, 0, 0, 1, 0, 1, 1, 1, 2, 3, 3, 3, 2, 2, 2, 3],
  [0, 0, 0, 1, 0, 2, 1, 1, 2, 2, 1, 3, 2, 3, 3, 3],
  [0, 0, 0, 1, 2, 0, 1, 1, 2, 2, 3, 1, 2, 3, 3, 3],
  [0, 0, 0, 1, 2, 2, 0, 1, 2, 3, 1, 1, 2, 3, 3, 3],
];

/**
 * @param {number} kind
 * @param {number} row
 * @param {number} col
 */
function jigsaw4Place(kind, row, col) {
  const flipRow = 3 - row;
  const flipCol = 3 - col;
  switch (kind) {
    case 0:
      return [row, col];
    case 1:
      return [col, flipRow];
    case 2:
      return [flipRow, flipCol];
    case 3:
      return [flipCol, row];
    case 4:
      return [row, flipCol];
    case 5:
      return [flipRow, col];
    case 6:
      return [col, row];
    default:
      return [flipCol, flipRow];
  }
}

/**
 * @param {ArrayLike<number>} regions
 */
function jigsaw4Key(regions) {
  let best = /** @type {string | null} */ (null);
  for (let kind = 0; kind < 8; kind++) {
    const moved = Array(/** @type {number} */ (16));
    for (let index = 0; index < 16; index++) {
      const [row, col] = jigsaw4Place(kind, index >> 2, index & 3);
      moved[(row << 2) | col] = regions[index];
    }
    const labels = /** @type {Map<number, number>} */ (new Map());
    const key = moved
      .map((id) => {
        let label = labels.get(id);
        if (label === undefined) {
          label = labels.size;
          labels.set(id, label);
        }
        return label;
      })
      .join(',');
    if (best === null || key < best) best = key;
  }
  return best;
}

describe('generateRegions', () => {
  it('draws each solvable 4×4 jigsaw pattern', () => {
    const expected = new Set(jigsaw4Patterns.map((pattern) => jigsaw4Key(pattern)));
    setRngSeed(1);
    const seen = /** @type {Set<string | null>} */ (new Set());
    for (let i = 0; i < 200; i++) {
      const regions = generateRegions(4, 'jigsaw');
      assert.ok(regions);
      const counts = [0, 0, 0, 0];
      for (const region of regions) counts[region]++;
      assert.deepEqual(counts, [4, 4, 4, 4]);
      const key = jigsaw4Key(regions);
      assert.ok(expected.has(key));
      seen.add(key);
    }
    assert.equal(seen.size, expected.size);
  });
});

describe('generatePuzzle', () => {
  it('marks player cells with -1 and keeps givens in range', () => {
    const spec = /** @type {Spec} */ ({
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
    });
    const puzzle = generatePuzzle(spec, 1);
    assert.deepEqual(generatePuzzle(spec, 1), puzzle);
    assert.equal(puzzle.start.length, 16);
    assert.equal(puzzle.completed.length, 16);
    assert.ok(puzzle.regions);
    assert.equal(puzzle.regions.length, 16);
    assert.ok(puzzle.start.includes(-1));
    assert.equal(puzzle.completed.includes(-1), false);
    assert.equal(isSolved(4, puzzle.regions, false, puzzle.completed, puzzle.clues), true);
    for (let i = 0; i < puzzle.start.length; i++) {
      const digit = puzzle.start[i];
      assert.ok(digit >= -1 && digit <= 4);
      if (digit !== -1) assert.equal(digit, puzzle.completed[i]);
    }
  });
});

describe('generatePuzzleParts', () => {
  it('returns the same puzzle and the cells/clues it removed', () => {
    const spec = /** @type {Spec} */ ({
      size: 4,
      regionType: 'normal',
      knight: false,
      colorCell: false,
      colorDiff: false,
      colorSame: false,
      colorSum: false,
      secretRank: false,
      secretSum: true,
      minCellCount: 0,
      minClueCount: 0,
    });
    const parts = generatePuzzleParts(spec, 2);
    assert.deepEqual(parts.puzzle, generatePuzzle(spec, 2));
    for (const index of parts.removedCellIdxs) {
      assert.equal(parts.puzzle.start[index], -1);
      assert.ok(parts.puzzle.completed[index] > 0);
    }
    for (const clue of parts.removedClues) {
      assert.equal(parts.puzzle.clues.includes(clue), false);
    }
  });

  it('keeps the clue floor when one is requested', () => {
    const spec = /** @type {Spec} */ ({
      size: 4,
      regionType: 'normal',
      knight: false,
      colorCell: false,
      colorDiff: false,
      colorSame: false,
      colorSum: false,
      secretRank: false,
      secretSum: true,
      minCellCount: 0,
      minClueCount: 4,
    });
    const parts = generatePuzzleParts(spec, 2);
    assert.ok(parts.puzzle.clues.length >= 4);
    for (const clue of parts.removedClues) {
      assert.equal(parts.puzzle.clues.includes(clue), false);
    }
  });

  it('keeps only live clues and balances the kinds up to the clue floor', () => {
    const spec = /** @type {Spec} */ ({
      size: 4,
      regionType: 'normal',
      knight: false,
      colorCell: false,
      colorDiff: true,
      colorSame: true,
      colorSum: false,
      secretRank: false,
      secretSum: false,
      minCellCount: 0,
      minClueCount: 6,
    });
    const parts = generatePuzzleParts(spec, 1);
    assert.equal(parts.puzzle.clues.length, 6);
    for (const clue of parts.puzzle.clues) {
      assert.equal(clueSettled(clue, spec.size, parts.puzzle.start), false);
    }
    const diff = parts.puzzle.clues.filter((clue) => clue.kind === 'color-diff').length;
    const same = parts.puzzle.clues.filter((clue) => clue.kind === 'color-same').length;
    assert.ok(Math.abs(diff - same) <= 1, `${diff}/${same}`);
  });

  it('drops clues that became settled after givens were fixed', () => {
    const spec = /** @type {Spec} */ ({
      size: 4,
      regionType: 'normal',
      knight: false,
      colorCell: true,
      colorDiff: false,
      colorSame: false,
      colorSum: false,
      secretRank: false,
      secretSum: false,
      minCellCount: 8,
      minClueCount: 6,
    });
    const parts = generatePuzzleParts(spec, 1);
    assert.ok(parts.puzzle.clues.length >= spec.minClueCount);
    for (const clue of parts.puzzle.clues) {
      assert.equal(clueSettled(clue, spec.size, parts.puzzle.start), false);
    }
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CellTest } from './cell-test.js';
import { generatePuzzle } from './generate.js';
import { isUniqueSolution } from './solver.js';

/**
 * @param {Partial<Spec>} [patch]
 * @returns {Spec}
 */
function baseSpec(patch = {}) {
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
 * 開始盤から一意解か調べる。
 * @param {number} size
 * @param {boolean} knight
 * @param {Puzzle} puzzle
 * @param {number[]} start
 * @param {Clue[]} clues
 * @returns {boolean | null}
 */
function unique(size, knight, puzzle, start, clues) {
  /** @type {number[]} */
  const removed = [];
  for (let i = 0; i < start.length; i++) if (start[i] === -1) removed.push(i);
  const cellTest = new CellTest(size, puzzle.regions, knight, start);
  return isUniqueSolution(size, puzzle.regions, knight, puzzle.completed, removed, clues, cellTest);
}

describe('isUniqueSolution', () => {
  const spec4 = baseSpec({ colorCell: true });
  const puzzle4 = generatePuzzle(spec4, 1);

  it('accepts a unique 4×4 start', () => {
    assert.equal(unique(4, spec4.knight, puzzle4, puzzle4.start, puzzle4.clues), true);
  });

  it('rejects when the only clue is removed', () => {
    assert.equal(unique(4, spec4.knight, puzzle4, puzzle4.start, puzzle4.clues.slice(1)), false);
  });

  it('rejects when one more given is removed', () => {
    const start = puzzle4.start.slice();
    start[4] = -1;
    assert.equal(unique(4, spec4.knight, puzzle4, start, puzzle4.clues), false);
  });

  it('accepts a 6×6 start with blanks', () => {
    const spec6 = baseSpec({ size: 6 });
    const puzzle6 = generatePuzzle(spec6, 1);
    assert.equal(unique(6, spec6.knight, puzzle6, puzzle6.start, puzzle6.clues), true);
  });

  it('accepts a 6×6 secret-sum start', () => {
    const spec6 = baseSpec({ size: 6, secretSum: true });
    const puzzle = generatePuzzle(spec6, 1);
    assert.equal(unique(6, spec6.knight, puzzle, puzzle.start, puzzle.clues), true);
  });
});

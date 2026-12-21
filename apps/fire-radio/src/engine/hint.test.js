import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { candidates } from './board.js';
import { findHint } from './hint.js';
import { generatePuzzle } from './generate.js';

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

const COMPLETE = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];

function regions4() {
  const regions = [];
  for (let index = 0; index < 16; index++) {
    const row = Math.floor(index / 4);
    const col = index % 4;
    regions.push(Math.floor(row / 2) * 2 + Math.floor(col / 2));
  }
  return regions;
}

/**
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cells
 * @param {Clue[]} clues
 * @param {{ maxAssumeDepth?: number, maxSteps?: number }} [options]
 * @returns {number | null}
 */
function hintIndex(size, regions, knight, cells, clues, options) {
  return findHint(size, regions, knight, cells, clues, options)?.index ?? null;
}

describe('findHint', () => {
  it('points at a naked single', () => {
    const cells = COMPLETE.slice();
    cells[0] = -1;
    assert.equal(hintIndex(4, regions4(), false, cells, []), 0);
  });

  it('points at a hidden single', () => {
    const spec = baseSpec({ regionType: 'jigsaw' });
    const puzzle = generatePuzzle(spec, 10);
    assert.equal(hintIndex(4, puzzle.regions, false, puzzle.start, puzzle.clues), 2);
    assert.ok(candidates(4, puzzle.regions, false, puzzle.start, puzzle.clues, 2).length > 1);
  });

  it('skips a determined blank', () => {
    const spec = baseSpec({ size: 6, regionType: 'none' });
    const puzzle = generatePuzzle(spec, 1);
    const cells = puzzle.completed.slice();
    const blank = cells.findIndex((digit) => digit === 0);
    assert.ok(blank >= 0);
    cells[blank] = -1;
    assert.equal(hintIndex(6, puzzle.regions, false, cells, puzzle.clues), null);
  });

  it('returns null when only a pair remains', () => {
    const cells = COMPLETE.slice();
    cells[0] = -1;
    cells[1] = -1;
    cells[8] = -1;
    cells[9] = -1;
    assert.equal(hintIndex(4, regions4(), false, cells, []), null);
  });

  it('cuts off a hint above the step limit', () => {
    const cells = COMPLETE.slice();
    cells[0] = -1;
    assert.equal(hintIndex(4, regions4(), false, cells, [], { maxSteps: 0 }), null);
  });

  it('skips a proof past the default step budget and returns a suit when the cap is lifted', () => {
    const spec = baseSpec({ size: 6, colorSum: true });
    const puzzle = generatePuzzle(spec, 1);
    assert.equal(hintIndex(6, puzzle.regions, false, puzzle.start, puzzle.clues), null);
    const cell = hintIndex(6, puzzle.regions, false, puzzle.start, puzzle.clues, { maxSteps: Infinity });
    assert.ok(cell !== null);
    assert.ok(puzzle.completed[cell] > 0);
  });
});

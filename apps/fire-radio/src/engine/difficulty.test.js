import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { analyzePuzzle } from './deduce.js';
import { generatePuzzle } from './generate.js';

const spec = {
  size: 6,
  regionType: /** @type {const} */ ('normal'),
  knight: false,
  colorCell: false,
  colorDiff: false,
  colorSame: false,
  colorSum: true,
  secretRank: false,
  secretSum: false,
  minCellCount: 0,
  minClueCount: 0,
};

/**
 * @param {number} seed
 * @param {number} maxSteps
 */
function analyze(seed, maxSteps) {
  const puzzle = generatePuzzle(spec, seed);
  return analyzePuzzle(spec.size, puzzle.regions, spec.knight, puzzle.start, puzzle.clues, { maxSteps });
}

describe('analyzePuzzle maxSteps', () => {
  it('aborts when a move exceeds the limit', () => {
    const result = analyze(10, 50);
    assert.equal(result.aborted, true);
    assert.equal(result.solved, false);
    assert.ok(result.maxSteps > 50);
  });

  it('completes when every move is within the limit', () => {
    const result = analyze(1, 50);
    assert.equal(result.aborted, false);
    assert.equal(result.solved, true);
    assert.ok(result.maxSteps <= 50);
  });
});

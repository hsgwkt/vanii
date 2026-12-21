import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mapRange } from '../lib/array.js';
import { boardSolved, candidates, conflictMask, isWrong } from './board.js';

const COMPLETE = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1];

function empty() {
  return mapRange(16, () => -1);
}

describe('board', () => {
  it('marks a fixed blank on a color cell', () => {
    const cells = empty();
    cells[0] = 0;
    const clues = /** @satisfies {Clue[]} */ ([{ kind: 'color-cell', idx: 0, red: true }]);
    const mask = conflictMask(4, null, false, cells, clues);
    assert.equal(mask[0], true);
  });

  it('marks a repeated suit in a row', () => {
    const cells = empty();
    cells[0] = 1;
    cells[1] = 1;
    const mask = conflictMask(4, null, false, cells, []);
    assert.equal(mask[0], true);
    assert.equal(mask[1], true);
    assert.equal(mask[2], false);
  });

  it('rejects a digit already used in the row, a wrong color, and an impossible same-color count', () => {
    const cells = empty();
    cells[1] = 2;
    const clues = /** @satisfies {Clue[]} */ ([
      { kind: 'color-cell', idx: 0, red: false },
      { kind: 'color-sum', idx: 0, sum: 1 },
    ]);
    assert.deepEqual(candidates(4, null, false, cells, clues, 0), [1, 4]);
    const fixed = empty();
    fixed[5] = 0;
    assert.deepEqual(candidates(4, null, false, fixed, clues, 5), []);
  });

  it('marks a knight repeat and a broken secret cycle', () => {
    const knight = empty();
    knight[0] = 1;
    knight[9] = 1;
    const knightMask = conflictMask(4, null, true, knight, []);
    assert.equal(knightMask[0], true);
    assert.equal(knightMask[9], true);

    const secret = empty();
    secret[0] = 1;
    secret[1] = 2;
    const clues = /** @satisfies {Clue[]} */ ([
      { kind: 'secret-rank', greater: 0, less: 1 },
      { kind: 'secret-rank', greater: 1, less: 0 },
    ]);
    const mask = conflictMask(4, null, false, secret, clues);
    assert.equal(mask[0], true);
    assert.equal(mask[1], true);
  });

  it('accepts a completed board except an unfilled fixed blank', () => {
    const completed = [1, 2, 0, 3];
    assert.equal(boardSolved(completed, [1, 2, -1, 3]), true);
    assert.equal(boardSolved(completed, [1, 2, 0, 3]), true);
    assert.equal(boardSolved(completed, [1, -1, 0, 3]), false);
    assert.equal(boardSolved(completed, [1, 3, 0, 3]), false);
  });

  it('treats a filled cell off the completed grid as wrong', () => {
    const cells = COMPLETE.slice();
    cells[0] = 2;
    assert.equal(isWrong(cells, COMPLETE), true);
    cells[0] = -1;
    assert.equal(isWrong(cells, COMPLETE), false);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkClues } from './index.js';
import { checkSecretRankClue, createSecretRankClues } from './secret-rank.js';
import { checkSecretSumClue, createSecretSumClues } from './secret-sum.js';

const ranks = [0, 1, 2, 3, 4];

describe('secret clues', () => {
  it('places inequalities and sums only between two suits', () => {
    const cells = [1, 0, 2, 3];
    assert.deepEqual(createSecretRankClues(2, cells, ranks), [
      { kind: 'secret-rank', greater: 2, less: 0 },
      { kind: 'secret-rank', greater: 3, less: 2 },
    ]);
    assert.deepEqual(createSecretSumClues(2, cells, ranks), [
      { kind: 'secret-sum', idx1: 0, idx2: 2, sum: 3 },
      { kind: 'secret-sum', idx1: 2, idx2: 3, sum: 5 },
    ]);
  });

  it('treats a blank on an inequality as broken', () => {
    const patterns = [ranks.slice()];
    const clue = /** @type {SecretRankClue} */ ({ kind: 'secret-rank', greater: 0, less: 1 });
    assert.deepEqual(checkSecretRankClue(clue, [1, 0], patterns), [0, 1]);
    assert.equal(patterns.length, 0);
    assert.deepEqual(checkClues([clue], 2, [1, 0, -1, -1]), [0, 1]);
  });

  it('treats a blank on a secret sum as broken', () => {
    const patterns = [
      [0, 3, 1, 2, 4],
      [0, 1, 2, 3, 4],
    ];
    const clue = /** @type {SecretSumClue} */ ({ kind: 'secret-sum', idx1: 0, idx2: 1, sum: 3 });
    assert.deepEqual(checkSecretSumClue(clue, [0, 1], patterns), [0, 1]);
    assert.equal(patterns.length, 0);
    assert.deepEqual(checkClues([clue], 2, [0, 1, -1, -1]), [0, 1]);
  });

  it('keeps only rank assignments that can make the sum with suits', () => {
    const open = [ranks.slice(), [0, 3, 4, 2, 1]];
    const clue = /** @type {SecretSumClue} */ ({ kind: 'secret-sum', idx1: 0, idx2: 1, sum: 3 });
    assert.deepEqual(checkSecretSumClue(clue, [1, -1], open), []);
    assert.deepEqual(open, [ranks]);

    const bothOpen = [ranks.slice()];
    assert.deepEqual(checkSecretSumClue(clue, [-1, -1], bothOpen), []);
    assert.equal(bothOpen.length, 1);

    const placed = [ranks.slice(), [0, 4, 3, 2, 1]];
    assert.deepEqual(checkSecretSumClue(clue, [1, 2], placed), []);
    assert.deepEqual(placed, [ranks]);

    const miss = [ranks.slice()];
    assert.deepEqual(checkSecretSumClue(clue, [1, 3], miss), [0, 1]);
    assert.equal(miss.length, 0);
  });
});

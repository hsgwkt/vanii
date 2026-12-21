import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { playPhase } from './phase.js';

const puzzle = {
  regions: null,
  start: [],
  completed: [],
  clues: /** @type {Clue[]} */ ([]),
};

const live = { kind: /** @type {const} */ ('live'), puzzle };

describe('playPhase', () => {
  it('shows a failure before a board exists', () => {
    assert.equal(playPhase({ kind: 'failed' }, { review: true, solved: true }), 'failed');
  });

  it('stays on the skeleton until a puzzle exists', () => {
    assert.equal(playPhase({ kind: 'tuning' }, { review: true, solved: true }), 'tuning');
  });

  it('keeps a finished review off the clear recording path', () => {
    assert.equal(playPhase(live, { review: true, solved: true }), 'review');
    assert.equal(playPhase(live, { review: true, solved: false }), 'review');
  });

  it('plays until the board is solved and then clears', () => {
    assert.equal(playPhase(live, { review: false, solved: false }), 'play');
    assert.equal(playPhase(live, { review: false, solved: true }), 'clear');
  });
});

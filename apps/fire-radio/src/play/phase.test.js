import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { boardViewOf, playPhase } from './phase.js';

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

describe('boardViewOf', () => {
  it('waits for screenReady before showing anything', () => {
    assert.equal(boardViewOf(false, 'tuning'), 'none');
    assert.equal(boardViewOf(false, 'play'), 'none');
    assert.equal(boardViewOf(false, 'clear'), 'none');
  });

  it('shows the skeleton while tuning or failed', () => {
    assert.equal(boardViewOf(true, 'tuning'), 'tuning');
    assert.equal(boardViewOf(true, 'failed'), 'failed');
  });

  it('keeps the same board view across play, clear and review so the DOM is not replaced', () => {
    assert.equal(boardViewOf(true, 'play'), 'board');
    assert.equal(boardViewOf(true, 'clear'), boardViewOf(true, 'play'));
    assert.equal(boardViewOf(true, 'review'), boardViewOf(true, 'play'));
  });
});

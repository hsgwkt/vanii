import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { helpIdsFor, helpListIndex, helpListStart, helpPages, normalizeHelpUnlock, pendingHelp } from './help.js';

const fresh = ['about'];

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
 * @param {Partial<Spec>} [patch]
 * @param {{ assist?: boolean, memo?: boolean, unlock?: HelpId[] }} [flags]
 */
function stage(patch = {}, flags = {}) {
  return { spec: spec(patch), unlock: [], assist: true, memo: true, ...flags };
}

describe('pendingHelp', () => {
  it('opens only basic on the first tutorial', () => {
    assert.deepEqual(pendingHelp(stage({}, { assist: false, memo: false }), fresh), ['basic']);
  });

  it('adds assist on the second tutorial', () => {
    assert.deepEqual(pendingHelp(stage({}, { memo: false }), fresh), ['basic', 'assist']);
  });

  it('adds assist and memo on a normal stage', () => {
    assert.deepEqual(pendingHelp(stage(), fresh), ['basic', 'assist', 'memo']);
  });

  it('skips already unlocked pages', () => {
    assert.deepEqual(pendingHelp(stage({}, { memo: false }), ['about', 'basic']), ['assist']);
    assert.deepEqual(pendingHelp(stage(), ['about', 'basic']), ['assist', 'memo']);
    assert.deepEqual(pendingHelp(stage({ knight: true }, { assist: false, memo: false }), ['about', 'basic', 'knight']), []);
  });

  it('puts size6 after basic on a 6×6 board', () => {
    assert.deepEqual(pendingHelp(stage({ size: 6 }, { assist: false, memo: false }), fresh), ['basic', 'size6']);
    assert.deepEqual(pendingHelp(stage({ size: 6 }, { assist: false, memo: false }), ['about', 'basic']), ['size6']);
  });

  it('merges unlock ids into catalog order', () => {
    assert.deepEqual(pendingHelp(stage({ knight: true }, { assist: false, memo: false, unlock: ['memo'] }), ['about', 'basic']), [
      'memo',
      'knight',
    ]);
  });

  it('adds jigsaw and no-region pages from the spec', () => {
    assert.deepEqual(pendingHelp(stage({ regionType: 'jigsaw' }, { assist: false, memo: false }), ['about', 'basic']), ['jigsaw']);
    assert.deepEqual(pendingHelp(stage({ regionType: 'none' }, { assist: false, memo: false }), ['about', 'basic']), ['none']);
  });

  it('puts the secret page before the clue pages', () => {
    assert.deepEqual(pendingHelp(stage({ secretRank: true }, { assist: false, memo: false }), ['about', 'basic']), [
      'secret',
      'secret-rank',
    ]);
    assert.deepEqual(pendingHelp(stage({ secretSum: true }, { assist: false, memo: false }), ['about', 'basic']), ['secret', 'secret-sum']);
    assert.deepEqual(pendingHelp(stage({ secretRank: true, secretSum: true }, { assist: false, memo: false }), ['about', 'basic']), [
      'secret',
      'secret-sum',
      'secret-rank',
    ]);
    assert.deepEqual(helpIdsFor(spec({ secretRank: true, secretSum: true })).slice(-3), ['secret', 'secret-sum', 'secret-rank']);
  });

  it('merges color-diff and color-same into a single color-link page', () => {
    assert.deepEqual(pendingHelp(stage({ colorDiff: true }, { assist: false, memo: false }), ['about', 'basic']), ['color-link']);
    assert.deepEqual(pendingHelp(stage({ colorSame: true }, { assist: false, memo: false }), ['about', 'basic']), ['color-link']);
    assert.deepEqual(pendingHelp(stage({ colorDiff: true, colorSame: true }, { assist: false, memo: false }), ['about', 'basic']), [
      'color-link',
    ]);
    assert.deepEqual(helpIdsFor(spec({ colorDiff: true, colorSame: true })), ['basic', 'color-link']);
  });

  it('unlocks the challenge page at the end of the catalog', () => {
    assert.deepEqual(pendingHelp(stage({ secretRank: true }, { assist: false, memo: false, unlock: ['challenge'] }), ['about', 'basic']), [
      'secret',
      'secret-rank',
      'challenge',
    ]);
  });

  it('does not treat about or unknown ids as stage targets', () => {
    assert.deepEqual(pendingHelp(stage({}, { assist: false, memo: false, unlock: /** @type {HelpId[]} */ (['about', 'nope']) }), fresh), [
      'basic',
    ]);
  });

  it('has 15 pages including color-link and challenge without split link pages', () => {
    assert.equal(helpPages.length, 15);
    assert.ok(helpPages.some((page) => page.id === 'assist'));
    assert.ok(helpPages.some((page) => page.id === 'color-link'));
    assert.ok(helpPages.some((page) => page.id === 'challenge'));
    assert.equal(helpPages.at(-1)?.id, 'challenge');
    assert.equal(
      helpPages.some((page) => String(page.id) === 'tools'),
      false,
    );
    assert.equal(
      helpPages.some((page) => String(page.id) === 'color-diff' || String(page.id) === 'color-same'),
      false,
    );
  });

  it('defines a non-empty title for every page', () => {
    for (const page of helpPages) {
      assert.ok(page.title.length > 0, `${page.id} title`);
    }
  });
});

describe('stored help', () => {
  it('keeps a clean unlock list and drops unknown ids', () => {
    const kept = { ids: /** @type {HelpId[]} */ (['about', 'basic']) };
    assert.equal(normalizeHelpUnlock(kept), kept);
    assert.deepEqual(normalizeHelpUnlock({ ids: ['basic', 'nope'] }).ids, ['about', 'basic']);
    assert.deepEqual(normalizeHelpUnlock(null).ids, ['about']);
  });
});

describe('helpListStart', () => {
  /** @type {HelpId[]} */
  const unlocked = ['about', 'basic', 'size6', 'knight', 'secret', 'secret-rank'];

  it('starts the title screen on about', () => {
    assert.equal(helpListStart(null), 'about');
    assert.equal(helpListIndex(unlocked, null), 0);
  });

  it('prefers secret, then size6, then basic', () => {
    assert.equal(helpListStart(spec()), 'basic');
    assert.equal(helpListStart(spec({ knight: true })), 'basic');
    assert.equal(helpListStart(spec({ size: 6, knight: true })), 'size6');
    assert.equal(helpListStart(spec({ size: 6, secretSum: true })), 'secret');
    assert.equal(helpListStart(spec({ secretRank: true })), 'secret');
    assert.equal(helpListIndex(unlocked, spec({ size: 6 })), unlocked.indexOf('size6'));
    assert.equal(helpListIndex(/** @type {HelpId[]} */ (['about', 'basic']), spec({ size: 6 })), 0);
  });
});

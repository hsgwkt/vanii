import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { classifyHintSupport } from './hint-support.js';

const context = {
  clues: /** @type {Clue[]} */ ([{ kind: 'color-diff', idx1: 0, idx2: 1 }]),
};

/**
 * @param {ProofStep[]} proof
 * @returns {Deduction}
 */
function deduction(proof) {
  return { index: 0, digit: 1, steps: 1, assumeDepth: 0, proof };
}

describe('classifyHintSupport', () => {
  it('rejects a proof that does not end in a single', () => {
    const result = classifyHintSupport(deduction([{ rule: 'assume', index: 0, digit: 1, cost: 1, deps: [] }]), context);
    assert.equal(result.supported, false);
  });

  it('uses the strongest support in a compound proof', () => {
    const result = classifyHintSupport(
      deduction([
        { rule: 'pointing', cost: 1, deps: [] },
        { rule: 'clue-eliminate', clue: 0, cost: 1, deps: [] },
        { rule: 'naked-single', index: 0, digit: 1, cost: 1, deps: [] },
      ]),
      context,
    );
    assert.equal(result.supported, true);
    assert.equal(result.support, 'pattern');
    assert.equal(result.tier, 3);
    assert.equal(result.patternStep?.rule, 'pointing');
    assert.deepEqual(result.usedClues, [0]);
    assert.equal(result.contradictionStep, null);
  });

  it('rejects a clue step that does not point at a clue', () => {
    const result = classifyHintSupport(
      deduction([
        { rule: 'clue-eliminate', clue: 5, cost: 1, deps: [] },
        { rule: 'naked-single', index: 0, digit: 1, cost: 1, deps: [] },
      ]),
      context,
    );
    assert.equal(result.supported, false);
  });

  it('keeps the house of a blank quota step', () => {
    const result = classifyHintSupport(
      deduction([
        { rule: 'blank-quota', house: 'col', cost: 1, deps: [] },
        { rule: 'naked-single', index: 0, digit: 1, cost: 1, deps: [] },
      ]),
      context,
    );
    assert.equal(result.supported, true);
    assert.equal(result.support, 'blank');
    assert.equal(result.tier, 1);
    assert.equal(result.blankStep?.house, 'col');
  });

  it('counts multiple pattern steps and prefers pair or the latest same-kind pattern', () => {
    const mixed = classifyHintSupport(
      deduction([
        { rule: 'pair', cells: [1, 2], digits: [1, 2], cost: 1, deps: [] },
        { rule: 'pointing', digit: 3, cells: [4, 5], cost: 1, deps: [] },
        { rule: 'naked-single', index: 0, digit: 4, cost: 1, deps: [] },
      ]),
      context,
    );
    assert.equal(mixed.supported, true);
    assert.equal(mixed.support, 'pattern');
    assert.equal(mixed.patternCount, 2);
    assert.equal(mixed.patternStep?.rule, 'pair');

    const sameKind = classifyHintSupport(
      deduction([
        { rule: 'pointing', digit: 1, cells: [1, 2], cost: 1, deps: [] },
        { rule: 'pointing', digit: 3, cells: [4, 5], cost: 1, deps: [] },
        { rule: 'naked-single', index: 0, digit: 4, cost: 1, deps: [] },
      ]),
      context,
    );
    assert.equal(sameKind.supported, true);
    assert.equal(sameKind.patternCount, 2);
    assert.equal(sameKind.patternStep?.digit, 3);
  });
});

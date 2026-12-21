import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dropSave, emptySaves, normalizeSaves, resumeOf, saveOf, writeSave } from './save.js';

/**
 * @param {Partial<SaveRecord>} [patch]
 * @returns {SaveRecord}
 */
function record(patch = {}) {
  return {
    seed: 1,
    assisted: false,
    elapsedMs: 0,
    input: {
      cells: [-1, 1],
      notes: [
        [false, false, false, false],
        [false, false, false, false],
      ],
      secrets: [
        [true, true, true, true],
        [true, true, true, true],
        [true, true, true, true],
        [true, true, true, true],
      ],
      undos: [],
    },
    ...patch,
  };
}

describe('saves', () => {
  it('starts with no save', () => {
    const saves = emptySaves();
    assert.deepEqual(saves.stages, {});
    assert.equal(saveOf(saves, 'tutorial-1'), null);
    assert.equal(resumeOf(saves, 'tutorial-1', 1), null);
  });

  it('overwrites the save of the same stage', () => {
    const first = writeSave(emptySaves(), 'tutorial-1', record({ seed: 1 }));
    const second = writeSave(first, 'tutorial-1', record({ seed: 2, assisted: true }));

    const firstRecord = saveOf(first, 'tutorial-1');
    assert.ok(firstRecord != null);
    assert.equal(firstRecord.seed, 1);

    const secondRecord = saveOf(second, 'tutorial-1');
    assert.ok(secondRecord != null);
    assert.equal(secondRecord.seed, 2);
    assert.equal(secondRecord.assisted, true);
  });

  it('keeps the saves of other stages', () => {
    const both = writeSave(writeSave(emptySaves(), 'tutorial-1', record()), '4-normal-1', record({ seed: 5 }));
    assert.notEqual(saveOf(both, 'tutorial-1'), null);
    assert.equal(saveOf(both, '4-normal-1')?.seed, 5);
  });

  it('does not touch the original', () => {
    const saves = emptySaves();
    writeSave(saves, 'tutorial-1', record());
    assert.deepEqual(saves.stages, {});
  });
});

describe('dropping', () => {
  it('drops one stage and keeps the others', () => {
    const both = writeSave(writeSave(emptySaves(), 'tutorial-1', record()), '4-normal-1', record());
    const next = dropSave(both, 'tutorial-1');
    assert.equal(saveOf(next, 'tutorial-1'), null);
    assert.notEqual(saveOf(next, '4-normal-1'), null);
    assert.notEqual(next, both);
  });

  it('returns the same value when there is no save', () => {
    const saves = writeSave(emptySaves(), 'tutorial-1', record());
    assert.equal(dropSave(saves, '4-normal-1'), saves);
  });
});

describe('resuming', () => {
  it('uses only the save of the same seed', () => {
    const saves = writeSave(emptySaves(), 'tutorial-1', record({ seed: 7 }));
    assert.equal(resumeOf(saves, 'tutorial-1', 8), null);
    const resumed = resumeOf(saves, 'tutorial-1', 7);
    assert.ok(resumed != null);
    assert.equal(resumed.seed, 7);
  });

  it('does not resume another stage', () => {
    const saves = writeSave(emptySaves(), 'tutorial-1', record({ seed: 7 }));
    assert.equal(resumeOf(saves, '4-normal-1', 7), null);
  });
});

describe('stored saves', () => {
  it('keeps a stage map and replaces a missing one with no saves', () => {
    const kept = emptySaves();
    assert.equal(normalizeSaves(kept), kept);
    const repaired = normalizeSaves({ stages: null });
    assert.equal(saveOf(repaired, 'tutorial-1'), null);
    assert.equal(saveOf(writeSave(repaired, 'tutorial-1', record()), 'tutorial-1')?.seed, 1);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyHistory } from './history.js';
import { emptySaves, writeSave } from './save.js';
import { getStage, stageList } from './stages.js';
import { isDaily, offersAnother, playState, restartSeed, specAt, stageDeal } from './start.js';

const spec = getStage('tutorial-1').spec;

/**
 * @param {Partial<Stage>} [patch]
 * @returns {Stage}
 */
function stage(patch = {}) {
  return {
    key: 's',
    name: 'S',
    subtitle: '',
    area: 'tutorial',
    spec,
    unlock: [],
    profile: { minTier: 1, maxTier: 4, minUsedClues: 0, maxAttempts: 50, keepLiveClues: false },
    ...patch,
  };
}

/**
 * @param {number} seed
 * @returns {SaveRecord}
 */
function save(seed) {
  return {
    seed,
    assisted: false,
    elapsedMs: 0,
    input: {
      cells: [-1],
      notes: [[false, false, false, false]],
      secrets: [
        [true, true, true, true],
        [true, true, true, true],
        [true, true, true, true],
        [true, true, true, true],
      ],
      undos: [],
    },
  };
}

/**
 * @param {number} seed
 * @returns {HistoryEntry}
 */
function cleared(seed) {
  return {
    stage: 's',
    seed,
    playedAt: '2026-12-15T00:00:00.000Z',
    clearedAt: '2026-12-15T01:00:00.000Z',
    assisted: false,
    elapsedMs: 1000,
  };
}

describe('stage deal', () => {
  it('classifies every catalog stage the way its seed fields do', () => {
    for (const item of stageList) {
      const deal = stageDeal(item);
      if (item.seedFor != null) assert.equal(deal.kind, 'daily', item.key);
      else if (typeof item.seed === 'number') assert.equal(deal.kind, 'fixed', item.key);
      else assert.equal(deal.kind, 'fresh', item.key);
      assert.equal(offersAnother(item), item.seed == null && item.seedFor == null, item.key);
      assert.equal(isDaily(item), item.seedFor != null, item.key);
      const seed = item.seed ?? 1;
      const expected = item.specFor ? item.specFor(seed) : item.spec;
      assert.deepEqual(specAt(item, seed), expected, item.key);
    }
  });

  it('gives the tutorial a fresh seed like the rest of the course', () => {
    assert.equal(stageDeal(getStage('tutorial-1')).kind, 'fresh');
    assert.equal(stageDeal(getStage('4-normal-1')).kind, 'fresh');
    assert.equal(stageDeal(getStage('4-random')).kind, 'fresh');
    assert.equal(stageDeal(getStage('4-daily')).kind, 'daily');
    assert.equal(specAt(getStage('4-random'), 1).size, 4);
    assert.equal(specAt(getStage('6-random'), 1).size, 6);
  });
});

describe('play state', () => {
  it('resumes a save, including a daily save from today only', () => {
    const fixed = stage({ seed: 3 });
    const resumed = playState(fixed, writeSave(emptySaves(), 's', save(9)), emptyHistory(), 100);
    assert.equal(resumed.action, 'resume');
    assert.equal(resumed.seed, 9);
    assert.equal(resumed.previewSeed, 9);

    const daily = stage({ seedFor: () => 20, specFor: () => spec });
    const today = playState(daily, writeSave(emptySaves(), 's', save(20)), emptyHistory(), 100);
    assert.equal(today.action, 'resume');
    assert.equal(today.seed, 20);
    const stale = playState(daily, writeSave(emptySaves(), 's', save(19)), emptyHistory(), 100);
    assert.equal(stale.action, 'start');
    assert.equal(stale.seed, 20);
  });

  it('opens today\u2019s cleared daily and otherwise starts', () => {
    const daily = stage({ seedFor: () => 20, specFor: (seed) => ({ ...spec, size: seed }) });
    const history = { entries: [cleared(20)] };
    const review = playState(daily, emptySaves(), history, 100);
    assert.equal(review.action, 'review');
    assert.equal(review.seed, 20);
    assert.equal(review.todayClear?.seed, 20);

    const started = playState(daily, emptySaves(), emptyHistory(), 100);
    assert.equal(started.action, 'start');
    assert.equal(started.seed, 20);
    assert.equal(specAt(daily, started.seed).size, 20);
  });

  it('starts a fixed stage on its seed and a fresh stage on the given seed', () => {
    const fixed = playState(stage({ seed: 3 }), emptySaves(), emptyHistory(), 100);
    assert.deepEqual({ action: fixed.action, seed: fixed.seed }, { action: 'start', seed: 3 });
    const fresh = playState(stage(), emptySaves(), emptyHistory(), 100);
    assert.deepEqual({ action: fresh.action, seed: fresh.seed }, { action: 'start', seed: 100 });
  });

  it('draws a new seed on restart only for a fresh stage', () => {
    /** @type {number[]} */
    const draws = [];
    const next = () => {
      draws.push(1);
      return 50;
    };
    assert.equal(restartSeed(stage({ seed: 3 }), next), 3);
    assert.equal(restartSeed(stage({ seedFor: () => 20 }), next), 20);
    assert.equal(restartSeed(stage(), next), 50);
    assert.deepEqual(draws, [1]);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { allHelpIds, allStageProgress } from './debug.js';
import { helpPages } from './help.js';
import { completionLevel, emptyProgress, isAreaOpened, stageState } from './progress.js';
import { getStage, stageList, stageMap } from './stages.js';

describe('debug data', () => {
  it('makes every stage playable and opens every area', () => {
    const progress = allStageProgress();
    assert.equal(Object.keys(progress.stages).length, stageList.length);
    for (const stage of stageList) {
      const record = progress.stages[stage.key];
      assert.equal(record.played, true);
      assert.equal(record.clear, 'clean');
      assert.equal(record.clears, 1);
      assert.match(record.clearDate ?? '', /^\d{4}\.\d{2}\.\d{2}$/);
      assert.equal(record.bestMs, null);
      assert.equal(stageState(progress, stage), 'playable', stage.key);
    }
    for (const area of Object.keys(stageMap.areas)) {
      assert.equal(isAreaOpened(progress, area), true, area);
    }
    assert.equal(completionLevel(progress, stageList), 'clean');
    assert.equal(completionLevel(allStageProgress('assisted'), stageList), 'all');
  });

  it('returns the whole help catalog', () => {
    assert.deepEqual(
      allHelpIds,
      helpPages.map((page) => page.id),
    );
    assert.equal(allHelpIds.length, 15);
    assert.ok(allHelpIds.includes('assist'));
    assert.ok(allHelpIds.includes('memo'));
  });

  it('returns an empty progress for reset', () => {
    const progress = emptyProgress();
    assert.deepEqual(progress, { stages: {}, openedAreas: [], lastStage: null });
    assert.equal(stageState(progress, getStage('tutorial-1')), 'playable');
    assert.equal(stageState(progress, getStage('tutorial-2')), 'hidden');
    assert.equal(stageState(progress, getStage('tutorial-3')), 'hidden');
  });
});

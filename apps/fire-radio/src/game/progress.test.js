import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clearCount,
  completionLevel,
  formatDuration,
  formatIsoDate,
  formatStampDate,
  hasSize6Visible,
  hasStageTime,
  isAreaOpened,
  isAreaReached,
  isBestUpdate,
  mapStageState,
  markClear,
  markOf,
  markPlayed,
  meets,
  normalizeProgress,
  meetsAll,
  openArea,
  openedStageCount,
  recordOf,
  stageState,
} from './progress.js';
import { getStage, stageList, stageMap } from './stages.js';

/** @type {Progress} */
const empty = { stages: {}, openedAreas: [], lastStage: null };

/**
 * @param {Partial<Stage>} [patch]
 * @returns {Stage}
 */
function stage(patch = {}) {
  return {
    key: '4-normal-1',
    name: 'B1',
    subtitle: '晴天',
    area: 'vanilla',
    spec: {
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
    },
    unlock: [],
    profile: { minTier: 1, maxTier: 4, minUsedClues: 0, maxAttempts: 50, keepLiveClues: false },
    ...patch,
  };
}

describe('records', () => {
  it('starts with no record', () => {
    assert.deepEqual(recordOf(empty, '1-1'), { played: false, clear: null, clears: 0, clearDate: null, bestMs: null });
  });

  it('marks played and tracks lastStage without touching the original', () => {
    const next = markPlayed(empty, '1-1');
    assert.deepEqual(recordOf(next, '1-1'), { played: true, clear: null, clears: 0, clearDate: null, bestMs: null });
    assert.equal(next.lastStage, '1-1');
    assert.deepEqual(empty.stages, {});
    assert.equal(empty.lastStage, null);
    assert.equal(markPlayed(next, '1-1'), next);

    const second = markPlayed(next, '2-1');
    assert.equal(second.lastStage, '2-1');
    // すでに played のステージを再訪しても lastStage は更新される
    const back = markPlayed(second, '1-1');
    assert.equal(back.lastStage, '1-1');
  });

  it('tracks clear level, clear count, clear date (initial + clean promotion), and best time rules', () => {
    // 1回目: assisted クリア
    const a1 = markClear(empty, '1-1', true, { date: '2026.11.29', elapsedMs: 60000 });
    assert.deepEqual(recordOf(a1, '1-1'), {
      played: true,
      clear: 'assisted',
      clears: 1,
      clearDate: '2026.11.29',
      bestMs: 60000,
    });

    // 2回目: assisted で最速更新しても clearDate は初回のまま
    assert.equal(isBestUpdate(recordOf(a1, '1-1'), true, 45000), true);
    assert.equal(isBestUpdate(recordOf(a1, '1-1'), true, 70000), false);
    const a2 = markClear(a1, '1-1', true, { date: '2026.11.30', elapsedMs: 45000 });
    assert.deepEqual(recordOf(a2, '1-1'), {
      played: true,
      clear: 'assisted',
      clears: 2,
      clearDate: '2026.11.29',
      bestMs: 45000,
    });

    // 3回目: 初回 clean は昇格なので clearDate も上書きし、タイムも無条件置き換え
    assert.equal(isBestUpdate(recordOf(a2, '1-1'), false, 90000), true);
    const c1 = markClear(a2, '1-1', false, { date: '2026.12.01', elapsedMs: 90000 });
    assert.deepEqual(recordOf(c1, '1-1'), {
      played: true,
      clear: 'clean',
      clears: 3,
      clearDate: '2026.12.01',
      bestMs: 90000,
    });

    // 4回目: clean 後の assisted は clear も bestMs も clearDate も変えない（回数のみ増える）
    assert.equal(isBestUpdate(recordOf(c1, '1-1'), true, 10000), false);
    const afterAssist = markClear(c1, '1-1', true, { date: '2026.12.02', elapsedMs: 10000 });
    assert.deepEqual(recordOf(afterAssist, '1-1'), {
      played: true,
      clear: 'clean',
      clears: 4,
      clearDate: '2026.12.01',
      bestMs: 90000,
    });

    // 5回目: clean で最速更新しても clearDate は clean 初回のまま
    assert.equal(isBestUpdate(recordOf(afterAssist, '1-1'), false, 52000), true);
    const c2 = markClear(afterAssist, '1-1', false, { date: '2026.12.03', elapsedMs: 52000 });
    assert.equal(recordOf(c2, '1-1').bestMs, 52000);
    assert.equal(recordOf(c2, '1-1').clears, 5);
    assert.equal(recordOf(c2, '1-1').clearDate, '2026.12.01');
  });

  it('keeps clearDate unchanged when first cleared directly as clean', () => {
    const c1 = markClear(empty, '1-2', false, { date: '2026.11.29', elapsedMs: 60000 });
    assert.equal(recordOf(c1, '1-2').clearDate, '2026.11.29');

    const c2 = markClear(c1, '1-2', false, { date: '2026.12.01', elapsedMs: 30000 });
    assert.equal(recordOf(c2, '1-2').clearDate, '2026.11.29');
    assert.equal(recordOf(c2, '1-2').bestMs, 30000);
  });

  it('counts cleared stages', () => {
    const one = markClear(empty, '1-1', false);
    const two = markClear(one, '1-2', true);
    assert.equal(clearCount(empty), 0);
    assert.equal(clearCount(one), 1);
    assert.equal(clearCount(two), 2);
  });

  it('counts stages belonging to opened areas regardless of lock state', () => {
    const sample = [
      { area: 'tutorial' },
      { area: 'tutorial' },
      { area: 'tutorial' },
      { area: 'vanilla' },
      { area: 'vanilla' },
      { area: 'color' },
    ];
    assert.equal(openedStageCount(empty, sample), 0);
    const withTutorial = openArea(empty, 'tutorial');
    assert.equal(openedStageCount(withTutorial, sample), 3);
    const withVanilla = openArea(withTutorial, 'vanilla');
    assert.equal(openedStageCount(withVanilla, sample), 5);
  });

  it('keeps fields added to a record later', () => {
    const extra = /** @type {StageRecord & { hintCount: number }} */ ({
      played: false,
      clear: null,
      clears: 0,
      clearDate: null,
      bestMs: null,
      hintCount: 2,
    });
    const progress = /** @type {Progress} */ ({ stages: { '1-1': extra }, openedAreas: [], lastStage: null });
    const played =
      /** @type {{ stages: Record<string, StageRecord & { hintCount: number }>, openedAreas: string[], lastStage: string | null }} */ (
        markPlayed(progress, '1-1')
      );
    assert.equal(played.stages['1-1'].hintCount, 2);
    const cleared =
      /** @type {{ stages: Record<string, StageRecord & { hintCount: number }>, openedAreas: string[], lastStage: string | null }} */ (
        markClear(played, '1-1', true)
      );
    assert.equal(cleared.stages['1-1'].hintCount, 2);
    assert.equal(cleared.stages['1-1'].clear, 'assisted');
  });
});

describe('stage time and formatting', () => {
  it('disables time on tutorial and enables it from the start on every other area', () => {
    assert.equal(hasStageTime({ area: 'tutorial' }), false);
    assert.equal(hasStageTime({ area: 'vanilla' }), true);
    assert.equal(hasStageTime({ area: 'color' }), true);
    assert.equal(hasStageTime({ area: 'challenge' }), true);
  });

  it('formats stamp date and duration', () => {
    assert.equal(formatStampDate(new Date(2026, 10, 9)), '2026.11.09');
    assert.equal(formatDuration(0), '00:00');
    assert.equal(formatDuration(84900), '01:24');
    assert.equal(formatDuration(3665000), '1:01:05');
  });
});

describe('stored progress', () => {
  it('keeps a complete progress document and repairs a missing stage map without dropping opened areas', () => {
    const kept = {
      stages: {
        a: { played: true, clear: /** @type {const} */ ('clean'), clears: 1, clearDate: '2026.12.15', bestMs: 1000 },
      },
      openedAreas: ['vanilla'],
      lastStage: 'a',
    };
    assert.equal(normalizeProgress(kept), kept);
    assert.equal(clearCount(kept), 1);

    const repaired = normalizeProgress({ stages: null, openedAreas: ['vanilla'], lastStage: 'a' });
    assert.equal(clearCount(repaired), 0);
    assert.deepEqual(repaired.openedAreas, ['vanilla']);
    assert.equal(repaired.lastStage, 'a');
    assert.equal(recordOf(repaired, 'a').played, false);
  });
});

describe('conditions', () => {
  const clearedOne = markClear(markPlayed(empty, '1-1'), '1-1', false);

  it('reads played, cleared, clean and total clears', () => {
    assert.equal(meets(empty, { played: '1-1' }), false);
    assert.equal(meets(clearedOne, { played: '1-1' }), true);
    assert.equal(meets(clearedOne, { cleared: '1-1' }), true);
    assert.equal(meets(clearedOne, { clean: '1-1' }), true);
    assert.equal(meets(markClear(empty, '1-1', true), { clean: '1-1' }), false);
    assert.equal(meets(clearedOne, { clears: 1 }), true);
    assert.equal(meets(clearedOne, { clears: 2 }), false);
  });

  it('treats missing conditions as met, and combines by AND', () => {
    assert.equal(meetsAll(empty, undefined), true);
    assert.equal(meetsAll(empty, []), true);
    assert.equal(meetsAll(clearedOne, [{ played: '1-1' }, { cleared: '1-1' }]), true);
    assert.equal(meetsAll(clearedOne, [{ played: '1-1' }, { cleared: '1-2' }]), false);
  });
});

describe('visibility and marks', () => {
  it('goes hidden, playable', () => {
    const target = stage({ requires: [{ cleared: '1-1' }] });
    assert.equal(stageState(empty, target), 'hidden');

    const opened = markClear(empty, '1-1', false);
    assert.equal(stageState(opened, target), 'playable');
  });

  it('marks new, played, assisted and clean', () => {
    assert.equal(markOf(empty, '1-1'), 'new');
    assert.equal(markOf(markPlayed(empty, '1-1'), '1-1'), null);
    assert.equal(markOf(markClear(empty, '1-1', true), '1-1'), 'assisted');
    assert.equal(markOf(markClear(empty, '1-1', false), '1-1'), 'clean');
  });

  it('tracks area reach, area open, mapStageState, and 6x6 visibility', () => {
    // 初期は tutorial も未展開で、入口 tutorial-1 のみ電波塔シグナルになる
    assert.equal(isAreaReached(empty, stageList, 'tutorial'), true);
    assert.equal(isAreaOpened(empty, 'tutorial'), false);
    assert.equal(isAreaOpened(empty, 'vanilla'), false);
    assert.equal(mapStageState(empty, getStage('tutorial-1'), stageList, stageMap.areas.tutorial), 'signal');
    assert.equal(mapStageState(empty, getStage('tutorial-2'), stageList, stageMap.areas.tutorial), 'hidden');
    assert.equal(mapStageState(empty, getStage('tutorial-3'), stageList, stageMap.areas.tutorial), 'hidden');
    assert.equal(mapStageState(empty, getStage('4-normal-1'), stageList, stageMap.areas.vanilla), 'hidden');

    // openArea で tutorial 全マスが展開（tutorial-1=playable, tutorial-2/tutorial-3=locked）
    const openedTut = openArea(empty, 'tutorial');
    assert.equal(isAreaOpened(openedTut, 'tutorial'), true);
    assert.equal(mapStageState(openedTut, getStage('tutorial-1'), stageList, stageMap.areas.tutorial), 'playable');
    assert.equal(mapStageState(openedTut, getStage('tutorial-2'), stageList, stageMap.areas.tutorial), 'locked');
    assert.equal(mapStageState(openedTut, getStage('tutorial-3'), stageList, stageMap.areas.tutorial), 'locked');

    // tutorial-3 クリアで vanilla に到達し、入口 4-normal-1 のみ電波塔シグナルになる
    const afterA3 = markClear(markClear(markClear(openedTut, 'tutorial-1', false), 'tutorial-2', false), 'tutorial-3', false);
    assert.equal(isAreaReached(afterA3, stageList, 'vanilla'), true);
    assert.equal(isAreaOpened(afterA3, 'vanilla'), false);
    assert.equal(mapStageState(afterA3, getStage('4-normal-1'), stageList, stageMap.areas.vanilla), 'signal');
    assert.equal(mapStageState(afterA3, getStage('4-jigsaw-1'), stageList, stageMap.areas.vanilla), 'hidden');

    // openArea で vanilla 全マスが展開（4-normal-1=playable、残りは locked）
    const opened = openArea(afterA3, 'vanilla');
    assert.equal(openArea(opened, 'vanilla'), opened);
    assert.equal(isAreaOpened(opened, 'vanilla'), true);
    assert.equal(mapStageState(opened, getStage('4-normal-1'), stageList, stageMap.areas.vanilla), 'playable');
    assert.equal(mapStageState(opened, getStage('4-noregion-3'), stageList, stageMap.areas.vanilla), 'locked');
    assert.equal(hasSize6Visible(opened, stageList), false);

    // 6x6 エリアを展開すると 4x4/6x6 表記が解禁される
    const opened6 = openArea(opened, 'vanilla6');
    assert.equal(hasSize6Visible(opened6, stageList), true);
  });

  it('formats ISO date string to YYYY.MM.DD', () => {
    assert.match(formatIsoDate('2026-11-29T08:00:00.000Z'), /^\d{4}\.\d{2}\.\d{2}$/);
  });

  it('classifies overall completion as none, all, or clean', () => {
    const sample = [stage({ key: '1-1' }), stage({ key: '1-2' })];
    assert.equal(completionLevel(empty, []), 'none');
    assert.equal(completionLevel(empty, sample), 'none');

    const oneClean = markClear(empty, '1-1', false);
    assert.equal(completionLevel(oneClean, sample), 'none');

    const allWithAssist = markClear(oneClean, '1-2', true);
    assert.equal(completionLevel(allWithAssist, sample), 'all');

    const allClean = markClear(allWithAssist, '1-2', false);
    assert.equal(completionLevel(allClean, sample), 'clean');
  });
});

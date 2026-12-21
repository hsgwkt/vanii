import { helpPages } from './help.js';
import { formatStampDate } from './progress.js';
import { stageList, stageMap } from './stages.js';

/** @type {HelpId[]} */
export const allHelpIds = helpPages.map((page) => page.id);

/**
 * 全ステージをクリア済みにする。表示と解放の確認用。
 * @param {ClearLevel} [level]
 * @returns {Progress}
 */
export function allStageProgress(level = 'clean') {
  /** @type {Record<string, StageRecord>} */
  const stages = {};
  const today = formatStampDate();
  for (const stage of stageList) {
    stages[stage.key] = { played: true, clear: level, clears: 1, clearDate: today, bestMs: null };
  }
  return { stages, openedAreas: Object.keys(stageMap.areas), lastStage: null };
}

/**
 * 進捗を空に戻す。
 * @returns {Progress}
 */
export function emptyProgress() {
  return { stages: {}, openedAreas: [], lastStage: null };
}

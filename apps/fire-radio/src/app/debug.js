import { allHelpIds, allStageProgress, emptyProgress } from '../game/debug.js';
import { emptyHistory } from '../game/history.js';
import { emptySaves } from '../game/save.js';
import { helpUnlocked, history, progress, saves, settings } from './model.js';

const defaultSettings = /** @type {Settings} */ ({ support: 'normal', sound: 100, bgm: 100 });

/**
 * 全ステージ・全ヘルプを開放して再読み込みする。途中経過の保存も消す。
 * level に 'assisted' を渡すと全ステージクリア（非完全クリア）の確認ができる。
 * @param {ClearLevel} [level]
 */
export function unlockAll(level = 'clean') {
  progress.set(allStageProgress(level));
  helpUnlocked.set({ ids: allHelpIds });
  saves.set(emptySaves());
  console.info(`[fire-radio] unlocked all stages (${level}) and help`);
  reload();
}

/**
 * 進捗・ヘルプ・設定・途中経過の保存を初期状態に戻して再読み込みする。
 */
export function resetAll() {
  progress.set(emptyProgress());
  helpUnlocked.set({ ids: /** @type {HelpId[]} */ (['about']) });
  saves.set(emptySaves());
  history.set(emptyHistory());
  settings.set(defaultSettings);
  console.info('[fire-radio] reset progress, help, settings, saves, and history');
  reload();
}

function reload() {
  if (typeof location !== 'undefined') location.reload();
}

/**
 * ブラウザのコンソールから使うデバッグ入口を生やす。
 */
export function installDebug() {
  if (typeof window === 'undefined') return;
  /** @type {any} */ (window).__fireRadioDebug = { unlockAll, resetAll };
  console.info('[fire-radio] debug: __fireRadioDebug.unlockAll() / resetAll()');
}

/** @import { HistoryStateSignal } from "elii" */

import { historyStateSignal, localStorageSignal, state } from 'elii';
import { emptyProgress } from '../game/debug.js';
import { normalizeHelpUnlock } from '../game/help.js';
import { emptyHistory, normalizeHistory } from '../game/history.js';
import { normalizeProgress } from '../game/progress.js';
import { emptySaves, normalizeSaves } from '../game/save.js';

/** @type {HistoryStateSignal<RouteState>} */
export const route = historyStateSignal({ screen: 'title', stage: '', seed: 0, review: null });
// 起動時は必ず false。最初の入力（音の解禁の試行）を受けて ActivateOverlay が true にする
export const activated = state(false);
export const helpUnlocked = localStorageSignal('fire-radio.help', { ids: /** @type {HelpId[]} */ (['about']) });
export const progress = localStorageSignal('fire-radio.progress', emptyProgress());
export const saves = localStorageSignal('fire-radio.saves', emptySaves());
export const history = localStorageSignal('fire-radio.history', emptyHistory());
export const settings = localStorageSignal('fire-radio.settings', /** @type {Settings} */ ({ support: 'normal', sound: 100, bgm: 100 }));

/**
 * 保存の形が型と違うときだけ書き戻す。
 * @template T
 * @param {{ get: () => T, set: (value: T) => void }} signal
 * @param {(value: unknown) => T} normalize
 */
function keepStored(signal, normalize) {
  const current = signal.get();
  const next = normalize(current);
  if (next !== current) signal.set(next);
}

keepStored(helpUnlocked, normalizeHelpUnlock);
keepStored(progress, normalizeProgress);
keepStored(saves, normalizeSaves);
keepStored(history, normalizeHistory);

/**
 * @param {'title' | 'play'} screen
 * @param {string} [stage]
 * @param {number} [seed]
 * @param {PlayReview | null} [review]
 */
export function goto(screen, stage, seed, review = null) {
  const state = route.get();
  if (state.screen === screen) return;

  route.push({
    screen,
    stage: stage ?? state.stage,
    seed: seed ?? state.seed,
    review: screen === 'play' ? review : null,
  });
}

/**
 * 同じプレイ画面のまま別シードでもう一問始めるときに使う。history を増やさず差し替える。
 * @param {string} stage
 * @param {number} seed
 */
export function replayStage(stage, seed) {
  route.replace({ screen: 'play', stage, seed, review: null });
}

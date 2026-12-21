import { findClearedEntry } from './history.js';
import { saveOf } from './save.js';

/**
 * ステージの出題はどれか一つ。固定シード、開始のたびに新しいシード、その日のデイリー。
 * 画面が seed / seedFor / specFor を読むのはこのファイルだけ。
 *
 * @param {Stage} stage
 * @returns {StageDeal}
 */
export function stageDeal(stage) {
  const specAt = stage.specFor ?? (() => stage.spec);
  if (stage.seedFor != null) return { kind: 'daily', today: stage.seedFor, specAt };
  if (typeof stage.seed === 'number') return { kind: 'fixed', seed: stage.seed, spec: stage.spec };
  return { kind: 'fresh', specAt };
}

/**
 * @param {Stage} stage
 * @returns {boolean}
 */
export function isDaily(stage) {
  return stageDeal(stage).kind === 'daily';
}

/**
 * もう一問を出せるか。固定シードとデイリーは同じ問題に戻る。
 *
 * @param {Stage} stage
 * @returns {boolean}
 */
export function offersAnother(stage) {
  return stageDeal(stage).kind === 'fresh';
}

/**
 * @param {Stage} stage
 * @param {number} seed
 * @returns {Spec}
 */
export function specAt(stage, seed) {
  const deal = stageDeal(stage);
  return deal.kind === 'fixed' ? deal.spec : deal.specAt(seed);
}

/**
 * はじめから。保存は呼び側が捨てる。新しいシードが要るときだけ nextFresh を呼ぶ。
 *
 * @param {Stage} stage
 * @param {() => number} nextFresh
 * @returns {number}
 */
export function restartSeed(stage, nextFresh) {
  const deal = stageDeal(stage);
  if (deal.kind === 'daily') return deal.today();
  if (deal.kind === 'fixed') return deal.seed;
  return nextFresh();
}

/**
 * PLAY と 2 度押しの振り分け。保存が当日分なら再開、当日クリア済みなら結果、それ以外は開始。
 *
 * @param {Stage} stage
 * @param {Saves} saves
 * @param {PlayHistory} history
 * @param {number} freshSeed
 * @returns {PlayChoice}
 */
export function playState(stage, saves, history, freshSeed) {
  const deal = stageDeal(stage);
  const today = deal.kind === 'daily' ? deal.today() : null;
  const raw = saveOf(saves, stage.key);
  const saved = raw != null && (today == null || raw.seed === today) ? raw : null;
  const todayClear = today == null ? null : findClearedEntry(history, stage.key, today);
  const openSeed = today ?? (deal.kind === 'fixed' ? deal.seed : freshSeed);
  if (saved != null) {
    return { action: 'resume', seed: saved.seed, saved, todayClear, previewSeed: saved.seed };
  }
  if (todayClear != null) {
    return { action: 'review', seed: todayClear.seed, saved: null, todayClear, previewSeed: todayClear.seed };
  }
  return { action: 'start', seed: openSeed, saved: null, todayClear: null, previewSeed: openSeed };
}

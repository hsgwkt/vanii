/** @import { ToSignal, ToSignals, ToValue } from "./types.js" */
import { isSignal, state } from './signal.js';

/**
 * 値または Signal を Signal に揃える。既に Signal ならそのまま返す。
 *
 * @template T
 * @param {T} value
 * @returns {ToSignal<T>}
 */
export function toSignal(value) {
  return /** @type {ToSignal<T>} */ (isSignal(value) ? value : state(value));
}

/**
 * props の各値を Signal に揃えた新しいオブジェクトを返す。
 * 既に Signal の値はそのまま、それ以外は `toSignal` で state にする。
 *
 * @template {object} T
 * @param {T} props
 * @returns {ToSignals<T>}
 */
export function toSignals(props) {
  /** @type {Record<string, unknown>} */
  const result = {};
  for (const [key, value] of Object.entries(props)) {
    result[key] = toSignal(value);
  }
  return /** @type {ToSignals<T>} */ (result);
}

/**
 * Signal なら値を取り出し、そうでなければそのまま返す。
 * effect / computed の中では `.get()` と同じように依存を集める。
 *
 * @template T
 * @param {T} value
 * @returns {ToValue<T>}
 */
export function toValue(value) {
  return /** @type {ToValue<T>} */ (isSignal(value) ? value.get() : value);
}

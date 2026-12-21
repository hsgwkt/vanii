/** @import { Signal } from "signals" */
/**
 * @template T
 * @typedef {(item: T, index: number) => unknown} EachKeyFn
 */
/**
 * @template T
 * @template R
 * @typedef {(item: Signal<T>, index: Signal<number>) => R} EachMapFn
 */
/**
 * @template T
 * @template R
 * @typedef {object} Entry
 * @property {Signal<T>} item
 * @property {Signal<number>} index
 * @property {() => Signal<R>} row
 * @property {Signal<R>} result
 */
/**
 * @template T
 * @template R
 * @typedef {[EachMapFn<T, R>] | [EachKeyFn<T>, EachMapFn<T, R>]} EachArgs
 */
import { cleanup, computed, onCleanup, scope, state, untrack } from 'signals';

/**
 * @template T
 * @param {T} item
 * @param {number} index
 * @returns {unknown}
 */
function defaultKey(item, index) {
  return item !== null && typeof item === 'object' ? item : index;
}

/**
 * @template T
 * @template R
 * @overload
 * @param {Signal<T[]>} list
 * @param {EachMapFn<T, R>} map
 * @returns {Signal<R[]>}
 */
/**
 * @template T
 * @template R
 * @overload
 * @param {Signal<T[]>} list
 * @param {EachKeyFn<T>} key
 * @param {EachMapFn<T, R>} map
 * @returns {Signal<R[]>}
 */
/**
 * @template T
 * @template R
 * @param {Signal<T[]>} list
 * @param {...(EachKeyFn<T> | EachMapFn<T, R>)} args
 * @returns {Signal<R[]>}
 */
export function each(list, ...args) {
  const keyOf = args.length === 1 ? defaultKey : /** @type {EachKeyFn<T>} */ (args[0]);
  const map = args.length === 1 ? /** @type {EachMapFn<T, R>} */ (args[0]) : /** @type {EachMapFn<T, R>} */ (args[1]);
  const cache = /** @type {Map<unknown, Entry<T, R>>} */ (new Map());

  onCleanup(() => {
    for (const entry of cache.values()) cleanup(entry.row);
    cache.clear();
  });

  return computed(() => {
    const items = list.get();
    const seen = /** @type {Set<unknown>} */ (new Set());

    const results = items.map((rawItem, rawIndex) => {
      const key = untrack(() => keyOf(rawItem, rawIndex));

      if (seen.has(key)) throw new Error(`each: duplicate key ${String(key)}`);
      seen.add(key);

      const found = cache.get(key);
      if (found) {
        found.item.set(rawItem);
        found.index.set(rawIndex);
        return found.result;
      }

      const item = state(rawItem);
      const index = state(rawIndex);
      const row = scope(() => computed(() => map(item, index)));
      const created = { item, index, row, result: row() };
      cache.set(key, created);
      return created.result;
    });

    for (const [key, entry] of cache) {
      if (!seen.has(key)) {
        cleanup(entry.row);
        cache.delete(key);
      }
    }

    return results.map((result) => result.get());
  });
}

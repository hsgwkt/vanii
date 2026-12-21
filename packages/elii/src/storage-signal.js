/** @import { Signal, SignalOptions } from "signals" */
/** @import { HistoryStateSignal } from "./types.js" */
import { effect, state } from 'signals';
import { isPlainObject } from './utils.js';

/**
 * @template {Record<string, any>} T
 * @param {T} initial
 * @param {unknown} source
 * @returns {T}
 */
function mergeIntoInitial(initial, source) {
  const value = structuredClone(initial);
  return isPlainObject(source) ? Object.assign(value, source) : value;
}

/**
 * @param {Storage} storage
 * @param {string} key
 * @returns {unknown}
 */
function readStorage(storage, key) {
  try {
    return JSON.parse(/** @type {string} */ (storage.getItem(key)));
  } catch {
    // nop
  }
}

/**
 * @param {Storage} storage
 * @param {string} key
 * @param {object} value
 * @returns {void}
 */
function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // nop
  }
}

/**
 * @template {Record<string, any>} T
 * @param {Storage} storage
 * @param {string} key
 * @param {T} initial
 * @param {SignalOptions<T>} [options]
 * @returns {Signal<T>}
 */
function storageSignal(storage, key, initial, options) {
  const signal = state(mergeIntoInitial(initial, readStorage(storage, key)), options);
  effect(() => {
    writeStorage(storage, key, signal.get());
  });
  return signal;
}

/**
 * @template {Record<string, any>} T
 * @param {string} key
 * @param {T} initial
 * @param {SignalOptions<T>} [options]
 * @returns {Signal<T>}
 */
export function localStorageSignal(key, initial, options) {
  return storageSignal(localStorage, key, initial, options);
}

/**
 * @template {Record<string, any>} T
 * @param {string} key
 * @param {T} initial
 * @param {SignalOptions<T>} [options]
 * @returns {Signal<T>}
 */
export function sessionStorageSignal(key, initial, options) {
  return storageSignal(sessionStorage, key, initial, options);
}

/**
 * @template {Record<string, any>} T
 * @param {T} initial
 * @param {SignalOptions<T>} [options]
 * @returns {HistoryStateSignal<T>}
 */
export function historyStateSignal(initial, options) {
  const signal = /** @type {HistoryStateSignal<T>} */ (state(mergeIntoInitial(initial, history.state), options));

  signal.push = (value) => {
    history.pushState(value, '', '');
    signal.set(value);
  };

  signal.replace = (value) => {
    history.replaceState(value, '', '');
    signal.set(value);
  };

  addEventListener('popstate', () => {
    signal.set(mergeIntoInitial(initial, history.state));
  });

  return signal;
}

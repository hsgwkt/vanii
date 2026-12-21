/** @import { Activity, ActivityKey, ActivityOptions, ActivityState } from "./types.js" */

/** @type {ActivityKey[]} */
const keys = ['visible', 'focused', 'active'];

/** @returns {ActivityState} */
const readDocument = () => {
  if (typeof document === 'undefined') return { visible: true, focused: true, active: true };
  const visible = document.visibilityState !== 'hidden';
  const focused = document.hasFocus();
  return { visible, focused, active: visible && focused };
};

/**
 * ページの可視状態を監視する。`visible` はタブが見えているか、`focused` はウィンドウにフォーカスがあるか、`active` はその両方。
 *
 * @param {ActivityOptions} [options]
 * @returns {Activity}
 */
export function createActivity({
  read = readDocument,
  doc = typeof document === 'undefined' ? null : document,
  win = typeof window === 'undefined' ? null : window,
} = {}) {
  // pagehide から pageshow まで（bfcache 含む）は非アクティブ扱いにする
  let leaving = false;
  /** @type {ActivityState} */
  let state = read();
  /** @type {Record<ActivityKey, Set<(value: boolean) => void>>} */
  const listeners = { visible: new Set(), focused: new Set(), active: new Set() };

  const update = () => {
    const prev = state;
    state = leaving ? { visible: false, focused: false, active: false } : read();
    for (const key of keys) {
      if (state[key] === prev[key]) continue;
      for (const listener of [...listeners[key]]) listener(state[key]);
    }
  };

  doc?.addEventListener('visibilitychange', update);
  win?.addEventListener('focus', update);
  win?.addEventListener('blur', update);
  win?.addEventListener('pageshow', () => {
    leaving = false;
    update();
  });
  win?.addEventListener('pagehide', () => {
    leaving = true;
    update();
  });

  return {
    get: () => ({ ...state }),
    subscribe(key, listener) {
      const set = listeners[key];
      set.add(listener);
      listener(state[key]);
      return () => set.delete(listener);
    },
  };
}

export const activity = createActivity();

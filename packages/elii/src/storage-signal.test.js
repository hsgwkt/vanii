import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Window } from 'happy-dom';
import { effect, isSignal } from 'signals';
import { historyStateSignal, localStorageSignal, sessionStorageSignal } from './storage-signal.js';

/**
 * @returns {Promise<void>}
 */
function tick() {
  return new Promise((resolve) => queueMicrotask(resolve));
}

/**
 * @returns {void}
 */
function installDom() {
  const window = new Window({ url: 'https://localhost/' });
  Object.assign(globalThis, {
    window,
    document: window.document,
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
    history: window.history,
    location: window.location,
    addEventListener: window.addEventListener.bind(window),
    removeEventListener: window.removeEventListener.bind(window),
  });
  localStorage.clear();
  sessionStorage.clear();
}

describe('localStorageSignal', () => {
  beforeEach(() => installDom());

  it('is a signal and starts from initial when empty', async () => {
    const saved = localStorageSignal('prefs', { theme: 'light', n: 1 });
    assert.equal(isSignal(saved), true);
    assert.deepEqual(saved.get(), { theme: 'light', n: 1 });
    assert.equal(localStorage.getItem('prefs'), null);
    await tick();
    assert.equal(localStorage.getItem('prefs'), JSON.stringify({ theme: 'light', n: 1 }));
  });

  it('loads by cloning initial and assigning parsed fields', () => {
    localStorage.setItem('prefs', JSON.stringify({ theme: 'dark' }));
    const saved = localStorageSignal('prefs', { theme: 'light', n: 1 });
    assert.deepEqual(saved.get(), { theme: 'dark', n: 1 });
  });

  it('persists on assign via effect', async () => {
    const saved = localStorageSignal('prefs', { theme: 'light' });
    saved.set({ theme: 'dark' });
    await tick();
    assert.equal(localStorage.getItem('prefs'), JSON.stringify({ theme: 'dark' }));
  });

  it('falls back to initial clone when JSON is invalid', () => {
    localStorage.setItem('prefs', '{');
    const saved = localStorageSignal('prefs', { theme: 'light' });
    assert.deepEqual(saved.get(), { theme: 'light' });
  });

  it('ignores non-object JSON payloads', () => {
    localStorage.setItem('prefs', JSON.stringify([1, 2]));
    const saved = localStorageSignal('prefs', { theme: 'light' });
    assert.deepEqual(saved.get(), { theme: 'light' });
  });

  it('respects equals for assign and storage writes', async () => {
    const saved = localStorageSignal('prefs', { theme: 'light' }, { equals: (a, b) => a.theme === b.theme });
    saved.set({ theme: 'dark' });
    await tick();
    assert.equal(localStorage.getItem('prefs'), JSON.stringify({ theme: 'dark' }));

    let runs = 0;
    effect(() => {
      saved.get();
      runs++;
    });
    await tick();
    assert.equal(runs, 1);

    saved.set({ theme: 'dark' });
    await tick();
    assert.equal(runs, 1);
    assert.equal(localStorage.getItem('prefs'), JSON.stringify({ theme: 'dark' }));
  });
});

describe('sessionStorageSignal', () => {
  beforeEach(() => installDom());

  it('reads and writes sessionStorage', async () => {
    sessionStorage.setItem('draft', JSON.stringify({ text: 'hi' }));
    const draft = sessionStorageSignal('draft', { text: '', flag: true });
    assert.deepEqual(draft.get(), { text: 'hi', flag: true });
    draft.set({ text: 'ok', flag: false });
    await tick();
    assert.equal(sessionStorage.getItem('draft'), JSON.stringify({ text: 'ok', flag: false }));
  });
});

describe('historyStateSignal', () => {
  beforeEach(() => installDom());

  it('is a signal with push/replace and starts from initial when state is null', () => {
    const loc = historyStateSignal({ page: 1, q: '' });
    assert.equal(isSignal(loc), true);
    assert.equal(typeof loc.push, 'function');
    assert.equal(typeof loc.replace, 'function');
    assert.deepEqual(loc.get(), { page: 1, q: '' });
    assert.equal(history.state, null);
  });

  it('merges history.state into a fresh initial clone', () => {
    history.replaceState({ page: 2 }, '', '');
    const loc = historyStateSignal({ page: 1, q: '' });
    assert.deepEqual(loc.get(), { page: 2, q: '' });
  });

  it('replace updates history and the signal', () => {
    const loc = historyStateSignal({ page: 1, q: '' });
    loc.replace({ page: 3, q: 'a' });
    assert.deepEqual(history.state, { page: 3, q: 'a' });
    assert.deepEqual(loc.get(), { page: 3, q: 'a' });
  });

  it('push adds a history entry', () => {
    const loc = historyStateSignal({ page: 1 });
    const len = history.length;
    loc.push({ page: 2 });
    assert.equal(history.length, len + 1);
    assert.deepEqual(history.state, { page: 2 });
    assert.deepEqual(loc.get(), { page: 2 });
  });

  it('allows optimistic overwrite until popstate', async () => {
    const loc = historyStateSignal({ page: 1 });
    loc.replace({ page: 1 });
    loc.push({ page: 2 });

    loc.set({ page: 99 });
    assert.deepEqual(loc.get(), { page: 99 });

    history.back();
    await tick();
    // happy-dom の popstate を待つ
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(loc.get(), { page: 1 });
  });

  it('re-merges on popstate without seeding when state is null', async () => {
    const loc = historyStateSignal({ page: 1, q: 'x' });
    loc.push({ page: 2, q: 'y' });
    history.back();
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(loc.get(), { page: 1, q: 'x' });
    // 初期作成時に replaceState していないので、戻った先の state は null のまま
    assert.equal(history.state, null);
  });
});

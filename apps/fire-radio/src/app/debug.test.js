import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';

const globals = /** @type {any} */ (globalThis);
const stubs = {
  window: globals,
  localStorage: { getItem: () => null, setItem: () => {} },
  location: { reload: () => {} },
  history: { state: null, pushState: () => {}, replaceState: () => {} },
  addEventListener: () => {},
};
const previous = Object.fromEntries(Object.keys(stubs).map((key) => [key, Object.getOwnPropertyDescriptor(globals, key)]));
Object.assign(globals, stubs);

after(() => {
  for (const [key, descriptor] of Object.entries(previous)) {
    if (descriptor) Object.defineProperty(globals, key, descriptor);
    else delete globals[key];
  }
});

describe('debug module', () => {
  it('exposes unlockAll and resetAll when loaded', async (t) => {
    const info = t.mock.method(console, 'info', () => {});
    delete globals.__fireRadioDebug;
    await import('./debug.js');
    assert.deepEqual(Object.keys(globals.__fireRadioDebug).sort(), ['resetAll', 'unlockAll']);
    assert.equal(info.mock.callCount(), 1);
    delete globals.__fireRadioDebug;
  });
});

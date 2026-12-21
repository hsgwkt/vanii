/** @import { Signal } from "./index.js" */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computed, effect, isSignal, state, toSignal, toSignals, toValue } from './index.js';

/**
 * @returns {Promise<void>}
 */
function tick() {
  return new Promise((resolve) => queueMicrotask(resolve));
}

describe('toSignal', () => {
  it('wraps plain values in a state signal', () => {
    const fn = () => 1;
    for (const value of [0, false, '', null, undefined, fn]) {
      const signal = toSignal(value);
      assert.equal(isSignal(signal), true);
      assert.equal(signal.get(), value);
    }
  });

  it('returns an existing signal as-is', () => {
    const source = state(1);
    assert.equal(toSignal(source), source);

    const derived = computed(() => source.get() + 1);
    assert.equal(toSignal(derived), derived);
  });

  it('keeps tracking when a signal is passed through', async () => {
    const source = state(0);
    const resolved = toSignal(source);
    /** @type {number[]} */
    const seen = [];
    const stop = effect(
      () => {
        seen.push(resolved.get());
      },
      { immediate: true },
    );
    source.set(1);
    await tick();
    stop();
    assert.deepEqual(seen, [0, 1]);
  });

  it('makes independent local signals for plain values', () => {
    const a = toSignal('x');
    const b = toSignal('x');
    assert.notEqual(a, b);
    a.set('y');
    assert.equal(a.get(), 'y');
    assert.equal(b.get(), 'x');
  });

  it('infers plain, signal, and union values as Signal', () => {
    const plain = toSignal('x');
    /** @type {Signal<string>} */
    const typedPlain = plain;
    const source = state(1);
    const typedSignal = toSignal(source);
    /** @type {Signal<number>} */
    const resolved = typedSignal;
    /** @type {string | Signal<string>} */
    const maybe = 'a';
    /** @type {Signal<string>} */
    const fromMaybe = toSignal(maybe);
    assert.equal(typedPlain.get(), 'x');
    assert.equal(resolved.get(), 1);
    assert.equal(fromMaybe.get(), 'a');
  });
});

describe('toSignals', () => {
  it('resolves every prop and keeps existing signals', () => {
    const total = state(1);
    const input = { label: 'count', total, explicitUndefined: undefined };
    const resolved = toSignals(input);
    assert.notEqual(resolved, input);
    assert.equal(isSignal(resolved.label), true);
    assert.equal(resolved.label.get(), 'count');
    assert.equal(resolved.total, total);
    assert.equal(isSignal(resolved.explicitUndefined), true);
    assert.equal(resolved.explicitUndefined.get(), undefined);
    assert.equal(input.label, 'count');
    assert.equal(input.total, total);
  });

  it('only resolves present keys and leaves the input untouched', () => {
    /** @type {{ a?: string }} */
    const input = {};
    const resolved = toSignals(input);
    assert.deepEqual(Object.keys(resolved), []);
    assert.equal(resolved.a, undefined);
    assert.equal('a' in resolved, false);
    assert.equal('a' in input, false);
    assert.equal(isSignal(toSignals({ a: 1 }).a), true);
  });

  it('is shallow', () => {
    const nested = { n: 1 };
    const resolved = toSignals({ nested });
    assert.equal(resolved.nested.get(), nested);
    assert.equal(isSignal(resolved.nested.get()), false);
  });

  it('infers resolved prop types', () => {
    const source = state(1);
    const resolved = toSignals({ label: 'count', source });
    /** @type {Signal<string>} */
    const label = resolved.label;
    /** @type {Signal<number>} */
    const sourceSignal = resolved.source;
    assert.equal(label.get(), 'count');
    assert.equal(sourceSignal, source);
  });

  it('infers optional props as optional signals', () => {
    /** @type {{ a?: string }} */
    const input = {};
    const resolved = toSignals(input);
    /** @type {Signal<string | undefined> | undefined} */
    const a = resolved.a;
    assert.equal(a, undefined);
  });
});

describe('toValue', () => {
  it('returns plain values as-is', () => {
    const fn = () => 1;
    for (const value of [0, false, '', null, undefined, fn]) {
      assert.equal(toValue(value), value);
    }
  });

  it('reads the current value of a signal or computed', () => {
    const source = state(1);
    assert.equal(toValue(source), 1);
    source.set(2);
    assert.equal(toValue(source), 2);
    const doubled = computed(() => source.get() * 2);
    assert.equal(toValue(doubled), 4);
  });

  it('collects dependencies when read inside an effect', async () => {
    const source = state(0);
    const seen = /** @type {number[]} */ ([]);
    const stop = effect(
      () => {
        seen.push(toValue(source));
      },
      { immediate: true },
    );
    source.set(1);
    await tick();
    stop();
    assert.deepEqual(seen, [0, 1]);
  });

  it('does not subscribe when read outside a reactive context', () => {
    const source = state(0);
    assert.equal(toValue(source), 0);
    source.set(1);
    assert.equal(toValue(source), 1);
  });

  it('infers plain, signal, and union value types', () => {
    const plain = toValue('x');
    /** @type {string} */
    const typedPlain = plain;
    const source = state(1);
    const typedSignal = toValue(source);
    /** @type {number} */
    const resolved = typedSignal;
    /** @type {string | Signal<string>} */
    const maybe = 'a';
    const fromMaybe = toValue(maybe);
    /** @type {string} */
    const typedMaybe = fromMaybe;
    assert.equal(typedPlain, 'x');
    assert.equal(resolved, 1);
    assert.equal(typedMaybe, 'a');
  });
});

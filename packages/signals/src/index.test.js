/** @import { Signal } from "./index.js" */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cleanup, computed, effect, isSignal, onCleanup, scope, state, untrack } from './index.js';

/**
 * @returns {Promise<void>}
 */
function tick() {
  return new Promise((resolve) => queueMicrotask(resolve));
}

describe('state', () => {
  it('value roundtrip', () => {
    const count = state(0);
    assert.equal(count.get(), 0);
    count.set(1);
    assert.equal(count.get(), 1);
  });

  it('stores function values without treating them as updaters', () => {
    const fn = state(/** @type {() => number} */ (() => 1));
    const next = () => 2;
    fn.set(next);
    assert.equal(fn.get(), next);
    assert.equal(fn.get()(), 2);
  });

  it('isSignal', () => {
    assert.equal(isSignal(state(1)), true);
    assert.equal(isSignal(computed(() => 1)), true);
    assert.equal(isSignal({}), false);
    assert.equal(isSignal({ value: 1 }), false);
    assert.equal(isSignal({ get() {}, set() {} }), false);
  });

  it('skips update when Object.is-equal', async () => {
    const count = state(0);
    let runs = 0;
    effect(() => {
      count.get();
      runs++;
    });
    await tick();
    assert.equal(runs, 1);
    count.set(0);
    await tick();
    assert.equal(runs, 1);
  });

  it('custom equals can treat values as equal', async () => {
    const count = state({ n: 0 }, { equals: (a, b) => a.n === b.n });
    let runs = 0;
    effect(() => {
      count.get();
      runs++;
    });
    await tick();
    assert.equal(runs, 1);
    count.set({ n: 0 });
    await tick();
    assert.equal(runs, 1);
    count.set({ n: 1 });
    await tick();
    assert.equal(runs, 2);
  });
});

describe('computed', () => {
  it('caches until dependency changes', () => {
    const count = state(1);
    let calls = 0;
    const doubled = computed(() => {
      calls++;
      return count.get() * 2;
    });

    assert.equal(doubled.get(), 2);
    assert.equal(doubled.get(), 2);
    assert.equal(calls, 1);

    count.set(2);
    assert.equal(doubled.get(), 4);
    assert.equal(calls, 2);
  });

  it('is reactive for effects', async () => {
    const count = state(1);
    const doubled = computed(() => count.get() * 2);
    const values = /** @type {number[]} */ ([]);
    effect(() => {
      values.push(doubled.get());
    });
    await tick();
    count.set(3);
    await tick();
    assert.deepEqual(values, [2, 6]);
  });

  it('allows optimistic set until deps change', async () => {
    const count = state(1);
    const doubled = computed(() => count.get() * 2);
    const values = /** @type {number[]} */ ([]);
    effect(() => {
      values.push(doubled.get());
    });
    await tick();
    assert.deepEqual(values, [2]);

    doubled.set(100);
    await tick();
    assert.equal(doubled.get(), 100);
    assert.deepEqual(values, [2, 100]);
    assert.equal(doubled.get(), 100);

    count.set(2);
    await tick();
    assert.equal(doubled.get(), 4);
    assert.deepEqual(values, [2, 100, 4]);
  });

  it('pulls deep check/dirty chains when only the leaf is read', () => {
    const a = state(1);
    let bCalls = 0;
    let cCalls = 0;
    let dCalls = 0;
    const b = computed(() => {
      bCalls++;
      return a.get() + 1;
    });
    const c = computed(() => {
      cCalls++;
      return b.get() + 1;
    });
    const d = computed(() => {
      dCalls++;
      return c.get() + 1;
    });

    assert.equal(d.get(), 4);
    assert.deepEqual([bCalls, cCalls, dCalls], [1, 1, 1]);

    a.set(2);
    assert.equal(d.get(), 5);
    assert.deepEqual([bCalls, cCalls, dCalls], [2, 2, 2]);
  });

  it('skips recomputation when an upstream value is unchanged', () => {
    const a = state(1);
    let bCalls = 0;
    let cCalls = 0;
    const b = computed(() => {
      bCalls++;
      return a.get() > 0 ? 1 : 0;
    });
    const c = computed(() => {
      cCalls++;
      return b.get();
    });

    assert.equal(c.get(), 1);
    assert.deepEqual([bCalls, cCalls], [1, 1]);

    a.set(2);
    assert.equal(c.get(), 1);
    assert.equal(bCalls, 2);
    assert.equal(cCalls, 1);
  });

  it('skips custom equals on initial evaluation and initial optimistic set', () => {
    const a = state(1);
    let equalsCalls = 0;
    let downstreamCalls = 0;
    const obj = computed(() => ({ even: a.get() % 2 === 0 }), {
      equals: (prev, next) => {
        equalsCalls++;
        return prev.even === next.even;
      },
    });
    const downstream = computed(() => {
      downstreamCalls++;
      return obj.get().even;
    });

    assert.equal(downstream.get(), false);
    assert.equal(equalsCalls, 0);
    assert.equal(downstreamCalls, 1);

    a.set(3);
    assert.equal(downstream.get(), false);
    assert.equal(equalsCalls, 1);
    assert.equal(downstreamCalls, 1);

    a.set(4);
    assert.equal(downstream.get(), true);
    assert.equal(equalsCalls, 2);
    assert.equal(downstreamCalls, 2);

    const preset = computed(() => ({ n: a.get() }), {
      equals: (prev, next) => prev.n === next.n,
    });
    preset.set({ n: 99 });
    assert.deepEqual(preset.get(), { n: 99 });
  });

  it('updates diamond dependencies once', () => {
    const a = state(1);
    let dCalls = 0;
    const b = computed(() => a.get() + 1);
    const c = computed(() => a.get() + 10);
    const d = computed(() => {
      dCalls++;
      return b.get() + c.get();
    });

    assert.equal(d.get(), 13);
    assert.equal(dCalls, 1);

    a.set(2);
    assert.equal(d.get(), 15);
    assert.equal(dCalls, 2);
  });
});

describe('effect', () => {
  it('runs deferred on create and on change', async () => {
    const count = state(0);
    const values = /** @type {number[]} */ ([]);
    effect(() => {
      values.push(count.get());
    });
    assert.deepEqual(values, []);
    await tick();
    assert.deepEqual(values, [0]);
    count.set(1);
    count.set(2);
    assert.deepEqual(values, [0]);
    await tick();
    assert.deepEqual(values, [0, 2]);
  });

  it('disposes itself after a run with no dependencies', async () => {
    let runs = 0;
    const log = /** @type {string[]} */ ([]);
    const dispose = effect(() => {
      runs++;
      onCleanup(() => log.push('clean'));
    });
    assert.equal(runs, 0);
    await tick();
    assert.equal(runs, 1);
    assert.deepEqual(log, ['clean']);
    dispose();
    assert.deepEqual(log, ['clean']);
  });

  it('disposes an immediate dependency-free effect synchronously', () => {
    let runs = 0;
    let cleaned = 0;
    const dispose = effect(
      () => {
        runs++;
        onCleanup(() => cleaned++);
      },
      { immediate: true },
    );
    assert.equal(runs, 1);
    assert.equal(cleaned, 1);
    dispose();
    assert.equal(cleaned, 1);
  });

  it('disposes after a re-run that no longer reads any signal', async () => {
    const count = state(0);
    const log = /** @type {string[]} */ ([]);
    let runs = 0;
    effect(() => {
      runs++;
      if (runs === 1) count.get();
      else onCleanup(() => log.push('clean'));
    });
    await tick();
    count.set(1);
    await tick();
    assert.equal(runs, 2);
    assert.deepEqual(log, ['clean']);
    count.set(2);
    await tick();
    assert.equal(runs, 2);
  });

  it('runs onCleanup before re-run and on dispose', async () => {
    const count = state(0);
    const log = /** @type {string[]} */ ([]);
    const dispose = effect(() => {
      const n = count.get();
      log.push(`run:${n}`);
      onCleanup(() => log.push(`clean:${n}`));
    });
    await tick();
    assert.deepEqual(log, ['run:0']);
    count.set(1);
    await tick();
    assert.deepEqual(log, ['run:0', 'clean:0', 'run:1']);
    dispose();
    assert.deepEqual(log, ['run:0', 'clean:0', 'run:1', 'clean:1']);
    count.set(2);
    await tick();
    assert.deepEqual(log, ['run:0', 'clean:0', 'run:1', 'clean:1']);
  });

  it('immediate runs once on create; later runs stay deferred', async () => {
    const count = state(0);
    const values = /** @type {number[]} */ ([]);
    effect(
      () => {
        values.push(count.get());
      },
      { immediate: true },
    );
    assert.deepEqual(values, [0]);
    count.set(1);
    count.set(2);
    assert.deepEqual(values, [0]);
    await tick();
    assert.deepEqual(values, [0, 2]);
  });

  it('immediate onCleanup runs on re-run and dispose', async () => {
    const count = state(0);
    const log = /** @type {string[]} */ ([]);
    const dispose = effect(
      () => {
        const n = count.get();
        log.push(`run:${n}`);
        onCleanup(() => log.push(`clean:${n}`));
      },
      { immediate: true },
    );
    assert.deepEqual(log, ['run:0']);
    count.set(1);
    await tick();
    assert.deepEqual(log, ['run:0', 'clean:0', 'run:1']);
    dispose();
    assert.deepEqual(log, ['run:0', 'clean:0', 'run:1', 'clean:1']);
  });

  it('keeps state created during a run after re-run', async () => {
    const tick_ = state(0);
    let inner = /** @type {Signal<number>} */ (/** @type {unknown} */ (undefined));
    effect(() => {
      tick_.get();
      inner = state(0);
    });
    await tick();
    const first = inner;
    assert.equal(first.get(), 0);
    tick_.set(1);
    await tick();
    assert.equal(first.get(), 0);
    assert.notEqual(inner, first);
    assert.equal(inner.get(), 0);
  });

  it('does not add effect reads to an enclosing computed', () => {
    const a = state(1);
    const b = state(10);
    let maps = 0;
    const view = computed(() => {
      maps++;
      effect(
        () => {
          b.get();
        },
        { immediate: true },
      );
      return a.get();
    });
    assert.equal(view.get(), 1);
    assert.equal(maps, 1);
    b.set(20);
    assert.equal(view.get(), 1);
    assert.equal(maps, 1);
    a.set(2);
    assert.equal(view.get(), 2);
    assert.equal(maps, 2);
  });

  it('does not stop enclosing computed dependency collection', () => {
    const a = state(1);
    const b = state(10);
    let maps = 0;
    const view = computed(() => {
      maps++;
      scope(() => b.get())();
      return a.get();
    });
    assert.equal(view.get(), 1);
    assert.equal(maps, 1);
    b.set(20);
    assert.equal(view.get(), 1);
    assert.equal(maps, 2);
    a.set(2);
    assert.equal(view.get(), 2);
    assert.equal(maps, 3);
  });

  it('owns onCleanup across recomputes', () => {
    const a = state(0);
    const log = /** @type {string[]} */ ([]);
    const view = computed(() => {
      const n = a.get();
      onCleanup(() => log.push(`clean:${n}`));
      return n;
    });
    assert.equal(view.get(), 0);
    assert.deepEqual(log, []);
    a.set(1);
    assert.equal(view.get(), 1);
    assert.deepEqual(log, ['clean:0']);
  });

  it('runs onCleanup without tracking', () => {
    const a = state(0);
    const b = state(0);
    let maps = 0;
    const view = computed(() => {
      maps++;
      onCleanup(() => {
        b.get();
      });
      return a.get();
    });
    assert.equal(view.get(), 0);
    assert.equal(maps, 1);
    a.set(1);
    assert.equal(view.get(), 1);
    assert.equal(maps, 2);
    b.set(1);
    assert.equal(view.get(), 1);
    assert.equal(maps, 2);
  });

  it('disposes nested effects when recomputed', async () => {
    const a = state(0);
    const b = state(0);
    let nested = 0;
    const view = computed(() => {
      a.get();
      effect(
        () => {
          b.get();
          nested++;
        },
        { immediate: true },
      );
      return a.get();
    });
    assert.equal(view.get(), 0);
    assert.equal(nested, 1);
    b.set(1);
    await tick();
    assert.equal(nested, 2);
    a.set(1);
    assert.equal(view.get(), 1);
    assert.equal(nested, 3);
    b.set(2);
    await tick();
    assert.equal(nested, 4);
  });

  it('disposes nested effects created during the previous run', async () => {
    const tick_ = state(0);
    const source = state(0);
    let nestedRuns = 0;
    effect(() => {
      tick_.get();
      effect(
        () => {
          source.get();
          nestedRuns++;
        },
        { immediate: true },
      );
    });
    await tick();
    assert.equal(nestedRuns, 1);
    tick_.set(1);
    await tick();
    assert.equal(nestedRuns, 2);
    source.set(1);
    await tick();
    assert.equal(nestedRuns, 3);
  });

  it('tracks through a warm computed to leaf state', async () => {
    const a = state(1);
    const c = computed(() => a.get());
    c.get();
    const values = /** @type {number[]} */ ([]);
    effect(() => {
      values.push(c.get());
    });
    await tick();
    a.set(2);
    await tick();
    assert.deepEqual(values, [1, 2]);
  });
});

describe('untrack', () => {
  it('reads without subscribing an effect', async () => {
    const a = state(1);
    const b = state(10);
    const values = /** @type {number[]} */ ([]);
    effect(() => {
      values.push(a.get() + untrack(() => b.get()));
    });
    await tick();
    assert.deepEqual(values, [11]);
    b.set(100);
    await tick();
    assert.deepEqual(values, [11]);
    a.set(2);
    await tick();
    assert.deepEqual(values, [11, 102]);
  });

  it('also stops computed dependency collection', () => {
    const a = state(1);
    const b = state(10);
    let calls = 0;
    const sum = computed(() => {
      calls++;
      return a.get() + untrack(() => b.get());
    });
    assert.equal(sum.get(), 11);
    assert.equal(calls, 1);
    b.set(100);
    assert.equal(sum.get(), 11);
    assert.equal(calls, 1);
    a.set(2);
    assert.equal(sum.get(), 102);
    assert.equal(calls, 2);
  });
});

describe('scope', () => {
  it('cleans up scoped effects', async () => {
    const count = state(0);
    let runs = 0;
    const scoped = scope(() => {
      effect(() => {
        count.get();
        runs++;
      });
    });
    scoped();
    await tick();
    assert.equal(runs, 1);
    cleanup(scoped);
    count.set(1);
    await tick();
    assert.equal(runs, 1);
  });

  it('does not clean up state / computed created inside the scope', () => {
    let count = /** @type {Signal<number>} */ (/** @type {unknown} */ (undefined));
    let doubled = /** @type {Signal<number>} */ (/** @type {unknown} */ (undefined));
    const scoped = scope(() => {
      count = state(0);
      doubled = computed(() => count.get() * 2);
    });
    scoped();
    assert.equal(count.get(), 0);
    assert.equal(doubled.get(), 0);
    cleanup(scoped);
    count.set(1);
    assert.equal(count.get(), 1);
    assert.equal(doubled.get(), 2);
  });

  it('does not isolate reads from an enclosing effect', async () => {
    const a = state(0);
    const b = state(0);
    let runs = 0;
    effect(() => {
      a.get();
      scope(() => b.get())();
      runs++;
    });
    await tick();
    assert.equal(runs, 1);
    b.set(1);
    await tick();
    assert.equal(runs, 2);
    a.set(1);
    await tick();
    assert.equal(runs, 3);
  });

  it('keeps nested scopes independent unless registered', async () => {
    const count = state(0);
    let outer = 0;
    let inner = 0;
    const scopedInner = scope(() => {
      effect(() => {
        count.get();
        inner++;
      });
    });
    const scopedOuter = scope(() => {
      effect(() => {
        count.get();
        outer++;
      });
      scopedInner();
    });
    scopedOuter();
    await tick();
    assert.equal(outer, 1);
    assert.equal(inner, 1);

    cleanup(scopedOuter);
    count.set(1);
    await tick();
    assert.equal(outer, 1);
    assert.equal(inner, 2);

    cleanup(scopedInner);
    count.set(2);
    await tick();
    assert.equal(inner, 2);
  });

  it('cleans up nested scope when explicitly registered with onCleanup', async () => {
    const count = state(0);
    let outer = 0;
    let inner = 0;
    const scopedOuter = scope(() => {
      effect(() => {
        count.get();
        outer++;
      });
      const scopedInner = scope(() => {
        effect(() => {
          count.get();
          inner++;
        });
      });
      scopedInner();
      onCleanup(() => cleanup(scopedInner));
    });
    scopedOuter();
    await tick();
    assert.equal(outer, 1);
    assert.equal(inner, 1);

    cleanup(scopedOuter);
    count.set(1);
    await tick();
    assert.equal(outer, 1);
    assert.equal(inner, 1);
  });

  it('runs custom onCleanup callbacks', () => {
    const log = /** @type {string[]} */ ([]);
    const scoped = scope(() => {
      onCleanup(() => log.push('a'));
      onCleanup(() => log.push('b'));
    });
    scoped();
    assert.deepEqual(log, []);
    cleanup(scoped);
    assert.deepEqual(log, ['a', 'b']);
  });

  it('cleans up the previous run when called again', () => {
    const log = /** @type {string[]} */ ([]);
    const scoped = scope(
      /**
       * @param {string} label
       */
      (label) => {
        onCleanup(() => log.push(label));
      },
    );
    scoped('first');
    scoped('second');
    assert.deepEqual(log, ['first']);
    cleanup(scoped);
    assert.deepEqual(log, ['first', 'second']);
  });

  it('forwards this, args, and return value', () => {
    const scoped = scope(
      /**
       * @this {{ n: number }}
       * @param {number} x
       */
      function (x) {
        return this.n + x;
      },
    );
    assert.equal(scoped.call({ n: 10 }, 2), 12);
  });

  it('ignores onCleanup outside a scoped run', () => {
    assert.doesNotThrow(() => onCleanup(() => {}));
  });

  it('ignores cleanup for unknown functions', () => {
    assert.doesNotThrow(() => cleanup(() => {}));
  });
});

/** @import { Callback, EffectOptions, Getter, Signal, SignalConfig, SignalContext, SignalOptions } from "./types.js" */

const signals = /** @type {WeakSet<Signal>} */ (new WeakSet());
const scopes = /** @type {WeakMap<object, Callback>} */ (new WeakMap());

let currentGen = 1;
let activeComputing = /** @type {Map<SignalContext, number> | null} */ (null);
let activeTracking = /** @type {Set<SignalContext> | null} */ (null);
let activeScopeRun = /** @type {Set<Callback> | null} */ (null);

/**
 * @template T
 * @param {SignalConfig<T>} config
 * @returns {Signal<T>}
 */
function createSignal(config) {
  const context = /** @type {SignalContext<T>} */ ({
    value: /** @type {T} */ (config.value),
    get: config?.get ?? null,
    equals: config?.equals ?? Object.is,
    valueGen: 0,
    checkedGen: 0,
    deps: null,
    subs: new Set(),
  });

  const signal = /** @type {Signal<T>} */ ({
    get() {
      return getValue(context);
    },
    /**
     * @param {T} value
     */
    set(value) {
      setValue(context, value);
    },
  });

  signals.add(signal);

  return signal;
}

/**
 * @template T
 * @param {SignalContext<T>} context
 * @returns {T}
 */
function getValue(context) {
  void checkDirty(context);
  if (activeComputing && activeComputing !== context.deps) {
    activeComputing.set(context, context.valueGen);
  }
  return context.value;
}

/**
 * @template T
 * @param {SignalContext<T>} context
 * @param {T} value
 */
function setValue(context, value) {
  const isUninitialized = context.get != null && context.valueGen === 0;
  if (!isUninitialized && context.equals(context.value, value)) return;
  context.value = value;
  context.checkedGen = context.valueGen = ++currentGen;

  notifySubs(context);
}

/**
 * @template T
 * @param {SignalContext<T>} context
 */
function notifySubs(context) {
  for (const sub of context.subs) sub();
}

/**
 * @template T
 * @param {SignalContext<T>} context
 */
function checkDirty(context) {
  if (activeTracking) activeTracking.add(context);
  else if (context.checkedGen === currentGen) return context.valueGen;

  const deps = activeTracking ? /** @type {Set<SignalContext>} */ (new Set()) : null;
  const dirty = track(() => {
    return context.deps?.entries().some(([dep, gen]) => checkDirty(dep) > gen) ?? !!context.get;
  }, deps);

  if (dirty) {
    computeValue(context);
  } else if (activeTracking && deps) {
    for (const dep of deps) activeTracking.add(dep);
  }

  context.checkedGen = currentGen;
  return context.valueGen;
}

/**
 * @template T
 * @param {SignalContext<T>} context
 */
function computeValue(context) {
  if (!context.get) return;

  const prev = activeComputing;
  activeComputing = context.deps = new Map();

  let value = /** @type {T} */ (undefined);
  try {
    value = context.get();
  } finally {
    activeComputing = prev;
  }

  const isUninitialized = context.valueGen === 0;
  if (isUninitialized || !context.equals(context.value, value)) {
    context.value = value;
    context.valueGen = currentGen;
  }
}

/**
 * @template T
 * @param {T} value
 * @param {SignalOptions<T>} [options]
 */
export function state(value, options) {
  return createSignal({ value, ...options });
}

/**
 * @template T
 * @param {Getter<T>} get
 * @param {SignalOptions<T>} [options]
 */
export function computed(get, options) {
  const run = scope(get);
  onCleanup(() => cleanup(run));
  return createSignal({ get: run, ...options });
}

/**
 * @param {Callback} fn
 * @param {EffectOptions} [options]
 */
export function effect(fn, options) {
  const deps = /** @type {Set<SignalContext>} */ (new Set());
  const run = scope(() => {
    track(fn, deps);
  });

  let pending = false;
  let ended = false;

  const clearDeps = () => {
    for (const dep of deps) dep.subs.delete(queueTask);
    deps.clear();
  };

  const queueTask = () => {
    if (pending) return;
    pending = true;
    queueMicrotask(task);
  };

  const task = () => {
    pending = false;
    if (ended) return;

    clearDeps();
    run();
    for (const dep of deps) dep.subs.add(queueTask);
    if (deps.size === 0) dispose();
  };

  const dispose = () => {
    ended = true;
    clearDeps();
    cleanup(run);
  };

  if (options?.immediate) task();
  else queueTask();

  if (!ended) onCleanup(dispose);

  return dispose;
}

/**
 * @template T
 * @param {Getter<T>} fn
 * @param {Set<SignalContext> | null} next
 * @returns {T}
 */
function track(fn, next) {
  const prevTracking = activeTracking;
  const prevComputing = activeComputing;
  activeTracking = next;
  activeComputing = null;
  try {
    return fn();
  } finally {
    activeTracking = prevTracking;
    activeComputing = prevComputing;
  }
}

/**
 * @template T
 * @param {Getter<T>} fn
 * @returns {T}
 */
export function untrack(fn) {
  return track(fn, null);
}

/**
 * @template {(...args: any[]) => any} T
 * @param {T} fn
 * @returns {T}
 */
export function scope(fn) {
  let cleanups = /** @type {Set<Callback> | null} */ (null);
  const cleanup = () => {
    if (!cleanups) return;
    const bag = cleanups;
    cleanups = null;
    untrack(() => {
      for (const cb of bag) cb();
    });
    bag.clear();
  };
  const run =
    /**
     * @this {unknown}
     * @param {...unknown} args
     */
    function (...args) {
      cleanup();

      const prevScopeRun = activeScopeRun;
      activeScopeRun = cleanups = new Set();
      try {
        return fn.apply(this, args);
      } finally {
        activeScopeRun = prevScopeRun;
      }
    };

  scopes.set(run, cleanup);
  return /** @type {T} */ (run);
}

/**
 * @param {object} fn
 * @returns {void}
 */
export function cleanup(fn) {
  scopes.get(fn)?.();
}

/**
 * @param {Callback} cb
 */
export function onCleanup(cb) {
  activeScopeRun?.add(cb);
}

/**
 * @param {unknown} x
 * @returns {x is Signal}
 */
export function isSignal(x) {
  return signals.has(/** @type {Signal} */ (x));
}

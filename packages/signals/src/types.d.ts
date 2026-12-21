export interface SignalConfig<T> {
  value?: T;
  get?: Getter<T>;
  equals?: EqualsFn<T>;
}

export interface SignalOptions<T> {
  equals?: EqualsFn<T>;
}

export interface EffectOptions {
  immediate?: boolean;
}

export type Getter<T> = () => T;

export type EqualsFn<T> = (a: T, b: T) => boolean;

export type Callback = () => void;

export interface Signal<T = any> {
  get(): T;
  set(value: T): void;
}

export interface SignalContext<T = any> {
  value: T;
  get: Getter<T> | null;
  equals: EqualsFn<T>;
  valueGen: number;
  checkedGen: number;
  deps: Map<SignalContext, number> | null;
  subs: Set<Callback>;
}

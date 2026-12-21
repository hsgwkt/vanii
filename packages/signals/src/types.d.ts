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

type SignalValue<T> = T extends Signal<infer U> ? U : T;

export type ToSignal<T> = Signal<SignalValue<T>>;
export type SignalProp<T> = T | ToSignal<T>;
export type ToSignals<T> = { [K in keyof T]: ToSignal<T[K]> };
export type SignalProps<T> = { [K in keyof T]: SignalProp<T[K]> };

export interface SignalContext<T = any> {
  value: T;
  get: Getter<T> | null;
  equals: EqualsFn<T>;
  valueGen: number;
  checkedGen: number;
  deps: Map<SignalContext, number> | null;
  subs: Set<Callback>;
}

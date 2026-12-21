import type { Signal } from 'signals';

export interface HistoryStateSignal<T extends Record<string, any>> extends Signal<T> {
  push(value: T): void;
  replace(value: T): void;
}

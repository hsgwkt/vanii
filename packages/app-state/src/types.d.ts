export type ActivityKey = 'visible' | 'focused' | 'active';

export interface ActivityState {
  visible: boolean;
  focused: boolean;
  active: boolean;
}

export interface Activity {
  get(): ActivityState;
  subscribe(key: ActivityKey, listener: (value: boolean) => void): () => void;
}

export interface ActivityOptions {
  read?: () => ActivityState;
  doc?: EventTarget | null;
  win?: EventTarget | null;
}

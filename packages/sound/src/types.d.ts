export type AudioSource = Blob | Promise<Blob>;

export type LoopOption =
  | boolean
  | {
      start?: number;
      end?: number;
    };

export interface ChannelOptions {
  volume?: number;
}

export interface SoundOptions {
  baseVolume?: number;
  loop?: LoopOption;
  minInterval?: number;
}

export interface Sound {
  play(delay?: number, volume?: number, duration?: number): Promise<boolean>;
  volume(value: number, delay?: number, duration?: number): void;
  stop(delay?: number, duration?: number): void;
}

export interface Channel {
  sound(source: AudioSource, options?: SoundOptions): Sound;
  volume(value: number, delay?: number, duration?: number): void;
  playing(): Sound[];
  stop(delay?: number, duration?: number): void;
}

export interface SoundSystem {
  /**
   * 最初のアクティベーション（入力イベント）で解決する。AudioContext が running になったかは待たない。
   * 音を鳴らせるかどうかに関わらず、最初の操作を受け付けた時点で解決する。
   */
  readonly activated: Promise<void>;
  /**
   * 最初に AudioContext が running になったとき解決する。以後は解決済みのまま。
   * 停止からの復帰では解決し直さない。ポリシー次第では解決しないことがある。
   */
  readonly ready: Promise<void>;
  createChannel(options?: ChannelOptions): Channel;
  setMuted(muted: boolean): void;
}

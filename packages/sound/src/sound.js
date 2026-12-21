/**
 * @import {
 *   AudioSource,
 *   Channel,
 *   ChannelOptions,
 *   LoopOption,
 *   Sound,
 *   SoundOptions,
 * } from "./types.js"
 */

const MIN_VOLUME_FADE = 0.05;

// アクティベーションとして扱う入力イベント。音の解禁はブラウザ・OS のポリシー次第で事前に分からないため、
// 実際の入力イベントの同期処理で AudioContext の生成と resume を行う
const ACTIVATION_EVENTS = ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'];

/**
 * 無音を 1 サンプル再生する。
 * @param {AudioContext} audioCtx
 */
function playSilent(audioCtx) {
  const node = audioCtx.createBufferSource();
  node.buffer = audioCtx.createBuffer(1, 1, audioCtx.sampleRate);
  node.connect(audioCtx.destination);
  node.start();
}

/**
 * @param {LoopOption} loop
 * @param {number} duration
 */
function resolveLoop(loop, duration) {
  if (!loop) return { enabled: false, start: 0, end: duration };
  if (loop === true) return { enabled: true, start: 0, end: duration };
  return { enabled: true, start: loop.start ?? 0, end: loop.end ?? duration };
}

/**
 * 再生開始時の GainNode スケジュールを設定する。
 * @param {AudioParam} param
 * @param {number} nowTime
 * @param {number} startTime
 * @param {number} target
 * @param {number} fade
 */
function schedulePlayGain(param, nowTime, startTime, target, fade) {
  param.cancelScheduledValues(nowTime);
  if (fade > 0) {
    param.setValueAtTime(0, startTime);
    param.linearRampToValueAtTime(target, startTime + fade);
  } else {
    param.setValueAtTime(target, startTime);
  }
}

/**
 * AudioParam を nowTime + delay から fade 秒かけて target へリニア変化させる。
 * @param {AudioParam} param
 * @param {number} target
 * @param {number} nowTime
 * @param {number} delay
 * @param {number} fade
 * @param {number} holdValue
 */
function rampGain(param, target, nowTime, delay, fade, holdValue) {
  const startTime = nowTime + delay;
  param.cancelScheduledValues(startTime);
  param.setValueAtTime(delay <= 0 ? param.value : holdValue, startTime);
  param.linearRampToValueAtTime(target, startTime + fade);
}

/**
 * テスト分離用のファクトリ。公開エントリは既定インスタンス（default export）のみ。
 * @param {{
 *   now?: () => number,
 *   target?: EventTarget | null,
 * }} [options] `now` は `minInterval` の判定に使う現在時刻（秒）を返す関数、`target` はアクティベーションを拾う EventTarget
 */
export function createSoundSystem({
  now = () => performance.now() / 1000,
  target = typeof document === 'undefined' ? null : document,
} = {}) {
  let ctx = /** @type {AudioContext | null} */ (null);
  let ready = /** @type {PromiseWithResolvers<AudioContext>} */ (Promise.withResolvers());
  let readyPending = true;
  // 外に出すのは最初の running だけ。内部の ready は停止のたびに作り直すので、初期のものを捕まえておく
  const firstReady = ready.promise.then(() => {});
  // 最初のアクティベーション（入力イベント）で解決する。running になるかは待たない
  const activation = /** @type {PromiseWithResolvers<void>} */ (Promise.withResolvers());
  const activated = activation.promise;
  const cache = /** @type {WeakMap<object, Promise<AudioBuffer>>} */ (new WeakMap());
  let masterGain = /** @type {GainNode | null} */ (null);
  let muted = false;

  const onStateChange = () => {
    if (ctx == null) return;
    if (ctx.state === 'running') {
      ready.resolve(ctx);
      readyPending = false;
    } else if (!readyPending) {
      ready = Promise.withResolvers();
      readyPending = true;
    }
  };

  // 入力イベントの同期処理で AudioContext を作り、running でなければ resume を試す。
  // 停止（バックグラウンド・OS の割り込み）からの復帰にも使うため、リスナーは常設する
  const unlock = () => {
    activation.resolve();
    const audioCtx = (ctx ??= new AudioContext());
    audioCtx.onstatechange ||= onStateChange;
    if (audioCtx.state === 'running') {
      ready.resolve(audioCtx);
      readyPending = false;
      return;
    }
    // iOS Safari で再生開始まで resume() が解決しない挙動への対策。
    // resume() の解決は使わず、同じタスクで無音を開始して呼び水にする
    audioCtx.resume();
    playSilent(audioCtx);
  };

  if (target != null) {
    for (const type of ACTIVATION_EVENTS) {
      target.addEventListener(type, unlock, { capture: true, passive: true });
    }
  }

  /** @param {AudioContext} audioCtx */
  const getMasterGain = (audioCtx) => {
    if (masterGain == null) {
      masterGain = audioCtx.createGain();
      masterGain.gain.value = muted ? 0 : 1;
      masterGain.connect(audioCtx.destination);
    }
    return masterGain;
  };

  /** @param {boolean} nextMuted */
  const setMuted = (nextMuted) => {
    muted = nextMuted;
    if (ctx == null) return;
    const param = getMasterGain(ctx).gain;
    rampGain(param, muted ? 0 : 1, ctx.currentTime, 0, MIN_VOLUME_FADE, param.value);
  };

  /**
   * @param {AudioContext} audioCtx
   * @param {AudioSource} source
   * @returns {Promise<AudioBuffer>}
   */
  const load = (audioCtx, source) => {
    const hit = cache.get(source);
    if (hit != null) return hit;

    const task = Promise.resolve(source)
      .then((blob) => blob.arrayBuffer())
      .then((data) => audioCtx.decodeAudioData(data));
    cache.set(source, task);
    return task;
  };

  /**
   * @param {ChannelOptions} [channelOptions]
   * @returns {Channel}
   */
  const createChannel = (channelOptions = {}) => {
    let channelVolume = channelOptions.volume ?? 1;
    let channelGain = /** @type {GainNode | null} */ (null);
    const playingSet = /** @type {Set<Sound>} */ (new Set());

    /** @param {AudioContext} audioCtx */
    const getChannelGain = (audioCtx) => {
      if (channelGain == null) {
        channelGain = audioCtx.createGain();
        channelGain.gain.value = channelVolume;
        channelGain.connect(getMasterGain(audioCtx));
      }
      return channelGain;
    };

    /**
     * @param {number} value
     * @param {number} [delay]
     * @param {number} [duration]
     */
    const setChannelVolume = (value, delay = 0, duration = 0) => {
      const prev = channelVolume;
      channelVolume = value;
      if (ctx == null) return;
      rampGain(getChannelGain(ctx).gain, value, ctx.currentTime, delay, Math.max(duration, MIN_VOLUME_FADE), prev);
    };

    /**
     * @param {AudioSource} source
     * @param {SoundOptions} [soundOptions]
     * @returns {Sound}
     */
    const createSound = (source, soundOptions = {}) => {
      const baseVolume = soundOptions.baseVolume ?? 1;
      const loop = soundOptions.loop ?? false;
      const minInterval = soundOptions.minInterval ?? 0;

      let targetVolume = 1;
      let lastPlayedAt = -Infinity;
      let runId = 0;
      let gainNode = /** @type {GainNode | null} */ (null);
      let sourceNode = /** @type {AudioBufferSourceNode | null} */ (null);

      /** @param {AudioContext} audioCtx */
      const getSoundGain = (audioCtx) => {
        if (gainNode == null) {
          gainNode = audioCtx.createGain();
          gainNode.connect(getChannelGain(audioCtx));
        }
        return gainNode;
      };

      /**
       * @param {number} [delay]
       * @param {number} [volume]
       * @param {number} [duration]
       * @returns {Promise<boolean>}
       */
      const play = async (delay = 0, volume = 1, duration = 0) => {
        if (ctx == null) return false;
        const calledAt = now();
        if (minInterval > 0 && calledAt - lastPlayedAt < minInterval) return false;
        lastPlayedAt = calledAt;

        const myRun = ++runId;
        sourceNode?.stop();
        sourceNode = null;
        playingSet.add(sound);

        const audioCtx = await ready.promise;
        if (myRun !== runId) return false;

        const buffer = await load(audioCtx, source).catch((err) => {
          if (myRun === runId) playingSet.delete(sound);
          throw err;
        });
        if (myRun !== runId) return false;

        targetVolume = volume;
        const out = getSoundGain(audioCtx);
        const startTime = audioCtx.currentTime + delay;
        schedulePlayGain(out.gain, audioCtx.currentTime, startTime, baseVolume * volume, duration);

        const node = audioCtx.createBufferSource();
        node.buffer = buffer;
        const loopInfo = resolveLoop(loop, buffer.duration);
        if (loopInfo.enabled) {
          node.loop = true;
          node.loopStart = loopInfo.start;
          node.loopEnd = loopInfo.end;
        }
        node.connect(out);
        node.addEventListener('ended', () => {
          if (myRun !== runId) return;
          sourceNode = null;
          playingSet.delete(sound);
        });
        sourceNode = node;
        node.start(startTime);
        return true;
      };

      /**
       * @param {number} value
       * @param {number} [delay]
       * @param {number} [duration]
       */
      const volume = (value, delay = 0, duration = 0) => {
        const prev = baseVolume * targetVolume;
        targetVolume = value;
        if (ctx == null || gainNode == null) return;
        rampGain(gainNode.gain, baseVolume * targetVolume, ctx.currentTime, delay, Math.max(duration, MIN_VOLUME_FADE), prev);
      };

      /**
       * @param {number} [delay]
       * @param {number} [duration]
       */
      const stop = (delay = 0, duration = 0) => {
        if (!playingSet.has(sound)) return;
        if (sourceNode == null || ctx == null || (delay <= 0 && duration <= 0)) {
          runId++;
          sourceNode?.stop();
          sourceNode = null;
          playingSet.delete(sound);
          return;
        }
        const nowTime = ctx.currentTime;
        if (duration > 0) {
          rampGain(getSoundGain(ctx).gain, 0, nowTime, delay, duration, baseVolume * targetVolume);
        }
        sourceNode.stop(nowTime + delay + duration);
      };

      /** @type {Sound} */
      const sound = { play, volume, stop };
      return sound;
    };

    return {
      sound: createSound,
      volume: setChannelVolume,
      playing: () => [...playingSet],
      stop: (delay, duration) => playingSet.forEach((sound) => sound.stop(delay, duration)),
    };
  };

  return { activated, ready: firstReady, createChannel, setMuted };
}

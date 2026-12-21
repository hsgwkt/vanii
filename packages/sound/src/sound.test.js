import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import system from './index.js';
import { createSoundSystem } from './sound.js';

class FakeAudioParam {
  value = 1;
  /** @type {Array<{ op: string, value?: number, time: number }>} */
  events = [];

  /**
   * @param {number} value
   * @param {number} time
   */
  setValueAtTime(value, time) {
    this.value = value;
    this.events.push({ op: 'set', value, time });
  }

  /**
   * @param {number} value
   * @param {number} time
   */
  linearRampToValueAtTime(value, time) {
    this.events.push({ op: 'ramp', value, time });
  }

  /** @param {number} time */
  cancelScheduledValues(time) {
    this.events.push({ op: 'cancel', time });
  }
}

class FakeGainNode {
  gain = new FakeAudioParam();
  /** @type {unknown[]} */
  connected = [];
  disconnected = 0;

  /** @param {unknown} dest */
  connect(dest) {
    this.connected.push(dest);
  }

  disconnect() {
    this.disconnected++;
  }
}

class FakeBufferSource extends EventTarget {
  /** @type {AudioBuffer | null} */
  buffer = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  /** @type {unknown[]} */
  connected = [];
  disconnected = 0;
  /** @type {Array<{ when: number | undefined, offset: number | undefined }>} */
  starts = [];
  /** @type {Array<number | undefined>} */
  stops = [];

  /** @param {unknown} dest */
  connect(dest) {
    this.connected.push(dest);
  }

  disconnect() {
    this.disconnected++;
  }

  /**
   * @param {number} [when]
   * @param {number} [offset]
   */
  start(when, offset) {
    this.starts.push({ when, offset });
  }

  /** @param {number} [when] */
  stop(when) {
    this.stops.push(when);
  }

  finish() {
    this.dispatchEvent(new Event('ended'));
  }
}

/**
 * @typedef {{
 *   initialState?: AudioContextState,
 *   duration?: number,
 *   onDecode?: (data: ArrayBuffer) => number | Promise<number>,
 * }} FakeAudioContextOptions
 */

class FakeAudioContext extends EventTarget {
  /** @type {AudioContextState} */
  state;
  sampleRate = 44100;
  currentTime = 0;
  destination = { kind: 'destination' };
  resumeCalls = 0;
  /** @type {((ev: Event) => void) | null} */
  onstatechange = null;
  /** @type {ArrayBuffer[]} */
  decoded = [];
  /** @type {FakeBufferSource[]} */
  sources = [];
  /** @type {FakeGainNode[]} */
  gains = [];
  /** @type {FakeAudioContextOptions} */
  #options;

  /** @param {FakeAudioContextOptions} [options] */
  constructor(options = {}) {
    super();
    this.#options = options;
    this.state = options.initialState ?? 'suspended';
  }

  /** @param {AudioContextState} next */
  setState(next) {
    this.state = next;
    const event = new Event('statechange');
    this.onstatechange?.call(this, event);
    this.dispatchEvent(event);
  }

  async resume() {
    this.resumeCalls++;
  }

  /**
   * @param {ArrayBuffer} data
   * @returns {Promise<AudioBuffer>}
   */
  async decodeAudioData(data) {
    this.decoded.push(data);
    const duration = this.#options.onDecode != null ? await this.#options.onDecode(data) : (this.#options.duration ?? 10);
    return /** @type {AudioBuffer} */ (/** @type {unknown} */ ({ duration, byteLength: data.byteLength }));
  }

  /**
   * @param {number} channels
   * @param {number} length
   * @param {number} sampleRate
   */
  createBuffer(channels, length, sampleRate) {
    return /** @type {AudioBuffer} */ (/** @type {unknown} */ ({ channels, length, sampleRate }));
  }

  createBufferSource() {
    const node = new FakeBufferSource();
    this.sources.push(node);
    return /** @type {AudioBufferSourceNode} */ (/** @type {unknown} */ (node));
  }

  createGain() {
    const node = new FakeGainNode();
    this.gains.push(node);
    return /** @type {GainNode} */ (/** @type {unknown} */ (node));
  }
}

/**
 * @template T
 * @param {FakeAudioContextOptions} options
 * @param {(contexts: FakeAudioContext[]) => Promise<T>} fn
 * @returns {Promise<T>}
 */
async function withFakeAudioContext(options, fn) {
  const orig = globalThis.AudioContext;
  /** @type {FakeAudioContext[]} */
  const contexts = [];
  class PatchedAudioContext extends FakeAudioContext {
    constructor() {
      super(options);
      contexts.push(this);
    }
  }
  globalThis.AudioContext = /** @type {typeof AudioContext} */ (/** @type {unknown} */ (PatchedAudioContext));
  try {
    return await fn(contexts);
  } finally {
    globalThis.AudioContext = orig;
  }
}

/**
 * アクティベーションを手動で起こせるテスト用システム。
 * @param {{ now?: () => number }} [options]
 */
function createSystem(options = {}) {
  const target = new EventTarget();
  const system = createSoundSystem({ ...options, target });
  /** @param {string} [type] */
  const activate = (type = 'pointerdown') => {
    target.dispatchEvent(new Event(type));
  };
  return { ...system, activate };
}

describe('sound', () => {
  it('exports the sound system as default', () => {
    assert.equal(typeof system.activated.then, 'function');
    assert.equal(typeof system.ready.then, 'function');
    assert.equal(typeof system.createChannel, 'function');
    assert.equal(typeof system.setMuted, 'function');
    assert.equal('init' in system, false);
  });

  it('resolves activated on the first activation without waiting for running', async () => {
    await withFakeAudioContext({ initialState: 'suspended' }, async (contexts) => {
      const { activate, activated, ready } = createSystem();
      let activatedFlag = false;
      let readyFlag = false;
      activated.then(() => {
        activatedFlag = true;
      });
      ready.then(() => {
        readyFlag = true;
      });

      await Promise.resolve();
      assert.equal(activatedFlag, false);

      activate();
      await activated;
      assert.equal(activatedFlag, true);
      // running にならなくても activated は解決する（画面が音待ちで止まらない）
      assert.equal(readyFlag, false);
      assert.equal(contexts[0].state, 'suspended');

      activate('keydown');
      await activated;
      assert.equal(activatedFlag, true);
    });
  });

  it('ignores events other than activation events', async () => {
    await withFakeAudioContext({ initialState: 'suspended' }, async (contexts) => {
      const { activate } = createSystem();
      activate('mousemove');
      activate('scroll');
      assert.equal(contexts.length, 0);
    });
  });

  it('resolves ready on the first running and keeps it resolved', async () => {
    await withFakeAudioContext({ initialState: 'suspended' }, async (contexts) => {
      const { activate, ready } = createSystem();
      let resolved = false;
      ready.then(() => {
        resolved = true;
      });

      activate();
      await Promise.resolve();
      assert.equal(resolved, false);

      contexts[0].setState('running');
      await ready;
      assert.equal(resolved, true);

      // 停止しても外に出す ready は解決済みのまま（停止のたびに解決し直さない）
      contexts[0].setState('suspended');
      await ready;
      assert.equal(resolved, true);
    });
  });

  it('resolves ready when the context starts running immediately', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async () => {
      const { activate, ready } = createSystem();
      activate();
      await ready;
    });
  });

  it('reuses the AudioContext and retries resume while not running', async () => {
    await withFakeAudioContext({ initialState: 'suspended' }, async (contexts) => {
      const { activate } = createSystem();
      activate();
      activate();
      assert.equal(contexts.length, 1);
      assert.equal(contexts[0].resumeCalls, 2);
      assert.equal(contexts[0].sources.length, 2);
      assert.equal(contexts[0].sources[0].starts.length, 1);
      assert.equal(contexts[0].sources[1].starts.length, 1);
    });
  });

  it('does nothing while the context is running', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      const { activate } = createSystem();
      activate();
      activate();
      assert.equal(contexts.length, 1);
      assert.equal(contexts[0].resumeCalls, 0);
      assert.equal(contexts[0].sources.length, 0);
    });
  });

  it('waits for running again after the context is suspended', async () => {
    await withFakeAudioContext({ initialState: 'running', duration: 1 }, async (contexts) => {
      const { activate, createChannel } = createSystem();
      activate();
      const ctx = contexts[0];
      const sound = createChannel().sound(new Blob([new Uint8Array([1])]));

      ctx.setState('suspended');
      const played = sound.play();
      await Promise.resolve();
      assert.equal(ctx.sources.length, 0);

      ctx.setState('running');
      assert.equal(await played, true);
      assert.equal(ctx.sources.length, 1);
    });
  });

  it('routes sounds through channel GainNodes and applies channel volume', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      let t = 0;
      const { activate, createChannel } = createSystem({ now: () => t });
      activate();
      const ctx = contexts[0];

      const bgm = createChannel({ volume: 0.8 });
      const se = createChannel({ volume: 0.5 });

      const track = bgm.sound(new Blob([new Uint8Array([1])]));
      const tap = se.sound(new Blob([new Uint8Array([2])]));

      await track.play();
      await tap.play();

      // soundGain(0) -> bgmGain(1) -> masterGain(2) -> destination
      // soundGain(3) -> seGain(4) -> masterGain
      const bgmGain = ctx.gains[1];
      const masterGain = ctx.gains[2];
      const seGain = ctx.gains[4];
      assert.equal(bgmGain.gain.value, 0.8);
      assert.equal(seGain.gain.value, 0.5);
      assert.deepEqual(bgmGain.connected, [masterGain]);
      assert.deepEqual(seGain.connected, [masterGain]);
      assert.deepEqual(masterGain.connected, [ctx.destination]);
      assert.deepEqual(ctx.gains[0].connected, [bgmGain]);
      assert.deepEqual(ctx.gains[3].connected, [seGain]);

      ctx.currentTime = 2;
      bgm.volume(0.2, 0.5, 1.0);
      assert.deepEqual(bgmGain.gain.events, [
        { op: 'cancel', time: 2.5 },
        { op: 'set', value: 0.8, time: 2.5 },
        { op: 'ramp', value: 0.2, time: 3.5 },
      ]);

      // duration 省略時もノイズ対策として最小 0.05 秒でランプする
      bgm.volume(0.6);
      assert.deepEqual(bgmGain.gain.events.slice(-3), [
        { op: 'cancel', time: 2 },
        { op: 'set', value: 0.8, time: 2 },
        { op: 'ramp', value: 0.6, time: 2.05 },
      ]);
    });
  });

  it('mutes and unmutes the master gain', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      const { activate, createChannel, setMuted } = createSystem();
      activate();
      const ctx = contexts[0];
      const se = createChannel();
      const s = se.sound(new Blob([new Uint8Array([1])]));
      await s.play();

      // soundGain(0) -> channelGain(1) -> masterGain(2) -> destination
      const master = ctx.gains[2];
      setMuted(true);
      assert.deepEqual(master.gain.events, [
        { op: 'cancel', time: 0 },
        { op: 'set', value: 1, time: 0 },
        { op: 'ramp', value: 0, time: 0.05 },
      ]);

      ctx.currentTime = 1;
      master.gain.value = 0;
      setMuted(false);
      assert.deepEqual(master.gain.events.slice(-3), [
        { op: 'cancel', time: 1 },
        { op: 'set', value: 0, time: 1 },
        { op: 'ramp', value: 1, time: 1.05 },
      ]);
    });
  });

  it('keeps the muted state set before activation', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      const { activate, createChannel, setMuted } = createSystem();
      setMuted(true);
      activate();
      const ctx = contexts[0];
      const se = createChannel();
      await se.sound(new Blob([new Uint8Array([1])])).play();

      const master = ctx.gains[2];
      assert.deepEqual(master.connected, [ctx.destination]);
      assert.equal(master.gain.value, 0);
    });
  });

  it('plays with the given volume and fade-in, and does not carry volume over', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      let t = 0;
      const { activate, createChannel } = createSystem({ now: () => t });
      activate();
      const ctx = contexts[0];
      const bgm = createChannel();
      const track = bgm.sound(new Blob([new Uint8Array([1])]));

      await track.play(0, 0.8, 0.4);
      const soundGain = ctx.gains[0];
      assert.deepEqual(soundGain.gain.events, [
        { op: 'cancel', time: 0 },
        { op: 'set', value: 0, time: 0 },
        { op: 'ramp', value: 0.8, time: 0.4 },
      ]);

      // 再生中の volume() は現在の実効値から変化する
      ctx.currentTime = 1;
      soundGain.gain.value = 0.8;
      track.volume(0.2, 0, 0.5);
      assert.deepEqual(soundGain.gain.events.slice(-3), [
        { op: 'cancel', time: 1 },
        { op: 'set', value: 0.8, time: 1 },
        { op: 'ramp', value: 0.2, time: 1.5 },
      ]);

      // 次の play は既定の volume: 1 で開始し、前の音量を引き継がない
      await track.play();
      assert.deepEqual(soundGain.gain.events.slice(-2), [
        { op: 'cancel', time: 1 },
        { op: 'set', value: 1, time: 1 },
      ]);
    });
  });

  it('multiplies baseVolume with the per-play volume', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      const { activate, createChannel } = createSystem();
      activate();
      const ctx = contexts[0];
      const bgm = createChannel();
      const track = bgm.sound(new Blob([new Uint8Array([1])]), { baseVolume: 0.5 });

      await track.play(0, 0.8, 0.4);
      const soundGain = ctx.gains[0];
      assert.deepEqual(soundGain.gain.events, [
        { op: 'cancel', time: 0 },
        { op: 'set', value: 0, time: 0 },
        { op: 'ramp', value: 0.4, time: 0.4 },
      ]);

      // volume() の値も baseVolume に掛ける倍率
      ctx.currentTime = 1;
      soundGain.gain.value = 0.4;
      track.volume(0.2, 0, 0.5);
      assert.deepEqual(soundGain.gain.events.slice(-3), [
        { op: 'cancel', time: 1 },
        { op: 'set', value: 0.4, time: 1 },
        { op: 'ramp', value: 0.1, time: 1.5 },
      ]);
    });
  });

  it('does not overlap same sound, enforces minInterval and returns false when ignored', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      let t = 0;
      const { activate, createChannel } = createSystem({ now: () => t });
      activate();
      const ctx = contexts[0];

      const se = createChannel();
      const tap = se.sound(new Blob([new Uint8Array([1])]), { minInterval: 0.1 });

      assert.equal(await tap.play(), true);
      assert.equal(ctx.sources.length, 1);

      // 0.05 秒後の連発は false で無視され、前の再生も止まらない
      t = 0.05;
      assert.equal(await tap.play(), false);
      assert.equal(ctx.sources.length, 1);
      assert.equal(ctx.sources[0].stops.length, 0);

      // 0.1 秒以上経過すれば前の再生を止めて新しく鳴る
      t = 0.1;
      assert.equal(await tap.play(), true);
      assert.equal(ctx.sources.length, 2);
      assert.equal(ctx.sources[0].stops.length, 1);
      assert.deepEqual(se.playing(), [tap]);
    });
  });

  it('schedules delayed play and tracks channel.playing()', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      const { activate, createChannel } = createSystem();
      activate();
      const ctx = contexts[0];
      ctx.currentTime = 1;

      const se = createChannel();
      const s = se.sound(new Blob([new Uint8Array([1])]));

      assert.equal(await s.play(0.5), true);
      assert.deepEqual(se.playing(), [s]);
      assert.deepEqual(ctx.sources[0].starts, [{ when: 1.5, offset: undefined }]);

      ctx.sources[0].finish();
      assert.deepEqual(se.playing(), []);
    });
  });

  it('supports delayed/faded stop and immediate stop', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      const { activate, createChannel } = createSystem();
      activate();
      const ctx = contexts[0];

      const bgm = createChannel();
      const track = bgm.sound(new Blob([new Uint8Array([1])]));

      await track.play(0, 0.5);
      ctx.currentTime = 2;
      track.stop(0.5, 1.0);

      const firstGain = ctx.gains[0];
      assert.deepEqual(firstGain.gain.events.slice(-3), [
        { op: 'cancel', time: 2.5 },
        { op: 'set', value: 0.5, time: 2.5 },
        { op: 'ramp', value: 0, time: 3.5 },
      ]);
      assert.deepEqual(ctx.sources[0].stops, [3.5]);
      // フェードアウト中はまだ playing() に残る
      assert.deepEqual(bgm.playing(), [track]);

      ctx.sources[0].finish();
      assert.deepEqual(bgm.playing(), []);

      // 再 play は既定の volume: 1（前回の 0.5 を引き継がない）
      await track.play();
      assert.equal(ctx.gains.length, 3);
      assert.deepEqual(firstGain.gain.events.slice(-2), [
        { op: 'cancel', time: 2 },
        { op: 'set', value: 1, time: 2 },
      ]);

      // 即時 stop は同期的に playing() から外れる
      track.stop();
      assert.deepEqual(bgm.playing(), []);
      assert.equal(ctx.sources[1].stops.length, 1);
    });
  });

  it('ignores play before activation and waits for running after activation', async () => {
    await withFakeAudioContext({ initialState: 'suspended', duration: 10 }, async (contexts) => {
      const { activate, createChannel } = createSystem();
      const ch = createChannel();

      const dropped = ch.sound(new Blob([new Uint8Array([1])]));

      // アクティベーション前は false で無視され、playing() にも入らない
      assert.equal(await dropped.play(), false);
      assert.deepEqual(ch.playing(), []);

      activate();
      const ctx = contexts[0];

      // アクティベーション直後（まだ running でない）は受け付けて running を待つ
      const accepted = ch.sound(new Blob([new Uint8Array([2])]));
      const pAccepted = accepted.play();
      assert.deepEqual(ch.playing(), [accepted]);

      // running になるまでは再生を開始しない（sources[0] はアクティベーション時の無音 1 サンプル）
      assert.equal(ctx.sources.length, 1);

      ctx.setState('running');
      assert.equal(await pAccepted, true);
      assert.deepEqual(ch.playing(), [accepted]);

      // sources[0] は無音 1 サンプル、sources[1] が accepted
      assert.equal(ctx.sources.length, 2);
      assert.deepEqual(ctx.sources[1].starts, [{ when: 0, offset: undefined }]);
    });
  });

  it('cancels a pending play on stop while loading', async () => {
    /** @type {PromiseWithResolvers<number> | null} */
    let decodeGate = null;
    /** @type {PromiseWithResolvers<void>} */
    const decodeStarted = Promise.withResolvers();
    await withFakeAudioContext(
      {
        initialState: 'running',
        onDecode: () => {
          decodeGate = Promise.withResolvers();
          decodeStarted.resolve();
          return decodeGate.promise;
        },
      },
      async (contexts) => {
        const { activate, createChannel } = createSystem();
        activate();
        const ctx = contexts[0];

        const bgm = createChannel();
        const a = bgm.sound(new Blob([new Uint8Array([1])]));

        const pa = a.play();
        await decodeStarted.promise;
        assert.deepEqual(bgm.playing(), [a]);
        a.stop();
        assert.deepEqual(bgm.playing(), []);
        /** @type {PromiseWithResolvers<number>} */ (/** @type {unknown} */ (decodeGate)).resolve(10);
        assert.equal(await pa, false);
        assert.equal(ctx.sources.length, 0);
      },
    );
  });

  it('caches decoded buffer by passed source object across sounds', async () => {
    await withFakeAudioContext({ initialState: 'running' }, async (contexts) => {
      const { activate, createChannel } = createSystem();
      activate();
      const ctx = contexts[0];

      const se = createChannel();
      const blob = new Blob([new Uint8Array([1, 2, 3])]);
      const s1 = se.sound(blob);
      const s2 = se.sound(blob);

      await Promise.all([s1.play(), s2.play()]);
      assert.equal(ctx.decoded.length, 1);
      assert.equal(ctx.sources[0].buffer, ctx.sources[1].buffer);

      const promise = Promise.resolve(new Blob([new Uint8Array([4, 5])]));
      const p1 = se.sound(promise);
      const p2 = se.sound(promise);
      await Promise.all([p1.play(), p2.play()]);
      assert.equal(ctx.decoded.length, 2);
      assert.equal(ctx.sources[2].buffer, ctx.sources[3].buffer);
    });
  });

  it('supports loop: true and partial loop start/end options', async () => {
    await withFakeAudioContext({ initialState: 'running', duration: 10 }, async (contexts) => {
      const { activate, createChannel } = createSystem();
      activate();
      const ctx = contexts[0];
      const bgm = createChannel();

      const full = bgm.sound(new Blob([new Uint8Array([1])]), { loop: true });
      const fromStart = bgm.sound(new Blob([new Uint8Array([2])]), { loop: { start: 3 } });
      const toEnd = bgm.sound(new Blob([new Uint8Array([3])]), { loop: { end: 6 } });

      await full.play();
      await fromStart.play();
      await toEnd.play();

      assert.equal(ctx.sources[0].loop, true);
      assert.equal(ctx.sources[0].loopStart, 0);
      assert.equal(ctx.sources[0].loopEnd, 10);

      assert.equal(ctx.sources[1].loop, true);
      assert.equal(ctx.sources[1].loopStart, 3);
      assert.equal(ctx.sources[1].loopEnd, 10);

      assert.equal(ctx.sources[2].loop, true);
      assert.equal(ctx.sources[2].loopStart, 0);
      assert.equal(ctx.sources[2].loopEnd, 6);
    });
  });

  it('rejects and clears playing() when decoding fails', async () => {
    await withFakeAudioContext(
      {
        initialState: 'running',
        onDecode: () => {
          throw new Error('decode failed');
        },
      },
      async () => {
        const { activate, createChannel } = createSystem();
        activate();
        const ch = createChannel();
        const s = ch.sound(new Blob([new Uint8Array([1])]));

        await assert.rejects(() => s.play(), /decode failed/);
        assert.deepEqual(ch.playing(), []);
      },
    );
  });
});

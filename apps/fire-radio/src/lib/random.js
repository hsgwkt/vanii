/** @type {number} */
let currentSeed = rngSeed();

/**
 * 生成用の状態。渡された値を int32 に切らず、そのまま次の一歩へ足す。
 * @param {number} seed
 */
export function setRngSeed(seed) {
  currentSeed = seed;
}

/**
 * Mulberry32 の一歩。
 * @param {number} state
 * @returns {{ state: number, value: number }}
 */
function mulberryStep(state) {
  const next = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { state: next, value: ((t ^ (t >>> 14)) >>> 0) / 0x100000000 };
}

/**
 * 乱数を生成する (Mulberry32)
 * @returns {number} 0-1の乱数
 */
export function random() {
  const step = mulberryStep(currentSeed);
  currentSeed = step.state;
  return step.value;
}

/**
 * グローバル状態を進めない Mulberry32。seed は最初に int32 へ切る。
 * @param {number} seed
 * @returns {() => number}
 */
export function mulberry32(seed) {
  let state = seed | 0;
  return () => {
    const step = mulberryStep(state);
    state = step.state;
    return step.value;
  };
}

/**
 * sin ハッシュの小数部。0 以上 1 未満。
 * @param {number} seed
 * @returns {number}
 */
export function hash01(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * FNV-1a の 32bit。
 * @param {string} text
 * @returns {number}
 */
export function fnv1a32(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return hash >>> 0;
}

/**
 * 乱数をシードに変換する
 * @param {number} num 0-1の乱数
 */
export function rngSeed(num = Math.random()) {
  return Math.floor(num * 0x100000000);
}

/**
 * @template {{length: number, [index: number]: unknown}} T
 * @param {T} items
 */
export function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

/**
 * 共有 URL に載せるトークン。ステージキーの 32bit ハッシュとシードを固定キーで XOR し、
 * ステージ部はシードから作ったマスクで撹拌する。2つの 32bit 値を BigInt にまとめ、
 * 36進数の1文字列にする。復元できる難読化で、改ざん検出はしない。
 * 方式を変えるときは SCRAMBLE_KEY を変える（古いトークンは復号できなくなる）。
 */

import { fnv1a32 } from '../lib/random.js';
import { stageList } from './stages.js';

const SCRAMBLE_KEY = 0x6d2b79f5;
// (2^64 - 1) を 36 進数にしたときの長さ
const MAX_TOKEN_LENGTH = 13;
const MAX_TOKEN_VALUE = 0xffffffffffffffffn;

/**
 * 32bit の拡散。シードを変えたときにステージ部も大きく変えるために使う。
 * @param {number} value
 * @returns {number}
 */
function mix32(value) {
  let x = value | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}

/**
 * base36 の文字列を BigInt にする。BigInt() は base36 を解釈しないため自前で読む。
 * @param {string} text
 * @returns {bigint | null}
 */
function parseBase36(text) {
  if (!/^[0-9a-z]+$/.test(text)) return null;

  let value = 0n;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const digit = code <= 57 ? code - 48 : code - 87;
    value = value * 36n + BigInt(digit);
  }
  return value;
}

/** @type {Map<string, number>} */
const stageHashes = new Map(stageList.map((stage) => [stage.key, fnv1a32(stage.key)]));

/** @type {Map<number, string>} */
const stageByHash = new Map(stageList.map((stage) => [fnv1a32(stage.key), stage.key]));

/**
 * @param {string} stage
 * @param {number} seed
 * @returns {string}
 */
export function encodeShare(stage, seed) {
  const hash = stageHashes.get(stage);
  if (hash == null) throw new Error(`Unknown stage: ${stage}`);

  const seedCode = ((seed >>> 0) ^ SCRAMBLE_KEY) >>> 0;
  const stageCode = (hash ^ mix32(seedCode)) >>> 0;
  const packed = (BigInt(stageCode) << 32n) | BigInt(seedCode);
  return packed.toString(36);
}

/**
 * @param {string} token
 * @returns {ShareLink | null}
 */
export function decodeShare(token) {
  if (typeof token !== 'string' || token.length > MAX_TOKEN_LENGTH) return null;

  const packed = parseBase36(token);
  if (packed == null || packed > MAX_TOKEN_VALUE) return null;

  const stageCode = Number(packed >> 32n);
  const seedCode = Number(packed & 0xffffffffn);
  const stage = stageByHash.get((stageCode ^ mix32(seedCode)) >>> 0);
  if (stage == null) return null;

  return { stage, seed: (seedCode ^ SCRAMBLE_KEY) >>> 0 };
}

/**
 * プレイ画面・クリア画面のシェア本文を作る（画像あり・なし共通）。
 * アシスト有無や BEST 表記はテキストに含めず、時間部分は時間有効時（time != null）のみ付与する。
 *
 * @param {{
 *   name: string,
 *   subtitle: string,
 *   cleared: boolean,
 *   time: string | null,
 * }} params
 * @returns {string}
 */
export function formatShareText({ name, subtitle, cleared, time }) {
  const title = subtitle ? `${name} ${subtitle}` : name;
  if (!cleared) return `#FIRERADIO ${title} に挑戦中！`;
  const suffix = time == null ? '' : `（${time}）`;
  return `#FIRERADIO ${title} をクリア！${suffix}`;
}

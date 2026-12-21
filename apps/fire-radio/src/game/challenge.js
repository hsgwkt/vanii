import { mulberry32 } from '../lib/random.js';

const CHALLENGE_4 = /** @type {const} */ ([
  ['normal', 'colorCell', 'colorDiff'],
  ['jigsaw', 'colorCell', 'colorDiff'],
  ['none', 'colorCell', 'colorDiff'],
  ['normal', 'colorCell', 'colorSame'],
  ['jigsaw', 'colorCell', 'colorSame'],
  ['none', 'colorCell', 'colorSame'],
  ['normal', 'colorCell', 'colorSum'],
  ['jigsaw', 'colorCell', 'colorSum'],
  ['none', 'colorCell', 'colorSum'],
  ['jigsaw', 'colorCell', 'secretSum'],
  ['none', 'colorCell', 'secretSum'],
  ['jigsaw', 'colorDiff', 'colorSame'],
  ['none', 'colorDiff', 'colorSame'],
  ['normal', 'colorDiff', 'colorSum'],
  ['none', 'colorDiff', 'colorSum'],
  ['normal', 'colorDiff', 'secretSum'],
  ['jigsaw', 'colorDiff', 'secretSum'],
  ['none', 'colorSame', 'colorSum'],
  ['jigsaw', 'colorSame', 'secretRank'],
  ['jigsaw', 'colorSame', 'secretSum'],
  ['jigsaw', 'secretRank', 'secretSum'],
  ['normal', 'colorCell', 'colorDiff', 'secretSum'],
  ['jigsaw', 'colorCell', 'colorDiff', 'secretSum'],
  ['normal', 'colorCell', 'colorSame', 'secretSum'],
  ['jigsaw', 'colorCell', 'colorSame', 'secretSum'],
  ['normal', 'colorCell', 'colorSame', 'colorSum'],
  ['jigsaw', 'colorCell', 'colorSame', 'colorSum'],
  ['normal', 'colorDiff', 'colorSame', 'colorSum'],
  ['none', 'colorDiff', 'colorSame', 'colorSum'],
  ['jigsaw', 'colorDiff', 'colorSame', 'secretSum'],
  ['jigsaw', 'colorCell', 'colorSum', 'secretSum'],
]);

const CHALLENGE_6 = /** @type {const} */ ([
  ['normal', 'knight', 'colorCell'],
  ['jigsaw', 'knight', 'colorCell'],
  ['none', 'knight', 'colorCell'],
  ['none', 'knight', 'colorDiff'],
  ['none', 'knight', 'colorSame'],
  ['normal', 'knight', 'secretRank'],
  ['jigsaw', 'knight', 'secretRank'],
  ['none', 'knight', 'secretRank'],
  ['jigsaw', 'knight', 'secretSum'],
  ['normal', 'knight', 'colorCell', 'colorDiff'],
  ['none', 'knight', 'colorCell', 'colorDiff'],
  ['normal', 'knight', 'colorCell', 'colorSame'],
  ['none', 'knight', 'colorCell', 'colorSame'],
  ['normal', 'knight', 'colorCell', 'secretRank'],
  ['jigsaw', 'knight', 'colorCell', 'secretRank'],
  ['none', 'knight', 'colorCell', 'secretRank'],
  ['jigsaw', 'knight', 'colorCell', 'secretSum'],
  ['jigsaw', 'knight', 'colorDiff', 'colorSame'],
  ['none', 'knight', 'colorDiff', 'colorSame'],
  ['normal', 'knight', 'colorSame', 'secretRank'],
  ['jigsaw', 'knight', 'colorSame', 'secretRank'],
  ['jigsaw', 'knight', 'colorSame', 'secretSum'],
  ['normal', 'knight', 'secretRank', 'secretSum'],
  ['jigsaw', 'knight', 'secretRank', 'secretSum'],
  ['none', 'knight', 'secretRank', 'secretSum'],
]);

/**
 * チャレンジで許可する組み合わせの一覧。
 * @param {number} size
 * @returns {readonly (readonly string[])[]}
 */
export function challengeCandidates(size) {
  return size === 6 ? CHALLENGE_6 : CHALLENGE_4;
}

/**
 * チャレンジ用の Spec をシードから決める。
 * 監査済みの組み合わせ候補から1つ選び、最大削減と手がかり下限にする。
 * @param {number} size
 * @param {number} seed
 * @returns {Spec}
 */
export function randomSpec(size, seed) {
  const rng = mulberry32((seed ^ (size === 6 ? 0x9e3779b9 : 0)) | 0);
  const candidates = challengeCandidates(size);
  const picked = candidates[Math.floor(rng() * candidates.length)];
  const [regionType, ...features] = picked;

  return {
    size,
    regionType: /** @type {RegionType} */ (regionType),
    knight: features.includes('knight'),
    colorCell: features.includes('colorCell'),
    colorDiff: features.includes('colorDiff'),
    colorSame: features.includes('colorSame'),
    colorSum: features.includes('colorSum'),
    secretRank: features.includes('secretRank'),
    secretSum: features.includes('secretSum'),
    minCellCount: 0,
    minClueCount: size === 4 ? 6 : 8,
  };
}

/**
 * ローカル日付を YYYYMMDD の数値にする。
 * @param {Date} [date]
 */
export function dailySeed(date = new Date()) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/**
 * デイリーの YYYYMMDD シードを `YYYY.MM.DD` 表記へ変換する。妥当な暦日でなければ null。
 * @param {number} seed
 * @returns {string | null}
 */
export function formatDailySeedDate(seed) {
  if (!Number.isInteger(seed) || seed < 10101 || seed > 99991231) return null;
  const year = Math.floor(seed / 10000);
  const month = Math.floor((seed % 10000) / 100);
  const day = seed % 100;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(year, month - 1, day);
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) return null;
  return `${String(year).padStart(4, '0')}.${String(month).padStart(2, '0')}.${String(day).padStart(2, '0')}`;
}

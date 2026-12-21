import { digitRankPatterns } from './digit.js';

export const RANK_PATTERN_COUNT = digitRankPatterns.length;
export const ALL_RANKS_MASK = (1 << RANK_PATTERN_COUNT) - 1;

/**
 * 2 つのスートのランクが秘密数字の手がかりを満たすか。
 * @param {SecretRankClue | SecretSumClue} clue
 * @param {number[]} rank
 * @param {number} d1
 * @param {number} d2
 * @returns {boolean}
 */
export function rankPairOk(clue, rank, d1, d2) {
  return clue.kind === 'secret-rank' ? rank[d1] > rank[d2] : rank[d1] + rank[d2] === clue.sum;
}

/**
 * 両端が決まっている手がかりでパターンを絞る。端点に空白が入ったら 0。
 * @param {number} mask
 * @param {Clue} clue
 * @param {number} d1
 * @param {number} d2
 * @returns {number}
 */
export function filterRankMask(mask, clue, d1, d2) {
  if (d1 <= 0 || d2 <= 0) return 0;
  if (clue.kind !== 'secret-rank' && clue.kind !== 'secret-sum') return mask;
  for (let p = 0; p < RANK_PATTERN_COUNT; p++) {
    if ((mask & (1 << p)) === 0) continue;
    if (!rankPairOk(clue, digitRankPatterns[p], d1, d2)) mask &= ~(1 << p);
  }
  return mask;
}

/**
 * すでに決まっているマスだけで絞り込んだパターン。
 * @param {Clue[]} clues
 * @param {number[]} cells
 * @returns {number}
 */
export function initialRankMask(clues, cells) {
  let mask = ALL_RANKS_MASK;
  for (let c = 0; c < clues.length; c++) {
    const clue = clues[c];
    if (clue.kind === 'secret-rank') {
      const g = cells[clue.greater];
      const l = cells[clue.less];
      if (g === 0 || l === 0) return 0;
      if (g > 0 && l > 0) mask = filterRankMask(mask, clue, g, l);
    } else if (clue.kind === 'secret-sum') {
      const d1 = cells[clue.idx1];
      const d2 = cells[clue.idx2];
      if (d1 === 0 || d2 === 0) return 0;
      if (d1 > 0 && d2 > 0) {
        mask = filterRankMask(mask, clue, d1, d2);
      } else if (d1 > 0 || d2 > 0) {
        mask = filterKnownSumMask(mask, clue, d1 > 0 ? d1 : d2);
      }
    }
  }
  return mask;
}

/**
 * 片端だけ決まっている秘密和で、必要なランクの相手が存在しないパターンを落とす。
 * @param {number} mask
 * @param {SecretSumClue} clue
 * @param {number} known
 * @returns {number}
 */
function filterKnownSumMask(mask, clue, known) {
  for (let p = 0; p < RANK_PATTERN_COUNT; p++) {
    if ((mask & (1 << p)) === 0) continue;
    const rank = digitRankPatterns[p];
    const need = clue.sum - rank[known];
    let found = false;
    for (let other = 1; other <= 4; other++) {
      if (other !== known && rank[other] === need) {
        found = true;
        break;
      }
    }
    if (!found) mask &= ~(1 << p);
  }
  return mask;
}

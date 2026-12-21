import { colorCellBroken } from './clues/color-cell.js';
import { colorDiffBroken } from './clues/color-diff.js';
import { colorSameBroken } from './clues/color-same.js';
import { colorSumBroken } from './clues/color-sum.js';

/**
 * 部分盤で色の手がかりが破れているか。規則は clues/ 側に置く。
 * @param {Clue} clue
 * @param {number} size
 * @param {number[]} cells
 * @returns {boolean}
 */
export function clueBroken(clue, size, cells) {
  if (clue.kind === 'color-cell') return colorCellBroken(clue, cells);
  if (clue.kind === 'color-diff') return colorDiffBroken(clue, cells);
  if (clue.kind === 'color-same') return colorSameBroken(clue, cells);
  if (clue.kind === 'color-sum') return colorSumBroken(clue, size, cells);
  return false;
}

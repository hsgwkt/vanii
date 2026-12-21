import { isRed } from '../digit.js';

/**
 * @param {number} size
 * @param {number[]} cells
 */
export function createColorCellClues(size, cells) {
  const clues = /** @type {ColorCellClue[]} */ ([]);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const digit = cells[idx];
      if (digit <= 0) continue;

      clues.push({ kind: 'color-cell', idx, red: isRed(digit) });
    }
  }

  return clues;
}

/**
 * 未入力は範囲内。固定空白と違う色は破れ。
 * @param {ColorCellClue} clue
 * @param {number[]} cells
 * @returns {boolean}
 */
export function colorCellBroken(clue, cells) {
  const digit = cells[clue.idx];
  return digit !== -1 && (digit === 0 || isRed(digit) !== clue.red);
}

/**
 * 外れたマス。未入力は範囲内。
 * @param {ColorCellClue} clue
 * @param {number[]} cells
 * @returns {number[]}
 */
export function checkColorCellClue(clue, cells) {
  return colorCellBroken(clue, cells) ? [clue.idx] : [];
}

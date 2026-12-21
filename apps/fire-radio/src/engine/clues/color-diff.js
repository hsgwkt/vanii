import { isRed } from '../digit.js';

const dirs = [
  [0, 1],
  [1, 0],
];

/**
 * @param {number} size
 * @param {number[]} cells
 */
export function createColorDiffClues(size, cells) {
  const clues = /** @type {ColorDiffClue[]} */ ([]);

  for (let r1 = 0; r1 < size; r1++) {
    for (let c1 = 0; c1 < size; c1++) {
      const idx1 = r1 * size + c1;
      const digit1 = cells[idx1];
      if (digit1 <= 0) continue;

      const red = isRed(digit1);

      for (const [dr, dc] of dirs) {
        const r2 = r1 + dr;
        const c2 = c1 + dc;
        if (r2 < 0 || size <= r2 || c2 < 0 || size <= c2) continue;

        const idx2 = r2 * size + c2;
        const digit2 = cells[idx2];
        if (digit2 <= 0) continue;
        if (isRed(digit2) === red) continue;

        clues.push({ kind: 'color-diff', idx1, idx2 });
      }
    }
  }

  return clues;
}

/**
 * 片方でも未入力なら範囲内。固定空白か同じ色なら破れ。
 * @param {ColorDiffClue} clue
 * @param {number[]} cells
 * @returns {boolean}
 */
export function colorDiffBroken(clue, cells) {
  const digit1 = cells[clue.idx1];
  const digit2 = cells[clue.idx2];
  if (digit1 === 0 || digit2 === 0) return true;
  if (digit1 < 0 || digit2 < 0) return false;
  return isRed(digit1) === isRed(digit2);
}

/**
 * 片方でも未入力なら範囲内。固定空白か同じ色なら両端。
 * @param {ColorDiffClue} clue
 * @param {number[]} cells
 * @returns {number[]}
 */
export function checkColorDiffClue(clue, cells) {
  return colorDiffBroken(clue, cells) ? [clue.idx1, clue.idx2] : [];
}

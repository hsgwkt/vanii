import { isRed } from '../digit.js';
import { getGrid } from '../grid.js';

/**
 * @param {number} size
 * @param {number[]} cells
 */
export function createColorSumClues(size, cells) {
  const clues = /** @type {ColorSumClue[]} */ ([]);
  const grid = getGrid(size);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const digit = cells[idx];
      if (digit <= 0) continue;

      const red = isRed(digit);
      let sum = 1;

      for (const idx2 of grid.aroundCellIdxs[idx]) {
        const digit2 = cells[idx2];
        if (digit2 <= 0) continue;
        if (isRed(digit2) === red) sum++;
      }

      clues.push({ kind: 'color-sum', idx, sum });
    }
  }

  return clues;
}

/**
 * 同色数の手がかりが、まだ埋まっていないマスを考えても成り立たない。
 * @param {ColorSumClue} clue
 * @param {number} size
 * @param {number[]} cells
 * @returns {boolean}
 */
export function colorSumBroken(clue, size, cells) {
  const center = cells[clue.idx];
  if (center === 0) return true;

  const neighbors = getGrid(size).aroundCellIdxs[clue.idx];
  let red = 0;
  let black = 0;
  let empty = 0;
  for (let i = 0; i < neighbors.length; i++) {
    const digit = cells[neighbors[i]];
    if (digit === 0) continue;
    if (digit < 0) empty++;
    else if (isRed(digit)) red++;
    else black++;
  }

  if (center < 0) {
    const redOk = red + 1 <= clue.sum && red + 1 + empty >= clue.sum;
    const blackOk = black + 1 <= clue.sum && black + 1 + empty >= clue.sum;
    return !redOk && !blackOk;
  }
  const match = (isRed(center) ? red : black) + 1;
  return !(match <= clue.sum && match + empty >= clue.sum);
}

/**
 * 固定空白は数えない。未入力はまだ埋まる枠。外れたら中心と数に入るマス。
 * @param {ColorSumClue} clue
 * @param {number} size
 * @param {number[]} cells
 * @returns {number[]}
 */
export function checkColorSumClue(clue, size, cells) {
  if (cells[clue.idx] === 0) return [clue.idx];
  if (!colorSumBroken(clue, size, cells)) return [];

  const related = [clue.idx];
  for (const idx of getGrid(size).aroundCellIdxs[clue.idx]) {
    if (cells[idx] !== 0) related.push(idx);
  }
  return related;
}

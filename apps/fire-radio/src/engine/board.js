import { mapRange } from '../lib/array.js';
import { conflictCells } from './solver.js';

/**
 * @param {Clue[]} clues
 * @param {number} index
 * @returns {boolean | null}
 */
export function colorCellAt(clues, index) {
  for (let i = 0; i < clues.length; i++) {
    const clue = clues[i];
    if (clue.kind === 'color-cell' && clue.idx === index) return clue.red;
  }
  return null;
}

/**
 * @param {Clue[]} clues
 * @param {number} index
 * @returns {number | null}
 */
export function colorSumAt(clues, index) {
  for (let i = 0; i < clues.length; i++) {
    const clue = clues[i];
    if (clue.kind === 'color-sum' && clue.idx === index) return clue.sum;
  }
  return null;
}

/**
 * 未入力のマスへ仮の空白かスートを書き、そのマスが矛盾マスに入らなければ候補。
 * cells は -1 が未入力、0 が空白、1〜4 がスート。
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cells
 * @param {Clue[]} clues
 * @param {number} index
 */
export function candidates(size, regions, knight, cells, clues, index) {
  if (cells[index] !== -1) return [];

  const board = cells.slice();
  const next = [];
  for (let digit = 0; digit <= 4; digit++) {
    board[index] = digit;
    if (!conflictCells(size, regions, knight, board, clues).includes(index)) next.push(digit);
  }
  return next;
}

/**
 * 完成盤と一致している。固定空白の穴は未入力のままでよい。
 * @param {number[]} completed
 * @param {number[]} cells
 */
export function boardSolved(completed, cells) {
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] === -1 && completed[i] === 0) continue;
    if (cells[i] !== completed[i]) return false;
  }
  return true;
}

/**
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cells
 * @param {Clue[]} clues
 */
export function conflictMask(size, regions, knight, cells, clues) {
  const broken = conflictCells(size, regions, knight, cells, clues);
  const mask = mapRange(cells.length, () => false);
  for (let i = 0; i < broken.length; i++) mask[broken[i]] = true;
  return mask;
}

/**
 * 置いたマスが完成盤と違う。
 * @param {number[]} cells
 * @param {number[]} completed
 */
export function isWrong(cells, completed) {
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== -1 && cells[i] !== completed[i]) return true;
  }
  return false;
}

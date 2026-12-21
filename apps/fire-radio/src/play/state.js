import { candidates, colorCellAt, colorSumAt } from '../engine/board.js';
import { getGrid } from '../engine/grid.js';

/**
 * 盤面の関連マス判定。サポート表示が最小のときは空配列。
 * スート選択中は同スート、スート入りマス選択中は自身を除く同スート、
 * 空きマス選択中は同じ行・列・領域にあるスート入りマスを返す。
 *
 * @param {Spec} spec
 * @param {Puzzle} puzzle
 * @param {Input} input
 * @param {PlaySelection | null} selection
 * @param {SupportLevel} support
 * @returns {number[]}
 */
export function relatedCells(spec, puzzle, input, selection, support) {
  if (support === 'min' || selection == null) return [];
  if (selection.kind !== 'suit' && selection.kind !== 'cell') return [];

  const cells = input.cells;
  const grid = getGrid(spec.size);
  const regions = spec.regionType === 'none' ? null : puzzle.regions;
  /** @type {number[]} */
  const result = [];

  if (selection.kind === 'suit') {
    for (let i = 0; i < cells.length; i++) {
      if (cells[i] === selection.suit) result.push(i);
    }
    return result;
  }

  const selected = cells[selection.index] ?? 0;
  if (selected > 0) {
    for (let i = 0; i < cells.length; i++) {
      if (i !== selection.index && cells[i] === selected) result.push(i);
    }
    return result;
  }

  const sRow = grid.rowOf[selection.index];
  const sCol = grid.colOf[selection.index];
  const sRegion = regions == null ? -1 : regions[selection.index];
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] <= 0) continue;
    if (grid.rowOf[i] === sRow || grid.colOf[i] === sCol || (regions != null && regions[i] === sRegion)) {
      result.push(i);
    }
  }
  return result;
}

/**
 * 盤面の操作ガイド対象と、マーカーの大きさ種別を返す。
 * - piece: 手置きスート（消す・メモ OFF）
 * - mark: 色マスまたは同色数の空きマス
 * - dot: 通常白丸の空きマス（メモ ON 時の消す対象も空きマスと同じサイズ）
 *
 * @param {Spec} spec
 * @param {Puzzle} puzzle
 * @param {Input} input
 * @param {PlaySelection | null} selection
 * @param {boolean} memoOn
 * @param {SupportLevel} support
 * @returns {Array<{ index: number, kind: CellGuideKind }>}
 */
export function boardGuides(spec, puzzle, input, selection, memoOn, support) {
  if (selection == null) return [];
  if (selection.kind !== 'suit' && selection.kind !== 'erase') return [];

  const cells = input.cells;
  const notes = input.notes;
  /** @type {Array<{ index: number, kind: CellGuideKind }>} */
  const result = [];

  const emptyKind = (/** @type {number} */ index) => {
    const hasMark = colorCellAt(puzzle.clues, index) != null || colorSumAt(puzzle.clues, index) != null;
    return hasMark ? 'mark' : 'dot';
  };

  if (selection.kind === 'erase') {
    for (let i = 0; i < cells.length; i++) {
      if (puzzle.start[i] !== -1) continue;
      if (memoOn) {
        if (cells[i] < 0 && notes[i].some(Boolean)) result.push({ index: i, kind: emptyKind(i) });
      } else if (cells[i] > 0) {
        result.push({ index: i, kind: 'piece' });
      }
    }
    return result;
  }

  for (let i = 0; i < cells.length; i++) {
    if (puzzle.start[i] !== -1 || cells[i] >= 0) continue;
    if (support === 'max') {
      if (colorCellAt(puzzle.clues, i) != null) continue;
      if (!candidates(spec.size, puzzle.regions, spec.knight, cells, puzzle.clues, i).includes(selection.suit)) continue;
    }
    result.push({ index: i, kind: emptyKind(i) });
  }
  return result;
}

/**
 * 操作段（パッド）の操作ガイド判定。
 * - suits: スートボタン 1〜4 のガイド有無（index 1..4）
 * - erase: 消すボタンのガイド有無（編集可能マス選択中かつ消せる対象あり）
 * - ranks: 秘密数字ボタン 1〜4 のガイド有無（スート選択中）
 *
 * @param {Spec} spec
 * @param {Puzzle} puzzle
 * @param {Input} input
 * @param {PlaySelection | null} selection
 * @param {boolean} memoOn
 * @param {SupportLevel} support
 * @returns {{ suits: boolean[], erase: boolean, ranks: boolean }}
 */
export function padGuides(spec, puzzle, input, selection, memoOn, support) {
  const none = [false, false, false, false, false];
  const all = [false, true, true, true, true];

  if (selection == null) return { suits: none, erase: false, ranks: false };
  if (selection.kind === 'suit') return { suits: none, erase: false, ranks: true };
  if (selection.kind === 'rank') return { suits: all, erase: false, ranks: false };
  if (selection.kind !== 'cell') return { suits: none, erase: false, ranks: false };

  const idx = selection.index;
  if (puzzle.start[idx] !== -1) return { suits: none, erase: false, ranks: false };

  const cells = input.cells;
  const value = cells[idx] ?? 0;
  const erase = memoOn ? value < 0 && input.notes[idx].some(Boolean) : value > 0;

  // メモ ON で手置きスートマスを選択しているときはスート操作が無効
  if (memoOn && value > 0) return { suits: none, erase, ranks: false };

  if (support !== 'max') return { suits: all, erase, ranks: false };

  const board = value > 0 ? cells.slice() : cells;
  if (value > 0) board[idx] = -1;
  const allowed = new Set(candidates(spec.size, puzzle.regions, spec.knight, board, puzzle.clues, idx));
  const suits = [false, false, false, false, false];
  for (const digit of [1, 2, 3, 4]) suits[digit] = allowed.has(digit);
  return { suits, erase, ranks: false };
}

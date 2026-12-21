import { range } from '../lib/array.js';
import { setRngSeed, shuffle } from '../lib/random.js';
import { CellTest } from './cell-test.js';
import { isUniqueSolution } from './solver.js';
import { generateRegions } from './regions.js';
import { clueSettled, createClues } from './clues/index.js';
import { createDigitRanks } from './digit.js';

/**
 * パズルを生成する
 * @param {Spec} spec
 * @param {number} seed
 * @returns {Puzzle}
 */
export function generatePuzzle(spec, seed) {
  return generatePuzzleParts(spec, seed).puzzle;
}

/**
 * 生成結果と、公開候補として戻せる削除済みのセル・手がかりを返す。
 * @param {Spec} spec
 * @param {number} seed
 * @returns {{ puzzle: Puzzle, removedCellIdxs: number[], removedClues: Clue[] }}
 */
export function generatePuzzleParts(spec, seed) {
  const { size, regionType, knight, minCellCount, minClueCount } = spec;

  let regions = /** @type {number[] | null} */ (null);
  let cells = /** @type {number[] | null} */ (null);

  setRngSeed(seed);

  do {
    regions = generateRegions(size, regionType);
    cells = generateCells(size, regions, knight);
  } while (!cells);

  const completed = cells.slice();
  const ranks = createDigitRanks();
  const clues = createClues(size, cells, ranks, spec);
  const allClues = clues.slice();
  const removedCellIdxs = removeCells(size, regions, knight, completed, clues).slice(0, Math.max(0, size * size - minCellCount));
  for (const index of removedCellIdxs) cells[index] = -1;

  const removableClues = removeClues(size, regions, knight, completed, removedCellIdxs, clues);
  const keptClues = chooseClues(clues, removableClues, minClueCount);
  const kept = new Set(keptClues);

  return {
    puzzle: { regions, start: cells, completed, clues: keptClues },
    removedCellIdxs,
    removedClues: allClues.filter((clue) => !kept.has(clue)),
  };
}

/**
 * 一意解を保つ最小限まで削った手がかりから、minClueCount に届くまで種類を均すように戻す。
 * @param {Clue[]} liveClues 開始盤で未成立の手がかり
 * @param {Clue[]} removedClues 一意解を保って削れる手がかり
 * @param {number} minClueCount
 * @returns {Clue[]}
 */
function chooseClues(liveClues, removedClues, minClueCount) {
  const removed = new Set(removedClues);
  const core = liveClues.filter((clue) => !removed.has(clue));
  const target = Math.min(liveClues.length, Math.max(core.length, minClueCount));
  if (target <= core.length) return core;

  /** @type {Map<Clue['kind'], Clue[]>} */
  const pools = new Map();
  for (const clue of removedClues) {
    const pool = pools.get(clue.kind);
    if (pool) pool.push(clue);
    else pools.set(clue.kind, [clue]);
  }
  const counts = new Map();
  for (const clue of core) counts.set(clue.kind, (counts.get(clue.kind) ?? 0) + 1);

  const selected = new Set(core);
  let remaining = target - core.length;
  while (remaining > 0) {
    let bestKind = null;
    let bestCount = Infinity;
    for (const [kind, pool] of pools) {
      if (pool.length === 0) continue;
      const count = counts.get(kind) ?? 0;
      if (count < bestCount) {
        bestCount = count;
        bestKind = kind;
      }
    }
    if (bestKind == null) break;
    const clue = /** @type {Clue[]} */ (pools.get(bestKind)).pop();
    if (clue == null) break;
    selected.add(clue);
    counts.set(bestKind, (counts.get(bestKind) ?? 0) + 1);
    remaining--;
  }
  return liveClues.filter((clue) => selected.has(clue));
}

/**
 * 完成盤を生成する
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 */
export function generateCells(size, regions, knight) {
  const cells = new Array(size * size).fill(-1);
  const digits = [1, 2, 3, 4];
  const cellTest = new CellTest(size, regions, knight, cells);

  shuffle(digits);

  /**
   * @param {number} digitIdx
   * @param {number} row
   * @returns {boolean}
   */
  const search = (digitIdx, row) => {
    if (digitIdx >= digits.length) return true;
    if (row === size) return search(digitIdx + 1, 0);

    const digit = digits[digitIdx];

    for (const col of shuffle(range(size))) {
      const cellIdx = row * size + col;

      if (!cellTest.canPlace(cellIdx, digit)) continue;

      cellTest.place(cellIdx, digit);

      if (search(digitIdx, row + 1)) return true;

      cellTest.unplace(cellIdx, digit);
    }

    return false;
  };

  return search(0, 0) ? cellTest.cells.map((d) => (d === -1 ? 0 : d)) : null;
}

/**
 * 一意解を保つ最小限までセルを削る
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} completedCells
 * @param {Clue[]} clues
 * @returns {number[]} 削られたセルのインデックス配列
 */
export function removeCells(size, regions, knight, completedCells, clues) {
  const cellTest = new CellTest(size, regions, knight, completedCells);
  const removedCellIdxs = new Array(size * size).fill(-1);
  let removedCellIdxCount = 0;

  for (const cellIdx of shuffle(range(completedCells.length))) {
    const digit = completedCells[cellIdx];

    cellTest.unplace(cellIdx, digit);
    removedCellIdxs[removedCellIdxCount++] = cellIdx;

    const result = isUniqueSolution(size, regions, knight, completedCells, removedCellIdxs, clues, cellTest);

    if (result !== true) {
      cellTest.place(cellIdx, digit);
      removedCellIdxCount--;
    }
  }

  return removedCellIdxs.slice(0, removedCellIdxCount);
}

/**
 * 一意解を保つ最小限まで手がかりを削る
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} completedCells
 * @param {number[]} removedCellIdxs
 * @param {Clue[]} originalClues (output) 最初から成り立つ手がかりは元配列からも削除される
 * @returns {Clue[]} 削られた手がかりの配列
 */
export function removeClues(size, regions, knight, completedCells, removedCellIdxs, originalClues) {
  const cells = completedCells.map((digit, index) => (removedCellIdxs.includes(index) ? -1 : digit));
  const cellTest = new CellTest(size, regions, knight, cells);

  // 最初から成り立つ手がかりは削除
  let i = 0;
  while (i < originalClues.length) {
    const clue = originalClues[i];
    if (clueSettled(clue, size, cellTest.cells)) originalClues.splice(i, 1);
    else i++;
  }

  const clues = shuffle(originalClues.slice());
  const removedClues = /** @type {Clue[]} */ ([]);

  i = 0;
  while (i < clues.length) {
    const clue = clues.splice(i, 1)[0];
    const hasMore = clues.some((c) => c.kind === clue.kind); // 最低でも1つは残す
    const result = hasMore && isUniqueSolution(size, regions, knight, completedCells, removedCellIdxs, clues, cellTest);
    if (result === true) {
      removedClues.push(clue);
    } else {
      clues.splice(i, 0, clue);
      i++;
    }
  }

  return removedClues;
}

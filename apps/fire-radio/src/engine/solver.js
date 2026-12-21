import { getGrid } from './grid.js';
import { CellTest } from './cell-test.js';
import { checkClues } from './clues/index.js';
import { buildPeers } from './houses.js';
import { filterRankMask, initialRankMask } from './rank.js';
import { clueBroken } from './clue-check.js';
import { POPCOUNT } from './bits.js';

const DIGIT_ORDER = [4, 3, 2, 1, 0];
const NODE_LIMIT = 500_000;

/**
 * 削ったマスを候補の少ない順に埋め、一意解か調べる。
 * 既知の解そのものは別解として数えない。
 * completedCells が解であることを前提にする。生成では完成盤を渡すので、
 * false は実質「別解がある」の意味になる。
 *
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} completedCells
 * @param {number[]} removedCellIdxs
 * @param {Clue[]} clues
 * @param {CellTest} cellTest
 * @returns {boolean | null} true: 一意解, false: 別解があるか解けない, null: 不明（ノード上限による打ち切り）
 */
export function isUniqueSolution(size, regions, knight, completedCells, removedCellIdxs, clues, cellTest) {
  const grid = getGrid(size);
  /** @type {number[]} */
  const cellIdxs = [];
  for (const idx of removedCellIdxs) if (idx !== -1) cellIdxs.push(idx);
  const cellCount = cellIdxs.length;

  const peers = buildPeers(grid, regions, knight, cellIdxs);

  // domain は MRV 用の軽い候補。占有だけを見て、クォータは置く直前に canPlace で確かめる
  const domain = new Uint8Array(cellCount);
  for (let i = 0; i < cellCount; i++) {
    let mask = 0;
    for (let digit = 0; digit < 5; digit++) {
      if (cellTest.canPlace(cellIdxs[i], digit)) mask |= 1 << digit;
    }
    if (mask === 0) return false;
    domain[i] = mask;
  }

  const cluesByCell = buildClueIndex(size, clues);
  const secretByCell = buildSecretIndex(size, clues);
  let rankMask = initialRankMask(clues, cellTest.cells);

  const assigned = new Uint8Array(cellCount);
  /** @type {number[]} */
  const trail = [];
  let assignedCount = 0;
  let nodes = 0;

  /**
   * 置いて、ピアの候補を消す。戻すときに使う trail の位置を返す。
   * @param {number} i
   * @param {number} digit
   * @returns {number}
   */
  const place = (i, digit) => {
    const mark = trail.length;
    cellTest.place(cellIdxs[i], digit);
    assigned[i] = 1;
    assignedCount++;

    if (digit > 0) {
      const bit = 1 << digit;
      const list = peers[i];
      for (let k = 0; k < list.length; k++) {
        const j = list[k];
        if (domain[j] & bit) {
          domain[j] &= ~bit;
          trail.push(j);
        }
      }
    }
    return mark;
  };

  /**
   * place の逆。trail を mark まで戻す。
   * @param {number} i
   * @param {number} digit
   * @param {number} mark
   */
  const unplace = (i, digit, mark) => {
    cellTest.unplace(cellIdxs[i], digit);
    assignedCount--;
    assigned[i] = 0;

    const bit = 1 << digit;
    while (trail.length > mark) {
      const j = /** @type {number} */ (trail.pop());
      domain[j] |= bit;
    }
  };

  /**
   * 置いたマスが関わる手がかりが破れていないか見る。秘密数字のパターンも絞る。
   * @param {number} cellIdx
   * @returns {boolean}
   */
  const pruneClues = (cellIdx) => {
    const secretList = secretByCell[cellIdx];
    for (let k = 0; k < secretList.length; k++) {
      const clue = clues[secretList[k]];
      if (clue.kind !== 'secret-rank' && clue.kind !== 'secret-sum') continue;
      const i1 = clue.kind === 'secret-rank' ? clue.greater : clue.idx1;
      const i2 = clue.kind === 'secret-rank' ? clue.less : clue.idx2;
      const d1 = cellTest.cells[i1];
      const d2 = cellTest.cells[i2];
      if (d1 < 0 || d2 < 0) continue;
      rankMask = filterRankMask(rankMask, clue, d1, d2);
      if (rankMask === 0) return true;
    }

    const list = cluesByCell[cellIdx];
    for (let k = 0; k < list.length; k++) {
      if (clueBroken(clues[list[k]], size, cellTest.cells)) return true;
    }
    return false;
  };

  /**
   * @returns {boolean | null} true: 別解あり, false: なし, null: 打ち切り
   */
  const search = () => {
    if (nodes++ > NODE_LIMIT) return null;

    if (assignedCount === cellCount) {
      // 既知の解そのものは別解として数えない
      for (let i = 0; i < cellCount; i++) {
        if (cellTest.cells[cellIdxs[i]] !== completedCells[cellIdxs[i]]) {
          return checkClues(clues, size, cellTest.cells).length === 0;
        }
      }
      return false;
    }

    // MRV: 候補が最も少ないマス
    let best = -1;
    let bestCount = 6;
    for (let i = 0; i < cellCount; i++) {
      if (assigned[i]) continue;
      const count = POPCOUNT[domain[i]];
      if (count < bestCount) {
        bestCount = count;
        best = i;
        if (count === 0) break;
      }
    }
    if (bestCount === 0) return false;

    const cellIdx = cellIdxs[best];
    for (let k = 0; k < DIGIT_ORDER.length; k++) {
      const digit = DIGIT_ORDER[k];
      if ((domain[best] & (1 << digit)) === 0) continue;
      if (!cellTest.canPlace(cellIdx, digit)) continue;

      const mark = place(best, digit);
      const savedMask = rankMask;
      /** @type {boolean | null} */
      let result = false;
      if (!pruneClues(cellIdx)) result = search();
      rankMask = savedMask;
      unplace(best, digit, mark);

      if (result === true || result === null) return result;
    }

    return false;
  };

  const result = search();
  return result === null ? null : !result;
}

/**
 * セル -> そのセルが関わる色の手がかりの索引。秘密数字は秘密用の索引で扱う。
 * @param {number} size
 * @param {Clue[]} clues
 * @returns {number[][]}
 */
function buildClueIndex(size, clues) {
  const grid = getGrid(size);
  /** @type {number[][]} */
  const index = Array.from({ length: size * size }, () => []);
  const add = (/** @type {number} */ cell, /** @type {number} */ c) => index[cell].push(c);

  for (let c = 0; c < clues.length; c++) {
    const clue = clues[c];
    if (clue.kind === 'color-cell') {
      add(clue.idx, c);
    } else if (clue.kind === 'color-diff' || clue.kind === 'color-same') {
      add(clue.idx1, c);
      add(clue.idx2, c);
    } else if (clue.kind === 'color-sum') {
      add(clue.idx, c);
      for (const idx of grid.aroundCellIdxs[clue.idx]) add(idx, c);
    }
  }
  return index;
}

/**
 * セル -> 秘密数字の手がかりの索引。
 * @param {number} size
 * @param {Clue[]} clues
 * @returns {number[][]}
 */
function buildSecretIndex(size, clues) {
  /** @type {number[][]} */
  const index = Array.from({ length: size * size }, () => []);
  for (let c = 0; c < clues.length; c++) {
    const clue = clues[c];
    if (clue.kind === 'secret-rank') {
      index[clue.greater].push(c);
      index[clue.less].push(c);
    } else if (clue.kind === 'secret-sum') {
      index[clue.idx1].push(c);
      index[clue.idx2].push(c);
    }
  }
  return index;
}

/**
 * 今の盤で、占有か手がかりが外れているマス。
 * cells は -1 が未入力、0 が空白、1〜4 がスート。
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cells
 * @param {Clue[]} clues
 * @returns {number[]}
 */
export function conflictCells(size, regions, knight, cells, clues) {
  const test = new CellTest(size, regions, knight, cells);
  const mark = new Uint8Array(cells.length);
  for (let i = 0; i < cells.length; i++) {
    if (test.isConflict(i)) mark[i] = 1;
  }
  const brokenCells = checkClues(clues, size, cells);
  for (let i = 0; i < brokenCells.length; i++) mark[brokenCells[i]] = 1;

  /** @type {number[]} */
  const result = [];
  for (let i = 0; i < mark.length; i++) if (mark[i]) result.push(i);
  return result;
}

/**
 * 各スートが size 枚で、矛盾マスが残っていない。
 * 未入力を空白として見る盤を渡す。
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cells
 * @param {Clue[]} clues
 */
export function isSolved(size, regions, knight, cells, clues) {
  if (!quotaMet(size, cells)) return false;
  return conflictCells(size, regions, knight, cells, clues).length === 0;
}

/**
 * @param {number} size
 * @param {number[]} cells
 */
function quotaMet(size, cells) {
  const counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < cells.length; i++) {
    const digit = cells[i];
    if (digit > 0) counts[digit]++;
  }
  return counts[1] === size && counts[2] === size && counts[3] === size && counts[4] === size;
}

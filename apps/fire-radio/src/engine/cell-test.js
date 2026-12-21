import { getGrid } from './grid.js';

/**
 * 盤面の占有とクォータ。探索中の置く・戻すと、矛盾マスの判定に使う。
 */
export class CellTest {
  /**
   * @param {number} size
   * @param {number[] | null} regions
   * @param {boolean} knight
   * @param {number[]} originalCells
   */
  constructor(size, regions, knight, originalCells) {
    this.size = size;
    this.regions = regions ? new Int32Array(regions) : null;
    this.digitUsed = new Int32Array(5);
    this.colUsed = new Int32Array(5 * size);
    this.rowUsed = new Int32Array(5 * size);
    this.regUsed = new Int32Array(5 * size);
    this.cells = originalCells.slice();
    this.blankSize = size - 4;

    const grid = getGrid(size);
    this.rowOf = grid.rowOf;
    this.colOf = grid.colOf;
    this.knightCellIdxs = knight ? grid.knightCellIdxs : null;

    for (let cellIdx = 0; cellIdx < this.cells.length; cellIdx++) {
      const digit = this.cells[cellIdx];
      if (digit === -1) continue;

      const col = this.colOf[cellIdx];
      const row = this.rowOf[cellIdx];
      const reg = regions ? regions[cellIdx] : -1;
      const digitOffset = digit * this.size;
      this.digitUsed[digit]++;
      this.colUsed[digitOffset + col]++;
      this.rowUsed[digitOffset + row]++;
      if (reg !== -1) this.regUsed[digitOffset + reg]++;
    }
  }

  /**
   * @param {number} cellIdx
   */
  isConflict(cellIdx) {
    const digit = this.cells[cellIdx];

    if (digit === -1) return false;

    const col = this.colOf[cellIdx];
    const row = this.rowOf[cellIdx];
    const reg = this.regions ? this.regions[cellIdx] : -1;
    const digitOffset = digit * this.size;

    if (digit) {
      if (this.digitUsed[digit] > this.size) return true;
      if (this.colUsed[digitOffset + col] > 1) return true;
      if (this.rowUsed[digitOffset + row] > 1) return true;
      if (reg !== -1 && this.regUsed[digitOffset + reg] > 1) return true;

      if (this.knightCellIdxs) {
        const targets = this.knightCellIdxs[cellIdx];
        for (let i = 0; i < targets.length; i++) {
          if (this.cells[targets[i]] === digit) return true;
        }
      }
    } else {
      if (this.digitUsed[digit] > this.blankSize * this.size) return true;
      if (this.colUsed[digitOffset + col] > this.blankSize) return true;
      if (this.rowUsed[digitOffset + row] > this.blankSize) return true;
      if (reg !== -1 && this.regUsed[digitOffset + reg] > this.blankSize) return true;
    }

    return false;
  }

  /**
   * @param {number} cellIdx
   * @param {number} digit
   */
  canPlace(cellIdx, digit) {
    if (this.cells[cellIdx] !== -1) return false;

    const col = this.colOf[cellIdx];
    const row = this.rowOf[cellIdx];
    const reg = this.regions ? this.regions[cellIdx] : -1;
    const digitOffset = digit * this.size;

    if (digit) {
      if (this.digitUsed[digit] >= this.size) return false;
      if (this.colUsed[digitOffset + col]) return false;
      if (this.rowUsed[digitOffset + row]) return false;
      if (reg !== -1 && this.regUsed[digitOffset + reg]) return false;

      if (this.knightCellIdxs) {
        const targets = this.knightCellIdxs[cellIdx];
        for (let i = 0; i < targets.length; i++) {
          if (this.cells[targets[i]] === digit) return false;
        }
      }
    } else {
      if (this.digitUsed[digit] >= this.blankSize * this.size) return false;
      if (this.colUsed[digitOffset + col] >= this.blankSize) return false;
      if (this.rowUsed[digitOffset + row] >= this.blankSize) return false;
      if (reg !== -1 && this.regUsed[digitOffset + reg] >= this.blankSize) return false;
    }

    return true;
  }

  /**
   * @param {number} cellIdx
   * @param {number} digit
   */
  place(cellIdx, digit) {
    const col = this.colOf[cellIdx];
    const row = this.rowOf[cellIdx];
    const reg = this.regions ? this.regions[cellIdx] : -1;
    const digitOffset = digit * this.size;

    this.cells[cellIdx] = digit;
    this.digitUsed[digit]++;
    this.colUsed[digitOffset + col]++;
    this.rowUsed[digitOffset + row]++;
    if (reg !== -1) this.regUsed[digitOffset + reg]++;
  }

  /**
   * @param {number} cellIdx
   * @param {number} digit
   */
  unplace(cellIdx, digit) {
    const col = this.colOf[cellIdx];
    const row = this.rowOf[cellIdx];
    const reg = this.regions ? this.regions[cellIdx] : -1;
    const digitOffset = digit * this.size;

    this.cells[cellIdx] = -1;
    this.digitUsed[digit]--;
    this.colUsed[digitOffset + col]--;
    this.rowUsed[digitOffset + row]--;
    if (reg !== -1) this.regUsed[digitOffset + reg]--;
  }
}

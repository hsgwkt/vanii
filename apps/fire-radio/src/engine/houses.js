import { getGrid } from './grid.js';

/**
 * 行・列・領域の家。
 * @param {number} size
 * @param {number[] | null} regions
 * @returns {{ rowHouses: number[][], colHouses: number[][], regHouses: number[][], houses: number[][] }}
 */
export function buildHouses(size, regions) {
  const cellCount = size * size;
  const grid = getGrid(size);
  /** @type {number[][]} */
  const rowHouses = Array.from({ length: size }, () => []);
  /** @type {number[][]} */
  const colHouses = Array.from({ length: size }, () => []);
  /** @type {number[][]} */
  const regHouses = regions ? Array.from({ length: size }, () => []) : [];

  for (let i = 0; i < cellCount; i++) {
    rowHouses[grid.rowOf[i]].push(i);
    colHouses[grid.colOf[i]].push(i);
    if (regions) regHouses[regions[i]].push(i);
  }

  return {
    rowHouses,
    colHouses,
    regHouses,
    houses: [...rowHouses, ...colHouses, ...regHouses],
  };
}

/**
 * 指定したマス同士のピア（行・列・領域・ナイト）。
 * @param {Grid} grid
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cellIdxs
 * @returns {number[][]}
 */
export function buildPeers(grid, regions, knight, cellIdxs) {
  const cellCount = cellIdxs.length;
  /** @type {number[][]} */
  const peers = Array.from({ length: cellCount }, () => []);
  for (let a = 0; a < cellCount; a++) {
    const ia = cellIdxs[a];
    for (let b = a + 1; b < cellCount; b++) {
      const ib = cellIdxs[b];
      let linked = grid.rowOf[ia] === grid.rowOf[ib] || grid.colOf[ia] === grid.colOf[ib];
      if (!linked && regions) linked = regions[ia] === regions[ib];
      if (!linked && knight) {
        const list = grid.knightCellIdxs[ia];
        for (let k = 0; k < list.length; k++) {
          if (list[k] === ib) {
            linked = true;
            break;
          }
        }
      }
      if (linked) {
        peers[a].push(b);
        peers[b].push(a);
      }
    }
  }
  return peers;
}

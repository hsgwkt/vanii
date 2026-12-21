/**
 * @param {number} size
 * @returns {Grid}
 */
function createGrid(size) {
  const cellCount = size * size;
  const rowOf = new Int32Array(cellCount);
  const colOf = new Int32Array(cellCount);
  const aroundCellIdxs = /** @type {Int32Array[]} */ ([]);
  const knightCellIdxs = /** @type {Int32Array[]} */ ([]);

  for (let cellIdx = 0; cellIdx < cellCount; cellIdx++) {
    const row = Math.floor(cellIdx / size);
    const col = cellIdx % size;
    rowOf[cellIdx] = row;
    colOf[cellIdx] = col;
    aroundCellIdxs.push(cellsIn(size, row, col, aroundDirs));
    knightCellIdxs.push(cellsIn(size, row, col, knightDirs));
  }

  return { rowOf, colOf, aroundCellIdxs, knightCellIdxs };
}

const aroundDirs = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

const knightDirs = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];

/**
 * @param {number} size
 * @param {number} row
 * @param {number} col
 * @param {number[][]} dirs
 */
function cellsIn(size, row, col, dirs) {
  const idxs = /** @type {number[]} */ ([]);
  for (const [dr, dc] of dirs) {
    const r = row + dr;
    const c = col + dc;
    if (r >= 0 && r < size && c >= 0 && c < size) {
      idxs.push(r * size + c);
    }
  }
  return new Int32Array(idxs);
}

const grid4 = createGrid(4);
const grid6 = createGrid(6);

/**
 * @param {number} size
 */
export function getGrid(size) {
  switch (size) {
    case 4: {
      return grid4;
    }
    case 6: {
      return grid6;
    }
  }
  throw new Error(`Unsupported size: ${size}`);
}

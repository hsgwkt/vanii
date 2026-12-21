import { range } from '../lib/array.js';
import { shuffle, random } from '../lib/random.js';

/** 4×4 ジグソー。IO無し。LZTTは数字が置けないのでNG */
const jigsaw4Patterns = [
  [
    // LLLL 4x2重ね
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [2, 2, 2, 3],
    [2, 3, 3, 3],
  ].flat(),
  [
    // LLJJ 線対称
    [0, 0, 0, 1],
    [0, 1, 1, 1],
    [2, 3, 3, 3],
    [2, 2, 2, 3],
  ].flat(),
  [
    // LZLZ 点対称
    [0, 0, 0, 1],
    [0, 2, 1, 1],
    [2, 2, 1, 3],
    [2, 3, 3, 3],
  ].flat(),
  [
    // LLLL 渦巻き
    [0, 0, 0, 1],
    [2, 2, 0, 1],
    [2, 3, 1, 1],
    [2, 3, 3, 3],
  ].flat(),
  [
    // TTTT
    [0, 0, 0, 1],
    [2, 0, 1, 1],
    [2, 2, 3, 1],
    [2, 3, 3, 3],
  ].flat(),
];

/** @type {((row: number, col: number) => [number, number])[]} */
const symmetries4 = [
  (row, col) => [row, col],
  (row, col) => [col, 3 - row],
  (row, col) => [3 - row, 3 - col],
  (row, col) => [3 - col, row],
  (row, col) => [row, 3 - col],
  (row, col) => [3 - row, col],
  (row, col) => [col, row],
  (row, col) => [3 - col, 3 - row],
];

const jigsawFallback6 = [
  [0, 0, 0, 0, 1, 1],
  [0, 4, 4, 4, 4, 1],
  [0, 5, 5, 4, 4, 1],
  [3, 5, 5, 5, 5, 1],
  [3, 3, 3, 2, 2, 1],
  [3, 3, 2, 2, 2, 2],
].flat();

/**
 * 領域の外接矩形がマス数と一致するか。直線も矩形に含まれる。
 * @param {number[]} regions
 * @param {number} size
 * @param {number} region
 */
function isRectangularRegion(regions, size, region) {
  let minCol = size;
  let maxCol = -1;
  let minRow = size;
  let maxRow = -1;

  for (let i = 0; i < regions.length; i++) {
    if (regions[i] !== region) continue;
    const col = i % size;
    const row = (i / size) | 0;
    if (col < minCol) minCol = col;
    if (col > maxCol) maxCol = col;
    if (row < minRow) minRow = row;
    if (row > maxRow) maxRow = row;
  }

  const width = maxCol - minCol + 1;
  const height = maxRow - minRow + 1;
  return width * height === size;
}

/**
 * 数字を置ける5種から等確率で選び、回転か反転を1つ付ける。
 */
function generateJigsaw4() {
  const pattern = jigsaw4Patterns[Math.floor(random() * jigsaw4Patterns.length)];
  const symmetry = symmetries4[Math.floor(random() * symmetries4.length)];
  const regions = new Array(16);
  for (let index = 0; index < 16; index++) {
    const row = Math.floor(index / 4);
    const col = index % 4;
    const [nextRow, nextCol] = symmetry(row, col);
    regions[nextRow * 4 + nextCol] = pattern[index];
  }
  return regions;
}

/**
 * 種から隣の空きを広げてジグソー領域を作る。直線や矩形は採用しない。
 * @param {number} size
 */
export function generateJigsawRegions(size) {
  const cellCount = size * size;
  const regions = new Array(cellCount);
  const sizes = new Array(size);
  const seeds = range(cellCount);
  const targets = range(size);
  const adj = new Array(cellCount);

  retry: for (let attempt = 0; attempt < 10_000; attempt++) {
    regions.fill(-1);
    sizes.fill(1);

    // 1. 各領域のシード(開始マス)をランダムに決定
    for (let i = 0; i < size; i++) {
      const j = i + Math.floor(random() * (cellCount - i));
      const tmp = seeds[i];
      seeds[i] = seeds[j];
      seeds[j] = tmp;
      regions[seeds[i]] = i;
    }

    let emptyCount = cellCount - size;

    // 2. 空白マスがなくなるまで領域を広げていく
    while (emptyCount > 0) {
      for (let rIdx of shuffle(targets)) {
        if (sizes[rIdx] >= size) continue; // 規定サイズに達したらストップ

        // 現在の領域に隣接する空白マスを探す
        let adjCount = 0;
        for (let cellIdx = 0; cellIdx < cellCount; cellIdx++) {
          if (regions[cellIdx] === -1) {
            const col = cellIdx % size;
            // 上下左右をチェック
            if (cellIdx >= size && regions[cellIdx - size] === rIdx) adj[adjCount++] = cellIdx;
            else if (cellIdx < cellCount - size && regions[cellIdx + size] === rIdx) adj[adjCount++] = cellIdx;
            else if (col > 0 && regions[cellIdx - 1] === rIdx) adj[adjCount++] = cellIdx;
            else if (col < size - 1 && regions[cellIdx + 1] === rIdx) adj[adjCount++] = cellIdx;
          }
        }

        // どこも拡張できなかったら詰みなので打ち切る
        if (adjCount === 0) continue retry;

        // 隣接マスの1つをランダムに選んで領域に追加
        const pick = adj[Math.floor(random() * adjCount)];
        regions[pick] = rIdx;
        sizes[rIdx]++;
        emptyCount--;

        // 規定サイズに達した領域が矩形なら、この試行は打ち切る
        if (sizes[rIdx] === size && isRectangularRegion(regions, size, rIdx)) {
          continue retry;
        }
      }
    }

    // 全マス埋まったらそのパターンを採用
    return regions;
  }

  return null;
}

/**
 * @param {number} size
 */
export function createNormalRegions(size) {
  const cols = 2;
  const rows = size / 2;
  const regWidth = size / cols;
  const regHeight = size / rows;
  const rowCells = size * regHeight;
  const regions = new Array(size * size);
  for (let i = 0; i < regions.length; i++) {
    regions[i] = Math.floor(i / rowCells) * cols + Math.floor((i % size) / regWidth);
  }
  return regions;
}

/**
 * @param {number} size
 * @param {RegionType} regionType
 */
export function generateRegions(size, regionType) {
  switch (regionType) {
    case 'none':
      return null;

    case 'normal':
      return createNormalRegions(size);

    case 'jigsaw': {
      if (size === 4) return generateJigsaw4();
      const regions = generateJigsawRegions(size);
      if (regions) return regions;
      if (size === 6) return jigsawFallback6;
      throw new Error(`Failed to generate regions for size ${size}`);
    }

    default:
      throw new Error(`Invalid region type: ${regionType}`);
  }
}

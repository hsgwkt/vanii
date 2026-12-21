import { getGrid } from '../engine/grid.js';

export const CELL_UNIT = 100;

const PAIR_OFFSET = 13.5;

/**
 * セル中心の盤面 SVG 座標（1 マス = CELL_UNIT）。
 * @param {number} size
 * @param {number} index
 */
export function cellPoint(size, index) {
  const grid = getGrid(size);
  return {
    x: (grid.colOf[index] + 0.5) * CELL_UNIT,
    y: (grid.rowOf[index] + 0.5) * CELL_UNIT,
  };
}

/**
 * 異なる領域が接する辺の線分一覧（重複なし・盤面 SVG 座標）。
 * @param {number} size
 * @param {readonly number[]} regions
 */
export function regionEdges(size, regions) {
  /** @type {{ x1: number; y1: number; x2: number; y2: number }[]} */
  const edges = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const idx = row * size + col;
      if (col < size - 1 && regions[idx] !== regions[idx + 1]) {
        const x = (col + 1) * CELL_UNIT;
        edges.push({ x1: x, y1: row * CELL_UNIT, x2: x, y2: (row + 1) * CELL_UNIT });
      }
      if (row < size - 1 && regions[idx] !== regions[idx + size]) {
        const y = (row + 1) * CELL_UNIT;
        edges.push({ x1: col * CELL_UNIT, y1: y, x2: (col + 1) * CELL_UNIT, y2: y });
      }
    }
  }
  return edges;
}

/**
 * 色リンクの手描きカーブと線幅・破線ピッチ（4×4 / 6×6 で見た目の太さを揃える）。
 * @param {number} size
 * @param {number} idx1
 * @param {number} idx2
 */
export function linkCurve(size, idx1, idx2) {
  const p1 = cellPoint(size, idx1);
  const p2 = cellPoint(size, idx2);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const scale = size / 4;
  const bend = ((idx1 + idx2) % 2 === 0 ? 1 : -1) * 1.9 * scale;
  const cx = (p1.x + p2.x) / 2 + (-dy / len) * bend;
  const cy = (p1.y + p2.y) / 2 + (dx / len) * bend;
  const dash = Number((6.2 * scale).toFixed(2));
  return {
    d: `M${p1.x.toFixed(1)},${p1.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`,
    strokeWidth: Number((3.0 * scale).toFixed(2)),
    dash,
  };
}

/**
 * 秘密和・不等号の配置座標。同一辺に両方が乗るときはスートを避けて辺（接線方向）に 2 つ並べる。
 * @param {number} size
 * @param {readonly Clue[]} clues
 */
export function secretEdgeLayout(size, clues) {
  const rankKeys = /** @type {Set<string>} */ (new Set());
  const sumKeys = /** @type {Set<string>} */ (new Set());
  for (const clue of clues) {
    if (clue.kind === 'secret-rank') rankKeys.add(edgeKey(clue.greater, clue.less));
    else if (clue.kind === 'secret-sum') sumKeys.add(edgeKey(clue.idx1, clue.idx2));
  }

  /** @type {{ x: number; y: number; deg: number }[]} */
  const ranks = [];
  /** @type {{ x: number; y: number; sum: number }[]} */
  const sums = [];

  for (const clue of clues) {
    if (clue.kind === 'secret-rank') {
      const p1 = cellPoint(size, clue.greater);
      const p2 = cellPoint(size, clue.less);
      const paired = sumKeys.has(edgeKey(clue.greater, clue.less));
      const shift = paired ? tangentOffset(p1, p2, 1) : { dx: 0, dy: 0 };
      ranks.push({
        x: (p1.x + p2.x) / 2 + shift.dx,
        y: (p1.y + p2.y) / 2 + shift.dy,
        deg: (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI,
      });
    } else if (clue.kind === 'secret-sum') {
      const p1 = cellPoint(size, clue.idx1);
      const p2 = cellPoint(size, clue.idx2);
      const paired = rankKeys.has(edgeKey(clue.idx1, clue.idx2));
      const shift = paired ? tangentOffset(p1, p2, -1) : { dx: 0, dy: 0 };
      sums.push({
        x: (p1.x + p2.x) / 2 + shift.dx,
        y: (p1.y + p2.y) / 2 + shift.dy,
        sum: clue.sum,
      });
    }
  }

  return { ranks, sums };
}

/**
 * @param {number} a
 * @param {number} b
 */
function edgeKey(a, b) {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/**
 * @param {{ x: number; y: number }} p1
 * @param {{ x: number; y: number }} p2
 * @param {-1 | 1} sign
 */
function tangentOffset(p1, p2, sign) {
  const horizontal = Math.abs(p2.x - p1.x) > Math.abs(p2.y - p1.y);
  return horizontal ? { dx: 0, dy: sign * PAIR_OFFSET } : { dx: sign * PAIR_OFFSET, dy: 0 };
}

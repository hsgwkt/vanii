import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CELL_UNIT, cellPoint, linkCurve, regionEdges, secretEdgeLayout } from './layout.js';

describe('play layout', () => {
  it('computes cell center coordinates on the board SVG grid', () => {
    assert.deepEqual(cellPoint(4, 0), { x: 0.5 * CELL_UNIT, y: 0.5 * CELL_UNIT });
    assert.deepEqual(cellPoint(4, 5), { x: 1.5 * CELL_UNIT, y: 1.5 * CELL_UNIT });
  });

  it('collects unique boundary segments between distinct regions', () => {
    // 4×4 通常領域（2×2 × 4）は縦 4 本＋横 4 本 = 8 本の単位境界を持つ
    const regions = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3];
    const edges = regionEdges(4, regions);
    assert.equal(edges.length, 8);
    assert.equal(edges.filter((e) => e.x1 === e.x2 && e.x1 === 200).length, 4);
    assert.equal(edges.filter((e) => e.y1 === e.y2 && e.y1 === 200).length, 4);
  });

  it('scales link stroke and dash for 4×4 and 6×6 boards', () => {
    const c4 = linkCurve(4, 0, 1);
    const c6 = linkCurve(6, 0, 1);
    assert.match(c4.d, /^M50\.0,50\.0 Q100\.0,/);
    assert.equal(c4.strokeWidth, 3);
    assert.equal(c6.strokeWidth, 4.5);
    assert.equal(c6.dash, Number((c4.dash * 1.5).toFixed(2)));
  });

  it('places standalone secret marks at edge center and pairs tangentially along the edge', () => {
    const clues = /** @type {Clue[]} */ ([
      { kind: 'secret-rank', greater: 0, less: 1 }, // 単独・左右隣接
      { kind: 'secret-sum', idx1: 5, idx2: 6, sum: 5 }, // ペア・左右隣接（縦境界）
      { kind: 'secret-rank', greater: 5, less: 6 },
      { kind: 'secret-sum', idx1: 6, idx2: 10, sum: 6 }, // ペア・上下隣接（横境界）
      { kind: 'secret-rank', greater: 10, less: 6 },
    ]);
    const { ranks, sums } = secretEdgeLayout(4, clues);
    assert.equal(ranks.length, 3);
    assert.equal(sums.length, 2);

    // 単独不等号は辺の中央 (100, 50)、右向き 0°
    assert.deepEqual(ranks[0], { x: 100, y: 50, deg: 0 });

    // 左右隣接ペアは x=200 の縦境界に沿って y を上下にずらす
    assert.equal(sums[0].x, 200);
    assert.equal(ranks[1].x, 200);
    assert.ok(sums[0].y < 150);
    assert.ok(ranks[1].y > 150);
    assert.equal(150 - sums[0].y, ranks[1].y - 150);

    // 上下隣接ペアは y=200 の横境界に沿って x を左右にずらす（下→上なので -90°）
    assert.equal(sums[1].y, 200);
    assert.equal(ranks[2].y, 200);
    assert.ok(sums[1].x < 250);
    assert.ok(ranks[2].x > 250);
    assert.equal(ranks[2].deg, -90);
  });
});

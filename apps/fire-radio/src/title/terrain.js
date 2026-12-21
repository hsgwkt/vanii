import { isAreaOpened, isAreaReached, mapStageState } from '../game/progress.js';
import { stageList } from '../game/stages.js';
import { hash01 } from '../lib/random.js';

/**
 * 1 マス = 100 × 100 の SVG 座標単位。
 */
export const CELL_UNIT = 100;

/**
 * @typedef {{
 *   key: string,
 *   name: string,
 *   subtitle: string,
 *   area: string,
 *   row: number,
 *   col: number,
 *   rawRow: number,
 *   state: 'signal' | 'locked' | 'playable',
 *   idx: number,
 * }} PlacedStage
 */

/**
 * @typedef {{
 *   fromRow: number,
 *   fromCol: number,
 *   toRow: number,
 *   toCol: number,
 *   gapRow: number,
 *   area: string,
 *   strait: boolean,
 *   idx: number,
 * }} PlacedLink
 */

/**
 * @typedef {{
 *   id: MapStickerId,
 *   area: string,
 *   row: number,
 *   col: number,
 *   size: number,
 *   rot: number,
 *   idx: number,
 * }} PlacedSticker
 */

/**
 * @typedef {{
 *   area: string,
 *   code: string,
 *   label: string,
 *   note: string,
 *   row: number,
 *   col: number,
 *   rot: number,
 * }} PlacedNote
 */

/**
 * @typedef {{
 *   cols: number,
 *   rows: number,
 *   stages: PlacedStage[],
 *   links: PlacedLink[],
 *   notes: PlacedNote[],
 *   stickers: PlacedSticker[],
 * }} MapLayout
 */

/**
 * @param {number} row
 * @param {number} col
 */
export function positionKey(row, col) {
  return `${row}:${col}`;
}

/**
 * -amp .. +amp の決定的な揺らぎ。
 * @param {number} seed
 * @param {number} amp
 */
export function jitter(seed, amp) {
  return (hash01(seed) * 2 - 1) * amp;
}

/**
 * 現在の進捗で見えるステージ・電波塔シグナル・エリア間接続・付箋・ステッカーを集め、
 * 途中の不要な空行を圧縮した SVG / Grid 共用のレイアウトを返す。
 *
 * @param {StageMapData} map
 * @param {Progress} progress
 * @returns {MapLayout}
 */
export function buildMapLayout(map, progress) {
  /** @type {Omit<PlacedStage, 'row'>[]} */
  const rawStages = [];
  const usedRows = new Set();

  let idx = 0;
  for (const stage of stageList) {
    const areaInfo = map.areas[stage.area];
    const state = mapStageState(progress, stage, stageList, areaInfo);
    if (state !== 'hidden') {
      rawStages.push({
        key: stage.key,
        name: stage.name,
        subtitle: stage.subtitle,
        area: stage.area,
        col: stage.col,
        rawRow: stage.row,
        state,
        idx,
      });
      usedRows.add(stage.row);
    }
    idx += 1;
  }

  /** @type {{ link: MapLink, idx: number }[]} */
  const activeLinks = [];
  map.links.forEach((link, linkIdx) => {
    const reached = isAreaOpened(progress, link.area) || isAreaReached(progress, stageList, link.area);
    if (!reached) return;
    activeLinks.push({ link, idx: linkIdx });
    usedRows.add(link.gapRow);
  });

  const sortedRows = [...usedRows].sort((a, b) => a - b);
  /** @type {Map<number, number>} */
  const rowMap = new Map();
  sortedRows.forEach((rawRow, i) => {
    rowMap.set(rawRow, i + 1);
  });

  /** @type {PlacedStage[]} */
  const stages = rawStages.map((s) => ({
    ...s,
    row: rowMap.get(s.rawRow) ?? s.rawRow,
  }));

  const stageByKey = new Map(stages.map((s) => [s.key, s]));

  /** @type {PlacedLink[]} */
  const links = [];
  for (const { link, idx: linkIdx } of activeLinks) {
    const from = stageByKey.get(link.fromKey);
    const to = stageByKey.get(map.areas[link.area].entryKey);
    if (from == null || to == null) continue;
    links.push({
      fromRow: from.row,
      fromCol: from.col,
      toRow: to.row,
      toCol: to.col,
      gapRow: rowMap.get(link.gapRow) ?? link.gapRow,
      area: link.area,
      strait: link.strait === true,
      idx: linkIdx,
    });
  }

  /** @type {PlacedNote[]} */
  const notes = [];
  for (const [areaId, area] of Object.entries(map.areas)) {
    if (!isAreaOpened(progress, areaId)) continue;
    notes.push({
      area: areaId,
      code: area.code,
      label: area.label,
      note: area.note,
      row: mapFractionalRow(rowMap, sortedRows, area.labelRow),
      col: area.labelCol,
      rot: area.labelRot,
    });
  }

  /** @type {PlacedSticker[]} */
  const stickers = [];
  map.stickers.forEach((sticker, stickerIdx) => {
    if (!isAreaOpened(progress, sticker.area)) return;
    stickers.push({
      id: sticker.id,
      area: sticker.area,
      row: mapFractionalRow(rowMap, sortedRows, sticker.row),
      col: sticker.col,
      size: sticker.size,
      rot: sticker.rot,
      idx: stickerIdx,
    });
  });

  return {
    cols: map.cols,
    rows: Math.max(sortedRows.length, 2),
    stages,
    links,
    notes,
    stickers,
  };
}

/**
 * 小数行番号（付箋・ステッカー用）を圧縮後の行座標へ写像する。
 *
 * @param {Map<number, number>} rowMap
 * @param {number[]} sortedRows
 * @param {number} rawRow
 */
function mapFractionalRow(rowMap, sortedRows, rawRow) {
  const baseRow = Math.floor(rawRow);
  const mapped = rowMap.get(baseRow);
  if (mapped != null) return mapped + (rawRow - baseRow);
  const closest = nearestRawRow(sortedRows, rawRow);
  return (rowMap.get(closest) ?? 1) + (rawRow - closest);
}

/**
 * @param {number[]} sortedRows
 * @param {number} rawRow
 */
function nearestRawRow(sortedRows, rawRow) {
  let closest = sortedRows[0] ?? 1;
  let bestDist = Infinity;
  for (const r of sortedRows) {
    const d = Math.abs(r - rawRow);
    if (d < bestDist) {
      bestDist = d;
      closest = r;
    }
  }
  return closest;
}

/**
 * @typedef {{ x: number, y: number, width: number, height: number, rx: number, cx: number, cy: number, deg: number }} MarkerRect
 */

/**
 * 展開直後の順次出現演出用に、指定エリア内の各ステージの入口マスからの 4 近傍距離（0, 1, 2, ...）を返す。
 *
 * @param {PlacedStage[]} stages
 * @param {string} area
 * @param {string} entryKey
 * @returns {Map<string, number>}
 */
export function areaRevealSteps(stages, area, entryKey) {
  /** @type {Map<string, number>} */
  const steps = new Map();
  const inArea = stages.filter((s) => s.area === area && s.state !== 'signal');
  if (inArea.length === 0) return steps;

  const entry = inArea.find((s) => s.key === entryKey) ?? inArea[0];
  const byPos = new Map(inArea.map((s) => [positionKey(s.row, s.col), s]));
  const queue = [entry];
  steps.set(entry.key, 0);

  let head = 0;
  let maxStep = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const dist = steps.get(cur.key) ?? 0;
    const neighbors = [
      [cur.row - 1, cur.col],
      [cur.row + 1, cur.col],
      [cur.row, cur.col - 1],
      [cur.row, cur.col + 1],
    ];
    for (const [nr, nc] of neighbors) {
      const next = byPos.get(positionKey(nr, nc));
      if (next == null || steps.has(next.key)) continue;
      const nextDist = dist + 1;
      steps.set(next.key, nextDist);
      if (nextDist > maxStep) maxStep = nextDist;
      queue.push(next);
    }
  }

  for (const stage of inArea) {
    if (!steps.has(stage.key)) steps.set(stage.key, maxStep + 1);
  }
  return steps;
}

/**
 * 解放済みマスのずらし半透過面（版ズレ）の矩形を返す。
 * @param {PlacedStage} stage
 * @returns {MarkerRect}
 */
export function markerFillRect(stage) {
  const x0 = (stage.col - 1) * CELL_UNIT;
  const y0 = (stage.row - 1) * CELL_UNIT;
  const dx = 5.5 + jitter(stage.idx * 7 + 1, 1.8);
  const dy = 5.0 + jitter(stage.idx * 7 + 2, 1.6);
  const deg = jitter(stage.idx * 7 + 3, 1.2);
  return {
    x: x0 + 8 + dx,
    y: y0 + 8 + dy,
    width: 84,
    height: 84,
    rx: 7,
    cx: x0 + 50,
    cy: y0 + 50,
    deg,
  };
}

/**
 * マスのラフな 4 画マーカー枠線を生成する。
 * 外周は太め・同エリア隣との境目は細め、ロック中は全体を少し細くする。
 *
 * @param {PlacedStage} stage
 * @param {Map<string, PlacedStage>} byPos
 * @returns {MarkerRect[]}
 */
export function markerStrokeBars(stage, byPos) {
  const locked = stage.state === 'locked';
  const x0 = (stage.col - 1) * CELL_UNIT;
  const y0 = (stage.row - 1) * CELL_UNIT;
  const sameTop = byPos.get(positionKey(stage.row - 1, stage.col))?.area === stage.area;
  const sameRight = byPos.get(positionKey(stage.row, stage.col + 1))?.area === stage.area;
  const sameBottom = byPos.get(positionKey(stage.row + 1, stage.col))?.area === stage.area;
  const sameLeft = byPos.get(positionKey(stage.row, stage.col - 1))?.area === stage.area;

  const inset = 6.5;
  const over = 3.5;
  const span = CELL_UNIT - inset * 2;

  /**
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {number} seed
   * @param {boolean} outer
   * @returns {MarkerRect}
   */
  const bar = (x, y, w, h, seed, outer) => {
    const t = locked ? (outer ? 5.2 : 3.0) : outer ? 7.0 : 3.8;
    const isH = w > h;
    const width = isH ? w + over * 2 + jitter(seed, 2.5) : t;
    const height = isH ? t : h + over * 2 + jitter(seed, 2.5);
    const bx = (isH ? x - over : x - t / 2) + jitter(seed + 11, 1.1);
    const by = (isH ? y - t / 2 : y - over) + jitter(seed + 17, 1.1);
    const deg = jitter(seed + 23, 1.0);
    return {
      x: bx,
      y: by,
      width,
      height,
      rx: t * 0.45,
      cx: bx + width / 2,
      cy: by + height / 2,
      deg,
    };
  };

  /** @type {MarkerRect[]} */
  const parts = [];
  parts.push(bar(x0 + inset, y0 + inset, span, 0, stage.idx * 31 + 1, !sameTop));
  if (!sameBottom) parts.push(bar(x0 + inset, y0 + CELL_UNIT - inset, span, 0, stage.idx * 31 + 2, true));
  parts.push(bar(x0 + inset, y0 + inset, 0, span, stage.idx * 31 + 3, !sameLeft));
  if (!sameRight) parts.push(bar(x0 + CELL_UNIT - inset, y0 + inset, 0, span, stage.idx * 31 + 4, true));
  return parts;
}

/**
 * エリア間を繋ぐ手書き風の蛇行曲線点線と、海峡時のみ添える水色マーカー帯のパスを返す。
 *
 * @param {PlacedLink} link
 * @param {number} cols
 * @returns {{ wavePath: string | null, curvePath: string }}
 */
export function linkGeometry(link, cols) {
  const width = cols * CELL_UNIT;
  let wavePath = null;
  if (link.strait) {
    const y = (link.gapRow - 0.5) * CELL_UNIT;
    wavePath = `M 16,${y} C ${width * 0.24},${y - 16} ${width * 0.48},${y + 16} ${width * 0.72},${y - 4} C ${width * 0.85},${y - 14} ${width * 0.92},${y} ${width - 16},${y + 6}`;
  }

  const ax = (link.fromCol - 0.5) * CELL_UNIT;
  const ay = (link.fromRow - 0.5) * CELL_UNIT;
  const bx = (link.toCol - 0.5) * CELL_UNIT;
  const by = (link.toRow - 0.5) * CELL_UNIT;
  const dx = bx - ax;
  const dy = by - ay;
  const margin = 6;

  // 標準（上から下へ渡るエリア間リンク）：下辺から出て上辺へ入る手書き風の緩やかな蛇行 3 次ベジェ
  if (dy > CELL_UNIT) {
    const shiftX = Math.sign(dx) * Math.min(Math.abs(dx) * 0.08, 12);
    const p1x = ax + shiftX;
    const p1y = ay + CELL_UNIT / 2 + margin;
    const p2x = bx - shiftX;
    const p2y = by - CELL_UNIT / 2 - margin;
    const spanY = Math.max(p2y - p1y, 24);
    const dir = link.idx % 2 === 0 ? 1 : -1;

    let c1x;
    let c2x;
    if (Math.abs(dx) < 1) {
      const sway = dir * (28 + jitter(link.idx * 13 + 5, 5));
      c1x = p1x + sway;
      c2x = p2x - sway * 0.85;
    } else {
      const wobble = jitter(link.idx * 17 + 3, 14);
      c1x = p1x + dx * 0.14 + wobble;
      c2x = p2x - dx * 0.14 - wobble * 0.7;
    }

    const c1y = p1y + spanY * 0.56;
    const c2y = p2y - spanY * 0.56;
    const curvePath = `M ${p1x.toFixed(1)},${p1y.toFixed(1)} C ${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`;
    return { wavePath, curvePath };
  }

  // 汎用フォールバック（横・逆方向など）：マス外縁クリップ＋緩やかな 2 次ベジェ弧
  const len = Math.hypot(dx, dy);
  if (len < 1) {
    return { wavePath, curvePath: `M ${ax.toFixed(1)},${ay.toFixed(1)} L ${bx.toFixed(1)},${by.toFixed(1)}` };
  }
  const ux = dx / len;
  const uy = dy / len;
  const toEdge = CELL_UNIT / 2 / Math.max(Math.abs(ux), Math.abs(uy));
  const d = Math.min(toEdge + margin, len * 0.45);
  const p1x = ax + ux * d;
  const p1y = ay + uy * d;
  const p2x = bx - ux * d;
  const p2y = by - uy * d;
  const bend = (link.idx % 2 === 0 ? 1 : -1) * Math.min(len * 0.14, 30);
  const cx = (p1x + p2x) / 2 - uy * bend;
  const cy = (p1y + p2y) / 2 + ux * bend;
  const curvePath = `M ${p1x.toFixed(1)},${p1y.toFixed(1)} Q ${cx.toFixed(1)},${cy.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`;
  return { wavePath, curvePath };
}

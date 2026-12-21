import elii, { computed, each, untrack } from 'elii';
import { boardGuides, relatedCells } from './state.js';

const { html, css } = elii(import.meta.url);

const CELL_UNIT = 25;

/**
 * 盤面の前面マーカー層。選択・関連・ガイド・ヒント・矛盾をすべて半透過マーカーで描く。
 * 1 マス = 25×25 の viewBox を使うことで 4×4 / 6×6 とも同じ比率で描く。
 *
 * @param {BoardOverlayProps} props
 */
export function BoardOverlay({ spec, puzzle, input, selection, settings, memoOn, hintMark, conflicts }) {
  const size = spec.size;
  const viewSize = size * CELL_UNIT;

  const guides = computed(() => boardGuides(spec, puzzle, input.get(), selection.get(), memoOn.get(), settings.get().support));
  const related = computed(() => relatedCells(spec, puzzle, input.get(), selection.get(), settings.get().support));
  const conflictIndices = computed(() => {
    const mask = conflicts.get();
    /** @type {number[]} */
    const indices = [];
    for (let i = 0; i < mask.length; i++) {
      if (mask[i]) indices.push(i);
    }
    return indices;
  });

  return html`
  <svg class="overlay" viewBox=${`0 0 ${viewSize} ${viewSize}`} aria-hidden="true">
    <g class="guide-layer">
      ${each(
        guides,
        (g) => `${g.index}:${g.kind}`,
        (g) => {
          const { index, kind } = untrack(() => g.get());
          return guideMark(size, index, kind);
        },
      )}
    </g>
    <g class="hint-layer">
      ${computed(() => {
        const current = hintMark.get();
        if (current == null) return null;
        return [...current.auxCells.map((idx) => hintAuxMark(size, idx)), hintCellMark(size, current.cell, current.kind)];
      })}
    </g>
    <g class="related-layer">
      ${each(
        related,
        (idx) => idx,
        (idx) =>
          relatedMark(
            size,
            untrack(() => idx.get()),
          ),
      )}
    </g>
    <g class="conflict-layer">
      ${each(
        conflictIndices,
        (idx) => idx,
        (idx) =>
          conflictMark(
            size,
            untrack(() => idx.get()),
          ),
      )}
    </g>
    <g class="select-layer">
      ${computed(() => {
        const current = selection.get();
        return current?.kind === 'cell' ? selectMark(size, current.index) : null;
      })}
    </g>
  </svg>`;
}

/**
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @param {number} deg1
 * @param {number} deg2
 */
function overlapArc(cx, cy, rx, ry, deg1, deg2) {
  const r1 = (deg1 * Math.PI) / 180;
  const r2 = (deg2 * Math.PI) / 180;
  const x1 = (cx + Math.cos(r1) * rx).toFixed(2);
  const y1 = (cy + Math.sin(r1) * ry).toFixed(2);
  const x2 = (cx + Math.cos(r2) * rx).toFixed(2);
  const y2 = (cy + Math.sin(r2) * ry).toFixed(2);
  return `M ${x1} ${y1} A ${rx} ${ry} 0 0 1 ${x2} ${y2}`;
}

/**
 * 1 箇所だけマーカー線が短く重なった傾き楕円リング。
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @param {number} strokeWidth
 * @param {string} stroke
 * @param {number} spanDeg
 */
function markerOval(cx, cy, rx, ry, strokeWidth, stroke, spanDeg) {
  const deg1 = -102;
  const arc = overlapArc(cx, cy, rx, ry, deg1, deg1 + spanDeg);
  return html`
  <g class="oval">
    <ellipse cx=${cx} cy=${cy} rx=${rx} ry=${ry} fill="none" stroke=${stroke} stroke-width=${strokeWidth} />
    <path d=${arc} fill="none" stroke=${stroke} stroke-width=${strokeWidth} stroke-linecap="round" />
  </g>`;
}

/**
 * 盤面ガイド：控えめ傾き楕円（-12°、1 箇所の短い重なり付き）。
 *
 * @param {number} size
 * @param {number} index
 * @param {CellGuideKind} kind
 */
function guideMark(size, index, kind) {
  const cx = (index % size) * CELL_UNIT + CELL_UNIT / 2;
  const cy = Math.floor(index / size) * CELL_UNIT + CELL_UNIT / 2;
  if (kind === 'piece') return markerOval(cx, cy, 8.5, 7.5, 2.2, 'var(--guide-marker)', 6);
  if (kind === 'mark') return markerOval(cx, cy, 2.8, 2.45, 1.7, 'var(--guide-marker)', 4);
  return markerOval(cx, cy, 2.05, 1.8, 1.6, 'var(--guide-marker)', 4);
}

/**
 * ヒント対象マス：4 画矩形囲い（角度なし・はみ出し 0・太さ 2.1）。
 * 通常ヒントは蛍光イエロー（--hint-marker）、間違い指摘は赤（--conflict-marker）で描く。
 * 4 本を別 rect で描くことで四隅が半透過で重なり自然に濃くなる。
 *
 * @param {number} size
 * @param {number} index
 * @param {'hint' | 'wrong'} kind
 */
function hintCellMark(size, index, kind) {
  const x0 = (index % size) * CELL_UNIT;
  const y0 = Math.floor(index / size) * CELL_UNIT;
  const t = 2.1;
  const rx = (t * 0.42).toFixed(2);
  const inset = 2.8;
  const span = (CELL_UNIT - inset * 2).toFixed(2);
  const fill = kind === 'wrong' ? 'var(--conflict-marker)' : 'var(--hint-marker)';
  return html`
  <g fill=${fill}>
    <rect class="hint-bar" x=${(x0 + inset).toFixed(2)} y=${(y0 + inset).toFixed(2)} width=${span} height=${t} rx=${rx} />
    <rect class="hint-bar" x=${(x0 + inset).toFixed(2)} y=${(y0 + CELL_UNIT - inset - t).toFixed(2)} width=${span} height=${t} rx=${rx} />
    <rect class="hint-bar" x=${(x0 + inset).toFixed(2)} y=${(y0 + inset).toFixed(2)} width=${t} height=${span} rx=${rx} />
    <rect class="hint-bar" x=${(x0 + CELL_UNIT - inset - t).toFixed(2)} y=${(y0 + inset).toFixed(2)} width=${t} height=${span} rx=${rx} />
  </g>`;
}

/**
 * ヒント補助マス（交差・ペア・別マス仮置き）：蛍光イエローの角丸照準（4 隅の角丸 L 字）。
 *
 * @param {number} size
 * @param {number} index
 */
function hintAuxMark(size, index) {
  const x0 = (index % size) * CELL_UNIT;
  const y0 = Math.floor(index / size) * CELL_UNIT;
  const inset = 3.4;
  const arm = 4.8;
  const r = 2.0;
  const x1 = x0 + inset;
  const y1 = y0 + inset;
  const x2 = x0 + CELL_UNIT - inset;
  const y2 = y0 + CELL_UNIT - inset;
  const f = (/** @type {number} */ v) => v.toFixed(2);
  const d = [
    `M${f(x1)},${f(y1 + arm)} V${f(y1 + r)} Q${f(x1)},${f(y1)} ${f(x1 + r)},${f(y1)} H${f(x1 + arm)}`,
    `M${f(x2 - arm)},${f(y1)} H${f(x2 - r)} Q${f(x2)},${f(y1)} ${f(x2)},${f(y1 + r)} V${f(y1 + arm)}`,
    `M${f(x1)},${f(y2 - arm)} V${f(y2 - r)} Q${f(x1)},${f(y2)} ${f(x1 + r)},${f(y2)} H${f(x1 + arm)}`,
    `M${f(x2 - arm)},${f(y2)} H${f(x2 - r)} Q${f(x2)},${f(y2)} ${f(x2)},${f(y2 - r)} V${f(y2 - arm)}`,
  ].join(' ');
  return html`
  <path d=${d} fill="none" stroke="var(--hint-marker)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />`;
}

/**
 * 関連マス：スート足元のラベル風下線（rotate -5°）。
 *
 * @param {number} size
 * @param {number} index
 */
function relatedMark(size, index) {
  const cx = (index % size) * CELL_UNIT + CELL_UNIT / 2;
  const cy = Math.floor(index / size) * CELL_UNIT + CELL_UNIT / 2;
  return html`
  <rect
    class="related"
    x=${(cx - 7.8).toFixed(2)}
    y=${(cy + 4.0).toFixed(2)}
    width="15.6"
    height="3.2"
    rx="1.1"
    fill="var(--select-marker)"
  />`;
}

/**
 * 矛盾：右肩の赤マーカーミニバツ（2 画・手書き角度 41° / -49°）。
 *
 * @param {number} size
 * @param {number} index
 */
function conflictMark(size, index) {
  const cx = (index % size) * CELL_UNIT + CELL_UNIT / 2 + 6.2;
  const cy = Math.floor(index / size) * CELL_UNIT + CELL_UNIT / 2 - 6.2;
  const len = 7.4;
  const t = 1.8;
  const rx = (t * 0.44).toFixed(2);
  const x = (cx - len / 2).toFixed(2);
  const y = (cy - t / 2).toFixed(2);
  return html`
  <g fill="var(--conflict-marker)">
    <rect class="conflict-a" x=${x} y=${y} width=${len} height=${t} rx=${rx} />
    <rect class="conflict-b" x=${x} y=${y} width=${len} height=${t} rx=${rx} />
  </g>`;
}

/**
 * 選択マス：ほんのり傾いた楕円リング（-12°、1 箇所の短い重なり付き）。
 *
 * @param {number} size
 * @param {number} index
 */
function selectMark(size, index) {
  const cx = (index % size) * CELL_UNIT + CELL_UNIT / 2;
  const cy = Math.floor(index / size) * CELL_UNIT + CELL_UNIT / 2;
  return markerOval(cx, cy, 8.5, 7.2, 2.7, 'var(--select-marker)', 6);
}

css`
  .overlay {
    position: absolute;
    inset: 0;
    z-index: 4;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .oval,
  .related,
  .conflict-a,
  .conflict-b,
  .hint-bar {
    transform-box: fill-box;
    transform-origin: center;
  }

  .oval {
    transform: rotate(-12deg);
    rotate: random(-8deg, 8deg);
  }

  .related {
    transform: rotate(-5deg);
    rotate: random(-3deg, 3deg);
    translate: random(-0.4px, 0.4px) random(-0.4px, 0.4px);
  }

  .conflict-a {
    transform: rotate(41deg);
    rotate: random(-5deg, 5deg);
  }

  .conflict-b {
    transform: rotate(-49deg);
    rotate: random(-5deg, 5deg);
  }

  .hint-bar {
    rotate: random(-1.5deg, 1.5deg);
  }
`;

import elii from 'elii';
import { CELL_UNIT, linkCurve, regionEdges, secretEdgeLayout } from './layout.js';

const { html, css } = elii(import.meta.url);

// 手描き風の細身不等号（100 単位 = 1 マス基準、右向き >）
export const CHEVRON_PATH = 'M-5.5,-8.1 Q0.4,-3.5 6.0,-0.1 Q0.2,4.0 -5.9,8.2';

/**
 * 盤面の背面静的 SVG 層（z-index: 1）。機械的な領域区切り線の上に手描きの色リンクを重ねる。
 * @param {{ spec: Spec; puzzle: Puzzle }} props
 */
export function BoardBack({ spec, puzzle }) {
  const size = spec.size;
  const viewSize = size * CELL_UNIT;
  const scale = size / 4;
  const regionPath =
    spec.regionType === 'none' || puzzle.regions == null
      ? ''
      : regionEdges(size, puzzle.regions)
          .map((e) => `M${e.x1},${e.y1} L${e.x2},${e.y2}`)
          .join(' ');
  const links = puzzle.clues.filter((clue) => clue.kind === 'color-diff' || clue.kind === 'color-same');

  return html`
  <svg class="layer back" viewBox=${`0 0 ${viewSize} ${viewSize}`} aria-hidden="true">
    ${regionPath ? html`<path class="regions" d=${regionPath} stroke-width=${(6.5 * scale).toFixed(2)} />` : null}
    <g class="links">
      ${links.map((clue) => {
        const { d, strokeWidth, dash } = linkCurve(size, clue.idx1, clue.idx2);
        return html`<path d=${d} stroke-width=${strokeWidth} stroke-dasharray=${`${dash} ${dash}`} />`;
      })}
    </g>
  </svg>`;
}

/**
 * 盤面の前面静的 SVG 層（z-index: 3）。領域区切り・セルより前面に不等号と秘密和を描く。
 * @param {{ size: number; clues: readonly Clue[] }} props
 */
export function BoardFront({ size, clues }) {
  const viewSize = size * CELL_UNIT;
  const { ranks, sums } = secretEdgeLayout(size, clues);
  if (ranks.length === 0 && sums.length === 0) return null;

  return html`
  <svg class="layer front" viewBox=${`0 0 ${viewSize} ${viewSize}`} aria-hidden="true">
    <g class="ranks">
      ${ranks.map(
        ({ x, y, deg }) => html`
        <g transform=${`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`}>
          <path class="halo" d=${CHEVRON_PATH} />
          <path class="ink" d=${CHEVRON_PATH} />
        </g>`,
      )}
    </g>
    <g class="sums">
      ${sums.map(
        ({ x, y, sum }) => html`
        <text x=${x.toFixed(1)} y=${(y + 0.5).toFixed(1)} text-anchor="middle" dominant-baseline="central" font-size="24">${sum}</text>`,
      )}
    </g>
  </svg>`;
}

css`
  .layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .back {
    z-index: 1;
    overflow: hidden;

    .regions {
      fill: none;
      stroke: #fff;
      stroke-linecap: square;
    }

    .links path {
      fill: none;
      stroke: #fff;
      stroke-linecap: round;
    }
  }

  .front {
    z-index: 3;
    overflow: visible;

    .ranks path {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .ranks .halo {
      stroke: #fff;
      stroke-width: 6.8;
    }

    .ranks .ink {
      stroke: var(--border);
      stroke-width: 3.1;
    }

    .sums text {
      font-family: var(--font-hand);
      font-weight: 400;
      fill: var(--border);
      stroke: #fff;
      stroke-width: 5.2;
      stroke-linejoin: round;
      paint-order: stroke fill;
    }
  }
`;

import elii from 'elii';

const { html, css } = elii(import.meta.url);

// 手描き風の白小丸（外径 r≈16）と、色マス用の中心塗り（r≈10.8）
export const CELL_DOT_OUTER_PATH =
  'M0,-15.5 C9.4,-16.1 16.2,-8.7 15.7,0.6 C15.2,9.7 8.5,16.0 -0.5,15.6 C-9.7,15.2 -16.1,8.3 -15.6,-0.8 C-15.1,-9.5 -8.5,-15.0 0,-15.5 Z';
export const CELL_DOT_INNER_PATH =
  'M0,-10.5 C6.3,-10.9 10.9,-5.9 10.6,0.4 C10.3,6.5 5.7,10.8 -0.3,10.5 C-6.5,10.3 -10.9,5.6 -10.5,-0.5 C-10.2,-6.4 -5.7,-10.1 0,-10.5 Z';

/**
 * 空きマスの手描き白小丸（color が null）と色マス（中心をスート色の赤/黒で塗り潰し）。
 * @param {boolean | null} color
 */
export function CellDot(color) {
  return html`
  <span class="dot">
    <svg viewBox="-18 -18 36 36" aria-hidden="true">
      <path class="outer" d=${CELL_DOT_OUTER_PATH} />
      ${color == null ? null : html`<path class=${{ inner: true, red: color }} d=${CELL_DOT_INNER_PATH} />`}
    </svg>
  </span>`;
}

css`
  .dot {
    position: absolute;
    left: 50%;
    top: 50%;
    z-index: 0;
    width: calc(var(--cell) * 0.23);
    height: calc(var(--cell) * 0.23);
    transform: translate(-50%, -50%);
    pointer-events: none;

    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .outer {
      fill: #fff;
    }

    .inner {
      fill: #2e3746;

      &.red {
        fill: #d63b50;
      }
    }
  }
`;

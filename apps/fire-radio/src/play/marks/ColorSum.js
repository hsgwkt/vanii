import elii from 'elii';

const { html, css } = elii(import.meta.url);

/**
 * 同色数。文字ギリギリの極小四角シールで描き、空マスでは小丸に半分重ね、スート上では中心からわずかに左上へ重ねる。
 * @param {number} sum
 * @param {boolean} onPiece
 */
export function ColorSum(sum, onPiece) {
  return html`
  <span class=${{ sticker: true, 'on-piece': onPiece }}>
    <svg viewBox="-2 -2 24 24" aria-hidden="true">
      <rect class="shadow" x="0" y="0" width="20" height="20" rx="2.6" transform="translate(1.5 1.5)" />
      <rect class="body" x="0" y="0" width="20" height="20" rx="2.6" />
      <text class="num" x="10" y="10.4" text-anchor="middle" dominant-baseline="central" font-size="18">${sum}</text>
    </svg>
  </span>`;
}

css`
  .sticker {
    position: absolute;
    z-index: 1;
    left: 42%;
    top: 41%;
    width: calc(var(--cell) * 0.22);
    height: calc(var(--cell) * 0.22);
    transform: translate(-50%, -50%) rotate(-5deg);
    pointer-events: none;

    &.on-piece {
      left: 44%;
      top: 43%;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .shadow {
      fill: var(--note-shadow);
    }

    .body {
      fill: #fff;
      stroke: var(--border);
      stroke-width: 1.55;
    }

    .num {
      font-family: var(--font-hand);
      font-weight: 400;
      fill: var(--border);
    }
  }
`;

import elii from 'elii';
import { SUIT_SHAPES } from '../shared/suit-shapes.js';
import { SUIT_RED } from './suits.js';

const { html, css } = elii(import.meta.url);

/**
 * 盤面のスート。固定は濃ベタ・影なし、手置きは 3 層入れ子・影あり。
 * 太め白縁＋細め灰縁のステッカー縁はどちらも同じ。
 *
 * @param {number} digit
 * @param {boolean} fixed
 */
export function Suit(digit, fixed) {
  return html`
  <span class=${{ piece: true, placed: !fixed }}>
    ${SuitIcon(digit, { solid: fixed, shadow: !fixed })}
  </span>`;
}

/**
 * 丸っこいスートのステッカー SVG。SuitButton とも共有する。
 *
 * @param {number} digit
 * @param {{ solid?: boolean, shadow?: boolean }} [options]
 */
export function SuitIcon(digit, { solid = false, shadow = false } = {}) {
  const { d, cx, cy } = SUIT_SHAPES[digit] ?? SUIT_SHAPES[1];
  const red = SUIT_RED[digit] === true;
  return html`
  <svg class=${{ icon: true, red }} viewBox="-6 -6 36 36" aria-hidden="true">
    ${shadow ? html`<path class="shadow" d=${d} />` : null}
    <path class="rim-outer" d=${d} />
    <path class="rim-inner" d=${d} />
    <path class="fill-main" d=${d} />
    ${
      solid
        ? null
        : [
            html`<g transform=${`translate(${cx},${cy}) scale(0.68) translate(${-cx},${-cy})`}><path class="fill-mid" d=${d} /></g>`,
            html`<g transform=${`translate(${cx},${cy}) scale(0.36) translate(${-cx},${-cy})`}><path class="fill-main" d=${d} /></g>`,
          ]
    }
  </svg>`;
}

/**
 * メモ用のミニスート SVG。スート中心と同じ丸っこい濃色シルエットに白縁を付ける。
 * ボタン上など白地に置くときは border: true で灰縁を重ねる。
 *
 * @param {number} digit
 * @param {{ border?: boolean }} [options]
 */
export function SuitMark(digit, { border = false } = {}) {
  const { d } = SUIT_SHAPES[digit] ?? SUIT_SHAPES[1];
  const red = SUIT_RED[digit] === true;
  return html`
  <svg class=${{ mini: true, red }} viewBox="-4 -4 32 32" aria-hidden="true">
    ${border ? html`<path class="mini-rim" d=${d} />` : null}
    <path class="mini-body" d=${d} />
  </svg>`;
}

css`
  .piece {
    display: block;
    width: calc(var(--cell) * 0.76);
    height: calc(var(--cell) * 0.76);

    &.placed {
      translate: random(-3%, 3%) random(-3%, 3%);
      rotate: random(-5deg, 5deg);
    }
  }

  .icon {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    --suit-main: #2e3746;
    --suit-mid: #5b6a82;

    &.red {
      --suit-main: #d63b50;
      --suit-mid: #ee7f8f;
    }
  }

  .shadow {
    fill: var(--note-shadow, #b8cee3);
    stroke: var(--note-shadow, #b8cee3);
    stroke-width: 8;
    stroke-linejoin: round;
    stroke-linecap: round;
    transform: translate(0.9px, 1.4px);
  }

  .rim-outer {
    fill: #fff;
    stroke: var(--border);
    stroke-width: 8;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .rim-inner {
    fill: #fff;
    stroke: #fff;
    stroke-width: 6.2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .fill-main {
    fill: var(--suit-main);
    stroke: var(--suit-main);
    stroke-width: 1.2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .fill-mid {
    fill: var(--suit-mid);
  }

  .mini {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    --suit-main: #2e3746;

    &.red {
      --suit-main: #d63b50;
    }
  }

  .mini-rim {
    fill: #fff;
    stroke: var(--border);
    stroke-width: 9.2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .mini-body {
    fill: var(--suit-main);
    stroke: #fff;
    stroke-width: 5.5;
    stroke-linejoin: round;
    stroke-linecap: round;
    paint-order: stroke fill;
  }
`;

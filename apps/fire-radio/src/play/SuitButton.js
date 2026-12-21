import elii, { computed } from 'elii';
import { SUIT_GLYPH, SUIT_RED } from './suits.js';
import { Button } from '../shared/ui/Button.js';
import { SuitIcon, SuitMark } from './Suit.js';

const { html, css } = elii(import.meta.url);

const digits = [1, 2, 3, 4];
let capSeq = 0;

// 上側 180°（真左 -90° 〜 真上 0° 〜 真右 +90°）で 0〜最大枚数の配置数をダイヤル指針で示す（超過は終端止め）。
const DIAL_START_DEG = -90;
const DIAL_END_DEG = 90;

/**
 * @param {number} count
 * @param {number} total
 */
function dialAngle(count, total) {
  const ratio = total > 0 ? Math.min(Math.max(count, 0), total) / total : 0;
  return DIAL_START_DEG + (DIAL_END_DEG - DIAL_START_DEG) * ratio;
}

/**
 * スートの入力。2 重円ダイヤル式（金庫・ラジオツマミ風）。
 * 外円と内円の極細の隙間に 1 本の回転指針を持ち、配置数（0〜定数、超過は終端止め）に応じて上側 180°（9 時〜3 時）を回る。
 * メモ中はミニスート（SuitMark）に置き換え、秘密数字の候補は内円の下弧に並べる。
 * 選択中は内円の上端半月キャップを出し、ガイド時は縁・白・影を淡いガイド色にする。
 *
 * @param {SuitButtonProps} props
 */
export function SuitButton({ digit, count, total, candidates, secret, memo, pressed, guided, onclick }) {
  const seq = ++capSeq;
  const capId = `suit-cap-${seq}`;
  const gradId = `suit-grad-${seq}`;
  const label = computed(() => {
    const name = `${SUIT_GLYPH[digit]} ${count.get()}/${total}`;
    if (!secret) return name;
    return `${name} ${digits.filter((rank) => candidates.get()[rank - 1]).join(' ')}`.trim();
  });
  const pointerStyle = computed(() => ({
    transform: `rotate(${dialAngle(count.get(), total).toFixed(1)}deg)`,
  }));

  return html`
  <span
    class=${computed(() => ({
      suit: true,
      red: SUIT_RED[digit],
      secret,
      memo: memo.get(),
      guide: guided.get(),
    }))}
  >
    ${Button({
      pressed,
      label,
      instant: true,
      onclick,
      children: [
        html`
        <svg class="dial" viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id=${gradId} x1="0" y1="0" x2="0" y2="1">
              <stop class="dial-stop-top" offset="0%" />
              <stop class="dial-stop-top" offset="50%" />
              <stop class="dial-stop-bot" offset="50%" />
              <stop class="dial-stop-bot" offset="100%" />
            </linearGradient>
            <clipPath id=${capId}>
              <circle cx="60" cy="60" r="40.45" />
            </clipPath>
          </defs>
          <circle class="dial-shadow" cx="63.4" cy="64.6" r="49.3" />
          <circle class="dial-white" cx="60" cy="60" r="49.3" />
          <circle class="dial-outer" cx="60" cy="60" r="45.8" fill=${`url(#${gradId})`} />
          <g class="pointer" style=${pointerStyle}>
            <line class="pointer-line" x1="60" y1="19" x2="60" y2="14.2" />
          </g>
          <circle class="dial-inner" cx="60" cy="60" r="41" fill=${`url(#${gradId})`} />
          ${computed(() =>
            pressed.get()
              ? html`
                <g clip-path=${`url(#${capId})`}>
                  <rect class="cap-fill" x="14" y="18.9" width="92" height="13.2" />
                  <line class="cap-edge" x1="14" y1="32.1" x2="106" y2="32.1" />
                </g>`
              : null,
          )}
        </svg>`,
        html`
        <span class="face" aria-hidden="true">
          ${computed(() => (memo.get() ? SuitMark(digit, { border: true }) : SuitIcon(digit)))}
        </span>`,
        secret ? rankArc(candidates) : null,
      ],
    })}
  </span>`;
}

/**
 * @param {import('elii').Signal<boolean[]>} candidates
 */
function rankArc(candidates) {
  return html`
  <span class="arc" aria-hidden="true">
    ${digits.map(
      (rank) => html`
      <span class="rank" hidden=${computed(() => !candidates.get()[rank - 1])}>${rank}</span>`,
    )}
  </span>`;
}

css`
  .suit {
    position: relative;
    display: grid;
    aspect-ratio: 1;
    color: var(--border);
    --dial-top: #f7f5ee;
    --dial-bot: #e9e6dc;

    > button {
      position: relative;
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
      min-height: 0;
      padding: 0;
      border-radius: 50%;
    }

    &.guide {
      --border: var(--guide-border);
      --btn-shadow: var(--guide-shadow);
      --dial-top: var(--guide-white);
      --dial-bot: var(--guide-white);
    }

    &.red {
      color: #c41e3a;

      .rank {
        color: #c41e3a;
      }
    }
  }

  .dial {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  .dial-shadow {
    fill: var(--btn-shadow, var(--photo-shadow, #294673));
  }

  .dial-white {
    fill: #fff;
  }

  .dial-stop-top {
    stop-color: var(--dial-top);
  }

  .dial-stop-bot {
    stop-color: var(--dial-bot);
  }

  .dial-outer {
    stroke: var(--border);
    stroke-width: 2.2;
  }

  .pointer {
    transform-origin: 60px 60px;
    transition: transform 320ms linear(0, 0.222, 0.611, 0.917, 1.072, 1.107, 1.079, 1.038, 1.007, 0.992, 0.989, 0.992, 0.996, 1);
  }

  .pointer-line {
    stroke: var(--border);
    stroke-width: 3.2;
    stroke-linecap: butt;
  }

  .dial-inner {
    stroke: rgb(from var(--border) r g b / 0.46);
    stroke-width: 1.1;
  }

  .cap-fill {
    fill: var(--select);
  }

  .cap-edge {
    stroke: var(--select-edge);
    stroke-width: 2.2;
  }

  .face {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;

    > svg {
      width: 52%;
      height: 52%;
    }
  }

  .suit.secret .face > svg {
    width: 44%;
    height: 44%;
    transform: translateY(-12%);
  }

  /* メモ中は盤面に配置されるミニスート（SuitMark）と同等のサイズ感に合わせる。 */
  .suit.memo .face > svg {
    width: 24%;
    height: 24%;
  }

  .suit.secret.memo .face > svg {
    width: 22%;
    height: 22%;
    transform: translateY(-14%);
  }

  .arc {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .rank {
    position: absolute;
    --angle: calc(180deg - sibling-index() * 36deg);
    left: calc(50% + cos(var(--angle)) * 23.5%);
    top: calc(50% + sin(var(--angle)) * 23.5%);
    transform: translate(-50%, -50%);
    font-family: var(--font-ui);
    font-size: 0.58rem;
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--border);
  }
`;

import elii, { computed } from 'elii';
import { Button } from '../shared/ui/Button.js';

const { html, css } = elii(import.meta.url);

const digits = [1, 2, 3, 4];

/**
 * 秘密数字の 4 連連結プリセットバー（ラジオ選局キー見立て）。
 * 縦画面・横画面とも共通サイズ（幅 9.5rem × 高さ 1.28rem 中央寄せ）で、外枠・外周白縁・不透明ソリッド影を 1 つにまとめる。
 * 選択中の区画だけ上端キャップを出し、ガイド時はバー全体の縁・白・影を淡いガイド色にする。
 *
 * @param {RankBarProps} props
 */
export function RankBar({ selection, guided, onRank }) {
  return html`
  <div class=${computed(() => ({ bar: true, guide: guided.get() }))} role="group" aria-label="秘密数字">
    ${digits.map((rank) => {
      const pressed = computed(() => {
        const current = selection.get();
        return current?.kind === 'rank' && current.rank === rank;
      });
      return Button({
        pressed,
        instant: true,
        onclick: () => onRank(rank),
        children: [
          computed(() => (pressed.get() ? html`<span class="select-cap" aria-hidden="true"></span>` : null)),
          html`<span class="digit">${rank}</span>`,
        ],
      });
    })}
  </div>`;
}

css`
  .bar {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    width: min(9.5rem, 100%);
    margin-inline: auto;
    border: 0.1rem solid var(--border);
    border-radius: 0.34rem;
    background: linear-gradient(to bottom, #f7f5ee 0 50%, #e9e6dc 50% 100%);
    box-shadow:
      0 0 0 0.08rem #fff,
      0.14rem 0.2rem 0 0.08rem var(--btn-shadow, var(--photo-shadow, #294673));
    overflow: hidden;

    &.guide {
      --border: var(--guide-border);
      --btn-shadow: var(--guide-shadow);
      background: var(--guide-white);
    }

    > button {
      position: relative;
      display: grid;
      place-items: center;
      width: 100%;
      min-height: 1.28rem;
      padding: 0;
      color: var(--border);
      line-height: 1;

      &:active:not(:disabled) {
        transform: none;
        opacity: 1;
        background: rgb(from var(--border) r g b / 0.1);
      }

      + button {
        border-left: 0.08rem solid rgb(from var(--border) r g b / 0.42);
      }
    }
  }

  .select-cap {
    position: absolute;
    top: 0;
    left: 0.26rem;
    right: 0.26rem;
    height: 0.2rem;
    background: var(--select);
    border: 0.09rem solid var(--select-edge);
    border-top: none;
    border-radius: 0 0 0.14rem 0.14rem;
    pointer-events: none;
  }

  .digit {
    position: relative;
    z-index: 1;
    font-family: var(--font-ui);
    font-size: 0.62rem;
    font-weight: 700;
  }
`;

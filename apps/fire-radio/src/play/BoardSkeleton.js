import elii from 'elii';
import { Icon } from '../shared/ui/Icon.js';

const { html, css } = elii(import.meta.url);

/**
 * 盤面生成中（TUNING...）および生成失敗時のポラロイド内表示。
 * 白い枠線のみの矩形に電波塔アイコンと文字を横並びで置く。
 * 生成中はドットを 1→2→3 で増やす（画面遷移の前半 280ms で同心円が覆うため表示遅延は持たない）。
 * 生成失敗時は電波塔アイコンへ小さな赤バツを添えて文字を差し替える。
 *
 * @param {{ failed?: boolean }} [props]
 */
export function BoardSkeleton({ failed = false } = {}) {
  return html`
  <div class="frame" role=${failed ? 'alert' : 'status'} aria-live=${failed ? null : 'polite'}>
    <div class="card">
      <span class="tower" aria-hidden="true">
        ${Icon('tower')}
        ${
          failed
            ? html`
          <svg class="cross" viewBox="0 0 12 12">
            <path class="cross-edge" d="M3 3L9 9M9 3L3 9" />
            <path class="cross-body" d="M3 3L9 9M9 3L3 9" />
          </svg>`
            : null
        }
      </span>
      ${
        failed
          ? html`<span class="text">問題の作成に失敗しました</span>`
          : html`
        <span class="text tuning">
          <span>TUNING</span><span class="dots" aria-hidden="true"><span class="d1">.</span><span class="d2">.</span><span class="d3">.</span></span>
        </span>`
      }
    </div>
  </div>`;
}

css`
  .frame {
    position: relative;
    z-index: 1;
    container-type: inline-size;
    width: 100%;
    margin-inline: auto;
    aspect-ratio: 1;
    display: grid;
    place-items: center;
    padding: 1rem;
  }

  .card {
    display: inline-flex;
    align-items: center;
    gap: 0.48rem;
    padding: 0.55rem 0.9rem;
    border: 0.08rem solid var(--border);
    border-radius: 0.35rem;
    background: rgb(255 255 255 / 0.94);
    font-family: var(--font-ui);
    color: var(--border);
  }

  .tower {
    position: relative;
    display: block;
    width: 1.12rem;
    height: 1.12rem;
    flex: none;
    color: var(--border);

    > svg:first-child {
      width: 100%;
      height: 100%;
    }
  }

  .cross {
    position: absolute;
    right: -0.22rem;
    bottom: -0.22rem;
    width: 0.72rem;
    height: 0.72rem;
    overflow: visible;

    path {
      fill: none;
      stroke-linecap: round;
    }
  }

  .cross-edge {
    stroke: #fff;
    stroke-width: 4.4;
  }

  .cross-body {
    stroke: #dc3545;
    stroke-width: 2.2;
  }

  .text {
    font-size: 0.8rem;
    font-weight: 700;
    line-height: 1.3;
  }

  .tuning {
    display: inline-flex;
    align-items: baseline;
    font-size: 0.84rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    line-height: 1.05;
  }

  .dots {
    display: inline-flex;
  }

  .d2 {
    animation: dot-2 1.35s steps(1, end) infinite;
  }

  .d3 {
    animation: dot-3 1.35s steps(1, end) infinite;
  }

  @keyframes dot-2 {
    0% {
      opacity: 0;
    }

    33.33% {
      opacity: 1;
    }
  }

  @keyframes dot-3 {
    0% {
      opacity: 0;
    }

    66.67% {
      opacity: 1;
    }
  }
`;

import elii, { computed, onCleanup, state } from 'elii';
import { activated } from '../audio.js';

const { html, css } = elii(import.meta.url);

const ACTIVATE_DELAY_MS = 250;
const WAVE_CLEANUP_MS = 820;

/**
 * 初回アクセス時のアクティベートオーバーレイ（PUSH TO TUNE IN）。
 * 画面全体を薄く暗くする淡い暗幕を敷き、下寄り（70%）に角丸なしの灰塗り白文字キャプションを矩形ごとゆっくり ON/OFF 点滅させる。
 * 画面のタップやキー入力は `sound` の常設リスナーが拾い、最初の入力イベントを受け付けた時点（`activated`）で
 * 暗幕とキャプションが消えて画面中央から灰色の波紋が 1 輪広がり、一拍おいて onActivate を呼ぶことで
 * 保留していた画面スタートを開始する。音が鳴らせるかどうかは待たない（`sound` の `play()` が running を待つ）。
 *
 * @param {{ onActivate: () => void }} props
 */
export function ActivateOverlay({ onActivate }) {
  /** @type {import('elii').Signal<'waiting' | 'sending' | 'wave' | 'done'>} */
  const phase = state('waiting');

  /** @type {ReturnType<typeof setTimeout> | null} */
  let startTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  let cleanTimer = null;

  const trigger = () => {
    if (phase.get() !== 'waiting') return;

    phase.set('sending');
    startTimer = setTimeout(() => {
      phase.set('wave');
      onActivate();
    }, ACTIVATE_DELAY_MS);
    cleanTimer = setTimeout(() => {
      phase.set('done');
    }, WAVE_CLEANUP_MS);
  };

  // 最初の入力イベントを受け付けたことだけを合図にする（クリック／キーの個別ハンドラは持たない）
  let cancelled = false;
  activated.then(() => {
    if (!cancelled) trigger();
  });
  onCleanup(() => {
    cancelled = true;
    if (startTimer != null) clearTimeout(startTimer);
    if (cleanTimer != null) clearTimeout(cleanTimer);
  });

  const alive = computed(() => phase.get() !== 'done');
  const waiting = computed(() => phase.get() === 'waiting');
  const sending = computed(() => phase.get() === 'sending');
  const blocking = computed(() => phase.get() === 'waiting' || phase.get() === 'sending');
  const showCaption = computed(() => phase.get() === 'waiting' || phase.get() === 'sending');
  const showWave = computed(() => phase.get() === 'sending' || phase.get() === 'wave');

  // iOS はタッチ後に互換 click が遅れて届き、blocking が外れたあとで下の UI に当たる。
  // touchstart の既定動作を止めて、このジェスチャの click を出させない（pointerdown では止まらない）。
  /** @param {Event} event */
  const onTouchStart = (event) => {
    event.preventDefault();
  };

  return html`
  <div class="host">
    ${computed(() =>
      alive.get()
        ? html`
      <div
        class=${{ overlay: true, dim: waiting, blocking }}
        ontouchstart=${{ handler: onTouchStart, options: { passive: false } }}
      >
        ${computed(() =>
          showWave.get()
            ? html`
              <div class="wave-origin" aria-hidden="true">
                <span class="wave-ring"></span>
              </div>`
            : null,
        )}
        ${computed(() =>
          showCaption.get()
            ? html`
              <div class="caption-anchor">
                <span class=${{ caption: true, out: sending }}>
                  <span class="label">PUSH TO TUNE IN</span>
                </span>
              </div>`
            : null,
        )}
      </div>`
        : null,
    )}
  </div>`;
}

css`
  .host {
    display: contents;
  }

  .overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    background-color: transparent;
    overflow: hidden;
    pointer-events: none;
    transition: background-color 220ms ease;

    &.dim {
      background-color: rgb(36 44 68 / 0.18);
    }

    &.blocking {
      pointer-events: auto;
      cursor: pointer;
    }

    &:focus-visible {
      outline: none;
    }
  }

  .caption-anchor {
    position: absolute;
    left: 50%;
    top: 70%;
    transform: translate(-50%, -50%);
  }

  .caption {
    display: inline-block;
    padding: 0.08rem 0.18rem;
    background: #7d8392;
    color: #fff;
    border-radius: 0;
    font-family: var(--font-ui);
    font-size: 1.45rem;
    font-weight: 900;
    letter-spacing: 0.08em;
    line-height: 1.05;
    white-space: nowrap;
    animation: caption-blink 1.6s steps(1, end) infinite;

    &.out {
      animation: caption-out 160ms ease forwards;
    }
  }

  .label {
    display: inline-block;
    margin-right: -0.08em;
  }

  .wave-origin {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 0;
    height: 0;
    pointer-events: none;
  }

  .wave-ring {
    position: absolute;
    left: 0;
    top: 0;
    width: 2.4rem;
    height: 2.4rem;
    margin-left: -1.2rem;
    margin-top: -1.2rem;
    border-radius: 50%;
    border: 0.12rem solid #8c8c96;
    animation: wave-expand 760ms cubic-bezier(0.18, 0.72, 0.24, 1) forwards;
  }

  @keyframes caption-blink {
    0%,
    70% {
      opacity: 1;
    }

    70.01%,
    100% {
      opacity: 0;
    }
  }

  @keyframes caption-out {
    0% {
      opacity: 1;
    }

    100% {
      opacity: 0;
    }
  }

  @keyframes wave-expand {
    0% {
      transform: scale(0.45);
      opacity: 0.88;
    }

    70% {
      opacity: 0.36;
    }

    100% {
      transform: scale(22);
      opacity: 0;
    }
  }
`;

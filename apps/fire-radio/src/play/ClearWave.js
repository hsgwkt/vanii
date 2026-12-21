import elii, { computed } from 'elii';

const { html, css } = elii(import.meta.url);

/**
 * クリア時（ON AIR）に画面左端から右端まで突き抜ける 1 本の細めシンプル白ゆる波。
 * Play の .page 直下（背景より前・ポラロイド／操作段より背面の z-index: 1）に配置し、
 * ClearPad の .wave-anchor（anchor-name: --wave）の Y 中心へ揃える。
 * 横画面では TIME 下を通りそのままポラロイド背面を貫通し、縦画面では TIME 下・アクション上を貫通する。
 *
 * @param {{
 *   clearInfo: import('elii').Signal<{ animate: boolean } | null>,
 * }} props
 */
export function ClearWave({ clearInfo }) {
  const classes = computed(() => {
    const info = clearInfo.get();
    return {
      'wave-band': true,
      active: info != null,
      static: info != null && !info.animate,
    };
  });

  return html`
    <div class=${classes} aria-hidden="true">
      <div class="wave"></div>
    </div>`;
}

css`
  /* 細めシンプル白ゆる波（縦横等間隔の固定 rem ピッチ、画面左端〜右端の全幅貫通） */
  .wave-band {
    position: absolute;
    left: 0;
    right: 0;
    top: anchor(--wave center);
    z-index: 1;
    height: 1.75rem;
    transform: translateY(-50%);
    overflow: hidden;
    pointer-events: none;
    opacity: 0;
    visibility: hidden;

    &.active {
      visibility: visible;
      animation: wave-enter 0.34s ease-out 1s both;
    }

    &.static {
      opacity: 1;
      animation: none;
    }
  }

  .wave {
    width: 100%;
    height: 100%;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 28'%3E%3Cpath d='M0 14 Q30 6.46 60 14 T120 14' fill='none' stroke='%23ffffff' stroke-opacity='0.92' stroke-width='2.5' stroke-linecap='round'/%3E%3C/svg%3E");
    background-size: 7.5rem 1.75rem;
    background-repeat: repeat-x;
    background-position: 0 0;
    animation: wave-flow 6.5s linear infinite;
  }

  @keyframes wave-enter {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }

  @keyframes wave-flow {
    from {
      background-position-x: 0;
    }

    to {
      background-position-x: -7.5rem;
    }
  }
`;

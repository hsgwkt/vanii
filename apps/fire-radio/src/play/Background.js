import elii, { computed } from 'elii';

const { html, css } = elii(import.meta.url);

/**
 * プレイ画面全体の背面。淡い空グラデ＋白方眼に、地図・レーダーの同心円を重ねる。
 * クリア時（solved）は同心円の中心から電波の波紋を外へ広げる。
 *
 * @param {import('elii').Signal<boolean>} [solved]
 */
export function Background(solved) {
  return html`
  <div class=${computed(() => ({ background: true, solved: solved?.get() === true }))} aria-hidden="true">
    <div class="grid"></div>
    <div class="ring"></div>
    <div class="ring dashed"></div>
    <div class="pulse p1"></div>
    <div class="pulse dashed p2"></div>
    <div class="pulse p3"></div>
  </div>`;
}

css`
  /* プレイ画面全体の背面。淡い空グラデ＋白方眼に、地図・レーダーの同心円を重ねる。 */
  .background {
    --line: var(--grid-line, rgb(255 255 255 / 0.55));
    --pos: 50% 16rem;
    position: absolute;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
    background-image: var(--page-bg, linear-gradient(to bottom, #9fd4f2, #cdeaf9 55%, #eaf7fe));
    background-size: 100% 100%;
    background-position: 0 0;
  }

  .grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, var(--line) 0.08rem, transparent 0.08rem),
      linear-gradient(to bottom, var(--line) 0.08rem, transparent 0.08rem);
    background-size: var(--grid-size) var(--grid-size);
    background-position: 50% 50vw;
    background-repeat: repeat;
  }

  .ring {
    position: absolute;
    inset: 0;
    background-image: repeating-radial-gradient(circle at var(--pos), transparent 0 4rem, var(--line) 4rem 4.1rem, transparent 4.1rem 8rem);
    background-size: 100% 100%;
    background-position: 0 0;
    background-repeat: no-repeat;

    &.dashed {
      background-image: repeating-radial-gradient(circle at var(--pos), var(--line) 0 0.1rem, transparent 0.1rem 8rem);
      mask-image: repeating-conic-gradient(from 0deg at var(--pos), #fff 0 1deg, transparent 1deg 2deg);
      mask-size: 100% 100%;
      mask-position: 0 0;
      mask-repeat: no-repeat;
    }
  }

  .pulse {
    position: absolute;
    left: 50%;
    top: 16rem;
    width: 10rem;
    height: 10rem;
    margin-left: -5rem;
    margin-top: -5rem;
    border-radius: 50%;
    border: 0.16rem solid rgb(255 255 255 / 0.85);
    opacity: 0;
    transform: scale(0.75);

    &.dashed {
      border-style: dashed;
      border-width: 0.12rem;
    }
  }

  .solved .p1 {
    animation: radio-wave 1.4s cubic-bezier(0.18, 0.72, 0.28, 1) 0.04s forwards;
  }

  .solved .p2 {
    animation: radio-wave 1.6s cubic-bezier(0.18, 0.72, 0.28, 1) 0.26s forwards;
  }

  .solved .p3 {
    animation: radio-wave 1.8s cubic-bezier(0.18, 0.72, 0.28, 1) 0.48s forwards;
  }

  @keyframes radio-wave {
    0% {
      opacity: 0.9;
      transform: scale(0.75);
    }

    60% {
      opacity: 0.52;
    }

    100% {
      opacity: 0;
      transform: scale(4.8);
    }
  }

  @media (orientation: landscape) {
    .background {
      --pos: 50% 50%;
    }

    .pulse {
      top: 50%;
    }
  }
`;

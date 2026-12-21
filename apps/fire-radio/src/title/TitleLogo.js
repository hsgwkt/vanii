import elii, { computed, onCleanup, state } from 'elii';
import { LOGO_COLORS, LOGO_METRICS, logoBackSvgMarkup, logoFrontSvgMarkup, logoSvgDataUrl } from '../shared/logo-svg.js';

const { html, css } = elii(import.meta.url);

/**
 * タイトルロゴ。Stick No Bills 600 の 2 色テキスト（SVG 丸角白縁）を
 * shared/logo-svg.js の背面楕円 SVG・前面楕円＋4 スート SVG で挟んで立体交差させる。
 * テキスト変更時は SVG <text> の実幅へ viewBox と軌道 SVG を自動フィットする。
 *
 * @param {string} [text]
 * @param {boolean} [decorative]
 * @param {string} [darkColor]
 */
export function TitleLogo(text = 'FIRE RADIO', decorative = false, darkColor = LOGO_COLORS.dark) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const parts = words.length > 0 ? words : ['FIRE', 'RADIO'];
  const label = parts.join(' ');
  const textWidth = state(/** @type {number} */ (LOGO_METRICS.defaultTextWidth));

  const wordNodes = parts.flatMap((word, index) => {
    const span = html`
    <tspan class=${index === 0 ? 'word-red' : 'word-dark'}>${word}</tspan>`;
    return index === 0 ? [span] : [' ', span];
  });

  const textSvg = /** @type {SVGSVGElement} */ (
    html`
    <svg class="text-svg" viewBox="-260 -12 520 124" aria-hidden="true">
      <text class="word-text" x="0" y="95" font-size="100" text-anchor="middle">${wordNodes}</text>
    </svg>`
  );

  let disposed = false;
  onCleanup(() => {
    disposed = true;
  });

  const fitViewBox = () => {
    if (disposed || !textSvg.isConnected) return;
    const textEl = /** @type {SVGTextElement | null} */ (textSvg.querySelector('text'));
    if (textEl == null) return;
    const box = textEl.getBBox();
    if (!box.width || !box.height) return;
    const padX = 18;
    const padY = 14;
    const vbW = box.width + padX * 2;
    const vbH = box.height + padY * 2;
    textSvg.setAttribute('viewBox', `${(box.x - padX).toFixed(1)} ${(box.y - padY).toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`);
    textWidth.set(Math.round(116 * (vbW / vbH)));
  };

  requestAnimationFrame(fitViewBox);
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(fitViewBox);
  }

  const backSrc = computed(() => logoSvgDataUrl(logoBackSvgMarkup(textWidth.get(), darkColor)));
  const frontSrc = computed(() => logoSvgDataUrl(logoFrontSvgMarkup(textWidth.get(), darkColor)));

  const inner = [
    html`<img class="orbit-layer back" src=${backSrc} alt="" aria-hidden="true" draggable="false" />`,
    html`<span class="text-wrap" aria-hidden="true">${textSvg}</span>`,
    html`<img class="orbit-layer front" src=${frontSrc} alt="" aria-hidden="true" draggable="false" />`,
  ];

  const style = {
    '--logo-red': LOGO_COLORS.red,
    '--logo-dark': darkColor,
  };

  if (decorative) {
    return html`<span class="logo" style=${style} aria-hidden="true">${inner}</span>`;
  }

  return html`<h1 class="logo" style=${style} aria-label=${label}>${inner}</h1>`;
}

css`
  .logo {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: 0.26em 0.42em;
    font-family: var(--font-print);
    font-size: 3.5rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    line-height: 1;
    white-space: nowrap;
    user-select: none;
    filter: drop-shadow(0.06em 0.07em 0 rgb(from var(--logo-dark) r g b / 0.26));
  }

  .orbit-layer {
    position: absolute;
    inset: -0.24em;
    width: calc(100% + 0.48em);
    height: calc(100% + 0.48em);
    max-width: none;
    pointer-events: none;

    &.back {
      z-index: 1;
    }

    &.front {
      z-index: 3;
    }
  }

  .text-wrap {
    position: relative;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .text-svg {
    display: block;
    overflow: visible;
    height: 1.16em;
    width: auto;
  }

  .word-text {
    font-family: var(--font-print);
    font-weight: 600;
    letter-spacing: 0.1em;
    stroke: #fff;
    stroke-width: 22;
    stroke-linejoin: round;
    stroke-linecap: round;
    paint-order: stroke fill;
  }

  .word-red {
    fill: var(--logo-red);
  }

  .word-dark {
    fill: var(--logo-dark);
  }
`;

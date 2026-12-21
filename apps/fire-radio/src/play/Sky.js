import elii from 'elii';
import { skySvgDataUrl } from '../shared/sky-svg.js';

const { html, css } = elii(import.meta.url);

/**
 * ポラロイド写真の中に敷く風景。
 * shared/sky-svg.js の自己完結 SVG をそのまま表示し、タイトル小ポラロイドやシェアカード（Canvas 2D）と見た目を一致させる。
 *
 * @param {string} area
 * @param {string} stageKey
 * @param {number} seed
 */
export function Sky(area, stageKey, seed) {
  return html`
  <img class="sky" src=${skySvgDataUrl(area, stageKey, seed)} alt="" aria-hidden="true" draggable="false" />`;
}

css`
  .sky {
    position: absolute;
    inset: 0;
    z-index: -1;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }
`;

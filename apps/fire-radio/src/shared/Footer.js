import elii from 'elii';
import { Cloud } from './Cloud.js';

const { html, css } = elii(import.meta.url);

/**
 * 下側の雲フッター。version を渡すと左下雲の隅に控えめなバージョン表記を置く。
 *
 * @param {string | null} [version]
 */
export function Footer(version = null) {
  return html`
  <footer class="footer">
    ${Cloud('bottom-left')}
    ${Cloud('bottom-right')}
    ${version ? html`<span class="version" aria-label=${`バージョン ${version}`}>${version}</span>` : null}
  </footer>`;
}

css`
  .footer {
    position: relative;
    z-index: 0;
    height: 3.5rem;
    pointer-events: none;
  }

  .version {
    position: absolute;
    left: 0.42rem;
    bottom: 0.3rem;
    z-index: 1;
    font-family: var(--font-ui);
    font-size: 0.46rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    color: var(--border);
    opacity: 0.46;
    pointer-events: none;
  }
`;

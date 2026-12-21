import elii from 'elii';

const { html, css } = elii(import.meta.url);

/**
 * 四隅の雲の SVG パス定義（1rem = 10 ユーザー単位）。
 * 画面端に接する2辺は viewBox の外に逃がし、SVG のクリップで不要な縁取りを落とす。
 */
export const CLOUDS = /** @type {Record<CloudCorner, { width: number, height: number, d: string }>} */ ({
  'top-left': {
    width: 58,
    height: 46,
    d: 'M22.5 30A23 23 0 0 1 9.7 35.8A11 11 0 0 1 -8.9 29.6A23 23 0 0 1 22.5 -4A17 17 0 0 1 29.2 -2.4A8 8 0 0 1 38.8 10.4A17 17 0 0 1 22.5 30ZM51.1 12.3A3.5 3.5 0 1 1 52.2 8.1A2.5 2.5 0 1 1 51.1 12.3Z',
  },
  'top-right': {
    width: 98,
    height: 48,
    d: 'M78.2 -8.1A26 26 0 1 1 76.4 34.8A23 23 0 0 1 57 32.6A22 22 0 0 1 34.6 31.2A19 19 0 0 1 10.3 9.7A9 9 0 0 1 20.1 -3.8A19 19 0 0 1 34.6 -5.2A22 22 0 0 1 57 -6.6A23 23 0 0 1 78.2 -8.1ZM2.5 25A4 4 0 1 0 10.5 25A4 4 0 1 0 2.5 25Z',
  },
  'bottom-left': {
    width: 88,
    height: 52,
    d: 'M27.9 62.2A27 27 0 1 1 -11.8 25.6A14 14 0 0 1 15.1 17.9A27 27 0 0 1 30.6 29.2A17 17 0 0 1 48 38A11 11 0 1 1 43.4 59.4A17 17 0 0 1 27.9 62.2ZM69.1 45.6A5.5 5.5 0 1 1 70.2 40.2A4 4 0 1 1 69.1 45.6Z',
  },
  'bottom-right': {
    width: 96,
    height: 52,
    d: 'M73.5 28.6A24 24 0 1 1 73.5 63.4A19 19 0 0 1 52.8 59.6A14 14 0 0 1 35.5 58.3A10 10 0 1 1 33.2 40.5A14 14 0 0 1 50.4 35.1A19 19 0 0 1 73.5 28.6ZM80.2 16A4.8 4.8 0 1 0 89.8 16A4.8 4.8 0 1 0 80.2 16Z',
  },
});

export const CLOUD_PAD = 6;

/**
 * ページの四隅に置く雲のあしらい（SVG）。親要素の四隅に絶対配置する。
 * 灰縁の外にもう 1 層白縁を重ね、その下へ --photo-shadow のソリッド影を落とす。
 * trim（viewBox 単位、1rem = 10）を指定すると幅を縮めて右端側を画面外へ引っ込める。
 *
 * @param {CloudCorner} corner
 * @param {{ trim?: number }} [options]
 */
export function Cloud(corner, { trim = 0 } = {}) {
  const spec = CLOUDS[corner];
  const width = spec.width - trim;
  const height = spec.height;
  const [vertical, horizontal] = corner.split('-');
  const vx = horizontal === 'right' ? -CLOUD_PAD : 0;
  const vy = vertical === 'bottom' ? -CLOUD_PAD : 0;
  const vbW = width + CLOUD_PAD;
  const vbH = height + CLOUD_PAD;
  return html`
  <svg
    class=${`cloud ${vertical} ${horizontal}`}
    viewBox=${`${vx} ${vy} ${vbW} ${vbH}`}
    style=${`width:${vbW / 10}rem;height:${vbH / 10}rem`}
    aria-hidden="true"
  >
    <path class="shadow" d=${spec.d} />
    <path class="rim" d=${spec.d} />
    <path class="body" d=${spec.d} />
  </svg>`;
}

css`
  .cloud {
    position: absolute;
    z-index: 0;
    display: block;
    overflow: hidden;
    pointer-events: none;

    &.top {
      top: 0;
    }

    &.bottom {
      bottom: 0;
    }

    &.left {
      left: 0;
    }

    &.right {
      right: 0;
    }
  }

  .body,
  .rim,
  .shadow {
    stroke-linecap: round;
    stroke-linejoin: round;
    paint-order: stroke fill;
  }

  .body {
    fill: #fff;
    stroke: var(--border);
    stroke-width: 1.6;
  }

  .rim {
    fill: #fff;
    stroke: #fff;
    stroke-width: 5.6;
  }

  .shadow {
    fill: var(--photo-shadow, #3c497a);
    stroke: var(--photo-shadow, #3c497a);
    stroke-width: 5.6;

    .top & {
      transform: translate(1.8px, 3.2px);
    }

    .bottom & {
      transform: translate(1.8px, -3.2px);
    }
  }
`;

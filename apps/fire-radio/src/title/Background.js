import elii, { computed } from 'elii';
import { hash01 } from '../lib/random.js';
import { starPoints } from '../shared/OnAirStamp.js';
import { themeFor } from '../shared/themes.js';

const { html, css } = elii(import.meta.url);

// 現行の 45° 斜線ストライプ周期（法線 4.86rem、線幅 0.12rem、3本束＋1本）を正方形シームレスタイルへ写像する。
const STRIPE_PERIOD_REM = 4.86;
const STRIPE_WIDTH_REM = 0.12;
const STRIPE_CENTERS_REM = [0.06, 0.42, 0.78, 2.0];
const STRIPE_TILE_UNIT = 100;
// 4.86 * √2 ≈ 6.873rem。星タイルと厳密な整数比（1:5）を保つため固定小数にする。
const STRIPE_TILE_REM = 6.873;
const STAR_TILE_MULTIPLIER = 5;
const STAR_TILE_UNIT = STRIPE_TILE_UNIT * STAR_TILE_MULTIPLIER;
const STAR_TILE_REM = STRIPE_TILE_REM * STAR_TILE_MULTIPLIER;

// 0..100 座標系での各斜線の切片 s（直線 x + y ≡ s (mod 100)）
const LINE_S = STRIPE_CENTERS_REM.map((c) => (c / STRIPE_PERIOD_REM) * STRIPE_TILE_UNIT);
const LINE_STROKE = (STRIPE_WIDTH_REM / STRIPE_TILE_REM) * STRIPE_TILE_UNIT;

// 星サイズ（中：直径 0.92rem → 半径 0.46rem）を 500 座標系へ換算
const STAR_RADIUS_REM = 0.46;
const STAR_RADIUS_UNIT = (STAR_RADIUS_REM / STAR_TILE_REM) * STAR_TILE_UNIT;

const STAR_COUNT = 16;
const ACCENT_STAR_COUNT = 5;
const MIN_STAR_DIST = 58;

/**
 * トーラス（周期 STAR_TILE_UNIT）上の 2 点間距離の二乗。
 * @param {number} x1
 * @param {number} y1
 * @param {number} x2
 * @param {number} y2
 */
function torusDistSq(x1, y1, x2, y2) {
  let dx = Math.abs(x1 - x2);
  let dy = Math.abs(y1 - y2);
  if (dx > STAR_TILE_UNIT / 2) dx = STAR_TILE_UNIT - dx;
  if (dy > STAR_TILE_UNIT / 2) dy = STAR_TILE_UNIT - dy;
  return dx * dx + dy * dy;
}

/**
 * 45° 斜線ストライプの中心線（x + y ≡ s (mod 100)）の真上に、
 * 位置のみランダムな星座標を決定的に生成する（回転なし・サイズ均一・速度均一）。
 *
 * @param {number} count
 * @param {number} seedOffset
 * @param {{ x: number, y: number }[]} [occupied]
 * @returns {{ x: number, y: number, lineIndex: number }[]}
 */
export function generateLineStars(count, seedOffset = 0, occupied = []) {
  /** @type {{ x: number, y: number, lineIndex: number }[]} */
  const placed = [];
  const all = occupied.slice();
  const minDistSq = MIN_STAR_DIST * MIN_STAR_DIST;

  let attempt = 0;
  while (placed.length < count && attempt < count * 40) {
    const seed = seedOffset + attempt * 17 + 5;
    attempt += 1;
    const lineIndex = Math.floor(hash01(seed) * LINE_S.length);
    const band = Math.floor(hash01(seed + 3) * STAR_TILE_MULTIPLIER);
    const x = hash01(seed + 7) * STAR_TILE_UNIT;
    const rawY = band * STRIPE_TILE_UNIT + LINE_S[lineIndex] - x;
    const y = ((rawY % STAR_TILE_UNIT) + STAR_TILE_UNIT) % STAR_TILE_UNIT;

    const tooClose = all.some((pt) => torusDistSq(pt.x, pt.y, x, y) < minDistSq);
    if (tooClose) continue;

    const star = { x, y, lineIndex };
    placed.push(star);
    all.push(star);
  }
  return placed;
}

/**
 * タイル内の各星が境界をまたぐ場合でもシームレスに繋がるようラップ複製した丸み 5 芒星 SVG タイル URI を作る。
 * `accentColor` を渡すと先頭 ACCENT_STAR_COUNT 個をテーマ淡色で塗り、残りを白で 1 枚のタイルへまとめる。
 * @param {string | null} accentColor
 */
function buildStarTileUrl(accentColor) {
  const r = STAR_RADIUS_UNIT * 0.9;
  const sw = (STAR_RADIUS_UNIT * 0.26).toFixed(2);
  const pad = STAR_RADIUS_UNIT * 1.6;
  const shapes = [];

  for (let i = 0; i < ALL_STARS.length; i++) {
    const star = ALL_STARS[i];
    const color = accentColor != null && i < ACCENT_STAR_COUNT ? accentColor : '#fff';
    const offsetsX = [0];
    if (star.x < pad) offsetsX.push(STAR_TILE_UNIT);
    if (star.x > STAR_TILE_UNIT - pad) offsetsX.push(-STAR_TILE_UNIT);
    const offsetsY = [0];
    if (star.y < pad) offsetsY.push(STAR_TILE_UNIT);
    if (star.y > STAR_TILE_UNIT - pad) offsetsY.push(-STAR_TILE_UNIT);

    for (const ox of offsetsX) {
      for (const oy of offsetsY) {
        const pts = starPoints(star.x + ox, star.y + oy, r);
        shapes.push(`<polygon points='${pts}' fill='${color}' stroke='${color}' stroke-width='${sw}' stroke-linejoin='round'/>`);
      }
    }
  }

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${STAR_TILE_UNIT} ${STAR_TILE_UNIT}'>${shapes.join('')}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * 45° 斜線ストライプ（3本束＋1本）のシームレス SVG タイル URI を作る。
 * @param {string} color
 */
function buildStripeTileUrl(color) {
  const lines = [];
  const sw = LINE_STROKE.toFixed(3);
  for (const s of LINE_S) {
    for (const shift of [0, STRIPE_TILE_UNIT, STRIPE_TILE_UNIT * 2]) {
      const sum = s + shift;
      const x1 = -10;
      const y1 = sum - x1;
      const x2 = STRIPE_TILE_UNIT + 10;
      const y2 = sum - x2;
      lines.push(`<line x1='${x1}' y1='${y1.toFixed(2)}' x2='${x2}' y2='${y2.toFixed(2)}' stroke='${color}' stroke-width='${sw}'/>`);
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${STRIPE_TILE_UNIT} ${STRIPE_TILE_UNIT}'><g opacity='0.75'>${lines.join('')}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const ALL_STARS = generateLineStars(STAR_COUNT, 100);
const ALL_WHITE_TILE_URL = buildStarTileUrl(null);

export const BACKGROUND_LINE_INTERCEPTS = LINE_S;
export const BACKGROUND_STRIPE_UNIT = STRIPE_TILE_UNIT;

/**
 * タイトル画面全体の固定背景。
 * 空グラデ＋まばらなリズムの 45° 斜線ストライプを敷き、
 * 全ステージクリア時は斜線の真上を白い丸み 5 芒星が正立・均一速度で登り、
 * 完全クリア時は総数を増やさず約 3 割の星がテーマ淡色（noteBg）へ色づく。
 *
 * @param {import('elii').Signal<CompletionLevel>} [completion]
 * @param {string} [area]
 */
export function Background(completion, area = 'tutorial') {
  const theme = themeFor(area);
  const stripeTile = buildStripeTileUrl(theme.gridLine);
  const cleanTile = buildStarTileUrl(theme.noteBg);

  return html`
  <div class="background" style=${{ '--stripe-tile': stripeTile }} aria-hidden="true">
    ${computed(() => {
      const level = completion?.get() ?? 'none';
      if (level === 'none') return null;
      const tile = level === 'clean' ? cleanTile : ALL_WHITE_TILE_URL;
      return html`<div class="stars" style=${{ backgroundImage: tile }}></div>`;
    })}
  </div>`;
}

css`
  /* タイトル画面全体の背面。淡め空＋影なしの淡い白方眼ドット＋リズムのある細い 45° 斜線ストライプ（3本束＋1本）。 */
  .background {
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    pointer-events: none;
    background-image:
      var(--stripe-tile),
      radial-gradient(circle, rgb(from var(--grid-line, rgb(255 255 255 / 0.48)) r g b / calc(alpha * 0.72)) 0.07rem, transparent 0.07rem),
      var(--page-bg, linear-gradient(to bottom, #b7caeb 0%, #e9deee 54%, #fff6e0 100%));
    background-size:
      ${`${STRIPE_TILE_REM.toFixed(3)}rem ${STRIPE_TILE_REM.toFixed(3)}rem`},
      1rem 1rem,
      100% 100%;
    background-position:
      0 0,
      0.5rem 0.5rem,
      0 0;
    background-repeat: repeat, repeat, no-repeat;
  }

  /* コンプリート時：斜線の真上を正立・均一サイズ・均一速度で右上 45° へ登る丸み 5 芒星（1 周期分広げて GPU transform 移動）。 */
  .stars {
    position: absolute;
    top: 0;
    right: 0;
    bottom: ${`-${STAR_TILE_REM.toFixed(3)}rem`};
    left: ${`-${STAR_TILE_REM.toFixed(3)}rem`};
    opacity: 0.96;
    background-size: ${`${STAR_TILE_REM.toFixed(3)}rem ${STAR_TILE_REM.toFixed(3)}rem`};
    background-position: 0 0;
    background-repeat: repeat;
    will-change: transform;
    animation: stars-climb 16s linear infinite;
  }

  @keyframes stars-climb {
    from {
      transform: translate3d(0, 0, 0);
    }

    to {
      transform: translate3d(${`${STAR_TILE_REM.toFixed(3)}rem`}, ${`-${STAR_TILE_REM.toFixed(3)}rem`}, 0);
    }
  }
`;

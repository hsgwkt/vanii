import { SUIT_SHAPES } from './suit-shapes.js';

export const LOGO_COLORS = /** @type {const} */ ({
  red: '#cf5663',
  dark: '#3c497a',
});

export const LOGO_ROTATION_DEG = -11;

/**
 * 楕円軌道上の 4 スート配置（角度 deg・遠近スケール）。
 * TitleLogo とシェアカードの両方で共有する。
 */
export const LOGO_ORBIT_SUITS = /** @type {const} */ ([
  { digit: 1, angle: -86, scale: 1.0 },
  { digit: 2, angle: -22, scale: 1.08 },
  { digit: 3, angle: 94, scale: 1.22 },
  { digit: 4, angle: 158, scale: 1.15 },
]);

/**
 * ロゴ座標系の共通定数（1em = 100 SVG ユーザー単位）。
 * テキスト幅（textWidth）に応じて横幅と楕円半長軸 rx を伸縮させる。
 */
export const LOGO_METRICS = /** @type {const} */ ({
  em: 100,
  height: 168,
  padX: 42,
  padTop: 26,
  padBottom: 26,
  orbitInsetTop: 32,
  orbitInsetBottom: 26,
  orbitInsetX: 24,
  suitSize: 26,
  suitHaloBase: 8.5,
  viewPad: 24,
  defaultTextWidth: 440,
});

/** @type {Map<string, Promise<{ back: HTMLImageElement, front: HTMLImageElement } | null>>} */
const logoImageCache = new Map();

/**
 * テキスト SVG 幅（1em = 100 単位）から、ロゴ全体・楕円・軌道 4 スートの座標を計算する。
 *
 * @param {number} [textWidth]
 */
export function logoLayout(textWidth = LOGO_METRICS.defaultTextWidth) {
  const tw = Math.max(120, Math.round(textWidth));
  const width = tw + LOGO_METRICS.padX * 2;
  const height = LOGO_METRICS.height;
  const pad = LOGO_METRICS.viewPad;
  const viewWidth = width + pad * 2;
  const viewHeight = height + pad * 2;

  const rx = (width - LOGO_METRICS.orbitInsetX * 2) / 2;
  const ry = (height - LOGO_METRICS.orbitInsetTop - LOGO_METRICS.orbitInsetBottom) / 2;
  const cx = width / 2;
  const cy = LOGO_METRICS.orbitInsetTop + ry;
  const rotRad = (LOGO_ROTATION_DEG * Math.PI) / 180;
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);

  const suits = LOGO_ORBIT_SUITS.map(({ digit, angle, scale }) => {
    const rad = (angle * Math.PI) / 180;
    const lx = rx * Math.cos(rad);
    const ly = ry * Math.sin(rad);
    // 楕円と一緒に -11° 回転させた軌道点へ置き、スート自体は正立のまま描く
    const x = cx + lx * cosR - ly * sinR;
    const y = cy + lx * sinR + ly * cosR;
    const size = LOGO_METRICS.suitSize * scale;
    const haloWidth = LOGO_METRICS.suitHaloBase / scale;
    return { digit, x, y, size, scale, haloWidth };
  });

  return { width, height, pad, viewWidth, viewHeight, cx, cy, rx, ry, suits };
}

/**
 * 背面楕円のみの自己完結 SVG 文字列を返す（テキストの後ろに敷く層）。
 *
 * @param {number} [textWidth]
 * @param {string} [darkColor]
 * @returns {string}
 */
export function logoBackSvgMarkup(textWidth = LOGO_METRICS.defaultTextWidth, darkColor = LOGO_COLORS.dark) {
  const { pad, viewWidth, viewHeight, cx, cy, rx, ry } = logoLayout(textWidth);
  const vb = `${-pad} ${-pad} ${viewWidth} ${viewHeight}`;
  const transform = `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${LOGO_ROTATION_DEG})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><g transform="${transform}"><ellipse cx="0" cy="0" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="10.2"/><ellipse cx="0" cy="0" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="none" stroke="${darkColor}" stroke-width="3"/></g></svg>`;
}

/**
 * 前面楕円（下半分クリップによる立体交差）＋軌道上 4 スートの自己完結 SVG 文字列を返す（テキストの手前に重ねる層）。
 *
 * @param {number} [textWidth]
 * @param {string} [darkColor]
 * @returns {string}
 */
export function logoFrontSvgMarkup(textWidth = LOGO_METRICS.defaultTextWidth, darkColor = LOGO_COLORS.dark) {
  const { pad, viewWidth, viewHeight, cx, cy, rx, ry, suits } = logoLayout(textWidth);
  const vb = `${-pad} ${-pad} ${viewWidth} ${viewHeight}`;
  const transform = `translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${LOGO_ROTATION_DEG})`;

  // 回転ローカル座標で上端(-ry)から 54% 下（y = 0.08 * ry）より下側だけを表示して立体交差を作る
  const clipX = (-rx * 1.4).toFixed(1);
  const clipY = (ry * 0.08).toFixed(1);
  const clipW = (rx * 2.8).toFixed(1);
  const clipH = (ry * 1.8).toFixed(1);

  const suitNodes = suits
    .map(({ digit, x, y, size, haloWidth }) => {
      const shape = SUIT_SHAPES[digit] ?? SUIT_SHAPES[1];
      const fill = shape.red ? LOGO_COLORS.red : darkColor;
      // SUIT_SHAPES の基準ボックスは -4..28（幅 32、中心 12,12）
      const k = size / 32;
      const t = `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)}) translate(-12 -12)`;
      const sw = haloWidth.toFixed(2);
      return `<g transform="${t}"><path d="${shape.d}" fill="#ffffff" stroke="#ffffff" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/><path d="${shape.d}" fill="${fill}"/></g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs><clipPath id="logo-front-clip"><rect x="${clipX}" y="${clipY}" width="${clipW}" height="${clipH}"/></clipPath></defs><g transform="${transform}"><g clip-path="url(#logo-front-clip)"><ellipse cx="0" cy="0" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="10.2"/><ellipse cx="0" cy="0" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="none" stroke="${darkColor}" stroke-width="3"/></g></g>${suitNodes}</svg>`;
}

/**
 * SVG 文字列を data URI へ変換する（<img src> / Image.src 用）。
 *
 * @param {string} markup
 * @returns {string}
 */
export function logoSvgDataUrl(markup) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

/**
 * @param {string} src
 * @returns {Promise<HTMLImageElement | null>}
 */
async function decodeSvgImage(src) {
  if (typeof Image === 'undefined') return null;
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

/**
 * Canvas 2D の drawImage 用にロゴ背面・前面 SVG 画像を読み込む（幅・テーマ濃色単位キャッシュ）。
 *
 * @param {number} [textWidth]
 * @param {string} [darkColor]
 * @returns {Promise<{ back: HTMLImageElement, front: HTMLImageElement } | null>}
 */
export function loadLogoLayerImages(textWidth = LOGO_METRICS.defaultTextWidth, darkColor = LOGO_COLORS.dark) {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  const width = Math.max(120, Math.round(textWidth));
  const key = `${width}:${darkColor}`;
  const cached = logoImageCache.get(key);
  if (cached != null) return cached;

  const task = Promise.all([
    decodeSvgImage(logoSvgDataUrl(logoBackSvgMarkup(width, darkColor))),
    decodeSvgImage(logoSvgDataUrl(logoFrontSvgMarkup(width, darkColor))),
  ]).then(([back, front]) => {
    if (back == null || front == null) {
      logoImageCache.delete(key);
      return null;
    }
    return { back, front };
  });
  logoImageCache.set(key, task);
  return task;
}

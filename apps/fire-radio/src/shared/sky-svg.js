import { fnv1a32, mulberry32 } from '../lib/random.js';
import { SKY_BAND_STOPS, themeFor } from './themes.js';

export const SKY_VIEW_SIZE = 400;
export const SKY_RASTER_SIZE = 800;

const SKY_IMAGE_CACHE_LIMIT = 32;

/**
 * @typedef {'soft-band' | 'blind-stripe' | 'arc-glow'} SkyFillId
 * @typedef {'none' | 'halftone' | 'sunburst' | 'diag-beam'} SkyOverlayId
 * @typedef {'none' | 'sun-halo' | 'slit-sun' | 'horizon-sun' | 'crescent-stars' | 'full-moon' | 'cumulus' | 'pill-clouds' | 'mackerel-clouds' | 'contrail' | 'rainbow-arc' | 'aurora-curtain' | 'noctilucent' | 'meteor' | 'radio-waves'} SkyMotifId
 * @typedef {'lighthouse-cape' | 'sea-reflect' | 'soft-hills' | 'sharp-peaks' | 'abstract-tower' | 'city-skyline' | 'city-night' | 'bay-bridge' | 'palm-coast' | 'power-lines' | 'dome-islands' | 'ice-horizon'} SkyGroundId
 * @typedef {{ fill: SkyFillId, overlay: SkyOverlayId, sky: SkyMotifId, ground: SkyGroundId, flip: boolean }} SkyRecipe
 */

/** @type {readonly SkyFillId[]} */
const FILL_IDS = ['soft-band', 'blind-stripe', 'arc-glow'];

/** @type {readonly Exclude<SkyOverlayId, 'none'>[]} */
const OVERLAY_EFFECT_IDS = ['halftone', 'sunburst', 'diag-beam'];

/** @type {readonly SkyMotifId[]} */
const CHALLENGE_SKY_IDS = [
  'none',
  'sun-halo',
  'slit-sun',
  'horizon-sun',
  'crescent-stars',
  'full-moon',
  'pill-clouds',
  'mackerel-clouds',
  'contrail',
  'rainbow-arc',
  'aurora-curtain',
  'noctilucent',
  'meteor',
  'radio-waves',
];

/** @type {readonly SkyGroundId[]} */
const CHALLENGE_GROUND_IDS = [
  'lighthouse-cape',
  'sea-reflect',
  'soft-hills',
  'sharp-peaks',
  'abstract-tower',
  'city-skyline',
  'city-night',
  'bay-bridge',
  'palm-coast',
  'power-lines',
  'dome-islands',
  'ice-horizon',
];

/** @type {readonly SkyGroundId[]} */
const CHALLENGE_GROUND_WITHOUT_TOWER = CHALLENGE_GROUND_IDS.filter((id) => id !== 'abstract-tower');

/** @type {SkyRecipe} */
const DEFAULT_RECIPE = {
  fill: 'soft-band',
  overlay: 'none',
  sky: 'none',
  ground: 'soft-hills',
  flip: false,
};

/**
 * 通常 67 ステージ（A1〜I4ex）の固定 4 層風景レシピ。
 * 各エリア内で上空モチーフ・下端シルエットが重複せず、67 ステージ全体で完全一致ゼロとなる構成。
 *
 * @type {Record<string, SkyRecipe>}
 */
export const STAGE_SKY_RECIPES = {
  // A はじまり (3)
  'tutorial-1': { fill: 'blind-stripe', overlay: 'none', sky: 'sun-halo', ground: 'abstract-tower', flip: false },
  'tutorial-2': { fill: 'arc-glow', overlay: 'sunburst', sky: 'pill-clouds', ground: 'soft-hills', flip: true },
  'tutorial-3': { fill: 'soft-band', overlay: 'diag-beam', sky: 'contrail', ground: 'sea-reflect', flip: false },

  // B バニラ 4x4 (9)
  '4-normal-1': { fill: 'arc-glow', overlay: 'none', sky: 'cumulus', ground: 'sea-reflect', flip: false },
  '4-normal-2': { fill: 'soft-band', overlay: 'none', sky: 'contrail', ground: 'soft-hills', flip: false },
  '4-normal-3': { fill: 'blind-stripe', overlay: 'none', sky: 'sun-halo', ground: 'bay-bridge', flip: false },
  '4-jigsaw-1': { fill: 'arc-glow', overlay: 'none', sky: 'pill-clouds', ground: 'dome-islands', flip: false },
  '4-jigsaw-2': { fill: 'arc-glow', overlay: 'sunburst', sky: 'mackerel-clouds', ground: 'palm-coast', flip: true },
  '4-jigsaw-3': { fill: 'soft-band', overlay: 'halftone', sky: 'radio-waves', ground: 'city-skyline', flip: false },
  '4-noregion-1': { fill: 'soft-band', overlay: 'diag-beam', sky: 'none', ground: 'abstract-tower', flip: true },
  '4-noregion-2': { fill: 'blind-stripe', overlay: 'none', sky: 'rainbow-arc', ground: 'lighthouse-cape', flip: true },
  '4-noregion-3': { fill: 'blind-stripe', overlay: 'halftone', sky: 'slit-sun', ground: 'power-lines', flip: true },

  // C 黒と赤 4x4 (9)
  '4-color-diff-1': { fill: 'blind-stripe', overlay: 'none', sky: 'sun-halo', ground: 'palm-coast', flip: false },
  '4-color-diff-2': { fill: 'soft-band', overlay: 'halftone', sky: 'none', ground: 'city-skyline', flip: true },
  '4-color-same-1': { fill: 'arc-glow', overlay: 'none', sky: 'cumulus', ground: 'dome-islands', flip: true },
  '4-color-same-2': { fill: 'soft-band', overlay: 'none', sky: 'mackerel-clouds', ground: 'sea-reflect', flip: false },
  '4-color-link-2': { fill: 'blind-stripe', overlay: 'sunburst', sky: 'slit-sun', ground: 'bay-bridge', flip: true },
  '4-color-link-3': { fill: 'arc-glow', overlay: 'halftone', sky: 'pill-clouds', ground: 'power-lines', flip: true },
  '4-color-sum-1': { fill: 'arc-glow', overlay: 'diag-beam', sky: 'contrail', ground: 'soft-hills', flip: false },
  '4-color-sum-2': { fill: 'soft-band', overlay: 'none', sky: 'rainbow-arc', ground: 'abstract-tower', flip: false },
  '4-color-sum-3': { fill: 'blind-stripe', overlay: 'none', sky: 'radio-waves', ground: 'lighthouse-cape', flip: false },

  // D 秘密 4x4 (6)
  '4-secret-sum-1': { fill: 'blind-stripe', overlay: 'none', sky: 'contrail', ground: 'soft-hills', flip: true },
  '4-secret-sum-2': { fill: 'soft-band', overlay: 'none', sky: 'pill-clouds', ground: 'sea-reflect', flip: true },
  '4-secret-sum-3': { fill: 'soft-band', overlay: 'sunburst', sky: 'sun-halo', ground: 'bay-bridge', flip: false },
  '4-secret-rank-1': { fill: 'arc-glow', overlay: 'none', sky: 'rainbow-arc', ground: 'dome-islands', flip: true },
  '4-secret-rank-2': { fill: 'blind-stripe', overlay: 'halftone', sky: 'mackerel-clouds', ground: 'palm-coast', flip: false },
  '4-secret-rank-3': { fill: 'arc-glow', overlay: 'diag-beam', sky: 'cumulus', ground: 'abstract-tower', flip: false },

  // E ミックス 4x4 (8)
  '4-jigsaw-color-link-2': { fill: 'blind-stripe', overlay: 'none', sky: 'slit-sun', ground: 'power-lines', flip: false },
  '4-jigsaw-color-link-3': { fill: 'arc-glow', overlay: 'none', sky: 'horizon-sun', ground: 'sea-reflect', flip: false },
  '4-noregion-color-same-sum-2': { fill: 'soft-band', overlay: 'none', sky: 'mackerel-clouds', ground: 'bay-bridge', flip: true },
  '4-noregion-color-same-sum-3': { fill: 'soft-band', overlay: 'none', sky: 'cumulus', ground: 'city-skyline', flip: false },
  '4-color-same-secret-sum-2': { fill: 'soft-band', overlay: 'halftone', sky: 'crescent-stars', ground: 'sharp-peaks', flip: false },
  '4-color-same-secret-sum-3': { fill: 'arc-glow', overlay: 'sunburst', sky: 'contrail', ground: 'soft-hills', flip: true },
  '4-jigsaw-secret-2': { fill: 'blind-stripe', overlay: 'diag-beam', sky: 'sun-halo', ground: 'palm-coast', flip: true },
  '4-jigsaw-secret-3': { fill: 'blind-stripe', overlay: 'none', sky: 'meteor', ground: 'abstract-tower', flip: false },

  // F バニラ 6x6 (12)
  '6-normal-1': { fill: 'soft-band', overlay: 'diag-beam', sky: 'crescent-stars', ground: 'sea-reflect', flip: false },
  '6-normal-2': { fill: 'soft-band', overlay: 'none', sky: 'contrail', ground: 'dome-islands', flip: false },
  '6-normal-3': { fill: 'arc-glow', overlay: 'none', sky: 'full-moon', ground: 'ice-horizon', flip: true },
  '6-jigsaw-1': { fill: 'blind-stripe', overlay: 'none', sky: 'slit-sun', ground: 'bay-bridge', flip: false },
  '6-jigsaw-2': { fill: 'arc-glow', overlay: 'none', sky: 'pill-clouds', ground: 'city-skyline', flip: true },
  '6-jigsaw-3': { fill: 'soft-band', overlay: 'halftone', sky: 'mackerel-clouds', ground: 'soft-hills', flip: false },
  '6-noregion-1': { fill: 'arc-glow', overlay: 'sunburst', sky: 'sun-halo', ground: 'palm-coast', flip: false },
  '6-noregion-2': { fill: 'soft-band', overlay: 'none', sky: 'noctilucent', ground: 'sharp-peaks', flip: true },
  '6-noregion-3': { fill: 'blind-stripe', overlay: 'none', sky: 'aurora-curtain', ground: 'lighthouse-cape', flip: false },
  '6-knight-1': { fill: 'blind-stripe', overlay: 'halftone', sky: 'meteor', ground: 'city-night', flip: false },
  '6-knight-2': { fill: 'blind-stripe', overlay: 'diag-beam', sky: 'radio-waves', ground: 'power-lines', flip: true },
  '6-knight-3': { fill: 'arc-glow', overlay: 'none', sky: 'rainbow-arc', ground: 'abstract-tower', flip: true },

  // G 黒と赤 6x6 (6)
  '6-color-link-1': { fill: 'arc-glow', overlay: 'none', sky: 'radio-waves', ground: 'dome-islands', flip: false },
  '6-color-link-2': { fill: 'blind-stripe', overlay: 'none', sky: 'slit-sun', ground: 'sea-reflect', flip: false },
  '6-color-link-3': { fill: 'soft-band', overlay: 'diag-beam', sky: 'contrail', ground: 'palm-coast', flip: true },
  '6-color-sum-1': { fill: 'soft-band', overlay: 'none', sky: 'pill-clouds', ground: 'bay-bridge', flip: false },
  '6-color-sum-2': { fill: 'blind-stripe', overlay: 'halftone', sky: 'cumulus', ground: 'sharp-peaks', flip: true },
  '6-color-sum-3': { fill: 'arc-glow', overlay: 'sunburst', sky: 'sun-halo', ground: 'abstract-tower', flip: false },

  // H 秘密 6x6 (6)
  '6-secret-sum-1': { fill: 'soft-band', overlay: 'halftone', sky: 'horizon-sun', ground: 'city-skyline', flip: false },
  '6-secret-sum-2': { fill: 'blind-stripe', overlay: 'none', sky: 'crescent-stars', ground: 'sea-reflect', flip: true },
  '6-secret-sum-3': { fill: 'soft-band', overlay: 'none', sky: 'contrail', ground: 'power-lines', flip: false },
  '6-secret-rank-1': { fill: 'arc-glow', overlay: 'none', sky: 'mackerel-clouds', ground: 'soft-hills', flip: false },
  '6-secret-rank-2': { fill: 'blind-stripe', overlay: 'halftone', sky: 'none', ground: 'abstract-tower', flip: true },
  '6-secret-rank-3': { fill: 'arc-glow', overlay: 'diag-beam', sky: 'slit-sun', ground: 'bay-bridge', flip: false },

  // I ミックス 6x6 (8)
  '6-knight-secret-rank-2': { fill: 'arc-glow', overlay: 'none', sky: 'aurora-curtain', ground: 'sharp-peaks', flip: false },
  '6-knight-secret-rank-3': { fill: 'soft-band', overlay: 'none', sky: 'noctilucent', ground: 'ice-horizon', flip: false },
  '6-jigsaw-knight-secret-2': { fill: 'arc-glow', overlay: 'halftone', sky: 'full-moon', ground: 'sea-reflect', flip: true },
  '6-jigsaw-knight-secret-3': { fill: 'blind-stripe', overlay: 'none', sky: 'crescent-stars', ground: 'city-night', flip: true },
  '6-noregion-knight-color-link-2': { fill: 'soft-band', overlay: 'diag-beam', sky: 'meteor', ground: 'soft-hills', flip: false },
  '6-noregion-knight-color-link-3': { fill: 'blind-stripe', overlay: 'none', sky: 'pill-clouds', ground: 'abstract-tower', flip: false },
  '6-jigsaw-knight-secret-sum-2': { fill: 'arc-glow', overlay: 'sunburst', sky: 'radio-waves', ground: 'lighthouse-cape', flip: true },
  '6-jigsaw-knight-secret-sum-3': { fill: 'soft-band', overlay: 'halftone', sky: 'none', ground: 'power-lines', flip: true },
};

/** @type {readonly [number, number, number][]} */
const BLIND_STRIPE_ROWS = [
  [68, 2.0, 0.14],
  [92, 2.4, 0.16],
  [116, 3.0, 0.18],
  [140, 3.8, 0.2],
  [164, 4.6, 0.22],
  [188, 5.6, 0.22],
  [212, 6.8, 0.22],
  [236, 8.2, 0.22],
  [260, 9.6, 0.2],
  [284, 11.0, 0.18],
];

const BLIND_STRIPE_STOP_OFFSETS = [0, 14, 34, 58, 82];

// 質感オーバーレイは色非依存のため初回構築した固定文字列を再利用する
const HALFTONE_LAYER = (() => {
  let dots = '';
  for (let row = 0; row < 8; row++) {
    const y = 14 + row * 18;
    const r = Math.max(1.1, 3.2 - row * 0.28).toFixed(1);
    const offset = row % 2 === 0 ? 0 : 12;
    for (let x = 10 + offset; x < 395; x += 24) {
      dots += `<circle cx="${x}" cy="${y}" r="${r}"/>`;
    }
  }
  return `<g fill="#ffffff" opacity="0.14">${dots}</g>`;
})();

const SUNBURST_LAYER = (() => {
  let wedges = '';
  for (let a = -80; a <= 80; a += 20) {
    const r1 = ((a - 4) * Math.PI) / 180;
    const r2 = ((a + 4) * Math.PI) / 180;
    const x1 = (200 + Math.sin(r1) * 500).toFixed(1);
    const y1 = (360 - Math.cos(r1) * 500).toFixed(1);
    const x2 = (200 + Math.sin(r2) * 500).toFixed(1);
    const y2 = (360 - Math.cos(r2) * 500).toFixed(1);
    wedges += `<polygon points="200,360 ${x1},${y1} ${x2},${y2}"/>`;
  }
  return `<g fill="#ffffff" opacity="0.09">${wedges}</g>`;
})();

const DIAG_BEAM_LAYER =
  '<g fill="#ffffff" opacity="0.10">' +
  '<polygon points="-40,140 140,-40 176,-40 -40,176"/>' +
  '<polygon points="80,400 400,80 400,110 110,400"/>' +
  '<polygon points="160,400 400,160 400,176 176,400"/>' +
  '</g>';

/**
 * Layer 3: 上空モチーフ（15 種・固有色ゼロ）。
 * @type {Record<SkyMotifId, (sky: string[]) => string>}
 */
const SKY_MOTIF_RENDERERS = {
  none: () => '',
  'sun-halo': () =>
    '<g opacity="0.28"><circle cx="308" cy="84" r="26" fill="#ffffff"/><circle cx="308" cy="84" r="42" fill="#ffffff" opacity="0.34"/></g>',
  'slit-sun': (sky) =>
    `<g opacity="0.34"><circle cx="292" cy="108" r="32" fill="#ffffff"/><rect x="256" y="112" width="72" height="4" fill="${sky[1]}"/><rect x="256" y="121" width="72" height="5.5" fill="${sky[1]}"/><rect x="256" y="131" width="72" height="7" fill="${sky[2]}"/></g>`,
  'horizon-sun': () =>
    '<g opacity="0.34"><circle cx="200" cy="316" r="34" fill="#ffffff"/><circle cx="200" cy="316" r="54" fill="#ffffff" opacity="0.28"/></g>',
  'crescent-stars': () =>
    '<g fill="#ffffff" opacity="0.36">' +
    '<path d="M318 52 A19 19 0 1 0 340 82 A15 15 0 1 1 318 52 Z"/>' +
    '<path d="M84 68 Q84 75 91 75 Q84 75 84 82 Q84 75 77 75 Q84 75 84 68 Z" opacity="0.72"/>' +
    '<path d="M262 104 Q262 109 267 109 Q262 109 262 114 Q262 109 257 109 Q262 109 262 104 Z" opacity="0.62"/>' +
    '<circle cx="144" cy="54" r="2" opacity="0.75"/><circle cx="226" cy="68" r="1.8" opacity="0.7"/>' +
    '</g>',
  'full-moon': () =>
    '<g fill="#ffffff"><circle cx="300" cy="78" r="21" opacity="0.34"/>' +
    '<g opacity="0.28"><circle cx="64" cy="52" r="2"/><circle cx="132" cy="74" r="1.8"/><circle cx="208" cy="44" r="2.2"/><circle cx="176" cy="96" r="1.6"/></g></g>',
  cumulus: () =>
    '<g fill="#ffffff" opacity="0.24">' +
    '<path d="M238 320 L392 320 A16 16 0 0 0 382 290 A26 26 0 0 0 342 268 A32 32 0 0 0 286 276 A22 22 0 0 0 250 298 A14 14 0 0 0 238 320 Z"/>' +
    '<path d="M18 320 L114 320 A14 14 0 0 0 102 298 A20 20 0 0 0 68 288 A18 18 0 0 0 36 298 A12 12 0 0 0 18 320 Z" opacity="0.72"/>' +
    '</g>',
  'pill-clouds': () =>
    '<g fill="#ffffff" opacity="0.22">' +
    '<rect x="44" y="138" width="96" height="13" rx="6.5"/><rect x="74" y="149" width="74" height="10" rx="5"/>' +
    '<rect x="242" y="216" width="110" height="13" rx="6.5"/><rect x="268" y="227" width="80" height="9" rx="4.5"/>' +
    '</g>',
  'mackerel-clouds': () =>
    '<g fill="#ffffff" opacity="0.20">' +
    '<ellipse cx="76" cy="64" rx="14" ry="4.2"/><ellipse cx="112" cy="58" rx="18" ry="4.8"/>' +
    '<ellipse cx="150" cy="68" rx="13" ry="3.8"/><ellipse cx="94" cy="82" rx="16" ry="4.2"/>' +
    '<ellipse cx="262" cy="76" rx="18" ry="4.8"/><ellipse cx="304" cy="70" rx="22" ry="5.2"/>' +
    '<ellipse cx="342" cy="82" rx="14" ry="4"/><ellipse cx="286" cy="94" rx="15" ry="4"/>' +
    '</g>',
  contrail: () =>
    '<g fill="#ffffff" opacity="0.28"><polygon points="-10,125 294,42 296,44 -10,133"/><circle cx="295" cy="43" r="2.2"/></g>',
  'rainbow-arc': (sky) =>
    `<g fill="none" opacity="0.20"><path d="M36 346 A188 188 0 0 1 384 346" stroke="${sky[4]}" stroke-width="12"/><path d="M50 346 A174 174 0 0 1 370 346" stroke="#ffffff" stroke-width="10" opacity="0.8"/><path d="M64 346 A160 160 0 0 1 356 346" stroke="${sky[2]}" stroke-width="12"/></g>`,
  'aurora-curtain': (sky) =>
    `<g><g opacity="0.16"><path d="M62 0 L108 0 L71 400 L40 400 Z" fill="${sky[4]}"/><path d="M150 0 L194 0 L164 400 L120 400 Z" fill="#ffffff"/><path d="M244 0 L294 0 L250 400 L214 400 Z" fill="${sky[3]}"/><path d="M318 0 L352 0 L319 400 L285 400 Z" fill="#ffffff" opacity="0.65"/></g>` +
    '<g fill="#ffffff" opacity="0.30"><circle cx="54" cy="48" r="2"/><circle cx="118" cy="34" r="1.8"/><circle cx="186" cy="64" r="2"/><circle cx="272" cy="42" r="1.8"/><circle cx="348" cy="58" r="2.2"/></g></g>',
  noctilucent: () =>
    '<g fill="#ffffff"><g opacity="0.18">' +
    '<path d="M0 248 Q90 232 190 246 T400 236 L400 254 Q290 264 190 254 T0 262 Z"/>' +
    '<path d="M0 278 Q120 266 230 278 T400 270 L400 284 Q280 292 180 284 T0 290 Z" opacity="0.8"/>' +
    '</g><g opacity="0.30"><circle cx="72" cy="54" r="2"/><circle cx="152" cy="42" r="1.8"/><circle cx="244" cy="62" r="2"/><circle cx="332" cy="48" r="1.8"/></g></g>',
  meteor: () =>
    '<g fill="#ffffff"><g opacity="0.32"><polygon points="-10,-3 177,118.6 175,121.4 -10,-2.2"/><circle cx="176" cy="120" r="2.4"/></g>' +
    '<g opacity="0.26"><circle cx="288" cy="52" r="2"/><circle cx="336" cy="84" r="1.8"/><circle cx="64" cy="110" r="1.6"/></g></g>',
  'radio-waves': () =>
    '<g fill="none" stroke="#ffffff" stroke-linecap="round" opacity="0.22">' +
    '<circle cx="96" cy="96" r="20" stroke-width="2"/><circle cx="96" cy="96" r="36" stroke-width="1.6" opacity="0.72"/><circle cx="96" cy="96" r="54" stroke-width="1.2" opacity="0.45"/>' +
    '</g>',
};

/**
 * Layer 4: 下端シルエット（12 種・すべて実体あり・固有色ゼロ）。
 * @type {Record<SkyGroundId, (sky: string[], shadow: string) => string>}
 */
const GROUND_RENDERERS = {
  'lighthouse-cape': (sky, shadow) =>
    `<rect x="0" y="348" width="400" height="52" fill="${sky[0]}" opacity="0.32"/>` +
    '<g fill="#ffffff" opacity="0.14"><polygon points="310,302 0,224 0,271 310,306"/><polygon points="310,302 400,312 400,328 310,306"/></g>' +
    `<path d="M214 358 Q286 330 400 344 L400 400 L198 400 Z" fill="${shadow}" opacity="0.30"/>` +
    `<g fill="${shadow}" opacity="0.44"><polygon points="306,304 314,304 317,340 303,340"/><circle cx="310" cy="304" r="4"/></g>` +
    '<circle cx="310" cy="304" r="2.4" fill="#ffffff" opacity="0.34"/>' +
    '<g fill="#ffffff" opacity="0.24"><rect x="132" y="362" width="54" height="2.8" rx="1.4"/><rect x="144" y="373" width="30" height="2.2" rx="1.1"/></g>',
  'sea-reflect': (sky, shadow) =>
    `<rect x="0" y="320" width="400" height="80" fill="${sky[0]}" opacity="0.32"/>` +
    `<rect x="0" y="320" width="400" height="3.5" fill="${shadow}" opacity="0.24"/>` +
    '<g fill="#ffffff" opacity="0.28">' +
    '<rect x="152" y="331" width="96" height="4" rx="2"/><rect x="166" y="343" width="68" height="3.4" rx="1.7"/>' +
    '<rect x="176" y="355" width="48" height="3" rx="1.5"/><rect x="184" y="368" width="32" height="2.4" rx="1.2"/>' +
    '</g>',
  'soft-hills': (sky, shadow) =>
    `<path d="M0 348 Q75 324 158 340 T320 330 Q368 326 400 338 L400 400 L0 400 Z" fill="${sky[0]}" opacity="0.34"/>` +
    `<path d="M0 364 Q96 346 210 360 T400 352 L400 400 L0 400 Z" fill="${shadow}" opacity="0.34"/>`,
  'sharp-peaks': (sky, shadow) =>
    `<polygon points="0,350 74,324 148,348 232,318 320,346 400,326 400,400 0,400" fill="${sky[0]}" opacity="0.36"/>` +
    `<polygon points="0,368 106,348 214,366 322,344 400,362 400,400 0,400" fill="${shadow}" opacity="0.36"/>`,
  'abstract-tower': (sky, shadow) =>
    '<g fill="none" stroke="#ffffff" stroke-linecap="round" opacity="0.24">' +
    '<path d="M100 302 A22 22 0 0 1 128 302" stroke-width="2"/><path d="M90 291 A36 36 0 0 1 138 291" stroke-width="1.6" opacity="0.68"/><path d="M80 280 A50 50 0 0 1 148 280" stroke-width="1.2" opacity="0.42"/>' +
    '</g>' +
    `<path d="M0 350 Q80 336 168 348 T400 342 L400 400 L0 400 Z" fill="${sky[0]}" opacity="0.34"/>` +
    `<path d="M0 366 Q120 354 250 364 T400 358 L400 400 L0 400 Z" fill="${shadow}" opacity="0.32"/>` +
    `<g fill="${shadow}" opacity="0.46"><polygon points="114,308 110,364 118,364"/><rect x="108" y="328" width="12" height="2" rx="1"/></g>`,
  'city-skyline': (sky, shadow) =>
    `<g fill="${sky[0]}" opacity="0.36">` +
    '<rect x="208" y="324" width="22" height="44"/><rect x="234" y="310" width="28" height="58"/>' +
    '<rect x="266" y="330" width="18" height="38"/><rect x="288" y="318" width="26" height="50"/>' +
    '<rect x="318" y="304" width="24" height="64"/><rect x="346" y="326" width="32" height="42"/>' +
    `</g><rect x="0" y="348" width="400" height="52" fill="${shadow}" opacity="0.32"/>`,
  'city-night': (_sky, shadow) =>
    `<g fill="${shadow}" opacity="0.44">` +
    '<rect x="0" y="348" width="400" height="52"/>' +
    '<rect x="18" y="324" width="32" height="30"/><rect x="56" y="308" width="28" height="46"/>' +
    '<rect x="92" y="330" width="38" height="24"/><rect x="266" y="318" width="32" height="36"/>' +
    '<rect x="304" y="302" width="36" height="52"/><rect x="346" y="326" width="38" height="28"/>' +
    '</g><g fill="#ffffff" opacity="0.38">' +
    '<rect x="64" y="318" width="4" height="5"/><rect x="72" y="328" width="4" height="5"/>' +
    '<rect x="312" y="312" width="4" height="5"/><rect x="322" y="322" width="4" height="5"/>' +
    '<rect x="312" y="332" width="4" height="5"/><rect x="276" y="328" width="4" height="5"/>' +
    '</g>',
  'bay-bridge': (sky, shadow) =>
    `<rect x="0" y="346" width="400" height="54" fill="${sky[0]}" opacity="0.34"/>` +
    `<g stroke="${shadow}" fill="none" opacity="0.42">` +
    '<line x1="0" y1="346" x2="400" y2="346" stroke-width="2.5"/>' +
    '<line x1="88" y1="294" x2="88" y2="348" stroke-width="3"/><line x1="256" y1="294" x2="256" y2="348" stroke-width="3"/>' +
    '<path d="M0 338 Q44 334 88 298 Q172 344 256 298 Q328 338 400 340" stroke-width="1.8"/>' +
    '</g><g fill="#ffffff" opacity="0.26"><rect x="258" y="358" width="72" height="3" rx="1.5"/><rect x="272" y="370" width="44" height="2.4" rx="1.2"/></g>',
  'palm-coast': (sky, shadow) =>
    `<rect x="0" y="346" width="400" height="54" fill="${sky[0]}" opacity="0.34"/>` +
    `<g fill="${shadow}" opacity="0.36">` +
    '<path d="M36 398 Q44 330 56 264 L61 265 Q50 330 44 398 Z"/>' +
    '<path d="M58 264 Q34 254 16 270 Q34 266 58 268 Z"/>' +
    '<path d="M58 264 Q40 240 26 244 Q42 250 58 266 Z"/>' +
    '<path d="M58 264 Q68 240 88 244 Q72 250 60 266 Z"/>' +
    '<path d="M58 264 Q82 256 96 272 Q78 266 60 268 Z"/>' +
    '</g>',
  'power-lines': (sky, shadow) =>
    `<rect x="0" y="348" width="400" height="52" fill="${sky[0]}" opacity="0.32"/>` +
    `<g stroke="${shadow}" fill="none" opacity="0.36">` +
    '<line x1="34" y1="214" x2="34" y2="400" stroke-width="3.8"/>' +
    '<line x1="18" y1="228" x2="50" y2="228" stroke-width="2.4"/><line x1="20" y1="246" x2="48" y2="246" stroke-width="2"/>' +
    '<path d="M0 222 Q18 230 34 228 Q190 282 400 264" stroke-width="1.3"/>' +
    '<path d="M0 240 Q18 247 34 246 Q190 302 400 284" stroke-width="1.1" opacity="0.72"/>' +
    '</g>',
  'dome-islands': (sky, shadow) =>
    `<path d="M236 348 A74 42 0 0 1 384 348 Z" fill="${sky[0]}" opacity="0.38"/>` +
    `<path d="M18 348 A52 28 0 0 1 122 348 Z" fill="${sky[0]}" opacity="0.30"/>` +
    `<rect x="0" y="348" width="400" height="52" fill="${shadow}" opacity="0.32"/>` +
    '<g fill="#ffffff" opacity="0.28"><rect x="64" y="360" width="74" height="3" rx="1.5"/><rect x="78" y="372" width="46" height="2.4" rx="1.2"/></g>',
  'ice-horizon': (sky, shadow) =>
    `<polygon points="0,348 92,334 176,346 274,330 356,344 400,338 400,400 0,400" fill="${sky[0]}" opacity="0.36"/>` +
    `<rect x="0" y="354" width="400" height="46" fill="${shadow}" opacity="0.30"/>` +
    '<g fill="#ffffff" opacity="0.26"><rect x="164" y="362" width="68" height="3" rx="1.5"/><rect x="178" y="374" width="40" height="2.4" rx="1.2"/></g>',
};

/** @type {Map<string, Promise<HTMLImageElement | null>>} */
const skyImageCache = new Map();

/**
 * ステージキーとシードから決定的な 32bit ハッシュを作る（FNV-1a ベース）。
 * @param {string} stageKey
 * @param {number} seed
 * @returns {number}
 */
function hashStageSeed(stageKey, seed) {
  let h = fnv1a32(stageKey);
  h ^= seed >>> 0;
  h = Math.imul(h, 0x01000193);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * チャレンジ等のシード連動ステージ向けに、決定的かつ重複表現を避けた 4 層レシピを選ぶ。
 * @param {string} stageKey
 * @param {number} seed
 * @returns {SkyRecipe}
 */
function pickSeededRecipe(stageKey, seed) {
  const rand = mulberry32(hashStageSeed(stageKey, seed));
  const fill = FILL_IDS[Math.floor(rand() * FILL_IDS.length)];
  const overlay = rand() < 0.45 ? 'none' : OVERLAY_EFFECT_IDS[Math.floor(rand() * OVERLAY_EFFECT_IDS.length)];
  const sky = CHALLENGE_SKY_IDS[Math.floor(rand() * CHALLENGE_SKY_IDS.length)];
  // 上空の電波弧と下端の抽象電波塔（電波弧付き）の二重重複は避ける
  const grounds = sky === 'radio-waves' ? CHALLENGE_GROUND_WITHOUT_TOWER : CHALLENGE_GROUND_IDS;
  const ground = grounds[Math.floor(rand() * grounds.length)];
  const flip = rand() < 0.5;
  return { fill, overlay, sky, ground, flip };
}

/**
 * ステージキーとシードから 4 層風景レシピを解決する。
 * 通常 67 ステージは固定レシピ、チャレンジ（および未登録キー）は (stageKey, seed) 連動で決定し、
 * シード未指定なら DEFAULT_RECIPE を返す。呼び出し側が表を書き換えないよう複製して返す。
 *
 * @param {string} [stageKey]
 * @param {number} [seed]
 * @returns {SkyRecipe}
 */
export function skyRecipeFor(stageKey, seed) {
  if (stageKey != null && Object.hasOwn(STAGE_SKY_RECIPES, stageKey)) {
    return { ...STAGE_SKY_RECIPES[stageKey] };
  }
  if (stageKey != null && seed != null) {
    return pickSeededRecipe(stageKey, seed);
  }
  return { ...DEFAULT_RECIPE };
}

/**
 * Layer 1: ベース塗り（3 種・下広 5 色配分）。
 * @param {string[]} sky
 * @param {SkyFillId} fill
 * @returns {string}
 */
function buildFillLayer(sky, fill) {
  if (fill === 'arc-glow') {
    const stops =
      `<stop offset="0%" stop-color="${sky[4]}"/>` +
      `<stop offset="34%" stop-color="${sky[4]}"/>` +
      `<stop offset="56%" stop-color="${sky[3]}"/>` +
      `<stop offset="74%" stop-color="${sky[2]}"/>` +
      `<stop offset="88%" stop-color="${sky[1]}"/>` +
      `<stop offset="100%" stop-color="${sky[0]}"/>`;
    return (
      '<defs>' +
      `<radialGradient id="sg" gradientUnits="userSpaceOnUse" cx="200" cy="480" r="480" gradientTransform="translate(200 480) scale(1.45 1) translate(-200 -480)">${stops}</radialGradient>` +
      '<radialGradient id="hg" gradientUnits="userSpaceOnUse" cx="200" cy="390" r="240" gradientTransform="translate(200 390) scale(1.4 0.85) translate(-200 -390)">' +
      '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.14"/>' +
      '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>' +
      '</radialGradient>' +
      '</defs>' +
      `<rect width="${SKY_VIEW_SIZE}" height="${SKY_VIEW_SIZE}" fill="url(#sg)"/>` +
      `<rect width="${SKY_VIEW_SIZE}" height="${SKY_VIEW_SIZE}" fill="url(#hg)"/>`
    );
  }
  if (fill === 'blind-stripe') {
    const stops =
      BLIND_STRIPE_STOP_OFFSETS.map((offset, i) => `<stop offset="${offset}%" stop-color="${sky[i]}"/>`).join('') +
      `<stop offset="100%" stop-color="${sky[4]}"/>`;
    const stripes = BLIND_STRIPE_ROWS.map(
      ([y, h, op]) => `<rect x="0" y="${y}" width="400" height="${h}" fill="${sky[4]}" opacity="${op}"/>`,
    ).join('');
    return (
      `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient></defs>` +
      `<rect width="${SKY_VIEW_SIZE}" height="${SKY_VIEW_SIZE}" fill="url(#sg)"/>` +
      `<g>${stripes}</g>`
    );
  }
  // soft-band: 右上がり 3.5° の微傾き＋下広 5 段帯
  const stops = SKY_BAND_STOPS.map(
    ([start, end], i) => `<stop offset="${start}%" stop-color="${sky[i]}"/><stop offset="${end}%" stop-color="${sky[i]}"/>`,
  ).join('');
  return (
    `<defs><linearGradient id="sg" x1="0.47" y1="0" x2="0.53" y2="1">${stops}</linearGradient></defs>` +
    `<rect width="${SKY_VIEW_SIZE}" height="${SKY_VIEW_SIZE}" fill="url(#sg)"/>`
  );
}

/**
 * Layer 2: 光・質感オーバーレイ（4 種）。
 * @param {SkyOverlayId} overlay
 * @returns {string}
 */
function buildOverlayLayer(overlay) {
  if (overlay === 'halftone') return HALFTONE_LAYER;
  if (overlay === 'sunburst') return SUNBURST_LAYER;
  if (overlay === 'diag-beam') return DIAG_BEAM_LAYER;
  return '';
}

/**
 * ポラロイド内の風景（Sky）の自己完結 SVG 文字列を返す。
 * プレイ画面（play/Sky.js）・タイトル小ポラロイド（title/StageSheet.js）・シェアカード（play/share-card.js）で共有する唯一の定義。
 * `width` / `height` は Canvas `drawImage` 用の 2 倍ラスタ指定（比率は viewBox と同じ正方形）。
 * 切り取り（クロップ）は消費側の責務で、DOM は `object-fit: cover`、シェアカードは正方形の `drawImage` が担う。
 *
 * @param {string} area
 * @param {string} [stageKey]
 * @param {number} [seed]
 * @returns {string}
 */
export function skySvgMarkup(area, stageKey, seed) {
  const { sky, photoShadow } = themeFor(area);
  const recipe = skyRecipeFor(stageKey, seed);
  const fillLayer = buildFillLayer(sky, recipe.fill);
  const overlayLayer = buildOverlayLayer(recipe.overlay);
  const motifs = SKY_MOTIF_RENDERERS[recipe.sky](sky) + GROUND_RENDERERS[recipe.ground](sky, photoShadow);
  const motifLayer = recipe.flip ? `<g transform="translate(${SKY_VIEW_SIZE} 0) scale(-1 1)">${motifs}</g>` : motifs;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SKY_RASTER_SIZE}" height="${SKY_RASTER_SIZE}" viewBox="0 0 ${SKY_VIEW_SIZE} ${SKY_VIEW_SIZE}">${fillLayer}${overlayLayer}${motifLayer}</svg>`;
}

/**
 * Sky SVG の data URI を返す（<img src> / Image.src 用）。
 *
 * @param {string} area
 * @param {string} [stageKey]
 * @param {number} [seed]
 * @returns {string}
 */
export function skySvgDataUrl(area, stageKey, seed) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(skySvgMarkup(area, stageKey, seed))}`;
}

/**
 * Canvas 2D の drawImage 用に Sky SVG を HTMLImageElement として読み込む（解決済みレシピ単位キャッシュ）。
 *
 * @param {string} area
 * @param {string} [stageKey]
 * @param {number} [seed]
 * @returns {Promise<HTMLImageElement | null>}
 */
export function loadSkyImage(area, stageKey, seed) {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  const recipe = skyRecipeFor(stageKey, seed);
  const cacheKey = `${area}|${recipe.fill}|${recipe.overlay}|${recipe.sky}|${recipe.ground}|${recipe.flip ? 1 : 0}`;
  const cached = skyImageCache.get(cacheKey);
  if (cached != null) return cached;

  const task = (async () => {
    const img = new Image();
    img.decoding = 'async';
    img.src = skySvgDataUrl(area, stageKey, seed);
    try {
      await img.decode();
      return img;
    } catch {
      skyImageCache.delete(cacheKey);
      return null;
    }
  })();
  if (skyImageCache.size >= SKY_IMAGE_CACHE_LIMIT) {
    const oldest = skyImageCache.keys().next().value;
    if (oldest != null) skyImageCache.delete(oldest);
  }
  skyImageCache.set(cacheKey, task);
  return task;
}

/**
 * エリア別のカラーテーマ定義（全 10 エリア確定パレット・全帯 対白コントラスト比 ≥ 1.66）。
 * プレイ画面とタイトル画面で共用する（title/ と play/ の相互 import を避けるため shared/ に置く）。
 * はじまり＝淡めパール朝焼け、チャレンジ＝コーラル・ラグーンを軸とし、4×4 / 6×6 の全 10 エリアで明確な色相・明度差を持たせる。
 */

/**
 * @typedef {{
 *   sky: string[],
 *   bg: string[],
 *   gridLine: string,
 *   photoShadow: string,
 *   noteBg: string,
 *   noteShadow: string,
 *   select: string,
 *   selectEdge: string,
 *   selectMarker: string,
 *   guideWhite: string,
 *   guideBorder: string,
 *   guideShadow: string,
 *   guideMarker: string,
 *   hintMarker: string,
 *   conflictMarker: string,
 *   markerFill: string,
 *   markerStroke: string,
 *   markerStrokeLocked: string,
 *   stickyBg: string,
 *   stickyTab: string,
 * }} PlayTheme
 */

const defaultGuide = {
  guideWhite: '#fffce8',
  guideBorder: '#c79a38',
  guideShadow: '#d4b252',
};

/** @type {Record<string, PlayTheme>} */
const themes = {
  // はじまり：淡めパール朝焼け（朝のマジックアワー）
  tutorial: {
    sky: ['#6b86cc', '#8ca7dc', '#baaade', '#dea2ba', '#e7c487'],
    bg: ['#bacced', '#ece1ef', '#fff8e6'],
    gridLine: 'rgb(255 255 255 / 0.48)',
    photoShadow: '#6373a3',
    noteBg: '#fff3a8',
    noteShadow: '#c5cee2',
    select: '#1ec49c',
    selectEdge: '#139172',
    selectMarker: 'rgb(28 196 154 / 0.54)',
    ...defaultGuide,
    guideMarker: 'rgb(255 224 36 / 0.60)',
    hintMarker: 'rgb(255 224 36 / 0.74)',
    conflictMarker: 'rgb(232 34 46 / 0.66)',
    markerFill: 'rgb(198 184 240 / 0.34)',
    markerStroke: 'rgb(122 108 184 / 0.56)',
    markerStrokeLocked: 'rgb(122 108 184 / 0.36)',
    stickyBg: '#f4effc',
    stickyTab: '#8f82c4',
  },
  // バニラ 4×4：ソーダ・スカイ（澄んだ午前）
  vanilla: {
    sky: ['#3688cf', '#509cdd', '#6cb1e6', '#85c3ee', '#98cef3'],
    bg: ['#9fd4f2', '#cdeaf9', '#eaf7fe'],
    gridLine: 'rgb(255 255 255 / 0.50)',
    photoShadow: '#294673',
    noteBg: '#fff3a8',
    noteShadow: '#b8cee3',
    select: '#20c462',
    selectEdge: '#148f46',
    selectMarker: 'rgb(30 198 88 / 0.60)',
    ...defaultGuide,
    guideMarker: 'rgb(255 224 36 / 0.58)',
    hintMarker: 'rgb(255 224 36 / 0.72)',
    conflictMarker: 'rgb(238 36 32 / 0.66)',
    markerFill: 'rgb(126 202 246 / 0.34)',
    markerStroke: 'rgb(64 146 206 / 0.56)',
    markerStrokeLocked: 'rgb(64 146 206 / 0.36)',
    stickyBg: '#e4f5fe',
    stickyTab: '#56a0d4',
  },
  // 色 4×4：ストロベリー・デイ（パステルピンクの昼）
  color: {
    sky: ['#d46289', '#df799c', '#e78fae', '#ee9fbc', '#f2afc6'],
    bg: ['#f6bed1', '#fce0ea', '#fff4f8'],
    gridLine: 'rgb(255 255 255 / 0.50)',
    photoShadow: '#356687',
    noteBg: '#fff5a8',
    noteShadow: '#c0d2de',
    select: '#16bfa8',
    selectEdge: '#0f8c7b',
    selectMarker: 'rgb(22 191 168 / 0.58)',
    ...defaultGuide,
    guideMarker: 'rgb(255 220 42 / 0.62)',
    hintMarker: 'rgb(255 224 36 / 0.74)',
    conflictMarker: 'rgb(198 18 52 / 0.74)',
    markerFill: 'rgb(248 168 196 / 0.34)',
    markerStroke: 'rgb(208 104 142 / 0.56)',
    markerStrokeLocked: 'rgb(208 104 142 / 0.36)',
    stickyBg: '#fdecf2',
    stickyTab: '#d87a9e',
  },
  // 秘密数 4×4：メロン・クリーム（幻想の午後・選択はピンク）
  secret: {
    sky: ['#34ad9b', '#4ebcae', '#6ac9ba', '#8ad4b4', '#afd48d'],
    bg: ['#9ee0d3', '#cff2e9', '#f2fbee'],
    gridLine: 'rgb(255 255 255 / 0.58)',
    photoShadow: '#2a5a61',
    noteBg: '#ffe3ec',
    noteShadow: '#b6d4d6',
    select: '#ff6b9d',
    selectEdge: '#c94370',
    selectMarker: 'rgb(255 96 150 / 0.56)',
    ...defaultGuide,
    guideMarker: 'rgb(255 224 36 / 0.60)',
    hintMarker: 'rgb(255 224 36 / 0.74)',
    conflictMarker: 'rgb(228 28 32 / 0.70)',
    markerFill: 'rgb(122 216 202 / 0.34)',
    markerStroke: 'rgb(52 158 144 / 0.56)',
    markerStrokeLocked: 'rgb(52 158 144 / 0.36)',
    stickyBg: '#e4f6f3',
    stickyTab: '#4db3a5',
  },
  // 組み合わせ 4×4：ピーチ・シャンパン（柔らかな夕暮れ）
  combination: {
    sky: ['#d67068', '#e18876', '#e99f84', '#eeb490', '#ecc188'],
    bg: ['#f4bfb5', '#fae0d2', '#fef6e8'],
    gridLine: 'rgb(255 255 255 / 0.48)',
    photoShadow: '#5b3c58',
    noteBg: '#d9f6ef',
    noteShadow: '#d8c3cc',
    select: '#15bfa8',
    selectEdge: '#0d8d7c',
    selectMarker: 'rgb(21 191 168 / 0.58)',
    guideWhite: '#fffde8',
    guideBorder: '#ba8d26',
    guideShadow: '#cca43d',
    guideMarker: 'rgb(255 242 66 / 0.62)',
    hintMarker: 'rgb(255 242 66 / 0.76)',
    conflictMarker: 'rgb(168 14 40 / 0.78)',
    markerFill: 'rgb(238 176 144 / 0.36)',
    markerStroke: 'rgb(200 108 86 / 0.56)',
    markerStrokeLocked: 'rgb(200 108 86 / 0.36)',
    stickyBg: '#fdf0ea',
    stickyTab: '#d87e6c',
  },
  // バニラ 6×6：アイス・ペリウィンクル（澄んだ青紫の空）
  vanilla6: {
    sky: ['#4f5bc2', '#6876d4', '#8292e0', '#8cb2e6', '#8ec7e6'],
    bg: ['#a8b4ea', '#d2ddf6', '#eaf4fc'],
    gridLine: 'rgb(255 255 255 / 0.32)',
    photoShadow: '#2b346e',
    noteBg: '#fff3a8',
    noteShadow: '#bcc4df',
    select: '#20c462',
    selectEdge: '#148f46',
    selectMarker: 'rgb(30 198 88 / 0.60)',
    ...defaultGuide,
    guideMarker: 'rgb(255 228 46 / 0.62)',
    hintMarker: 'rgb(255 228 46 / 0.74)',
    conflictMarker: 'rgb(232 34 54 / 0.72)',
    markerFill: 'rgb(140 162 232 / 0.34)',
    markerStroke: 'rgb(86 104 196 / 0.56)',
    markerStrokeLocked: 'rgb(86 104 196 / 0.36)',
    stickyBg: '#edf1fc',
    stickyTab: '#6c7cd4',
  },
  // 色 6×6：ピスタチオ・レモン（シトラス昼空・選択はピンク・ガイド/ヒントはシアン青）
  color6: {
    sky: ['#739e3e', '#8bae48', '#a4ba54', '#b8be60', '#c8bc68'],
    bg: ['#c2d99a', '#e3ecc2', '#f8fae6'],
    gridLine: 'rgb(255 255 255 / 0.54)',
    photoShadow: '#3b4f26',
    noteBg: '#ffe5ee',
    noteShadow: '#c7d3b6',
    select: '#ff6b9d',
    selectEdge: '#c94370',
    selectMarker: 'rgb(255 96 150 / 0.58)',
    guideWhite: '#ebf8ff',
    guideBorder: '#248ec4',
    guideShadow: '#49a8d8',
    guideMarker: 'rgb(52 178 242 / 0.62)',
    hintMarker: 'rgb(52 178 242 / 0.76)',
    conflictMarker: 'rgb(220 28 42 / 0.76)',
    markerFill: 'rgb(176 202 110 / 0.36)',
    markerStroke: 'rgb(112 146 56 / 0.56)',
    markerStrokeLocked: 'rgb(112 146 56 / 0.36)',
    stickyBg: '#f3f7e4',
    stickyTab: '#8eae4c',
  },
  // 秘密数 6×6：ヴィンテージ・セピア（フィルム写真ノスタルジー）
  secret6: {
    sky: ['#7a5448', '#966f58', '#b38c69', '#caa97a', '#d8be88'],
    bg: ['#c9b2a2', '#e6dbc6', '#faf5e5'],
    gridLine: 'rgb(255 255 255 / 0.31)',
    photoShadow: '#4a312b',
    noteBg: '#daf5ee',
    noteShadow: '#cec2b4',
    select: '#16c6a8',
    selectEdge: '#0e937c',
    selectMarker: 'rgb(22 198 168 / 0.58)',
    ...defaultGuide,
    guideMarker: 'rgb(255 242 62 / 0.66)',
    hintMarker: 'rgb(255 242 62 / 0.78)',
    conflictMarker: 'rgb(218 32 46 / 0.78)',
    markerFill: 'rgb(206 176 138 / 0.36)',
    markerStroke: 'rgb(138 96 78 / 0.56)',
    markerStrokeLocked: 'rgb(138 96 78 / 0.36)',
    stickyBg: '#f7f1e4',
    stickyTab: '#9f7562',
  },
  // 組み合わせ 6×6：夜光雲シアン（深夜の極光・選択はピンク）
  combination6: {
    sky: ['#182954', '#23447c', '#3165a3', '#498ec2', '#6db8d8'],
    bg: ['#6a85b3', '#9dbcd8', '#d9eef7'],
    gridLine: 'rgb(255 255 255 / 0.16)',
    photoShadow: '#16274a',
    noteBg: '#fff2a4',
    noteShadow: '#aec0d4',
    select: '#ff669c',
    selectEdge: '#c93e72',
    selectMarker: 'rgb(255 102 156 / 0.58)',
    ...defaultGuide,
    guideMarker: 'rgb(255 234 60 / 0.66)',
    hintMarker: 'rgb(255 234 60 / 0.78)',
    conflictMarker: 'rgb(255 58 58 / 0.78)',
    markerFill: 'rgb(112 174 216 / 0.34)',
    markerStroke: 'rgb(48 102 158 / 0.56)',
    markerStrokeLocked: 'rgb(48 102 158 / 0.36)',
    stickyBg: '#e4f0f8',
    stickyTab: '#3b74ad',
  },
  // チャレンジ：コーラル・ラグーン（夕焼け×ラグーンの 2 色空・選択はバイオレット）
  challenge: {
    sky: ['#cf607c', '#df808f', '#e9a392', '#87c5c0', '#5baec6'],
    bg: ['#ecaeb9', '#f6ddd6', '#e2f4f7'],
    gridLine: 'rgb(255 255 255 / 0.38)',
    photoShadow: '#394f6e',
    noteBg: '#fff5b0',
    noteShadow: '#c2ccd8',
    select: '#7a48f0',
    selectEdge: '#562cc0',
    selectMarker: 'rgb(122 72 240 / 0.62)',
    ...defaultGuide,
    guideMarker: 'rgb(255 234 54 / 0.64)',
    hintMarker: 'rgb(255 234 54 / 0.76)',
    conflictMarker: 'rgb(190 16 44 / 0.76)',
    markerFill: 'rgb(228 148 164 / 0.36)',
    markerStroke: 'rgb(176 84 114 / 0.58)',
    markerStrokeLocked: 'rgb(176 84 114 / 0.36)',
    stickyBg: '#fbeaf0',
    stickyTab: '#cb6885',
  },
};

/**
 * 空の 5 段ソフト段帯グラデーションの開始・終了パーセント（下ほど広い配分）。
 * 下端シルエットが乗っても地平色がしっかり映えるよう下段を広く取る。
 * sky-svg.js と share-card.js のフォールバック描画で共有する。
 */
export const SKY_BAND_STOPS = /** @type {const} */ ([
  [0, 11],
  [14, 27],
  [30, 47],
  [50, 70],
  [73, 100],
]);

/**
 * @param {string[]} stops
 */
function pageGradient(stops) {
  return `linear-gradient(to bottom, ${stops[0]}, ${stops[1]} 55%, ${stops[2]})`;
}

/**
 * エリア名に対応するカラーテーマを返す。未知のエリアは vanilla に戻す。
 * @param {string} area
 * @returns {PlayTheme}
 */
export function themeFor(area) {
  return themes[area] ?? themes.vanilla;
}

/**
 * プレイ画面ルート要素へ当てる CSS カスタムプロパティ辞書を返す。
 * @param {string} area
 * @returns {Record<string, string>}
 */
export function themeStyleFor(area) {
  const t = themeFor(area);
  return {
    '--page-bg': pageGradient(t.bg),
    '--sky-mid': t.sky[2],
    '--grid-line': t.gridLine,
    '--border': t.photoShadow,
    '--photo-shadow': t.photoShadow,
    '--note-bg': t.noteBg,
    '--note-shadow': t.noteShadow,
    '--sticky-tab': t.stickyTab,
    '--select': t.select,
    '--select-edge': t.selectEdge,
    '--select-marker': t.selectMarker,
    '--guide-white': t.guideWhite,
    '--guide-border': t.guideBorder,
    '--guide-shadow': t.guideShadow,
    '--guide-marker': t.guideMarker,
    '--hint-marker': t.hintMarker,
    '--conflict-marker': t.conflictMarker,
  };
}

/**
 * タイトル画面ルート要素へ当てる CSS カスタムプロパティ辞書を返す（既定は はじまり の淡めパール朝焼け）。
 * @param {string} [area]
 * @returns {Record<string, string>}
 */
export function titleThemeStyle(area = 'tutorial') {
  const t = themeFor(area);
  return {
    '--page-bg': pageGradient(t.bg),
    '--sky-mid': t.sky[2],
    '--grid-line': t.gridLine,
    '--border': t.photoShadow,
    '--photo-shadow': t.photoShadow,
    '--note-bg': t.noteBg,
    '--note-shadow': t.noteShadow,
    '--select': t.select,
    '--select-edge': t.selectEdge,
  };
}

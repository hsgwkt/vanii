import { supportsImageShare } from '../app/share.js';
import { colorCellAt, colorSumAt } from '../engine/board.js';
import { helpPage } from '../game/help.js';
import { CLOUDS } from '../shared/Cloud.js';
import { LOGO_COLORS, LOGO_METRICS, loadLogoLayerImages, logoLayout } from '../shared/logo-svg.js';
import { STAR_CUT_ANGLES } from '../shared/OnAirStamp.js';
import { loadSkyImage } from '../shared/sky-svg.js';
import { SUIT_SHAPES } from '../shared/suit-shapes.js';
import { SKY_BAND_STOPS, themeFor } from '../shared/themes.js';
import { ICON_PATHS } from '../shared/ui/Icon.js';
import { CHEVRON_PATH } from './BoardMarks.js';
import { CELL_UNIT, linkCurve, regionEdges, secretEdgeLayout } from './layout.js';
import { CELL_DOT_INNER_PATH, CELL_DOT_OUTER_PATH } from './marks/CellDot.js';
import { SUIT_RED } from './suits.js';

export const CARD_WIDTH = 960;
export const CARD_HEIGHT = 1200;

const HAND_FONT = "'Yusei Magic', 'Hiragino Kaku Gothic ProN', 'Hiragino Sans', Meiryo, sans-serif";
const PRINT_FONT = "'Stick No Bills', 'Yusei Magic', sans-serif";
const SUIT_COLOR_BLACK = '#2e3746';
const SUIT_COLOR_RED = '#d63b50';
const STAMP_COLOR = '#dc3545';
const LOGO_SIZE = CARD_WIDTH * 0.048;

// 共有 URL 直リンク等でタイトル画面未表示のままシェアされた場合に備え、
// files 共有対応環境でのみ Stick No Bills フォントとロゴ SVG 画像を裏で先に読み込んでおく。
if (supportsImageShare()) {
  if (typeof document !== 'undefined' && document.fonts?.load != null) {
    void document.fonts.load('600 48px "Stick No Bills"', 'FIRE RADIO ON AIR 0123456789.').catch(() => {});
  }
  void loadLogoLayerImages(LOGO_METRICS.defaultTextWidth);
}

/**
 * シェアカード（4:5・案B・左上＆右下の対角 2 雲）を Canvas 2D で描画し、PNG の File を返す。
 * 盤面は常に初期盤面（puzzle.start）のみを描画し、付箋はナイトあり時のみ貼る。
 * Web Share API の user activation を切らさないよう、ネットワーク待機は行わずローカル素材のみデコードする。
 *
 * @param {{
 *   stage: Pick<Stage, 'key' | 'name' | 'subtitle' | 'area'>,
 *   seed: number,
 *   spec: Spec,
 *   puzzle: Puzzle,
 *   clear: { level: ClearLevel, date: string, time: { text: string, best: boolean } | null } | null,
 * }} params
 * @returns {Promise<File | null>}
 */
export async function generateShareCardFile({ stage, seed, spec, puzzle, clear }) {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (ctx == null) return null;

  const theme = themeFor(stage.area);
  const logoTextWidth = measureLogoTextWidth(ctx, LOGO_SIZE);
  const [skyImage, logoLayers] = await Promise.all([
    loadSkyImage(stage.area, stage.key, seed),
    loadLogoLayerImages(logoTextWidth, theme.photoShadow),
  ]);

  drawShareCard(ctx, { stage, spec, puzzle, clear, skyImage, logoLayers, logoTextWidth });

  /** @type {Blob | null} */
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (blob == null) return null;

  const safeKey = stage.key.replace(/[^a-zA-Z0-9_-]/g, '-');
  return new File([blob], `fire-radio-${safeKey}.png`, { type: 'image/png' });
}

/**
 * 既存の 2D コンテキスト（CARD_WIDTH × CARD_HEIGHT）へシェアカードを描画する。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{
 *   stage: Pick<Stage, 'name' | 'subtitle' | 'area'>,
 *   spec: Spec,
 *   puzzle: Puzzle,
 *   clear: { level: ClearLevel, date: string, time: { text: string, best: boolean } | null } | null,
 *   skyImage: HTMLImageElement | null,
 *   logoLayers: { back: HTMLImageElement, front: HTMLImageElement } | null,
 *   logoTextWidth?: number,
 * }} params
 */
export function drawShareCard(ctx, { stage, spec, puzzle, clear, skyImage, logoLayers, logoTextWidth }) {
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;
  const theme = themeFor(stage.area);

  // 案B・4:5 のポラロイド配置（上下中央に大きく据え、上余白右上に控えめロゴ・下余白中央に TIME / BEST）
  const polW = W * 0.83;
  const polPad = polW * 0.044;
  const boardPx = polW - polPad * 2;
  const capH = polW * 0.135;
  const polH = polPad + boardPx + capH + polPad * 0.75;
  const polX = (W - polW) / 2;
  const polY = (H - polH) / 2;

  // 1. 背景（エリア空グラデ＋白方眼＋地図レーダー同心円）
  drawBackground(ctx, W, H, theme, polX + polW / 2, polY + polPad + boardPx / 2);

  // 2. 対角の雲（左上・右下のみ。右上ロゴと干渉させず軽やかに締める）
  drawCornerClouds(ctx, W, H, theme);

  // 3. ポラロイド白枠（外周白縁＋不透明ソリッド影＋濃縁）
  drawPolaroidFrame(ctx, polX, polY, polW, polH, theme);

  // 4. 初期盤面（Sky SVG + BoardBack + 初期セル層 + BoardFront）
  drawInitialBoard(ctx, polX + polPad, polY + polPad, boardPx, spec, puzzle, theme, skyImage);

  // 5. ポラロイド下キャプション（ステージ名＋サブタイトル）
  drawCaption(ctx, polX, polY + polPad + boardPx, polW, polPad, capH, stage, theme);

  // 6. ナイト付箋（ナイトありのステージのみ・ポラロイド上フチ前面に軽く重ねて貼る）
  if (spec.knight) {
    const title = helpPage('knight')?.title ?? 'ナイト';
    drawKnightNote(ctx, polX + polW * 0.038, polY, polW, title, theme);
  }

  // 7. クリア時の ON AIR スタンプ
  if (clear != null) {
    const stW = polW * 0.34;
    const stH = stW * (50 / 120);
    drawOnAirStamp(ctx, polX + polW - stW * 0.52, polY + polH - stH * 0.52, stW, stH, clear.level, clear.date);
  }

  // 8. FIRE RADIO ロゴ（右上・不透明・shared/logo-svg.js と共通の 3 層構成）
  drawLogo(ctx, polX + polW, polY * 0.5, LOGO_SIZE, logoLayers, logoTextWidth ?? measureLogoTextWidth(ctx, LOGO_SIZE), theme.photoShadow);

  // 9. クリア時の TIME / BEST 白マーカー（タイム解禁時のみ・影を避けて下余白中央）
  if (clear?.time != null) {
    const timeY = polY + polH + (H - (polY + polH)) * 0.54;
    drawTimeMarker(ctx, W / 2, timeY, W * 0.044, clear.time.best, clear.time.text, theme);
  }
}

/**
 * ページ背景（3色空グラデ＋中央揃え白方眼＋同心円実線/破線）。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} W
 * @param {number} H
 * @param {import('../shared/themes.js').PlayTheme} theme
 * @param {number} cx
 * @param {number} cy
 */
function drawBackground(ctx, W, H, theme, cx, cy) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, theme.bg[0]);
  grad.addColorStop(0.55, theme.bg[1]);
  grad.addColorStop(1, theme.bg[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 白方眼（中央基準）
  const step = Math.round(W / 18);
  const lineW = Math.max(1.4, W * 0.0022);
  ctx.save();
  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  for (let x = ((W / 2) % step) - step; x <= W; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let y = ((H / 2) % step) - step; y <= H; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();

  // 地図・レーダー同心円（実線・破線交互）
  const ringStep = W * 0.135;
  const maxR = Math.hypot(W, H);
  for (let i = 1; i * ringStep < maxR; i++) {
    const r = i * ringStep;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = lineW * 1.15;
    ctx.setLineDash(i % 2 === 0 ? [W * 0.009, W * 0.009] : []);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 対角の雲（左上・右下のみ、shared/Cloud.js のパス定数をそのまま描画）。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} W
 * @param {number} H
 * @param {import('../shared/themes.js').PlayTheme} theme
 */
function drawCornerClouds(ctx, W, H, theme) {
  const scale = W / 380;
  /** @type {CloudCorner[]} */
  const corners = ['top-left', 'bottom-right'];

  for (const corner of corners) {
    const spec = CLOUDS[corner];
    const [vertical, horizontal] = corner.split('-');
    const ox = horizontal === 'right' ? W - spec.width * scale : 0;
    const oy = vertical === 'bottom' ? H - spec.height * scale : 0;
    const path = new Path2D(spec.d);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 不透明ソリッド影
    ctx.save();
    ctx.translate(1.8, vertical === 'top' ? 3.2 : -3.2);
    ctx.strokeStyle = theme.photoShadow;
    ctx.fillStyle = theme.photoShadow;
    ctx.lineWidth = 5.6;
    ctx.stroke(path);
    ctx.fill(path);
    ctx.restore();

    // 外周白縁
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 5.6;
    ctx.stroke(path);
    ctx.fill(path);

    // 本体白＋濃縁
    ctx.strokeStyle = theme.photoShadow;
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke(path);
    ctx.fill(path);
    ctx.restore();
  }
}

/**
 * ナイト付箋（Rules.js の付箋文法を再現し、ポラロイド上フチの前面に軽く重ねて貼る）。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} polY
 * @param {number} polW
 * @param {string} label
 * @param {import('../shared/themes.js').PlayTheme} theme
 */
function drawKnightNote(ctx, x, polY, polW, label, theme) {
  const fontSize = polW * 0.04;
  ctx.save();
  ctx.font = `400 ${fontSize}px ${HAND_FONT}`;
  const textW = ctx.measureText(label).width;
  // Rules.js（font-size: 0.8rem, icon: 0.95rem, gap: 0.22rem, padding: 0.3 0.55 0.3 0.62, 左帯 0.24rem）の比率に合わせる
  const iconSize = fontSize * (0.95 / 0.8);
  const bandW = fontSize * (0.24 / 0.8);
  const padL = fontSize * (0.62 / 0.8);
  const padR = fontSize * (0.55 / 0.8);
  const gap = fontSize * (0.22 / 0.8);
  const noteW = padL + iconSize + gap + textW + padR;
  const noteH = fontSize * 1.75;
  const radius = fontSize * 0.18;
  // ポラロイドの白枠上辺に下側 38% を重ね、盤面には被らない位置へ置く
  const y = polY - noteH * 0.62;

  ctx.translate(x, y);
  ctx.rotate((-1.2 * Math.PI) / 180);

  // くさび影
  ctx.save();
  ctx.translate(0, noteH);
  ctx.rotate((2 * Math.PI) / 180);
  ctx.translate(fontSize * 0.04, -noteH + fontSize * 0.03);
  ctx.fillStyle = theme.photoShadow;
  ctx.beginPath();
  ctx.roundRect(0, 0, noteW, noteH, radius);
  ctx.fill();
  ctx.restore();

  // 付箋本体（左帯をクリップ内に敷いてから外枠を描く）
  ctx.fillStyle = theme.noteBg;
  ctx.strokeStyle = theme.photoShadow;
  ctx.lineWidth = Math.max(2, polW * 0.004);
  ctx.beginPath();
  ctx.roundRect(0, 0, noteW, noteH, radius);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = theme.stickyTab;
  ctx.fillRect(0, 0, bandW, noteH);
  ctx.strokeStyle = theme.photoShadow;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = Math.max(1.5, polW * 0.003);
  ctx.beginPath();
  ctx.moveTo(bandW, 0);
  ctx.lineTo(bandW, noteH);
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(0, 0, noteW, noteH, radius);
  ctx.stroke();

  // Icon('help', { border: true }) と同じ白塗り＋濃縁の ? パス（viewBox 24×24）
  const helpPath = new Path2D(ICON_PATHS.help);
  const iconScale = iconSize / 24;
  ctx.save();
  ctx.translate(padL, (noteH - iconSize) / 2);
  ctx.scale(iconScale, iconScale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = theme.photoShadow;
  ctx.lineWidth = 2.6;
  ctx.stroke(helpPath);
  ctx.fillStyle = '#ffffff';
  ctx.fill(helpPath, 'evenodd');
  ctx.restore();

  // ラベル文字
  ctx.fillStyle = theme.photoShadow;
  ctx.font = `400 ${fontSize}px ${HAND_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, padL + iconSize + gap, noteH / 2 + fontSize * 0.04);
  ctx.restore();
}

/**
 * ポラロイド白枠（外周白縁＋不透明ソリッド影＋濃縁枠）。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} polX
 * @param {number} polY
 * @param {number} polW
 * @param {number} polH
 * @param {import('../shared/themes.js').PlayTheme} theme
 */
function drawPolaroidFrame(ctx, polX, polY, polW, polH, theme) {
  const rim = Math.max(3, polW * 0.0055);
  const shadowOff = polW * 0.022;

  ctx.save();
  // ソリッド影
  ctx.fillStyle = theme.photoShadow;
  ctx.fillRect(polX - rim + shadowOff, polY - rim + shadowOff, polW + rim * 2, polH + rim * 2);

  // 外周白縁
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(polX - rim, polY - rim, polW + rim * 2, polH + rim * 2);

  // 本体白＋濃縁
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = theme.photoShadow;
  ctx.lineWidth = Math.max(2.5, polW * 0.0045);
  ctx.fillRect(polX, polY, polW, polH);
  ctx.strokeRect(polX, polY, polW, polH);
  ctx.restore();
}

/**
 * 初期盤面（Sky → BoardBack → 初期セル層 → BoardFront）。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} bx
 * @param {number} by
 * @param {number} boardPx
 * @param {Spec} spec
 * @param {Puzzle} puzzle
 * @param {import('../shared/themes.js').PlayTheme} theme
 * @param {HTMLImageElement | null} skyImage
 */
function drawInitialBoard(ctx, bx, by, boardPx, spec, puzzle, theme, skyImage) {
  const size = spec.size;
  const viewSize = size * CELL_UNIT;
  const u = boardPx / viewSize;
  const cellPx = boardPx / size;
  const scale = size / 4;

  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, boardPx, boardPx);
  ctx.clip();

  // 1. Sky 背景（自己完結 SVG からの drawImage。未読込時のみグラデフォールバック）
  if (skyImage != null) {
    ctx.drawImage(skyImage, bx, by, boardPx, boardPx);
  } else {
    const skyGrad = ctx.createLinearGradient(0, by, 0, by + boardPx);
    for (let i = 0; i < SKY_BAND_STOPS.length; i++) {
      const [start, end] = SKY_BAND_STOPS[i];
      skyGrad.addColorStop(start / 100, theme.sky[i]);
      skyGrad.addColorStop(end / 100, theme.sky[i]);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(bx, by, boardPx, boardPx);
  }

  // 2. BoardBack（領域区切り線 → 色リンク）
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(u, u);

  if (spec.regionType !== 'none' && puzzle.regions != null) {
    const edges = regionEdges(size, puzzle.regions);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6.5 * scale;
    ctx.lineCap = 'square';
    ctx.beginPath();
    for (const e of edges) {
      ctx.moveTo(e.x1, e.y1);
      ctx.lineTo(e.x2, e.y2);
    }
    ctx.stroke();
  }

  for (const clue of puzzle.clues) {
    if (clue.kind !== 'color-diff' && clue.kind !== 'color-same') continue;
    const { d, strokeWidth, dash } = linkCurve(size, clue.idx1, clue.idx2);
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.setLineDash([dash, dash]);
    ctx.stroke(new Path2D(d));
    ctx.restore();
  }
  ctx.restore();

  // 3. 初期セル層（空きマス小丸／色マス、固定スート、同色数シール）
  const outerDotPath = new Path2D(CELL_DOT_OUTER_PATH);
  const innerDotPath = new Path2D(CELL_DOT_INNER_PATH);

  for (let idx = 0; idx < size * size; idx++) {
    const row = Math.floor(idx / size);
    const col = idx % size;
    const cellX = bx + col * cellPx;
    const cellY = by + row * cellPx;
    const cx = cellX + cellPx / 2;
    const cy = cellY + cellPx / 2;
    const val = puzzle.start[idx];
    const color = colorCellAt(puzzle.clues, idx);
    const sum = colorSumAt(puzzle.clues, idx);

    if (val === -1) {
      // 空きマス小丸（色マスは中心をスート色で塗り潰し）
      const dotScale = (cellPx * 0.23) / 36;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(dotScale, dotScale);
      ctx.fillStyle = '#ffffff';
      ctx.fill(outerDotPath);
      if (color != null) {
        ctx.fillStyle = color ? SUIT_COLOR_RED : SUIT_COLOR_BLACK;
        ctx.fill(innerDotPath);
      }
      ctx.restore();
    } else if (val > 0) {
      // 固定スート（濃ベタ・影なし、太め白縁＋細め濃縁）
      const shape = SUIT_SHAPES[val] ?? SUIT_SHAPES[1];
      const mainColor = SUIT_RED[val] === true ? SUIT_COLOR_RED : SUIT_COLOR_BLACK;
      const suitScale = (cellPx * 0.76) / 36;
      const path = new Path2D(shape.d);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(suitScale, suitScale);
      ctx.translate(-12, -12);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = theme.photoShadow;
      ctx.lineWidth = 8;
      ctx.stroke(path);
      ctx.fill(path);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6.2;
      ctx.stroke(path);
      ctx.fill(path);

      ctx.fillStyle = mainColor;
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 1.2;
      ctx.stroke(path);
      ctx.fill(path);
      ctx.restore();
    }

    if (sum != null) {
      // 同色数シール（空マスは小丸に半分重ね、スート上は中心から左上へ微ズレ）
      const onPiece = val > 0;
      const sx = cellX + cellPx * (onPiece ? 0.44 : 0.42);
      const sy = cellY + cellPx * (onPiece ? 0.43 : 0.41);
      const stickerScale = (cellPx * 0.22) / 24;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((-5 * Math.PI) / 180);
      ctx.scale(stickerScale, stickerScale);
      ctx.translate(-10, -10);

      // 影
      ctx.fillStyle = theme.noteShadow;
      ctx.beginPath();
      ctx.roundRect(1.5, 1.5, 20, 20, 2.6);
      ctx.fill();

      // 白地＋細枠
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = theme.photoShadow;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.roundRect(0, 0, 20, 20, 2.6);
      ctx.fill();
      ctx.stroke();

      // 数字
      ctx.fillStyle = theme.photoShadow;
      ctx.font = `400 18px ${HAND_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(sum), 10, 10.4);
      ctx.restore();
    }
  }

  ctx.restore();

  // 4. BoardFront（不等号・秘密和。DOM と同じくクリップ外で overflow: visible 扱い）
  const { ranks, sums } = secretEdgeLayout(size, puzzle.clues);
  if (ranks.length > 0 || sums.length > 0) {
    const chevronPath = new Path2D(CHEVRON_PATH);
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(u, u);

    for (const { x, y, deg } of ranks) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((deg * Math.PI) / 180);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6.8;
      ctx.stroke(chevronPath);
      ctx.strokeStyle = theme.photoShadow;
      ctx.lineWidth = 3.1;
      ctx.stroke(chevronPath);
      ctx.restore();
    }

    ctx.font = `400 24px ${HAND_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5.2;
    ctx.fillStyle = theme.photoShadow;
    for (const { x, y, sum } of sums) {
      const text = String(sum);
      ctx.strokeText(text, x, y + 0.5);
      ctx.fillText(text, x, y + 0.5);
    }
    ctx.restore();
  }
}

/**
 * ポラロイド下キャプション（StageTitle 準拠）。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} polX
 * @param {number} capTop
 * @param {number} polW
 * @param {number} polPad
 * @param {number} capH
 * @param {Pick<Stage, 'name' | 'subtitle'>} stage
 * @param {import('../shared/themes.js').PlayTheme} theme
 */
function drawCaption(ctx, polX, capTop, polW, polPad, capH, stage, theme) {
  const capY = capTop + capH * 0.56;
  const left = polX + polPad * 1.15;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${polW * 0.056}px ${HAND_FONT}`;
  ctx.fillStyle = theme.photoShadow;
  const label = stage.subtitle ? `${stage.name} ${stage.subtitle}` : stage.name;
  ctx.fillText(label, left, capY);
  ctx.restore();
}

/**
 * 5 芒星の頂点座標列を [x, y][] で生成する（OnAirStamp.js の starPoints と同一式）。
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 */
function starVertices(cx, cy, r) {
  const r2 = r * 0.5;
  /** @type {[number, number][]} */
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const rad = i % 2 === 0 ? r : r2;
    pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
  }
  return pts;
}

/**
 * 5 芒星パスを現在のパスへ積む。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {readonly [number, number][]} pts
 */
function tracePolygon(ctx, pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/**
 * クリア時の角丸 ON AIR スタンプ（OnAirStamp.js と同一 viewBox 120×50 基準）。
 * clean は二重枠＋かすれ切れ目付き二重縁の丸み星、assisted は一重枠＋破線外縁丸。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} w
 * @param {number} h
 * @param {ClearLevel} level
 * @param {string} date
 */
function drawOnAirStamp(ctx, cx, cy, w, h, level, date) {
  const clean = level === 'clean';
  const offW = Math.ceil(w * 2);
  const offH = Math.ceil(h * 2);
  const off = document.createElement('canvas');
  off.width = offW;
  off.height = offH;
  const sctx = off.getContext('2d');
  if (sctx == null) return;

  sctx.scale(offW / 120, offH / 50);
  sctx.strokeStyle = STAMP_COLOR;
  sctx.fillStyle = STAMP_COLOR;

  // 外枠
  sctx.lineWidth = 2.7;
  sctx.beginPath();
  sctx.roundRect(2.5, 2.5, 115, 45, 9);
  sctx.stroke();

  if (clean) {
    // 内枠
    sctx.lineWidth = 1.2;
    sctx.beginPath();
    sctx.roundRect(6.5, 6.5, 107, 37, 6);
    sctx.stroke();

    // 二重縁の丸み星（外縁の切れ目は星専用小キャンバスで destination-out 再現）
    const starCanvas = document.createElement('canvas');
    starCanvas.width = offW;
    starCanvas.height = offH;
    const stx = starCanvas.getContext('2d');
    if (stx != null) {
      const pts = starVertices(24.5, 25.8, 8.5);
      stx.scale(offW / 120, offH / 50);

      // 外縁（尖り）
      stx.fillStyle = STAMP_COLOR;
      stx.strokeStyle = STAMP_COLOR;
      stx.lineWidth = 7.4;
      stx.lineJoin = 'miter';
      stx.miterLimit = 6;
      tracePolygon(stx, pts);
      stx.stroke();
      stx.fill();

      // 内側の抜き＋3 方向のかすれ切れ目
      stx.globalCompositeOperation = 'destination-out';
      stx.fillStyle = '#000000';
      stx.strokeStyle = '#000000';
      stx.lineWidth = 5.0;
      stx.lineJoin = 'miter';
      stx.miterLimit = 6;
      tracePolygon(stx, pts);
      stx.stroke();
      stx.fill();

      stx.lineWidth = 1.1;
      stx.beginPath();
      for (const deg of STAR_CUT_ANGLES) {
        const a = (deg * Math.PI) / 180;
        stx.moveTo(24.5, 25.8);
        stx.lineTo(24.5 + 20 * Math.cos(a), 25.8 + 20 * Math.sin(a));
      }
      stx.stroke();

      // 内側本体（丸み星）
      stx.globalCompositeOperation = 'source-over';
      stx.fillStyle = STAMP_COLOR;
      stx.strokeStyle = STAMP_COLOR;
      stx.lineWidth = 2.0;
      stx.lineJoin = 'round';
      tracePolygon(stx, pts);
      stx.stroke();
      stx.fill();

      sctx.save();
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.drawImage(starCanvas, 0, 0);
      sctx.restore();
    }
  } else {
    // 破線外縁丸＋中丸
    sctx.save();
    sctx.lineWidth = 1.2;
    sctx.setLineDash([12, 1.2, 16, 1.1, 11, 1.2]);
    sctx.beginPath();
    sctx.arc(24, 25, 7.4, 0, Math.PI * 2);
    sctx.stroke();
    sctx.restore();

    sctx.beginPath();
    sctx.arc(24, 25, 5.6, 0, Math.PI * 2);
    sctx.fill();
  }

  // 破線区切り
  sctx.save();
  sctx.lineWidth = 1.1;
  sctx.setLineDash([2, 2]);
  sctx.beginPath();
  sctx.moveTo(42, 27);
  sctx.lineTo(106, 27);
  sctx.stroke();
  sctx.restore();

  // ON AIR + 日付
  sctx.textAlign = 'center';
  sctx.textBaseline = 'alphabetic';
  sctx.font = `600 17px ${PRINT_FONT}`;
  drawTrackedText(sctx, 'ON AIR', 74.5, 23.5, 1.8);
  sctx.font = `600 10px ${PRINT_FONT}`;
  drawTrackedText(sctx, date, 74.5, 38.5, 1.1);

  // メインキャンバスへ傾き・multiply で押印
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-8 * Math.PI) / 180);
  ctx.globalAlpha = 0.88;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(off, -w / 2, -h / 2, w, h);
  ctx.restore();
}

/**
 * letter-spacing 相当の字間を付けて中央揃え描画する（Safari を含めた一貫表示用）。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} cx
 * @param {number} y
 * @param {number} spacing
 */
function drawTrackedText(ctx, text, cx, y, spacing) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((acc, w) => acc + w, 0) + spacing * Math.max(0, chars.length - 1);
  let cursor = cx - total / 2;
  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + spacing;
  }
  ctx.restore();
}

/**
 * 字間（letter-spacing）付きの文字配列と総幅を計算する。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} spacing
 */
function measureTrackedChars(ctx, text, spacing) {
  const chars = [...text];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((acc, w) => acc + w, 0) + spacing * Math.max(0, chars.length - 1);
  return { chars, widths, total };
}

/**
 * 現在のフォントでの FIRE RADIO テキスト幅を TitleLogo と同じ 1em = 100 座標系へ換算する。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} size
 * @returns {number}
 */
function measureLogoTextWidth(ctx, size) {
  ctx.save();
  ctx.font = `600 ${size}px ${PRINT_FONT}`;
  const { total } = measureTrackedChars(ctx, 'FIRE RADIO', size * 0.1);
  ctx.restore();
  // TitleLogo.js の text-svg（padX=18×2 を含む実寸幅）と揃える
  return Math.round((total / size) * LOGO_METRICS.em + 36);
}

/**
 * FIRE RADIO ロゴ（右上・不透明）。
 * shared/logo-svg.js の背面楕円 SVG → Web フォント 2 色テキスト → 前面楕円＋4 スート SVG の 3 層で描く。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} rightX
 * @param {number} cy
 * @param {number} size
 * @param {{ back: HTMLImageElement, front: HTMLImageElement } | null} logoLayers
 * @param {number} textWidth
 * @param {string} [darkColor]
 */
function drawLogo(ctx, rightX, cy, size, logoLayers, textWidth, darkColor = LOGO_COLORS.dark) {
  const layout = logoLayout(textWidth);
  const s = size / LOGO_METRICS.em;
  const boxW = layout.width * s;
  const boxH = layout.height * s;
  const ox = rightX - boxW;
  const oy = cy - boxH / 2;
  const imgX = ox - layout.pad * s;
  const imgY = oy - layout.pad * s;
  const imgW = layout.viewWidth * s;
  const imgH = layout.viewHeight * s;

  // 1. 背面楕円 SVG
  if (logoLayers != null) {
    ctx.drawImage(logoLayers.back, imgX, imgY, imgW, imgH);
  }

  // 2. テキスト層（白縁を全文字分先に描き、その上に 2 色塗りを重ねて paint-order: stroke fill を再現）
  const spacing = size * 0.1;
  ctx.save();
  ctx.font = `600 ${size}px ${PRINT_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.22;
  ctx.strokeStyle = '#ffffff';

  const { chars, widths, total } = measureTrackedChars(ctx, 'FIRE RADIO', spacing);
  const textStartX = ox + (boxW - total) / 2;
  const textY = cy + size * 0.03;

  let cursor = textStartX;
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] !== ' ') ctx.strokeText(chars[i], cursor, textY);
    cursor += widths[i] + spacing;
  }

  cursor = textStartX;
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] !== ' ') {
      ctx.fillStyle = i < 4 ? LOGO_COLORS.red : darkColor;
      ctx.fillText(chars[i], cursor, textY);
    }
    cursor += widths[i] + spacing;
  }
  ctx.restore();

  // 3. 前面楕円（下半分クリップ）＋軌道上 4 スート SVG
  if (logoLayers != null) {
    ctx.drawImage(logoLayers.front, imgX, imgY, imgW, imgH);
  }
}

/**
 * クリア時の白マーカー下線付き TIME / BEST（ClearPad.js 準拠）。
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} size
 * @param {boolean} best
 * @param {string} timeText
 * @param {import('../shared/themes.js').PlayTheme} theme
 */
function drawTimeMarker(ctx, cx, cy, size, best, timeText, theme) {
  const label = best ? 'BEST' : 'TIME';
  const lblSize = size * 0.82;
  const valSize = size;

  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  ctx.font = `400 ${lblSize}px ${HAND_FONT}`;
  const wLbl = ctx.measureText(label).width;
  ctx.font = `400 ${valSize}px ${HAND_FONT}`;
  const wVal = ctx.measureText(timeText).width;

  const gap = size * 0.42;
  const padX = size * 0.36;
  const totalW = wLbl + gap + wVal + padX * 2;
  const startX = cx - totalW / 2;
  const baseline = cy + valSize * 0.32;

  // 白マーカー下線（下半分 55%〜100%）
  ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
  ctx.beginPath();
  ctx.roundRect(startX, cy + valSize * 0.04, totalW, valSize * 0.46, size * 0.14);
  ctx.fill();

  ctx.save();
  ctx.font = `400 ${lblSize}px ${HAND_FONT}`;
  if (best) {
    ctx.fillStyle = STAMP_COLOR;
  } else {
    ctx.fillStyle = theme.photoShadow;
    ctx.globalAlpha = 0.78;
  }
  ctx.fillText(label, startX + padX, baseline);
  ctx.restore();

  ctx.font = `400 ${valSize}px ${HAND_FONT}`;
  ctx.fillStyle = theme.photoShadow;
  ctx.fillText(timeText, startX + padX + wLbl + gap, baseline);
  ctx.restore();
}

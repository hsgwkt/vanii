import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { stageMap } from '../game/stages.js';
import { SKY_BAND_STOPS, themeFor, themeStyleFor, titleThemeStyle } from './themes.js';

/**
 * RGB (0-255) の相対輝度を返す。
 * @param {number} r
 * @param {number} g
 * @param {number} b
 */
function rgbLuminance(r, g, b) {
  const channels = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/**
 * 16 進カラー（#rrggbb）の対白コントラスト比を返す。
 * @param {string} hex
 */
function whiteContrastRatio(hex) {
  const n = parseInt(hex.slice(1), 16);
  const luminance = rgbLuminance((n >> 16) & 255, (n >> 8) & 255, n & 255);
  return 1.05 / (luminance + 0.05);
}

/**
 * 背景色 hex の上に白線 alpha を合成したときの実効コントラスト比を返す。
 * @param {string} hex
 * @param {number} alpha
 */
function whiteOverlayContrastRatio(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const baseLum = rgbLuminance(r, g, b);
  const lineLum = rgbLuminance(r * (1 - alpha) + 255 * alpha, g * (1 - alpha) + 255 * alpha, b * (1 - alpha) + 255 * alpha);
  return (lineLum + 0.05) / (baseLum + 0.05);
}

/**
 * RGB (0-255) を CIE Lab へ変換する（マーカー視認性の知覚色差チェック用）。
 * @param {number} r
 * @param {number} g
 * @param {number} b
 */
function rgbToLab(r, g, b) {
  const f = (/** @type {number} */ v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const R = f(r);
  const G = f(g);
  const B = f(b);
  const t = (/** @type {number} */ v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const X = t((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047);
  const Y = t(R * 0.2126 + G * 0.7152 + B * 0.0722);
  const Z = t((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}

/**
 * 背景色 hex の上に半透過マーカー rgb(r g b / a) を合成したときの知覚色差 ΔE を返す。
 * @param {string} hex
 * @param {string} markerRgb
 */
function markerDeltaE(hex, markerRgb) {
  const m = markerRgb.match(/^rgb\((\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\)$/);
  assert.ok(m != null, `invalid marker color: ${markerRgb}`);
  const n = parseInt(hex.slice(1), 16);
  const br = (n >> 16) & 255;
  const bg = (n >> 8) & 255;
  const bb = n & 255;
  const a = Number(m[4]);
  const baseLab = rgbToLab(br, bg, bb);
  const blendedLab = rgbToLab(br * (1 - a) + Number(m[1]) * a, bg * (1 - a) + Number(m[2]) * a, bb * (1 - a) + Number(m[3]) * a);
  return Math.hypot(baseLab[0] - blendedLab[0], baseLab[1] - blendedLab[1], baseLab[2] - blendedLab[2]);
}

describe('shared themes', () => {
  it('defines a theme for every area in stageMap with sufficient white contrast', () => {
    for (const area of Object.keys(stageMap.areas)) {
      const t = themeFor(area);
      assert.equal(t.sky.length, 5);
      assert.equal(t.bg.length, 3);
      for (const color of t.sky) {
        assert.match(color, /^#[0-9a-f]{6}$/i);
        assert.ok(whiteContrastRatio(color) >= 1.66, `${area} sky color ${color} contrast ratio below 1.66`);
        assert.ok(markerDeltaE(color, t.selectMarker) >= 34, `${area} selectMarker blends into ${color}`);
        assert.ok(markerDeltaE(color, t.guideMarker) >= 34, `${area} guideMarker blends into ${color}`);
        assert.ok(markerDeltaE(color, t.hintMarker) >= 40, `${area} hintMarker blends into ${color}`);
        assert.ok(markerDeltaE(color, t.conflictMarker) >= 25, `${area} conflictMarker blends into ${color}`);
      }
      const gridAlphaMatch = t.gridLine.match(/^rgb\(255 255 255 \/ ([\d.]+)\)$/);
      assert.ok(gridAlphaMatch != null, `${area} gridLine should be white rgb with alpha`);
      const gridCr = whiteOverlayContrastRatio(t.bg[0], Number(gridAlphaMatch[1]));
      assert.ok(gridCr >= 1.2 && gridCr <= 1.32, `${area} gridLine contrast on bg[0] out of range: ${gridCr.toFixed(2)}`);
      assert.ok(t.markerFill.length > 0);
      assert.ok(t.markerStroke.length > 0);
      assert.ok(t.markerStrokeLocked.length > 0);
      assert.ok(t.stickyBg.length > 0);
      assert.ok(t.stickyTab.length > 0);
      const style = themeStyleFor(area);
      assert.ok(style['--page-bg'].startsWith('linear-gradient('));
      assert.equal(style['--sky-mid'], t.sky[2]);
      assert.ok(style['--photo-shadow'].length > 0);
      assert.equal(style['--border'], t.photoShadow);
      assert.equal(style['--sticky-tab'], t.stickyTab);
      assert.match(t.photoShadow, /^#[0-9a-f]{6}$/i);
      assert.match(t.noteShadow, /^#[0-9a-f]{6}$/i);
      assert.match(t.guideShadow, /^#[0-9a-f]{6}$/i);
      assert.ok(style['--conflict-marker'].length > 0);
    }
  });

  it('defines bottom-weighted 5-band sky stops from 0% to 100%', () => {
    assert.equal(SKY_BAND_STOPS.length, 5);
    assert.equal(SKY_BAND_STOPS[0][0], 0);
    assert.equal(SKY_BAND_STOPS[4][1], 100);
    const firstWidth = SKY_BAND_STOPS[0][1] - SKY_BAND_STOPS[0][0];
    const lastWidth = SKY_BAND_STOPS[4][1] - SKY_BAND_STOPS[4][0];
    assert.ok(lastWidth > firstWidth);
  });

  it('uses distinct themes for tutorial, vanilla, and challenge', () => {
    assert.notEqual(themeFor('tutorial').photoShadow, themeFor('vanilla').photoShadow);
    assert.notEqual(themeFor('challenge').photoShadow, themeFor('vanilla').photoShadow);
    assert.notEqual(themeFor('tutorial').photoShadow, themeFor('challenge').photoShadow);
  });

  it('falls back to vanilla for unknown area', () => {
    assert.deepEqual(themeFor('unknown-area'), themeFor('vanilla'));
  });

  it('builds title theme CSS variables', () => {
    const style = titleThemeStyle();
    assert.ok(style['--page-bg'].startsWith('linear-gradient('));
    assert.equal(style['--sky-mid'], themeFor('tutorial').sky[2]);
    assert.equal(style['--grid-line'], themeFor('tutorial').gridLine);
    assert.equal(style['--border'], themeFor('tutorial').photoShadow);
    assert.equal(style['--photo-shadow'], themeFor('tutorial').photoShadow);
    assert.equal(style['--note-bg'], themeFor('tutorial').noteBg);
    assert.equal(style['--note-shadow'], themeFor('tutorial').noteShadow);
    assert.equal(style['--select'], themeFor('tutorial').select);
    assert.equal(style['--select-edge'], themeFor('tutorial').selectEdge);

    const challengeStyle = titleThemeStyle('challenge');
    assert.equal(challengeStyle['--sky-mid'], themeFor('challenge').sky[2]);
    assert.equal(challengeStyle['--grid-line'], themeFor('challenge').gridLine);
    assert.equal(challengeStyle['--border'], themeFor('challenge').photoShadow);
    assert.equal(challengeStyle['--photo-shadow'], themeFor('challenge').photoShadow);
    assert.equal(challengeStyle['--note-bg'], themeFor('challenge').noteBg);
    assert.equal(challengeStyle['--note-shadow'], themeFor('challenge').noteShadow);
    assert.equal(challengeStyle['--select'], themeFor('challenge').select);
    assert.equal(challengeStyle['--select-edge'], themeFor('challenge').selectEdge);
  });
});

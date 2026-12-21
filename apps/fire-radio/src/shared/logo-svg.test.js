import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  LOGO_COLORS,
  LOGO_METRICS,
  LOGO_ORBIT_SUITS,
  logoBackSvgMarkup,
  logoFrontSvgMarkup,
  logoLayout,
  logoSvgDataUrl,
} from './logo-svg.js';
import { SUIT_SHAPES } from './suit-shapes.js';

describe('shared logo-svg', () => {
  it('computes orbit and 4 suit positions scaled to text width', () => {
    const narrow = logoLayout(300);
    const wide = logoLayout(500);

    assert.equal(narrow.height, LOGO_METRICS.height);
    assert.ok(wide.width > narrow.width);
    assert.ok(wide.rx > narrow.rx);
    assert.equal(wide.ry, narrow.ry);
    assert.equal(wide.suits.length, LOGO_ORBIT_SUITS.length);
    for (const suit of wide.suits) {
      assert.ok(Number.isFinite(suit.x) && Number.isFinite(suit.y));
      assert.ok(suit.size > 0 && suit.haloWidth > 0);
    }
  });

  it('builds self-contained back SVG with ellipse only', () => {
    const svg = logoBackSvgMarkup();
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.includes('<ellipse '));
    assert.ok(svg.includes(`stroke="${LOGO_COLORS.dark}"`));
    assert.ok(!svg.includes('<clipPath'));
    assert.ok(!svg.includes('<path '));
  });

  it('builds self-contained front SVG with clipPath and all 4 suit paths', () => {
    const svg = logoFrontSvgMarkup();
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.includes('<clipPath id="logo-front-clip">'));
    assert.ok(svg.includes('<ellipse '));
    for (const { digit } of LOGO_ORBIT_SUITS) {
      assert.ok(svg.includes(`d="${SUIT_SHAPES[digit].d}"`));
    }
  });

  it('supports theme-linked darkColor override in back and front SVG', () => {
    const dark = '#5b3c58';
    const back = logoBackSvgMarkup(400, dark);
    const front = logoFrontSvgMarkup(400, dark);
    assert.ok(back.includes(`stroke="${dark}"`));
    assert.ok(front.includes(`stroke="${dark}"`));
    assert.ok(front.includes(`fill="${dark}"`));
    assert.ok(front.includes(`fill="${LOGO_COLORS.red}"`));
  });

  it('encodes SVG markup into a utf-8 data URL', () => {
    const svg = logoFrontSvgMarkup(420);
    const url = logoSvgDataUrl(svg);
    assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
    assert.equal(decodeURIComponent(url.slice('data:image/svg+xml;charset=utf-8,'.length)), svg);
  });
});

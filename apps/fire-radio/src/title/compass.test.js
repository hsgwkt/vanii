import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { extractCompassHeading, normalizeAngle, unwrapAngle } from './compass.js';

describe('compass math', () => {
  it('normalizes angles into [0, 360)', () => {
    assert.equal(normalizeAngle(0), 0);
    assert.equal(normalizeAngle(360), 0);
    assert.equal(normalizeAngle(-90), 270);
    assert.equal(normalizeAngle(450), 90);
  });

  it('extracts iPhone and iPad webkitCompassHeading with screen orientation and rejects invalid accuracy', () => {
    // natural = portrait (iPhone): 左回し増加 (+screenAngle)
    assert.equal(extractCompassHeading({ webkitCompassHeading: 90 }, { angle: 0, type: 'portrait-primary' }), 90);
    assert.equal(extractCompassHeading({ webkitCompassHeading: 270 }, { angle: 90, type: 'landscape-primary' }), 0);
    assert.equal(extractCompassHeading({ webkitCompassHeading: 180 }, { angle: 180, type: 'portrait-secondary' }), 0);
    assert.equal(extractCompassHeading({ webkitCompassHeading: 90 }, { angle: 270, type: 'landscape-secondary' }), 0);
    // natural = landscape (iPad): 右回し増加・portrait-primary=90 (+(90 - screenAngle))
    assert.equal(extractCompassHeading({ webkitCompassHeading: 0 }, { angle: 90, type: 'portrait-primary' }), 0);
    assert.equal(extractCompassHeading({ webkitCompassHeading: 270 }, { angle: 0, type: 'landscape-primary' }), 0);
    assert.equal(extractCompassHeading({ webkitCompassHeading: 180 }, { angle: 270, type: 'portrait-secondary' }), 0);
    assert.equal(extractCompassHeading({ webkitCompassHeading: 90 }, { angle: 180, type: 'landscape-secondary' }), 0);
    assert.equal(extractCompassHeading({ webkitCompassHeading: 45, webkitCompassAccuracy: 0 }, { angle: 0, type: 'portrait-primary' }), 45);
    assert.equal(
      extractCompassHeading({ webkitCompassHeading: 45, webkitCompassAccuracy: -1 }, { angle: 0, type: 'portrait-primary' }),
      null,
    );
  });

  it('extracts absolute alpha heading and ignores relative deviceorientation or missing orientation', () => {
    const portrait = { angle: 0, type: /** @type {const} */ ('portrait-primary') };
    const landscape = { angle: 90, type: /** @type {const} */ ('landscape-primary') };
    assert.equal(extractCompassHeading({ alpha: 270, absolute: true }, portrait), 90);
    assert.equal(extractCompassHeading({ alpha: 90, absolute: true }, landscape), 0);
    assert.equal(extractCompassHeading({ alpha: 180, absolute: false }, portrait), null);
    assert.equal(extractCompassHeading({ alpha: null, absolute: true }, portrait), null);
    assert.equal(extractCompassHeading({ alpha: 270, absolute: true }), null);
  });

  it('unwraps across 0/360 boundary via shortest path', () => {
    assert.equal(unwrapAngle(10, 350), -10);
    assert.equal(unwrapAngle(-10, 10), 10);
    assert.equal(unwrapAngle(-190, 0), -360);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readImageSize, readPngSize } from './meta.js';
import { makePng1x1 } from './fixtures.js';

describe('meta', () => {
  it('reads PNG size', () => {
    const png = Buffer.from(makePng1x1());
    assert.deepEqual(readPngSize(png), { width: 1, height: 1 });
    assert.deepEqual(readImageSize(png, '.png'), { width: 1, height: 1 });
  });
});

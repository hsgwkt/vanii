import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fnv1a32, hash01, mulberry32, random, setRngSeed } from './random.js';

describe('mulberry32', () => {
  it('matches the global generator for an int32 seed', () => {
    setRngSeed(1);
    const local = mulberry32(1);
    assert.equal(random(), 0.6270739405881613);
    assert.equal(local(), 0.6270739405881613);
    assert.equal(random(), local());
    assert.equal(random(), local());
  });
});

describe('hash01', () => {
  it('returns the fractional sine hash', () => {
    assert.equal(hash01(3), 0.6297021747086546);
  });
});

describe('fnv1a32', () => {
  it('hashes a stage key', () => {
    assert.equal(fnv1a32('tutorial-1'), 4699445);
  });
});

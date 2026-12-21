import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generatePuzzle } from '../engine/generate.js';
import { challengeCandidates, dailySeed, formatDailySeedDate, randomSpec } from './challenge.js';

const FEATURES = /** @type {const} */ (['knight', 'colorCell', 'colorDiff', 'colorSame', 'colorSum', 'secretRank', 'secretSum']);

describe('randomSpec', () => {
  it('keeps the pick for a known seed', () => {
    assert.deepEqual(randomSpec(4, 1), {
      size: 4,
      regionType: 'jigsaw',
      knight: false,
      colorCell: false,
      colorDiff: false,
      colorSame: true,
      colorSum: false,
      secretRank: false,
      secretSum: true,
      minCellCount: 0,
      minClueCount: 6,
    });
    assert.deepEqual(randomSpec(6, 20260417), {
      size: 6,
      regionType: 'normal',
      knight: true,
      colorCell: true,
      colorDiff: false,
      colorSame: false,
      colorSum: false,
      secretRank: false,
      secretSum: false,
      minCellCount: 0,
      minClueCount: 8,
    });
  });

  it('picks one region and two to three features from the candidate list', () => {
    for (const seed of [1, 2, 3, 10, 12345]) {
      for (const size of [4, 6]) {
        const spec = randomSpec(size, seed);
        assert.equal(spec.size, size);
        assert.ok(spec.regionType === 'normal' || spec.regionType === 'jigsaw' || spec.regionType === 'none');
        const count = FEATURES.filter((feature) => spec[feature]).length;
        assert.ok(count >= 2 && count <= 3, `${size}/${seed}: ${count}`);
        assert.equal(spec.knight, size === 6);
        assert.equal(spec.minCellCount, 0);
        assert.equal(spec.minClueCount, size === 4 ? 6 : 8);
      }
    }
  });

  it('picks one of the audited candidates', () => {
    for (const size of [4, 6]) {
      const candidates = challengeCandidates(size);
      for (const seed of [1, 2, 3, 10, 12345]) {
        const spec = randomSpec(size, seed);
        const matched = candidates.some((candidate) => {
          if (candidate[0] !== spec.regionType) return false;
          const features = new Set(candidate.slice(1));
          return FEATURES.every((feature) => features.has(feature) === Boolean(spec[feature]));
        });
        assert.ok(matched, `${size}/${seed} is not in challengeCandidates`);
      }
    }
  });

  it('generates a puzzle for both sizes', () => {
    for (const size of [4, 6]) {
      const spec = randomSpec(size, 1);
      const puzzle = generatePuzzle(spec, 1);
      assert.equal(puzzle.start.length, size * size);
      if (spec.regionType === 'none') {
        assert.equal(puzzle.regions, null);
      } else {
        assert.ok(puzzle.regions);
        assert.equal(puzzle.regions.length, size * size);
      }
    }
  });
});

describe('dailySeed', () => {
  it('returns a local YYYYMMDD number', () => {
    assert.equal(dailySeed(new Date(2026, 10, 17, 12)), 20261117);
    assert.equal(dailySeed(new Date(2026, 0, 1, 0)), 20260101);
  });
});

describe('formatDailySeedDate', () => {
  it('formats a valid YYYYMMDD seed as YYYY.MM.DD', () => {
    assert.equal(formatDailySeedDate(20261209), '2026.12.09');
    assert.equal(formatDailySeedDate(20260101), '2026.01.01');
    assert.equal(formatDailySeedDate(20240229), '2024.02.29');
  });

  it('returns null for non-date seeds', () => {
    assert.equal(formatDailySeedDate(20260229), null);
    assert.equal(formatDailySeedDate(20261301), null);
    assert.equal(formatDailySeedDate(12345), null);
    assert.equal(formatDailySeedDate(0), null);
  });
});

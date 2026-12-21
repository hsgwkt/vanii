import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clueSettled } from '../engine/clues/index.js';
import { getStage, stageList } from '../game/stages.js';
import { specAt } from '../game/start.js';
import { generatePuzzleForProfile, puzzleMatchesProfile } from './profile-generate.js';

/** @type {[keyof Spec, Clue['kind']][]} */
const clueRules = [
  ['colorCell', 'color-cell'],
  ['colorDiff', 'color-diff'],
  ['colorSame', 'color-same'],
  ['colorSum', 'color-sum'],
  ['secretRank', 'secret-rank'],
  ['secretSum', 'secret-sum'],
];

/**
 * 開始盤でまだ成り立っていない手がかりの種類。
 * @param {Spec} spec
 * @param {Puzzle} puzzle
 * @returns {Set<Clue['kind']>}
 */
function liveKinds(spec, puzzle) {
  return new Set(puzzle.clues.filter((clue) => !clueSettled(clue, spec.size, puzzle.start)).map((clue) => clue.kind));
}

/**
 * @param {Partial<Spec>} [patch]
 * @returns {Spec}
 */
function spec(patch = {}) {
  return {
    size: 4,
    regionType: 'normal',
    knight: false,
    colorCell: false,
    colorDiff: false,
    colorSame: false,
    colorSum: false,
    secretRank: false,
    secretSum: false,
    minCellCount: 0,
    minClueCount: 0,
    ...patch,
  };
}

/**
 * @param {Partial<StageProfile>} [patch]
 * @returns {StageProfile}
 */
function profile(patch = {}) {
  return {
    minTier: 1,
    maxTier: 2,
    minUsedClues: 0,
    maxAttempts: 20,
    keepLiveClues: false,
    ...patch,
  };
}

describe('generatePuzzleForProfile', () => {
  it('returns a puzzle that matches the profile', () => {
    const s = spec({ minCellCount: 10 });
    const p = profile();
    const puzzle = generatePuzzleForProfile(s, 1, p);
    assert.ok(puzzle);
    assert.equal(puzzleMatchesProfile(s, puzzle, p), true);
  });

  it('can require used clues', () => {
    const s = spec({ secretSum: true, minClueCount: 4 });
    const p = profile({ minUsedClues: 1, maxAttempts: 50 });
    const puzzle = generatePuzzleForProfile(s, 1, p);
    assert.ok(puzzle);
    assert.equal(puzzleMatchesProfile(s, puzzle, p), true);
  });

  it('returns null when the profile cannot be met', () => {
    const s = spec({ minCellCount: 10 });
    const p = profile({ minTier: 9, maxTier: 9, maxAttempts: 2 });
    assert.equal(generatePuzzleForProfile(s, 1, p), null);
  });
});

describe('catalogue profiles', () => {
  it('generates the hardest 6×6 combination for seeds that used to fail', () => {
    const stage = getStage('6-jigsaw-knight-secret-sum-3');
    for (const seed of [1444285493, 1533630197]) {
      const puzzle = generatePuzzleForProfile(stage.spec, seed, stage.profile);
      assert.ok(puzzle, `6-jigsaw-knight-secret-sum-3/${seed} did not generate`);
      assert.equal(puzzleMatchesProfile(stage.spec, puzzle, stage.profile), true);
    }
  });

  it('matches every stage for multiple seeds', () => {
    for (const stage of stageList) {
      for (const seed of [1, 2]) {
        const spec = specAt(stage, seed);
        const puzzle = generatePuzzleForProfile(spec, seed, stage.profile);
        assert.ok(puzzle, `${stage.key}/${seed} did not generate`);
        assert.ok(puzzle.clues.length >= spec.minClueCount, `${stage.key}/${seed} is below the clue floor`);
        assert.equal(puzzleMatchesProfile(spec, puzzle, stage.profile), true, `${stage.key}/${seed} missed the profile`);
        if (!stage.profile.keepLiveClues) continue;
        const live = liveKinds(spec, puzzle);
        for (const [flag, kind] of clueRules) {
          if (spec[flag]) assert.ok(live.has(kind), `${stage.key}/${seed} has no effective ${kind}`);
        }
      }
    }
  });

  it('keeps an effective clue of the kind on seeds that used to lose it', () => {
    /** @type {[string, number, Clue['kind']][]} */
    const cases = [
      ['4-normal-1', 2, 'color-cell'],
      ['4-color-link-2', 1, 'color-diff'],
    ];
    for (const [key, seed, kind] of cases) {
      const stage = getStage(key);
      const puzzle = generatePuzzleForProfile(stage.spec, seed, stage.profile);
      assert.ok(puzzle, `${key}/${seed} did not generate`);
      assert.ok(liveKinds(stage.spec, puzzle).has(kind), `${key}/${seed} has no effective ${kind}`);
    }
  });

  it('leaves 8 empty cells on B1', () => {
    const stage = getStage('4-normal-1');
    for (const seed of [1, 2]) {
      const puzzle = generatePuzzleForProfile(stage.spec, seed, stage.profile);
      assert.ok(puzzle, `4-normal-1/${seed} did not generate`);
      assert.equal(puzzle.start.filter((cell) => cell === -1).length, 8, `4-normal-1/${seed}`);
    }
  });
});

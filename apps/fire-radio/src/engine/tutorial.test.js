import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { analyzePuzzle, nextDeduction } from './deduce.js';
import { HINT_MAX_ASSUME_DEPTH, HINT_MAX_STEPS } from './hint.js';
import { getStage } from '../game/stages.js';
import { generatePuzzleForProfile } from '../play/profile-generate.js';

const tutorial = [
  { key: 'tutorial-1', blanks: 1 },
  { key: 'tutorial-2', blanks: 4 },
  { key: 'tutorial-3', blanks: 6 },
];

/**
 * @param {string} key
 * @param {number} seed
 * @returns {Puzzle}
 */
function generate(key, seed) {
  const stage = getStage(key);
  const puzzle = generatePuzzleForProfile(stage.spec, seed, stage.profile);
  assert.ok(puzzle, `${key}/${seed} did not generate`);
  return puzzle;
}

describe('tutorial', () => {
  for (const item of tutorial) {
    it(`generates ${item.key} as ${item.blanks} naked singles`, () => {
      const { spec } = getStage(item.key);
      for (const seed of [1, 2, 3]) {
        const puzzle = generate(item.key, seed);
        assert.equal(puzzle.start.filter((digit) => digit === -1).length, item.blanks, `${item.key}/${seed}`);
        assert.equal(puzzle.clues.length, 0, `${item.key}/${seed}`);
        const analysis = analyzePuzzle(spec.size, puzzle.regions, spec.knight, puzzle.start, puzzle.clues, {
          maxAssumeDepth: HINT_MAX_ASSUME_DEPTH,
          maxSteps: HINT_MAX_STEPS,
        });
        assert.equal(analysis.solved, true, `${item.key}/${seed}`);
        assert.equal(analysis.aborted, false, `${item.key}/${seed}`);
        for (const step of analysis.steps) {
          assert.equal(step.steps, 1, `${item.key}/${seed}`);
          assert.deepEqual(
            step.proof.map((proof) => proof.rule),
            ['naked-single'],
            `${item.key}/${seed}`,
          );
        }
      }
    });

    it(`deals a new ${item.key} board for a new seed and the same board for the same seed`, () => {
      assert.notDeepEqual(generate(item.key, 1).start, generate(item.key, 2).start);
      assert.deepEqual(generate(item.key, 1), generate(item.key, 1));
    });
  }

  it('offers a determined cell in the hint tutorial', () => {
    const stage = getStage('tutorial-2');
    const puzzle = generate('tutorial-2', 1);
    const deduction = nextDeduction(stage.spec.size, puzzle.regions, stage.spec.knight, puzzle.start, puzzle.clues);
    assert.notEqual(deduction, null);
  });
});

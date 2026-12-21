import { clueKinds, clueSettled } from '../engine/clues/index.js';
import { analyzePuzzle } from '../engine/deduce.js';
import { generatePuzzleParts } from '../engine/generate.js';
import { HINT_MAX_ASSUME_DEPTH, HINT_MAX_STEPS } from '../engine/hint.js';
import { classifyHintSupport } from './hint-support.js';

/**
 * @param {Spec} spec
 * @param {Puzzle} puzzle
 * @param {StageProfile} profile
 * @returns {boolean}
 */
export function puzzleMatchesProfile(spec, puzzle, profile) {
  if (puzzle.clues.length < spec.minClueCount) return false;
  if (profile.keepLiveClues && deadClueKinds(spec, puzzle).length > 0) return false;

  const analysis = analyzePuzzle(spec.size, puzzle.regions, spec.knight, puzzle.start, puzzle.clues, {
    maxAssumeDepth: HINT_MAX_ASSUME_DEPTH,
    maxSteps: HINT_MAX_STEPS,
  });
  if (!analysis.solved || analysis.aborted) return false;

  let tier = 0;
  /** @type {Set<number>} */
  const usedClues = new Set();

  for (const step of analysis.steps) {
    const classification = classifyHintSupport(step, { clues: puzzle.clues });
    if (!classification.supported) return false;
    // 交差・ペアが2段以上連鎖する手は1枠で完結しないため生成時に弾く（仮置き主因は除く）。
    if (classification.support === 'pattern' && classification.patternCount > 1) return false;
    tier = Math.max(tier, classification.tier);
    for (const clue of classification.usedClues) usedClues.add(clue);
  }

  return tier >= profile.minTier && tier <= profile.maxTier && usedClues.size >= profile.minUsedClues;
}

/**
 * プロファイルを満たすまで、シードを変えて生成する。プールは持たない。
 * @param {Spec} spec
 * @param {number} seed
 * @param {StageProfile} profile
 * @returns {Puzzle | null}
 */
export function generatePuzzleForProfile(spec, seed, profile) {
  const attempts = Math.max(1, profile.maxAttempts);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const attemptSeed = (seed + attempt * 0x9e3779b9) | 0;
    const parts = generatePuzzleParts(spec, attemptSeed);
    const puzzle = profile.keepLiveClues ? restoreLiveClues(spec, parts) : parts.puzzle;
    if (puzzleMatchesProfile(spec, puzzle, profile)) return puzzle;
  }
  return null;
}

/**
 * Spec の手がかりの種類のうち、開始盤でまだ成り立っていない手がかりが 1 つもないもの。
 * @param {Spec} spec
 * @param {Puzzle} puzzle
 * @returns {Clue['kind'][]}
 */
function deadClueKinds(spec, puzzle) {
  return clueKinds(spec).filter((kind) => !puzzle.clues.some((clue) => clue.kind === kind && !clueSettled(clue, spec.size, puzzle.start)));
}

/**
 * 欠けた種類ごとに、削った手がかりのうち開始盤でまだ成り立っていない最初の 1 つを戻す。
 * @param {Spec} spec
 * @param {{ puzzle: Puzzle, removedClues: Clue[] }} parts
 * @returns {Puzzle}
 */
function restoreLiveClues(spec, { puzzle, removedClues }) {
  const clues = puzzle.clues.slice();
  for (const kind of deadClueKinds(spec, puzzle)) {
    const spare = removedClues.find((clue) => clue.kind === kind && !clueSettled(clue, spec.size, puzzle.start));
    if (spare) clues.push(spare);
  }
  return { ...puzzle, clues };
}

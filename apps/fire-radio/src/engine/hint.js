import { nextDeduction } from './deduce.js';

export const HINT_MAX_STEPS = 10;
export const HINT_MAX_ASSUME_DEPTH = 1;

/**
 * 論理的に確定できる空きスートマスを 1 つ返す。確定空白は見ない。なければ null。
 * 深さは 1、証明ステップは 10 を既定にし、options で上書きできる。
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cells
 * @param {Clue[]} clues
 * @param {{ maxAssumeDepth?: number, maxSteps?: number }} [options]
 * @returns {Deduction | null}
 */
export function findHint(size, regions, knight, cells, clues, options = {}) {
  const maxAssumeDepth = options.maxAssumeDepth ?? HINT_MAX_ASSUME_DEPTH;
  const maxSteps = options.maxSteps ?? HINT_MAX_STEPS;
  const deduction = nextDeduction(size, regions, knight, cells, clues, { maxAssumeDepth });
  if (deduction == null || deduction.steps > maxSteps) return null;
  return deduction;
}

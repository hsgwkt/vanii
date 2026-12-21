import { createColorCellClues, checkColorCellClue } from './color-cell.js';
import { createColorDiffClues, checkColorDiffClue } from './color-diff.js';
import { createColorSameClues, checkColorSameClue } from './color-same.js';
import { createColorSumClues, checkColorSumClue } from './color-sum.js';
import { createSecretRankClues, checkSecretRankClue } from './secret-rank.js';
import { createSecretSumClues, checkSecretSumClue } from './secret-sum.js';
import { digitRankPatterns } from '../digit.js';
import { getGrid } from '../grid.js';

/**
 * @param {number} size
 * @param {number[]} cells
 * @param {number[]} ranks
 * @param {Spec} spec
 * @returns {Clue[]}
 */
export function createClues(size, cells, ranks, spec) {
  const clues = /** @type {Clue[]} */ ([]);
  if (spec.colorCell) clues.push(...createColorCellClues(size, cells));
  if (spec.colorDiff) clues.push(...createColorDiffClues(size, cells));
  if (spec.colorSame) clues.push(...createColorSameClues(size, cells));
  if (spec.colorSum) clues.push(...createColorSumClues(size, cells));
  if (spec.secretRank) clues.push(...createSecretRankClues(size, cells, ranks));
  if (spec.secretSum) clues.push(...createSecretSumClues(size, cells, ranks));
  return clues;
}

/**
 * Spec が出す手がかりの種類。ナイトと領域は手がかりではない。
 * @param {Spec} spec
 * @returns {Clue['kind'][]}
 */
export function clueKinds(spec) {
  /** @type {Clue['kind'][]} */
  const kinds = [];
  if (spec.colorCell) kinds.push('color-cell');
  if (spec.colorDiff) kinds.push('color-diff');
  if (spec.colorSame) kinds.push('color-same');
  if (spec.colorSum) kinds.push('color-sum');
  if (spec.secretRank) kinds.push('secret-rank');
  if (spec.secretSum) kinds.push('secret-sum');
  return kinds;
}

/**
 * 範囲を外れたマス。空なら、どの手がかりもまだ範囲内。
 * 不等号と秘密和は一つのパターン表を共有し、尽きたら既出の端点も足す。
 * @param {Clue[]} clues
 * @param {number} size
 * @param {number[]} cells
 * @returns {number[]}
 */
export function checkClues(clues, size, cells) {
  const rankPatterns = digitRankPatterns.slice();
  const mark = new Uint8Array(cells.length);
  /** @type {number[]} */
  const secretIdxs = [];

  for (let i = 0; i < clues.length; i++) {
    const clue = clues[i];
    if (clue.kind === 'secret-rank') {
      secretIdxs.push(clue.greater, clue.less);
    } else if (clue.kind === 'secret-sum') {
      secretIdxs.push(clue.idx1, clue.idx2);
    }
    const broken = checkClue(clue, size, cells, rankPatterns);
    for (let k = 0; k < broken.length; k++) mark[broken[k]] = 1;
  }
  if (secretIdxs.length > 0 && rankPatterns.length === 0) {
    for (let i = 0; i < secretIdxs.length; i++) mark[secretIdxs[i]] = 1;
  }

  /** @type {number[]} */
  const result = [];
  for (let i = 0; i < mark.length; i++) if (mark[i]) result.push(i);
  return result;
}

/**
 * 与えられた盤だけで、もう手がかりが成り立っている。
 * 不等号と秘密和はパターンを共有するので、ここでは外さない。
 * @param {Clue} clue
 * @param {number} size
 * @param {number[]} cells
 */
export function clueSettled(clue, size, cells) {
  if (clue.kind === 'secret-rank' || clue.kind === 'secret-sum') return false;
  if (checkClue(clue, size, cells).length > 0) return false;
  if (clue.kind === 'color-cell') return cells[clue.idx] > 0;
  if (clue.kind === 'color-diff' || clue.kind === 'color-same') return cells[clue.idx1] > 0 && cells[clue.idx2] > 0;
  if (cells[clue.idx] <= 0) return false;
  const around = getGrid(size).aroundCellIdxs[clue.idx];
  for (let i = 0; i < around.length; i++) {
    if (cells[around[i]] < 0) return false;
  }
  return true;
}

/**
 * @param {Clue} clue
 * @param {number} size
 * @param {number[]} cells
 * @param {number[][]} rankPatterns
 * @returns {number[]}
 */
export function checkClue(clue, size, cells, rankPatterns = digitRankPatterns.slice()) {
  switch (clue.kind) {
    case 'color-cell':
      return checkColorCellClue(clue, cells);
    case 'color-diff':
      return checkColorDiffClue(clue, cells);
    case 'color-same':
      return checkColorSameClue(clue, cells);
    case 'color-sum':
      return checkColorSumClue(clue, size, cells);
    case 'secret-rank':
      return checkSecretRankClue(clue, cells, rankPatterns);
    case 'secret-sum':
      return checkSecretSumClue(clue, cells, rankPatterns);
    default:
      throw new Error(`Unknown clue kind: ${clue}`);
  }
}

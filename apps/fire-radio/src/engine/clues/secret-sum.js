const dirs = [
  [0, 1],
  [1, 0],
];

/**
 * @param {number} size
 * @param {number[]} cells
 * @param {number[]} ranks
 */
export function createSecretSumClues(size, cells, ranks) {
  const clues = /** @type {SecretSumClue[]} */ ([]);

  for (let r1 = 0; r1 < size; r1++) {
    for (let c1 = 0; c1 < size; c1++) {
      const idx1 = r1 * size + c1;
      const digit1 = cells[idx1];
      if (digit1 <= 0) continue;

      const rank1 = ranks[digit1];

      for (const [dr, dc] of dirs) {
        const r2 = r1 + dr;
        const c2 = c1 + dc;
        if (r2 < 0 || size <= r2 || c2 < 0 || size <= c2) continue;

        const idx2 = r2 * size + c2;
        const digit2 = cells[idx2];
        if (digit2 <= 0) continue;

        clues.push({ kind: 'secret-sum', idx1, idx2, sum: rank1 + ranks[digit2] });
      }
    }
  }

  return clues;
}

/**
 * 未入力の端は、まだ置いていないスートの 1〜4。固定空白は手がかりの外で、入ったら両端。
 * 秘密数字の手がかりは rankPatterns を共有して狭める。
 * @param {SecretSumClue} clue
 * @param {number[]} cells
 * @param {number[][]} rankPatterns
 * @returns {number[]}
 */
export function checkSecretSumClue(clue, cells, rankPatterns) {
  const digit1 = cells[clue.idx1];
  const digit2 = cells[clue.idx2];
  if (rankPatterns.length === 0) return [clue.idx1, clue.idx2];
  if (digit1 === 0 || digit2 === 0) {
    rankPatterns.length = 0;
    return [clue.idx1, clue.idx2];
  }

  let i = 0;
  while (i < rankPatterns.length) {
    if (secretSumFits(rankPatterns[i], digit1, digit2, clue.sum)) i++;
    else rankPatterns.splice(i, 1);
  }
  return rankPatterns.length > 0 ? [] : [clue.idx1, clue.idx2];
}

/**
 * @param {number[]} rank
 * @param {number} digit1
 * @param {number} digit2
 * @param {number} sum
 */
function secretSumFits(rank, digit1, digit2, sum) {
  if (digit1 > 0 && digit2 > 0) return rank[digit1] + rank[digit2] === sum;
  if (digit1 < 0 && digit2 < 0) {
    for (let a = 1; a <= 4; a++) {
      for (let b = a + 1; b <= 4; b++) {
        if (rank[a] + rank[b] === sum) return true;
      }
    }
    return false;
  }

  const known = digit1 > 0 ? digit1 : digit2;
  const need = sum - rank[known];
  for (let other = 1; other <= 4; other++) {
    if (other !== known && rank[other] === need) return true;
  }
  return false;
}

const dirs = [
  [-1, 0],
  [0, -1],
  [0, 1],
  [1, 0],
];

/**
 * @param {number} size
 * @param {number[]} cells
 * @param {number[]} ranks
 */
export function createSecretRankClues(size, cells, ranks) {
  const clues = /** @type {SecretRankClue[]} */ ([]);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const digit = cells[idx];
      if (digit <= 0) continue;

      const rank = ranks[digit];

      for (const [dr, dc] of dirs) {
        const r2 = r + dr;
        const c2 = c + dc;
        if (r2 < 0 || size <= r2 || c2 < 0 || size <= c2) continue;

        const idx2 = r2 * size + c2;
        const digit2 = cells[idx2];
        if (digit2 <= 0) continue;

        const rank2 = ranks[digit2];
        if (rank2 >= rank) continue;

        clues.push({ kind: 'secret-rank', greater: idx, less: idx2 });
      }
    }
  }

  return clues;
}

/**
 * 未入力の端点は範囲に残す。固定空白は端点にしない。空白が入るか、パターンが尽きたら両端。
 * 秘密数字の手がかりは rankPatterns を共有して狭める。
 * @param {SecretRankClue} clue
 * @param {number[]} cells
 * @param {number[][]} rankPatterns
 * @returns {number[]}
 */
export function checkSecretRankClue(clue, cells, rankPatterns) {
  const greaterDigit = cells[clue.greater];
  const lessDigit = cells[clue.less];
  if (rankPatterns.length === 0) return [clue.greater, clue.less];
  if (greaterDigit === 0 || lessDigit === 0) {
    rankPatterns.length = 0;
    return [clue.greater, clue.less];
  }
  if (greaterDigit < 0 || lessDigit < 0) return [];
  if (greaterDigit === lessDigit) {
    rankPatterns.length = 0;
    return [clue.greater, clue.less];
  }

  let i = 0;
  while (i < rankPatterns.length) {
    if (rankPatterns[i][greaterDigit] > rankPatterns[i][lessDigit]) i++;
    else rankPatterns.splice(i, 1);
  }
  return rankPatterns.length > 0 ? [] : [clue.greater, clue.less];
}

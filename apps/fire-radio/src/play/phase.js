/**
 * 画面の局面を一つ返す。遷移の screenReady は含まない。
 * 失敗が先、未生成は tuning、結果閲覧は完成より先。
 *
 * @param {PlayGeneration} generation
 * @param {{ review: boolean, solved: boolean }} board
 * @returns {PlayPhase}
 */
export function playPhase(generation, board) {
  if (generation.kind === 'failed') return 'failed';
  if (generation.kind !== 'live') return 'tuning';
  if (board.review) return 'review';
  if (board.solved) return 'clear';
  return 'play';
}

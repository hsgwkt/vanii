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

/**
 * 盤面スロットに入れる枠の粗い区分。盤面の DOM を差し替えるときだけ変わる値で、
 * play → clear / review では 'board' のまま。スートの CSS random() の揺らぎを再抽選させないため、
 * 局面そのもの（playPhase）ではなくこちらを購読する。
 *
 * @param {boolean} screenReady
 * @param {PlayPhase} phase
 * @returns {'none' | 'tuning' | 'failed' | 'board'}
 */
export function boardViewOf(screenReady, phase) {
  if (!screenReady) return 'none';
  if (phase === 'failed') return 'failed';
  if (phase === 'tuning') return 'tuning';
  return 'board';
}

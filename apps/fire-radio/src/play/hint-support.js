/**
 * @typedef {{ supported: false }} RejectedHint
 * @typedef {{
 *   supported: true,
 *   root: 'naked-single' | 'hidden-single',
 *   support: HintPlan['support'],
 *   tier: number,
 *   usedClues: number[],
 *   patternStep: ProofStep | null,
 *   patternCount: number,
 *   blankStep: ProofStep | null,
 *   contradictionStep: ProofStep | null,
 * }} ExplainedHint
 */

/**
 * ヒント文を作る前に、証明を「説明可能な手筋」に分類する。
 * 文字列生成や候補走査をしないため、プロファイル生成の判定に使える。
 *
 * @param {Deduction} hint
 * @param {{ clues: Clue[] }} context
 * @returns {RejectedHint | ExplainedHint}
 */
export function classifyHintSupport(hint, context) {
  const root = hint.proof[hint.proof.length - 1]?.rule;
  if (root !== 'naked-single' && root !== 'hidden-single') {
    return unsupported();
  }

  /** @type {number[]} */
  const usedClues = [];
  /** @type {ProofStep | null} */
  let patternStep = null;
  let patternCount = 0;
  /** @type {ProofStep | null} */
  let blankStep = null;
  /** @type {ProofStep | null} */
  let contradictionStep = null;
  let clueSupport = false;
  let blankSupport = false;
  let assumptionSupport = hint.assumeDepth > 0;

  for (const step of hint.proof) {
    if (step.rule === 'naked-single' || step.rule === 'hidden-single') continue;
    if (step.rule === 'pointing' || step.rule === 'pair') {
      patternCount++;
      // 複数ある場合は pair を優先し、同種なら最終結論に近い最後を主因にする。
      if (patternStep == null || step.rule === 'pair' || patternStep.rule === 'pointing') {
        patternStep = step;
      }
      continue;
    }
    if (step.rule === 'clue-eliminate') {
      if (step.clue == null || context.clues[step.clue] == null) return unsupported();
      if (!usedClues.includes(step.clue)) usedClues.push(step.clue);
      clueSupport = true;
      continue;
    }
    if (step.rule === 'blank-quota') {
      blankSupport = true;
      if (blankStep == null) blankStep = step;
      continue;
    }
    if (step.rule === 'assume') {
      assumptionSupport = true;
      continue;
    }
    if (step.rule === 'contradiction') {
      contradictionStep = step;
      assumptionSupport = true;
      continue;
    }
    return unsupported();
  }

  // 複合根拠は、いちばん難しい手筋を主因として1つだけ説明する。
  /** @type {HintPlan['support'][]} */
  const supports = [];
  if (assumptionSupport) supports.push('assumption');
  if (patternStep != null) supports.push('pattern');
  if (clueSupport) supports.push('clue');
  if (blankSupport) supports.push('blank');
  const support = supports[0] ?? 'none';

  return {
    supported: true,
    root,
    support,
    tier: support === 'assumption' ? 4 : support === 'pattern' ? 3 : support === 'clue' ? 2 : 1,
    usedClues,
    patternStep,
    patternCount,
    blankStep,
    contradictionStep,
  };
}

/** @returns {RejectedHint} */
function unsupported() {
  return { supported: false };
}

import { candidates } from '../engine/board.js';
import { getGrid } from '../engine/grid.js';
import { buildHouses } from '../engine/houses.js';
import { classifyHintSupport } from './hint-support.js';
import { SUIT_GLYPH } from './suits.js';

/** 付箋文中で盤面の補助枠（角丸照準）を指すプレースホルダ文字。 */
export const AUX_MARKER = '⬚';

/** @type {Record<'row' | 'col' | 'region', string>} */
const HOUSE_LABEL = {
  row: '行',
  col: '列',
  region: '領域',
};

/** @type {Record<Clue['kind'], string>} */
const CLUE_LABEL = {
  'color-cell': '色マス',
  'color-diff': '異色リンク',
  'color-same': '同色リンク',
  'color-sum': '同色数',
  'secret-rank': '不等号',
  'secret-sum': '秘密和',
};

/**
 * @typedef {{
 *   size: number,
 *   regionType: RegionType,
 *   regions: number[] | null,
 *   knight: boolean,
 *   cells: number[],
 *   clues: Clue[],
 * }} HintPlanContext
 */

/**
 * 詳細な1行が作れないときの付箋文。計画が null のとき画面が使う。
 * @param {Deduction} hint
 * @returns {string}
 */
export function coarseHintText(hint) {
  if (hint.assumeDepth > 0) return '仮置きすると矛盾するため';
  const rules = new Set(hint.proof.map((step) => step.rule));
  if (rules.has('pointing') || rules.has('pair')) return '候補の集まり方で絞られる';
  if (rules.has('blank-quota')) return '空白数で絞られる';
  if (rules.has('clue-eliminate')) return '手がかりで絞られる';
  if (rules.has('hidden-single')) return '行・列・領域で絞られる';
  return '他に候補がない';
}

/**
 * ヒントの答えと、付箋1行に収まる短い理由・盤面の補助枠（最大3パターン）を作る。
 * 裸単騎・隠れ単騎に、空欄・手がかり1つ・交差/ペア1つ・仮置き1つまでを足す。
 *
 * @param {Deduction} hint
 * @param {HintPlanContext} context
 * @returns {HintPlan | null}
 */
export function buildHintPlan(hint, context) {
  const classified = classifyHintSupport(hint, context);
  if (!classified.supported) return null;
  const { root, support, usedClues, patternStep, contradictionStep, blankStep } = classified;

  const suit = SUIT_GLYPH[hint.digit];
  if (!suit) return null;

  const rootStep = hint.proof[hint.proof.length - 1] ?? null;
  const described = describeReason({ root, rootStep, support, usedClues, patternStep, contradictionStep, blankStep }, hint, context);
  if (described == null) return null;

  return {
    index: hint.index,
    digit: hint.digit,
    root,
    support,
    tier: /** @type {HintPlan['tier']} */ (classified.tier),
    text: described.text,
    auxCells: described.auxCells,
    usedClues,
  };
}

/**
 * @param {{
 *   root: 'naked-single' | 'hidden-single',
 *   rootStep: ProofStep | null,
 *   support: HintPlan['support'],
 *   usedClues: number[],
 *   patternStep: ProofStep | null,
 *   contradictionStep: ProofStep | null,
 *   blankStep: ProofStep | null,
 * }} classified
 * @param {Deduction} hint
 * @param {HintPlanContext} context
 * @returns {{ text: string, auxCells: number[] } | null}
 */
function describeReason(classified, hint, context) {
  const { root, rootStep, support, usedClues, patternStep, contradictionStep, blankStep } = classified;

  if (support === 'assumption') {
    return describeAssumption(contradictionStep, hint);
  }
  if (support === 'pattern') {
    if (patternStep == null) return null;
    return describePattern(patternStep);
  }
  if (support === 'clue') {
    const clue = usedClues[0] == null ? null : context.clues[usedClues[0]];
    if (clue == null) return null;
    const label = CLUE_LABEL[clue.kind];
    if (!label) return null;
    return { text: `${label}で絞られる`, auxCells: [] };
  }
  if (support === 'blank') {
    const house = sameHouseLabel(blankStep, hint.index, context);
    return { text: house ? `${house}の空白数で絞られる` : '空白数で絞られる', auxCells: [] };
  }

  if (root === 'naked-single') {
    if (knightHelpsNaked(hint, context)) return { text: 'ナイトで絞られる', auxCells: [] };
    if (colorCellHelpsNaked(hint, context)) return { text: '色マスで絞られる', auxCells: [] };
    const houses = nakedHousePrefix(hint, context);
    return { text: houses ? `${houses}を見ると他に候補がない` : '他に候補がない', auxCells: [] };
  }

  const house = hiddenHouse(rootStep, hint, context);
  if (house == null) return { text: '行・列・領域で絞られる', auxCells: [] };
  if (knightHelpsHidden(hint, house, context)) return { text: 'ナイトで絞られる', auxCells: [] };
  if (colorCellHelpsHidden(hint, house, context)) return { text: '色マスで絞られる', auxCells: [] };
  return { text: `${HOUSE_LABEL[house.house]}を見るとここだけ`, auxCells: [] };
}

/**
 * 裸単騎で他候補を消している最小の家の組み合わせ（行・列・領域）を文字列で返す。
 * 1つなら「行」、2つなら「行と列」、3つなら「行・列・領域」。家だけで決まらなければ null。
 *
 * @param {Deduction} hint
 * @param {HintPlanContext} context
 * @returns {string | null}
 */
function nakedHousePrefix(hint, context) {
  const { rowHouses, colHouses, regHouses } = buildHouses(context.size, context.regions);
  const grid = getGrid(context.size);
  const blankLimit = context.size - 4;

  const houseElimMask = (/** @type {number[]} */ cells) => {
    let mask = 0;
    let blanks = 0;
    for (const cell of cells) {
      if (cell === hint.index) continue;
      const value = context.cells[cell];
      if (value > 0) mask |= 1 << value;
      else if (value === 0) blanks++;
    }
    if (blankLimit > 0 && blanks >= blankLimit) mask |= 1;
    return mask;
  };

  /** @type {{ label: string, mask: number }[]} */
  const entries = [
    { label: HOUSE_LABEL.row, mask: houseElimMask(rowHouses[grid.rowOf[hint.index]]) },
    { label: HOUSE_LABEL.col, mask: houseElimMask(colHouses[grid.colOf[hint.index]]) },
  ];
  if (context.regions != null) {
    entries.push({ label: HOUSE_LABEL.region, mask: houseElimMask(regHouses[context.regions[hint.index]]) });
  }

  const needSuits = 0b11110 & ~(1 << hint.digit);
  const unionMask = entries.reduce((acc, item) => acc | item.mask, 0);
  const needed = blankLimit > 0 && (unionMask & 1) !== 0 ? needSuits | 1 : needSuits;
  if ((unionMask & needed) !== needed) return null;

  for (const item of entries) {
    if ((item.mask & needed) === needed) return item.label;
  }
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      if (((entries[i].mask | entries[j].mask) & needed) === needed) {
        return `${entries[i].label}と${entries[j].label}`;
      }
    }
  }
  return entries.map((item) => item.label).join('・');
}

/**
 * 隠れ単騎を成立させている家（種別と添字）を返す。
 * @param {ProofStep | null} rootStep
 * @param {Deduction} hint
 * @param {HintPlanContext} context
 * @returns {{ house: 'row' | 'col' | 'region', houseIndex: number } | null}
 */
function hiddenHouse(rootStep, hint, context) {
  if (rootStep?.house != null && rootStep.houseIndex != null) {
    return { house: rootStep.house, houseIndex: rootStep.houseIndex };
  }
  const { rowHouses, colHouses, regHouses } = buildHouses(context.size, context.regions);
  const grid = getGrid(context.size);
  const index = hint.index;
  const digit = hint.digit;

  const onlyHere = (/** @type {number[]} */ cells) => {
    for (const cell of cells) {
      if (cell === index || context.cells[cell] !== -1) continue;
      if (candidates(context.size, context.regions, context.knight, context.cells, context.clues, cell).includes(digit)) {
        return false;
      }
    }
    return true;
  };

  const rowIndex = grid.rowOf[index];
  if (onlyHere(rowHouses[rowIndex])) return { house: 'row', houseIndex: rowIndex };
  const colIndex = grid.colOf[index];
  if (onlyHere(colHouses[colIndex])) return { house: 'col', houseIndex: colIndex };
  if (context.regions) {
    const regionIndex = context.regions[index];
    if (onlyHere(regHouses[regionIndex])) return { house: 'region', houseIndex: regionIndex };
  }
  return null;
}

/**
 * @param {'row' | 'col' | 'region'} house
 * @param {number} houseIndex
 * @param {HintPlanContext} context
 * @returns {number[]}
 */
function houseCells(house, houseIndex, context) {
  const { rowHouses, colHouses, regHouses } = buildHouses(context.size, context.regions);
  if (house === 'row') return rowHouses[houseIndex] ?? [];
  if (house === 'col') return colHouses[houseIndex] ?? [];
  return regHouses[houseIndex] ?? [];
}

/**
 * 空白クォータのステップがヒント対象と同じ行・列・領域に掛かっているならその呼び名を返す。
 * @param {ProofStep | null} step
 * @param {number} index
 * @param {HintPlanContext} context
 * @returns {string | null}
 */
function sameHouseLabel(step, index, context) {
  if (step?.house == null || step.houseIndex == null) return null;
  const grid = getGrid(context.size);
  if (step.house === 'row' && grid.rowOf[index] === step.houseIndex) return HOUSE_LABEL.row;
  if (step.house === 'col' && grid.colOf[index] === step.houseIndex) return HOUSE_LABEL.col;
  if (step.house === 'region' && context.regions?.[index] === step.houseIndex) return HOUSE_LABEL.region;
  return null;
}

/**
 * 裸単騎で、ナイトの利きが対象マスの候補を実際に狭めているか。
 * @param {Deduction} hint
 * @param {HintPlanContext} context
 * @returns {boolean}
 */
function knightHelpsNaked(hint, context) {
  if (!context.knight) return false;
  const withKnight = candidates(context.size, context.regions, true, context.cells, context.clues, hint.index);
  const withoutKnight = candidates(context.size, context.regions, false, context.cells, context.clues, hint.index);
  return withKnight.includes(hint.digit) && withoutKnight.length > withKnight.length;
}

/**
 * 裸単騎で、色マスが対象マスの候補を実際に狭めているか。
 * @param {Deduction} hint
 * @param {HintPlanContext} context
 * @returns {boolean}
 */
function colorCellHelpsNaked(hint, context) {
  const hasOwnColorCell = context.clues.some((clue) => clue.kind === 'color-cell' && clue.idx === hint.index);
  if (!hasOwnColorCell) return false;
  const withoutColor = context.clues.filter((clue) => clue.kind !== 'color-cell');
  const withColor = candidates(context.size, context.regions, context.knight, context.cells, context.clues, hint.index);
  const plain = candidates(context.size, context.regions, context.knight, context.cells, withoutColor, hint.index);
  return withColor.includes(hint.digit) && plain.length > withColor.length;
}

/**
 * 隠れ単騎で、ナイトの利きが同じ家の他マスから対象スートを消しているか。
 * @param {Deduction} hint
 * @param {{ house: 'row' | 'col' | 'region', houseIndex: number }} found
 * @param {HintPlanContext} context
 * @returns {boolean}
 */
function knightHelpsHidden(hint, found, context) {
  if (!context.knight) return false;
  for (const cell of houseCells(found.house, found.houseIndex, context)) {
    if (cell === hint.index || context.cells[cell] !== -1) continue;
    const withKnight = candidates(context.size, context.regions, true, context.cells, context.clues, cell);
    if (withKnight.includes(hint.digit)) continue;
    const withoutKnight = candidates(context.size, context.regions, false, context.cells, context.clues, cell);
    if (withoutKnight.includes(hint.digit)) return true;
  }
  return false;
}

/**
 * 隠れ単騎で、色マスが同じ家の他マスから対象スートを消しているか。
 * @param {Deduction} hint
 * @param {{ house: 'row' | 'col' | 'region', houseIndex: number }} found
 * @param {HintPlanContext} context
 * @returns {boolean}
 */
function colorCellHelpsHidden(hint, found, context) {
  if (!context.clues.some((clue) => clue.kind === 'color-cell')) return false;
  const withoutColor = context.clues.filter((clue) => clue.kind !== 'color-cell');
  for (const cell of houseCells(found.house, found.houseIndex, context)) {
    if (cell === hint.index || context.cells[cell] !== -1) continue;
    const withColor = candidates(context.size, context.regions, context.knight, context.cells, context.clues, cell);
    if (withColor.includes(hint.digit)) continue;
    const plain = candidates(context.size, context.regions, context.knight, context.cells, withoutColor, cell);
    if (plain.includes(hint.digit)) return true;
  }
  return false;
}

/**
 * @param {ProofStep} step
 * @returns {{ text: string, auxCells: number[] } | null}
 */
function describePattern(step) {
  if (step.rule === 'pointing') {
    const suit = SUIT_GLYPH[step.digit ?? 0];
    const cells = step.cells;
    if (!suit || cells == null || cells.length === 0) return null;
    return {
      text: `${AUX_MARKER}のどれかに${suit}が入るため`,
      auxCells: cells.slice(),
    };
  }
  if (step.rule === 'pair') {
    if (step.cells == null || step.cells.length !== 2 || step.digits == null || step.digits.length !== 2) return null;
    const suits = step.digits.map((digit) => (digit === 0 ? '空白' : SUIT_GLYPH[digit]));
    if (suits.some((item) => !item)) return null;
    return {
      text: `${AUX_MARKER}2つが${suits[0]}と${suits[1]}で埋まるため`,
      auxCells: step.cells.slice(),
    };
  }
  return null;
}

/**
 * @param {ProofStep | null} step
 * @param {Deduction} hint
 * @returns {{ text: string, auxCells: number[] }}
 */
function describeAssumption(step, hint) {
  if (step == null) return { text: '仮置きすると矛盾するため', auxCells: [] };
  const assumed = step.digit === 0 ? '空白' : SUIT_GLYPH[step.digit ?? 0];
  if (!assumed || (step.index === hint.index && step.digit === hint.digit)) {
    return { text: '仮置きすると矛盾するため', auxCells: [] };
  }
  if (step.index === hint.index) {
    return { text: `${assumed}を仮置きすると矛盾するため`, auxCells: [] };
  }
  if (step.index != null) {
    return { text: `${AUX_MARKER}に${assumed}を仮置きすると矛盾するため`, auxCells: [step.index] };
  }
  return { text: '仮置きすると矛盾するため', auxCells: [] };
}

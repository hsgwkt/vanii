import { mapRange } from '../lib/array.js';

/**
 * パッドと盤の操作を、次の入力と選択にする。
 * 選択は解除条件を満たすまで残る。この関数が外すのは次だけである。
 * 同じスート、消す、秘密数字、マスの再押し。
 * マス選択中の、メモオフのスート。盤が変わらなくても外す。
 * マス選択中の消す。消す対象がなくても外す。
 * スート選択中かつメモオフでマスを押したあと、そのスートの配置数が規定数と等しい。規定数は盤の一辺。
 * 元に戻す。履歴が空でも外す。
 * ヒント・クリア・余白クリックは HintNote と Play が外す。
 * placed は盤への配置・消去・メモが実際に変わったときだけ真。秘密数字は含まない。
 *
 * @param {{ input: Input, selection: PlaySelection | null, memo: boolean, start: number[], size?: number }} state
 * @param {PlayGesture} gesture
 * @returns {{ input: Input, selection: PlaySelection | null, placed: boolean }}
 */
export function applyGesture(state, gesture) {
  // 元に戻す。履歴が空でも選択は外す。
  if (gesture.kind === 'undo') return { input: undoInput(state.input), selection: null, placed: false };
  if (gesture.kind === 'cell') return pressCell(state, gesture.index);
  if (gesture.kind === 'rank') return pressRank(state, gesture.rank);
  return pressTool(state, gesture.tool);
}

/**
 * 開始時の入力状態。開始盤のコピー、メモなし、秘密数字は 1〜4 がすべて残る。
 * @param {Puzzle} puzzle
 * @returns {Input}
 */
export function startInput(puzzle) {
  return {
    cells: puzzle.start.slice(),
    notes: mapRange(puzzle.start.length, () => [false, false, false, false]),
    secrets: mapRange(4, () => [true, true, true, true]),
    undos: [],
  };
}

/**
 * 変わらないときは同じ input を返す。
 * @param {Input} input
 * @param {number} index
 * @param {number} to
 * @returns {Input}
 */
export function putValue(input, index, to) {
  const from = input.cells[index] ?? -1;
  if (from === to) return input;
  const cells = input.cells.slice();
  cells[index] = to;
  return { ...input, cells, undos: [...input.undos, { kind: 'value', index, from, to }] };
}

/**
 * @param {Input} input
 * @param {number} index
 * @param {number} suit
 * @returns {Input}
 */
export function toggleNote(input, index, suit) {
  return {
    ...input,
    notes: flipNote(input.notes, index, suit),
    undos: [...input.undos, { kind: 'note', index, suit }],
  };
}

/**
 * 手メモがなければ同じ input を返す。
 * @param {Input} input
 * @param {number} index
 * @returns {Input}
 */
export function clearNotes(input, index) {
  const from = input.notes[index];
  if (from == null || !from.some(Boolean)) return input;
  return {
    ...input,
    notes: setNotes(input.notes, index, [false, false, false, false]),
    undos: [...input.undos, { kind: 'notes', index, from: from.slice() }],
  };
}

/**
 * @param {Input} input
 * @param {number} suit
 * @param {number} rank
 * @returns {Input}
 */
export function toggleSecret(input, suit, rank) {
  return {
    ...input,
    secrets: flipSecret(input.secrets, suit, rank),
    undos: [...input.undos, { kind: 'secret', suit, rank }],
  };
}

/**
 * 履歴がなければ同じ input を返す。
 * @param {Input} input
 * @returns {Input}
 */
export function undoInput(input) {
  const entry = input.undos[input.undos.length - 1];
  if (entry == null) return input;
  const undos = input.undos.slice(0, -1);
  if (entry.kind === 'value') {
    const cells = input.cells.slice();
    cells[entry.index] = entry.from;
    return { ...input, cells, undos };
  }
  if (entry.kind === 'note') return { ...input, notes: flipNote(input.notes, entry.index, entry.suit), undos };
  if (entry.kind === 'notes') return { ...input, notes: setNotes(input.notes, entry.index, entry.from), undos };
  return { ...input, secrets: flipSecret(input.secrets, entry.suit, entry.rank), undos };
}

/**
 * 置いたマスが完成盤と違うもののうち、現在の誤った値が最も早く置かれたマスの index を返す。
 * 履歴にない間違いのみの場合は盤面先頭（小さい index）を返す。間違いがなければ null。
 * @param {Input} input
 * @param {number[]} completed
 * @returns {number | null}
 */
export function firstWrongCell(input, completed) {
  /** @type {Set<number>} */
  const wrong = new Set();
  for (let i = 0; i < input.cells.length; i++) {
    if (input.cells[i] !== -1 && input.cells[i] !== completed[i]) wrong.add(i);
  }
  if (wrong.size === 0) return null;

  /** @type {Map<number, number>} */
  const placedAt = new Map();
  for (let t = input.undos.length - 1; t >= 0 && placedAt.size < wrong.size; t--) {
    const entry = input.undos[t];
    if (entry.kind === 'value' && wrong.has(entry.index) && !placedAt.has(entry.index)) {
      placedAt.set(entry.index, t);
    }
  }

  let bestIndex = -1;
  let bestStep = Infinity;
  for (const [index, step] of placedAt) {
    if (step < bestStep) {
      bestStep = step;
      bestIndex = index;
    }
  }
  if (bestIndex !== -1) return bestIndex;

  return wrong.values().next().value ?? null;
}

/**
 * @param {{ input: Input, selection: PlaySelection | null, memo: boolean, start: number[], size?: number }} state
 * @param {number} index
 * @returns {{ input: Input, selection: PlaySelection | null, placed: boolean }}
 */
function pressCell(state, index) {
  const { selection } = state;
  if (selection?.kind === 'suit') {
    const edited = editCell(state, selection.suit, index, selection);
    // メモオフで、押したあとの配置数が規定数と等しいときだけ外す。
    if (!state.memo && countSuit(edited.input.cells, selection.suit) === suitQuota(state)) {
      return { ...edited, selection: null };
    }
    return edited;
  }
  if (selection?.kind === 'erase') return editCell(state, 'erase', index, selection);
  // 同じマスの再押し。
  if (selection?.kind === 'cell' && selection.index === index) return { input: state.input, selection: null, placed: false };
  return { input: state.input, selection: { kind: 'cell', index }, placed: false };
}

/**
 * @param {{ input: Input, selection: PlaySelection | null, memo: boolean, start: number[] }} state
 * @param {PlayTool} tool
 * @returns {{ input: Input, selection: PlaySelection | null, placed: boolean }}
 */
function pressTool(state, tool) {
  const { input, selection, memo } = state;
  if (tool === 'erase') {
    // マス選択中の消す。消す対象がなくても外す。消すの再押しは選択だけ外す。
    if (selection?.kind === 'cell') return editCell(state, 'erase', selection.index, null);
    return { input, selection: selection?.kind === 'erase' ? null : { kind: 'erase' }, placed: false };
  }
  // マス選択中のスート。メモオフは盤が変わらなくても外し、メモオンは残す。
  if (selection?.kind === 'cell') return editCell(state, tool, selection.index, memo ? selection : null);
  if (selection?.kind === 'rank') return { input: toggleSecret(input, tool, selection.rank), selection, placed: false };
  // 同じスートの再押しは外す。別のスートは持ち替えで、解除ではない。
  const same = selection?.kind === 'suit' && selection.suit === tool;
  return { input, selection: same ? null : { kind: 'suit', suit: /** @type {PlaySuit} */ (tool) }, placed: false };
}

/**
 * @param {{ input: Input, selection: PlaySelection | null, memo: boolean, start: number[] }} state
 * @param {number} rank
 * @returns {{ input: Input, selection: PlaySelection | null, placed: boolean }}
 */
function pressRank(state, rank) {
  const { input, selection } = state;
  if (selection?.kind === 'suit') return { input: toggleSecret(input, selection.suit, rank), selection, placed: false };
  // 同じ秘密数字の再押しは外す。別の数字は持ち替えで、解除ではない。
  const same = selection?.kind === 'rank' && selection.rank === rank;
  return { input, selection: same ? null : { kind: 'rank', rank }, placed: false };
}

/**
 * @param {number[]} cells
 * @param {number} suit
 */
function countSuit(cells, suit) {
  let count = 0;
  for (const value of cells) if (value === suit) count += 1;
  return count;
}

/**
 * 規定数。ダイヤルの総数と同じで、盤の一辺。size が無ければマス数の平方根。
 * @param {{ start: number[], size?: number }} state
 */
function suitQuota(state) {
  return state.size ?? Math.round(Math.sqrt(state.start.length));
}

/**
 * @param {{ input: Input, memo: boolean, start: number[] }} state
 * @param {PlayTool} tool
 * @param {number} index
 * @param {PlaySelection | null} selection
 * @returns {{ input: Input, selection: PlaySelection | null, placed: boolean }}
 */
function editCell(state, tool, index, selection) {
  const next = writeCell(state.input, state.start, state.memo, tool, index);
  return { input: next, selection, placed: next !== state.input };
}

/**
 * 固定マスは同じ input を返す。
 * @param {Input} input
 * @param {number[]} start
 * @param {boolean} memo
 * @param {PlayTool} tool
 * @param {number} index
 * @returns {Input}
 */
function writeCell(input, start, memo, tool, index) {
  if (start[index] !== -1) return input;
  if (tool === 'erase') return memo ? clearNotes(input, index) : putValue(input, index, -1);
  if (memo) return input.cells[index] > 0 ? input : toggleNote(input, index, tool);
  return putValue(input, index, input.cells[index] === tool ? -1 : tool);
}

/**
 * @param {boolean[][]} notes
 * @param {number} index
 * @param {number} suit
 */
function flipNote(notes, index, suit) {
  return notes.map((row, i) => {
    if (i !== index) return row;
    const next = row.slice();
    next[suit - 1] = !next[suit - 1];
    return next;
  });
}

/**
 * @param {boolean[][]} notes
 * @param {number} index
 * @param {boolean[]} row
 */
function setNotes(notes, index, row) {
  return notes.map((current, i) => (i === index ? row.slice() : current));
}

/**
 * @param {boolean[][]} secrets
 * @param {number} suit
 * @param {number} rank
 */
function flipSecret(secrets, suit, rank) {
  return secrets.map((row, i) => {
    if (i !== suit - 1) return row;
    const next = row.slice();
    next[rank - 1] = !next[rank - 1];
    return next;
  });
}

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyGesture, clearNotes, firstWrongCell, putValue, startInput, toggleNote, toggleSecret, undoInput } from './input.js';

const completed = [1, 2, 0, 3];
const puzzle = /** @type {Puzzle} */ ({ regions: null, start: [1, -1, 0, -1], completed, clues: [] });

describe('input', () => {
  it('starts from the given cells with empty notes and all secret ranks', () => {
    const input = startInput(puzzle);
    assert.deepEqual(input.cells, [1, -1, 0, -1]);
    assert.notEqual(input.cells, puzzle.start);
    assert.equal(input.notes.length, 4);
    assert.equal(
      input.notes.every((row) => row.every((on) => !on)),
      true,
    );
    assert.deepEqual(input.secrets, [
      [true, true, true, true],
      [true, true, true, true],
      [true, true, true, true],
      [true, true, true, true],
    ]);
    assert.deepEqual(input.undos, []);
  });

  it('puts a value and undoes it', () => {
    const start = startInput(puzzle);
    const put = putValue(start, 1, 2);
    assert.deepEqual(put.cells, [1, 2, 0, -1]);
    assert.deepEqual(put.undos, [{ kind: 'value', index: 1, from: -1, to: 2 }]);
    assert.deepEqual(start.cells, [1, -1, 0, -1]);
    assert.equal(putValue(put, 1, 2), put);
    assert.deepEqual(undoInput(put).cells, [1, -1, 0, -1]);
  });

  it('toggles a note and undoes it, sharing untouched rows', () => {
    const start = startInput(puzzle);
    const noted = toggleNote(start, 1, 3);
    assert.deepEqual(noted.notes[1], [false, false, true, false]);
    assert.equal(noted.notes[0], start.notes[0]);
    assert.deepEqual(undoInput(noted).notes[1], [false, false, false, false]);
  });

  it('clears notes and restores them on undo, and ignores a cell without notes', () => {
    const start = startInput(puzzle);
    assert.equal(clearNotes(start, 1), start);
    const noted = toggleNote(toggleNote(start, 1, 1), 1, 4);
    const cleared = clearNotes(noted, 1);
    assert.deepEqual(cleared.notes[1], [false, false, false, false]);
    assert.deepEqual(undoInput(cleared).notes[1], [true, false, false, true]);
  });

  it('toggles a secret rank and undoes it', () => {
    const start = startInput(puzzle);
    const toggled = toggleSecret(start, 2, 3);
    assert.deepEqual(toggled.secrets[1], [true, true, false, true]);
    assert.deepEqual(undoInput(toggled).secrets[1], [true, true, true, true]);
  });

  it('undoes in reverse order and stops when empty', () => {
    const start = startInput(puzzle);
    const input = toggleNote(putValue(start, 3, 3), 1, 1);
    const once = undoInput(input);
    assert.deepEqual(once.cells, [1, -1, 0, 3]);
    assert.deepEqual(undoInput(once).cells, [1, -1, 0, -1]);
    assert.equal(undoInput(start), start);
  });
});

describe('applyGesture', () => {
  const start = Array(16).fill(-1);
  start[0] = 1;

  /**
   * @param {number[]} cells
   * @param {boolean[][] | null} [notes]
   */
  const session = (cells, notes = null) => {
    const input = startInput(/** @type {Puzzle} */ ({ start, completed: start, regions: null, clues: [] }));
    return notes == null ? { ...input, cells } : { ...input, cells, notes };
  };

  it('places, replaces, and clears a suit, and keeps the suit selected', () => {
    const base = session(start.slice());
    const placed = applyGesture({ input: base, selection: { kind: 'suit', suit: 1 }, memo: false, start }, { kind: 'cell', index: 1 });
    assert.equal(placed.input.cells[1], 1);
    assert.equal(placed.placed, true);
    assert.deepEqual(placed.selection, { kind: 'suit', suit: 1 });

    const replaced = applyGesture({ input: placed.input, selection: placed.selection, memo: false, start }, { kind: 'cell', index: 1 });
    assert.equal(replaced.input.cells[1], -1);
    assert.equal(replaced.placed, true);

    const again = applyGesture(
      {
        input: session(start.slice().map((value, index) => (index === 2 ? 2 : value))),
        selection: { kind: 'suit', suit: 3 },
        memo: false,
        start,
      },
      { kind: 'cell', index: 2 },
    );
    assert.equal(again.input.cells[2], 3);
  });

  it('leaves a fixed cell unchanged and keeps the suit selected', () => {
    const base = session(start.slice());
    const fixed = applyGesture({ input: base, selection: { kind: 'suit', suit: 2 }, memo: false, start }, { kind: 'cell', index: 0 });
    assert.equal(fixed.input, base);
    assert.equal(fixed.placed, false);
    assert.deepEqual(fixed.selection, { kind: 'suit', suit: 2 });
  });

  it('toggles a note on an empty cell and ignores a filled cell', () => {
    const cells = start.slice();
    cells[2] = 2;
    const base = session(cells);
    const noted = applyGesture({ input: base, selection: { kind: 'suit', suit: 1 }, memo: true, start }, { kind: 'cell', index: 1 });
    assert.deepEqual(noted.input.notes[1], [true, false, false, false]);
    assert.equal(noted.placed, true);
    assert.deepEqual(noted.selection, { kind: 'suit', suit: 1 });

    const filled = applyGesture({ input: base, selection: { kind: 'suit', suit: 1 }, memo: true, start }, { kind: 'cell', index: 2 });
    assert.equal(filled.input, base);
    assert.equal(filled.placed, false);
  });

  it('erases a placed suit, and erases notes only when memo is on and notes exist', () => {
    const cells = start.slice();
    cells[2] = 2;
    const base = session(cells);
    const erased = applyGesture({ input: base, selection: { kind: 'erase' }, memo: false, start }, { kind: 'cell', index: 2 });
    assert.equal(erased.input.cells[2], -1);
    assert.equal(erased.placed, true);
    assert.deepEqual(erased.selection, { kind: 'erase' });

    const noNotes = applyGesture({ input: base, selection: { kind: 'erase' }, memo: true, start }, { kind: 'cell', index: 1 });
    assert.equal(noNotes.input, base);
    assert.equal(noNotes.placed, false);

    const noted = toggleNote(base, 1, 1);
    const cleared = applyGesture({ input: noted, selection: { kind: 'erase' }, memo: true, start }, { kind: 'cell', index: 1 });
    assert.deepEqual(cleared.input.notes[1], [false, false, false, false]);
    assert.equal(cleared.placed, true);
  });

  it('selects a cell, switches cells, and clears the same cell', () => {
    const base = session(start.slice());
    const selected = applyGesture({ input: base, selection: null, memo: false, start }, { kind: 'cell', index: 1 });
    assert.equal(selected.input, base);
    assert.deepEqual(selected.selection, { kind: 'cell', index: 1 });

    const switched = applyGesture({ input: base, selection: selected.selection, memo: false, start }, { kind: 'cell', index: 3 });
    assert.deepEqual(switched.selection, { kind: 'cell', index: 3 });

    const cleared = applyGesture({ input: base, selection: switched.selection, memo: false, start }, { kind: 'cell', index: 3 });
    assert.equal(cleared.selection, null);
  });

  it('places from a selected cell and keeps that cell only while memo is on', () => {
    const base = session(start.slice());
    const cell = /** @type {PlaySelection} */ ({ kind: 'cell', index: 1 });
    const placed = applyGesture({ input: base, selection: cell, memo: false, start }, { kind: 'tool', tool: 2 });
    assert.equal(placed.input.cells[1], 2);
    assert.equal(placed.selection, null);
    assert.equal(placed.placed, true);

    const noted = applyGesture({ input: base, selection: cell, memo: true, start }, { kind: 'tool', tool: 2 });
    assert.deepEqual(noted.input.notes[1], [false, true, false, false]);
    assert.equal(noted.selection, cell);
  });

  it('clears the cell selection on erase even when the cell has nothing to erase', () => {
    const base = session(start.slice());
    const erased = applyGesture(
      { input: base, selection: { kind: 'cell', index: 1 }, memo: false, start },
      { kind: 'tool', tool: 'erase' },
    );
    assert.equal(erased.input, base);
    assert.equal(erased.selection, null);
    assert.equal(erased.placed, false);
  });

  it('toggles a tool or rank off when the same one is pressed again', () => {
    const base = session(start.slice());
    const suit = applyGesture({ input: base, selection: null, memo: false, start }, { kind: 'tool', tool: 1 });
    assert.deepEqual(suit.selection, { kind: 'suit', suit: 1 });
    const off = applyGesture({ input: base, selection: suit.selection, memo: false, start }, { kind: 'tool', tool: 1 });
    assert.equal(off.selection, null);
    assert.equal(off.input, base);

    const rank = applyGesture({ input: base, selection: null, memo: false, start }, { kind: 'rank', rank: 3 });
    assert.deepEqual(rank.selection, { kind: 'rank', rank: 3 });
    const rankOff = applyGesture({ input: base, selection: rank.selection, memo: false, start }, { kind: 'rank', rank: 3 });
    assert.equal(rankOff.selection, null);
  });

  it('toggles a secret from either side and does not count it as a placement', () => {
    const base = session(start.slice());
    const fromSuit = applyGesture({ input: base, selection: { kind: 'suit', suit: 2 }, memo: false, start }, { kind: 'rank', rank: 3 });
    assert.deepEqual(fromSuit.input.secrets[1], [true, true, false, true]);
    assert.equal(fromSuit.placed, false);
    assert.deepEqual(fromSuit.selection, { kind: 'suit', suit: 2 });

    const fromRank = applyGesture({ input: base, selection: { kind: 'rank', rank: 3 }, memo: false, start }, { kind: 'tool', tool: 2 });
    assert.deepEqual(fromRank.input.secrets[1], [true, true, false, true]);
    assert.equal(fromRank.placed, false);
    assert.deepEqual(fromRank.selection, { kind: 'rank', rank: 3 });
  });

  it('undoes the last edit and clears the selection, and leaves an empty history untouched', () => {
    const base = session(start.slice());
    const placed = applyGesture({ input: base, selection: { kind: 'suit', suit: 1 }, memo: false, start }, { kind: 'cell', index: 1 });
    const undone = applyGesture({ input: placed.input, selection: { kind: 'cell', index: 4 }, memo: false, start }, { kind: 'undo' });
    assert.equal(undone.input.cells[1], -1);
    assert.equal(undone.selection, null);
    assert.equal(undone.placed, false);

    const empty = applyGesture({ input: base, selection: { kind: 'erase' }, memo: false, start }, { kind: 'undo' });
    assert.equal(empty.input, base);
    assert.equal(empty.selection, null);
  });

  it('keeps the selection when the gesture is not a release', () => {
    const base = session(start.slice());

    const otherSuit = applyGesture({ input: base, selection: { kind: 'suit', suit: 1 }, memo: false, start }, { kind: 'tool', tool: 3 });
    assert.equal(otherSuit.input, base);
    assert.deepEqual(otherSuit.selection, { kind: 'suit', suit: 3 });

    const toErase = applyGesture(
      { input: base, selection: { kind: 'suit', suit: 1 }, memo: false, start },
      { kind: 'tool', tool: 'erase' },
    );
    assert.equal(toErase.input, base);
    assert.deepEqual(toErase.selection, { kind: 'erase' });

    const fixedErase = applyGesture({ input: base, selection: { kind: 'erase' }, memo: false, start }, { kind: 'cell', index: 0 });
    assert.equal(fixedErase.input, base);
    assert.deepEqual(fixedErase.selection, { kind: 'erase' });

    const fromRank = applyGesture({ input: base, selection: { kind: 'rank', rank: 2 }, memo: false, start }, { kind: 'cell', index: 1 });
    assert.equal(fromRank.input, base);
    assert.deepEqual(fromRank.selection, { kind: 'cell', index: 1 });

    const toRank = applyGesture({ input: base, selection: { kind: 'cell', index: 1 }, memo: true, start }, { kind: 'rank', rank: 2 });
    assert.equal(toRank.input, base);
    assert.deepEqual(toRank.selection, { kind: 'rank', rank: 2 });

    const cells = start.slice();
    cells[2] = 2;
    const filled = session(cells);
    const kept = applyGesture({ input: filled, selection: { kind: 'cell', index: 2 }, memo: true, start }, { kind: 'tool', tool: 1 });
    assert.equal(kept.input, filled);
    assert.deepEqual(kept.selection, { kind: 'cell', index: 2 });
  });

  it('releases a cell selection on a memo-off suit or an erase even when the board does not change', () => {
    const base = session(start.slice());
    const fixed = applyGesture({ input: base, selection: { kind: 'cell', index: 0 }, memo: false, start }, { kind: 'tool', tool: 2 });
    assert.equal(fixed.input, base);
    assert.equal(fixed.selection, null);
    assert.equal(fixed.placed, false);

    const emptyErase = applyGesture(
      { input: base, selection: { kind: 'cell', index: 1 }, memo: true, start },
      { kind: 'tool', tool: 'erase' },
    );
    assert.equal(emptyErase.input, base);
    assert.equal(emptyErase.selection, null);

    const noted = toggleNote(base, 1, 1);
    const cleared = applyGesture(
      { input: noted, selection: { kind: 'cell', index: 1 }, memo: true, start },
      { kind: 'tool', tool: 'erase' },
    );
    assert.deepEqual(cleared.input.notes[1], [false, false, false, false]);
    assert.equal(cleared.selection, null);
    assert.equal(cleared.placed, true);
  });

  it('releases a suit selection when the placed count equals the quota', () => {
    const cells = start.slice();
    cells[1] = 1;
    cells[2] = 1;
    const base = session(cells);
    const filled = applyGesture(
      { input: base, selection: { kind: 'suit', suit: 1 }, memo: false, start, size: 4 },
      { kind: 'cell', index: 3 },
    );
    assert.equal(filled.input.cells[3], 1);
    assert.equal(filled.selection, null);
    assert.equal(filled.placed, true);

    const replacedCells = start.slice();
    replacedCells[1] = 1;
    replacedCells[2] = 1;
    replacedCells[3] = 2;
    const replaced = applyGesture(
      { input: session(replacedCells), selection: { kind: 'suit', suit: 1 }, memo: false, start, size: 4 },
      { kind: 'cell', index: 3 },
    );
    assert.equal(replaced.input.cells[3], 1);
    assert.equal(replaced.selection, null);

    const short = applyGesture(
      { input: session(start.slice()), selection: { kind: 'suit', suit: 1 }, memo: false, start, size: 4 },
      { kind: 'cell', index: 1 },
    );
    assert.equal(short.input.cells[1], 1);
    assert.deepEqual(short.selection, { kind: 'suit', suit: 1 });

    const full = start.slice();
    full[1] = 1;
    full[2] = 1;
    full[3] = 1;
    const extra = applyGesture(
      { input: session(full), selection: { kind: 'suit', suit: 1 }, memo: false, start, size: 4 },
      { kind: 'cell', index: 4 },
    );
    assert.equal(extra.input.cells[4], 1);
    assert.deepEqual(extra.selection, { kind: 'suit', suit: 1 });

    const removed = applyGesture(
      { input: session(full), selection: { kind: 'suit', suit: 1 }, memo: false, start, size: 4 },
      { kind: 'cell', index: 1 },
    );
    assert.equal(removed.input.cells[1], -1);
    assert.deepEqual(removed.selection, { kind: 'suit', suit: 1 });

    const five = full.slice();
    five[4] = 1;
    const down = applyGesture(
      { input: session(five), selection: { kind: 'suit', suit: 1 }, memo: false, start, size: 4 },
      { kind: 'cell', index: 4 },
    );
    assert.equal(down.input.cells[4], -1);
    assert.equal(down.selection, null);

    const noted = applyGesture(
      { input: session(full), selection: { kind: 'suit', suit: 1 }, memo: true, start, size: 4 },
      { kind: 'cell', index: 4 },
    );
    assert.deepEqual(noted.input.notes[4], [true, false, false, false]);
    assert.equal(noted.input.cells[4], -1);
    assert.deepEqual(noted.selection, { kind: 'suit', suit: 1 });

    const fixed = applyGesture(
      { input: session(full), selection: { kind: 'suit', suit: 1 }, memo: false, start, size: 4 },
      { kind: 'cell', index: 0 },
    );
    assert.equal(fixed.placed, false);
    assert.equal(fixed.selection, null);
  });
});

describe('firstWrongCell', () => {
  it('returns null when every filled cell matches the completed board', () => {
    const start = startInput(puzzle);
    assert.equal(firstWrongCell(start, completed), null);
    assert.equal(firstWrongCell(putValue(start, 1, 2), completed), null);
  });

  it('picks the earliest placed wrong cell from undo history', () => {
    const start = startInput(puzzle);
    // 先に index 3 を間違い、あとから index 1 を間違う
    const next = putValue(putValue(start, 3, 1), 1, 4);
    assert.equal(firstWrongCell(next, completed), 3);
  });

  it('uses the latest placement of each wrong cell after erase and re-entry', () => {
    const start = startInput(puzzle);
    // index 3 を間違えて消した後、index 1 を間違い、再び index 3 を間違う → 最も早い残存間違いは index 1
    let current = putValue(start, 3, 1);
    current = putValue(current, 3, -1);
    current = putValue(current, 1, 4);
    current = putValue(current, 3, 2);
    assert.equal(firstWrongCell(current, completed), 1);
  });

  it('falls back to the smallest wrong index when history has no record', () => {
    const input = { ...startInput(puzzle), cells: [1, 4, 0, 2], undos: [] };
    assert.equal(firstWrongCell(input, completed), 1);
  });
});

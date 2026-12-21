import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { startInput } from '../game/input.js';
import { boardGuides, padGuides, relatedCells } from './state.js';

/** @type {Spec} */
const spec4 = {
  size: 4,
  regionType: 'normal',
  knight: false,
  colorCell: false,
  colorDiff: false,
  colorSame: false,
  colorSum: false,
  secretRank: false,
  secretSum: false,
  minCellCount: 0,
  minClueCount: 0,
};

/** @type {Puzzle} */
const puzzle4 = {
  regions: [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3],
  start: [1, -1, -1, -1, -1, 4, -1, -1, -1, -1, -1, 2, -1, -1, -1, -1],
  completed: [1, 2, 3, 4, 3, 4, 1, 2, 4, 3, 1, 2, 2, 1, 4, 3],
  clues: [
    { kind: 'color-cell', idx: 3, red: false },
    { kind: 'color-sum', idx: 4, sum: 2 },
  ],
};

function makeInput() {
  const base = startInput(puzzle4);
  base.cells[2] = 2; // 手置き ♥
  base.cells[15] = 1; // 手置き ♠
  base.notes[1] = [false, false, true, true]; // メモあり空きマス
  return base;
}

describe('relatedCells', () => {
  it('スート選択中は同スートの全マスを返す', () => {
    const input = makeInput();
    assert.deepEqual(relatedCells(spec4, puzzle4, input, { kind: 'suit', suit: 1 }, 'normal'), [0, 15]);
    assert.deepEqual(relatedCells(spec4, puzzle4, input, { kind: 'suit', suit: 2 }, 'normal'), [2, 11]);
  });

  it('スート入りマス選択中は自身を除く同スートを返す', () => {
    const input = makeInput();
    assert.deepEqual(relatedCells(spec4, puzzle4, input, { kind: 'cell', index: 0 }, 'normal'), [15]);
    assert.deepEqual(relatedCells(spec4, puzzle4, input, { kind: 'cell', index: 2 }, 'normal'), [11]);
  });

  it('空きマス選択中は同行・同列・同領域のスート入りマスを返す', () => {
    const input = makeInput();
    // index 1 (row 0, col 1, reg 0): row 0 -> 0, 2 / col 1 -> 5 / reg 0 -> 0, 5
    assert.deepEqual(relatedCells(spec4, puzzle4, input, { kind: 'cell', index: 1 }, 'normal'), [0, 2, 5]);
  });

  it('サポート最小のときは空配列を返す', () => {
    const input = makeInput();
    assert.deepEqual(relatedCells(spec4, puzzle4, input, { kind: 'suit', suit: 1 }, 'min'), []);
    assert.deepEqual(relatedCells(spec4, puzzle4, input, { kind: 'cell', index: 1 }, 'min'), []);
  });
});

describe('boardGuides', () => {
  it('スート選択中はメモ ON/OFF どちらも空きマスに絞り、印の種類を返す', () => {
    const input = makeInput();
    const off = boardGuides(spec4, puzzle4, input, { kind: 'suit', suit: 3 }, false, 'normal');
    const on = boardGuides(spec4, puzzle4, input, { kind: 'suit', suit: 3 }, true, 'normal');
    assert.deepEqual(on, off);
    assert.deepEqual(
      off.find((g) => g.index === 1),
      { index: 1, kind: 'dot' },
    );
    assert.deepEqual(
      off.find((g) => g.index === 3),
      { index: 3, kind: 'mark' },
    );
    assert.deepEqual(
      off.find((g) => g.index === 4),
      { index: 4, kind: 'mark' },
    );
    // 手置きスートや固定スートは含まない
    assert.equal(
      off.some((g) => g.index === 0 || g.index === 2 || g.index === 15),
      false,
    );
  });

  it('消す選択中（メモ OFF）は手置きスートのみ piece で返す', () => {
    const input = makeInput();
    assert.deepEqual(boardGuides(spec4, puzzle4, input, { kind: 'erase' }, false, 'normal'), [
      { index: 2, kind: 'piece' },
      { index: 15, kind: 'piece' },
    ]);
  });

  it('消す選択中（メモ ON）はメモあり空きマスを空きマス種別で返す', () => {
    const input = makeInput();
    input.notes[4] = [true, false, false, false]; // 同色数付き空きマスにメモ
    assert.deepEqual(boardGuides(spec4, puzzle4, input, { kind: 'erase' }, true, 'normal'), [
      { index: 1, kind: 'dot' },
      { index: 4, kind: 'mark' },
    ]);
  });
});

describe('padGuides', () => {
  it('スート選択中は秘密数字ボタンのみガイド対象になる', () => {
    const input = makeInput();
    assert.deepEqual(padGuides(spec4, puzzle4, input, { kind: 'suit', suit: 2 }, false, 'normal'), {
      suits: [false, false, false, false, false],
      erase: false,
      ranks: true,
    });
  });

  it('秘密数字選択中は全スートボタンがガイド対象になる', () => {
    const input = makeInput();
    assert.deepEqual(padGuides(spec4, puzzle4, input, { kind: 'rank', rank: 2 }, false, 'normal'), {
      suits: [false, true, true, true, true],
      erase: false,
      ranks: false,
    });
  });

  it('固定マス選択中はどれもガイド対象にならない', () => {
    const input = makeInput();
    assert.deepEqual(padGuides(spec4, puzzle4, input, { kind: 'cell', index: 0 }, false, 'normal'), {
      suits: [false, false, false, false, false],
      erase: false,
      ranks: false,
    });
  });

  it('手置きスート選択中はメモ OFF ならスートと消す、メモ ON ならガイドなし', () => {
    const input = makeInput();
    assert.deepEqual(padGuides(spec4, puzzle4, input, { kind: 'cell', index: 2 }, false, 'normal'), {
      suits: [false, true, true, true, true],
      erase: true,
      ranks: false,
    });
    assert.deepEqual(padGuides(spec4, puzzle4, input, { kind: 'cell', index: 2 }, true, 'normal'), {
      suits: [false, false, false, false, false],
      erase: false,
      ranks: false,
    });
  });

  it('メモあり空きマス選択中はメモ ON なら消すもガイド、メモ OFF ならスートのみガイド', () => {
    const input = makeInput();
    assert.deepEqual(padGuides(spec4, puzzle4, input, { kind: 'cell', index: 1 }, false, 'normal'), {
      suits: [false, true, true, true, true],
      erase: false,
      ranks: false,
    });
    assert.deepEqual(padGuides(spec4, puzzle4, input, { kind: 'cell', index: 1 }, true, 'normal'), {
      suits: [false, true, true, true, true],
      erase: true,
      ranks: false,
    });
  });

  it('メモなし空きマス選択中はスートのみガイド', () => {
    const input = makeInput();
    assert.deepEqual(padGuides(spec4, puzzle4, input, { kind: 'cell', index: 6 }, true, 'normal'), {
      suits: [false, true, true, true, true],
      erase: false,
      ranks: false,
    });
  });
});

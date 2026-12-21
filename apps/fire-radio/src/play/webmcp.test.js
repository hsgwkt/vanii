import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { startInput } from '../game/input.js';
import { buildBoardSnapshot, createFireRadioTools, registerFireRadioTools, rulesFor } from './webmcp.js';

/**
 * @param {Partial<Spec>} [patch]
 * @returns {Spec}
 */
function baseSpec(patch = {}) {
  return {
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
    ...patch,
  };
}

/** @param {Spec} spec */
function stageFor(spec) {
  return /** @type {Stage} */ ({
    key: 'test-stage',
    name: 'テスト面',
    subtitle: 'WebMCP の確認',
    area: 'tutorial',
    spec,
    profile: { minTier: 1, maxTier: 1, minUsedClues: 0, maxAttempts: 1, keepLiveClues: false },
    unlock: [],
  });
}

const REGIONS4 = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3];
const COMPLETE4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3];
const START4 = [1, -1, -1, -1, -1, 4, -1, -1, -1, -1, 4, -1, -1, -1, -1, 3];

/** @param {Clue[]} [clues] */
function puzzle4(clues = []) {
  return /** @type {Puzzle} */ ({ regions: REGIONS4, start: START4, completed: COMPLETE4, clues });
}

function input4() {
  const input = startInput(puzzle4());
  input.cells[1] = 2;
  input.cells[4] = 3;
  input.notes[2] = [true, true, false, false];
  input.secrets[0] = [true, false, true, false];
  return input;
}

/**
 * @param {PlayPhase} [phase]
 */
function fakeController(phase = 'play') {
  /** @type {{ phase: PlayPhase, stage: Stage, spec: Spec, puzzle: Puzzle, input: Input }} */
  const state = {
    phase,
    stage: stageFor(baseSpec()),
    spec: baseSpec(),
    puzzle: puzzle4(),
    input: input4(),
  };
  /** @type {{ cell: number, auxCells: number[] }[]} */
  const highlights = [];
  return {
    state,
    highlights,
    controller: {
      getState: () => state,
      highlight: (/** @type {number} */ cell, /** @type {number[]} */ auxCells) => highlights.push({ cell, auxCells }),
    },
  };
}

/** @param {WebMcpTool[]} tools */
function toolMap(tools) {
  return new Map(tools.map((tool) => [tool.name, tool]));
}

/**
 * @param {WebMcpTool} tool
 * @param {Record<string, unknown>} [input]
 * @returns {any}
 */
function run(tool, input = {}) {
  return tool.execute(input, { signal: new AbortController().signal });
}

describe('rulesFor', () => {
  it('describes the base rules and only the active rule variants', () => {
    const plain = rulesFor(baseSpec());
    assert.equal(plain.active.length, 1);
    assert.equal(plain.active[0]?.id, 'region-normal');
    assert.ok(plain.base.some((line) => /4×4 boards have no blanks/.test(line)));
    assert.ok(plain.base.some((line) => /only enter a suit/.test(line) && /no blank input/.test(line)));
    assert.ok(!plain.base.some((line) => /Secret numbers/.test(line)));

    const mixed = rulesFor(
      baseSpec({
        size: 6,
        regionType: 'jigsaw',
        knight: true,
        colorDiff: true,
        colorSame: true,
        colorSum: true,
        secretRank: true,
        secretSum: true,
      }),
    );
    assert.ok(mixed.base.some((line) => /exactly two blanks/.test(line)));
    assert.ok(mixed.base.some((line) => /hidden bijection/.test(line)));
    assert.deepEqual(
      mixed.active.map((rule) => rule.id),
      ['region-jigsaw', 'knight', 'color-diff', 'color-same', 'color-sum', 'secret-rank', 'secret-sum'],
    );

    const noRegions = rulesFor(baseSpec({ regionType: 'none' }));
    assert.deepEqual(
      noRegions.active.map((rule) => rule.id),
      ['region-none'],
    );
  });
});

describe('buildBoardSnapshot', () => {
  it('returns the current board, fixed givens, regions, notes and counts without the hidden solution', () => {
    const spec = baseSpec();
    const snapshot = buildBoardSnapshot({
      phase: 'play',
      stage: stageFor(spec),
      spec,
      puzzle: puzzle4(),
      input: input4(),
    });

    assert.equal(snapshot.ok, true);
    assert.equal(snapshot.status, 'in-progress');
    assert.equal(snapshot.size, 4);
    assert.deepEqual(snapshot.stage, { key: 'test-stage', name: 'テスト面', subtitle: 'WebMCP の確認' });
    assert.deepEqual(snapshot.cells[0], ['♠', '♥', 'empty', 'empty']);
    assert.deepEqual(snapshot.cells[1], ['♦', '♣', 'empty', 'empty']);
    assert.deepEqual(snapshot.fixed[0], [true, false, false, false]);
    assert.deepEqual(snapshot.regions?.[0], [1, 1, 2, 2]);
    assert.deepEqual(snapshot.counts['♠'], { placed: 1, remaining: 3 });
    assert.deepEqual(snapshot.counts['♥'], { placed: 1, remaining: 3 });
    assert.deepEqual(snapshot.counts['♦'], { placed: 2, remaining: 2 });
    assert.deepEqual(snapshot.counts['♣'], { placed: 2, remaining: 2 });
    assert.deepEqual(snapshot.userNotes, [{ cell: { row: 1, column: 3 }, suits: ['♠', '♥'] }]);
    assert.equal('candidates' in snapshot, false);
    assert.equal('secretNumberCandidates' in snapshot, false);
    assert.equal('solution' in snapshot, false);
    assert.equal('completed' in snapshot, false);
    assert.ok(!JSON.stringify(snapshot).includes('"completed"'));
  });

  it('includes the secret-number memo only for secret-rule puzzles', () => {
    const spec = baseSpec({ secretRank: true });
    const snapshot = buildBoardSnapshot({
      phase: 'play',
      stage: stageFor(spec),
      spec,
      puzzle: puzzle4(),
      input: input4(),
    });
    assert.deepEqual(snapshot.secretNumberCandidates, {
      '♠': [1, 3],
      '♥': [1, 2, 3, 4],
      '♦': [1, 2, 3, 4],
      '♣': [1, 2, 3, 4],
    });
    assert.ok(snapshot.rules.base.some((line) => /Secret numbers/.test(line)));
  });

  it('uses one-based region numbers and converts every clue shape to one-based coordinates', () => {
    const spec = baseSpec({
      colorCell: true,
      colorDiff: true,
      colorSame: true,
      colorSum: true,
      secretRank: true,
      secretSum: true,
    });
    const clues = /** @type {Clue[]} */ ([
      { kind: 'color-cell', idx: 0, red: true },
      { kind: 'color-diff', idx1: 1, idx2: 5 },
      { kind: 'color-same', idx1: 2, idx2: 6 },
      { kind: 'color-sum', idx: 3, sum: 3 },
      { kind: 'secret-rank', greater: 4, less: 8 },
      { kind: 'secret-sum', idx1: 9, idx2: 13, sum: 5 },
    ]);
    const snapshot = buildBoardSnapshot({
      phase: 'play',
      stage: stageFor(spec),
      spec,
      puzzle: puzzle4(clues),
      input: input4(),
    });
    assert.deepEqual(snapshot.clues, [
      { kind: 'color-cell', cell: { row: 1, column: 1 }, color: 'red' },
      {
        kind: 'color-diff',
        cells: [
          { row: 1, column: 2 },
          { row: 2, column: 2 },
        ],
      },
      {
        kind: 'color-same',
        cells: [
          { row: 1, column: 3 },
          { row: 2, column: 3 },
        ],
      },
      { kind: 'color-sum', cell: { row: 1, column: 4 }, sum: 3 },
      { kind: 'secret-rank', greater: { row: 2, column: 1 }, less: { row: 3, column: 1 } },
      {
        kind: 'secret-sum',
        cells: [
          { row: 3, column: 2 },
          { row: 4, column: 2 },
        ],
        sum: 5,
      },
    ]);
  });

  it('returns null regions for region-free puzzles and describes 6×6 blanks in the rules', () => {
    const spec = baseSpec({ size: 6, regionType: 'none' });
    const puzzle = /** @type {Puzzle} */ ({
      regions: null,
      start: Array(36).fill(-1),
      completed: Array(36).fill(0),
      clues: [],
    });
    const snapshot = buildBoardSnapshot({
      phase: 'review',
      stage: stageFor(spec),
      spec,
      puzzle,
      input: startInput(puzzle),
    });
    assert.equal(snapshot.status, 'solved');
    assert.equal(snapshot.regions, null);
    assert.equal(snapshot.cells[0]?.[0], 'empty');
    assert.ok(snapshot.rules.base.some((line) => /6×6 boards/.test(line)));
    assert.deepEqual(
      snapshot.rules.active.map((rule) => rule.id),
      ['region-none'],
    );
  });

  it('reports the same conflict cells that the board marks', () => {
    const spec = baseSpec();
    const input = input4();
    input.cells[1] = 1;
    const snapshot = buildBoardSnapshot({
      phase: 'play',
      stage: stageFor(spec),
      spec,
      puzzle: puzzle4(),
      input,
    });
    assert.deepEqual(snapshot.conflicts, [
      { row: 1, column: 1 },
      { row: 1, column: 2 },
    ]);
  });
});

describe('createFireRadioTools', () => {
  it('exposes a read-only board tool and a non-read-only marker tool with the expected schemas', () => {
    const { controller } = fakeController();
    const tools = createFireRadioTools(controller);
    assert.deepEqual(
      tools.map((tool) => tool.name),
      ['fire_radio_get_board', 'fire_radio_highlight_cells'],
    );
    assert.equal(tools[0]?.annotations?.readOnlyHint, true);
    assert.equal(tools[1]?.annotations?.readOnlyHint, false);
    assert.match(tools[0]?.description ?? '', /can only enter suits/);
    assert.match(tools[0]?.description ?? '', /not an input/);
    assert.deepEqual(tools[1]?.inputSchema.required, ['cell']);
  });

  it('returns the board on the play screen and reports generation states without reading a draft board', () => {
    const { controller, state } = fakeController();
    const tools = toolMap(createFireRadioTools(controller));
    const board = tools.get('fire_radio_get_board');
    const highlight = tools.get('fire_radio_highlight_cells');
    assert.ok(board);
    assert.ok(highlight);

    const result = run(board);
    assert.equal(result.ok, true);
    assert.equal(result.cells[0][1], '♥');

    state.phase = 'tuning';
    assert.deepEqual(run(board), {
      ok: false,
      status: 'generating',
      error: 'The puzzle is still being generated. Try again shortly.',
    });
    assert.equal(run(highlight, { cell: { row: 1, column: 1 } }).status, 'generating');

    state.phase = 'failed';
    assert.equal(run(board).status, 'failed');
  });

  it('marks one main cell and optional related cells using zero-based indexes internally', () => {
    const { controller, highlights } = fakeController();
    const highlight = toolMap(createFireRadioTools(controller)).get('fire_radio_highlight_cells');
    assert.ok(highlight);

    const result = run(highlight, {
      cell: { row: 1, column: 3 },
      relatedCells: [
        { row: 1, column: 4 },
        { row: 2, column: 1 },
        { row: 1, column: 4 },
        { row: 1, column: 3 },
      ],
    });
    assert.deepEqual(result, {
      ok: true,
      highlighted: {
        cell: { row: 1, column: 3 },
        relatedCells: [
          { row: 1, column: 4 },
          { row: 2, column: 1 },
        ],
      },
    });
    assert.deepEqual(highlights, [{ cell: 2, auxCells: [3, 4] }]);
  });

  it('rejects invalid cell coordinates and refuses to mark a solved board', () => {
    const { controller, state, highlights } = fakeController();
    const highlight = toolMap(createFireRadioTools(controller)).get('fire_radio_highlight_cells');
    assert.ok(highlight);

    assert.equal(run(highlight, /** @type {any} */ (null)).ok, false);
    assert.equal(run(highlight, {}).ok, false);
    assert.equal(run(highlight, { cell: { row: 0, column: 1 } }).ok, false);
    assert.equal(run(highlight, { cell: { row: 5, column: 1 } }).ok, false);
    assert.equal(run(highlight, { cell: { row: 1, column: 1.5 } }).ok, false);
    assert.equal(run(highlight, { cell: { row: 1, column: 1 }, relatedCells: 'nope' }).ok, false);
    assert.equal(run(highlight, { cell: { row: 1, column: 1 }, relatedCells: [{ row: 5, column: 1 }] }).ok, false);
    assert.equal(highlights.length, 0);

    state.phase = 'clear';
    const result = run(highlight, { cell: { row: 1, column: 1 } });
    assert.equal(result.ok, false);
    assert.equal(result.status, 'solved');
    assert.equal(highlights.length, 0);
  });
});

describe('registerFireRadioTools', () => {
  it('registers both tools with one AbortSignal and unregisters on dispose', async () => {
    const { controller } = fakeController();
    /** @type {{ tool: WebMcpTool, options: { signal?: AbortSignal } | undefined }[]} */
    const calls = [];
    const waiting = { promise: /** @type {Promise<unknown> | null} */ (null) };
    /** @type {WebMcpModelContext} */
    const modelContext = {
      registerTool(tool, options) {
        calls.push({ tool, options });
        return Promise.resolve();
      },
      waitForToolsUntil(promise) {
        waiting.promise = promise;
      },
    };

    const dispose = registerFireRadioTools(controller, modelContext);
    assert.deepEqual(
      calls.map((call) => call.tool.name),
      ['fire_radio_get_board', 'fire_radio_highlight_cells'],
    );
    assert.equal(calls[0]?.options?.signal, calls[1]?.options?.signal);
    assert.equal(calls[0]?.options?.signal?.aborted, false);
    assert.ok(waiting.promise instanceof Promise);
    await waiting.promise;
    dispose();
    assert.equal(calls[0]?.options?.signal?.aborted, true);
  });

  it('is a no-op when the WebMCP model context is unavailable', () => {
    const { controller } = fakeController();
    const dispose = registerFireRadioTools(controller, null);
    assert.equal(typeof dispose, 'function');
    dispose();
  });
});

import { conflictCells } from '../engine/solver.js';
import { SUIT_GLYPH } from './suits.js';

const SUIT_DIGITS = [1, 2, 3, 4];

const LEGEND = {
  '♠': 'spade (black)',
  '♥': 'heart (red)',
  '♦': 'diamond (red)',
  '♣': 'club (black)',
  empty: 'unfilled cell; in 6×6 it may remain empty as a blank when all required suits are placed',
  blank: 'blank cell that cannot contain a suit',
};

/**
 * @param {number} index
 * @param {number} size
 */
function cellAt(index, size) {
  return { row: Math.floor(index / size) + 1, column: (index % size) + 1 };
}

/**
 * @param {number} row
 * @param {number} column
 * @param {number} size
 */
function indexOf(row, column, size) {
  return (row - 1) * size + (column - 1);
}

/**
 * @template T
 * @param {number} size
 * @param {(index: number) => T} read
 * @returns {T[][]}
 */
function rowsOf(size, read) {
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, column) => read(row * size + column)));
}

/**
 * @param {number} value
 */
function cellValue(value) {
  if (value === -1) return 'empty';
  if (value === 0) return 'blank';
  return SUIT_GLYPH[value];
}

/**
 * 現在の対局で有効なルールを、エージェントが読める形で返す。
 * @param {Spec} spec
 * @returns {{ base: string[], active: { id: string, text: string }[] }}
 */
export function rulesFor(spec) {
  const size = spec.size;
  /** @type {string[]} */
  const base = [
    'Suits: ♠ = spade (black), ♥ = heart (red), ♦ = diamond (red), ♣ = club (black).',
    'No suit may repeat in the same row, column, or region. When regions is not null, cells with the same region number form one region.',
    `Each suit must appear exactly ${size} times in the completed board.`,
    size === 4
      ? '4×4 boards have no blanks: every row, column, and region (when present) must contain all four suits.'
      : '6×6 boards have exactly two blanks in every row and column, and in every region when present. Each row, column, and region (when present) also contains all four suits.',
    "A player can only enter a suit into an unfilled cell; there is no blank input. Once all required suit copies are placed, remaining 6×6 'empty' cells count as blanks for completion.",
    "In cells, 'empty' is not yet filled, 'blank' cannot hold a suit, and a suit glyph is a given or placed suit. fixed marks cells that cannot be changed.",
    "userNotes and secretNumberCandidates are the player's own memo marks, not constraints or guaranteed possibilities.",
  ];
  if (spec.secretRank || spec.secretSum) {
    base.push(
      'Secret numbers: the four suits share one hidden bijection onto 1, 2, 3, 4 (each number is used once). These numbers are separate from suit glyphs.',
    );
  }

  /** @type {{ id: string, text: string }[]} */
  const active = [];
  if (spec.regionType === 'normal') {
    active.push({
      id: 'region-normal',
      text: 'Region layout: the standard rectangular blocks (2×2 for 4×4; 3 columns × 2 rows for 6×6) are given by the 1-based region ids in regions.',
    });
  } else if (spec.regionType === 'jigsaw') {
    active.push({
      id: 'region-jigsaw',
      text: 'Region layout: the irregular connected regions are given by the 1-based region ids in regions.',
    });
  } else {
    active.push({ id: 'region-none', text: 'There are no regions; only rows and columns restrict repetition.' });
  }
  if (spec.knight) {
    active.push({
      id: 'knight',
      text: "Knight rule: two cells a chess knight's move apart (2 cells in one direction and 1 in the other) cannot contain the same suit.",
    });
  }
  if (spec.colorCell) {
    active.push({
      id: 'color-cell',
      text: 'color-cell clues: the listed cell must contain a suit of the clue color (red: ♥ or ♦; black: ♠ or ♣). It cannot be blank.',
    });
  }
  if (spec.colorDiff) {
    active.push({
      id: 'color-diff',
      text: 'color-diff clues: the two listed cells must contain suits of different colors. Neither cell can be blank.',
    });
  }
  if (spec.colorSame) {
    active.push({
      id: 'color-same',
      text: 'color-same clues: the two listed cells must contain suits of the same color. Neither cell can be blank.',
    });
  }
  if (spec.colorSum) {
    active.push({
      id: 'color-sum',
      text: "color-sum clues: in the completed board, the in-bounds 3×3 neighborhood centered on the listed cell (including the cell itself) must contain exactly sum cells whose suits have the same color as that cell's suit. Blanks do not count.",
    });
  }
  if (spec.secretRank) {
    active.push({
      id: 'secret-rank',
      text: 'secret-rank clues: the secret number of the suit in greater is larger than the secret number of the suit in less. Neither endpoint can be blank.',
    });
  }
  if (spec.secretSum) {
    active.push({
      id: 'secret-sum',
      text: 'secret-sum clues: the secret numbers of the suits in the two listed cells add up to sum. Neither endpoint can be blank.',
    });
  }

  return { base, active };
}

/**
 * @param {Clue[]} clues
 * @param {number} size
 */
function cluesFor(clues, size) {
  return clues.map((clue) => {
    switch (clue.kind) {
      case 'color-cell':
        return { kind: clue.kind, cell: cellAt(clue.idx, size), color: clue.red ? 'red' : 'black' };
      case 'color-diff':
      case 'color-same':
        return { kind: clue.kind, cells: [cellAt(clue.idx1, size), cellAt(clue.idx2, size)] };
      case 'color-sum':
        return { kind: clue.kind, cell: cellAt(clue.idx, size), sum: clue.sum };
      case 'secret-rank':
        return { kind: clue.kind, greater: cellAt(clue.greater, size), less: cellAt(clue.less, size) };
      case 'secret-sum':
        return { kind: clue.kind, cells: [cellAt(clue.idx1, size), cellAt(clue.idx2, size)], sum: clue.sum };
    }
  });
}

/**
 * @param {number} size
 * @param {ArrayLike<number>} regions
 */
function regionsFor(size, regions) {
  return rowsOf(size, (index) => regions[index] + 1);
}

/**
 * プレイ画面の現在の盤面を、答えを含めずに返す。
 * @param {{
 *   phase: PlayPhase,
 *   stage: Stage,
 *   spec: Spec,
 *   puzzle: Puzzle,
 *   input: Input,
 * }} state
 */
export function buildBoardSnapshot({ phase, stage, spec, puzzle, input }) {
  const size = spec.size;
  const placed = { '♠': 0, '♥': 0, '♦': 0, '♣': 0 };
  for (const value of input.cells) {
    if (value > 0) placed[/** @type {keyof typeof placed} */ (SUIT_GLYPH[value])] += 1;
  }
  const counts = Object.fromEntries(
    SUIT_DIGITS.map((digit) => {
      const suit = SUIT_GLYPH[digit];
      const count = placed[/** @type {keyof typeof placed} */ (suit)];
      return [suit, { placed: count, remaining: size - count }];
    }),
  );

  const userNotes = [];
  for (let index = 0; index < input.cells.length; index++) {
    const suits = SUIT_DIGITS.filter((digit) => input.notes[index]?.[digit - 1] === true).map((digit) => SUIT_GLYPH[digit]);
    if (suits.length > 0) userNotes.push({ cell: cellAt(index, size), suits });
  }

  const hasSecret = spec.secretRank || spec.secretSum;
  const secretNumberCandidates = Object.fromEntries(
    hasSecret
      ? SUIT_DIGITS.map((digit) => [SUIT_GLYPH[digit], [1, 2, 3, 4].filter((rank) => input.secrets[digit - 1]?.[rank - 1] === true)])
      : [],
  );

  const live = phase === 'play' || phase === 'clear' || phase === 'review';
  return {
    ok: true,
    status: phase === 'play' ? 'in-progress' : live ? 'solved' : phase,
    stage: { key: stage.key, name: stage.name, subtitle: stage.subtitle },
    size,
    coordinates: '[row, column] is 1-based, with row 1 at the top and column 1 at the left',
    legend: LEGEND,
    cells: rowsOf(size, (index) => cellValue(input.cells[index])),
    fixed: rowsOf(size, (index) => puzzle.start[index] !== -1),
    regions: spec.regionType === 'none' || puzzle.regions == null ? null : regionsFor(size, puzzle.regions),
    counts,
    clues: cluesFor(puzzle.clues, size),
    conflicts: conflictCells(size, puzzle.regions, spec.knight, input.cells, puzzle.clues).map((index) => cellAt(index, size)),
    userNotes,
    ...(hasSecret ? { secretNumberCandidates } : {}),
    rules: rulesFor(spec),
  };
}

/**
 * @param {WebMcpModelContext} modelContext
 * @param {WebMcpTool} tool
 * @param {AbortSignal} signal
 */
function registerOne(modelContext, tool, signal) {
  try {
    return Promise.resolve(modelContext.registerTool(tool, { signal })).catch((error) => {
      if (!signal.aborted) console.error(`Fire Radio WebMCP registration failed: ${tool.name}`, error);
    });
  } catch (error) {
    console.error(`Fire Radio WebMCP registration failed: ${tool.name}`, error);
    return Promise.resolve();
  }
}

/**
 * @typedef {{
 *   getState: () => { phase: PlayPhase, stage: Stage, spec: Spec, puzzle: Puzzle, input: Input },
 *   highlight: (cell: number, auxCells: number[]) => void,
 * }} FireRadioWebMcpController
 */

/**
 * @param {FireRadioWebMcpController} controller
 * @returns {WebMcpTool[]}
 */
export function createFireRadioTools(controller) {
  /**
   * @param {PlayPhase} phase
   */
  const readinessError = (phase) => {
    if (phase === 'tuning') {
      return { ok: false, status: 'generating', error: 'The puzzle is still being generated. Try again shortly.' };
    }
    if (phase === 'failed') {
      return { ok: false, status: 'failed', error: 'The puzzle failed to generate; no playable board is available.' };
    }
    return null;
  };

  return [
    {
      name: 'fire_radio_get_board',
      title: 'Read FIRE RADIO board and rules',
      description:
        "Reads the current FIRE RADIO play screen: board, fixed givens, regions, active rules, concrete clues, remaining suit counts, conflicts, and manual notes. Use this to understand the puzzle and reason out the next move or advice. A player can only enter suits; 'blank' is a possible final state in 6×6, not an input. No solution or hint is returned.",
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true, untrustedContentHint: false },
      execute() {
        const state = controller.getState();
        const unavailable = readinessError(state.phase);
        if (unavailable != null) return unavailable;
        return buildBoardSnapshot(state);
      },
    },
    {
      name: 'fire_radio_highlight_cells',
      title: 'Highlight FIRE RADIO cells',
      description:
        'Temporarily points out one cell, plus optional related cells, on the current FIRE RADIO board for advice. The main cell is surrounded by one closed, four-sided yellow rectangular frame. Each related cell gets only four yellow corner-bracket marks, not a closed frame. Only changes the visual marker: it does not place a suit, select a cell, save the game, or count as using the in-app hint or assisted play.',
      inputSchema: {
        type: 'object',
        properties: {
          cell: {
            type: 'object',
            description: 'The main cell to surround with the closed yellow rectangular frame.',
            properties: {
              row: { type: 'integer', minimum: 1, maximum: 6, description: '1-based row from the top.' },
              column: { type: 'integer', minimum: 1, maximum: 6, description: '1-based column from the left.' },
            },
            required: ['row', 'column'],
            additionalProperties: false,
          },
          relatedCells: {
            type: 'array',
            description:
              'Optional context cells to mark with four corner brackets each, not closed frames (for example, cells used in the reason).',
            items: {
              type: 'object',
              properties: {
                row: { type: 'integer', minimum: 1, maximum: 6 },
                column: { type: 'integer', minimum: 1, maximum: 6 },
              },
              required: ['row', 'column'],
              additionalProperties: false,
            },
            maxItems: 35,
          },
        },
        required: ['cell'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, untrustedContentHint: false },
      execute(input) {
        if (input == null || typeof input !== 'object' || Array.isArray(input)) {
          return { ok: false, error: 'Input must be an object with a cell.' };
        }
        const state = controller.getState();
        const unavailable = readinessError(state.phase);
        if (unavailable != null) return unavailable;
        if (state.phase !== 'play') {
          return { ok: false, status: 'solved', error: 'The puzzle is already solved, so hint marks cannot be shown.' };
        }

        const size = state.spec.size;
        const target = parseCell(input.cell);
        if (target == null) {
          return { ok: false, error: 'cell must be an object with integer row and column (1-based).' };
        }
        if (!inBounds(target, size)) {
          return { ok: false, error: `cell must be within row 1..${size} and column 1..${size}.` };
        }

        const rawRelated = input.relatedCells ?? [];
        if (!Array.isArray(rawRelated)) return { ok: false, error: 'relatedCells must be an array of cells.' };
        if (rawRelated.length > size * size - 1) {
          return { ok: false, error: `relatedCells can contain at most ${size * size - 1} cells.` };
        }
        const related = [];
        for (const value of rawRelated) {
          const parsed = parseCell(value);
          if (parsed == null) {
            return { ok: false, error: 'Each relatedCells entry must be an object with integer row and column (1-based).' };
          }
          if (!inBounds(parsed, size)) {
            return { ok: false, error: `relatedCells must be within row 1..${size} and column 1..${size}.` };
          }
          related.push(parsed);
        }

        const cellIndex = indexOf(target.row, target.column, size);
        const relatedSet = new Set(related.map(({ row, column }) => indexOf(row, column, size)));
        relatedSet.delete(cellIndex);
        controller.highlight(cellIndex, [...relatedSet]);
        return {
          ok: true,
          highlighted: {
            cell: target,
            relatedCells: [...relatedSet].map((index) => cellAt(index, size)),
          },
        };
      },
    },
  ];
}

/**
 * @param {unknown} value
 * @returns {{ row: number, column: number } | null}
 */
function parseCell(value) {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return null;
  const { row, column } = /** @type {{ row?: unknown, column?: unknown }} */ (value);
  if (!Number.isInteger(row) || !Number.isInteger(column)) return null;
  return { row: /** @type {number} */ (row), column: /** @type {number} */ (column) };
}

/**
 * @param {{ row: number, column: number }} cell
 * @param {number} size
 */
function inBounds(cell, size) {
  return cell.row >= 1 && cell.row <= size && cell.column >= 1 && cell.column <= size;
}

/**
 * プレイ画面にいる間だけ、盤面読み取りとマス指定の WebMCP ツールを登録する。
 * WebMCP 非対応環境では何もしない。
 * @param {FireRadioWebMcpController} controller
 * @param {WebMcpModelContext | null} [modelContext]
 * @returns {() => void}
 */
export function registerFireRadioTools(
  controller,
  modelContext = typeof document === 'undefined' ? null : (document.modelContext ?? null),
) {
  if (modelContext == null) return () => {};

  const abort = new AbortController();
  const registrations = createFireRadioTools(controller).map((tool) => registerOne(modelContext, tool, abort.signal));
  modelContext.waitForToolsUntil?.(Promise.all(registrations));
  return () => abort.abort();
}

import elii, { computed } from 'elii';
import { mapRange } from '../lib/array.js';
import { conflictMask } from '../engine/board.js';
import { BoardBack, BoardFront } from './BoardMarks.js';
import { BoardOverlay } from './BoardOverlay.js';
import { Cell } from './Cell.js';

const { html, css } = elii(import.meta.url);

/**
 * 盤グリッド。背面静的 SVG（領域区切り・色リンク）→ セル層 → 前面静的 SVG（不等号・秘密和）→ 前面マーカー層の 4 層で重ねる。
 * @param {BoardProps} props
 */
export function Board(props) {
  const { spec, puzzle, input, settings, onTap } = props;
  const n = spec.size * spec.size;
  const conflicts = computed(() => conflictMask(spec.size, puzzle.regions, spec.knight, input.get().cells, puzzle.clues));

  return html`
  <div class="frame" data-board>
    <div
      class="board"
      style=${{
        '--size': spec.size,
        gridTemplateColumns: `repeat(${spec.size}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${spec.size}, minmax(0, 1fr))`,
      }}
    >
      ${BoardBack({ spec, puzzle })}
      ${mapRange(n, (index) => Cell({ spec, puzzle, input, settings, onTap }, index))}
      ${BoardFront({ size: spec.size, clues: puzzle.clues })}
      ${BoardOverlay({ ...props, conflicts })}
    </div>
  </div>`;
}

css`
  @property --cell {
    syntax: '<length>';
    inherits: true;
    initial-value: 0px;
  }

  .frame {
    container-type: inline-size;
    width: 100%;
    margin-inline: auto;
  }

  .board {
    display: grid;
    position: relative;
    width: 100cqi;
    aspect-ratio: 1;
    font-size: calc(100cqi / var(--size));
    --cell: 1em;
  }
`;

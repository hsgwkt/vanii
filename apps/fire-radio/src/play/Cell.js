import elii, { computed } from 'elii';
import { candidates, colorCellAt, colorSumAt } from '../engine/board.js';
import { SUIT_GLYPH } from './suits.js';
import { Button } from '../shared/ui/Button.js';
import { CellDot } from './marks/CellDot.js';
import { ColorSum } from './marks/ColorSum.js';
import { Suit, SuitMark } from './Suit.js';

const { html, css } = elii(import.meta.url);

const digits = [1, 2, 3, 4];

/**
 * 1 マスの動的レイヤー（z-index: 2）。空きマス小丸／色マス、スート、メモ、同色数シールを描く。
 * 領域区切り・色リンク・不等号・秘密和は BoardMarks、選択・矛盾等は BoardOverlay が担う。
 * @param {CellProps} props
 * @param {number} index
 */
export function Cell({ spec, puzzle, input, settings, onTap }, index) {
  const given = puzzle.start[index] !== -1;
  const blank = puzzle.start[index] === 0;
  const color = colorCellAt(puzzle.clues, index);
  const sum = colorSumAt(puzzle.clues, index);

  const value = computed(() => input.get().cells[index] ?? 0);
  const notes = computed(() => input.get().notes[index]);

  return html`
  <div class="cell-frame">
    ${Button({
      label: computed(() => (value.get() > 0 ? (SUIT_GLYPH[value.get()] ?? null) : null)),
      instant: true,
      onclick: () => onTap(index),
      children: [
        given ? null : computed(() => (value.get() > 0 ? null : CellDot(color))),
        html`
        <span class="cell-content">
          ${computed(() => {
            const current = value.get();
            const mineMark = sum == null ? null : ColorSum(sum, current > 0);
            if (blank) return mineMark ?? '';
            if (current > 0) return [Suit(current, given), mineMark];
            const marked = notes.get();
            if (!marked.some(Boolean)) return mineMark ?? '';
            const allowed = new Set(candidates(spec.size, puzzle.regions, spec.knight, input.get().cells, puzzle.clues, index));
            return [
              html`
              <span class="marks">
                ${digits.map(
                  (digit) => html`
                  <span class=${{ mark: true, off: !marked[digit - 1], faint: settings.get().support !== 'min' && marked[digit - 1] === true && !allowed.has(digit) }}>${SuitMark(digit)}</span>`,
                )}
              </span>`,
              mineMark,
            ];
          })}
        </span>`,
      ],
    })}
  </div>`;
}

css`
  .cell-frame {
    position: relative;
    z-index: 2;
    display: grid;
    min-width: 0;
    min-height: 0;

    > button {
      appearance: none;
      position: relative;
      border: none;
      background: transparent;
      font: inherit;
      font-size: calc(var(--cell) * 0.4);
      cursor: pointer;
      padding: 0;
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      display: grid;
      place-items: center;
    }
  }

  .cell-content {
    position: relative;
    z-index: 1;
    display: grid;
    width: 100%;
    height: 100%;
    place-items: center;
  }

  .marks {
    position: absolute;
    inset: 0;
    opacity: 1;
    pointer-events: none;
  }

  .mark {
    position: absolute;
    --angle: calc(180deg - sibling-index() * 36deg);
    left: calc(50% + cos(var(--angle)) * 34%);
    top: calc(50% + sin(var(--angle)) * 34%);
    width: calc(var(--cell) * 0.24);
    height: calc(var(--cell) * 0.24);
    transform: translate(-50%, -50%);

    &.off {
      visibility: hidden;
    }

    &.faint {
      opacity: 0.35;
    }
  }
`;

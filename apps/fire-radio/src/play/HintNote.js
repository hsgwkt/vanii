import elii, { computed, effect, state } from 'elii';
import { findHint } from '../engine/hint.js';
import { firstWrongCell } from '../game/input.js';
import { SUIT_SHAPES } from '../shared/suit-shapes.js';
import { AUX_MARKER, buildHintPlan, coarseHintText } from './hint-plan.js';
import { SUIT_GLYPH, SUIT_RED } from './suits.js';

const { html, css } = elii(import.meta.url);

/** 付箋テキスト内で盤面の補助枠を表す角丸照準（18×18 viewBox）。 */
const INLINE_BRACKET_PATH = [
  'M2.3,6.4 V3.9 Q2.3,2.3 3.9,2.3 H6.4',
  'M11.6,2.3 H14.1 Q15.7,2.3 15.7,3.9 V6.4',
  'M2.3,11.6 V14.1 Q2.3,15.7 3.9,15.7 H6.4',
  'M11.6,15.7 H14.1 Q15.7,15.7 15.7,14.1 V11.6',
].join(' ');

const MESSAGE_TOKEN_RE = new RegExp(`(${AUX_MARKER}|[♠♥♦♣])`, 'g');

/**
 * ポラロイド右下角にはみ出して右上がりで貼るヒント付箋。
 * 自動では消えず、ヒントマスと同じく盤を操作するまで残る。
 *
 * @param {{ notice: import('elii').Signal<HintNotice | null> }} props
 */
export function HintNote({ notice }) {
  return computed(() => {
    const current = notice.get();
    if (current == null) return null;
    const withSuit = current.kind === 'hint' && current.digit != null && SUIT_SHAPES[current.digit] != null;
    return html`
    <div class=${`hint-note ${current.kind}`} role=${current.kind === 'wrong' ? 'alert' : 'status'} aria-atomic="true">
      <div class=${{ 'hint-body': true, 'with-suit': withSuit }}>
        ${withSuit ? bandSuit(/** @type {number} */ (current.digit)) : null}
        <span class=${withSuit ? 'band-text' : 'plain-text'}>
          <span class="message">${renderMessage(current.text)}</span>
        </span>
      </div>
    </div>`;
  });
}

/**
 * 付箋左端の濃い黄帯に白縁付きで大きく印字する答えスート。
 *
 * @param {number} digit
 */
function bandSuit(digit) {
  const { d } = SUIT_SHAPES[digit];
  const red = SUIT_RED[digit] === true;
  return html`
  <span class="band-tab" role="img" aria-label=${SUIT_GLYPH[digit]}>
    <svg class=${{ 'band-suit': true, red }} viewBox="-3.8 -3.8 31.6 31.6" aria-hidden="true">
      <path class="band-suit-path" d=${d} />
    </svg>
  </span>`;
}

/**
 * メッセージ中の補助枠トークン（⬚）を角丸照準アイコンへ、スート文字を赤黒色付き span へ変換する。
 *
 * @param {string} text
 */
function renderMessage(text) {
  return text
    .split(MESSAGE_TOKEN_RE)
    .filter((part) => part.length > 0)
    .map((part) => {
      if (part === AUX_MARKER) {
        return html`
        <span class="inline-mark" role="img" aria-label="囲いマス">
          <svg class="inline-mark-svg" viewBox="0 0 18 18" aria-hidden="true">
            <path d=${INLINE_BRACKET_PATH} fill="none" stroke="var(--border)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>`;
      }
      if (part === '♥' || part === '♦') {
        return html`<span class="suit-red">${part}</span>`;
      }
      if (part === '♠' || part === '♣') {
        return html`<span class="suit-black">${part}</span>`;
      }
      return part;
    });
}

/**
 * ヒントの探索、ハイライト、付箋表示と、アシスト利用の記録をまとめる。
 * @param {{
 *   spec: Spec,
 *   puzzle: import('elii').Signal<Puzzle>,
 *   input: import('elii').Signal<Input>,
 *   selection: import('elii').Signal<PlaySelection | null>,
 * }} options
 */
export function createHint({ spec, puzzle, input, selection }) {
  const notice = state(/** @type {HintNotice | null} */ (null));
  const hintMark = state(/** @type {HintMark | null} */ (null));
  const assistUsed = state(false);

  /** @param {boolean} value */
  const setAssistUsed = (value) => assistUsed.set(value);

  const markAssist = () => assistUsed.set(true);

  const clear = () => {
    notice.set(null);
    hintMark.set(null);
  };

  /**
   * ヒント探索やアシスト記録を使わず、任意のマスを黄色いヒント枠で示す。
   * 盤を操作したときの自動消去は、通常のヒントと同じ経路で行う。
   * @param {number} cell
   * @param {number[]} [auxCells]
   */
  const highlight = (cell, auxCells = []) => {
    notice.set(null);
    hintMark.set({
      kind: 'hint',
      cell,
      auxCells: [...new Set(auxCells)].filter((index) => index !== cell),
    });
  };

  // 盤を操作したら、ヒントマスと付箋を一緒に消す。
  effect(() => {
    input.get();
    clear();
  });

  /**
   * ヒントを探して1マス示す。押した時点でアシストを使った扱いにする。
   */
  const tap = () => {
    markAssist();
    // ヒントは選択の解除条件である。
    selection.set(null);
    const currentInput = input.get();
    const cells = currentInput.cells;
    const p = puzzle.get();
    const wrongIndex = firstWrongCell(currentInput, p.completed);
    if (wrongIndex != null) {
      hintMark.set({ kind: 'wrong', cell: wrongIndex, auxCells: [] });
      notice.set({ kind: 'wrong', text: 'このマスが違う' });
      return;
    }
    const hint = findHint(spec.size, p.regions, spec.knight, cells, p.clues);
    if (hint == null) {
      hintMark.set(null);
      notice.set({ kind: 'ok', text: 'ここまでは順調です' });
      return;
    }
    const plan = buildHintPlan(hint, {
      size: spec.size,
      regionType: spec.regionType,
      regions: p.regions,
      knight: spec.knight,
      cells,
      clues: p.clues,
    });
    hintMark.set({
      kind: 'hint',
      cell: hint.index,
      auxCells: plan?.auxCells ?? [],
    });
    notice.set({
      kind: 'hint',
      digit: hint.digit,
      text: plan?.text ?? coarseHintText(hint),
    });
  };

  return { notice, hintMark, assistUsed, setAssistUsed, markAssist, tap, highlight };
}

css`
  .hint-note {
    position: absolute;
    right: -0.45rem;
    bottom: 0.35rem;
    z-index: 6;
    display: inline-flex;
    max-width: calc(100% - 0.8rem);
    transform: rotate(-2.6deg);
    translate: random(-0.12rem, 0.12rem) random(-0.08rem, 0.08rem);
    rotate: random(-1.6deg, 1.6deg);
    pointer-events: none;
    animation: note-stick 180ms ease-out both;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 0;
      border-radius: 0.16rem;
      background: var(--photo-shadow, #294673);
      transform-origin: 0% 100%;
      transform: translate(0.03rem, 0.02rem) rotate(1.6deg);
    }

    &.ok .hint-body {
      border-color: #3d8c74;
      background: #d8f7ec;
      color: #174c3c;

      &::before {
        background: #6ad3b2;
        border-right-color: rgb(61 140 116 / 0.45);
      }
    }

    &.wrong .hint-body {
      border-color: #b83b49;
      background: #ffe3e6;
      color: #7d1924;

      &::before {
        background: #e65c6b;
        border-right-color: rgb(184 59 73 / 0.45);
      }
    }
  }

  .hint-body {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    border: 0.09rem solid #8c8256;
    border-radius: 0.16rem;
    background: #fff3a8;
    color: var(--border);
    overflow: hidden;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 0.28rem;
      background: #f0cf4a;
      border-right: 0.07rem solid rgb(140 130 86 / 0.45);
    }

    &.with-suit::before {
      display: none;
    }
  }

  .band-tab {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    align-self: stretch;
    width: 1.8rem;
    flex-shrink: 0;
    background: #f0cf4a;
    border-right: 0.07rem solid rgb(140 130 86 / 0.45);
    overflow: hidden;
  }

  .band-suit {
    position: absolute;
    display: block;
    width: 1.56rem;
    height: 1.56rem;
    overflow: visible;
    transform: rotate(-5deg);
    --suit-main: #2e3746;

    &.red {
      --suit-main: #d63b50;
    }
  }

  .band-suit-path {
    fill: var(--suit-main);
    stroke: #fff;
    stroke-width: 6.8;
    stroke-linejoin: round;
    stroke-linecap: round;
    paint-order: stroke fill;
  }

  .plain-text {
    display: inline-flex;
    align-items: center;
    padding: 0.42rem 0.7rem 0.42rem 0.82rem;
  }

  .band-text {
    display: inline-flex;
    align-items: center;
    padding: 0.42rem 0.68rem 0.42rem 0.58rem;
  }

  .message {
    font-size: 0.76rem;
    line-height: 1.25;
    max-width: 100%;
    text-align: left;
  }

  .suit-red {
    color: #c92a42;
  }

  .suit-black {
    color: #1f2733;
  }

  .inline-mark {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 0.9rem;
    height: 0.9rem;
    margin-inline: 0.06rem;
    vertical-align: -0.15rem;
  }

  .inline-mark-svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  @keyframes note-stick {
    from {
      opacity: 0;
      transform: translateX(0.65rem) rotate(-2.6deg);
    }

    to {
      opacity: 1;
      transform: translateX(0) rotate(-2.6deg);
    }
  }
`;

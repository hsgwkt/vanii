import elii, { computed } from 'elii';
import { IconButton } from '../shared/ui/IconButton.js';
import { RankBar } from './RankBar.js';
import { padGuides } from './state.js';
import { SuitButton } from './SuitButton.js';

const { html, css } = elii(import.meta.url);

const digits = [1, 2, 3, 4];

/**
 * @param {PadProps} props
 */
export function Pad({ spec, puzzle, input, selection, settings, memoOn, assist, memo, onUndo, onHint, onTool, onMemo, onRank }) {
  const secret = spec.secretRank || spec.secretSum;
  const guides = computed(() => padGuides(spec, puzzle.get(), input.get(), selection.get(), memoOn.get(), settings.get().support));

  return html`
  <div class="pads">
    ${actionRow({ input, selection, memoOn, guides, assist, memo, onUndo, onHint, onTool, onMemo })}
    ${suitRow({ spec, input, selection, guides, secret, memoOn, onTool })}
    ${secret ? RankBar({ selection, guided: computed(() => guides.get().ranks), onRank }) : null}
  </div>`;
}

/**
 * @param {Pick<PadProps, 'input' | 'selection' | 'memoOn' | 'assist' | 'memo' | 'onUndo' | 'onHint' | 'onTool' | 'onMemo'> & {
 *   guides: import('elii').Signal<{ suits: boolean[], erase: boolean, ranks: boolean }>,
 * }} props
 */
function actionRow({ input, selection, memoOn, guides, assist, memo, onUndo, onHint, onTool, onMemo }) {
  const count = 2 + (assist ? 1 : 0) + (memo ? 1 : 0);
  const eraseSelected = computed(() => selection.get()?.kind === 'erase');
  const eraseClasses = computed(() => ({
    'tool-slot': true,
    'erase-selected': eraseSelected.get(),
    'tool-guide': guides.get().erase,
  }));

  return html`
  <div class="pad tools" style=${{ '--tools': String(count) }}>
    ${toolButton({
      icon: 'undo',
      label: '元に戻す',
      text: '元に戻す',
      disabled: computed(() => input.get().undos.length === 0),
      onclick: onUndo,
    })}
    <span class=${eraseClasses}>
      ${toolButton({
        icon: 'erase',
        label: '消す',
        text: '消す',
        pressed: eraseSelected,
        onclick: () => onTool('erase'),
      })}
    </span>
    ${
      memo
        ? toolButton({
            icon: 'memo',
            label: 'メモ',
            text: computed(() => (memoOn.get() ? 'メモ ON' : 'メモ OFF')),
            pressed: computed(() => memoOn.get()),
            onclick: onMemo,
          })
        : null
    }
    ${assist ? toolButton({ icon: 'hint', label: 'ヒント', text: 'ヒント', onclick: onHint }) : null}
  </div>`;
}

/**
 * @param {{
 *   icon: ToolIconName,
 *   label: string,
 *   text: string | import('elii').Signal<string>,
 *   pressed?: boolean | import('elii').Signal<boolean>,
 *   disabled?: boolean | import('elii').Signal<boolean>,
 *   onclick: () => void,
 * }} props
 */
function toolButton({ icon, label, text, pressed, disabled, onclick }) {
  return IconButton({ icon, label, text, border: true, shadow: true, twoTone: true, pressed, disabled, instant: true, onclick });
}

/**
 * @param {{
 *   spec: Spec,
 *   input: import('elii').Signal<Input>,
 *   selection: import('elii').Signal<PlaySelection | null>,
 *   guides: import('elii').Signal<{ suits: boolean[], erase: boolean, ranks: boolean }>,
 *   secret: boolean,
 *   memoOn: import('elii').Signal<boolean>,
 *   onTool: (tool: PlayTool) => void,
 * }} props
 */
function suitRow({ spec, input, selection, guides, secret, memoOn, onTool }) {
  const counts = computed(() => {
    const tally = [0, 0, 0, 0, 0];
    for (const value of input.get().cells) {
      if (value >= 1 && value <= 4) tally[value] += 1;
    }
    return tally;
  });

  return html`
  <div class="pad suits">
    ${digits.map((digit) =>
      SuitButton({
        digit,
        count: computed(() => counts.get()[digit]),
        total: spec.size,
        candidates: computed(() => input.get().secrets[digit - 1]),
        secret,
        memo: memoOn,
        pressed: computed(() => {
          const current = selection.get();
          return current?.kind === 'suit' && current.suit === digit;
        }),
        guided: computed(() => guides.get().suits[digit] === true),
        onclick: () => onTool(/** @type {PlayTool} */ (digit)),
      }),
    )}
  </div>`;
}

css`
  .pads {
    display: grid;
    gap: 1rem;
    width: 100%;
  }

  .pad {
    display: grid;
    grid-template-columns: repeat(var(--tools, 4), minmax(0, 1fr));
    gap: 0.5rem;
    width: 100%;

    button {
      width: 100%;
    }
  }

  .tools {
    --icon-color: #f7f5ee;
    --icon-bot: #e9e6dc;
  }

  .tool-slot {
    display: grid;
    transition: transform 130ms ease;
  }

  .erase-selected {
    transform: translateY(-3px);
    --marker: var(--select);
  }

  .tool-guide {
    --icon-color: var(--guide-white);
    --icon-bot: var(--guide-white);
    --border: var(--guide-border);
    --btn-shadow: var(--guide-shadow);
  }

  /* 横画面は右のカラムが狭いので、操作段とスート段を2×2にする。 */
  @media (orientation: landscape) {
    .pads {
      gap: 0.75rem;
    }

    .tools,
    .suits {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
`;

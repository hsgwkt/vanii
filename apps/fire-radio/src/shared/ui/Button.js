import elii, { computed, isSignal } from 'elii';
import { se } from '../../audio.js';

const { html, css } = elii(import.meta.url);

/**
 * クリックできる要素。押下中は 1px 下がって薄くなる。選択は aria-pressed。見た目は持たず、外側からスタイルを当てる。
 * pointerdown（キーボード操作時は click）に se.click を再生する。
 * instant が真のときはポインタ入力を pointerdown で即実行する（キーボード操作は click で実行）。
 *
 * @param {ButtonProps} props
 * @returns {HTMLButtonElement}
 */
export function Button({ pressed, label, disabled, hidden, command, commandfor, instant = false, onclick, children }) {
  const on = () => (isSignal(pressed) ? pressed.get() : pressed === true);

  /** @param {PointerEvent} event */
  const handlePointerDown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (/** @type {HTMLButtonElement} */ (event.currentTarget).disabled) return;
    se.click.play();
    if (instant) onclick?.();
  };

  /** @param {MouseEvent} event */
  const handleClick = (event) => {
    if (event.detail === 0) {
      se.click.play();
      onclick?.();
      return;
    }
    if (!instant) onclick?.();
  };

  const button = /** @type {HTMLButtonElement} */ (
    html`
    <button
      type="button"
      class="button"
      aria-label=${label}
      aria-pressed=${pressed === undefined ? null : computed(() => (on() ? 'true' : 'false'))}
      disabled=${disabled}
      hidden=${hidden}
      onpointerdown=${handlePointerDown}
      onclick=${handleClick}
    >${children}</button>`
  );
  if (command != null) button.setAttribute('command', command);
  if (commandfor != null) button.setAttribute('commandfor', commandfor);
  return button;
}

css`
  .button {
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    cursor: pointer;

    &:disabled,
    [inert] & {
      cursor: default;
    }

    &[hidden] {
      display: none;
    }

    &:not(:disabled):active {
      translate: 0 1px;
      opacity: 0.8;
    }
  }
`;

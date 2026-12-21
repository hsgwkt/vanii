import elii from 'elii';
import { Button } from './Button.js';
import { Icon } from './Icon.js';

const { html, css } = elii(import.meta.url);

/**
 * アイコンのボタン。text を渡すと見えるラベルを縦に並べる。label はアクセシブル名。
 *
 * @param {IconButtonProps} props
 */
export function IconButton({
  icon,
  label,
  text,
  border,
  shadow,
  twoTone,
  pressed,
  disabled,
  hidden,
  command,
  commandfor,
  instant,
  onclick,
}) {
  return html`
  <span class=${{ 'icon-button': true, labeled: text != null }}>
    ${Button({
      pressed,
      label,
      disabled,
      hidden,
      command,
      commandfor,
      instant,
      onclick,
      children: [Icon(icon, { border, shadow, twoTone }), text == null ? null : html`<span class="label">${text}</span>`],
    })}
  </span>`;
}

css`
  .icon-button {
    display: grid;

    > button {
      display: grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      padding: 0;
      border-radius: 0.5rem;
      line-height: 1;

      &:not(:disabled):active {
        background: rgb(0 0 0 / 0.08);
      }

      &:disabled {
        --icon-color: #d8dce4;
        --icon-bot: #d8dce4;
        --border: #9298a6;
        --marker: #d2d6de;
        --label-color: #5d6473;

        svg {
          translate: 0 0.06rem;
        }
      }
    }

    svg {
      display: block;
      width: 1.25rem;
      height: 1.25rem;
      color: var(--icon-color, inherit);
    }

    &.labeled > button {
      width: 100%;
      min-width: 2rem;
      height: auto;
      align-content: center;
      justify-items: center;
      gap: var(--button-gap, 0.2rem);
      padding: var(--button-padding, 0.25rem);
    }

    &.labeled svg {
      width: var(--icon-size, 1.4rem);
      height: var(--icon-size, 1.4rem);
    }
  }

  .label {
    padding: 0 0.2em 0.08em;
    border-radius: 0.1em;
    color: var(--label-color, var(--border));
    background: linear-gradient(transparent 52%, var(--marker, rgb(255 255 255 / 0.88)) 52%);
    font-size: var(--label-size, 0.75rem);
    line-height: 1;
    white-space: nowrap;
  }
`;

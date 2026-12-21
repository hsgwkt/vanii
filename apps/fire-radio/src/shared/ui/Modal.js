import elii from 'elii';
import { Button } from './Button.js';
import { Icon } from './Icon.js';

const { html, css } = elii(import.meta.url);

let serial = 0;

/**
 * 接続済みで閉じている dialog を開く。
 * @param {HTMLDialogElement} element
 */
export function showModal(element) {
  if (!element.isConnected || element.open) return;
  element.showModal();
}

/**
 * 共通モーダルの殻。淡め有彩色暗幕、チル浮き開閉、右上角はみ出し丸の閉じるボタン（dismiss 時）を提供する。
 * 外観の器（ラジオ筐体／本／ログ用紙）は content 側が描く。
 *
 * @param {{ dismiss: boolean, onShow?: () => void, content: Node }} options
 * @returns {HTMLDialogElement}
 */
export function Modal({ dismiss, onShow, content }) {
  const id = nextId();
  const dialog = /** @type {HTMLDialogElement} */ (
    html`
  <dialog class="dialog" closedby=${dismiss ? 'any' : 'none'} id=${id} tabindex="-1" autofocus>
    <div class="frame">
      ${content}
      ${
        dismiss
          ? html`
        <div class="close-holder">
          ${Button({
            label: '閉じる',
            command: 'close',
            commandfor: id,
            children: html`<span class="close-icon" aria-hidden="true">${Icon('close')}</span>`,
          })}
        </div>`
          : null
      }
    </div>
  </dialog>`
  );
  for (const button of dialog.querySelectorAll('button[command="close"]')) {
    if (!button.getAttribute('commandfor')) button.setAttribute('commandfor', id);
  }

  dialog.addEventListener('beforetoggle', (event) => {
    if (!(event instanceof ToggleEvent) || event.newState !== 'open') return;
    onShow?.();
  });
  return dialog;
}

function nextId() {
  serial += 1;
  return `modal-${serial}`;
}

css`
  .dialog {
    width: min(21rem, calc(100% - 2.2rem));
    max-height: calc(100vh - 2.2rem);
    max-height: calc(100dvh - 2.2rem);
    margin: auto;
    padding: 0;
    border: none;
    background: transparent;
    color: inherit;
    overflow: visible;
    pointer-events: auto;
    opacity: 0;
    transform: translateY(0.65rem);
    transition:
      opacity 180ms ease-out,
      transform 180ms ease-out,
      overlay 180ms ease-out allow-discrete,
      display 180ms ease-out allow-discrete;

    &::backdrop {
      background: rgb(from var(--photo-shadow, #3c497a) r g b / 0.2);
      opacity: 0;
      transition:
        opacity 180ms ease-out,
        overlay 180ms ease-out allow-discrete,
        display 180ms ease-out allow-discrete;
    }

    &[open] {
      opacity: 1;
      transform: translateY(0);

      &::backdrop {
        opacity: 1;
      }
    }

    &:focus {
      outline: none;
    }
  }

  @starting-style {
    .dialog[open] {
      opacity: 0;
      transform: translateY(0.65rem);
    }

    .dialog[open]::backdrop {
      opacity: 0;
    }
  }

  .frame {
    position: relative;
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - 2.2rem);
    max-height: calc(100dvh - 2.2rem);
  }

  .close-holder {
    position: absolute;
    top: -0.62rem;
    right: -0.62rem;
    z-index: 10;

    > button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.72rem;
      height: 1.72rem;
      border-radius: 50%;
      background: #fff;
      border: 0.1rem solid var(--border);
      box-shadow: 0 0 0 0.09rem #fff;
      color: var(--border);
    }
  }

  .close-icon {
    display: block;
    width: 0.82rem;
    height: 0.82rem;

    > svg {
      width: 100%;
      height: 100%;
    }
  }
`;

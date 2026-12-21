import elii, { computed, untrack } from 'elii';
import { helpListIndex, unlockedCatalog } from '../game/help.js';
import { goto, helpUnlocked } from '../app/model.js';
import { Cloud } from './Cloud.js';
import { IconButton } from './ui/IconButton.js';
import { showModal } from './ui/Modal.js';
import { Help } from './modals/Help.js';
import { Settings } from './modals/Settings.js';

const { html, css } = elii(import.meta.url);

/**
 * @param {boolean} showBack
 * @param {Spec | null} spec
 * @param {Element | null} [heading]
 * @param {(() => void) | null} [onShare]
 * @param {boolean | import('elii').Signal<boolean>} [shareDisabled]
 */
export function Header(showBack, spec, heading, onShare = null, shareDisabled = false) {
  const settings = Settings();
  const help = computed(() => {
    const ids = unlockedCatalog(helpUnlocked.get().ids);
    return untrack(() => Help({ ids, start: helpListIndex(ids, spec), mode: 'list' }));
  });
  return html`
  <header class="header">
    ${Cloud('top-left')}
    ${Cloud('top-right', { trim: onShare == null ? 24 : 0 })}
    <div class="container">
      <div class="start" hidden=${!showBack}>
        ${IconButton({
          icon: 'back',
          label: '戻る',
          text: '戻る',
          border: true,
          onclick: () => goto('title'),
        })}
      </div>
      <div class="heading">${heading ?? null}</div>
      <div class="end">
        ${
          onShare == null
            ? null
            : IconButton({
                icon: 'share',
                label: 'シェア',
                text: 'シェア',
                border: true,
                disabled: shareDisabled,
                onclick: onShare,
              })
        }
        ${IconButton({
          icon: 'settings',
          label: '設定',
          text: '設定',
          border: true,
          command: 'show-modal',
          commandfor: settings.id,
        })}
        ${IconButton({
          icon: 'help',
          label: 'ヘルプ',
          text: 'ヘルプ',
          border: true,
          onclick: () => showModal(help.get()),
        })}
      </div>
    </div>
    ${settings}
    ${help}
  </header>`;
}

css`
  .header {
    position: relative;
    z-index: 0;
    pointer-events: none;
  }

  .container {
    position: relative;
    z-index: 1;
    display: flex;
    gap: 0.5rem;
    align-items: center;
    width: 100%;
    padding: 0.35rem 0.5rem;
    --icon-color: var(--note-bg, #fff3a8);
    --icon-size: 1.2rem;
    --label-size: 0.6rem;
    --button-padding: 0.15rem 0.2rem;
    --button-gap: 0.15rem;
  }

  .start,
  .end {
    display: flex;
    gap: 0.2rem;
    align-self: start;
    flex: none;
    pointer-events: auto;
  }

  .heading {
    flex: auto;
    min-width: 0;
  }
`;

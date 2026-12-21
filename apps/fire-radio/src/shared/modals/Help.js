import elii, { computed, state, untrack } from 'elii';
import { helpUnlocked } from '../../app/model.js';
import { helpPage, pendingHelp, unlockedCatalog } from '../../game/help.js';
import { Button } from '../ui/Button.js';
import { Icon } from '../ui/Icon.js';
import { Modal, showModal } from '../ui/Modal.js';
import { HelpPageBody } from './HelpPages.js';

const { html, css } = elii(import.meta.url);

/**
 * ヘルプ（ノート／レポート用紙デザイン）。
 * 全ページを CSS グリッド（1 / 1）で重ねて最大高さへ揃え、長文ページのみ内部スクロールする。
 *
 * @param {{ ids: HelpId[], start: number, mode: HelpMode }} props
 */
export function Help({ ids, start, mode }) {
  const index = state(start);
  const intro = mode === 'intro';
  const single = mode === 'single';
  const many = ids.length > 1;
  const showPager = !single && (!intro || many);
  const closing = () => intro && index.get() >= ids.length - 1;

  /**
   * @param {number} delta
   */
  const shift = (delta) => {
    const next = index.get() + delta;
    if (next < 0 || next >= ids.length) return;
    index.set(next);
  };

  /** @type {HTMLElement[]} */
  const scrolls = [];

  const panels = ids.map((id, i) => {
    const page = helpPage(id);
    const scroll = /** @type {HTMLElement} */ (
      html`
    <div class="scroll">
      ${HelpPageBody(id)}
    </div>`
    );
    scrolls.push(scroll);
    return html`
    <div class=${computed(() => ({ panel: true, inactive: index.get() !== i }))} inert=${computed(() => index.get() !== i)}>
      <div class="header">
        <h2 class="title">${page?.title ?? ''}</h2>
      </div>
      ${scroll}
    </div>`;
  });

  const dialog = Modal({
    dismiss: !intro,
    onShow() {
      index.set(start);
      for (const el of scrolls) {
        el.scrollTop = 0;
      }
    },
    content: html`
    <div class="book">
      <div class="punch-hole" aria-hidden="true"></div>
      <div class="page">
        <div class="stage">
          ${panels}
        </div>
        ${
          single
            ? null
            : html`
          <div class=${{ nav: true, 'single-action': !showPager }}>
            ${
              showPager
                ? html`
              <div class="nav-slot">
                ${Button({
                  label: '戻る',
                  disabled: computed(() => index.get() === 0),
                  onclick: () => shift(-1),
                  children: html`<span class="nav-icon" aria-hidden="true">${Icon('prev')}</span>`,
                })}
              </div>`
                : null
            }
            ${showPager ? html`<span class="index">${computed(() => index.get() + 1)} / ${ids.length}</span>` : null}
            <div class="nav-slot end">
              ${Button({
                label: '閉じる',
                hidden: computed(() => !closing()),
                command: 'close',
                children: html`<span class="close-text">閉じる</span>`,
              })}
              ${Button({
                label: '進む',
                hidden: computed(closing),
                disabled: computed(() => !intro && index.get() >= ids.length - 1),
                onclick: () => shift(1),
                children: html`<span class="nav-icon" aria-hidden="true">${Icon('next')}</span>`,
              })}
            </div>
          </div>`
        }
      </div>
    </div>`,
  });

  return dialog;
}

css`
  .book {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    max-height: 100%;
    background-color: #fffef9;
    border: 0.1rem solid var(--border);
    border-radius: 0.16rem;
    box-shadow:
      0 0 0 0.09rem #fff,
      0.34rem 0.34rem 0 0.09rem var(--photo-shadow, #3c497a);
    overflow: hidden;

    &::before {
      content: '';
      position: absolute;
      inset: 0.45rem 0.35rem 0.55rem;
      z-index: 0;
      background-image:
        linear-gradient(to right, rgb(from var(--border) r g b / 0.07) 0.06rem, transparent 0.06rem),
        linear-gradient(to bottom, rgb(from var(--border) r g b / 0.07) 0.06rem, transparent 0.06rem);
      background-size: 1.25rem 1.25rem;
      background-origin: border-box;
      background-position: 0 0;
      background-repeat: repeat;
      border: 0.07rem solid rgb(from var(--border) r g b / 0.24);
      pointer-events: none;
    }
  }

  .punch-hole {
    position: absolute;
    top: 0.48rem;
    left: 0.46rem;
    z-index: 2;
    width: 0.68rem;
    height: 0.68rem;
    border-radius: 50%;
    border: 0.09rem solid var(--border);
    background: color-mix(in srgb, var(--border) 14%, #e5e8f0);
    box-shadow: inset 0.06rem 0.06rem 0 rgb(0 0 0 / 0.14);
    pointer-events: none;
  }

  .page {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    max-height: calc(100vh - 2.4rem);
    max-height: calc(100dvh - 2.4rem);
  }

  .stage {
    flex: 1 1 auto;
    min-height: 0;
    display: grid;
    overflow: hidden;
  }

  .panel {
    grid-area: 1 / 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    &.inactive {
      visibility: hidden;
      pointer-events: none;

      .scroll {
        overflow: hidden;
      }
    }
  }

  .header {
    flex: none;
    padding: 0.95rem 0.95rem 0.42rem 1.48rem;
  }

  .title {
    margin: 0;
    padding-bottom: 0.4rem;
    border-bottom: 0.08rem solid rgb(from var(--border) r g b / 0.32);
    font-size: 0.96rem;
    color: var(--border);
  }

  .scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 0.35rem 0.95rem 0.85rem;
  }

  .nav {
    flex: none;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 0.55rem;
    padding: 0.45rem 0.95rem 0.7rem;

    &.single-action {
      grid-template-columns: 1fr 1fr;

      .end {
        grid-column: 2;
      }
    }
  }

  .nav-slot {
    display: flex;

    > button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 2rem;
      padding: 0 0.6rem;
      border-radius: 0.42rem;
      color: var(--border);
      font-size: 0.76rem;

      &:disabled {
        color: #c9c5bb;
      }
    }

    > button[command='close'] {
      border: 0.1rem solid var(--border);
      color: var(--border);
      font-weight: 700;
    }
  }

  .nav-icon {
    display: block;
    width: 0.95rem;
    height: 0.95rem;

    > svg {
      width: 100%;
      height: 100%;
    }
  }

  .close-text {
    letter-spacing: 0.04em;
  }

  .index {
    font-size: 0.74rem;
    color: var(--border);
    opacity: 0.68;
    font-variant-numeric: tabular-nums;
    text-align: center;
    padding-inline: 0.2rem;
  }
`;

/**
 * ステージ開始時に見せる導入ヘルプを準備する。
 * `dialog` をテンプレートへ配置しておき、画面と盤面が揃ってから `open()` で解放記録と表示を行う。
 * 未解放ページがなければ null を返す。
 *
 * @param {{ stageInfo: Stage, spec: Spec }} options
 * @returns {{ dialog: HTMLDialogElement, open: () => void } | null}
 */
export function IntroHelp({ stageInfo, spec }) {
  const pending = untrack(() => pendingHelp({ ...stageInfo, spec }, helpUnlocked.get().ids));
  if (pending.length === 0) return null;
  const dialog = Help({ ids: pending, start: 0, mode: 'intro' });
  let opened = false;
  return {
    dialog,
    open() {
      if (opened) return;
      opened = true;
      untrack(() => {
        helpUnlocked.set({ ids: unlockedCatalog([...helpUnlocked.get().ids, ...pending]) });
        showModal(dialog);
      });
    },
  };
}

/**
 * ステージで使えるヒント・メモを返す。
 * @param {Stage} stageInfo
 * @returns {{ assist: boolean, memo: boolean }}
 */
export function unlockedTools(stageInfo) {
  const ids = helpUnlocked.get().ids;
  return {
    assist: stageInfo.assist !== false && ids.includes('assist'),
    memo: stageInfo.memo !== false && ids.includes('memo'),
  };
}

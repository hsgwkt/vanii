import elii, { computed, state } from 'elii';
import { entriesFor } from '../game/history.js';
import { getStage } from '../game/stages.js';
import { Modal, showModal } from '../shared/ui/Modal.js';
import { LogRows } from './LogList.js';

const { html, css } = elii(import.meta.url);

/**
 * フルプレイ履歴モーダル。open に空文字を渡すと全体ログ、ステージキーを渡すとそのステージのログを出す。
 * 既存ログ用紙に準拠し、上が過去・下が最新で並べてデフォルト表示位置を最下段にする。
 *
 * @param {{
 *   saves: Saves,
 *   history: PlayHistory,
 *   onOpenEntry: (entry: HistoryEntry) => void,
 * }} props
 * @returns {{ dialog: HTMLDialogElement, open: (stageKey: string) => void }}
 */
export function LogModal({ saves, history, onOpenEntry }) {
  const target = state('');
  const entries = computed(() => entriesFor(history, target.get()));
  const clearedCount = computed(() => entries.get().filter((entry) => entry.clearedAt != null).length);

  const body = /** @type {HTMLElement} */ (
    html`
  <div class="body">
    ${computed(() => {
      const key = target.get();
      const list = entries.get();
      if (list.length === 0) return html`<p class="empty">まだ記録がありません</p>`;
      return LogRows({
        entries: list.slice().reverse(),
        showStageName: key === '',
        saves,
        onOpenEntry: (entry) => {
          dialog.close();
          onOpenEntry(entry);
        },
      });
    })}
  </div>`
  );

  const scrollToBottom = () => {
    body.scrollTop = body.scrollHeight;
  };

  const dialog = Modal({
    dismiss: true,
    onShow() {
      requestAnimationFrame(scrollToBottom);
    },
    content: html`
    <div class="log-modal">
      <div class="head">
        <h2 class="title">
          ${computed(() => {
            const key = target.get();
            return key === '' ? 'ログ' : `ログ ${getStage(key).name}`;
          })}
        </h2>
        ${computed(() => {
          const count = clearedCount.get();
          return count > 0 ? html`<span class="clears">クリア ${count}</span>` : null;
        })}
      </div>
      ${body}
    </div>`,
  });

  return {
    dialog,
    open(stageKey) {
      target.set(stageKey);
      showModal(dialog);
    },
  };
}

css`
  .log-modal {
    position: relative;
    display: flex;
    flex-direction: column;
    max-height: calc(100vh - 2.4rem);
    max-height: calc(100dvh - 2.4rem);
    background: #fffdf7;
    border: 0.09rem solid var(--border);
    box-shadow:
      0 0 0 0.09rem #fff,
      0.32rem 0.32rem 0 0.09rem var(--photo-shadow, #3c497a);
    overflow: hidden;

    &::before,
    &::after {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      width: 0.78rem;
      pointer-events: none;
      background-image: radial-gradient(
        circle at center,
        #e8e5dd 0 0.12rem,
        rgb(150 145 134 / 0.56) 0.125rem 0.17rem,
        transparent 0.18rem
      );
      background-size: 0.78rem 0.92rem;
      background-position: center 0.32rem;
      background-repeat: repeat-y;
    }

    &::before {
      left: 0;
      border-right: 0.06rem dashed rgb(150 145 134 / 0.36);
    }

    &::after {
      right: 0;
      border-left: 0.06rem dashed rgb(150 145 134 / 0.36);
    }
  }

  .head {
    flex: none;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.5rem;
    margin: 0.85rem 1.05rem 0;
    padding-bottom: 0.42rem;
    border-bottom: 0.1rem solid #969186;
  }

  .title {
    margin: 0;
    padding-left: 0.28rem;
    font-size: 0.9rem;
    color: var(--border);
  }

  .clears {
    font-size: 0.65rem;
    color: var(--border);
    opacity: 0.68;
    white-space: nowrap;
  }

  .body {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 0 1.05rem 0.7rem;
  }

  .empty {
    margin: 0;
    padding: 1.5rem 0;
    text-align: center;
    font-size: 0.75rem;
    color: var(--border);
    opacity: 0.68;
  }
`;

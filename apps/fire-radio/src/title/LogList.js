import elii from 'elii';
import { formatDailySeedDate } from '../game/challenge.js';
import { formatDuration, formatIsoDate, hasStageTime } from '../game/progress.js';
import { resumeOf } from '../game/save.js';
import { getStage } from '../game/stages.js';
import { isDaily } from '../game/start.js';
import { MiniClearStamp } from '../shared/OnAirStamp.js';
import { Button } from '../shared/ui/Button.js';
import { Icon } from '../shared/ui/Icon.js';

const { html, css } = elii(import.meta.url);

/**
 * プレイ履歴（ログ用紙・フル履歴モーダル共通）の行リスト。
 * 行全体がクリック対象で、お気に入りアイコン枠・年月日・（全体ログ時のみ）ステージ名・破線丸クリア印枠・時間（未クリア時は `--:--`）を縦に揃えて左寄せ、
 * 右端に中断データ一致時のバッジ＋実行アイコン（▶）を置く。
 *
 * @param {{
 *   entries: HistoryEntry[],
 *   showStageName: boolean,
 *   saves: Saves,
 *   onOpenEntry: (entry: HistoryEntry) => void,
 * }} props
 */
export function LogRows({ entries, showStageName, saves, onOpenEntry }) {
  return html`
  <div class=${{ rows: true, 'with-stage': showStageName }}>
    ${entries.map((entry) => logRow(entry, showStageName, saves, onOpenEntry))}
  </div>`;
}

/**
 * @param {HistoryEntry} entry
 * @param {boolean} showStageName
 * @param {Saves} saves
 * @param {(entry: HistoryEntry) => void} onOpenEntry
 */
function logRow(entry, showStageName, saves, onOpenEntry) {
  const stage = getStage(entry.stage);
  const dateText = (isDaily(stage) ? formatDailySeedDate(entry.seed) : null) ?? formatIsoDate(entry.clearedAt ?? entry.playedAt);
  const isCleared = entry.clearedAt != null;
  const isFav = entry.favorite === true;
  const level = entry.assisted ? 'assisted' : 'clean';
  const showTime = isCleared && entry.elapsedMs != null && hasStageTime(stage);
  const hasSaved = !isCleared && resumeOf(saves, entry.stage, entry.seed) != null;
  const statusLabel = isCleared
    ? level === 'clean'
      ? 'アシストなしでクリア'
      : 'アシストありでクリア'
    : hasSaved
      ? '中断データあり'
      : '未クリア';
  const favLabel = isFav ? 'お気に入り、' : '';

  return html`
  <div class="row">
    ${Button({
      label: `${favLabel}${stage.name} ${dateText}、${statusLabel}、開く`,
      onclick: () => onOpenEntry(entry),
      children: [
        html`<span class="fav-slot" aria-hidden="true">${isFav ? Icon('favorite', { sticker: true }) : null}</span>`,
        html`<span class="date">${dateText}</span>`,
        showStageName ? html`<span class="stage-name">${stage.name}</span>` : null,
        html`
        <span class="stamp-slot" aria-hidden="true">
          ${isCleared ? html`<span class="stamp-mark">${MiniClearStamp(level)}</span>` : null}
        </span>`,
        isCleared
          ? html`<span class="time">${showTime ? formatDuration(entry.elapsedMs ?? 0) : ''}</span>`
          : html`<span class="time unplayed">--:--</span>`,
        html`
        <span class="tail">
          ${hasSaved ? html`<span class="saved-note">(中断あり)</span>` : null}
          <span class="run-icon" aria-hidden="true">${Icon('play')}</span>
        </span>`,
      ],
    })}
  </div>`;
}

css`
  .rows {
    display: grid;
    grid-template-columns: auto auto auto auto 1fr;
    column-gap: 0.24rem;

    &.with-stage {
      grid-template-columns: auto auto minmax(0, auto) auto auto 1fr;
    }
  }

  .row {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: subgrid;
    border-bottom: 0.07rem dotted rgb(150 145 134 / 0.45);

    > button {
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: subgrid;
      align-items: center;
      min-height: 1.55rem;
      padding: 0.18rem 0.06rem;
      font-size: 0.6rem;
      text-align: left;
    }
  }

  .fav-slot {
    position: relative;
    display: inline-flex;
    align-items: center;
    width: 0.42rem;
    height: 0.92rem;
    color: #cf5663;

    > svg {
      position: absolute;
      left: -0.34rem;
      top: 50%;
      width: 0.88rem;
      height: 0.88rem;
      transform: translateY(-50%) rotate(-10deg);
    }
  }

  .date {
    font-family: var(--font-print);
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    font-variant-numeric: tabular-nums;
    text-box-trim: trim-end;
    text-box-edge: text alphabetic;
    color: var(--unit-shadow, var(--border));
    opacity: 0.7;
    white-space: nowrap;
  }

  .stage-name {
    font-weight: 900;
    color: var(--unit-shadow, var(--border));
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* ステージ別ログ（ステージ名なし）では日付とクリア印の間にゆとりを持たせる */
  .date + .stamp-slot {
    margin-left: 0.28rem;
  }

  /* 薄い破線丸のクリア印枠（クリア済みはその上にミニクリア印を重ねる） */
  .stamp-slot {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 0.84rem;
    height: 0.84rem;
    border-radius: 50%;
    border: 0.07rem dashed rgb(150 145 134 / 0.6);
  }

  .stamp-mark {
    position: absolute;
    inset: -0.22rem;
    display: block;
  }

  .time {
    font-family: var(--font-print);
    font-weight: 600;
    font-size: 0.74rem;
    letter-spacing: 0.05em;
    font-variant-numeric: tabular-nums;
    text-box-trim: trim-end;
    text-box-edge: text alphabetic;
    color: var(--unit-shadow, var(--border));
    white-space: nowrap;
  }

  .unplayed {
    color: var(--unit-shadow, var(--border));
    opacity: 0.55;
  }

  .tail {
    justify-self: end;
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }

  .saved-note {
    font-size: 0.44rem;
    line-height: 1;
    color: var(--unit-shadow, var(--border));
    opacity: 0.65;
    white-space: nowrap;
  }

  .run-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 0.56rem;
    height: 0.56rem;
    color: var(--unit-shadow, var(--border));
    opacity: 0.78;
    flex: none;

    > svg {
      width: 100%;
      height: 100%;
    }
  }
`;

import elii, { computed } from 'elii';
import { entriesFor } from '../game/history.js';
import { clearCount, completionLevel, formatDuration, hasStageTime, openedStageCount, recordOf } from '../game/progress.js';
import { getStage, stageList } from '../game/stages.js';
import { playState } from '../game/start.js';
import { OnAirStamp, starPoints } from '../shared/OnAirStamp.js';
import { skySvgDataUrl } from '../shared/sky-svg.js';
import { themeFor } from '../shared/themes.js';
import { Button } from '../shared/ui/Button.js';
import { Icon } from '../shared/ui/Icon.js';
import { LogRows } from './LogList.js';

const { html, css } = elii(import.meta.url);

const LCD_STAR_POINTS = starPoints(6, 6.2, 5.1);

/**
 * 常時表示のステージシート。
 * ラジオユニット本体（単色フラット）と外側の紙（ポラロイド写真・独立横罫線ログ用紙）で構成する。
 * 縦・横とも position: fixed で画面下へ固定し、横画面はノート右カラム位置（ログ → 写真 → ラジオ）へ揃える。
 *
 * @param {{
 *   selected: import('elii').Signal<string>,
 *   progress: import('elii').Signal<Progress>,
 *   started: import('elii').Signal<boolean>,
 *   baseArea?: string,
 *   initialSeed: number,
 *   saves: Saves,
 *   history: PlayHistory,
 *   onStart: (key: string, seed?: number) => void,
 *   onClose: () => void,
 *   onOpenEntry: (entry: HistoryEntry) => void,
 *   onOpenLog: (stageKey: string) => void,
 * }} props
 */
export function StageSheet({
  selected,
  progress,
  started,
  baseArea = 'tutorial',
  initialSeed,
  saves,
  history,
  onStart,
  onClose,
  onOpenEntry,
  onOpenLog,
}) {
  const vm = computed(() => {
    const key = selected.get();
    const prog = progress.get();
    const stage = key === '' ? null : getStage(key);
    const theme = stage == null ? themeFor(baseArea) : themeFor(stage.area);
    const choice = stage == null ? null : playState(stage, saves, history, initialSeed);
    const saved = choice?.saved ?? null;
    const todayClear = choice?.todayClear ?? null;
    const previewSeed = choice?.previewSeed ?? initialSeed;
    const record = stage == null ? null : recordOf(prog, stage.key);
    const logs = entriesFor(history, key);
    const bestMs = stage != null && record?.bestMs != null && hasStageTime(stage) ? record.bestMs : null;
    const clearedTotal = clearCount(prog);
    return {
      key,
      prog,
      stage,
      theme,
      saved,
      todayClear,
      previewSeed,
      record,
      logs,
      bestText: bestMs == null ? null : formatDuration(bestMs),
      clearedTotal,
      stageTotal: openedStageCount(prog, stageList),
      completion: completionLevel(prog, stageList),
    };
  });

  const restart = () => {
    const key = selected.get();
    if (key !== '') onStart(key);
  };

  /**
   * クリック時点の現在日付でデイリーの当日判定を行い、再開・結果閲覧・新規開始を振り分ける。
   */
  const play = () => {
    const key = selected.get();
    if (key === '') return;
    const stage = getStage(key);
    const choice = playState(stage, saves, history, initialSeed);
    if (choice.action === 'review') {
      onOpenEntry(choice.todayClear);
      return;
    }
    onStart(key, choice.seed);
  };

  return html`
  <aside
    class=${computed(() => ({ sheet: true, standby: !started.get(), reveal: started.get() }))}
    inert=${computed(() => !started.get())}
    aria-label="ステージ操作パネル"
  >
    ${computed(() => {
      const data = vm.get();
      const { stage, theme, previewSeed, record, logs, bestText } = data;
      const showLog = logs.length > 0 || bestText != null;
      const recentAsc = logs.slice(0, 3).reverse();
      const clearLevel = record?.clear ?? null;
      const stampDate = record?.clearDate ?? '';

      return html`
      <div
        class="stack"
        style=${{
          '--unit-shadow': theme.photoShadow,
          '--unit-marker-fill': theme.markerFill,
          '--unit-select': theme.select,
          '--unit-select-edge': theme.selectEdge,
        }}
      >
        ${
          showLog
            ? html`
              <section class="log-paper" aria-label="ログ">
                <div class="log-head">
                  <div class="log-head-left">
                    <span class="log-title">ログ</span>
                    ${bestText != null ? html`<span class="best-badge">BEST ${bestText}</span>` : null}
                  </div>
                  ${Button({
                    label: 'すべてのログを見る',
                    onclick: () => onOpenLog(stage?.key ?? ''),
                    children: html`<span class="log-all">すべて見る ›</span>`,
                  })}
                </div>
                ${
                  recentAsc.length > 0
                    ? LogRows({
                        entries: recentAsc,
                        showStageName: stage == null,
                        saves,
                        onOpenEntry,
                      })
                    : null
                }
              </section>`
            : null
        }

        <div class="upper-row">
          <div class="photo-slot">
            ${
              stage == null
                ? null
                : html`
                  <div class="polaroid" style=${{ '--p-shadow': theme.photoShadow }}>
                    <div class="close-holder">
                      ${Button({
                        label: 'ステージ選択を閉じる',
                        onclick: onClose,
                        children: html`<span class="close-icon" aria-hidden="true">${Icon('close')}</span>`,
                      })}
                    </div>
                    <div class="photo-sky">
                      <img
                        class="photo-sky-img"
                        src=${skySvgDataUrl(stage.area, stage.key, previewSeed)}
                        alt=""
                        aria-hidden="true"
                        draggable="false"
                      />
                    </div>
                    <div class="photo-caption">
                      <span class="photo-name">${stage.name}</span>
                      <span class="photo-sub">${stage.subtitle}</span>
                      ${
                        clearLevel != null
                          ? html`
                            <div class="photo-stamp">
                              ${OnAirStamp({ level: clearLevel, date: stampDate, animate: false })}
                            </div>`
                          : null
                      }
                    </div>
                  </div>`
            }
          </div>

          ${
            showLog
              ? html`
                <div class="log-chip-slot">
                  ${Button({
                    label: 'ログを開く',
                    onclick: () => onOpenLog(stage?.key ?? ''),
                    children: html`
                    <span class="log-chip">
                      <span class="log-chip-icon" aria-hidden="true">${Icon('log')}</span>
                      ${stage != null && bestText != null ? html`<span class="log-chip-best">BEST ${bestText}</span>` : html`<span>ログ</span>`}
                      <span class="log-chip-arrow" aria-hidden="true">›</span>
                    </span>`,
                  })}
                </div>`
              : null
          }
        </div>

        <div class="radio-unit">
          <div class="tower-anchor" aria-hidden="true">${Icon('tower')}</div>
          ${radioBodyView(data, restart, play)}
        </div>
      </div>`;
    })}
  </aside>`;
}

/**
 * 常時表示の灰液晶（ON AIR＋クリア数）・スピーカードット・2 ボタン（小丸 RESTART＋カプセル PLAY）。
 * 未選択時は両ボタン無効。セーブなし時は PLAY（▶）のみ有効、セーブあり時は RESTART（↺）と PLAY（|▶）の両方が有効。
 * デイリーで当日クリア済み（かつ当日セーブなし）のときは PLAY で今日の結果閲覧を開き、RESTART で当日問題を最初から再走できる。
 *
 * @param {{
 *   stage: Stage | null,
 *   saved: SaveRecord | null,
 *   todayClear: HistoryEntry | null,
 *   clearedTotal: number,
 *   stageTotal: number,
 *   completion: CompletionLevel,
 * }} data
 * @param {() => void} restart
 * @param {() => void} play
 */
function radioBodyView(data, restart, play) {
  const { stage, saved, todayClear, clearedTotal, stageTotal, completion } = data;
  const playDisabled = stage == null;
  const isSaved = stage != null && saved != null;
  const isDailyCleared = !isSaved && todayClear != null;
  const resetDisabled = !(isSaved || isDailyCleared);
  const playIcon = isSaved || isDailyCleared ? 'resume' : 'play';
  const playText = isSaved ? 'RESUME' : isDailyCleared ? 'RESULT' : 'PLAY';
  const playLabel = playDisabled
    ? 'ステージを選んでプレイ'
    : isSaved
      ? 'つづきから再開する'
      : isDailyCleared
        ? '今日の結果を見る'
        : 'このステージをはじめる';
  const isAllComplete = completion !== 'none';
  const isCleanComplete = completion === 'clean';
  const lcdAriaLabel = isCleanComplete
    ? `完全クリア ${clearedTotal} / ${stageTotal}`
    : isAllComplete
      ? `全ステージクリア ${clearedTotal} / ${stageTotal}`
      : `クリア数 ${clearedTotal} / ${stageTotal}`;

  return [
    html`
    <div class="lcd" aria-label=${lcdAriaLabel}>
      <div class="lcd-inner">
        <span class="lcd-onair" aria-hidden="true">
          ${
            isCleanComplete
              ? html`
                <svg class="lcd-star" viewBox="0 0 12 12">
                  <polygon points=${LCD_STAR_POINTS} />
                </svg>`
              : html`<span class="lcd-dot"></span>`
          }
          <span>${isAllComplete ? 'ALL ON AIR' : 'ON AIR'}</span>
        </span>
        <span class="lcd-num">${clearedTotal}<span class="lcd-sep">/</span>${stageTotal}</span>
      </div>
    </div>`,
    html`<div class="speaker-dots" aria-hidden="true"></div>`,
    html`
    <div class="btn-area">
      <div class="reset-slot">
        ${Button({
          label: 'はじめからやり直す',
          disabled: resetDisabled,
          onclick: restart,
          children: html`<span class="reset-icon" aria-hidden="true">${Icon('again')}</span>`,
        })}
        <span class=${{ 'reset-lbl': true, dim: resetDisabled }} aria-hidden="true">RESTART</span>
      </div>
      <div class="play-slot">
        ${Button({
          label: playLabel,
          disabled: playDisabled,
          onclick: play,
          children: [
            html`<span class=${{ 'play-icon': true, nudge: playIcon === 'play' }} aria-hidden="true">${Icon(playIcon)}</span>`,
            html`<span class="play-lbl" aria-hidden="true">${playText}</span>`,
          ],
        })}
      </div>
    </div>`,
  ];
}

css`
  /* 縦画面：下端 fixed。常に基本幅（17.5rem）で、画面幅が足りないときだけ縮む。 */
  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 1.5rem;
    z-index: 20;
    width: min(17.5rem, calc(100% - 1.4rem));
    margin-inline: auto;
    pointer-events: none;

    &.standby {
      opacity: 0;
    }

    &.reveal {
      animation: sheet-reveal 280ms cubic-bezier(0.22, 1, 0.36, 1);
    }
  }

  @keyframes sheet-reveal {
    0% {
      opacity: 0;
      translate: 0 0.45rem;
    }

    100% {
      opacity: 1;
      translate: 0 0;
    }
  }

  @keyframes card-enter {
    0% {
      opacity: 0;
      transform: translateX(0.85rem) rotate(calc(var(--card-rot, 0deg) + 2deg));
    }

    100% {
      opacity: 1;
      transform: translateX(0) rotate(var(--card-rot, 0deg));
    }
  }

  @keyframes paper-enter {
    0% {
      opacity: 0;
      transform: translateY(0.45rem);
    }

    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes chip-enter {
    0% {
      opacity: 0;
      transform: translateY(0.45rem) rotate(calc(var(--card-rot, 0deg) - 1.5deg));
    }

    100% {
      opacity: 1;
      transform: translateY(0) rotate(var(--card-rot, 0deg));
    }
  }

  .stack {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
  }

  /* 横画面用フルログ用紙（縦画面では非表示、代わりに右上の独立メモ紙片を出す） */
  .log-paper {
    display: none;
  }

  .upper-row {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 0.5rem;
    padding-inline: 0.2rem;
    pointer-events: none;
  }

  .photo-slot,
  .log-chip-slot {
    pointer-events: auto;
  }

  .close-holder {
    position: absolute;
    top: -0.55rem;
    right: -0.55rem;
    z-index: 5;

    > button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.35rem;
      height: 1.35rem;
      border-radius: 50%;
      background: #fff;
      border: 0.1rem solid var(--p-shadow, var(--border));
      box-shadow: 0 0 0 0.09rem #fff;
      color: var(--p-shadow, var(--border));
    }
  }

  .close-icon {
    display: block;
    width: 0.72rem;
    height: 0.72rem;

    > svg {
      width: 100%;
      height: 100%;
    }
  }

  .polaroid {
    --card-rot: -3.2deg;
    position: relative;
    width: 6.4rem;
    background: #fff;
    border: 0.08rem solid var(--p-shadow, var(--border));
    padding: 0.25rem 0.25rem 0.3rem;
    box-shadow:
      0 0 0 0.09rem #fff,
      0.22rem 0.22rem 0 0.09rem var(--p-shadow, #3c497a);
    transform: rotate(var(--card-rot));
    animation: card-enter 220ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .photo-sky {
    aspect-ratio: 1;
    overflow: hidden;
    border: 0.06rem solid rgb(0 0 0 / 0.1);
  }

  .photo-sky-img {
    display: block;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .photo-caption {
    position: relative;
    display: flex;
    align-items: baseline;
    justify-content: flex-start;
    gap: 0.3rem;
    padding: 0.45rem 0.12rem 0.08rem;
  }

  .photo-name {
    font-size: 0.65rem;
    font-weight: 900;
    line-height: 1;
    color: var(--p-shadow, var(--border));
    flex: none;
  }

  .photo-sub {
    font-size: 0.48rem;
    font-weight: 700;
    color: var(--p-shadow, var(--border));
    opacity: 0.75;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .photo-stamp {
    position: absolute;
    right: -0.08rem;
    bottom: -0.08rem;
    width: 3.4rem;
    height: 1.42rem;
    pointer-events: none;
    --stamp-right: 0;
    --stamp-bottom: 0;
    --stamp-width: 3.4rem;
    --stamp-height: 1.42rem;
  }

  /* 縦画面の独立 4 辺枠ログメモ紙片 */
  .log-chip {
    --card-rot: 1.5deg;
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.26rem 0.55rem;
    background: #fffdf5;
    border: 0.08rem solid var(--unit-shadow, var(--border));
    box-shadow:
      0 0 0 0.08rem #fff,
      0.16rem 0.16rem 0 0.08rem var(--unit-shadow, #3c497a);
    transform: rotate(var(--card-rot));
    animation: chip-enter 220ms cubic-bezier(0.22, 1, 0.36, 1) 35ms both;
    font-size: 0.56rem;
    font-weight: 900;
    color: var(--unit-shadow, var(--border));
    white-space: nowrap;
  }

  .log-chip-icon {
    display: inline-block;
    width: 0.72rem;
    height: 0.72rem;
    flex: none;

    > svg {
      width: 100%;
      height: 100%;
    }
  }

  .log-chip-best {
    font-family: var(--font-print);
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.05em;
    font-variant-numeric: tabular-nums;
    text-box-trim: trim-end;
    text-box-edge: text alphabetic;
  }

  .log-chip-arrow {
    opacity: 0.75;
  }

  /* ラジオユニット（極薄ツートン筐体・左角丸 0.8rem・右半円・常時灰液晶＋スピーカー＋2 ボタン） */
  .radio-unit {
    --unit-top: #f7f5ee;
    --unit-bot: #e9e6dc;
    --unit-border: var(--unit-shadow, var(--border));
    --unit-h: 3rem;
    --rim: 0.16rem;
    --btn-h: calc(var(--unit-h) - var(--rim) * 2 - 0.22rem);
    pointer-events: auto;
    font-family: var(--font-ui);
    height: var(--unit-h);
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0 var(--rim) 0 0.5rem;
    background: linear-gradient(to bottom, var(--unit-top) 0 48%, var(--unit-bot) 48% 100%);
    border: 0.11rem solid var(--unit-border);
    border-radius: 0.8rem calc(var(--unit-h) / 2) calc(var(--unit-h) / 2) 0.8rem;
    box-shadow:
      0 0 0 0.09rem #fff,
      0.26rem 0.26rem 0 0.09rem var(--unit-shadow, #3c497a);
  }

  .tower-anchor {
    display: flex;
    align-items: center;
    justify-content: center;
    align-self: stretch;
    padding-right: 0.42rem;
    border-right: 0.09rem solid rgb(89 99 125 / 0.42);
    color: var(--unit-shadow, var(--border));
    flex: none;

    > svg {
      width: 0.95rem;
      height: 0.95rem;
    }
  }

  /* 灰液晶（平成レトロ LCD・二重枠）。中身ブロックを中央に置き、ON AIR / ALL ON AIR は数字に対して左揃え。 */
  .lcd {
    width: 4.35rem;
    height: calc(var(--btn-h) - 0.16rem);
    flex: none;
    padding: 0.14rem 0.3rem;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #cfd5cb;
    border: 0.09rem solid #7a837c;
    border-radius: 0.34rem;
    box-shadow:
      inset 0 0 0 0.07rem rgb(255 255 255 / 0.55),
      inset 0 0.12rem 0 #b8bfb5;
    color: #293136;
    font-variant-numeric: tabular-nums;
  }

  .lcd-inner {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.14rem;
  }

  .lcd-onair {
    display: inline-flex;
    align-items: center;
    gap: 0.13rem;
    font-size: 0.34rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    line-height: 1;
    color: #293136;
    white-space: nowrap;
  }

  .lcd-dot {
    width: 0.22rem;
    height: 0.22rem;
    border-radius: 50%;
    background: currentColor;
    flex: none;
  }

  .lcd-star {
    width: 0.34rem;
    height: 0.34rem;
    flex: none;
    fill: currentColor;
    stroke: currentColor;
    stroke-width: 0.9;
    stroke-linejoin: round;
    overflow: visible;
  }

  .lcd-num {
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    line-height: 1;
    white-space: nowrap;
  }

  .lcd-sep {
    opacity: 0.55;
    margin-inline: 0.08rem;
  }

  /* 液晶とボタンの間のスピーカーあしらい */
  .speaker-dots {
    flex: 1;
    min-width: 0.45rem;
    height: 1.75rem;
    opacity: 0.52;
    background-image: radial-gradient(#7d879e 0.075rem, transparent 0.075rem);
    background-size: 0.32rem 0.32rem;
    background-position: center;
  }

  /* 右側ボタン群（小丸 RESTART ＋ 両端円形中カプセル PLAY） */
  .btn-area {
    flex: none;
    display: flex;
    align-items: center;
    gap: 0.34rem;
  }

  .reset-slot {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.14rem;
    flex: none;

    > button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 1.52rem;
      height: 1.52rem;
      padding: 0;
      border-radius: 50%;
      background: #fff;
      border: 0.09rem solid var(--unit-border);
      color: var(--unit-shadow, var(--border));

      &:disabled {
        background: #ebe8de;
        border-color: #b8bac2;
        color: #b7b8be;
      }
    }
  }

  .reset-icon {
    display: block;
    width: 0.74rem;
    height: 0.74rem;

    > svg {
      width: 100%;
      height: 100%;
    }
  }

  .reset-lbl {
    font-size: 0.39rem;
    font-weight: 800;
    letter-spacing: 0.02em;
    color: var(--unit-shadow, var(--border));
    opacity: 0.84;
    line-height: 1;
    white-space: nowrap;

    &.dim {
      color: #b2b3b8;
      opacity: 1;
    }
  }

  .play-slot {
    flex: none;

    > button {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.1rem;
      width: 4.2rem;
      height: var(--btn-h);
      padding: 0 0.4rem;
      border-radius: 999px;
      background:
        linear-gradient(
          var(--unit-marker-fill, rgb(198 184 240 / 0.34)),
          var(--unit-marker-fill, rgb(198 184 240 / 0.34))
        ),
        #fff;
      border: 0.1rem solid var(--unit-border);
      color: var(--unit-select-edge, var(--select-edge, #139172));

      &:not(:disabled) .play-icon {
        color: var(--unit-select, var(--select, #1ec49c));

        > svg path {
          stroke: var(--unit-select-edge, var(--select-edge, #139172));
          stroke-width: 1.4;
          stroke-linejoin: round;
          paint-order: stroke fill;
        }
      }

      &:disabled {
        background: #ebe8de;
        border-color: #b8bac2;
        color: #b7b8be;
      }
    }
  }

  .play-icon {
    display: block;
    width: 0.82rem;
    height: 0.82rem;
    flex: none;

    &.nudge {
      transform: translateX(0.05rem);
    }

    > svg {
      width: 100%;
      height: 100%;
    }
  }

  .play-lbl {
    font-size: 0.42rem;
    font-weight: 800;
    letter-spacing: 0.05em;
    line-height: 1;
    white-space: nowrap;
  }

  /* 横画面：2 カラム枠の右端へ下端 fixed（フッター雲の上で止まる）。ノート右端へ 1rem 重ねる。 */
  @media (orientation: landscape) {
    .sheet {
      bottom: 3rem;
      width: min(37.15rem, calc(100% - 2.4rem));
      display: flex;
      justify-content: flex-end;
    }

    .stack {
      width: 15.2rem;
      gap: 0.65rem;
    }

    .log-paper {
      position: relative;
      display: block;
      pointer-events: auto;
      margin-inline: 0.05rem;
      padding: 0.42rem 0.82rem 0.38rem;
      background: #fffdf7;
      border: 0.08rem solid var(--unit-shadow, var(--border));
      box-shadow:
        0 0 0 0.09rem #fff,
        0.22rem 0.22rem 0 0.09rem var(--unit-shadow, #3c497a);
      animation: paper-enter 220ms cubic-bezier(0.22, 1, 0.36, 1) 35ms both;

      &::before,
      &::after {
        content: '';
        position: absolute;
        top: 0;
        bottom: 0;
        width: 0.62rem;
        pointer-events: none;
        background-image: radial-gradient(
          circle at center,
          #e8e5dd 0 0.11rem,
          rgb(150 145 134 / 0.56) 0.115rem 0.16rem,
          transparent 0.17rem
        );
        background-size: 0.62rem 0.84rem;
        background-position: center 0.18rem;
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

    .log-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.4rem;
      min-height: 1.35rem;
      padding-bottom: 0.2rem;
      border-bottom: 0.06rem solid rgb(150 145 134 / 0.42);
    }

    .log-head-left {
      display: flex;
      align-items: baseline;
      gap: 0.35rem;
      min-width: 0;
    }

    .log-title {
      padding-left: 0.28rem;
      font-size: 0.64rem;
      font-weight: 700;
      color: var(--unit-shadow, var(--border));
      white-space: nowrap;
    }

    .best-badge {
      padding-inline: 0.25rem;
      font-family: var(--font-print);
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      font-variant-numeric: tabular-nums;
      text-box-trim: trim-end;
      text-box-edge: text alphabetic;
      color: #dc3545;
      background: linear-gradient(transparent 58%, rgb(255 224 140 / 0.75) 58% 92%, transparent 92%);
      white-space: nowrap;
    }

    .log-all {
      font-size: 0.56rem;
      font-weight: 900;
      color: var(--unit-shadow, var(--border));
      white-space: nowrap;
    }

    .upper-row {
      display: block;
      padding-inline: 0;
    }

    .log-chip-slot {
      display: none;
    }

    .close-holder {
      top: -0.65rem;
      right: -0.65rem;

      > button {
        width: 1.5rem;
        height: 1.5rem;
      }
    }

    .polaroid {
      --card-rot: -1.8deg;
      width: 9.8rem;
      margin: 0.6rem auto 0 0.2rem;
      padding: 0.42rem 0.42rem 0.38rem;
      box-shadow:
        0 0 0 0.09rem #fff,
        0.26rem 0.26rem 0 0.09rem var(--p-shadow, #3c497a);
    }

    .photo-caption {
      gap: 0.38rem;
      padding: 0.6rem 0.2rem 0.16rem;
    }

    .photo-name {
      font-size: 0.95rem;
    }

    .photo-sub {
      font-size: 0.62rem;
    }

    .photo-stamp {
      right: -0.05rem;
      bottom: -0.1rem;
      width: 4.9rem;
      height: 2.06rem;
      --stamp-width: 4.9rem;
      --stamp-height: 2.06rem;
    }
  }
`;

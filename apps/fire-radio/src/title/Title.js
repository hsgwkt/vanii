import elii, { computed, effect, onCleanup, state, untrack } from 'elii';
import pkg from '../../package.json' with { type: 'json' };
import { goto, history, progress, saves } from '../app/model.js';
import { bgm, se } from '../audio.js';
import { completionLevel, openArea } from '../game/progress.js';
import { dropSave } from '../game/save.js';
import { getStage, stageList, stageMap } from '../game/stages.js';
import { playState, restartSeed } from '../game/start.js';
import { rngSeed } from '../lib/random.js';
import { Footer } from '../shared/Footer.js';
import { Header } from '../shared/Header.js';
import { themeFor, titleThemeStyle } from '../shared/themes.js';
import { Button } from '../shared/ui/Button.js';
import { Background } from './Background.js';
import { LogModal } from './LogModal.js';
import { StageMap } from './StageMap.js';
import { StagePickupOverlay } from './StagePickupOverlay.js';
import { StageSheet } from './StageSheet.js';
import { TitleLogo } from './TitleLogo.js';

const { html, css } = elii(import.meta.url);

/**
 * @param {RouteState} _routeState
 * @param {import('elii').Signal<boolean>} screenReady
 */
export function Title(_routeState, screenReady) {
  const initialSeed = rngSeed();
  const selected = state('');
  const openingArea = state('');
  const saveSnapshot = untrack(() => saves.get());
  const historySnapshot = untrack(() => history.get());
  const lastKey = untrack(() => progress.get().lastStage);
  const baseArea = lastKey != null ? getStage(lastKey).area : 'tutorial';
  const logoDark = themeFor(baseArea).photoShadow;
  const completion = computed(() => completionLevel(progress.get(), stageList));

  effect(() => {
    if (screenReady.get()) bgm.title.play();
  });

  /** @type {ReturnType<typeof setTimeout> | null} */
  let openingTimer = null;
  const clearOpening = () => {
    if (openingTimer != null) {
      clearTimeout(openingTimer);
      openingTimer = null;
    }
    if (openingArea.get() !== '') openingArea.set('');
  };
  onCleanup(clearOpening);

  /**
   * @param {string} key
   * @param {number} [seed]
   */
  const startStage = (key, seed) => {
    se.start.play();
    const next = getStage(key);
    if (seed == null) {
      const current = saves.get();
      const dropped = dropSave(current, next.key);
      if (dropped !== current) saves.set(dropped);
      goto('play', key, restartSeed(next, rngSeed));
      return;
    }
    goto('play', key, seed);
  };

  /**
   * @param {string} areaId
   */
  const onOpenArea = (areaId) => {
    const current = progress.get();
    const next = openArea(current, areaId);
    if (selected.get() !== '') selected.set('');
    if (next !== current) {
      se.start.play();
      clearOpening();
      openingArea.set(areaId);
      progress.set(next);
      openingTimer = setTimeout(() => {
        openingTimer = null;
        openingArea.set('');
      }, 950);
    }
  };

  /**
   * @param {string} key
   */
  const selectStage = (key) => {
    clearOpening();
    if (selected.get() === key) {
      const stage = getStage(key);
      const choice = playState(stage, saveSnapshot, historySnapshot, initialSeed);
      if (choice.action === 'review') {
        openLogEntry(choice.todayClear);
        return;
      }
      startStage(key, choice.seed);
      return;
    }
    selected.set(key);
  };

  /**
   * ログ行から該当の問題を直接開く。クリア済みならクリア状態のプレイ画面を開く。
   * @param {HistoryEntry} entry
   */
  const openLogEntry = (entry) => {
    se.start.play();
    const stage = getStage(entry.stage);
    const review =
      entry.clearedAt != null
        ? {
            clearedAt: entry.clearedAt,
            assisted: entry.assisted === true,
            elapsedMs: entry.elapsedMs,
          }
        : null;
    goto('play', stage.key, entry.seed, review);
  };

  const logModal = LogModal({
    saves: saveSnapshot,
    history: historySnapshot,
    onOpenEntry: openLogEntry,
  });

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /**
   * ページ上のボタン・操作シート・ヘッダー・モーダル以外の余白クリックでステージ選択を解除する。
   * @param {MouseEvent} event
   */
  const onPageClick = (event) => {
    if (selected.get() === '') return;
    if (event.target instanceof Element && event.target.closest('button, aside, header, dialog')) return;
    selected.set('');
  };

  const page = /** @type {HTMLElement} */ (
    html`
    <div class="page" style=${titleThemeStyle(baseArea)} onclick=${onPageClick}>
      ${Background(completion, baseArea)}
      <div class="header">
        ${Header(false, null, null)}
      </div>
      <div class="hero-logo">
        ${TitleLogo('FIRE RADIO', false, logoDark)}
      </div>
      <div class="dock-logo">
        ${Button({
          label: 'ページの先頭へ戻る',
          onclick: scrollToTop,
          children: TitleLogo('FIRE RADIO', true, logoDark),
        })}
      </div>
      <main class="body">
        <div class="note">
          <div class="map-slot">
            ${StageMap({
              map: stageMap,
              progress,
              selected,
              started: screenReady,
              openingArea,
              onSelect: selectStage,
              onOpenArea,
            })}
          </div>
        </div>
      </main>
      ${StagePickupOverlay({ selected, progress })}
      ${StageSheet({
        selected,
        progress,
        started: screenReady,
        baseArea,
        initialSeed,
        saves: saveSnapshot,
        history: historySnapshot,
        onStart: startStage,
        onClose: () => selected.set(''),
        onOpenEntry: openLogEntry,
        onOpenLog: (stageKey) => logModal.open(stageKey),
      })}
      <div class="footer">
        ${Footer(`v${pkg.version}`)}
      </div>
      ${logModal.dialog}
    </div>`
  );

  // 初期表示時、最後にプレイしたステージが見える位置へ自動スクロールする（選択状態は未選択＝サマリのまま）。
  if (lastKey) {
    queueMicrotask(() => {
      const target = page.querySelector(`[data-stage-key="${CSS.escape(lastKey)}"]`);
      target?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  }

  return page;
}

css`
  @property --logo-docked {
    syntax: '<number>';
    inherits: true;
    initial-value: 0;
  }

  .page {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr auto;
    width: 100%;
    min-height: 100vh;
    min-height: 100dvh;
    font-size: 1rem;
  }

  .header {
    grid-row: 1;
    grid-column: 1;
    position: sticky;
    top: 0;
    z-index: 25;
    pointer-events: none;
  }

  /* タイトルロゴ：雲（.header: z-index 25）および初回アクティベート暗幕（z-index 1000）より手前・中央固定。スクロールすると消えて左上の .dock-logo へ移る。 */
  .hero-logo {
    position: fixed;
    top: 4.2rem;
    left: 50%;
    z-index: 1010;
    transform-origin: top center;
    transform: translateX(-50%);
    pointer-events: none;
  }

  /* スクロール時の左上ミニロゴ（タップで最上部へ戻る）。既定は非表示、Scroll-Driven Animations 対応時のみ表示する。 */
  .dock-logo {
    display: none;
    position: fixed;
    top: 0.3rem;
    left: 0.45rem;
    z-index: 28;
    transform-origin: top left;
    opacity: 0;
    pointer-events: none;
    transform: scale(0.5);

    > button {
      display: block;
      cursor: pointer;

      &:focus-visible {
        outline: 0.25rem solid #dc3545;
        outline-offset: 0.2rem;
        border-radius: 0.6rem;
      }
    }
  }

  @supports (animation-timeline: scroll(root)) {
    .page {
      animation: logo-dock steps(1, end) both;
      animation-timeline: scroll(root);
      animation-range: 4.5rem 4.6rem;
    }

    .hero-logo {
      opacity: calc(1 - var(--logo-docked));
      transition: opacity 200ms ease;
      animation: hero-logo-move linear both;
      animation-timeline: scroll(root);
      animation-range: 1.5rem 4.8rem;
    }

    .dock-logo {
      display: block;
      opacity: var(--logo-docked);
      transition: opacity 200ms ease;
      animation: dock-logo-hit steps(1, end) both;
      animation-timeline: scroll(root);
      animation-range: 4.5rem 4.6rem;
    }

    @starting-style {
      .hero-logo,
      .dock-logo {
        opacity: 0;
      }
    }
  }

  @keyframes logo-dock {
    from {
      --logo-docked: 0;
    }

    to {
      --logo-docked: 1;
    }
  }

  @keyframes hero-logo-move {
    from {
      transform: translate(-50%, 0) scale(1);
    }

    to {
      transform: translate(-50%, -0.8rem) scale(0.92);
    }
  }

  @keyframes dock-logo-hit {
    from {
      pointer-events: none;
    }

    to {
      pointer-events: auto;
    }
  }

  /* ページ本文の配置枠。縦画面はノート 1 カラム、横画面は左ノート＋右シート枠の 2 カラム。 */
  .body {
    grid-row: 1 / -1;
    grid-column: 1;
    align-self: start;
    width: min(22.4rem, calc(100% - 0.9rem));
    margin: 12.5rem auto 6.5rem;
  }

  /* ノート実体。高さはコンテンツ任せ。四辺の無地余白の内側（内容物より一回り広め）に方眼と細い印刷枠を敷く。 */
  .note {
    position: relative;
    isolation: isolate;
    width: 100%;
    min-height: 18.5rem;
    padding: 1.35rem 0.7rem 1.8rem;
    display: flex;
    flex-direction: column;
    background-color: #fffef9;
    border: 0.09rem solid var(--border);
    box-shadow:
      0 0 0 0.09rem #fff,
      0.22rem 0.22rem 0 0.09rem var(--photo-shadow, #3c497a);

    &::before {
      content: '';
      position: absolute;
      inset: 0.45rem 0.35rem 0.55rem;
      z-index: 0;
      background-image:
        linear-gradient(to right, rgb(from var(--border) r g b / 0.14) 0.08rem, transparent 0.08rem),
        linear-gradient(to bottom, rgb(from var(--border) r g b / 0.14) 0.08rem, transparent 0.08rem);
      background-size: 1.25rem 1.25rem;
      background-origin: border-box;
      background-position: 0 0;
      background-repeat: repeat;
      border: 0.08rem solid rgb(from var(--border) r g b / 0.34);
      pointer-events: none;
    }
  }

  .map-slot {
    position: relative;
    z-index: 1;
    flex: 1 0 auto;
    min-width: 0;
  }

  .footer {
    grid-row: 3;
    grid-column: 1;
    position: sticky;
    bottom: 0;
    z-index: 15;
    pointer-events: none;
  }

  /* 横画面：左カラムがマップ用のノート、右カラムが下端固定シートの 2 カラム。ノート右端とシートを 1rem 重ねて全体を中央揃えにする。 */
  @media (orientation: landscape) {
    .hero-logo {
      top: 1.5rem;
    }

    .body {
      width: min(37.15rem, calc(100% - 2.4rem));
      margin: 10.5rem auto 5rem;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 14.2rem;
      align-items: start;
    }

    .note {
      min-height: 19.5rem;
      padding: 1.35rem 1.2rem 1.8rem;
      box-shadow:
        0 0 0 0.09rem #fff,
        0.28rem 0.28rem 0 0.09rem var(--photo-shadow, #3c497a);

      &::before {
        inset: 0.5rem 0.55rem 0.6rem;
      }
    }
  }
`;

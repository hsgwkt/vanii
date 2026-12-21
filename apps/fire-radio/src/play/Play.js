import elii, { computed, effect, onCleanup, state, untrack } from 'elii';
import { activity } from 'app-state';
import { goto, history, progress, replayStage, saves, settings } from '../app/model.js';
import { canShare, shareStage, supportsImageShare } from '../app/share.js';
import { bgm, se } from '../audio.js';
import { boardSolved } from '../engine/board.js';
import { formatDailySeedDate } from '../game/challenge.js';
import { isFavorite, recordBestClear, recordPlayClear, recordPlayStart, toggleFavorite } from '../game/history.js';
import { applyGesture, startInput } from '../game/input.js';
import {
  formatDuration,
  formatIsoDate,
  formatStampDate,
  hasStageTime,
  isBestUpdate,
  markClear,
  markPlayed,
  recordOf,
} from '../game/progress.js';
import { dropSave, resumeOf, writeSave } from '../game/save.js';
import { formatShareText } from '../game/share.js';
import { getStage } from '../game/stages.js';
import { isDaily, offersAnother, specAt } from '../game/start.js';
import { rngSeed } from '../lib/random.js';
import { Footer } from '../shared/Footer.js';
import { Header } from '../shared/Header.js';
import { OnAirStamp } from '../shared/OnAirStamp.js';
import { themeStyleFor } from '../shared/themes.js';
import { IntroHelp, unlockedTools } from '../shared/modals/Help.js';
import { Background } from './Background.js';
import { Board } from './Board.js';
import { BoardSkeleton } from './BoardSkeleton.js';
import { ClearPad } from './ClearPad.js';
import { ClearWave } from './ClearWave.js';
import { ErrorPad } from './ErrorPad.js';
import { generatePuzzleInWorker } from './generate-worker.js';
import { createHint, HintNote } from './HintNote.js';
import { Pad } from './Pad.js';
import { Photo } from './Photo.js';
import { boardViewOf, playPhase } from './phase.js';
import { generateShareCardFile } from './share-card.js';
import { registerFireRadioTools } from './webmcp.js';

const { html, css } = elii(import.meta.url);

/**
 * @param {Spec} spec
 * @returns {Puzzle}
 */
function draftPuzzle(spec) {
  const count = spec.size * spec.size;
  return {
    regions: Array(count).fill(0),
    start: Array(count).fill(-1),
    completed: Array(count).fill(1),
    clues: [],
  };
}

/**
 * @param {RouteState} routeState
 * @param {import('elii').Signal<boolean>} screenReady
 */
export function Play({ stage, seed, review = null }, screenReady) {
  const isReview = review != null;
  const stageInfo = getStage(stage);
  const isTutorial = stageInfo.area === 'tutorial';
  const daily = isDaily(stageInfo);
  const dailyDate = daily ? formatDailySeedDate(seed) : null;
  const timeEnabled = hasStageTime(stageInfo);
  if (!isReview) {
    untrack(() => {
      const current = progress.get();
      const next = markPlayed(current, stageInfo.key);
      if (next !== current) progress.set(next);
    });
  }
  const spec = specAt(stageInfo, seed);
  const onAgain = offersAnother(stageInfo)
    ? () => {
        se.start.play();
        replayStage(stageInfo.key, rngSeed());
      }
    : null;
  const draft = draftPuzzle(spec);
  const session = state(/** @type {PlayGeneration} */ ({ kind: 'tuning' }));
  const puzzle = computed(() => {
    const current = session.get();
    return current.kind === 'live' ? current.puzzle : draft;
  });
  const input = state(startInput(draft));
  const selection = state(/** @type {PlaySelection | null} */ (null));
  const memoOn = state(false);
  const clearInfo = state(
    /** @type {{ level: ClearLevel, date: string, clearedAt: string, time: { text: string, best: boolean } | null, animate: boolean } | null} */ (
      null
    ),
  );
  const phase = computed(() => {
    const current = session.get();
    const real = current.kind === 'live' ? current.puzzle : null;
    return playPhase(current, {
      review: isReview,
      solved: real != null && boardSolved(real.completed, input.get().cells),
    });
  });

  // 局面が play → clear / review に変わっても盤面スロットの DOM を作り直さない。
  // 作り直すと CSS random() のスートの傾き・ズレが要素ごとに再抽選される。
  const boardView = computed(() => boardViewOf(screenReady.get(), phase.get()));

  let sharing = false;
  const onShare = canShare()
    ? () => {
        if (
          sharing ||
          untrack(() => {
            const current = phase.get();
            return current === 'tuning' || current === 'failed';
          })
        )
          return;
        const info = untrack(() => clearInfo.get());
        const text = formatShareText({
          name: stageInfo.name,
          subtitle: stageInfo.subtitle,
          cleared: info != null,
          time: info?.time?.text ?? null,
        });
        if (!supportsImageShare()) {
          void shareStage(stageInfo.key, seed, text);
          return;
        }
        sharing = true;
        const currentPuzzle = untrack(() => puzzle.get());
        const clear = info == null ? null : { level: info.level, date: info.date, time: info.time };
        void generateShareCardFile({
          stage: stageInfo,
          seed,
          spec,
          puzzle: currentPuzzle,
          clear,
        })
          .then((file) => shareStage(stageInfo.key, seed, text, file))
          .catch((error) => {
            console.error(error);
          })
          .finally(() => {
            sharing = false;
          });
      }
    : null;

  const hint = createHint({ spec, puzzle, input, selection });

  // 実プレイ時間（非表示計測）。タブ非表示・モーダル表示中・生成前・クリア後は自動で止める。
  let elapsedBase = 0;
  /** @type {number | null} */
  let runningSince = null;

  const isModalOpen = () => typeof document !== 'undefined' && document.querySelector('dialog[open]') != null;

  const readElapsedMs = () => (runningSince == null ? elapsedBase : elapsedBase + Math.max(0, performance.now() - runningSince));

  const pauseTimer = () => {
    if (runningSince == null) return;
    elapsedBase += Math.max(0, performance.now() - runningSince);
    runningSince = null;
  };

  /**
   * @param {boolean} [visible] 省略時は現在の表示状態を見る
   */
  const syncTimer = (visible = activity.get().visible) => {
    const active = untrack(() => screenReady.get() && phase.get() === 'play') && visible && !isModalOpen();
    if (active) {
      if (runningSince == null) runningSince = performance.now();
    } else {
      pauseTimer();
    }
  };

  /**
   * その時点の入力をステージごとに保存し、プレイ履歴へ未クリア記録を登録する。開始しただけでは保存しない。
   * @param {Input} value
   */
  const saveInput = (value) => {
    saves.set(
      writeSave(saves.get(), stageInfo.key, {
        seed,
        assisted: hint.assistUsed.get(),
        elapsedMs: Math.round(readElapsedMs()),
        input: value,
      }),
    );
    if (isTutorial || daily) return;
    const currentHistory = history.get();
    const nextHistory = recordPlayStart(currentHistory, {
      stage: stageInfo.key,
      seed,
      playedAt: new Date().toISOString(),
    });
    if (nextHistory !== currentHistory) history.set(nextHistory);
  };

  /**
   * すでに保存があるときだけ、最新の経過時間を書き戻す。
   */
  const flushElapsedToSave = () => {
    if (untrack(() => phase.get() !== 'play')) return;
    const existing = untrack(() => resumeOf(saves.get(), stageInfo.key, seed));
    if (existing == null) return;
    saves.set(
      writeSave(saves.get(), stageInfo.key, {
        ...existing,
        assisted: untrack(() => hint.assistUsed.get()),
        elapsedMs: Math.round(readElapsedMs()),
      }),
    );
  };

  if (typeof document !== 'undefined') {
    const onToggle = () => syncTimer();
    const offActivity = activity.subscribe('visible', (visible) => {
      syncTimer(visible);
      if (!visible) flushElapsedToSave();
    });
    document.addEventListener('toggle', onToggle, true);
    onCleanup(() => {
      offActivity();
      pauseTimer();
      flushElapsedToSave();
      document.removeEventListener('toggle', onToggle, true);
    });
  }

  /** @param {Puzzle} real */
  const commitPuzzle = (real) => {
    if (review != null) {
      elapsedBase = 0;
      input.set({ ...startInput(real), cells: real.completed.slice() });
      clearInfo.set({
        level: review.assisted ? 'assisted' : 'clean',
        date: dailyDate ?? formatIsoDate(review.clearedAt),
        clearedAt: review.clearedAt,
        time: timeEnabled && review.elapsedMs != null ? { text: formatDuration(review.elapsedMs), best: false } : null,
        animate: false,
      });
    } else {
      const saved = untrack(() => resumeOf(saves.get(), stageInfo.key, seed));
      const resumed = saved != null && saved.input.cells.length === spec.size * spec.size ? saved : null;
      if (resumed == null) {
        elapsedBase = 0;
        input.set(startInput(real));
      } else {
        elapsedBase = resumed.elapsedMs;
        input.set(resumed.input);
        hint.setAssistUsed(resumed.assisted);
      }
    }
    session.set({ kind: 'live', puzzle: real });
  };

  const generation = untrack(() =>
    generatePuzzleInWorker(spec, seed, {
      profile: stageInfo.profile,
      onPuzzle: commitPuzzle,
      onError: (error) => {
        console.error(error);
        session.set({ kind: 'failed' });
      },
    }),
  );
  onCleanup(() => generation.terminate());

  effect(() => {
    if (isReview && screenReady.get()) bgm.clear.play();
  });

  effect(() => {
    if (!screenReady.get() || phase.get() !== 'play') return;
    untrack(() => {
      syncTimer();
    });
  });

  effect(() => {
    if (phase.get() !== 'clear') return;
    untrack(() => {
      pauseTimer();
      const elapsedMs = Math.round(readElapsedMs());
      const recordedMs = timeEnabled ? elapsedMs : null;
      const now = new Date();
      const assisted = hint.assistUsed.get();
      const current = progress.get();
      const before = recordOf(current, stageInfo.key);
      const clearDate = dailyDate ?? formatStampDate(now);
      const best = timeEnabled && isBestUpdate(before, assisted, recordedMs);
      const next = markClear(current, stageInfo.key, assisted, { date: clearDate, elapsedMs: recordedMs });
      if (next !== current) progress.set(next);

      const clearedAt = now.toISOString();
      let historyClearedAt = clearedAt;
      if (!isTutorial) {
        const currentHistory = history.get();
        const clearRecord = {
          stage: stageInfo.key,
          seed,
          clearedAt,
          assisted,
          elapsedMs: recordedMs,
        };
        if (daily) {
          const written = recordBestClear(currentHistory, clearRecord);
          if (written.history !== currentHistory) history.set(written.history);
          historyClearedAt = written.entry.clearedAt ?? clearedAt;
        } else {
          const nextHistory = recordPlayClear(currentHistory, clearRecord);
          if (nextHistory !== currentHistory) history.set(nextHistory);
        }
      }

      const currentSaves = saves.get();
      const nextSaves = dropSave(currentSaves, stageInfo.key);
      if (nextSaves !== currentSaves) saves.set(nextSaves);

      // クリアは選択の解除条件である。
      selection.set(null);
      clearInfo.set({
        level: assisted ? 'assisted' : 'clean',
        date: clearDate,
        clearedAt: historyClearedAt,
        time: timeEnabled ? { text: formatDuration(elapsedMs), best } : null,
        animate: true,
      });
      se.clear.play();
      bgm.clear.play(2, 1, 1.5);
    });
  });

  const intro = isReview ? null : IntroHelp({ stageInfo, spec });
  effect(() => {
    if (intro == null || !screenReady.get()) return;
    const current = phase.get();
    if (current !== 'play' && current !== 'clear') return;
    intro.open();
  });

  const tools = computed(() => unlockedTools(stageInfo), {
    equals: (a, b) => a.assist === b.assist && a.memo === b.memo,
  });
  const inert = computed(() => !screenReady.get() || phase.get() !== 'play');

  /**
   * サポート表示が最大のときは、スートやマスを押すだけで候補が絞られる。
   * ヒントを押したときと同じアシスト利用として記録する。
   */
  const markAssistByPress = () => {
    if (settings.get().support !== 'max') return;
    if (hint.assistUsed.get()) return;
    hint.markAssist();
    if (resumeOf(saves.get(), stageInfo.key, seed) != null) saveInput(input.get());
  };

  /**
   * ヒントを押したら、その時点の入力を保存する。マスを示したかは問わない。
   */
  const tapHint = () => {
    hint.tap();
    saveInput(input.get());
  };

  /**
   * @param {PlayGesture} gesture
   */
  const commit = (gesture) => {
    const current = input.get();
    const currentSelection = selection.get();
    const next = applyGesture(
      { input: current, selection: currentSelection, memo: memoOn.get(), start: puzzle.get().start, size: spec.size },
      gesture,
    );
    if (next.input !== current) {
      input.set(next.input);
      if (next.input.undos !== current.undos) saveInput(next.input);
    }
    if (next.selection !== currentSelection) selection.set(next.selection);
    if (next.placed) se.place.play();
  };

  /**
   * @param {number} index
   */
  const tapCell = (index) => {
    markAssistByPress();
    commit({ kind: 'cell', index });
  };

  /**
   * @param {PlayTool} next
   */
  const selectTool = (next) => {
    if (next !== 'erase') markAssistByPress();
    commit({ kind: 'tool', tool: next });
  };

  /**
   * @param {number} rank
   */
  const tapRank = (rank) => {
    commit({ kind: 'rank', rank });
  };

  const undo = () => {
    commit({ kind: 'undo' });
  };

  const toggleMemo = () => memoOn.set(!memoOn.get());

  const favorite = computed(() => {
    const info = clearInfo.get();
    if (info == null) return false;
    return isFavorite(history.get(), { stage: stageInfo.key, seed, clearedAt: info.clearedAt });
  });

  const onToggleFavorite = () => {
    const info = clearInfo.get();
    if (info == null) return;
    history.set(toggleFavorite(history.get(), { stage: stageInfo.key, seed, clearedAt: info.clearedAt }));
  };

  const disposeWebMcp = registerFireRadioTools({
    getState: () => ({
      phase: phase.get(),
      stage: stageInfo,
      spec,
      puzzle: puzzle.get(),
      input: input.get(),
    }),
    highlight: (cell, auxCells) => hint.highlight(cell, auxCells),
  });
  onCleanup(disposeWebMcp);

  const padContent = computed(() => {
    if (!screenReady.get()) return null;
    const current = phase.get();
    if (current === 'failed') return ErrorPad({ onBack: () => goto('title') });
    if (current === 'tuning') return null;
    if (current === 'play') {
      const { assist: assistUnlocked, memo: memoUnlocked } = tools.get();
      return html`
      <div class="pad-enter">
        ${untrack(() =>
          Pad({
            spec,
            puzzle,
            input,
            selection,
            settings,
            memoOn,
            assist: assistUnlocked,
            memo: memoUnlocked,
            onUndo: undo,
            onHint: tapHint,
            onTool: selectTool,
            onMemo: toggleMemo,
            onRank: tapRank,
          }),
        )}
      </div>`;
    }
    const info = clearInfo.get();
    if (info != null) {
      return ClearPad({
        time: info.time,
        animate: info.animate,
        favorite,
        onToggleFavorite: isTutorial ? null : onToggleFavorite,
        onBack: () => goto('title'),
        onAgain,
        onShare,
      });
    }
    return null;
  });

  const stampContent = computed(() => {
    const info = clearInfo.get();
    if (info == null) return null;
    return OnAirStamp({ level: info.level, date: info.date, animate: info.animate });
  });
  const clearFlash = computed(() => clearInfo.get()?.animate === true);

  let downOnControl = false;

  /**
   * ボタン・ヘッダー操作域・モーダル上から始まったポインタ操作を記録し、
   * 押下後に指が外へズレて離された際の追従 click で選択が誤解除されるのを防ぐ。
   * @param {PointerEvent} event
   */
  const onPagePointerDown = (event) => {
    downOnControl = event.composedPath().some((node) => node instanceof Element && node.matches('button, header, dialog'));
  };

  /**
   * ボタン・ヘッダー操作域・モーダル以外の余白クリックで選択を解除する。
   * 盤面やパッドの操作で target が DOM から差し替わっても誤解除しないよう composedPath で判定する。
   * @param {MouseEvent} event
   */
  const onPageClick = (event) => {
    const startedOnControl = downOnControl;
    downOnControl = false;
    if (startedOnControl || selection.get() == null) return;
    if (event.composedPath().some((node) => node instanceof Element && node.matches('button, header, dialog'))) return;
    selection.set(null);
  };

  return html`
  <div class="page" style=${themeStyleFor(stageInfo.area)} onpointerdown=${onPagePointerDown} onclick=${onPageClick}>
    ${Background(computed(() => phase.get() === 'clear'))}
    ${ClearWave({ clearInfo })}
    <div class="header">
      ${Header(
        true,
        spec,
        null,
        onShare,
        computed(() => phase.get() === 'failed'),
      )}
    </div>
    <main class="body">
      ${Photo({
        spec,
        stage: stageInfo,
        seed,
        inert,
        board: computed(() => {
          const view = boardView.get();
          if (view === 'none') return null;
          if (view === 'failed') return BoardSkeleton({ failed: true });
          if (view === 'tuning') return BoardSkeleton();
          return html`
          <div class="board-enter">
            ${untrack(() =>
              Board({
                spec,
                puzzle: puzzle.get(),
                input,
                selection,
                settings,
                memoOn,
                hintMark: hint.hintMark,
                onTap: tapCell,
              }),
            )}
          </div>`;
        }),
        flash: clearFlash,
        stamp: stampContent,
        hint: HintNote({ notice: hint.notice }),
      })}
      <div class="pad-slot">
        ${padContent}
      </div>
    </main>
    <div class="footer">
      ${Footer()}
    </div>
    ${intro?.dialog ?? null}
  </div>`;
}

css`
  .page {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto 1fr auto;
    justify-items: stretch;
    position: relative;
    z-index: 0;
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
    z-index: 3;
    pointer-events: none;
  }

  /* ヘッダー・フッターと同じグリッドに重ね、縦画面は上下の雲を避けるマージンで中央に置く。 */
  .body {
    grid-row: 1 / -1;
    grid-column: 1;
    position: relative;
    z-index: 2;
    width: min(20rem, calc(100% - 1.5rem));
    margin: 4.1rem auto 4.5rem;
    align-self: start;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    justify-items: stretch;
  }

  .pad-slot {
    position: relative;
    z-index: 1;
  }

  .board-enter {
    animation: board-enter 240ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .pad-enter {
    animation: pad-enter 260ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  @keyframes board-enter {
    0% {
      opacity: 0;
    }

    100% {
      opacity: 1;
    }
  }

  @keyframes pad-enter {
    0% {
      opacity: 0;
      translate: 0 0.45rem;
    }

    100% {
      opacity: 1;
      translate: 0 0;
    }
  }

  .footer {
    grid-row: 3;
    grid-column: 1;
    position: sticky;
    bottom: 0;
    z-index: 3;
    pointer-events: none;
  }

  /* 横画面はポラロイド（Photo）と操作ボタン（Pad）の 2 カラムを画面中央へ重ねて置く。 */
  @media (orientation: landscape) {
    .body {
      width: min(31rem, calc(100% - 2rem));
      margin: 0 auto;
      padding-block: 1rem;
      grid-template-columns: minmax(0, 20rem) 9.5rem;
      gap: 1.5rem;
      align-self: center;
      align-items: center;
    }
  }
`;

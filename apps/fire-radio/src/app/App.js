import elii, { computed, effect, state, untrack } from 'elii';
import { bgm } from '../audio.js';
import { getStage } from '../game/stages.js';
import { Play } from '../play/Play.js';
import { Title } from '../title/Title.js';
import { ActivateOverlay } from './ActivateOverlay.js';
import { activated, progress, route } from './model.js';
import { startScreenTransition } from './transition.js';

const { html } = elii(import.meta.url);

export function App() {
  const screen = state({ route: route.get(), ready: state(false) });
  const transitioning = state(false);
  const ringsHost = /** @type {HTMLElement} */ (html`<div aria-hidden="true"></div>`);

  // いま表示中の画面に対してのみ、アクティベート＆遷移アニメ完了のタイミングで 1 回だけ ready を true にする。
  // 一度 true になった旧画面は遷移で抜けるときも false へ戻さない。
  effect(() => {
    const current = screen.get();
    if (!activated.get() || transitioning.get()) return;
    untrack(() => current.ready.set(true));
  });

  let initialized = false;
  effect(() => {
    const next = route.get();
    if (!initialized) {
      initialized = true;
      return;
    }
    transitioning.set(true);
    bgm.ch.stop(0, 0.3);
    const lastKey = untrack(() => progress.get().lastStage);
    const titleArea = lastKey != null ? getStage(lastKey).area : 'tutorial';
    startScreenTransition(
      next,
      ringsHost,
      () => screen.set({ route: next, ready: state(false) }),
      () => transitioning.set(false),
      titleArea,
    );
  });

  const view = computed(() => {
    const { route: current, ready } = screen.get();
    return current.screen === 'play' ? Play(current, ready) : Title(current, ready);
  });

  return html`
    <div>
      ${ringsHost}
      ${view}
      ${ActivateOverlay({ onActivate: () => activated.set(true) })}
    </div>`;
}

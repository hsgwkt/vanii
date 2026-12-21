import elii, { computed, effect, onCleanup, untrack } from 'elii';

const { html, css } = elii(import.meta.url);

/**
 * 丸抜き半径の基準倍率（選択マスの幅に対する比率）。
 */
const SPOT_RADIUS_RATIO = 0.8;

/**
 * ステージ選択時の画面全体丸抜きオーバーレイピックアップ。
 * タイトル画面（.page）直下に配置し、背景の空＋ノート全体を淡め有彩色暗幕（18%）で覆い、
 * 選択中ステージの中心だけを縁なしでパキッと丸抜きにする（四隅の雲・ロゴ・操作シートより下）。
 * 他マス切替時は座標を即時移動し、選択の出現・解除のみ軽いフェードを行う。
 *
 * @param {{
 *   selected: import('elii').Signal<string>,
 *   progress: import('elii').Signal<Progress>,
 * }} props
 */
export function StagePickupOverlay({ selected, progress }) {
  const active = computed(() => selected.get() !== '');

  const overlay = /** @type {HTMLDivElement} */ (
    html`<div class=${computed(() => ({ overlay: true, active: active.get() }))} aria-hidden="true"></div>`
  );

  let disposed = false;

  const syncSpot = () => {
    if (disposed || !overlay.isConnected) return;
    const key = untrack(() => selected.get());
    if (key === '') return;
    const page = overlay.parentElement;
    if (page == null) return;
    const target = page.querySelector(`[data-stage-key="${CSS.escape(key)}"]`);
    if (!(target instanceof HTMLElement)) return;

    const baseRect = page.getBoundingClientRect();
    const cellRect = target.getBoundingClientRect();
    if (cellRect.width === 0) return;

    const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const cxRem = (cellRect.left - baseRect.left + cellRect.width / 2) / rootPx;
    const cyRem = (cellRect.top - baseRect.top + cellRect.height / 2) / rootPx;
    const radiusRem = (cellRect.width * SPOT_RADIUS_RATIO) / rootPx;

    overlay.style.setProperty('--spot-x', `${cxRem.toFixed(3)}rem`);
    overlay.style.setProperty('--spot-y', `${cyRem.toFixed(3)}rem`);
    overlay.style.setProperty('--spot-r', `${radiusRem.toFixed(3)}rem`);
  };

  effect(() => {
    const key = selected.get();
    // エリア展開などでマップ行が変わったときにも座標を合わせ直す。
    progress.get();
    if (key === '') return;
    // 既存 DOM への切替は 0 フレーム目から合わせ、レイアウト更新を伴う場合も microtask で再計測する。
    syncSpot();
    queueMicrotask(syncSpot);
  });

  /** @type {ResizeObserver | null} */
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(syncSpot);
  observer?.observe(overlay);

  onCleanup(() => {
    disposed = true;
    observer?.disconnect();
  });

  return overlay;
}

css`
  .overlay {
    position: absolute;
    inset: 0;
    z-index: 10;
    pointer-events: none;
    background: rgb(from var(--photo-shadow, #3c497a) r g b / 0.18);
    -webkit-mask-image: radial-gradient(
      circle at var(--spot-x, 50%) var(--spot-y, 50%),
      transparent calc(var(--spot-r, 0rem) - 0.04rem),
      #000 calc(var(--spot-r, 0rem) + 0.04rem)
    );
    mask-image: radial-gradient(
      circle at var(--spot-x, 50%) var(--spot-y, 50%),
      transparent calc(var(--spot-r, 0rem) - 0.04rem),
      #000 calc(var(--spot-r, 0rem) + 0.04rem)
    );
    opacity: 0;
    visibility: hidden;
    transition:
      opacity 180ms ease-out,
      visibility 0ms linear 180ms;

    &.active {
      opacity: 1;
      visibility: visible;
      transition:
        opacity 160ms ease-out,
        visibility 0ms linear 0ms;
    }
  }
`;

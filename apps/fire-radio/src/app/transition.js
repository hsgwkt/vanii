import { getStage } from '../game/stages.js';
import { themeFor } from '../shared/themes.js';

const MAX_RINGS = 8;

/**
 * 遷移先ルートに応じた同心円の配色（中心→外で淡→濃）を返す。
 * タイトル画面は指定エリア（未指定時は はじまり）の空色を使う。
 *
 * @param {RouteState} next
 * @param {string} [titleArea]
 * @returns {string[]}
 */
export function routeColors(next, titleArea = 'tutorial') {
  const area = next.screen === 'play' ? getStage(next.stage).area : titleArea;
  return [...themeFor(area).sky].reverse().slice(0, MAX_RINGS);
}

/**
 * 遷移方向を返す。プレイ画面への遷移・もう一問は中心から外（in）、タイトルへの戻りは外から中心（out）。
 *
 * @param {RouteState} next
 * @returns {'in' | 'out'}
 */
export function transitionDirection(next) {
  return next.screen === 'play' ? 'in' : 'out';
}

/**
 * 中心から一番遠い頂点（farthest-corner = 100%）を total 等分した index 番目のドーナツ背景を返す。
 * 境界のサブピクセル隙間を防ぐため、各リングを 0.5px だけ重ねる。
 *
 * @param {number} index
 * @param {number} total
 * @param {string} color
 * @returns {string}
 */
export function ringGradient(index, total, color) {
  const pIn = ((index / total) * 100).toFixed(4).replace(/\.?0+$/, '');
  const pOut = (((index + 1) / total) * 100).toFixed(4).replace(/\.?0+$/, '');

  if (index === 0) {
    return `radial-gradient(circle farthest-corner at 50% 50%, ${color} 0 calc(${pOut}% + 0.5px), transparent calc(${pOut}% + 1px))`;
  }
  if (index === total - 1) {
    return `radial-gradient(circle farthest-corner at 50% 50%, transparent 0 calc(${pIn}% - 1px), ${color} calc(${pIn}% - 0.5px))`;
  }
  return `radial-gradient(circle farthest-corner at 50% 50%, transparent 0 calc(${pIn}% - 1px), ${color} calc(${pIn}% - 0.5px) calc(${pOut}% + 0.5px), transparent calc(${pOut}% + 1px))`;
}

let transitionSeq = 0;

/**
 * View Transitions API で中央からの空配色同心円遷移を実行する。
 * 非対応環境ではそのまま即時切替する。
 * 遷移アニメの完了後（即時切替時は直後）に onFinished を呼ぶ。
 *
 * @param {RouteState} next
 * @param {HTMLElement} ringsHost
 * @param {() => void} apply
 * @param {() => void} [onFinished]
 * @param {string} [titleArea]
 */
export function startScreenTransition(next, ringsHost, apply, onFinished, titleArea = 'tutorial') {
  const start =
    typeof document !== 'undefined'
      ? /** @type {((options: { update: () => Promise<void> | void, types: string[] }) => ViewTransition) | undefined} */ (
          /** @type {unknown} */ (document.startViewTransition)
        )
      : undefined;

  if (typeof start !== 'function') {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'instant' });
    apply();
    onFinished?.();
    return;
  }

  const seq = ++transitionSeq;
  const colors = routeColors(next, titleArea);
  const dir = transitionDirection(next);
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--vt-n', String(colors.length));
  rootStyle.setProperty('--vt-step', colors.length > 1 ? `calc(var(--vt-dur) * 0.38 / ${colors.length - 1})` : '0ms');

  const mountRings = () => {
    const nodes = colors.map((color, i) => {
      const el = document.createElement('div');
      el.className = 'vt-ring';
      el.style.viewTransitionName = `vt-ring-${i}`;
      el.style.background = ringGradient(i, colors.length, color);
      return el;
    });
    ringsHost.replaceChildren(...nodes);
  };

  const update = async () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    apply();
    mountRings();
    // Title 側の自動スクロール（queueMicrotask）が完了した状態で新スナップショットを撮る。
    await Promise.resolve();
  };

  const vt = start.call(document, { update, types: [`vt-${dir}`] });
  vt.finished.finally(() => {
    if (seq !== transitionSeq) return;
    ringsHost.replaceChildren();
    onFinished?.();
  });
}

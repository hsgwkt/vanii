import elii, { computed } from 'elii';
import { IconButton } from '../shared/ui/IconButton.js';

const { html, css } = elii(import.meta.url);

/**
 * クリア後の操作段。
 * タイム解禁時のみ白マーカー下線付きの TIME / BEST を添え、
 * 全幅貫通波線（ClearWave）の位置アンカーと上下極薄ツートンのツールボタン（お気に入り ON 時のみハート着色）を並べる。
 *
 * @param {{
 *   time: { text: string, best: boolean } | null,
 *   animate?: boolean,
 *   favorite: import('elii').Signal<boolean>,
 *   onToggleFavorite: (() => void) | null,
 *   onBack: () => void,
 *   onAgain: (() => void) | null,
 *   onShare: (() => void) | null,
 * }} props
 */
export function ClearPad({ time, animate = true, favorite, onToggleFavorite, onBack, onAgain, onShare }) {
  // クリアの瞬間に Pad と入れ替わるボタン。直前にタップしていた指の互換 click が
  // 新しいボタンへ当たらないよう、自分の pointerdown でだけ実行する。
  const buttons = [
    IconButton({
      icon: 'back',
      label: 'マップへ戻る',
      text: 'マップへ',
      border: true,
      shadow: true,
      twoTone: true,
      instant: true,
      onclick: onBack,
    }),
    onAgain == null
      ? null
      : IconButton({
          icon: 'again',
          label: 'もう一問',
          text: 'もう一問',
          border: true,
          shadow: true,
          twoTone: true,
          instant: true,
          onclick: onAgain,
        }),
    onToggleFavorite == null
      ? null
      : html`
        <span class=${computed(() => ({ 'fav-btn': true, on: favorite.get() }))}>
          ${IconButton({
            icon: 'favorite',
            label: 'お気に入り',
            text: 'お気に入り',
            border: true,
            shadow: true,
            twoTone: true,
            instant: true,
            pressed: favorite,
            onclick: onToggleFavorite,
          })}
        </span>`,
    onShare == null
      ? null
      : IconButton({
          icon: 'share',
          label: 'シェア',
          text: 'シェア',
          border: true,
          shadow: true,
          twoTone: true,
          instant: true,
          onclick: onShare,
        }),
  ].filter(Boolean);

  return html`
  <div class=${{ 'clear-pad': true, static: !animate }}>
    <div class="time-row">
      ${
        time == null
          ? null
          : html`
            <span class="time-marker">
              <span class=${{ 'time-label': true, best: time.best }}>${time.best ? 'BEST' : 'TIME'}</span>
              <span class="time-value">${time.text}</span>
            </span>`
      }
    </div>
    <div class="wave-anchor" aria-hidden="true"></div>
    <div class="actions" style=${{ '--count': String(buttons.length) }}>
      ${buttons}
    </div>
  </div>`;
}

css`
  .clear-pad {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
    width: 100%;
  }

  .time-row {
    position: relative;
    z-index: 2;
    min-height: 1.15rem;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: clear-enter 0.34s ease-out 1.25s both;

    .static & {
      animation: none;
    }
  }

  .time-marker {
    display: inline-flex;
    align-items: baseline;
    gap: 0.4rem;
    padding: 0 0.35rem 0.08rem;
    border-radius: 0.12rem;
    background: linear-gradient(transparent 55%, rgb(255 255 255 / 0.82) 55%);
    line-height: 1.1;
  }

  .time-label {
    font-family: var(--font-hand);
    font-size: 0.8rem;
    letter-spacing: 0.06em;
    color: var(--border);
    opacity: 0.78;

    &.best {
      color: #dc3545;
      opacity: 1;
    }
  }

  .time-value {
    font-family: var(--font-hand);
    font-size: 0.94rem;
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
    color: var(--border);
  }

  /* 全幅貫通波線（ClearWave）の Y 中心。anchor-name が波の top を決める。transform 対象外 */
  .wave-anchor {
    anchor-name: --wave;
    width: 100%;
    height: 1.75rem;
    pointer-events: none;
    margin-block: -0.25rem;
  }

  .actions {
    position: relative;
    z-index: 2;
    display: grid;
    grid-template-columns: repeat(var(--count, 3), minmax(0, 1fr));
    gap: 0.5rem;
    width: 100%;
    --icon-color: #f7f5ee;
    --icon-bot: #e9e6dc;
    animation: clear-enter 0.34s ease-out 2s both;

    .static & {
      animation: none;
    }
  }

  .fav-btn {
    display: grid;

    &.on {
      --icon-color: #cf5663;
      --icon-bot: #cf5663;
    }
  }

  /* 遅延中は visibility: hidden で当たり判定も消す（透明なまま ClearPad のボタンを押させない）。 */
  @keyframes clear-enter {
    from {
      opacity: 0;
      visibility: hidden;
      transform: translateY(0.5rem);
    }

    to {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
    }
  }

  @media (orientation: landscape) {
    .clear-pad {
      gap: 1.35rem;
    }

    .actions {
      grid-template-columns: repeat(min(var(--count, 2), 2), minmax(0, 1fr));
      padding-top: 0.4rem;
    }
  }
`;

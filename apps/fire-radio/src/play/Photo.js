import elii, { computed } from 'elii';
import { Rules } from './Rules.js';
import { Sky } from './Sky.js';
import { StageTitle } from './StageTitle.js';

const { html, css } = elii(import.meta.url);

/**
 * ポラロイド盤面の塊。上フチのルール付箋、白枠と影、写真内の風景（Sky）、クリア時の薄い白フラッシュ（flash）、下キャプション、クリア時の押印（stamp）、ヒント付箋（hint）を持ち、盤面はスロットで受ける。
 *
 * @param {{
 *   spec: Spec,
 *   stage: Pick<Stage, 'key' | 'name' | 'subtitle' | 'area'>,
 *   seed: number,
 *   inert: import('elii').Signal<boolean>,
 *   board: unknown,
 *   flash?: import('elii').Signal<boolean>,
 *   stamp?: unknown,
 *   hint?: unknown,
 * }} props
 */
export function Photo({ spec, stage, seed, inert, board, flash, stamp = null, hint = null }) {
  return html`
  <div class="photo">
    <div class="rules-slot">${Rules({ spec })}</div>
    <div class="polaroid">
      <div class="board-slot" inert=${inert}>
        ${Sky(stage.area, stage.key, seed)}
        ${board}
        ${computed(() => (flash?.get() ? html`<div class="clear-flash" aria-hidden="true"></div>` : null))}
      </div>
      <div class="caption">
        ${StageTitle(stage)}
      </div>
      ${stamp}
      ${hint}
    </div>
  </div>`;
}

css`
  .photo {
    position: relative;
    z-index: 2;
    display: grid;
    min-width: 0;
  }

  /* ルール付箋はポラロイドの上フチ（白枠）に少し重ねて貼る。付箋なしでも 1 行分の領域を確保し、複数行になっても盤面へは被らない。 */
  .rules-slot {
    position: relative;
    z-index: 2;
    min-height: 1.62rem;
    padding: 0 0.3rem;
    margin-bottom: -0.48rem;
  }

  .polaroid {
    position: relative;
    z-index: 1;
    display: grid;
    gap: 0.7rem;
    padding: 0.85rem 0.85rem 0.75rem;
    border: 0.08rem solid var(--border);
    background: #fff;
    box-shadow:
      0 0 0 0.09rem #fff,
      0.4rem 0.4rem 0 0.09rem var(--photo-shadow, #294673);
  }

  .board-slot {
    position: relative;
    z-index: 0;
    aspect-ratio: 1;
  }

  .clear-flash {
    position: absolute;
    inset: 0;
    z-index: 5;
    background: var(--grid-line, rgb(255 255 255 / 0.5));
    pointer-events: none;
    animation: clear-flash 460ms ease-out forwards;
  }

  @keyframes clear-flash {
    0% {
      opacity: 0;
    }

    16% {
      opacity: 1;
    }

    100% {
      opacity: 0;
    }
  }

  .caption {
    min-height: 2rem;
    display: flex;
    align-items: center;
    padding: 0.1rem 0.15rem 0.25rem;
  }
`;

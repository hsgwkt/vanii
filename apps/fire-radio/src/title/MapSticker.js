import elii, { computed } from 'elii';

const { html, css } = elii(import.meta.url);

/** @type {Record<MapStickerId, (active?: import('elii').Signal<boolean>) => unknown>} */
const STICKER_SVGS = {
  // ── 地形・自然 ──
  peaks: () => html`
  <svg class="sticker" viewBox="0 0 88 58" aria-hidden="true">
    <path
      d="M10 47 L28 18 Q32 12 36 18 L44 29 L54 12 Q58 6 62 12 L78 46 Q81 52 74 52 L14 52 Q7 52 10 47 Z"
      class="paper"
    />
    <polygon points="15,46 32,20 49,46" class="ink-lavender" />
    <polygon points="36,46 58,14 75,46" class="ink-cyan" />
    <polygon points="58,14 52,24 63,24" class="paper-fill" />
    <g class="stroke-main">
      <polyline points="14,45 31,19 42,36" />
      <polyline points="35,45 57,13 74,45" />
    </g>
  </svg>`,

  hills: () => html`
  <svg class="sticker" viewBox="0 0 92 52" aria-hidden="true">
    <path
      d="M10 42 C14 19 34 15 47 24 C60 12 78 18 82 40 Q83 46 76 46 L16 46 Q9 46 10 42 Z"
      class="paper"
    />
    <path d="M16 40 C21 24 38 22 50 36 L50 40 Z" class="ink-olive" />
    <path d="M36 40 C48 19 70 19 77 40 Z" class="ink-mint" />
    <path d="M15 40 C20 23 37 21 48 34 M35 40 C47 18 69 18 76 40" class="stroke-main" />
  </svg>`,

  forest: () => html`
  <svg class="sticker" viewBox="0 0 76 64" aria-hidden="true">
    <path
      d="M12 52 L24 22 Q27 15 31 21 L44 10 Q48 5 52 11 L65 50 Q67 57 60 57 L16 57 Q9 57 12 52 Z"
      class="paper"
    />
    <polygon points="27,23 16,49 38,49" class="ink-olive" />
    <polygon points="48,14 34,49 61,49" class="ink-mint" />
    <g class="stroke-main">
      <polygon points="26,21 15,47 37,47" />
      <polygon points="47,12 33,47 60,47" />
    </g>
  </svg>`,

  islands: () => html`
  <svg class="sticker" viewBox="0 0 88 54" aria-hidden="true">
    <path
      d="M10 39 Q13 18 36 18 Q50 10 66 20 Q79 24 78 39 Q78 47 70 47 L18 47 Q10 47 10 39 Z"
      class="paper"
    />
    <path d="M18 37 A16 13 0 0 1 48 37 Z" class="ink-mint" />
    <path d="M41 37 A15 15 0 0 1 71 37 Z" class="ink-olive" />
    <path d="M17 36 A16 13 0 0 1 47 36 M40 36 A15 15 0 0 1 70 36" class="stroke-main" />
    <path d="M22 41 Q30 38 38 41 T54 41 T68 41" class="stroke-cyan" stroke-width="2.6" />
  </svg>`,

  ripples: () => html`
  <svg class="sticker" viewBox="0 0 86 46" aria-hidden="true">
    <rect x="6" y="7" width="74" height="32" rx="16" class="paper" />
    <rect x="13" y="13" width="60" height="20" rx="10" class="ink-cyan soft" />
    <path
      d="M18 20 Q25 14 32 20 T46 20 T60 20 T70 20 M23 28 Q30 22 37 28 T51 28 T65 28"
      class="stroke-main"
      stroke-width="2.3"
    />
  </svg>`,

  iceberg: () => html`
  <svg class="sticker" viewBox="0 0 84 56" aria-hidden="true">
    <path
      d="M10 44 L24 22 L34 26 L46 10 Q50 6 54 10 L74 44 Q77 50 70 50 L14 50 Q7 50 10 44 Z"
      class="paper"
    />
    <polygon points="16,44 26,26 38,44" class="ink-cyan mid" />
    <polygon points="28,44 50,13 70,44" class="ink-ice" />
    <polygon points="50,13 56,44 70,44" class="ink-cyan" />
    <polyline points="15,43 25,25 33,37" class="stroke-main" />
    <polyline points="27,43 49,12 69,43" class="stroke-main" />
  </svg>`,

  palm: () => html`
  <svg class="sticker" viewBox="0 0 76 68" aria-hidden="true">
    <path
      d="M12 56 C14 44 24 41 32 41 C28 32 16 32 16 23 C17 14 31 11 40 16 C46 8 60 11 63 22 C69 27 65 37 54 38 C56 44 65 47 66 56 Q66 62 59 62 L17 62 Q10 62 12 56 Z"
      class="paper"
    />
    <path d="M18 55 Q39 44 60 55 Z" class="ink-sand" />
    <path d="M42 23 Q27 16 20 25 Q31 24 42 26 Z" class="ink-mint" />
    <path d="M42 23 Q34 11 26 16 Q36 18 42 24 Z" class="ink-olive" />
    <path d="M42 23 Q53 12 61 19 Q52 21 43 24 Z" class="ink-mint" />
    <path d="M42 23 Q56 22 61 31 Q52 28 43 26 Z" class="ink-olive" />
    <path d="M36 52 Q40 38 42 23" class="stroke-main" stroke-width="3" />
  </svg>`,

  pond: () => html`
  <svg class="sticker" viewBox="0 0 88 54" aria-hidden="true">
    <path
      d="M16 32 C10 18 26 8 46 11 C68 12 80 22 76 35 C72 46 52 48 34 45 C22 44 19 40 16 32 Z"
      class="paper"
    />
    <path
      d="M22 31 C18 21 30 14 46 16 C63 17 72 24 69 33 C66 41 50 42 35 40 C26 39 24 36 22 31 Z"
      class="ink-cyan mid"
    />
    <path
      d="M22 31 C18 21 30 14 46 16 C63 17 72 24 69 33 C66 41 50 42 35 40 C26 39 24 36 22 31 Z"
      class="stroke-main"
      stroke-width="2"
    />
    <path d="M31 27 Q37 24 43 27 T55 27 M37 34 Q43 31 49 34" class="stroke-paper" stroke-width="2.1" />
  </svg>`,

  // ── ランドマーク・乗り物 ──
  lighthouse: () => html`
  <svg class="sticker" viewBox="0 0 76 70" aria-hidden="true">
    <path
      d="M16 58 L27 16 Q32 8 40 14 L64 10 Q69 12 67 22 L54 27 L58 58 Q59 64 52 64 L22 64 Q15 64 16 58 Z"
      class="paper"
    />
    <polygon points="36,19 63,14 63,25" class="ink-lemon high" />
    <polygon points="31,24 41,24 46,57 26,57" class="paper-fill" />
    <polygon points="29.5,35 42.5,35 44,45 28,45" class="ink-red" />
    <circle cx="36" cy="20" r="5" class="ink-lemon stroked" />
    <polygon points="31,24 41,24 46,57 26,57" class="stroke-main" />
  </svg>`,

  tower: () => html`
  <svg class="sticker" viewBox="0 0 64 72" aria-hidden="true">
    <path
      d="M14 60 L26 14 Q32 6 38 14 L50 60 Q52 66 45 66 L19 66 Q12 66 14 60 Z"
      class="paper"
    />
    <polygon points="32,18 22,58 42,58" class="ink-red high" />
    <polygon points="27.5,38 36.5,38 39,48 25,48" class="paper-fill" />
    <polygon points="32,17 22,58 42,58" class="stroke-main" />
    <path d="M23 19 A10 10 0 0 1 41 19" class="stroke-main" stroke-width="2" />
  </svg>`,

  bridge: () => html`
  <svg class="sticker" viewBox="0 0 94 52" aria-hidden="true">
    <rect x="6" y="8" width="82" height="36" rx="12" class="paper" />
    <rect x="13" y="32" width="68" height="7" rx="3.5" class="ink-cyan half" />
    <g class="stroke-red" stroke-width="2.8">
      <line x1="30" y1="16" x2="30" y2="34" />
      <line x1="64" y1="16" x2="64" y2="34" />
      <path d="M15 32 Q23 28 30 17 Q47 32 64 17 Q71 28 79 32" stroke-width="2.2" />
    </g>
    <line x1="13" y1="33" x2="81" y2="33" class="stroke-main" stroke-width="2.3" />
  </svg>`,

  town: () => html`
  <svg class="sticker" viewBox="0 0 86 58" aria-hidden="true">
    <path
      d="M10 47 L10 26 Q10 20 16 20 L26 20 L26 14 Q26 8 32 8 L46 8 Q52 8 52 14 L52 24 L70 24 Q76 24 76 30 L76 47 Q76 52 70 52 L16 52 Q10 52 10 47 Z"
      class="paper"
    />
    <rect x="16" y="26" width="15" height="20" class="ink-pink" />
    <rect x="31" y="14" width="18" height="32" class="ink-cyan" />
    <rect x="49" y="29" width="21" height="17" class="ink-lemon" />
    <g class="paper-fill">
      <rect x="36" y="20" width="4" height="5" />
      <rect x="42" y="29" width="4" height="5" />
      <rect x="57" y="34" width="5" height="5" />
    </g>
    <g class="stroke-main" stroke-width="2.1">
      <rect x="15" y="25" width="15" height="21" />
      <rect x="30" y="13" width="18" height="33" />
      <rect x="48" y="28" width="21" height="18" />
    </g>
  </svg>`,

  tent: () => html`
  <svg class="sticker" viewBox="0 0 80 58" aria-hidden="true">
    <path
      d="M12 47 L35 14 Q40 7 45 14 L68 47 Q71 52 64 52 L16 52 Q9 52 12 47 Z"
      class="paper"
    />
    <polygon points="41,16 18,47 63,47" class="ink-lemon" />
    <polygon points="41,29 33,47 49,47" class="ink-red" />
    <polygon points="40,15 17,46 62,46" class="stroke-main" />
  </svg>`,

  yacht: () => html`
  <svg class="sticker" viewBox="0 0 74 66" aria-hidden="true">
    <path
      d="M12 48 L18 39 L32 39 L33 14 Q37 8 42 14 L60 39 L63 48 Q62 56 54 56 L21 56 Q11 56 12 48 Z"
      class="paper"
    />
    <polygon points="37,16 21,39 37,39" class="ink-lemon" />
    <polygon points="40,20 56,39 40,39" class="ink-red" />
    <polygon points="18,43 57,43 52,51 23,51" class="ink-cyan" />
    <g class="stroke-main" stroke-width="2.1">
      <polygon points="37,16 21,39 37,39" />
      <polygon points="40,20 56,39 40,39" />
      <polygon points="18,43 57,43 52,51 23,51" />
    </g>
  </svg>`,

  balloon: () => html`
  <svg class="sticker" viewBox="0 0 66 76" aria-hidden="true">
    <path
      d="M33 8 C47 8 56 18 56 31 C56 42 47 50 42 56 L42 65 Q42 70 36 70 L30 70 Q24 70 24 65 L24 56 C19 50 10 42 10 31 C10 18 19 8 33 8 Z"
      class="paper"
    />
    <circle cx="33" cy="31" r="18" class="ink-pink" />
    <path d="M33 13 A18 18 0 0 1 33 49 Z" class="ink-lemon" />
    <circle cx="33" cy="31" r="18" class="stroke-main" />
    <rect x="28" y="56" width="10" height="8" rx="1.5" class="ink-sand stroked" stroke-width="2" />
    <line x1="29" y1="48" x2="30" y2="56" class="stroke-main" stroke-width="1.8" />
    <line x1="37" y1="48" x2="36" y2="56" class="stroke-main" stroke-width="1.8" />
  </svg>`,

  // ── 万能装飾 ──
  compass: (active) => html`
  <svg
    class=${active == null ? 'sticker' : computed(() => ({ sticker: true, 'compass-active': active.get() }))}
    viewBox="0 0 68 68"
    aria-hidden="true"
  >
    <g class="compass-dial">
      <circle cx="34" cy="34" r="27" class="paper compass-ring" />
      <polygon points="34,12 42,34 26,34" class="ink-red stroked" stroke-width="2" />
      <polygon points="34,56 42,34 26,34" class="ink-cyan stroked" stroke-width="2" />
    </g>
    <circle cx="34" cy="34" r="3.6" class="compass-pin" />
  </svg>`,

  'star-lemon': () => html`
  <svg class="sticker" viewBox="0 0 48 48" aria-hidden="true">
    <path
      d="M24 3 L29.5 16.5 L44 17.5 L33 27 L36.5 41 L24 33.5 L11.5 41 L15 27 L4 17.5 L18.5 16.5 Z"
      class="paper"
      stroke-width="2.5"
    />
    <path d="M24 9 L28 18 L38 18.8 L30.5 25.8 L33 36 L24 30.5 L15 36 L17.5 25.8 L10 18.8 L20 18 Z" class="ink-lemon" />
  </svg>`,

  'star-red': () => html`
  <svg class="sticker" viewBox="0 0 48 48" aria-hidden="true">
    <path
      d="M24 3 L29.5 16.5 L44 17.5 L33 27 L36.5 41 L24 33.5 L11.5 41 L15 27 L4 17.5 L18.5 16.5 Z"
      class="paper"
      stroke-width="2.5"
    />
    <path d="M24 9 L28 18 L38 18.8 L30.5 25.8 L33 36 L24 30.5 L15 36 L17.5 25.8 L10 18.8 L20 18 Z" class="ink-red" />
  </svg>`,

  sparkle: () => html`
  <svg class="sticker" viewBox="0 0 76 56" aria-hidden="true">
    <path d="M28 7 Q30 26 47 28 Q30 30 28 49 Q26 30 9 28 Q26 26 28 7 Z" class="paper" stroke-width="2.3" />
    <path d="M28 13 Q29.5 26.5 41 28 Q29.5 29.5 28 43 Q26.5 29.5 15 28 Q26.5 26.5 28 13 Z" class="ink-lemon" />
    <circle cx="56" cy="36" r="5" class="ink-cyan stroked" stroke-width="2" />
  </svg>`,

  cloud: () => html`
  <svg class="sticker" viewBox="0 0 92 54" aria-hidden="true">
    <path
      d="M20 44 L72 44 A13 13 0 0 0 72 18 A17 17 0 0 0 40 15 A14 14 0 0 0 17 26 A10 10 0 0 0 20 44 Z"
      class="paper"
    />
    <path
      d="M22 39 L70 39 A8.5 8.5 0 0 0 70 22 A12 12 0 0 0 44 20 A10 10 0 0 0 22 28 A6 6 0 0 0 22 39 Z"
      class="ink-cyan tint"
    />
  </svg>`,

  moon: () => html`
  <svg class="sticker" viewBox="0 0 68 68" aria-hidden="true">
    <circle cx="34" cy="34" r="26" class="paper" />
    <path d="M36 16 A18 18 0 1 0 50 44 A13.5 13.5 0 1 1 36 16 Z" class="ink-lemon stroked" stroke-width="2" />
    <circle cx="46" cy="25" r="3.2" class="ink-lavender stroked" stroke-width="1.6" />
  </svg>`,

  plane: () => html`
  <svg class="sticker" viewBox="0 0 88 54" aria-hidden="true">
    <path d="M10 42 Q24 45 32 34" class="stroke-trail" />
    <path
      d="M32 24 L76 10 Q81 8 78 14 L58 46 Q55 50 51 45 L45 37 L35 39 Q31 39 33 34 L34 30 L30 28 Q27 26 32 24 Z"
      class="paper"
      stroke-width="2.3"
    />
    <polygon points="36,26 73,14 52,41 47,33" class="ink-cyan half" />
    <polygon points="36,26 73,14 52,41 47,33" class="stroke-main" stroke-width="2" />
  </svg>`,

  gulls: () => html`
  <svg class="sticker" viewBox="0 0 84 48" aria-hidden="true">
    <path
      d="M10 29 Q17 12 31 19 Q42 9 54 19 Q66 14 74 27 Q67 36 52 33 Q40 40 26 33 Q14 38 10 29 Z"
      class="paper"
      stroke-width="2.2"
    />
    <path d="M18 27 Q24 19 31 25 Q37 17 45 24" class="stroke-main" stroke-width="2.5" />
    <path d="M47 26 Q52 19 58 24 Q63 18 68 23" class="stroke-cyan" stroke-width="2.3" />
  </svg>`,

  flag: () => html`
  <svg class="sticker" viewBox="0 0 62 68" aria-hidden="true">
    <path
      d="M16 57 L16 12 Q16 7 22 9 L50 20 Q55 22 50 26 L27 35 L27 57 Q27 62 21.5 62 Q16 62 16 57 Z"
      class="paper"
    />
    <polygon points="22,14 47,23 22,32" class="ink-red" />
    <path d="M22 14 L22 56 M22 14 L47 23 L22 32" class="stroke-main" stroke-width="2.3" />
  </svg>`,
};

/**
 * フィールドマップのダイカットステッカーを描画する。
 * 紙白フチ＋主線（--border）＋フラット影（--note-shadow）＋あせたインク色で統一する。
 *
 * @param {MapStickerId} id
 * @param {{ active?: import('elii').Signal<boolean> }} [opts]
 */
export function MapSticker(id, opts) {
  return STICKER_SVGS[id](opts?.active);
}

css`
  .sticker {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
    filter: drop-shadow(0.06rem 0.08rem 0 var(--note-shadow, #c5cee2));
    transition:
      transform 180ms ease-out,
      filter 180ms ease-out;
  }

  .compass-active {
    transform: scale(1.07);
    filter: drop-shadow(0.11rem 0.14rem 0 var(--note-shadow, #c5cee2));

    & .compass-pin {
      opacity: 1;
      transform: scale(1);
    }
  }

  .paper {
    fill: #fffef9;
    stroke: var(--border);
    stroke-width: 2.4;
    stroke-linejoin: round;
  }

  .compass-ring {
    stroke-width: 3.4;
  }

  .compass-dial {
    transform-box: fill-box;
    transform-origin: center;
    transform: rotate(var(--compass-deg, 0deg));
    transition: transform 160ms ease-out;
  }

  .compass-pin {
    fill: #fffef9;
    stroke: var(--border);
    stroke-width: 2;
    opacity: 0;
    transform-box: fill-box;
    transform-origin: center;
    transform: scale(0.4);
    transition:
      opacity 160ms ease-out,
      transform 160ms ease-out;
  }

  .paper-fill {
    fill: #fffef9;
  }

  .stroke-main {
    fill: none;
    stroke: var(--border);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .stroke-paper {
    fill: none;
    stroke: #fffef9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .stroke-cyan {
    fill: none;
    stroke: #7ab4cf;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .stroke-red {
    fill: none;
    stroke: #cf5663;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .stroke-trail {
    fill: none;
    stroke: var(--border);
    stroke-width: 2;
    stroke-dasharray: 3.5 4;
    stroke-linecap: round;
    opacity: 0.7;
  }

  .stroked {
    stroke: var(--border);
    stroke-width: 2.2;
    stroke-linejoin: round;
  }

  .ink-red {
    fill: #cf5663;
  }

  .ink-lemon {
    fill: #ebd27a;
  }

  .ink-cyan {
    fill: #7ab4cf;
  }

  .ink-mint {
    fill: #74bfa6;
  }

  .ink-pink {
    fill: #e09eb4;
  }

  .ink-lavender {
    fill: #a89cd4;
  }

  .ink-olive {
    fill: #9db578;
  }

  .ink-sand {
    fill: #e3c898;
  }

  .ink-ice {
    fill: #dff2f8;
  }

  .tint {
    opacity: 0.28;
  }

  .soft {
    opacity: 0.42;
  }

  .half {
    opacity: 0.56;
  }

  .mid {
    opacity: 0.72;
  }

  .high {
    opacity: 0.84;
  }
`;

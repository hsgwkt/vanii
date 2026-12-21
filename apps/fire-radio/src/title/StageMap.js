import elii, { computed } from 'elii';
import { hasSize6Visible, markOf } from '../game/progress.js';
import { stageList } from '../game/stages.js';
import { MiniClearStamp } from '../shared/OnAirStamp.js';
import { themeFor } from '../shared/themes.js';
import { Button } from '../shared/ui/Button.js';
import { Icon } from '../shared/ui/Icon.js';
import { compassActive, compassAngle, toggleCompass } from './compass.js';
import { MapSticker } from './MapSticker.js';
import { areaRevealSteps, buildMapLayout, CELL_UNIT, linkGeometry, markerFillRect, markerStrokeBars, positionKey } from './terrain.js';

const { html, css } = elii(import.meta.url);

const REVEAL_STEP_MS = 55;

/**
 * ステージマップ。6 列の複雑地形を半透過マーカー線＋ずらし面で描き、
 * エリア間の手書き曲線点線（海峡は水色マーカー帯を併記）、フィールドステッカー、付箋エリアラベル、電波塔シグナルを重ねる。
 *
 * @param {{
 *   map: StageMapData,
 *   progress: import('elii').Signal<Progress>,
 *   selected: import('elii').Signal<string>,
 *   started: import('elii').Signal<boolean>,
 *   openingArea: import('elii').Signal<string>,
 *   onSelect: (key: string) => void,
 *   onOpenArea: (area: string) => void,
 * }} props
 */
export function StageMap({ map, progress, selected, started, openingArea, onSelect, onOpenArea }) {
  const layout = computed(() => buildMapLayout(map, progress.get()));
  const showSizeNote = computed(() => hasSize6Visible(progress.get(), stageList));

  return html`
  <div
    class="map-wrap"
    role="group"
    aria-label="ステージマップ"
  >
    ${computed(() => {
      const current = layout.get();
      const prog = progress.get();
      const showNote = showSizeNote.get();
      const opening = openingArea.get();
      const revealSteps =
        opening !== '' && map.areas[opening] != null
          ? areaRevealSteps(current.stages, opening, map.areas[opening].entryKey)
          : /** @type {Map<string, number>} */ (new Map());
      let maxRevealStep = 0;
      for (const step of revealSteps.values()) {
        if (step > maxRevealStep) maxRevealStep = step;
      }
      const width = current.cols * CELL_UNIT;
      const height = current.rows * CELL_UNIT;
      const tileStages = current.stages.filter((s) => s.state !== 'signal');
      const byPos = new Map(tileStages.map((s) => [positionKey(s.row, s.col), s]));
      let openingStickerOrder = 0;

      return html`
      <div class="map-layer" style=${{ '--cols': String(current.cols) }}>
        <svg class="link-layer" viewBox=${`0 0 ${width} ${height}`} aria-hidden="true">
          ${current.links.map((link) => linkSvg(link, current.cols))}
        </svg>

        <svg class="marker-layer" viewBox=${`0 0 ${width} ${height}`} aria-hidden="true">
          ${tileStages.map((stage) => {
            if (stage.state !== 'playable') return null;
            const rect = markerFillRect(stage);
            const step = revealSteps.get(stage.key);
            const el = markerRectSvg(rect, themeFor(stage.area).markerFill);
            return step == null ? el : html`<g class="reveal-svg" style=${{ '--reveal-delay': `${step * REVEAL_STEP_MS}ms` }}>${el}</g>`;
          })}
          ${tileStages.map((stage) => {
            const theme = themeFor(stage.area);
            const color = stage.state === 'locked' ? theme.markerStrokeLocked : theme.markerStroke;
            const bars = markerStrokeBars(stage, byPos).map((bar) => markerRectSvg(bar, color));
            const step = revealSteps.get(stage.key);
            return step == null
              ? bars
              : html`<g class="reveal-svg" style=${{ '--reveal-delay': `${step * REVEAL_STEP_MS}ms` }}>${bars}</g>`;
          })}
        </svg>

        <div class="grid">
          ${Array.from({ length: current.rows }, (_, i) => html`<div class="spacer" style=${{ gridRow: String(i + 1), gridColumn: '1' }} aria-hidden="true"></div>`)}
          ${current.stages.map((placed) => cellView(placed, prog, selected, started, revealSteps.get(placed.key), onSelect, onOpenArea))}
        </div>

        ${current.stickers.map((sticker) => {
          const order = opening === sticker.area ? openingStickerOrder++ : null;
          return stickerView(sticker, current.cols, current.rows, order);
        })}

        ${current.notes.map((note) => noteView(note, current.cols, current.rows, showNote, opening === note.area ? maxRevealStep + 1 : null))}
      </div>`;
    })}
  </div>`;
}

/**
 * @param {import('./terrain.js').PlacedLink} link
 * @param {number} cols
 */
function linkSvg(link, cols) {
  const geo = linkGeometry(link, cols);
  return html`
  <g>
    ${
      geo.wavePath != null
        ? html`
          <path
            d=${geo.wavePath}
            fill="none"
            stroke="rgb(132 194 238 / 0.34)"
            stroke-width="30"
            stroke-linecap="round"
          />`
        : null
    }
    <path
      d=${geo.curvePath}
      fill="none"
      stroke="#5d6b8a"
      stroke-width="4"
      stroke-dasharray="6 7"
      stroke-linecap="round"
      opacity="0.78"
    />
  </g>`;
}

/**
 * @param {import('./terrain.js').MarkerRect} rect
 * @param {string} fill
 */
function markerRectSvg(rect, fill) {
  return html`
  <rect
    x=${rect.x.toFixed(1)}
    y=${rect.y.toFixed(1)}
    width=${rect.width.toFixed(1)}
    height=${rect.height.toFixed(1)}
    rx=${rect.rx.toFixed(1)}
    fill=${fill}
    transform=${`rotate(${rect.deg.toFixed(2)} ${rect.cx.toFixed(1)} ${rect.cy.toFixed(1)})`}
  />`;
}

/**
 * @param {import('./terrain.js').PlacedStage} placed
 * @param {Progress} progress
 * @param {import('elii').Signal<string>} selected
 * @param {import('elii').Signal<boolean>} started
 * @param {number | undefined} revealStep
 * @param {(key: string) => void} onSelect
 * @param {(area: string) => void} onOpenArea
 */
function cellView(placed, progress, selected, started, revealStep, onSelect, onOpenArea) {
  const posStyle = {
    gridRow: String(placed.row),
    gridColumn: String(placed.col),
  };

  if (placed.state === 'locked') {
    return html`<div class="cell locked" style=${posStyle} aria-hidden="true"></div>`;
  }

  if (placed.state === 'signal') {
    return html`
    <div class="cell signal" style=${posStyle} data-stage-key=${placed.key}>
      ${computed(() =>
        started.get()
          ? Button({
              label: '新しい電波を受信してエリアを開く',
              onclick: () => onOpenArea(placed.area),
              children: html`
              <span class="signal-inner">
                <span class="signal-ring small" aria-hidden="true"></span>
                <span class="signal-ring large" aria-hidden="true"></span>
                <span class="signal-badge" aria-hidden="true">${Icon('tower')}</span>
              </span>`,
            })
          : null,
      )}
    </div>`;
  }

  const theme = themeFor(placed.area);
  const mark = markOf(progress, placed.key);
  const isNew = mark === 'new';
  const isCleared = mark === 'assisted' || mark === 'clean';
  const cellStyle =
    revealStep == null
      ? { ...posStyle, color: theme.photoShadow }
      : { ...posStyle, color: theme.photoShadow, '--reveal-delay': `${revealStep * REVEAL_STEP_MS}ms` };

  return html`
  <div
    class=${{ cell: true, stage: true, 'reveal-cell': revealStep != null }}
    style=${cellStyle}
    data-stage-key=${placed.key}
  >
    ${Button({
      pressed: computed(() => selected.get() === placed.key),
      label: `${placed.name} ${placed.subtitle}、${markText(mark)}`,
      onclick: () => onSelect(placed.key),
      children: [
        isCleared ? html`<span class="cell-stamp" aria-hidden="true">${MiniClearStamp(mark)}</span>` : null,
        isNew ? html`<span class="new-sticker" aria-hidden="true">NEW</span>` : null,
        html`<span class="stage-name">${placed.name}</span>`,
        html`<span class="stage-subtitle">${placed.subtitle}</span>`,
      ],
    })}
  </div>`;
}

/**
 * @param {import('./terrain.js').PlacedSticker} sticker
 * @param {number} cols
 * @param {number} rows
 * @param {number | null} revealOrder
 */
function stickerView(sticker, cols, rows, revealOrder) {
  const left = `${(((sticker.col - 0.5) / cols) * 100).toFixed(2)}%`;
  const top = `${(((sticker.row - 0.5) / rows) * 100).toFixed(2)}%`;
  const width = `${((sticker.size / cols) * 100).toFixed(2)}%`;
  const style = {
    left,
    top,
    width,
    '--sticker-rot': `${sticker.rot}deg`,
    ...(revealOrder == null ? {} : { '--reveal-delay': `${110 + revealOrder * REVEAL_STEP_MS}ms` }),
  };
  if (sticker.id === 'compass') {
    return html`
    <div
      class=${{ 'map-sticker': true, interactive: true, 'reveal-sticker': revealOrder != null }}
      style=${computed(() => ({ ...style, '--compass-deg': `${compassAngle.get().toFixed(1)}deg` }))}
    >
      ${Button({
        label: 'コンパス',
        pressed: compassActive,
        onclick: () => void toggleCompass(sticker.rot),
        children: MapSticker(sticker.id, { active: compassActive }),
      })}
    </div>`;
  }
  return html`
  <div
    class=${{ 'map-sticker': true, 'reveal-sticker': revealOrder != null }}
    style=${style}
    aria-hidden="true"
  >
    ${MapSticker(sticker.id)}
  </div>`;
}

/**
 * @param {import('./terrain.js').PlacedNote} note
 * @param {number} cols
 * @param {number} rows
 * @param {boolean} showSizeNote
 * @param {number | null} revealStep
 */
function noteView(note, cols, rows, showSizeNote, revealStep) {
  const theme = themeFor(note.area);
  const left = `${((note.col / cols) * 100).toFixed(1)}%`;
  const top = `${(((note.row - 0.5) / rows) * 100).toFixed(1)}%`;
  const style = {
    left,
    top,
    '--border': theme.photoShadow,
    '--note-shadow': theme.noteShadow,
    '--note-bg': theme.stickyBg,
    '--note-tab': theme.stickyTab,
    '--note-rot': `${note.rot}deg`,
    ...(revealStep == null ? {} : { '--reveal-delay': `${revealStep * REVEAL_STEP_MS + 30}ms` }),
  };
  return html`
  <div
    class=${{ 'sticky-note': true, 'reveal-note': revealStep != null }}
    style=${style}
    aria-hidden="true"
  >
    <div class="note-body">
      <span class="note-code">${note.code}</span>
      <span class="note-label">${note.label}</span>
      ${showSizeNote && note.note ? html`<span class="note-size">${note.note}</span>` : null}
    </div>
  </div>`;
}

/**
 * @param {'new' | ClearLevel | null} mark
 */
function markText(mark) {
  if (mark === 'new') return '未プレイ';
  if (mark === 'assisted') return 'アシストありでクリア';
  if (mark === 'clean') return 'アシストなしでクリア';
  return 'プレイ済み';
}

css`
  .map-wrap {
    width: 100%;
  }

  .map-layer {
    position: relative;
    width: 100%;
  }

  .link-layer,
  .marker-layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: visible;
  }

  .link-layer {
    z-index: 1;
    overflow: hidden;
  }

  .marker-layer {
    z-index: 2;
    mix-blend-mode: multiply;
  }

  .grid {
    position: relative;
    z-index: 3;
    display: grid;
    grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    width: 100%;
  }

  .map-sticker {
    position: absolute;
    z-index: 4;
    pointer-events: none;
    transform: translate(-50%, -50%) rotate(var(--sticker-rot, 0deg));

    &.interactive {
      pointer-events: auto;

      > button {
        display: block;
        width: 100%;
        padding: 0;
        border-radius: 50%;

        &:focus-visible {
          outline: 0.12rem solid #dc3545;
          outline-offset: 0.08rem;
        }
      }
    }
  }

  .spacer,
  .cell {
    position: relative;
    aspect-ratio: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .spacer {
    pointer-events: none;
    visibility: hidden;
  }

  .stage > button {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.08rem;
    width: 100%;
    height: 100%;
    padding: 0.2rem 0.14rem 0.15rem;
    border-radius: 0.35rem;

    &:focus-visible {
      outline: 0.12rem solid #dc3545;
      outline-offset: -0.18rem;
    }
  }

  .stage-name {
    position: relative;
    z-index: 1;
    font-size: 0.62rem;
    font-weight: 900;
    line-height: 1.05;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }

  .stage-subtitle {
    position: relative;
    z-index: 1;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.44rem;
    font-weight: 700;
    line-height: 1.05;
    opacity: 0.8;
    padding-inline: 0.08rem;
  }

  /* NEW デコシール（あせた朱＋紙白フチ＋主線外縁＋フラット影、左上内側へ小さく貼る） */
  .new-sticker {
    position: absolute;
    top: 10%;
    left: 6%;
    z-index: 2;
    padding: 0.06rem 0.2rem;
    border-radius: 0.24rem;
    background: #cf5663;
    color: #fffef9;
    font-family: var(--font-print);
    font-size: 0.42rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    line-height: 1;
    border: 0.08rem solid #fffef9;
    box-shadow:
      0 0 0 0.05rem var(--border),
      0.05rem 0.06rem 0 var(--note-shadow, #c5cee2);
    transform: rotate(-10deg);
    pointer-events: none;
  }

  .cell-stamp {
    position: absolute;
    top: 0;
    right: 0;
    width: 45%;
    height: 45%;
    pointer-events: none;
  }

  /* 電波塔シグナル（未展開エリアの入口） */
  .signal > button {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
  }

  .signal-inner {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    animation: signal-appear 380ms cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  .signal-ring {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    border-radius: 50%;
    pointer-events: none;
    opacity: 0;

    &.small {
      width: 3rem;
      height: 3rem;
      border: 0.12rem solid #d94352;
      animation: signal-step-small 1.4s steps(1, end) infinite;
    }

    &.large {
      width: 3.95rem;
      height: 3.95rem;
      border: 0.11rem dashed #d6981c;
      animation: signal-step-large 1.4s steps(1, end) infinite;
    }
  }

  .signal-badge {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.05rem;
    height: 2.05rem;
    border-radius: 50%;
    background: #f5c842;
    border: 0.16rem solid #fffef9;
    box-shadow:
      0 0 0 0.09rem var(--border),
      0.11rem 0.14rem 0 var(--note-shadow, #c5cee2);
    color: #d94352;
    transform: rotate(-6deg);

    > svg {
      width: 1.05rem;
      height: 1.05rem;
    }
  }

  /* 付箋エリアラベル（カウントなし。左ののり面を根本に右へわずかに広がるくさび影） */
  .sticky-note {
    position: absolute;
    z-index: 5;
    pointer-events: none;
    display: inline-flex;
    transform: rotate(var(--note-rot, -1.5deg));

    &::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: 0;
      border-radius: 0.12rem;
      background: var(--note-shadow, #c5cee2);
      transform-origin: 0% 100%;
      transform: translate(0.02rem, 0.02rem) rotate(1.8deg);
    }
  }

  .note-body {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: baseline;
    gap: 0.22rem;
    padding: 0.18rem 0.48rem 0.18rem 0.56rem;
    border: 0.08rem solid var(--border);
    border-radius: 0.12rem;
    background: var(--note-bg);
    color: var(--border);
    line-height: 1.1;
    white-space: nowrap;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 0.24rem;
      background: var(--note-tab);
      opacity: 0.72;
    }
  }

  .note-code {
    font-size: 0.58rem;
    font-weight: 900;
    opacity: 0.78;
  }

  .note-label {
    font-size: 0.58rem;
    font-weight: 900;
  }

  .note-size {
    font-size: 0.44rem;
    font-weight: 700;
    opacity: 0.68;
  }

  @keyframes signal-appear {
    0% {
      transform: scale(0.35);
      opacity: 0;
    }

    62% {
      transform: scale(1.1);
      opacity: 1;
    }

    100% {
      transform: scale(1);
      opacity: 1;
    }
  }

  @keyframes signal-step-small {
    0%,
    33.3% {
      opacity: 0;
    }

    33.31%,
    66.6% {
      opacity: 0.92;
    }

    66.61%,
    100% {
      opacity: 0;
    }
  }

  @keyframes signal-step-large {
    0%,
    66.6% {
      opacity: 0;
    }

    66.61%,
    100% {
      opacity: 0.88;
    }
  }

  .reveal-svg {
    transform-box: fill-box;
    transform-origin: center;
    animation: area-cell-reveal 260ms cubic-bezier(0.22, 1, 0.36, 1) var(--reveal-delay, 0ms) both;
  }

  .reveal-cell {
    animation: area-cell-reveal 260ms cubic-bezier(0.22, 1, 0.36, 1) var(--reveal-delay, 0ms) both;
  }

  .reveal-note {
    animation: area-note-reveal 280ms cubic-bezier(0.22, 1, 0.36, 1) var(--reveal-delay, 0ms) both;
  }

  .reveal-sticker {
    animation: area-sticker-reveal 300ms cubic-bezier(0.22, 1, 0.36, 1) var(--reveal-delay, 0ms) both;
  }

  @keyframes area-cell-reveal {
    0% {
      opacity: 0;
      transform: scale(0.84);
    }

    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes area-note-reveal {
    0% {
      opacity: 0;
      transform: rotate(var(--note-rot, -1.5deg)) translateY(-0.35rem) scale(1.06);
    }

    100% {
      opacity: 1;
      transform: rotate(var(--note-rot, -1.5deg)) translateY(0) scale(1);
    }
  }

  @keyframes area-sticker-reveal {
    0% {
      opacity: 0;
      transform: translate(-50%, -50%) rotate(var(--sticker-rot, 0deg)) translateY(-0.35rem) scale(1.08);
    }

    100% {
      opacity: 1;
      transform: translate(-50%, -50%) rotate(var(--sticker-rot, 0deg)) translateY(0) scale(1);
    }
  }
`;

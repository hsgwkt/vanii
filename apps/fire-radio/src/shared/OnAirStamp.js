import elii from 'elii';

const { html, css } = elii(import.meta.url);

let maskSeq = 0;

/**
 * 5 芒星の頂点座標列を生成する。
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 */
export function starPoints(cx, cy, r) {
  const r2 = r * 0.5;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const rad = i % 2 === 0 ? r : r2;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

const STAR_POINTS = starPoints(24.5, 25.8, 8.5);
const MINI_STAR_POINTS = starPoints(18, 19, 10.6);

export const STAR_CUT_ANGLES = /** @type {const} */ ([-68, 34, 180]);

/**
 * 星の外枠にかすれ風の切れ目を入れるマスク用線分を 3 方向に生成する。
 * @param {number} cx
 * @param {number} cy
 * @param {number} len
 */
function starCuts(cx, cy, len) {
  return STAR_CUT_ANGLES.map((deg) => {
    const a = (deg * Math.PI) / 180;
    return {
      x2: (cx + len * Math.cos(a)).toFixed(1),
      y2: (cy + len * Math.sin(a)).toFixed(1),
    };
  });
}

const STAR_CUTS = starCuts(24.5, 25.8, 20);
const MINI_STAR_CUTS = starCuts(18, 19, 22);

/**
 * ポラロイド右下に押す角丸 ON AIR スタンプ（日付入り）。
 * 同色（朱赤）で揃え、assisted は一重枠＋二重縁の丸、clean は二重枠＋二重縁の丸み星（外縁尖り）。
 *
 * @param {{ level: ClearLevel, date: string, animate?: boolean }} props
 */
export function OnAirStamp({ level, date, animate = true }) {
  const clean = level === 'clean';
  const maskId = `on-air-star-cut-${++maskSeq}`;
  return html`
  <div class=${{ stamp: true, static: !animate }} role="img" aria-label=${clean ? 'ON AIR（アシストなし）' : 'ON AIR'}>
    <svg class="svg" viewBox="0 0 120 50" aria-hidden="true">
      ${
        clean
          ? html`
            <defs>
              <mask id=${maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="50">
                <rect x="0" y="0" width="120" height="50" fill="#fff" />
                <polygon points=${STAR_POINTS} fill="#000" stroke="#000" stroke-width="5.0" stroke-linejoin="miter" stroke-miterlimit="6" />
                ${STAR_CUTS.map((cut) => html`<line x1="24.5" y1="25.8" x2=${cut.x2} y2=${cut.y2} stroke="#000" stroke-width="1.1" />`)}
              </mask>
            </defs>`
          : null
      }
      <rect class="frame-outer" x="2.5" y="2.5" width="115" height="45" rx="9" />
      ${clean ? html`<rect class="frame-inner" x="6.5" y="6.5" width="107" height="37" rx="6" />` : null}
      ${
        clean
          ? [
              html`<polygon class="star-rim" points=${STAR_POINTS} mask=${`url(#${maskId})`} />`,
              html`<polygon class="star-body" points=${STAR_POINTS} />`,
            ]
          : [html`<circle class="dot-rim" cx="24" cy="25" r="7.4" />`, html`<circle class="dot" cx="24" cy="25" r="5.6" />`]
      }
      <line class="divider" x1="42" y1="27" x2="106" y2="27" />
      <text class="title" x="74.5" y="23.5" text-anchor="middle">ON AIR</text>
      <text class="date" x="74.5" y="38.5" text-anchor="middle">${date}</text>
    </svg>
  </div>`;
}

/**
 * ステージマス右上およびログ行で使う朱赤ミニクリア印（二重縁の丸／二重縁の丸み星のみ）。
 *
 * @param {ClearLevel} level
 */
export function MiniClearStamp(level) {
  const clean = level === 'clean';
  if (!clean) {
    return html`
    <svg class="mini-stamp" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="9.35" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="15 1.4 20 1.3 14 1.4" />
      <circle cx="18" cy="18" r="7.5" fill="currentColor" />
    </svg>`;
  }
  const maskId = `mini-star-cut-${++maskSeq}`;
  return html`
  <svg class="mini-stamp" viewBox="0 0 36 36" aria-hidden="true">
    <defs>
      <mask id=${maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="36" height="36">
        <rect x="0" y="0" width="36" height="36" fill="#fff" />
        <polygon points=${MINI_STAR_POINTS} fill="#000" stroke="#000" stroke-width="4.8" stroke-linejoin="miter" stroke-miterlimit="6" />
        ${MINI_STAR_CUTS.map((cut) => html`<line x1="18" y1="19" x2=${cut.x2} y2=${cut.y2} stroke="#000" stroke-width="1.2" />`)}
      </mask>
    </defs>
    <polygon class="mini-star-rim" points=${MINI_STAR_POINTS} mask=${`url(#${maskId})`} />
    <polygon class="mini-star-body" points=${MINI_STAR_POINTS} />
  </svg>`;
}

css`
  .stamp {
    position: absolute;
    right: var(--stamp-right, 0.25rem);
    bottom: var(--stamp-bottom, 0.1rem);
    z-index: 3;
    width: var(--stamp-width, 6.9rem);
    height: var(--stamp-height, 2.9rem);
    pointer-events: none;
    mix-blend-mode: multiply;
    opacity: 0.88;
    transform: rotate(-8deg);
    translate: random(-0.15rem, 0.15rem) random(-0.1rem, 0.1rem);
    rotate: random(-3.5deg, 3.5deg);
    animation: stamp-pop 260ms cubic-bezier(0.16, 1, 0.3, 1) 1.25s both;

    &.static {
      animation: none;
    }
  }

  .svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    color: #dc3545;
  }

  .frame-outer {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.7;
  }

  .frame-inner {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.2;
  }

  .star-rim {
    fill: currentColor;
    stroke: currentColor;
    stroke-width: 7.4;
    stroke-linejoin: miter;
    stroke-miterlimit: 6;
  }

  .star-body {
    fill: currentColor;
    stroke: currentColor;
    stroke-width: 2.0;
    stroke-linejoin: round;
  }

  .dot {
    fill: currentColor;
  }

  .dot-rim {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.2;
    stroke-dasharray: 12 1.2 16 1.1 11 1.2;
  }

  .divider {
    stroke: currentColor;
    stroke-width: 1.1;
    stroke-dasharray: 2 2;
  }

  .title {
    fill: currentColor;
    font-family: var(--font-print);
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 1.8px;
  }

  .date {
    fill: currentColor;
    font-family: var(--font-print);
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 1.1px;
  }

  .mini-stamp {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    color: #dc3545;
    mix-blend-mode: multiply;
    opacity: 0.9;
    transform: rotate(-9deg);
    rotate: random(-3.5deg, 3.5deg);
  }

  .mini-star-rim {
    fill: currentColor;
    stroke: currentColor;
    stroke-width: 7.4;
    stroke-linejoin: miter;
    stroke-miterlimit: 6;
  }

  .mini-star-body {
    fill: currentColor;
    stroke: currentColor;
    stroke-width: 2.0;
    stroke-linejoin: round;
  }

  @keyframes stamp-pop {
    from {
      opacity: 0;
      transform: scale(1.65) rotate(-14deg);
    }

    to {
      opacity: 0.88;
      transform: scale(1) rotate(-8deg);
    }
  }
`;

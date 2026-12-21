import elii from 'elii';
import { SUIT_SHAPES } from '../suit-shapes.js';
import { Icon } from '../ui/Icon.js';

const { html, css } = elii(import.meta.url);

const DOT_OUTER =
  'M0,-15.5 C9.4,-16.1 16.2,-8.7 15.7,0.6 C15.2,9.7 8.5,16.0 -0.5,15.6 C-9.7,15.2 -16.1,8.3 -15.6,-0.8 C-15.1,-9.5 -8.5,-15.0 0,-15.5 Z';
const DOT_INNER =
  'M0,-10.5 C6.3,-10.9 10.9,-5.9 10.6,0.4 C10.3,6.5 5.7,10.8 -0.3,10.5 C-6.5,10.3 -10.9,5.6 -10.5,-0.5 C-10.2,-6.4 -5.7,-10.1 0,-10.5 Z';
const CHEVRON_PATH = 'M-5.5,-8.1 Q0.4,-3.5 6.0,-0.1 Q0.2,4.0 -5.9,8.2';
const STAR_PATH = 'M12 2.4 L14.8 8.3 L21.2 9.1 L16.5 13.6 L17.7 20.0 L12 16.9 L6.3 20.0 L7.5 13.6 L2.8 9.1 L9.2 8.3 Z';

/**
 * ヘルプ各ページの本文＋図解を返す。
 * @param {HelpId} id
 */
export function HelpPageBody(id) {
  return pages[id]();
}

/** @type {Record<HelpId, () => Element>} */
const pages = {
  about: () => html`
  <div class="body">
    <p>CAMPFIREのアドベントカレンダーで作られたミニゲームです。</p>
    <div class="about-links">
      ${extLink('https://qiita.com/advent-calendar/2026/campfire', 'Advent Calendar 2026', true)}
    </div>
    <dl class="credits">
      <dt>制作</dt>
      <dd>${extLink('https://x.com/hsgwkt', '8kg')}</dd>
      <dt>音楽</dt>
      <dd>${extLink('https://opentracks.com/', 'OpenTracks')}</dd>
      <dt>効果音</dt>
      <dd>${extLink('https://soundeffect-lab.info/', '効果音ラボ')}</dd>
      <dt>フォント</dt>
      <dd>
        ${extLink('https://fonts.google.com/specimen/Yusei+Magic', 'Yusei Magic')}
        ${extLink('https://fonts.google.com/specimen/Stick+No+Bills', 'Stick No Bills')}
      </dd>
    </dl>
  </div>`,

  basic: () => html`
  <div class="body">
    <p>${suit('♠')} ${suit('♥')} ${suit('♦')} ${suit('♣')} の<mark>スート</mark>を並べていく。</p>
    ${figBasic()}
    <div class="paras">
      <p>同じ行・同じ列・線で区切られた同じ領域に、<mark>同じスートは1つだけ</mark>。</p>
      <p>すべて置き切ればクリア。</p>
    </div>
  </div>`,

  assist: () => html`
  <div class="body">
    <section>
      <h3>${headingIcon('hint', true)} ヒント</h3>
      <div class="paras">
        <p>間違いや、次に埋められるマスをチェックしてもらう。</p>
        <p>使うと<mark>アシストあり</mark>のクリアになる。</p>
      </div>
    </section>
    <section>
      <h3>${headingIcon('settings')} サポート表示</h3>
      <div class="paras">
        <p>操作ガイドなどの支援の強さを変えられる。</p>
        <p>「最大」は強力なぶん、ヒントと同じく<mark>アシストあり</mark>のクリアになる。</p>
      </div>
    </section>
  </div>`,

  memo: () => html`
  <div class="body">
    ${figMemo()}
    <div class="paras">
      <p>オンにすると、空きマスに<mark>スートの候補</mark>を書き残せる。</p>
      <p>消したいなら、<mark>メモをオンにしたまま「消す」</mark>を使う。</p>
    </div>
  </div>`,

  size6: () => html`
  <div class="body">
    ${figSize6()}
    <div class="paras">
      <p>盤が広がっても変わらない。<mark>スートは4種類のまま</mark>、各行・列・領域に1つずつ。<mark>マスは使い切らない</mark>。</p>
      <p>白丸のないマスには何も置けない。</p>
    </div>
  </div>`,

  jigsaw: () => html`
  <div class="body">
    ${figJigsaw()}
    <div class="paras">
      <p>領域がとても<mark>不規則</mark>に分かれている。</p>
      <p>ひとつの領域に入るスートの決まりは<mark>いつもと変わらない</mark>。</p>
    </div>
  </div>`,

  none: () => html`
  <div class="body">
    ${figNone()}
    <div class="paras">
      <p>領域の区切りが消えている。気にするのは<mark>行と列だけ</mark>。</p>
    </div>
  </div>`,

  knight: () => html`
  <div class="body">
    ${figKnight()}
    <div class="paras">
      <p>チェスのナイトの動き――<mark>2マス進んで横に1マスずれた先</mark>には、同じスートを置けない。</p>
      <p>離れたマス同士が効き合うので、見落としやすい。</p>
    </div>
  </div>`,

  'color-cell': () => html`
  <div class="body">
    ${figColorCell()}
    <div class="paras">
      <p>赤か黒。</p>
      <p>中央に色のついたマスには、<mark>同じ色のスートしか置けない</mark>。常に二択。</p>
    </div>
  </div>`,

  'color-link': () => html`
  <div class="body">
    ${figColorLink()}
    <div class="paras">
      <p>マス同士を結ぶ線。<mark>縦・横は違う色</mark>で、<mark>斜めは同じ色</mark>。</p>
      <p>線でつながる範囲は、赤と黒のチェック模様をイメージすると読みやすい。</p>
    </div>
  </div>`,

  'color-sum': () => html`
  <div class="body">
    ${figColorSum()}
    <div class="paras">
      <p>マスの小さな数字は、<mark>自分を含む周囲3×3</mark>にある色の数。</p>
      <p>赤か。黒か。それは<mark>数字の置かれたスートの色</mark>が基準になる。</p>
    </div>
  </div>`,

  secret: () => html`
  <div class="body">
    ${figSecret()}
    <div class="paras">
      <p>4つのスートに、<mark>1〜4の数字が1つずつ</mark>隠されている。</p>
      <p>下段の1〜4を押すと候補をメモできる。あくまでもメモ。<mark>クリアには関係ない</mark>。</p>
    </div>
  </div>`,

  'secret-sum': () => html`
  <div class="body">
    ${figSecretSum(html`
    <span class="secret-eq">
      <span>${suit('♠')} = 2</span>
      <span>＋</span>
      <span>${suit('♥')} = 3</span>
    </span>`)}
    <div class="paras">
      <p>マスの間に挟まった数字は、<mark>両側の秘密の数字を足したもの</mark>。</p>
      <p>3。7。そんな端に近い数字ほど手がかりになる。</p>
    </div>
  </div>`,

  'secret-rank': () => html`
  <div class="body">
    ${figSecretRank(html`
    <span class="secret-eq">
      <span>${suit('♦')} = 3</span>
      <span>＞</span>
      <span>${suit('♣')} = 1</span>
    </span>`)}
    <div class="paras">
      <p>マスの間にある不等号は、<mark>両側の秘密の数字を比べている</mark>。</p>
      <p>1や4を、まずは気にしておきたい。</p>
    </div>
  </div>`,

  challenge: () => html`
  <div class="body">
    <section>
      <h3>ランダム</h3>
      <p><mark>これまでのルールを組み合わせた</mark>盤面が、毎回新しく組まれる。</p>
    </section>
    <section>
      <h3>デイリー</h3>
      <p><mark>日替わり</mark>で1問だけ届く。同じ日のうちなら何度でもやり直せて、いちばん良い記録だけが残る。</p>
    </section>
    <div class="thanks">
      <svg class="thanks-star" viewBox="-2 -2 28 28" aria-hidden="true">
        <path d=${STAR_PATH} fill="var(--note-bg)" stroke="var(--border)" stroke-width="1.8" stroke-linejoin="round" />
      </svg>
      <p>ここまで遊んでくれてありがとう！</p>
    </div>
  </div>`,
};

/**
 * 本文・式注記用の赤黒スート文字。
 * @param {'♠' | '♥' | '♦' | '♣'} ch
 */
function suit(ch) {
  return html`<span class=${ch === '♥' || ch === '♦' ? 'suit-red' : 'suit-black'}>${ch}</span>`;
}

/**
 * 見出し横のインラインアイコン。
 * @param {IconName} name
 * @param {boolean} [twoTone]
 */
function headingIcon(name, twoTone = false) {
  return html`
  <span class=${{ 'inline-tool': true, 'two-tone': twoTone }} aria-hidden="true">
    ${Icon(name, { border: true, shadow: true, twoTone })}
  </span>`;
}

/**
 * 新規タブで開く外部リンク。
 * @param {string} href
 * @param {string} label
 * @param {boolean} [lead]
 */
function extLink(href, label, lead = false) {
  return html`<a class=${{ 'lead-link': lead }} href=${href} target="_blank" rel="noopener noreferrer">${label}</a>`;
}

/**
 * @param {number} seed
 */
function jitter(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

/**
 * わずかにたわませた角丸矩形パス（ラフ 2 重塗り用）。
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} seed
 */
function wobbleRectPath(x, y, w, h, seed) {
  const u = Math.min(w, h);
  const r = u * 0.07;
  /**
   * @param {number} k
   * @param {number} amp
   */
  const j = (k, amp) => jitter(seed + k * 3.17) * u * amp;
  const x0 = x + j(1, 0.02);
  const y0 = y + j(2, 0.02);
  const x1 = x + w + j(3, 0.02);
  const y1 = y + h + j(4, 0.02);
  const mxT = (x0 + x1) / 2;
  const myT = y0 + j(5, 0.028);
  const mxR = x1 + j(6, 0.028);
  const myR = (y0 + y1) / 2;
  const mxB = (x0 + x1) / 2;
  const myB = y1 + j(7, 0.028);
  const mxL = x0 + j(8, 0.028);
  const myL = (y0 + y1) / 2;
  return [
    `M${(x0 + r).toFixed(1)},${y0.toFixed(1)}`,
    `Q${mxT.toFixed(1)},${myT.toFixed(1)} ${(x1 - r).toFixed(1)},${y0.toFixed(1)}`,
    `Q${x1.toFixed(1)},${y0.toFixed(1)} ${x1.toFixed(1)},${(y0 + r).toFixed(1)}`,
    `Q${mxR.toFixed(1)},${myR.toFixed(1)} ${x1.toFixed(1)},${(y1 - r).toFixed(1)}`,
    `Q${x1.toFixed(1)},${y1.toFixed(1)} ${(x1 - r).toFixed(1)},${y1.toFixed(1)}`,
    `Q${mxB.toFixed(1)},${myB.toFixed(1)} ${(x0 + r).toFixed(1)},${y1.toFixed(1)}`,
    `Q${x0.toFixed(1)},${y1.toFixed(1)} ${x0.toFixed(1)},${(y1 - r).toFixed(1)}`,
    `Q${mxL.toFixed(1)},${myL.toFixed(1)} ${x0.toFixed(1)},${(y0 + r).toFixed(1)}`,
    `Q${x0.toFixed(1)},${y0.toFixed(1)} ${(x0 + r).toFixed(1)},${y0.toFixed(1)} Z`,
  ].join(' ');
}

/**
 * ラフ 2 重塗りのミニ盤面 SVG ラッパー。
 * @param {number} w
 * @param {number} h
 * @param {string} sizeClass
 * @param {number} seed
 * @param {unknown} children
 */
function miniBoard(w, h, sizeClass, seed, children) {
  const u = Math.min(w, h);
  const pad = u * 0.075;
  const off = u * 0.02;
  const cx = (w / 2).toFixed(1);
  const cy = (h / 2).toFixed(1);
  const d1 = wobbleRectPath(-off, -off * 0.8, w + off * 0.4, h + off * 0.4, seed);
  const d2 = wobbleRectPath(off * 0.8, off, w + off * 0.2, h + off * 0.2, seed + 21);
  const viewBox = `${(-pad).toFixed(1)} ${(-pad).toFixed(1)} ${(w + pad * 2).toFixed(1)} ${(h + pad * 2).toFixed(1)}`;
  return html`
  <svg class=${`mini-board ${sizeClass}`} viewBox=${viewBox} aria-hidden="true">
    <g>
      <path d=${d1} fill="var(--sky-mid)" opacity="0.62" transform=${`rotate(-0.8 ${cx} ${cy})`} />
      <path d=${d2} fill="var(--sky-mid)" opacity="0.62" transform=${`rotate(0.7 ${cx} ${cy})`} />
    </g>
    ${children}
  </svg>`;
}

/**
 * 領域マップから内側の白区切り線パスを作る（1 マス = 100）。
 * @param {number} rows
 * @param {number} cols
 * @param {number[]} map
 */
function regionPathFromGrid(rows, cols, map) {
  let d = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const g = map[r * cols + c];
      if (c + 1 < cols && map[r * cols + c + 1] !== g) {
        d += `M${(c + 1) * 100},${r * 100} L${(c + 1) * 100},${(r + 1) * 100} `;
      }
      if (r + 1 < rows && map[(r + 1) * cols + c] !== g) {
        d += `M${c * 100},${(r + 1) * 100} L${(c + 1) * 100},${(r + 1) * 100} `;
      }
    }
  }
  return d;
}

/**
 * 盤面用スート（灰縁＋白縁）。
 * @param {number} digit
 * @param {number} cx
 * @param {number} cy
 * @param {number} size
 */
function svgSuit(digit, cx, cy, size) {
  const s = SUIT_SHAPES[digit];
  const scale = size / 24;
  const fill = s.red ? '#d63b50' : '#2e3746';
  const transform = `translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${scale.toFixed(3)})`;
  return html`
  <g transform=${transform}>
    <path d=${s.d} fill=${fill} stroke="var(--border)" stroke-width="5.4" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill" />
    <path d=${s.d} fill=${fill} stroke="#fff" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill" />
  </g>`;
}

/**
 * メモ用の極小スート（白縁のみ・実物 SuitMark 準拠）。
 * @param {number} digit
 * @param {number} cx
 * @param {number} cy
 * @param {number} size
 * @param {number} [opacity]
 */
function svgMiniMark(digit, cx, cy, size, opacity = 1) {
  const s = SUIT_SHAPES[digit];
  const scale = size / 24;
  const fill = s.red ? '#d63b50' : '#2e3746';
  const transform = `translate(${(cx - size / 2).toFixed(1)} ${(cy - size / 2).toFixed(1)}) scale(${scale.toFixed(3)})`;
  return html`
  <g transform=${transform} opacity=${opacity}>
    <path d=${s.d} fill=${fill} stroke="#fff" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill" />
  </g>`;
}

/**
 * 空きマス白小丸／色マス丸。
 * @param {number} cx
 * @param {number} cy
 * @param {number} scale
 * @param {boolean | null} [red]
 */
function svgDot(cx, cy, scale, red = null) {
  return html`
  <g transform=${`translate(${cx} ${cy}) scale(${scale})`}>
    <path d=${DOT_OUTER} fill="#fff" />
    ${red !== null ? html`<path d=${DOT_INNER} fill=${red ? '#d63b50' : '#2e3746'} />` : null}
  </g>`;
}

/**
 * 同色数の極小四角シール。
 * @param {number} cx
 * @param {number} cy
 * @param {number} sum
 * @param {number} scale
 */
function svgColorSumSticker(cx, cy, sum, scale) {
  return html`
  <g transform=${`translate(${cx} ${cy}) rotate(-5) scale(${scale}) translate(-10 -10)`}>
    <rect x="0" y="0" width="20" height="20" rx="2.8" fill="var(--note-shadow)" transform="translate(1.8 1.8)" />
    <rect x="0" y="0" width="20" height="20" rx="2.8" fill="#fff" stroke="var(--border)" stroke-width="1.8" />
    <text x="10" y="10.8" text-anchor="middle" dominant-baseline="central" font-family="var(--font-hand)" font-size="16.5" fill="var(--border)">
      ${sum}
    </text>
  </g>`;
}

/**
 * ナイトの利き先バツ印。
 * @param {number} cx
 * @param {number} cy
 * @param {number} size
 */
function svgConflictX(cx, cy, size) {
  const t = size * 0.24;
  const rx = (t * 0.44).toFixed(1);
  const x = (cx - size / 2).toFixed(1);
  const y = (cy - t / 2).toFixed(1);
  return html`
  <g fill="var(--conflict-marker)">
    <rect x=${x} y=${y} width=${size} height=${t.toFixed(1)} rx=${rx} transform=${`rotate(41 ${cx} ${cy})`} />
    <rect x=${x} y=${y} width=${size} height=${t.toFixed(1)} rx=${rx} transform=${`rotate(-49 ${cx} ${cy})`} />
  </g>`;
}

function figBasic() {
  const reg = [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 3, 2, 2, 3, 3];
  const rp = regionPathFromGrid(4, 4, reg);
  /**
   * @param {{ x: number, y: number, w: number, h: number }} hi
   * @param {Record<string, number>} placed
   * @param {string} caption
   * @param {number} seed
   */
  const make4x4 = (hi, placed, caption, seed) => {
    const cells = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const digit = placed[`${r},${c}`];
        const cx = c * 100 + 50;
        const cy = r * 100 + 50;
        cells.push(digit ? svgSuit(digit, cx, cy, 74) : svgDot(cx, cy, 0.72));
      }
    }
    return html`
    <div class="fig-item">
      ${miniBoard(400, 400, 'board-basic', seed, [
        html`<rect x=${hi.x} y=${hi.y} width=${hi.w} height=${hi.h} rx="16" fill="rgb(255 255 255 / 0.34)" />`,
        html`<path d=${rp} fill="none" stroke="#fff" stroke-width="11" stroke-linecap="square" />`,
        ...cells,
      ])}
      <span class="fig-cap">${caption}</span>
    </div>`;
  };
  return html`
  <div class="fig-row tight">
    ${make4x4({ x: 6, y: 106, w: 388, h: 88 }, { '1,0': 1, '1,1': 2, '1,2': 3, '1,3': 4 }, '行', 11)}
    ${make4x4({ x: 106, y: 6, w: 88, h: 388 }, { '0,1': 2, '1,1': 4, '2,1': 1, '3,1': 3 }, '列', 23)}
    ${make4x4({ x: 6, y: 6, w: 188, h: 188 }, { '0,0': 1, '0,1': 2, '1,0': 3, '1,1': 4 }, '領域', 37)}
  </div>`;
}

function figMemo() {
  /** @param {number} deg */
  const arcPos = (deg) => {
    const rad = (deg * Math.PI) / 180;
    return [50 + Math.cos(rad) * 35, 48 + Math.sin(rad) * 35];
  };
  const [x1, y1] = arcPos(155);
  const [x2, y2] = arcPos(112);
  const [x3, y3] = arcPos(68);
  return html`
  <div class="fig-row">
    <div class="memo-tool">
      <span class="memo-icon" aria-hidden="true">${Icon('memo', { border: true, shadow: true, twoTone: true })}</span>
      <span class="memo-tag">メモ ON</span>
    </div>
    <span class="fig-arrow" aria-hidden="true">→</span>
    ${miniBoard(100, 100, 'board-memo', 41, [
      svgDot(50, 46, 0.68),
      svgMiniMark(1, x1, y1, 24),
      svgMiniMark(2, x2, y2, 24, 0.35),
      svgMiniMark(3, x3, y3, 24),
    ])}
  </div>`;
}

function figSize6() {
  const reg = [0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 4, 4, 4, 5, 5, 5];
  const blanks = new Set(['0,1', '0,5', '1,2', '1,3', '2,0', '2,4', '3,2', '3,5', '4,0', '4,3', '5,1', '5,4']);
  const rp = regionPathFromGrid(6, 6, reg);
  const dots = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if (blanks.has(`${r},${c}`)) continue;
      dots.push(svgDot(c * 100 + 50, r * 100 + 50, 0.72));
    }
  }
  return html`
  <div class="fig-row">
    ${miniBoard(600, 600, 'board-size6', 53, [
      html`<rect x="8" y="8" width="284" height="184" rx="16" fill="rgb(255 255 255 / 0.3)" />`,
      html`<rect x="8" y="408" width="584" height="84" rx="16" fill="rgb(255 255 255 / 0.25)" />`,
      html`<rect x="408" y="8" width="84" height="584" rx="16" fill="rgb(255 255 255 / 0.25)" />`,
      html`<path d=${rp} fill="none" stroke="#fff" stroke-width="14" stroke-linecap="square" />`,
      ...dots,
    ])}
  </div>`;
}

function figJigsaw() {
  const reg = [0, 0, 0, 1, 0, 2, 1, 1, 2, 2, 1, 3, 2, 3, 3, 3];
  const rp = regionPathFromGrid(4, 4, reg);
  const dots = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      dots.push(svgDot(c * 100 + 50, r * 100 + 50, 0.72));
    }
  }
  return html`
  <div class="fig-row">
    ${miniBoard(400, 400, 'board-4x4', 61, [
      html`<rect x="6" y="6" width="288" height="88" rx="12" fill="rgb(255 255 255 / 0.32)" />`,
      html`<rect x="6" y="94" width="88" height="100" rx="12" fill="rgb(255 255 255 / 0.32)" />`,
      html`<path d=${rp} fill="none" stroke="#fff" stroke-width="11" stroke-linecap="square" stroke-linejoin="round" />`,
      ...dots,
    ])}
  </div>`;
}

function figNone() {
  const dots = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      dots.push(svgDot(c * 100 + 50, r * 100 + 50, 0.72));
    }
  }
  return html`
  <div class="fig-row">
    ${miniBoard(400, 400, 'board-4x4', 67, [
      html`<rect x="6" y="106" width="388" height="88" rx="16" fill="rgb(255 255 255 / 0.3)" />`,
      html`<rect x="206" y="6" width="88" height="388" rx="16" fill="rgb(255 255 255 / 0.3)" />`,
      ...dots,
    ])}
  </div>`;
}

function figKnight() {
  const targets = new Set(['0,1', '0,3', '1,0', '1,4', '3,0', '3,4', '4,1', '4,3']);
  const cells = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const cx = c * 100 + 50;
      const cy = r * 100 + 50;
      if (r === 2 && c === 2) {
        cells.push(html`<rect x="208" y="208" width="84" height="84" rx="16" fill="rgb(255 255 255 / 0.36)" />`);
        cells.push(svgSuit(1, cx, cy, 74));
      } else if (targets.has(`${r},${c}`)) {
        cells.push(html`<rect x=${c * 100 + 14} y=${r * 100 + 14} width="72" height="72" rx="14" fill="rgb(255 255 255 / 0.24)" />`);
        cells.push(svgConflictX(cx, cy, 42));
      } else {
        cells.push(svgDot(cx, cy, 0.56));
      }
    }
  }
  return html`
  <div class="fig-row">
    ${miniBoard(500, 500, 'board-knight', 73, cells)}
  </div>`;
}

function figColorCell() {
  /** @param {number} digit */
  const soloSuit = (digit) => html`
  <svg viewBox="0 0 40 40" aria-hidden="true">
    ${svgSuit(digit, 20, 20, 32)}
  </svg>`;
  return html`
  <div class="fig-row color-row">
    <div class="color-pair">
      ${miniBoard(100, 100, 'board-dot', 79, svgDot(50, 50, 1.35, true))}
      <span class="fig-arrow" aria-hidden="true">→</span>
      <span class="suit-pair">${soloSuit(2)}${soloSuit(3)}</span>
    </div>
    <span class="color-divider" aria-hidden="true"></span>
    <div class="color-pair">
      ${miniBoard(100, 100, 'board-dot', 83, svgDot(50, 50, 1.35, false))}
      <span class="fig-arrow" aria-hidden="true">→</span>
      <span class="suit-pair">${soloSuit(1)}${soloSuit(4)}</span>
    </div>
  </div>`;
}

function figColorLink() {
  const links = [
    'M50,50 Q100,45 150,50',
    'M50,150 Q100,155 150,150',
    'M50,50 Q45,100 50,150',
    'M150,50 Q155,100 150,150',
    'M50,50 Q103,97 150,150',
    'M150,50 Q97,97 50,150',
  ];
  return html`
  <div class="fig-row">
    ${miniBoard(200, 200, 'board-link', 89, [
      html`
      <g fill="none" stroke="#fff" stroke-width="5.2" stroke-dasharray="9 9" stroke-linecap="round">
        ${links.map((d) => html`<path d=${d} />`)}
      </g>`,
      svgSuit(2, 50, 50, 62),
      svgSuit(1, 150, 50, 62),
      svgSuit(4, 50, 150, 62),
      svgSuit(3, 150, 150, 62),
    ])}
  </div>`;
}

function figColorSum() {
  const grid = [
    [1, 2, 4],
    [3, 2, 1],
    [4, 1, 3],
  ];
  const parts = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const digit = grid[r][c];
      if (SUIT_SHAPES[digit].red) {
        parts.push(html`<rect x=${c * 100 + 8} y=${r * 100 + 8} width="84" height="84" rx="16" fill="rgb(255 255 255 / 0.36)" />`);
      }
      parts.push(svgSuit(digit, c * 100 + 50, r * 100 + 50, 66));
    }
  }
  parts.push(svgColorSumSticker(138, 138, 4, 1.45));
  return html`
  <div class="fig-row">
    ${miniBoard(300, 300, 'board-sum', 97, parts)}
  </div>`;
}

function figSecret() {
  /**
   * @param {number} digit
   * @param {string} val
   * @param {boolean} [muted]
   */
  const chip = (digit, val, muted = false) => html`
  <span class="secret-chip">
    <svg viewBox="0 0 40 40" aria-hidden="true">${svgSuit(digit, 20, 20, 32)}</svg>
    <span>=</span>
    <span class=${{ 'secret-val': true, muted }}>${val}</span>
  </span>`;
  return html`
  <div class="secret-fig" aria-hidden="true">
    <div class="secret-assigns">
      ${chip(1, '1')}
      ${chip(2, '2・4')}
      ${chip(3, '?', true)}
      ${chip(4, '?', true)}
    </div>
    <div class="mini-rankbar">
      <span>1</span>
      <span>2</span>
      <span>3</span>
      <span>4</span>
    </div>
  </div>`;
}

/**
 * @param {Element} note
 */
function figSecretSum(note) {
  return html`
  <div class="fig-row">
    <div class="fig-item">
      ${miniBoard(200, 100, 'board-edge', 101, [
        svgSuit(1, 50, 50, 62),
        svgSuit(2, 150, 50, 62),
        html`
        <text
          x="100"
          y="51"
          text-anchor="middle"
          dominant-baseline="central"
          font-family="var(--font-hand)"
          font-size="34"
          fill="var(--border)"
          stroke="#fff"
          stroke-width="7"
          stroke-linejoin="round"
          paint-order="stroke fill"
        >5</text>`,
      ])}
      ${note}
    </div>
  </div>`;
}

/**
 * @param {Element} note
 */
function figSecretRank(note) {
  return html`
  <div class="fig-row">
    <div class="fig-item">
      ${miniBoard(200, 100, 'board-edge', 109, [
        svgSuit(3, 50, 50, 62),
        svgSuit(4, 150, 50, 62),
        html`
        <g transform="translate(100 50) scale(1.45)">
          <path d=${CHEVRON_PATH} fill="none" stroke="#fff" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d=${CHEVRON_PATH} fill="none" stroke="var(--border)" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" />
        </g>`,
      ])}
      ${note}
    </div>
  </div>`;
}

css`
  .body {
    display: grid;
    gap: 0.62rem;
    align-content: start;

    p {
      margin: 0;
      font-size: 0.78rem;
      line-height: 1.56;
      color: var(--border);
    }

    h3 {
      margin: 0;
      display: flex;
      align-items: center;
      gap: 0.36rem;
      font-size: 0.88rem;
      color: var(--border);
    }

    section {
      display: grid;
      gap: 0.32rem;

      + section {
        margin-top: 0.48rem;
      }
    }

    mark {
      color: inherit;
      padding-inline: 0.08rem;
      border-radius: 0.12rem;
      background: linear-gradient(transparent 54%, var(--note-bg) 54%, var(--note-bg) 96%, transparent 96%);
      -webkit-box-decoration-break: clone;
      box-decoration-break: clone;
    }

    a {
      color: var(--select-edge);
      text-decoration: underline;
      text-underline-offset: 0.16rem;
      text-decoration-thickness: 0.08rem;
      font-size: 0.78rem;
      line-height: 1.5;

      &.lead-link {
        font-size: 0.82rem;
      }
    }
  }

  .paras {
    display: grid;
    gap: 0.44rem;
  }

  .suit-red {
    color: #c92a42;
  }

  .suit-black {
    color: #242e3d;
  }

  .fig-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.55rem;
    padding-block: 0.12rem;

    &.tight {
      gap: 0.5rem 0.42rem;
    }

    &.color-row {
      container-type: inline-size;
      gap: 0.5rem 0.65rem;
    }
  }

  .fig-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.24rem;
  }

  .fig-cap {
    font-size: 0.68rem;
    color: var(--border);
    opacity: 0.88;
    line-height: 1;
  }

  .mini-board {
    display: block;
    max-width: 100%;
    overflow: visible;
  }

  .board-basic {
    width: 5.35rem;
    height: 5.35rem;
  }

  .board-memo {
    width: 4rem;
    height: 4rem;
  }

  .board-size6 {
    width: 7rem;
    height: 7rem;
  }

  .board-4x4 {
    width: 6.4rem;
    height: 6.4rem;
  }

  .board-knight {
    width: 7.2rem;
    height: 7.2rem;
  }

  .board-dot {
    width: 2.55rem;
    height: 2.55rem;
  }

  .board-link,
  .board-sum {
    width: 6.6rem;
    height: 6.6rem;
  }

  .board-edge {
    width: 6.8rem;
    height: 3.55rem;
  }

  .inline-tool {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.18rem;
    height: 1.18rem;
    flex: none;
    color: var(--note-bg);
    --btn-shadow: var(--note-shadow);

    &.two-tone {
      --icon-top: #f7f5ee;
      --icon-bot: #e9e6dc;
    }

    > svg {
      width: 100%;
      height: 100%;
    }
  }

  .memo-tool {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.16rem;
  }

  .memo-icon {
    display: block;
    width: 1.9rem;
    height: 1.9rem;
    --icon-top: #f7f5ee;
    --icon-bot: #e9e6dc;
    --btn-shadow: var(--note-shadow);

    > svg {
      width: 100%;
      height: 100%;
    }
  }

  .memo-tag {
    font-size: 0.62rem;
    color: var(--border);
    padding: 0 0.22rem;
    background: linear-gradient(transparent 56%, var(--note-bg) 56%);
  }

  .fig-arrow {
    font-size: 0.85rem;
    color: var(--border);
    opacity: 0.6;
  }

  .color-pair {
    display: flex;
    align-items: center;
    gap: 0.32rem;
  }

  .suit-pair {
    display: flex;
    align-items: center;
    gap: 0.18rem;

    > svg {
      width: 1.38rem;
      height: 1.38rem;
      overflow: visible;
    }
  }

  .color-divider {
    width: 0.07rem;
    height: 2.1rem;
    background: rgb(from var(--border) r g b / 0.22);
    margin-inline: 0.22rem;
  }

  @container (max-width: 15.8rem) {
    .color-divider {
      display: none;
    }
  }

  .secret-fig {
    display: grid;
    justify-items: center;
    gap: 0.5rem;
    padding-block: 0.12rem;
  }

  .secret-assigns {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.36rem 0.62rem;
  }

  .secret-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.18rem;
    font-family: var(--font-ui);
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--border);

    > svg {
      width: 1.05rem;
      height: 1.05rem;
      overflow: visible;
    }
  }

  .secret-val {
    letter-spacing: 0.04em;
    opacity: 0.9;

    &.muted {
      opacity: 0.52;
    }
  }

  .mini-rankbar {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    width: 8.6rem;
    max-width: 100%;
    border: 0.09rem solid var(--border);
    border-radius: 0.3rem;
    background: linear-gradient(to bottom, #f7f5ee 0 50%, #e9e6dc 50% 100%);
    box-shadow:
      0 0 0 0.07rem #fff,
      0.12rem 0.16rem 0 0.07rem var(--note-shadow);
    overflow: hidden;
    font-family: var(--font-ui);

    > span {
      display: grid;
      place-items: center;
      height: 1.32rem;
      font-size: 0.62rem;
      font-weight: 700;
      color: var(--border);

      + span {
        border-left: 0.07rem solid rgb(from var(--border) r g b / 0.38);
      }
    }
  }

  .secret-eq {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    font-family: var(--font-ui);
    font-size: 0.66rem;
    font-weight: 700;
    color: var(--border);
    opacity: 0.85;
  }

  .thanks {
    margin-top: 0.2rem;
    padding-top: 0.62rem;
    border-top: 0.08rem dashed rgb(from var(--border) r g b / 0.32);
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }

  .thanks-star {
    width: 1.05rem;
    height: 1.05rem;
    flex: none;
  }

  .about-links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem 0.75rem;
  }

  .credits {
    margin: 0.25rem 0 0;
    padding-top: 0.65rem;
    border-top: 0.08rem dashed rgb(from var(--border) r g b / 0.32);
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.4rem 0.85rem;
    align-items: baseline;

    > dt {
      text-align: right;
      font-size: 0.74rem;
      line-height: 1.5;
      color: var(--border);
      opacity: 0.78;
      white-space: nowrap;
    }

    > dd {
      margin: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 0.15rem 0.65rem;
    }
  }
`;

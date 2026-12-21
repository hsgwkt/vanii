/**
 * ヘルプのカタログ項目（表示順とタイトルのみ。本文と図解は shared/modals/HelpPages.js）。
 * @typedef {object} HelpPage
 * @property {HelpId} id
 * @property {string} title
 */

/** @type {HelpPage[]} */
export const helpPages = [
  { id: 'about', title: 'このゲームは？' },
  { id: 'basic', title: 'パズルの基本' },
  { id: 'assist', title: '困ったら' },
  { id: 'memo', title: 'メモ' },
  { id: 'size6', title: '6×6' },
  { id: 'jigsaw', title: 'ジグソー' },
  { id: 'none', title: '領域なし' },
  { id: 'knight', title: 'ナイト' },
  { id: 'color-cell', title: '色マス' },
  { id: 'color-link', title: '色リンク' },
  { id: 'color-sum', title: '同色数' },
  { id: 'secret', title: '秘密数' },
  { id: 'secret-sum', title: '秘密和' },
  { id: 'secret-rank', title: '不等号' },
  { id: 'challenge', title: 'チャレンジ' },
];

/** @type {HelpId[]} */
const catalog = helpPages.map((page) => page.id);

const known = new Set(catalog);

/**
 * @param {unknown} id
 * @returns {id is HelpId}
 */
export function isHelpId(id) {
  return typeof id === 'string' && known.has(/** @type {HelpId} */ (id));
}

/**
 * @param {HelpId} id
 * @returns {HelpPage | null}
 */
export function helpPage(id) {
  return helpPages.find((page) => page.id === id) ?? null;
}

/**
 * about は常に解放済み。配列でなければ初期の about だけ。
 * @param {unknown} ids
 * @returns {HelpId[]}
 */
export function unlockedIds(ids) {
  const source = Array.isArray(ids) ? ids : ['about'];
  /** @type {HelpId[]} */
  const next = [];
  for (const id of source) {
    if (isHelpId(id) && !next.includes(id)) next.push(id);
  }
  if (!next.includes('about')) next.unshift('about');
  return next;
}

/**
 * 保存済みのヘルプ解放をカタログの id だけにする。すでに揃っていれば同じオブジェクトを返す。
 * @param {unknown} value
 * @returns {{ ids: HelpId[] }}
 */
export function normalizeHelpUnlock(value) {
  const stored = value != null && typeof value === 'object' ? /** @type {{ ids?: unknown }} */ (value).ids : undefined;
  const ids = unlockedIds(stored);
  if (Array.isArray(stored) && stored.length === ids.length && stored.every((id, index) => id === ids[index])) {
    return /** @type {{ ids: HelpId[] }} */ (value);
  }
  return { ids };
}

/**
 * 全ステージの basic と、Spec が含むページ。about・操作系は含まない。
 * @param {Spec} spec
 * @returns {HelpId[]}
 */
export function helpIdsFor(spec) {
  /** @type {HelpId[]} */
  const ids = ['basic'];
  if (spec.size === 6) ids.push('size6');
  if (spec.regionType === 'jigsaw') ids.push('jigsaw');
  if (spec.regionType === 'none') ids.push('none');
  if (spec.knight) ids.push('knight');
  if (spec.colorCell) ids.push('color-cell');
  if (spec.colorDiff || spec.colorSame) ids.push('color-link');
  if (spec.colorSum) ids.push('color-sum');
  if (spec.secretRank || spec.secretSum) ids.push('secret');
  if (spec.secretSum) ids.push('secret-sum');
  if (spec.secretRank) ids.push('secret-rank');
  return ids;
}

/**
 * 解放対象のうち、まだ ids に無いものをカタログ順で返す。
 * basic は常に、assist / memo はステージのフラグで決める。
 * @param {{ spec: Spec, unlock: readonly HelpId[], assist?: boolean, memo?: boolean }} stage
 * @param {readonly string[]} ids
 * @returns {HelpId[]}
 */
export function pendingHelp(stage, ids) {
  const have = new Set(ids);
  const want = new Set(helpIdsFor(stage.spec));
  if (stage.assist !== false) want.add('assist');
  if (stage.memo !== false) want.add('memo');
  for (const id of stage.unlock) {
    if (isHelpId(id) && id !== 'about') want.add(id);
  }
  return catalog.filter((id) => want.has(id) && !have.has(id));
}

/**
 * ヘッダーのヘルプを開くページ。選択画面は about。プレイは secret、size6、basic の順。
 * @param {Spec | null} spec
 * @returns {HelpId}
 */
export function helpListStart(spec) {
  if (spec == null) return 'about';
  if (spec.secretRank || spec.secretSum) return 'secret';
  if (spec.size === 6) return 'size6';
  return 'basic';
}

/**
 * @param {readonly HelpId[]} ids
 * @param {Spec | null} spec
 * @returns {number}
 */
export function helpListIndex(ids, spec) {
  const index = ids.indexOf(helpListStart(spec));
  return index < 0 ? 0 : index;
}

/**
 * カタログ順の解放済み。
 * @param {unknown} ids
 * @returns {HelpId[]}
 */
export function unlockedCatalog(ids) {
  const have = new Set(unlockedIds(ids));
  return catalog.filter((id) => have.has(id));
}

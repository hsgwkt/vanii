import { decodeShare, encodeShare } from '../game/share.js';

/** @type {boolean | null} */
let pngShareSupported = null;

/**
 * Web Share API が使えるか。使えない環境ではシェアボタンを出さない。
 * @returns {boolean}
 */
export function canShare() {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/**
 * 指定の File 配列を Web Share API Level 2 で共有できるか。
 * @param {File[]} files
 * @returns {boolean}
 */
export function canShareFiles(files) {
  if (!canShare() || typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

/**
 * PNG 画像のファイル共有（Web Share API Level 2）に対応しているか（結果をキャッシュ）。
 * 非対応環境で不要な Canvas 生成を省き、同期のまま Level 1 共有を呼ぶために使う。
 * @returns {boolean}
 */
export function supportsImageShare() {
  if (pngShareSupported != null) return pngShareSupported;
  if (!canShare() || typeof navigator.canShare !== 'function' || typeof File === 'undefined') {
    pngShareSupported = false;
    return false;
  }
  pngShareSupported = canShareFiles([new File([new Uint8Array(1)], 'fire-radio.png', { type: 'image/png' })]);
  return pngShareSupported;
}

/**
 * @param {ShareData} data
 * @returns {Promise<void>}
 */
async function runShare(data) {
  if (!canShare()) return;
  try {
    await navigator.share(data);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return;
    console.error(error);
  }
}

/**
 * 共有 URL。今の URL からハッシュを落とし、s を付け直す。
 * @param {string} stage
 * @param {number} seed
 * @returns {string}
 */
export function shareUrl(stage, seed) {
  const url = new URL(location.href);
  url.hash = '';
  url.searchParams.set('s', encodeShare(stage, seed));
  return url.toString();
}

/**
 * Web Share API でステージを共有する。キャンセルは何もしない。
 * 画像ファイルがあり files 共有に対応している場合は画像付きで送り（iOS 等での URL 欠落を避けるため text に URL を同梱）、
 * 非対応の場合はテキスト＋URL のみで送る。
 *
 * @param {string} stage
 * @param {number} seed
 * @param {string} text
 * @param {File | null} [file]
 * @returns {Promise<void>}
 */
export function shareStage(stage, seed, text, file = null) {
  const url = shareUrl(stage, seed);
  if (file != null && canShareFiles([file])) {
    return runShare({ title: 'FIRE RADIO', text: `${text}\n${url}`, files: [file] });
  }
  return runShare({ title: 'FIRE RADIO', text, url });
}

/**
 * URL の ?s=... を route に反映し、URL からは s を消す。
 * トークンが壊れていればタイトルに戻す。
 * @param {import('elii').HistoryStateSignal<RouteState>} route
 */
export function takeSharedRoute(route) {
  const url = new URL(location.href);
  const token = url.searchParams.get('s');
  if (token == null) return;

  url.searchParams.delete('s');
  const clean = `${url.pathname}${url.search}${url.hash}`;
  const shared = decodeShare(token);
  if (shared == null) console.error('[fire-radio] invalid share link');

  /** @type {RouteState} */
  const next =
    shared == null
      ? { screen: 'title', stage: '', seed: 0, review: null }
      : { screen: 'play', stage: shared.stage, seed: shared.seed, review: null };

  route.replace(next);
  history.replaceState(next, '', clean);
}

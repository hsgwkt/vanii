/** @import { AssetEntries, AssetEntry } from "./types.js" */
import { entryFromBytes } from './entry.js';

/**
 * @param {URL} url
 * @returns {Promise<{ html: string, url: URL }>}
 */
async function fetchListing(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`failed to fetch listing: ${url} (${res.status})`);
  const type = res.headers.get('content-type') ?? '';
  if (!type.includes('text/html')) throw new Error(`not a directory listing: ${url}`);
  return { html: await res.text(), url: new URL(res.url || url.href) };
}

/**
 * @param {{ path: string, url: string }} file
 * @returns {Promise<AssetEntry>}
 */
async function loadEntry(file) {
  const res = await fetch(file.url);
  if (!res.ok) throw new Error(`failed to fetch: ${file.url} (${res.status})`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const entry = entryFromBytes(file.path, bytes.byteLength, bytes);
  const type = res.headers.get('content-type') ?? '';
  return /** @type {AssetEntry} */ ({ ...entry, blob: new Blob([bytes], { type }) });
}

/**
 * ディレクトリ一覧の HTML を辿り、各ファイルを取得して entries を返す。
 * 画像は寸法も読み、Blob はそのまま entries に載せる（後で読み直さない）。
 * offset は付けない（開発時の直読み用）。
 * @param {string | URL} base
 * @returns {Promise<AssetEntries>}
 */
export async function collectAssets(base) {
  const start = new URL(base);
  if (!start.pathname.endsWith('/')) start.pathname = `${start.pathname}/`;

  /** @type {Map<string, { path: string, url: string }>} */
  const files = new Map();
  /** @type {Set<string>} */
  const visited = new Set();
  /** @type {URL[]} */
  const queue = [start];
  let rootPath = start.pathname;
  let isRoot = true;

  while (queue.length > 0) {
    const url = queue.shift();
    if (!url || visited.has(url.pathname)) continue;
    visited.add(url.pathname);

    const listing = await fetchListing(url);
    if (isRoot) {
      rootPath = listing.url.pathname.endsWith('/') ? listing.url.pathname : `${listing.url.pathname}/`;
      isRoot = false;
    }

    const doc = new DOMParser().parseFromString(listing.html, 'text/html');
    for (const anchor of Array.from(doc.querySelectorAll('a[href]'))) {
      const href = anchor.getAttribute('href');
      if (!href) continue;

      let target;
      try {
        target = new URL(href, listing.url);
      } catch {
        continue;
      }

      if (target.origin !== start.origin) continue;
      if (target.search || target.hash) continue;
      if (!target.pathname.startsWith(rootPath)) continue;
      if (target.pathname === rootPath) continue;

      if (target.pathname.endsWith('/')) {
        queue.push(target);
        continue;
      }

      let relative;
      try {
        relative = decodeURIComponent(target.pathname.slice(rootPath.length));
      } catch {
        continue;
      }
      files.set(relative, { path: relative, url: target.href });
    }
  }

  /** @type {AssetEntries} */
  const entries = {};
  await Promise.all(
    [...files.values()].map(async (file) => {
      entries[file.path] = await loadEntry(file);
    }),
  );
  return entries;
}

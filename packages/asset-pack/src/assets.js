/** @import { AssetEntries, AssetEntry, Assets, AssetsCatalog, EntryToAsset } from "./types.js" */

const mimeTypes = /** @type {Record<string, string>} */ ({
  '.png': 'image/png',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
});

/**
 * @param {string} path
 * @returns {string}
 */
function getMimeType(path) {
  const ext = path.slice(path.lastIndexOf('.')).toLowerCase();
  return mimeTypes[ext] ?? 'application/octet-stream';
}

/**
 * @template {AssetEntries} T
 * @param {AssetsCatalog<T>} catalog
 * @returns {Assets<T>}
 */
export function createAssets(catalog) {
  const { entries, packPath } = catalog;
  /**
   * @param {string | URL} url
   * @returns {Promise<Blob>}
   */
  async function fetchBlob(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`failed to fetch: ${url} (${res.status})`);
    return res.blob();
  }

  let packPromise = /** @type {Promise<ArrayBuffer> | null} */ (null);

  /**
   * @param {string} path
   * @param {AssetEntry} entry
   * @returns {Promise<Blob>}
   */
  async function loadBlob(path, entry) {
    if (entry.blob) return entry.blob;

    if (typeof entry.offset === 'number') {
      if (!packPath) throw new Error('entry has offset but packPath was not provided');
      const offset = entry.offset;
      packPromise ??= fetchBlob(packPath).then((res) => res.arrayBuffer());
      const buffer = await packPromise;
      const type = getMimeType(path);
      return new Blob([buffer.slice(offset, offset + entry.size)], { type });
    }

    throw new Error('entry has neither blob nor offset');
  }

  return {
    /**
     * @template {keyof T} K
     * @param {K} path
     * @returns {EntryToAsset<T[K]>}
     */
    get(path) {
      const entry = entries[path];
      const blob = () => loadBlob(String(path), entry);

      if (entry.kind === 'image') {
        return /** @type {EntryToAsset<T[K]>} */ ({
          kind: entry.kind,
          width: entry.width,
          height: entry.height,
          blob,
        });
      }

      return /** @type {EntryToAsset<T[K]>} */ ({
        kind: entry.kind,
        blob,
      });
    },
  };
}

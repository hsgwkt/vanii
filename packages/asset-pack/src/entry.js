/** @import { AssetEntry } from "./types.js" */
import { extensionOf, kindFromPath } from './kind.js';
import { readImageSize } from './meta.js';

/**
 * 1 ファイル分のエントリを作る。画像の寸法は `bytes` の先頭から読む。
 * @param {string} filePath
 * @param {number} size
 * @param {Uint8Array} bytes
 * @returns {AssetEntry}
 */
export function entryFromBytes(filePath, size, bytes) {
  const kind = kindFromPath(filePath);

  if (kind === 'image') {
    const dim = readImageSize(bytes, extensionOf(filePath));
    if (!dim) throw new Error(`failed to read image size: ${filePath}`);
    return { kind: 'image', width: dim.width, height: dim.height, size };
  }

  if (kind === 'audio') return { kind: 'audio', size };
  return { kind: 'binary', size };
}

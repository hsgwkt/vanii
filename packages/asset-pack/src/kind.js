/** @import { AssetKind } from "./types.js" */

const imageExts = ['.png'];
const audioExts = ['.wav', '.mp3', '.ogg'];

/**
 * @param {string} filePath
 * @returns {string}
 */
export function extensionOf(filePath) {
  const base = Math.max(filePath.lastIndexOf('/'), filePath.lastIndexOf('\\')) + 1;
  const dot = filePath.lastIndexOf('.');
  return dot > base ? filePath.slice(dot).toLowerCase() : '';
}

/**
 * @param {string} filePath
 * @returns {AssetKind}
 */
export function kindFromPath(filePath) {
  const ext = extensionOf(filePath);
  if (imageExts.includes(ext)) return 'image';
  if (audioExts.includes(ext)) return 'audio';
  return 'binary';
}

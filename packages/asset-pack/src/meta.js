/**
 * @typedef {object} ImageSize
 * @property {number} width
 * @property {number} height
 */
const pngSig = 0x89504e470d0a1a0an;
const pngIhdr = 0x49484452; // 'IHDR'

/**
 * @param {Uint8Array} bytes
 * @returns {ImageSize | null}
 */
export function readPngSize(bytes) {
  if (bytes.byteLength < 24) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getBigUint64(0) !== pngSig) return null;
  if (view.getUint32(12) !== pngIhdr) return null;
  return {
    width: view.getUint32(16),
    height: view.getUint32(20),
  };
}

/**
 * @param {Uint8Array} bytes
 * @param {string} ext
 * @returns {ImageSize | null}
 */
export function readImageSize(bytes, ext) {
  switch (ext) {
    case '.png':
      return readPngSize(bytes);
    default:
      return null;
  }
}

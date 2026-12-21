/**
 * @param {number} size
 */
export function range(size) {
  return Array.from({ length: size }, (_, index) => index);
}

/**
 * @template T
 * @param {number} size
 * @param {(index: number) => T} mapFn
 */
export function mapRange(size, mapFn) {
  return Array.from({ length: size }, (_, index) => mapFn(index));
}

/**
 * @param {number} size
 */
export function rangeInt32(size) {
  return Int32Array.from({ length: size }, (_, index) => index);
}

/**
 * @param {number} size
 * @param {(index: number) => number} mapFn
 */
export function mapRangeInt32(size, mapFn) {
  return Int32Array.from({ length: size }, (_, index) => mapFn(index));
}

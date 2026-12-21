/**
 * @param {ParentNode} parent
 * @param {Node} node
 * @param {Node | null} ref
 * @returns {void}
 */
export function moveBefore(parent, node, ref) {
  if (parent.moveBefore && canMoveBefore(parent, node)) parent.moveBefore(node, ref);
  else parent.insertBefore(node, ref);
}

/** DOM move algorithm: same shadow-including root, Element|CharacterData, not ancestor of parent. */
/**
 * @param {ParentNode} parent
 * @param {Node} node
 * @returns {boolean}
 */
function canMoveBefore(parent, node) {
  const t = node.nodeType;
  if (t !== Node.ELEMENT_NODE && t !== Node.TEXT_NODE && t !== Node.CDATA_SECTION_NODE && t !== Node.COMMENT_NODE) return false;
  if (parent.getRootNode({ composed: true }) !== node.getRootNode({ composed: true })) return false;
  if (t === Node.ELEMENT_NODE && /** @type {Element} */ (node).contains(parent)) return false;
  return true;
}

/**
 * @param {unknown} x
 * @returns {x is object}
 */
export function isObject(x) {
  return typeof x === 'object' && x !== null;
}

/**
 * @param {unknown} x
 * @returns {x is Record<string, unknown>}
 */
export function isPlainObject(x) {
  return isObject(x) && (x.constructor === Object || x.constructor === null);
}

/** djb2 → unsigned → base36. Short fingerprint for class suffixes etc. */
/**
 * @param {string} source
 * @returns {string}
 */
export function shortHash(source) {
  let h = 5381;
  for (let i = 0; i < source.length; i++) {
    h = (h * 33) ^ source.charCodeAt(i);
  }
  return (h >>> 0).toString(36);
}

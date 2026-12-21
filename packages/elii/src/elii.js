import { createCss } from './css.js';
import { createHtml } from './html.js';
import { shortHash } from './utils.js';

const transformed = new Set();

/**
 * @param {string} source
 */
export default function elii(source) {
  const hash = shortHash(source);
  /**
   * @param {string} name
   */
  const transformClass = (name) => {
    if (transformed.has(name)) return name;
    const out = `${name}_${hash}`;
    transformed.add(out);
    return out;
  };
  return {
    html: createHtml({ transformClass }),
    css: createCss({ transformClass }),
    className: transformClass,
  };
}

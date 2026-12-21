/** @import { Build, H } from "./types.js" */

const TAG = /<([a-zA-Z][\w-]*)([^>]*?)(?:\s*\/>|>([^<]*)<\/\1>)/g;
const ATTR = /([^\s"'=<>/]+)(?:="([^"]*)"|=(\x00\d+\x00))?/g;
const PH = /(\x00\d+\x00|\x01\d+\x01)/;
const CMNT = /<!--([\s\S]*?)-->/g;

export const build = /** @type {Build} */ (
  /**
   * @template T
   * @this {H<T>}
   * @param {TemplateStringsArray} strings
   * @param {...unknown} values
   * @returns {T}
   */
  function (strings, ...values) {
    let text = String.raw({ raw: strings }, ...values.map((_, i) => `\x00${i}\x00`))
      .replace(CMNT, '')
      .trim();

    const results = /** @type {T[]} */ ([]);
    const resolve =
      /**
       * @param {string} s
       */
      (s) => (s[0] === '\x00' ? values[+s.slice(1, -1)] : s[0] === '\x01' ? results[+s.slice(1, -1)] : s);
    const resolveAll =
      /**
       * @param {string} s
       */
      (s) => s.split(PH).filter(Boolean).map(resolve);

    for (;;) {
      const next = /** @type {string} */ (
        text.replace(
          TAG,
          /**
           * @param {any} _
           * @param {string} tag
           * @param {string} attrStr
           * @param {string} [contentStr]
           */
          (_, tag, attrStr, contentStr) => {
            const props = /** @type {Record<string, unknown>} */ ({});
            const children = contentStr == null ? [] : resolveAll(contentStr);

            for (const [, name, quoted, hole] of attrStr.matchAll(ATTR)) {
              const parts = hole ? [resolve(hole)] : quoted != null ? resolveAll(quoted) : [true];
              props[name] = parts.length === 1 ? parts[0] : parts.join('');
            }

            const result = this(tag, props, ...children);
            return `\x01${results.push(result) - 1}\x01`;
          },
        )
      );

      if (next === text) break;
      text = next;
    }

    if (/^\x01\d+\x01$/.test(text)) return /** @type {T} */ (resolve(text));
    throw new Error('exactly one result required');
  }
);

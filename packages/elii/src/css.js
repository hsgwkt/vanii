/**
 * @typedef {(strings: TemplateStringsArray, ...values: unknown[]) => HTMLStyleElement} CssTag
 */
/**
 * @typedef {(name: string) => string} ClassTransform
 */
/**
 * @typedef {object} CreateCssOptions
 * @property {ClassTransform} [transformClass]
 */
export const css = createCss();

/**
 * @param {CreateCssOptions} [options]
 * @returns {CssTag}
 */
export function createCss(options) {
  const transformClass = options?.transformClass;

  /** @type {CssTag} */
  const tag = (strings, ...values) => {
    let source = String.raw({ raw: strings }, ...values.map((v) => v ?? ''));

    if (transformClass) source = transformCssClasses(source, transformClass);

    const style = document.createElement('style');
    style.textContent = source;
    document.head.append(style);
    return style;
  };
  return tag;
}

/**
 * @param {string} source
 * @param {ClassTransform} transform
 * @returns {string}
 */
export function transformCssClasses(source, transform) {
  return source.replace(
    /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|url\(\s*[^"'()]*\s*\)|:global\(\.([A-Za-z_][\w-]*)\)|\.([A-Za-z_][\w-]*)/g,
    /**
     * @param {string} match
     * @param {string | undefined} globalName
     * @param {string | undefined} className
     */
    (match, globalName, className) => {
      if (globalName !== undefined) return `.${globalName}`;
      if (className !== undefined) return `.${transform(className)}`;
      return match;
    },
  );
}

import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Window } from 'happy-dom';
import { createCss, css, transformCssClasses } from './css.js';

/**
 * @returns {void}
 */
function installDom() {
  const window = new Window({ url: 'https://localhost/' });
  Object.assign(globalThis, {
    window,
    document: window.document,
    Node: window.Node,
    Element: window.Element,
    HTMLElement: window.HTMLElement,
    HTMLStyleElement: window.HTMLStyleElement,
  });
}

describe('transformCssClasses', () => {
  const t =
    /**
     * @param {string} c
     */
    (c) => `${c}_x`;
  it('rewrites class tokens', () => {
    assert.equal(transformCssClasses('.a.b .c { color: red }', t), '.a_x.b_x .c_x { color: red }');
  });

  it('leaves :global(.class) untransformed and unwraps it', () => {
    assert.equal(transformCssClasses(':global(.flex) .local { }', t), '.flex .local_x { }');
  });

  it('does not touch numeric dots', () => {
    assert.equal(transformCssClasses('.a { margin: .5rem }', t), '.a_x { margin: .5rem }');
  });

  it('does not touch dots inside comments, strings, or url()', () => {
    const input = `
      /* .commented */
      .wave {
        content: ".quoted 'still.quoted'";
        font-family: 'Foo.Bar';
        background-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'></svg>");
        mask-image: url(assets/icon.svg);
      }
    `;
    const expected = `
      /* .commented */
      .wave_x {
        content: ".quoted 'still.quoted'";
        font-family: 'Foo.Bar';
        background-image: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'></svg>");
        mask-image: url(assets/icon.svg);
      }
    `;
    assert.equal(transformCssClasses(input, t), expected);
  });
});

describe('css', () => {
  beforeEach(() => installDom());

  it('appends a style element to head', () => {
    const el = css`.title { color: red }`;
    assert.equal(el.tagName, 'STYLE');
    assert.equal(el.parentNode, document.head);
    assert.match(el.textContent ?? '', /\.title\s*\{\s*color:\s*red\s*\}/);
  });

  it('interpolates values', () => {
    const color = 'blue';
    const el = css`.x { color: ${color} }`;
    assert.match(el.textContent ?? '', /color:\s*blue/);
  });

  it('createCss transforms classes with the same function as createHtml', () => {
    const t =
      /**
       * @param {string} c
       */
      (c) => `${c}_x`;
    const scoped = createCss({ transformClass: t });
    const el = scoped`.a .b:hover { color: red }`;
    assert.match(el.textContent ?? '', /\.a_x\s+\.b_x:hover/);
  });
});

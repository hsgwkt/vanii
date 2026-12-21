import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Window } from 'happy-dom';
import elii, {
  cleanup,
  computed,
  createCss,
  createHtml,
  css,
  each,
  effect,
  historyStateSignal,
  html,
  isSignal,
  localStorageSignal,
  onCleanup,
  scope,
  sessionStorageSignal,
  state,
  toSignal,
  toSignals,
  toValue,
  untrack,
} from './index.js';
import { shortHash } from './utils.js';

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
    DocumentFragment: window.DocumentFragment,
    Comment: window.Comment,
    Text: window.Text,
    NodeFilter: window.NodeFilter,
    Event: window.Event,
  });
}

describe('index', () => {
  it('re-exports the public API', () => {
    assert.equal(typeof elii, 'function');
    assert.equal(typeof state, 'function');
    assert.equal(typeof computed, 'function');
    assert.equal(typeof effect, 'function');
    assert.equal(typeof scope, 'function');
    assert.equal(typeof cleanup, 'function');
    assert.equal(typeof onCleanup, 'function');
    assert.equal(typeof untrack, 'function');
    assert.equal(typeof isSignal, 'function');
    assert.equal(typeof toSignal, 'function');
    assert.equal(typeof toSignals, 'function');
    assert.equal(typeof toValue, 'function');
    assert.equal(typeof each, 'function');
    assert.equal(typeof localStorageSignal, 'function');
    assert.equal(typeof sessionStorageSignal, 'function');
    assert.equal(typeof historyStateSignal, 'function');
    assert.equal(typeof html, 'function');
    assert.equal(typeof createHtml, 'function');
    assert.equal(typeof css, 'function');
    assert.equal(typeof createCss, 'function');
    assert.equal(isSignal(state(0)), true);
  });

  describe('default elii', () => {
    beforeEach(() => installDom());

    it('pairs html and css with the same class transform', () => {
      const source = 'file:///btn.ts';
      const hash = shortHash(source);
      const { html, css } = elii(source);
      css`
        .primary {
          color: red;
        }
      `;
      const node = /** @type {Element} */ (html`<button class="primary">OK</button>`);
      assert.equal(node.className, `primary_${hash}`);
      const style = document.head.querySelector('style');
      assert.match(style?.textContent ?? '', new RegExp(`\\.primary_${hash}`));
    });

    it('exposes className and skips already transformed names across instances', () => {
      const a = elii('file:///a.js');
      const b = elii('file:///b.js');
      const hashA = shortHash('file:///a.js');
      const hashB = shortHash('file:///b.js');

      const scoped = a.className('cell');
      assert.equal(scoped, `cell_${hashA}`);
      assert.equal(a.className(scoped), scoped);
      assert.equal(b.className(scoped), scoped);

      const node = /** @type {Element} */ (b.html`<button class=${['button', scoped]}>OK</button>`);
      assert.equal(node.className, `button_${hashB} cell_${hashA}`);

      const style = b.css`
        .button.${scoped} {
          color: blue;
        }
      `;
      assert.match(style.textContent ?? '', new RegExp(`\\.button_${hashB}\\.cell_${hashA}`));
    });
  });
});

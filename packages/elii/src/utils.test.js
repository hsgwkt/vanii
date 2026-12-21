import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Window } from 'happy-dom';
import { isObject, isPlainObject, moveBefore, shortHash } from './utils.js';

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
    DocumentFragment: window.DocumentFragment,
    Text: window.Text,
    Comment: window.Comment,
  });
}

describe('moveBefore', () => {
  beforeEach(() => installDom());

  /**
   * @param {Element} parent
   */
  function stubMove(parent) {
    const calls = /** @type {Node[]} */ ([]);
    /** @type {Element & { moveBefore: (node: Node, ref: Node | null) => void }} */ (parent).moveBefore = (node, ref) => {
      calls.push(node);
      Element.prototype.insertBefore.call(parent, node, ref);
    };
    return calls;
  }

  it('falls back to insertBefore for a parentless node', () => {
    const parent = document.createElement('div');
    const node = document.createElement('span');
    const calls = stubMove(parent);
    moveBefore(parent, node, null);
    assert.deepEqual(calls, []);
    assert.equal(node.parentNode, parent);
  });

  it('uses moveBefore when the node already shares the shadow-including root', () => {
    const parent = document.createElement('div');
    const a = document.createElement('span');
    const b = document.createElement('span');
    parent.append(a, b);
    document.body.append(parent);
    const calls = stubMove(parent);
    moveBefore(parent, b, a);
    assert.deepEqual(calls, [b]);
    assert.deepEqual([...parent.childNodes], [b, a]);
  });

  it('falls back for DocumentFragment and skips moveBefore when node contains parent', () => {
    const parent = document.createElement('div');
    const outer = document.createElement('section');
    outer.append(parent);
    document.body.append(outer);
    const calls = stubMove(parent);

    const frag = document.createDocumentFragment();
    frag.append(document.createElement('i'));
    moveBefore(parent, frag, null);
    assert.deepEqual(calls, []);
    assert.equal(parent.firstChild?.nodeName, 'I');

    assert.throws(() => moveBefore(parent, outer, null));
    assert.deepEqual(calls, []);
  });
});

describe('isObject / isPlainObject', () => {
  it('detects objects and plain objects', () => {
    assert.equal(isObject(null), false);
    assert.equal(isObject([]), true);
    assert.equal(isPlainObject({}), true);
    assert.equal(isPlainObject([]), false);
    assert.equal(isPlainObject(new Date()), false);
  });
});

describe('shortHash', () => {
  it('is stable for the same source', () => {
    assert.equal(shortHash('file:///a.ts'), shortHash('file:///a.ts'));
  });

  it('differs for different sources', () => {
    assert.notEqual(shortHash('file:///a.ts'), shortHash('file:///b.ts'));
  });
});

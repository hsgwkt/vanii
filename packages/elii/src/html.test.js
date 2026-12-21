import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Window } from 'happy-dom';
import { createHtml, html } from './html.js';
import { cleanup, computed, effect, scope, state } from 'signals';

/**
 * @returns {Promise<void>}
 */
function tick() {
  return new Promise((resolve) => queueMicrotask(resolve));
}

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
    Comment: window.Comment,
    HTMLElement: window.HTMLElement,
    Text: window.Text,
    NodeFilter: window.NodeFilter,
    Event: window.Event,
  });
}

describe('html', () => {
  beforeEach(() => installDom());

  it('returns a single element', () => {
    const node = html`<p>hi</p>`;
    assert.equal(node.nodeName, 'P');
    assert.equal(node.textContent, 'hi');
  });

  it('rejects text-only roots', () => {
    assert.throws(() => html`hello`, /exactly one result required/);
  });

  it('rejects multiple top-level nodes', () => {
    assert.throws(() => html`<li>a</li><li>b</li>`, /exactly one result required/);
  });

  it('rejects empty or reactive-only roots', () => {
    assert.throws(() => html``, /exactly one result required/);
    assert.throws(() => html`${null}`, /exactly one result required/);
    assert.throws(() => html`${state('x')}`, /exactly one result required/);
  });

  it('reuses a single-root element from computed', async () => {
    const el = html`<span>keep</span>`;
    const show = state(true);
    const node = /** @type {Element} */ (html`<div>${computed(() => (show.get() ? el : null))}</div>`);
    document.body.append(node);
    assert.equal(node.textContent, 'keep');
    show.set(false);
    await tick();
    assert.equal(node.textContent, '');
    show.set(true);
    await tick();
    assert.equal(node.textContent, 'keep');
    assert.equal(node.querySelector('span'), el);
  });

  it('stringifies false in text holes', () => {
    const node = html`<span>${false}</span>`;
    assert.equal(node.textContent, 'false');
  });

  it('omits null / undefined in child holes', () => {
    const node = html`<span>${null}${undefined}x</span>`;
    assert.equal(node.textContent, 'x');
  });

  it('sets properties when present', () => {
    const node = /** @type {HTMLInputElement} */ (html`<input value=${'typed'} />`);
    assert.equal(node.value, 'typed');
  });

  it('sets attributes with the written name', () => {
    const node = /** @type {Element} */ (html`<div data-index=${3} dataIndex=${4}></div>`);
    assert.equal(node.getAttribute('data-index'), '3');
    assert.equal(node.getAttribute('dataindex'), '4');
  });

  it('toggles boolean attributes and removes null', () => {
    // `hidden` exists as a property → property assignment
    const a = /** @type {HTMLElement} */ (html`<div hidden=${true}></div>`);
    assert.equal(a.hidden, true);
    const b = /** @type {HTMLElement} */ (html`<div hidden=${false}></div>`);
    assert.equal(b.hidden, false);
    // non-property name → attribute rules (null removes)
    const c = /** @type {Element} */ (html`<div data-x=${null}></div>`);
    assert.equal(c.hasAttribute('data-x'), false);
    const d = /** @type {Element} */ (html`<div data-x=${false}></div>`);
    assert.equal(d.hasAttribute('data-x'), false);
    const e = /** @type {Element} */ (html`<div data-x=${true}></div>`);
    assert.equal(e.hasAttribute('data-x'), true);
  });

  it('creates SVG elements from lowercase SVG tags and camelCase tags', () => {
    const path = html`<path />`;
    assert.equal(path.namespaceURI, 'http://www.w3.org/2000/svg');
    assert.equal(path.localName, 'path');
    const grad = html`<linearGradient />`;
    assert.equal(grad.namespaceURI, 'http://www.w3.org/2000/svg');
    assert.equal(grad.localName, 'linearGradient');
    const title = html`<title></title>`;
    assert.equal(title.namespaceURI, 'http://www.w3.org/1999/xhtml');
    const div = html`<Div></Div>`;
    assert.equal(div.namespaceURI, 'http://www.w3.org/1999/xhtml');
    assert.equal(div.localName, 'div');
  });

  it('binds onclick as an event listener', () => {
    let n = 0;
    const node = /** @type {Element} */ (html`<button onclick=${() => n++}>x</button>`);
    node.dispatchEvent(new Event('click'));
    assert.equal(n, 1);
  });

  it('accepts handler/options objects for events', () => {
    let clicks = 0;
    const node = /** @type {Element} */ (html`<button onclick=${{ handler: () => clicks++, options: { once: true } }}>x</button>`);
    node.dispatchEvent(new Event('click'));
    node.dispatchEvent(new Event('click'));
    assert.equal(clicks, 1);
  });

  it('ignores non-function onclick values', () => {
    const node = /** @type {Element} */ (html`<button onclick=${null}>x</button>`);
    assert.equal(node.hasAttribute('onclick'), false);
    node.dispatchEvent(new Event('click'));
  });

  it('calls ref with the element at creation', () => {
    let got = /** @type {Element | undefined} */ (undefined);
    const node = /** @type {HTMLInputElement} */ (
      html`<input ref=${
        /**
         * @param {HTMLElement} el
         */
        (el) => (got = el)
      } />`
    );
    assert.equal(got, node);
    assert.equal(node.hasAttribute('ref'), false);
  });

  it('runs ref under untrack', async () => {
    const name = state('a');
    let runs = 0;
    const dispose = effect(
      () => {
        runs++;
        html`<span ref=${() => name.get()}></span>`;
      },
      { immediate: true },
    );
    assert.equal(runs, 1);
    name.set('b');
    await tick();
    assert.equal(runs, 1);
    dispose();
  });

  it('ignores non-function ref values', () => {
    const node = /** @type {Element} */ (html`<div ref=${null}></div>`);
    assert.equal(node.hasAttribute('ref'), false);
  });

  it('replaces a Signal event listener without stacking', async () => {
    let n = 0;
    const handler = state(() => {
      n++;
    });
    const node = /** @type {Element} */ (html`<button onclick=${handler}>x</button>`);
    document.body.append(node);
    node.dispatchEvent(new Event('click'));
    assert.equal(n, 1);
    handler.set(() => {
      n += 10;
    });
    await tick();
    node.dispatchEvent(new Event('click'));
    assert.equal(n, 11);
  });

  it('keeps static listeners when a computed child hole re-renders', async () => {
    let clicks = 0;
    const items = state([1]);
    const has = computed(() => items.get().length > 0);
    const node = html`<div>
      ${computed(() => (has.get() ? html`<button onclick=${() => clicks++}>x</button>` : null))}
    </div>`;
    document.body.append(node);
    const button = node.querySelector('button');
    if (!button) throw new Error('missing button');
    button.dispatchEvent(new Event('click'));
    assert.equal(clicks, 1);
    items.set([1, 2]);
    await tick();
    assert.equal(node.querySelector('button'), button);
    button.dispatchEvent(new Event('click'));
    assert.equal(clicks, 2);
  });

  it('handles class special cases', () => {
    const a = /** @type {Element} */ (html`<div class=${'x y'}></div>`);
    assert.equal(a.className, 'x y');
    const b = /** @type {Element} */ (html`<div class=${{ a: true, b: false }}></div>`);
    assert.equal(b.className, 'a');
    const c = /** @type {Element} */ (html`<div class=${['p', null, 'q']}></div>`);
    assert.equal(c.className, 'p q');
  });

  it('tracks signals inside class objects and arrays', async () => {
    const active = state(true);
    const tone = state('loud');
    const muted = state(false);
    const node = /** @type {Element} */ (html`<div class=${{ active, tone, muted }}></div>`);
    assert.equal(node.className, 'active tone');
    active.set(false);
    tone.set('');
    await tick();
    assert.equal(node.className, '');

    const extra = state('extra');
    const list = /** @type {Element} */ (html`<p class=${['base', extra, [state('nested')]]}></p>`);
    assert.equal(list.className, 'base extra nested');
    extra.set('next');
    await tick();
    assert.equal(list.className, 'base next nested');
  });

  it('tracks nested signals reached through a class signal', async () => {
    const active = state(true);
    const cls = state(/** @type {Record<string, unknown>} */ ({ active }));
    const node = /** @type {Element} */ (html`<div class=${cls}></div>`);
    assert.equal(node.className, 'active');
    active.set(false);
    await tick();
    assert.equal(node.className, '');
    cls.set({ active: state(true) });
    await tick();
    assert.equal(node.className, 'active');
  });

  it('owns class signal effects via scope cleanup', async () => {
    const active = state(true);
    let node = /** @type {Element} */ (/** @type {unknown} */ (undefined));
    const scoped = scope(() => {
      node = html`<span class=${{ active }}></span>`;
    });
    scoped();
    assert.equal(node.className, 'active');
    cleanup(scoped);
    active.set(false);
    await tick();
    assert.equal(node.className, 'active');
  });

  it('handles style special cases', () => {
    const a = /** @type {HTMLElement} */ (html`<div style=${'color: red'}></div>`);
    assert.match(a.style.cssText, /red/);
    const b = /** @type {HTMLElement} */ (html`<div style=${{ fontSize: '12px', 'font-weight': '700', '--gap': '4px' }}></div>`);
    assert.equal(b.style.fontSize, '12px');
    assert.equal(b.style.fontWeight, '700');
    assert.equal(b.style.getPropertyValue('--gap'), '4px');
    const c = /** @type {SVGElement} */ (html`<svg style=${{ width: '6.8rem', '--fill': '#fff' }}></svg>`);
    assert.equal(c.style.width, '6.8rem');
    assert.equal(c.style.getPropertyValue('--fill'), '#fff');
  });

  it('updates only a reactive text hole', async () => {
    const name = state('a');
    const node = html`<p>${name}</p>`;
    document.body.append(node);
    assert.equal(node.textContent, 'a');
    name.set('b');
    await tick();
    assert.equal(node.textContent, 'b');
  });

  it('updates a reactive attribute/property hole', async () => {
    const disabled = state(false);
    const node = /** @type {HTMLButtonElement} */ (html`<button disabled=${disabled}>x</button>`);
    document.body.append(node);
    assert.equal(node.disabled, false);
    disabled.set(true);
    await tick();
    assert.equal(node.disabled, true);
  });

  it('nests nodes and arrays', () => {
    const inner = html`<em>x</em>`;
    const node = html`<p>${inner}${['!', html`<b>y</b>`]}</p>`;
    assert.equal(/** @type {Element} */ (node).innerHTML, '<em>x</em>!<b>y</b>');
  });

  it('keeps array insertion after skipped null holes', () => {
    const node = html`<p>a${[null, html`<b>y</b>`]}c</p>`;
    assert.equal(/** @type {Element} */ (node).innerHTML, 'a<b>y</b>c');
  });

  it('clears a computed array child that started with null', async () => {
    const show = state(false);
    const node = html`<div>${computed(() => (show.get() ? [null, html`<span>mark</span>`] : ''))}</div>`;
    document.body.append(node);
    show.set(true);
    await tick();
    assert.equal(node.textContent, 'mark');
    show.set(false);
    await tick();
    assert.equal(node.textContent, '');
  });

  it('owns reactive effects via scope cleanup', async () => {
    const name = state('a');
    let node = /** @type {Node} */ (/** @type {unknown} */ (undefined));
    const scoped = scope(() => {
      node = html`<span>${name}</span>`;
    });
    scoped();
    document.body.append(node);
    cleanup(scoped);
    name.set('b');
    await tick();
    assert.equal(node.textContent, 'a');
  });

  it('swaps reactive child content', async () => {
    const slot = state(true);
    const node = html`<div>${computed(() => (slot.get() ? html`<span>a</span>` : 'x'))}</div>`;
    document.body.append(node);
    assert.equal(node.textContent, 'a');
    slot.set(false);
    await tick();
    assert.equal(node.textContent, 'x');
    slot.set(true);
    await tick();
    assert.equal(node.textContent, 'a');
  });

  it('disposes nested hole effects when reactive child is replaced', async () => {
    let reads = 0;
    const name = state('a');
    const tracked = computed(() => {
      reads++;
      return name.get();
    });
    const slot = state(true);
    const node = html`<div>${computed(() => (slot.get() ? html`<span>${tracked}</span>` : 'x'))}</div>`;
    document.body.append(node);
    assert.equal(node.textContent, 'a');
    const afterFirst = reads;
    assert.ok(afterFirst >= 1);
    slot.set(false);
    await tick();
    assert.equal(node.textContent, 'x');
    name.set('b');
    await tick();
    assert.equal(reads, afterFirst);
  });

  it('requires explicit void tags', () => {
    const node = /** @type {Element} */ (html`<br />`);
    assert.equal(node.nodeName, 'BR');
  });

  it('joins multi-part quoted attributes into a string', () => {
    const node = /** @type {Element} */ (html`<div data-x="foo${'!'}bar"></div>`);
    assert.equal(node.getAttribute('data-x'), 'foo!bar');
  });

  it('passes a single quoted hole through as a raw value', async () => {
    const n = state('!');
    const node = /** @type {Element} */ (html`<div data-x="${n}"></div>`);
    document.body.append(node);
    assert.equal(node.getAttribute('data-x'), '!');
    n.set('?');
    await tick();
    assert.equal(node.getAttribute('data-x'), '?');
  });

  it('uses raw values for unquoted attribute holes', () => {
    const node = /** @type {HTMLElement} */ (html`<div hidden=${true}></div>`);
    assert.equal(node.hidden, true);
  });
});

describe('createHtml', () => {
  beforeEach(() => installDom());

  it('transforms class tokens statically and dynamically', async () => {
    const t =
      /**
       * @param {string} c
       */
      (c) => `${c}_x`;
    const scoped = createHtml({ transformClass: t });
    const node = /** @type {Element} */ (scoped`<div class="a b"></div>`);
    assert.equal(node.className, 'a_x b_x');

    const cls = state({ a: true, c: false });
    const dyn = /** @type {Element} */ (scoped`<p class=${cls}></p>`);
    document.body.append(dyn);
    assert.equal(dyn.className, 'a_x');
    cls.set({ a: false, c: true });
    await tick();
    assert.equal(dyn.className, 'c_x');
  });
});

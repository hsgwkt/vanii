/**
 * @typedef {object} Row
 * @property {number} id
 * @property {string} name
 */
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { Window } from 'happy-dom';
import { each } from './each.js';
import { html } from './html.js';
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

describe('each', () => {
  it('returns mapped values and re-runs map when it reads item/index', () => {
    const items = state(['a', 'b']);
    let maps = 0;
    const rows = each(items, (item, index) => {
      maps++;
      return `${index.get()}:${item.get()}`;
    });
    assert.deepEqual(rows.get(), ['0:a', '1:b']);
    assert.equal(maps, 2);
    assert.deepEqual(rows.get(), ['0:a', '1:b']);
    assert.equal(maps, 2);

    items.set(['c', 'b']);
    assert.deepEqual(rows.get(), ['0:c', '1:b']);
    assert.equal(maps, 3);
  });

  it('does not re-run map when it only closes over item/index signals', () => {
    const items = state(['a', 'b']);
    let maps = 0;
    const rows = each(items, (item, index) => {
      maps++;
      return { item, index };
    });
    const first = rows.get();
    assert.deepEqual(
      first.map((row) => row.item.get()),
      ['a', 'b'],
    );
    assert.equal(maps, 2);

    items.set(['b', 'a']);
    const second = rows.get();
    assert.deepEqual(
      second.map((row) => row.item.get()),
      ['b', 'a'],
    );
    assert.equal(maps, 2);
    assert.equal(second[0], first[0]);
    assert.equal(second[1], first[1]);
  });

  it('reuses row results for the same key and updates item/index', async () => {
    const items = state(
      /** @type {Row[]} */ ([
        { id: 1, name: 'a' },
        { id: 2, name: 'b' },
      ]),
    );
    let maps = 0;

    const rows = each(
      items,
      (item) => item.id,
      (item, index) => {
        maps++;
        return { item, index };
      },
    );

    const first = rows.get();
    assert.deepEqual(
      first.map((row) => row.item.get().id),
      [1, 2],
    );
    assert.equal(maps, 2);
    const row1 = first.find((row) => row.item.get().id === 1);
    const row2 = first.find((row) => row.item.get().id === 2);
    if (!row1 || !row2) throw new Error('missing row');
    items.set([
      { id: 2, name: 'B' },
      { id: 1, name: 'A' },
    ]);
    const second = rows.get();
    assert.deepEqual(
      second.map((row) => row.item.get().id),
      [2, 1],
    );
    assert.equal(maps, 2);
    assert.equal(second[0], row2);
    assert.equal(second[1], row1);
    assert.equal(row1.item.get().name, 'A');
    assert.equal(row1.index.get(), 1);
    assert.equal(row2.index.get(), 0);

    let label = '';
    effect(() => {
      label = `${row1.index.get()}:${row1.item.get().name}`;
    });
    await tick();
    assert.equal(label, '1:A');
    items.set([
      { id: 1, name: 'AA' },
      { id: 2, name: 'B' },
    ]);
    rows.get();
    await tick();
    assert.equal(label, '0:AA');
  });

  it('drops removed keys from the cache', () => {
    const items = state([
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ]);
    let maps = 0;
    const rows = each(
      items,
      (item) => item.id,
      (item) => {
        maps++;
        return item;
      },
    );

    assert.deepEqual(
      rows.get().map((row) => row.get().id),
      [1, 2],
    );
    assert.equal(maps, 2);

    items.set([{ id: 2, name: 'b' }]);
    assert.deepEqual(
      rows.get().map((row) => row.get().id),
      [2],
    );
    assert.equal(maps, 2);

    items.set([
      { id: 2, name: 'b' },
      { id: 1, name: 'a' },
    ]);
    assert.deepEqual(
      rows.get().map((row) => row.get().id),
      [2, 1],
    );
    assert.equal(maps, 3);
  });

  it('uses object identity as the default key and index for primitives', () => {
    const a = { name: 'a' };
    const b = { name: 'b' };
    const objects = state([a, b]);
    let objectMaps = 0;
    const objectRows = each(objects, (item) => {
      objectMaps++;
      return item;
    });
    const firstObjects = objectRows.get();
    assert.deepEqual(
      firstObjects.map((row) => row.get()),
      [a, b],
    );
    assert.equal(objectMaps, 2);
    objects.set([b, a]);
    const secondObjects = objectRows.get();
    assert.deepEqual(
      secondObjects.map((row) => row.get()),
      [b, a],
    );
    assert.equal(objectMaps, 2);
    assert.equal(secondObjects[0], firstObjects[1]);
    assert.equal(secondObjects[1], firstObjects[0]);

    const primitives = state(['a', 'b']);
    let primitiveMaps = 0;
    const primitiveRows = each(primitives, (item, index) => {
      primitiveMaps++;
      return { item, index };
    });
    const firstPrimitives = primitiveRows.get();
    assert.deepEqual(
      firstPrimitives.map((row) => row.item.get()),
      ['a', 'b'],
    );
    assert.equal(primitiveMaps, 2);
    primitives.set(['b', 'a']);
    const secondPrimitives = primitiveRows.get();
    assert.deepEqual(
      secondPrimitives.map((row) => row.item.get()),
      ['b', 'a'],
    );
    assert.equal(primitiveMaps, 2);
    assert.equal(secondPrimitives[0], firstPrimitives[0]);
    assert.equal(secondPrimitives[1], firstPrimitives[1]);
  });

  it('throws on duplicate keys', () => {
    const items = state([
      { id: 1, name: 'a' },
      { id: 1, name: 'b' },
    ]);
    const rows = each(
      items,
      (item) => item.id,
      (item) => item.get().name,
    );
    assert.throws(() => rows.get(), /duplicate key/);
  });

  it('clears the cache when the scope cleans up', () => {
    const items = state([{ id: 1 }, { id: 2 }]);
    let maps = 0;
    let read = /** @type {() => number[]} */ (/** @type {unknown} */ (undefined));
    const scoped = scope(() => {
      const rows = each(
        items,
        (item) => item.id,
        (item) => {
          maps++;
          return item;
        },
      );
      read = () => rows.get().map((row) => row.get().id);
      assert.deepEqual(read(), [1, 2]);
    });
    scoped();
    assert.equal(maps, 2);
    cleanup(scoped);
    items.set([{ id: 1 }, { id: 2 }]);
    assert.deepEqual(read(), [1, 2]);
    assert.equal(maps, 4);
  });
});

describe('each with html', () => {
  beforeEach(() => installDom());

  it('renders list items and updates when map reads item/index', async () => {
    const items = state([
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ]);
    const list = each(
      items,
      (item) => item.id,
      (item, index) => html`<li>${index.get()}:${item.get().name}</li>`,
    );
    const node = html`<ul>${list}</ul>`;
    document.body.append(node);
    assert.equal(node.textContent, '0:a1:b');

    items.set([
      { id: 2, name: 'B' },
      { id: 1, name: 'A' },
    ]);
    await tick();
    assert.equal(node.textContent, '0:B1:A');
  });

  it('reuses DOM nodes when map closes over item/index for holes', async () => {
    const items = state([
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ]);
    const list = each(
      items,
      (item) => item.id,
      (item, index) => html`<li>${index}:${computed(() => item.get().name)}</li>`,
    );
    const node = html`<ul>${list}</ul>`;
    document.body.append(node);
    const [first, second] = [...node.querySelectorAll('li')];
    assert.equal(node.textContent, '0:a1:b');

    items.set([
      { id: 2, name: 'b' },
      { id: 1, name: 'a' },
    ]);
    await tick();
    const lis = [...node.querySelectorAll('li')];
    assert.equal(lis[0], second);
    assert.equal(lis[1], first);
  });

  it('keeps static listeners on reused row nodes across list updates', async () => {
    let clicks = 0;
    const items = state([{ id: 1 }, { id: 2 }]);
    const list = each(
      items,
      (item) => item.id,
      (item) => html`<li><button onclick=${() => clicks++}>${computed(() => item.get().id)}</button></li>`,
    );
    const node = html`<ul>
      ${list}
    </ul>`;
    document.body.append(node);
    const first = node.querySelector('button');
    if (!first) throw new Error('missing button');
    first.dispatchEvent(new Event('click'));
    assert.equal(clicks, 1);

    items.set([...items.get(), { id: 3 }]);
    await tick();
    assert.equal(node.querySelectorAll('button').length, 3);
    assert.equal(node.querySelector('button'), first);
    first.dispatchEvent(new Event('click'));
    assert.equal(clicks, 2);
  });
});

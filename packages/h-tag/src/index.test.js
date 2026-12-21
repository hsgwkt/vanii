/**
 * @typedef {object} Tree
 * @property {unknown} type
 * @property {Record<string, unknown>} props
 * @property {unknown[]} children
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { build } from './index.js';

/**
 * @param {unknown} type
 * @param {Record<string, unknown>} props
 * @param {...unknown} children
 * @returns {Tree}
 */
function h(type, props, ...children) {
  return { type, props, children };
}

const html = build.bind(h);

describe('build', () => {
  it('builds a single element', () => {
    assert.deepEqual(html`<p>hi</p>`, { type: 'p', props: {}, children: ['hi'] });
  });

  it('nests elements inside-out', () => {
    assert.deepEqual(html`<div><span>x</span></div>`, {
      type: 'div',
      props: {},
      children: [{ type: 'span', props: {}, children: ['x'] }],
    });
  });

  it('supports explicit void tags', () => {
    assert.deepEqual(html`<br />`, { type: 'br', props: {}, children: [] });
  });

  it('passes boolean attributes as true', () => {
    assert.deepEqual(html`<input disabled />`, { type: 'input', props: { disabled: true }, children: [] });
  });

  it('passes unquoted holes as raw values', () => {
    const fn = () => {};
    const tree = html`<button onclick=${fn} hidden=${true} />`;
    assert.equal(tree.props.onclick, fn);
    assert.equal(tree.props.hidden, true);
  });

  it('passes a single quoted hole as a raw value', () => {
    const value = { n: 1 };
    assert.equal(html`<div data-x="${value}"></div>`.props['data-x'], value);
  });

  it('joins multi-part quoted attributes into a string', () => {
    assert.equal(html`<div data-x="foo${'!'}bar"></div>`.props['data-x'], 'foo!bar');
  });

  it('passes child holes through without filtering values', () => {
    assert.deepEqual(html`<p>${null}${false}${0}</p>`.children, [null, false, 0]);
  });

  it('keeps nested hole results as children', () => {
    const inner = html`<em>x</em>`;
    assert.deepEqual(html`<p>${inner}</p>`.children, [inner]);
  });

  it('rejects text-only, empty, multi-root, and value-only roots', () => {
    assert.throws(() => html`hello`, /exactly one result required/);
    assert.throws(() => html``, /exactly one result required/);
    assert.throws(() => html`<li>a</li><li>b</li>`, /exactly one result required/);
    assert.throws(() => html`${null}`, /exactly one result required/);
  });
});

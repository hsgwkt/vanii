import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { eliiSource } from './vite.js';

const root = path.resolve('/repo/apps/example');

/** @returns {any} */
function createPlugin() {
  const plugin = /** @type {any} */ (eliiSource());
  plugin.configResolved({ root });
  return plugin;
}

describe('eliiSource', () => {
  it('sets apply to build', () => {
    const plugin = /** @type {any} */ (eliiSource());
    assert.equal(plugin.apply, 'build');
  });

  it('replaces elii(import.meta.url) with a root-relative source path', () => {
    const plugin = createPlugin();
    const id = path.join(root, 'src', 'components', 'Card.js');
    const result = plugin.transform('const { html } = elii(import.meta.url);', id);
    assert.equal(result.code, 'const { html } = elii("src/components/Card.js");');
    assert.equal(result.map, null);
  });

  it('handles whitespace, query strings, and files outside the root', () => {
    const plugin = createPlugin();
    const id = `${path.join(root, 'src', 'a.js')}?used`;
    const result = plugin.transform('const assets = elii(\n  import.meta.url\n);', id);
    assert.equal(result.code, 'const assets = elii("src/a.js");');

    const outside = path.join(root, '..', '..', 'packages', 'elii', 'src', 'other.js');
    const other = plugin.transform('elii(import.meta.url);', outside);
    assert.equal(other.code, 'elii("../../packages/elii/src/other.js");');
  });

  it('leaves other import.meta.url usages and modules without it alone', () => {
    const plugin = createPlugin();
    const id = path.join(root, 'src', 'worker.js');
    assert.equal(plugin.transform("new Worker(new URL('./worker.js', import.meta.url));", id), null);
    assert.equal(plugin.transform('const assets = elii(source);', id), null);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Window } from 'happy-dom';
import { collectAssets } from './collect.js';
import { makePng1x1 } from './fixtures.js';

Object.defineProperty(globalThis, 'DOMParser', { value: new Window().DOMParser, configurable: true });

/**
 * @template T
 * @param {typeof fetch} impl
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
async function withFetch(impl, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = impl;
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

/**
 * @param {RequestInfo | URL} input
 * @returns {string}
 */
function requestUrl(input) {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

describe('collectAssets', () => {
  it('walks listings and reads metadata', async () => {
    const png = makePng1x1();
    const base = 'https://example.test/assets/';
    const listing = [
      '<a href="a.png">a.png</a>',
      '<a href="sub/">sub/</a>',
      '<a href="../">../</a>',
      '<a href="?C=N;O=D">sort</a>',
      '<a href="space%20name.png">space name.png</a>',
    ].join('');
    const sub = '<a href="b.wav">b.wav</a><a href="c.bin">c.bin</a>';

    await withFetch(
      async (input) => {
        const url = requestUrl(input);
        if (url === base) {
          return new Response(listing, { headers: { 'content-type': 'text/html; charset=utf-8' } });
        }
        if (url === `${base}sub/`) {
          return new Response(sub, { headers: { 'content-type': 'text/html' } });
        }
        if (url === `${base}a.png` || url === `${base}space%20name.png`) {
          return new Response(png);
        }
        if (url === `${base}sub/b.wav`) {
          return new Response(new Uint8Array([1, 2]));
        }
        if (url === `${base}sub/c.bin`) {
          return new Response(new Uint8Array([3]));
        }
        throw new Error(`unexpected fetch: ${url}`);
      },
      async () => {
        const entries = await collectAssets(base);
        const a = entries['a.png'];
        assert.equal(a.kind, 'image');
        if (a.kind === 'image') {
          assert.equal(a.width, 1);
          assert.equal(a.height, 1);
        }
        assert.equal(a.size, png.byteLength);
        assert.equal(a.blob?.size, png.byteLength);

        const space = entries['space name.png'];
        assert.equal(space.kind, 'image');
        assert.equal(space.size, png.byteLength);
        assert.equal(space.blob?.size, png.byteLength);

        assert.equal(entries['sub/b.wav'].kind, 'audio');
        assert.equal(entries['sub/b.wav'].size, 2);
        assert.equal(entries['sub/b.wav'].blob?.size, 2);
        assert.equal(entries['sub/c.bin'].kind, 'binary');
        assert.equal(entries['sub/c.bin'].size, 1);
        assert.equal(entries['sub/c.bin'].blob?.size, 1);
        assert.deepEqual(Object.keys(entries).sort(), ['a.png', 'space name.png', 'sub/b.wav', 'sub/c.bin']);
      },
    );
  });

  it('rejects a response that is not a directory listing', async () => {
    await withFetch(
      async () => new Response('not a listing', { headers: { 'content-type': 'text/plain' } }),
      async () => {
        await assert.rejects(() => collectAssets('https://example.test/assets/'), /not a directory listing/);
      },
    );
  });
});

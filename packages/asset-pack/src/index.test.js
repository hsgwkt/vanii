/** @import { AssetEntries } from "./types.js" */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createAssets } from './index.js';
import { makePng1x1, makeWav1s } from './fixtures.js';

/**
 * @template T
 * @param {typeof fetch} impl
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
async function withFetch(impl, fn) {
  const orig = globalThis.fetch;
  globalThis.fetch = impl;
  try {
    return await fn();
  } finally {
    globalThis.fetch = orig;
  }
}

describe('createAssets', () => {
  it('exposes sync image meta before load', () => {
    const entries = /** @satisfies {AssetEntries} */ ({
      'hero.png': { kind: /** @type {const} */ ('image'), width: 16, height: 32, size: 10 },
    });
    const assets = createAssets({ entries });
    const hero = assets.get('hero.png');
    assert.equal(hero.width, 16);
    assert.equal(hero.height, 32);
  });

  it('rejects an entry with neither blob nor offset', async () => {
    const entries = /** @satisfies {AssetEntries} */ ({
      'hero.png': { kind: /** @type {const} */ ('image'), width: 1, height: 1, size: 1 },
    });
    const assets = createAssets({ entries });
    await assert.rejects(() => assets.get('hero.png').blob(), /neither blob nor offset/);
  });

  it('returns the prefetched blob when the entry has one', async () => {
    const blob = new Blob([makePng1x1()], { type: 'image/png' });
    const entries = /** @satisfies {AssetEntries} */ ({
      'hero.png': { kind: /** @type {const} */ ('image'), width: 1, height: 1, size: blob.size, blob },
    });
    const assets = createAssets({ entries });
    assert.equal(await assets.get('hero.png').blob(), blob);
  });

  it('slices pack when offset is present and sets blob type from extension', async () => {
    const png = makePng1x1();
    const wav = makeWav1s();
    const pack = new Uint8Array(png.byteLength + wav.byteLength);
    pack.set(png, 0);
    pack.set(wav, png.byteLength);

    const entries = /** @satisfies {AssetEntries} */ ({
      'a.png': {
        kind: /** @type {const} */ ('image'),
        width: 1,
        height: 1,
        size: png.byteLength,
        offset: 0,
      },
      'b.wav': {
        kind: /** @type {const} */ ('audio'),
        size: wav.byteLength,
        offset: png.byteLength,
      },
    });
    let packFetches = 0;
    await withFetch(
      async (input) => {
        assert.equal(String(input), 'https://example.test/assets.bin');
        packFetches++;
        return new Response(Buffer.from(pack));
      },
      async () => {
        const assets = createAssets({
          entries,
          packPath: 'https://example.test/assets.bin',
        });

        const aBlob = await assets.get('a.png').blob();
        const bBlob = await assets.get('b.wav').blob();
        assert.equal(aBlob.type, 'image/png');
        assert.equal(bBlob.type, 'audio/wav');
        assert.deepEqual(new Uint8Array(await aBlob.arrayBuffer()), png);
        assert.deepEqual(new Uint8Array(await bBlob.arrayBuffer()), wav);
        assert.equal(assets.get('b.wav').kind, 'audio');
        assert.equal(packFetches, 1);
      },
    );
  });

  it('requires packPath when offset is present', async () => {
    const entries = /** @satisfies {AssetEntries} */ ({
      'a.png': {
        kind: /** @type {const} */ ('image'),
        width: 1,
        height: 1,
        size: 1,
        offset: 0,
      },
    });
    const assets = createAssets({ entries });
    await assert.rejects(() => assets.get('a.png').blob(), /packPath was not provided/);
  });
});

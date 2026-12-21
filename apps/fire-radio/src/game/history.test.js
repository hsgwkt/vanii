import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  emptyHistory,
  entriesFor,
  normalizeHistory,
  findClearedEntry,
  isFavorite,
  MAX_HISTORY_ENTRIES,
  recordBestClear,
  recordPlayClear,
  recordPlayStart,
  toggleFavorite,
} from './history.js';

describe('play history', () => {
  it('records play start and updates the same entry on clear', () => {
    const started = recordPlayStart(emptyHistory(), {
      stage: '1-1',
      seed: 12345,
      playedAt: '2026-11-29T08:00:00.000Z',
    });
    assert.equal(started.entries.length, 1);
    assert.equal(started.entries[0].clearedAt, null);

    // 同じ未クリア (stage, seed) を先頭のまま再記録しても重複しない
    const same = recordPlayStart(started, {
      stage: '1-1',
      seed: 12345,
      playedAt: '2026-11-29T08:05:00.000Z',
    });
    assert.equal(same, started);

    const cleared = recordPlayClear(started, {
      stage: '1-1',
      seed: 12345,
      clearedAt: '2026-11-29T08:02:00.000Z',
      assisted: false,
      elapsedMs: 84200,
    });
    assert.equal(cleared.entries.length, 1);
    assert.deepEqual(cleared.entries[0], {
      stage: '1-1',
      seed: 12345,
      playedAt: '2026-11-29T08:00:00.000Z',
      clearedAt: '2026-11-29T08:02:00.000Z',
      assisted: false,
      elapsedMs: 84200,
      favorite: false,
    });
  });

  it('keeps cleared entry and adds a new entry when replayed later', () => {
    const first = recordPlayClear(emptyHistory(), {
      stage: '1-1',
      seed: 100,
      clearedAt: '2026-11-29T08:02:00.000Z',
      assisted: true,
      elapsedMs: 90000,
    });
    const second = recordPlayStart(first, {
      stage: '1-1',
      seed: 100,
      playedAt: '2026-11-29T09:00:00.000Z',
    });
    assert.equal(second.entries.length, 2);
    assert.equal(second.entries[0].clearedAt, null);
    assert.equal(second.entries[1].clearedAt, '2026-11-29T08:02:00.000Z');
  });

  it('toggles favorite on a cleared entry and preserves favorites when trimming above 1000', () => {
    let current = recordPlayClear(emptyHistory(), {
      stage: '1-1',
      seed: 1,
      clearedAt: '2026-11-29T08:00:00.000Z',
      assisted: false,
      elapsedMs: 30000,
    });
    const key = { stage: '1-1', seed: 1, clearedAt: '2026-11-29T08:00:00.000Z' };
    assert.equal(isFavorite(current, key), false);

    current = toggleFavorite(current, key);
    assert.equal(isFavorite(current, key), true);

    for (let i = 2; i <= MAX_HISTORY_ENTRIES + 10; i++) {
      current = recordPlayStart(current, {
        stage: '1-1',
        seed: i,
        playedAt: `2026-11-29T00:00:${String(i % 60).padStart(2, '0')}.000Z`,
      });
    }
    assert.equal(current.entries.length, MAX_HISTORY_ENTRIES);
    assert.equal(current.entries[0].seed, MAX_HISTORY_ENTRIES + 10);
    // 最古のお気に入り（seed: 1）は残され、古い非お気に入り（seed: 2..11）が削られる
    assert.equal(isFavorite(current, key), true);
    assert.equal(
      current.entries.some((e) => e.seed === 2),
      false,
    );

    current = toggleFavorite(current, key);
    assert.equal(isFavorite(current, key), false);
  });

  it('filters entries by stage', () => {
    const h1 = recordPlayStart(emptyHistory(), { stage: '1-1', seed: 1, playedAt: '2026-11-28T08:00:00.000Z' });
    const h2 = recordPlayStart(h1, { stage: '1-2', seed: 2, playedAt: '2026-11-29T08:00:00.000Z' });
    assert.equal(entriesFor(h2, '').length, 2);
    assert.deepEqual(
      entriesFor(h2, '1-1').map((e) => e.stage),
      ['1-1'],
    );
  });

  it('keeps only the best clear per (stage, seed) for daily stages and preserves favorite', () => {
    let h = recordBestClear(emptyHistory(), {
      stage: '4-daily',
      seed: 20261209,
      clearedAt: '2026-12-09T09:00:00.000Z',
      assisted: true,
      elapsedMs: 60000,
    }).history;
    h = toggleFavorite(h, { stage: '4-daily', seed: 20261209, clearedAt: '2026-12-09T09:00:00.000Z' });
    assert.equal(findClearedEntry(h, '4-daily', 20261209)?.elapsedMs, 60000);

    // 同じ区分で遅い記録は無視して既存を維持する
    const slower = recordBestClear(h, {
      stage: '4-daily',
      seed: 20261209,
      clearedAt: '2026-12-09T10:00:00.000Z',
      assisted: true,
      elapsedMs: 80000,
    });
    assert.equal(slower.history, h);
    assert.equal(slower.entry.clearedAt, '2026-12-09T09:00:00.000Z');

    // assisted → clean はタイムが遅くても昇格し、お気に入りを引き継ぐ
    const promoted = recordBestClear(h, {
      stage: '4-daily',
      seed: 20261209,
      clearedAt: '2026-12-09T11:00:00.000Z',
      assisted: false,
      elapsedMs: 90000,
    });
    assert.equal(promoted.history.entries.length, 1);
    assert.equal(promoted.entry.assisted, false);
    assert.equal(promoted.entry.elapsedMs, 90000);
    assert.equal(promoted.entry.favorite, true);
    assert.equal(promoted.entry.clearedAt, '2026-12-09T11:00:00.000Z');

    // clean → assisted は速くても降格しない
    const assistedFaster = recordBestClear(promoted.history, {
      stage: '4-daily',
      seed: 20261209,
      clearedAt: '2026-12-09T12:00:00.000Z',
      assisted: true,
      elapsedMs: 20000,
    });
    assert.equal(assistedFaster.history, promoted.history);
    assert.equal(assistedFaster.entry.clearedAt, '2026-12-09T11:00:00.000Z');

    // clean 同士で速いタイムなら更新する
    const fasterClean = recordBestClear(promoted.history, {
      stage: '4-daily',
      seed: 20261209,
      clearedAt: '2026-12-09T13:00:00.000Z',
      assisted: false,
      elapsedMs: 45000,
    });
    assert.equal(fasterClean.history.entries.length, 1);
    assert.equal(fasterClean.entry.elapsedMs, 45000);
    assert.equal(fasterClean.entry.favorite, true);
    assert.equal(fasterClean.entry.clearedAt, '2026-12-09T13:00:00.000Z');
    assert.equal(findClearedEntry(fasterClean.history, '4-daily', 20261209)?.clearedAt, '2026-12-09T13:00:00.000Z');
  });
});

describe('stored history', () => {
  it('keeps a history that already has an entry list', () => {
    const history = emptyHistory();
    assert.equal(normalizeHistory(history), history);
  });

  it('turns a missing entry list into an empty history that can record a play', () => {
    const repaired = normalizeHistory({ entries: null });
    assert.deepEqual(repaired.entries, []);
    const started = recordPlayStart(repaired, {
      stage: '1-1',
      seed: 1,
      playedAt: '2026-12-15T00:00:00.000Z',
    });
    assert.equal(started.entries.length, 1);
    assert.equal(started.entries[0].stage, '1-1');
  });
});

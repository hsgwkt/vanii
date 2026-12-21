import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { allStageProgress } from '../game/debug.js';
import { markClear, openArea } from '../game/progress.js';
import { stageMap } from '../game/stages.js';
import { areaRevealSteps, buildMapLayout, jitter, linkGeometry, markerFillRect, markerStrokeBars, positionKey } from './terrain.js';

/** @type {Progress} */
const empty = { stages: {}, openedAreas: [], lastStage: null };

/**
 * @param {Progress} progress
 * @param {string[]} names
 */
function clearAll(progress, names) {
  let next = progress;
  for (const name of names) next = markClear(next, name, false);
  return next;
}

describe('terrain layout', () => {
  it('shows only the tutorial entry signal at start and opens tutorial on openArea', () => {
    const initial = buildMapLayout(stageMap, empty);
    assert.equal(initial.cols, 6);
    assert.equal(initial.rows, 2);
    assert.equal(initial.stages.length, 1);
    assert.equal(initial.links.length, 0);
    assert.equal(initial.notes.length, 0);
    assert.equal(initial.stickers.length, 0);
    assert.equal(initial.stages[0].key, 'tutorial-1');
    assert.equal(initial.stages[0].state, 'signal');

    const layout = buildMapLayout(stageMap, openArea(empty, 'tutorial'));
    assert.equal(layout.cols, 6);
    assert.equal(layout.rows, 2);
    assert.equal(layout.stages.length, 3);
    assert.equal(layout.links.length, 0);
    assert.equal(layout.notes.length, 1);
    assert.equal(layout.notes[0].area, 'tutorial');
    assert.equal(layout.notes[0].code, 'A');
    assert.equal(layout.stickers.length, 3);
    assert.ok(layout.stickers.every((s) => s.area === 'tutorial'));
    const compass = layout.stickers.find((s) => s.id === 'compass');
    assert.ok(compass != null && compass.row < 1, '1 行目より上の小数行が正しく写像される');
    assert.equal(layout.stages.find((s) => s.key === 'tutorial-1')?.state, 'playable');
    assert.equal(layout.stages.find((s) => s.key === 'tutorial-2')?.state, 'locked');
    assert.equal(layout.stages.find((s) => s.key === 'tutorial-3')?.state, 'locked');
  });

  it('shows a signal cell and link when reaching an unopened area, and reveals stickers on openArea', () => {
    const afterA3 = clearAll(openArea(empty, 'tutorial'), ['tutorial-1', 'tutorial-2', 'tutorial-3']);
    const layout = buildMapLayout(stageMap, afterA3);
    assert.equal(layout.links.length, 1);
    assert.equal(layout.links[0].area, 'vanilla');
    assert.equal(layout.links[0].strait, true);
    const entry = layout.stages.find((s) => s.key === '4-normal-1');
    assert.equal(entry?.state, 'signal');
    assert.equal(
      layout.stages.some((s) => s.key === '4-jigsaw-1'),
      false,
    );
    assert.equal(
      layout.notes.some((n) => n.area === 'vanilla'),
      false,
    );
    assert.equal(
      layout.stickers.some((s) => s.area === 'vanilla'),
      false,
    );

    const opened = openArea(afterA3, 'vanilla');
    const openedLayout = buildMapLayout(stageMap, opened);
    assert.equal(openedLayout.stages.find((s) => s.key === '4-normal-1')?.state, 'playable');
    assert.equal(openedLayout.stages.find((s) => s.key === '4-noregion-3')?.state, 'locked');
    assert.equal(
      openedLayout.notes.some((n) => n.area === 'vanilla'),
      true,
    );
    assert.equal(openedLayout.stickers.filter((s) => s.area === 'vanilla').length, 5);
  });

  it('shows all 71 stages, 9 links, 10 notes, and 36 stickers when fully unlocked', () => {
    const layout = buildMapLayout(stageMap, allStageProgress());
    assert.equal(layout.stages.length, 71);
    assert.equal(layout.links.length, 9);
    assert.equal(layout.links.filter((l) => l.strait).length, 3);
    assert.equal(layout.notes.length, 10);
    assert.equal(layout.stickers.length, 36);
    assert.equal(layout.rows, 34);
  });
});

describe('marker geometry', () => {
  it('builds deterministic fill rect, stroke bars, and curved link geometry', () => {
    const layout = buildMapLayout(stageMap, openArea(empty, 'tutorial'));
    const byPos = new Map(layout.stages.map((s) => [positionKey(s.row, s.col), s]));
    const a1 = layout.stages.find((s) => s.key === 'tutorial-1');
    assert.ok(a1);

    const fill = markerFillRect(a1);
    assert.equal(fill.width, 84);
    assert.equal(fill.height, 84);

    // A1 (1,2) は右隣に同エリア A2 (1,3) があるため右辺は省略され、上・下・左の 3 本
    const bars = markerStrokeBars(a1, byPos);
    assert.equal(bars.length, 3);

    const straitGeo = linkGeometry({ fromRow: 2, fromCol: 3, toRow: 4, toCol: 3, gapRow: 3, area: 'vanilla', strait: true, idx: 0 }, 6);
    assert.ok(straitGeo.wavePath?.startsWith('M '));
    assert.ok(straitGeo.curvePath.startsWith('M '));
    assert.ok(straitGeo.curvePath.includes(' C '));

    const landGeo = linkGeometry(
      { fromRow: 27, fromCol: 2, toRow: 29, toCol: 5, gapRow: 28, area: 'combination6', strait: false, idx: 7 },
      6,
    );
    assert.equal(landGeo.wavePath, null);
    assert.ok(landGeo.curvePath.startsWith('M '));
    assert.ok(landGeo.curvePath.includes(' C '));
  });

  it('computes BFS reveal steps from area entry cell', () => {
    const layout = buildMapLayout(stageMap, openArea(empty, 'tutorial'));
    const steps = areaRevealSteps(layout.stages, 'tutorial', stageMap.areas.tutorial.entryKey);
    assert.equal(steps.get('tutorial-1'), 0);
    assert.equal(steps.get('tutorial-2'), 1);
    assert.equal(steps.get('tutorial-3'), 2);
  });
});

describe('marker jitter', () => {
  it('keeps the wobble for a fixed seed', () => {
    assert.equal(jitter(3, 0.5), 0.12970217470865464);
  });
});

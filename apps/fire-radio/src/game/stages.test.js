import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clueKinds } from '../engine/clues/index.js';
import { markClear, stageState } from './progress.js';
import { getStage, stageList, stageMap } from './stages.js';

const keys = [
  'tutorial-1',
  'tutorial-2',
  'tutorial-3',
  '4-normal-1',
  '4-normal-2',
  '4-normal-3',
  '4-jigsaw-1',
  '4-jigsaw-2',
  '4-jigsaw-3',
  '4-noregion-1',
  '4-noregion-2',
  '4-noregion-3',
  '4-color-diff-1',
  '4-color-diff-2',
  '4-color-same-1',
  '4-color-same-2',
  '4-color-link-2',
  '4-color-link-3',
  '4-color-sum-1',
  '4-color-sum-2',
  '4-color-sum-3',
  '4-secret-sum-1',
  '4-secret-sum-2',
  '4-secret-sum-3',
  '4-secret-rank-1',
  '4-secret-rank-2',
  '4-secret-rank-3',
  '4-jigsaw-color-link-2',
  '4-jigsaw-color-link-3',
  '4-noregion-color-same-sum-2',
  '4-noregion-color-same-sum-3',
  '4-color-same-secret-sum-2',
  '4-color-same-secret-sum-3',
  '4-jigsaw-secret-2',
  '4-jigsaw-secret-3',
  '6-normal-1',
  '6-normal-2',
  '6-normal-3',
  '6-jigsaw-1',
  '6-jigsaw-2',
  '6-jigsaw-3',
  '6-noregion-1',
  '6-noregion-2',
  '6-noregion-3',
  '6-knight-1',
  '6-knight-2',
  '6-knight-3',
  '6-color-link-1',
  '6-color-link-2',
  '6-color-link-3',
  '6-color-sum-1',
  '6-color-sum-2',
  '6-color-sum-3',
  '6-secret-sum-1',
  '6-secret-sum-2',
  '6-secret-sum-3',
  '6-secret-rank-1',
  '6-secret-rank-2',
  '6-secret-rank-3',
  '6-knight-secret-rank-2',
  '6-knight-secret-rank-3',
  '6-jigsaw-knight-secret-2',
  '6-jigsaw-knight-secret-3',
  '6-noregion-knight-color-link-2',
  '6-noregion-knight-color-link-3',
  '6-jigsaw-knight-secret-sum-2',
  '6-jigsaw-knight-secret-sum-3',
  '4-random',
  '4-daily',
  '6-random',
  '6-daily',
];

const names = [
  'A1',
  'A2',
  'A3',
  'B1',
  'B1+',
  'B1ex',
  'B2',
  'B2+',
  'B2ex',
  'B3',
  'B3+',
  'B3ex',
  'C1',
  'C1+',
  'C2',
  'C2+',
  'C3',
  'C3ex',
  'C4',
  'C4+',
  'C4ex',
  'D1',
  'D1+',
  'D1ex',
  'D2',
  'D2+',
  'D2ex',
  'E1',
  'E1ex',
  'E2',
  'E2ex',
  'E3',
  'E3ex',
  'E4',
  'E4ex',
  'F1',
  'F1+',
  'F1ex',
  'F2',
  'F2+',
  'F2ex',
  'F3',
  'F3+',
  'F3ex',
  'F4',
  'F4+',
  'F4ex',
  'G1',
  'G1+',
  'G1ex',
  'G2',
  'G2+',
  'G2ex',
  'H1',
  'H1+',
  'H1ex',
  'H2',
  'H2+',
  'H2ex',
  'I1',
  'I1ex',
  'I2',
  'I2ex',
  'I3',
  'I3ex',
  'I4',
  'I4ex',
  'Z1',
  'Z2',
  'Z3',
  'Z4',
];

const topTierKeys = [
  '4-normal-3',
  '4-jigsaw-3',
  '4-noregion-3',
  '4-color-link-3',
  '4-color-sum-3',
  '4-secret-sum-3',
  '4-secret-rank-3',
  '4-jigsaw-color-link-3',
  '4-noregion-color-same-sum-3',
  '4-color-same-secret-sum-3',
  '4-jigsaw-secret-3',
  '6-normal-3',
  '6-jigsaw-3',
  '6-noregion-3',
  '6-knight-3',
  '6-color-link-3',
  '6-color-sum-3',
  '6-secret-sum-3',
  '6-secret-rank-3',
  '6-knight-secret-rank-3',
  '6-jigsaw-knight-secret-3',
  '6-noregion-knight-color-link-3',
  '6-jigsaw-knight-secret-sum-3',
];

/** @type {Progress} */
const empty = { stages: {}, openedAreas: [], lastStage: null };

/**
 * @param {string} key
 * @returns {Stage}
 */
function stage(key) {
  return getStage(key);
}

/**
 * @param {Progress} progress
 * @param {string[]} stageKeys
 * @returns {Progress}
 */
function clearAll(progress, stageKeys) {
  let next = progress;
  for (const key of stageKeys) next = markClear(next, key, false);
  return next;
}

describe('stages', () => {
  it('lists the stages with their keys and display names', () => {
    assert.equal(stageList.length, 71);
    assert.deepEqual(
      stageList.map((item) => item.key),
      keys,
    );
    assert.deepEqual(
      stageList.map((item) => item.name),
      names,
    );
    assert.equal(new Set(stageList.map((item) => item.key)).size, keys.length);
    assert.equal(new Set(stageList.map((item) => item.name)).size, names.length);
    for (const item of stageList) {
      const area = stageMap.areas[item.area];
      assert.ok(area, item.area);
      assert.ok(item.name.startsWith(area.code), `${item.name} must start with ${area.code}`);
      assert.ok(item.spec.size === 4 || item.spec.size === 6, item.key);
      assert.equal(typeof item.subtitle, 'string');
      assert.ok(item.subtitle.length > 0);
    }
    assert.equal(stageMap.areas.tutorial.code, 'A');
    assert.equal(stageMap.areas.tutorial.label, 'はじまり');
    assert.equal(stageMap.areas.challenge.code, 'Z');
    assert.equal(stageMap.areas.challenge.label, 'チャレンジ');
  });

  it('sets the start specs and feature flags', () => {
    for (const key of ['tutorial-1', 'tutorial-2', 'tutorial-3']) {
      assert.equal(stage(key).seed, undefined, key);
      assert.equal(stage(key).profile.maxTier, 1, key);
    }
    assert.equal(stage('tutorial-1').spec.minCellCount, 15);
    assert.equal(stage('tutorial-1').assist, false);
    assert.equal(stage('tutorial-1').memo, false);
    assert.equal(stage('tutorial-2').spec.minCellCount, 12);
    assert.equal(stage('tutorial-2').assist, undefined);
    assert.equal(stage('tutorial-2').memo, false);
    assert.equal(stage('tutorial-3').spec.minCellCount, 10);
    assert.equal(stage('tutorial-3').assist, undefined);
    assert.equal(stage('tutorial-3').memo, undefined);
    assert.equal(stage('4-normal-1').spec.minCellCount, 8);
    assert.equal(stage('4-normal-1').profile.minUsedClues, 0);
    assert.equal(stage('4-secret-sum-1').spec.minCellCount, 8);
    assert.equal(stage('4-secret-sum-2').spec.minCellCount, 6);
    assert.equal(stage('4-secret-sum-3').spec.minCellCount, 0);
  });

  it('keeps live clues on every stage with a clue rule, including top tiers and challenges', () => {
    for (const item of stageList) {
      assert.equal(item.profile.keepLiveClues, clueKinds(item.spec).length > 0, item.key);
    }
    for (const key of ['4-secret-sum-3', '6-color-sum-3', '6-jigsaw-knight-secret-sum-3', '4-random', '6-daily']) {
      assert.equal(stage(key).profile.keepLiveClues, true, key);
    }
    for (const key of ['tutorial-1', '4-normal-3', '6-knight-2', '4-jigsaw-3']) {
      assert.equal(stage(key).profile.keepLiveClues, false, key);
    }
  });

  it('uses color-cell on the low tiers of the non-color areas', () => {
    assert.equal(stage('4-normal-1').spec.colorCell, true);
    assert.equal(stage('4-normal-2').spec.colorCell, false);
    assert.equal(stage('4-normal-3').spec.colorCell, false);
    assert.equal(stage('4-jigsaw-1').spec.colorCell, true);
    assert.equal(stage('4-noregion-1').spec.colorCell, true);
    assert.equal(stage('4-secret-sum-1').spec.colorCell, true);
    assert.equal(stage('4-secret-sum-2').spec.colorCell, false);
    assert.equal(stage('4-secret-sum-3').spec.colorCell, false);
    assert.equal(stage('4-secret-rank-1').spec.colorCell, true);
    assert.equal(stage('4-color-link-2').spec.colorCell, false);
    assert.equal(stage('6-knight-1').spec.colorCell, true);
    assert.equal(stage('6-knight-2').spec.colorCell, false);
  });

  it('uses the vanilla variations and the irregular color tiers', () => {
    assert.equal(stage('4-jigsaw-1').spec.regionType, 'jigsaw');
    assert.equal(stage('4-noregion-1').spec.regionType, 'none');
    assert.equal(stage('4-color-diff-1').spec.colorDiff, true);
    assert.equal(stage('4-color-same-1').spec.colorSame, true);
    assert.equal(stage('4-color-link-2').spec.colorDiff, true);
    assert.equal(stage('4-color-link-2').spec.colorSame, true);
    assert.equal(stage('4-color-sum-1').spec.colorSum, true);
    assert.equal(stage('4-color-link-2').spec.colorCell, false);
    assert.equal(stage('4-color-link-3').spec.minCellCount, 0);
  });

  it('puts secret-sum before secret-rank', () => {
    assert.equal(stage('4-secret-sum-1').spec.secretSum, true);
    assert.equal(stage('4-secret-sum-1').spec.secretRank, false);
    assert.equal(stage('4-secret-rank-1').spec.secretRank, true);
    assert.equal(stage('4-secret-rank-1').spec.secretSum, false);
  });

  it('combines rules in the E area', () => {
    assert.equal(stage('4-jigsaw-color-link-2').spec.regionType, 'jigsaw');
    assert.equal(stage('4-jigsaw-color-link-2').spec.colorDiff, true);
    assert.equal(stage('4-jigsaw-color-link-2').spec.colorSame, true);
    assert.equal(stage('4-noregion-color-same-sum-2').spec.regionType, 'none');
    assert.equal(stage('4-noregion-color-same-sum-2').spec.colorSum, true);
    assert.equal(stage('4-noregion-color-same-sum-2').spec.colorSame, true);
    assert.equal(stage('4-color-same-secret-sum-2').spec.knight, false);
    assert.equal(stage('4-color-same-secret-sum-2').spec.secretSum, true);
    assert.equal(stage('4-color-same-secret-sum-2').spec.colorSame, true);
    assert.equal(stage('4-jigsaw-secret-2').spec.regionType, 'jigsaw');
    assert.equal(stage('4-jigsaw-secret-2').spec.secretRank, true);
    assert.equal(stage('4-jigsaw-secret-2').spec.secretSum, true);
    for (const key of ['4-jigsaw-color-link-2', '4-noregion-color-same-sum-2', '4-color-same-secret-sum-2', '4-jigsaw-secret-2']) {
      assert.equal(stage(key).spec.minClueCount, 6, key);
      assert.equal(stage(key).spec.minCellCount, 4, key);
      assert.equal(stage(key).profile.maxTier, 2, key);
    }
    for (const key of ['4-jigsaw-color-link-3', '4-noregion-color-same-sum-3', '4-color-same-secret-sum-3', '4-jigsaw-secret-3']) {
      assert.equal(stage(key).profile.minTier, 4, key);
      assert.equal(stage(key).profile.maxTier, 4, key);
    }
  });

  it('adds 6×6 versions of the four areas', () => {
    assert.equal(stage('6-normal-1').spec.size, 6);
    assert.equal(stage('6-normal-1').spec.knight, false);
    assert.equal(stage('6-normal-1').spec.colorCell, true);
    assert.equal(stage('6-normal-1').spec.minCellCount, 27);
    assert.equal(stage('6-normal-2').spec.minCellCount, 23);
    assert.equal(stage('6-normal-3').spec.minCellCount, 0);
    assert.equal(stage('6-jigsaw-1').spec.regionType, 'jigsaw');
    assert.equal(stage('6-noregion-1').spec.regionType, 'none');
    for (const key of [
      '6-normal-1',
      '6-normal-2',
      '6-normal-3',
      '6-jigsaw-1',
      '6-jigsaw-2',
      '6-jigsaw-3',
      '6-noregion-1',
      '6-noregion-2',
      '6-noregion-3',
    ]) {
      assert.equal(stage(key).spec.knight, false, key);
    }
    assert.equal(stage('6-color-link-1').spec.colorDiff, true);
    assert.equal(stage('6-color-link-1').spec.colorSame, true);
    assert.equal(stage('6-color-sum-1').spec.colorSum, true);
    assert.equal(stage('6-secret-sum-1').spec.secretSum, true);
    assert.equal(stage('6-secret-rank-1').spec.secretRank, true);
    assert.equal(stage('6-knight-secret-rank-2').spec.knight, true);
    assert.equal(stage('6-knight-secret-rank-2').spec.secretRank, true);
    assert.equal(stage('6-jigsaw-knight-secret-2').spec.knight, true);
    assert.equal(stage('6-jigsaw-knight-secret-2').spec.secretRank, true);
    assert.equal(stage('6-jigsaw-knight-secret-2').spec.secretSum, true);
    assert.equal(stage('6-jigsaw-knight-secret-2').spec.regionType, 'jigsaw');
    assert.equal(stage('6-noregion-knight-color-link-2').spec.knight, true);
    assert.equal(stage('6-noregion-knight-color-link-2').spec.colorDiff, true);
    assert.equal(stage('6-noregion-knight-color-link-2').spec.colorSame, true);
    assert.equal(stage('6-jigsaw-knight-secret-sum-2').spec.knight, true);
    assert.equal(stage('6-jigsaw-knight-secret-sum-2').spec.secretSum, true);
    assert.equal(stage('6-jigsaw-knight-secret-sum-2').spec.regionType, 'jigsaw');
    for (const key of [
      '6-knight-secret-rank-2',
      '6-jigsaw-knight-secret-2',
      '6-noregion-knight-color-link-2',
      '6-jigsaw-knight-secret-sum-2',
    ]) {
      assert.equal(stage(key).spec.minCellCount, 8, key);
      assert.equal(stage(key).profile.maxTier, 2, key);
    }
  });

  it('sets clue floors by size and stage role', () => {
    for (const item of stageList) {
      if (clueKinds(item.spec).length === 0) {
        assert.equal(item.spec.minClueCount, 0, item.key);
        continue;
      }
      if (item.spec.size === 4) {
        const expected = item.key === '4-color-same-1' || item.key === '4-color-same-2' ? 4 : 6;
        assert.equal(item.spec.minClueCount, expected, item.key);
      } else if (['6-normal-1', '6-jigsaw-1', '6-noregion-1', '6-knight-1'].includes(item.key)) {
        assert.equal(item.spec.minClueCount, 6, item.key);
      } else if (item.key === '6-jigsaw-knight-secret-3') {
        assert.equal(item.spec.minClueCount, 6, item.key);
      } else if (item.key === '6-jigsaw-knight-secret-sum-3') {
        assert.equal(item.spec.minClueCount, 4, item.key);
      } else if (item.key === '6-knight-secret-rank-3' || item.key === '6-noregion-knight-color-link-3') {
        assert.equal(item.spec.minClueCount, 8, item.key);
      } else if (item.key === '6-color-sum-3') {
        assert.equal(item.spec.minClueCount, 16, item.key);
      } else if (item.key === '6-secret-rank-3') {
        assert.equal(item.spec.minClueCount, 12, item.key);
      } else if (item.key === '6-random' || item.key === '6-daily') {
        assert.equal(item.spec.minClueCount, 8, item.key);
      } else {
        assert.equal(item.spec.minClueCount, 12, item.key);
      }
    }
  });

  it('uses the easy profile for every non-tutorial difficulty 1 or 2 stage', () => {
    for (const item of stageList) {
      if (!/-[12]$/.test(item.key) || item.key.startsWith('tutorial')) continue;
      assert.equal(item.profile.minTier, 1, item.key);
      assert.equal(item.profile.maxTier, 2, item.key);
    }
  });

  it('leaves every top-tier stage at maximum cell removal', () => {
    for (const key of topTierKeys) {
      assert.equal(stage(key).spec.minCellCount, 0, key);
    }
  });

  it('keeps hard minimum tiers on top-tier mixed and knight stages', () => {
    for (const key of [
      '6-knight-3',
      '6-knight-secret-rank-3',
      '6-jigsaw-knight-secret-3',
      '6-noregion-knight-color-link-3',
      '6-jigsaw-knight-secret-sum-3',
    ]) {
      assert.equal(stage(key).profile.minTier, key === '6-knight-3' ? 3 : 4, key);
      assert.equal(stage(key).profile.maxTier, 4, key);
    }
  });

  it('uses seed-derived specs for the challenge stages', () => {
    const z1 = stage('4-random');
    const z2 = stage('4-daily');
    const z3 = stage('6-random');
    const z4 = stage('6-daily');
    const spec4 = z1.specFor?.(1);
    const spec6 = z3.specFor?.(1);
    assert.ok(spec4);
    assert.ok(spec6);
    assert.equal(spec4.size, 4);
    assert.equal(spec6.size, 6);
    assert.equal(spec4.minCellCount, 0);
    assert.equal(spec6.minCellCount, 0);
    assert.equal(typeof z2.seedFor, 'function');
    assert.equal(typeof z4.seedFor, 'function');
    assert.equal(z2.seedFor?.(), z4.seedFor?.());
    assert.deepEqual(z1.requires, [{ cleared: '6-jigsaw-knight-secret-sum-2' }]);
    assert.deepEqual(z2.requires, [{ cleared: '6-jigsaw-knight-secret-sum-2' }]);
    assert.deepEqual(z3.requires, [{ cleared: '6-jigsaw-knight-secret-sum-2' }]);
    assert.deepEqual(z4.requires, [{ cleared: '6-jigsaw-knight-secret-sum-2' }]);
  });

  it('maps a key to the stage, and an unknown key to the first stage', () => {
    for (const item of stageList) assert.equal(getStage(item.key), item);
    const report = console.error;
    /** @type {unknown[]} */
    const errors = [];
    console.error = (message) => errors.push(message);
    try {
      assert.equal(getStage('missing'), stageList[0]);
    } finally {
      console.error = report;
    }
    assert.deepEqual(errors, ['Stage not found: missing']);
  });
});

describe('stage map', () => {
  it('places every cell by hand inside the terrain without overlap', () => {
    assert.equal(stageMap.cols, 6);
    assert.equal(stageMap.rows, 34);
    assert.equal(Object.keys(stageMap.areas).length, 10);
    assert.equal(stageMap.links.length, 9);
    assert.equal(stageMap.links.filter((link) => link.strait).length, 3);
    assert.equal(stageMap.stickers.length, 36);
    const positions = new Set();
    for (const cell of stageList) {
      assert.ok(stageMap.areas[cell.area], `unknown area: ${cell.area}`);
      assert.ok(cell.row >= 1 && cell.row <= stageMap.rows, `row ${cell.row}`);
      assert.ok(cell.col >= 1 && cell.col <= stageMap.cols, `col ${cell.col}`);
      const position = `${cell.row}:${cell.col}`;
      assert.equal(positions.has(position), false, `duplicate position: ${position}`);
      positions.add(position);
    }

    const codes = new Set();
    for (const [id, area] of Object.entries(stageMap.areas)) {
      assert.ok(area.code.length > 0, id);
      assert.equal(codes.has(area.code), false, `duplicate area code: ${area.code}`);
      codes.add(area.code);
      assert.ok(area.label.length > 0, id);
      const entry = getStage(area.entryKey);
      assert.equal(entry.area, id, `entryKey ${area.entryKey} must belong to ${id}`);
    }

    for (const sticker of stageMap.stickers) {
      assert.ok(stageMap.areas[sticker.area], `unknown sticker area: ${sticker.area}`);
      assert.ok(sticker.row >= 0.5 && sticker.row <= stageMap.rows + 0.5, `sticker row ${sticker.row}`);
      assert.ok(sticker.col >= 0.5 && sticker.col <= stageMap.cols + 0.5, `sticker col ${sticker.col}`);
      assert.ok(sticker.size > 0, `sticker size ${sticker.size}`);
    }
  });

  it('keeps every area 4-connected and leaves strait rows empty', () => {
    const straitRows = new Set(stageMap.links.filter((link) => link.strait).map((link) => link.gapRow));
    assert.deepEqual([...straitRows], [3, 18, 32]);
    for (const cell of stageList) {
      assert.equal(straitRows.has(cell.row), false, `stage ${cell.key} placed on strait row ${cell.row}`);
    }

    for (const id of Object.keys(stageMap.areas)) {
      const cells = stageList.filter((cell) => cell.area === id);
      assert.ok(cells.length > 0, id);
      const byPos = new Map(cells.map((cell) => [`${cell.row}:${cell.col}`, cell]));
      const visited = new Set([`${cells[0].row}:${cells[0].col}`]);
      const queue = [cells[0]];
      while (queue.length > 0) {
        const cur = queue.shift();
        if (!cur) break;
        for (const [dr, dc] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          const nextKey = `${cur.row + dr}:${cur.col + dc}`;
          const next = byPos.get(nextKey);
          if (next && !visited.has(nextKey)) {
            visited.add(nextKey);
            queue.push(next);
          }
        }
      }
      assert.equal(visited.size, cells.length, `area ${id} must be 4-connected`);
    }
  });

  it('references only known stage keys in requires', () => {
    const known = new Set(stageList.map((item) => item.key));
    /** @type {StageCondition[]} */
    const conditions = [];
    for (const item of stageList) conditions.push(...(item.requires ?? []));

    for (const condition of conditions) {
      if ('played' in condition) assert.ok(known.has(condition.played), condition.played);
      else if ('cleared' in condition) assert.ok(known.has(condition.cleared), condition.cleared);
      else if ('clean' in condition) assert.ok(known.has(condition.clean), condition.clean);
      else assert.ok(Number.isInteger(condition.clears) && condition.clears > 0);
    }
  });

  it('connects prerequisites across 4-neighbors within areas and links across areas', () => {
    const cellByKey = new Map(stageList.map((cell) => [cell.key, cell]));
    const linkByArea = new Map(stageMap.links.map((link) => [link.area, link]));

    for (const item of stageList) {
      const target = cellByKey.get(item.key);
      if (target == null) throw new Error(`missing cell: ${item.key}`);
      if (item.area === 'challenge' && item.key !== stageMap.areas.challenge.entryKey) continue;

      for (const condition of item.requires ?? []) {
        if (!('cleared' in condition)) continue;
        const source = cellByKey.get(condition.cleared);
        if (source == null) throw new Error(`missing source cell: ${condition.cleared}`);
        if (source.area !== item.area) {
          const link = linkByArea.get(item.area);
          assert.ok(link, `missing area link for ${item.area}`);
          assert.equal(link.fromKey, source.key, `link fromKey for ${item.area}`);
          assert.equal(stageMap.areas[link.area].entryKey, target.key, `entry for ${item.area}`);
          assert.ok(source.row < link.gapRow && link.gapRow < target.row, `gapRow ${link.gapRow} between ${source.key} and ${target.key}`);
        } else {
          assert.equal(
            Math.abs(source.row - target.row) + Math.abs(source.col - target.col),
            1,
            `${source.key} -> ${target.key} must be 4-adjacent`,
          );
        }
      }
    }
  });
});

describe('stage conditions', () => {
  it('unlocks only the next stage from the start', () => {
    assert.equal(stageState(empty, stage('tutorial-1')), 'playable');
    assert.equal(stageState(empty, stage('tutorial-2')), 'hidden');
    assert.equal(stageState(empty, stage('tutorial-3')), 'hidden');
    assert.equal(stageState(empty, stage('4-normal-1')), 'hidden');
  });

  it('advances the start frontier one step at a time', () => {
    const a1 = markClear(empty, 'tutorial-1', false);
    assert.equal(stageState(a1, stage('tutorial-2')), 'playable');
    assert.equal(stageState(a1, stage('tutorial-3')), 'hidden');
    assert.equal(stageState(a1, stage('4-normal-1')), 'hidden');

    const a2 = markClear(a1, 'tutorial-2', false);
    assert.equal(stageState(a2, stage('tutorial-3')), 'playable');
    assert.equal(stageState(a2, stage('4-normal-1')), 'hidden');
  });

  it('reveals the 4×4 island after the start without a lock', () => {
    const a3 = clearAll(empty, ['tutorial-1', 'tutorial-2', 'tutorial-3']);
    assert.equal(stageState(a3, stage('4-normal-1')), 'playable');
    assert.equal(stageState(a3, stage('4-normal-2')), 'hidden');
    assert.equal(stageState(a3, stage('4-jigsaw-1')), 'hidden');
    assert.equal(stageState(a3, stage('4-normal-3')), 'hidden');
    assert.equal(stageState(a3, stage('4-jigsaw-2')), 'hidden');
    assert.equal(stageState(a3, stage('4-noregion-1')), 'hidden');
  });

  it('advances the vanilla frontier and previews the color area', () => {
    const one = clearAll(empty, ['tutorial-1', 'tutorial-2', 'tutorial-3', '4-normal-1']);
    assert.equal(stageState(one, stage('4-normal-2')), 'playable');
    assert.equal(stageState(one, stage('4-jigsaw-1')), 'playable');
    assert.equal(stageState(one, stage('4-normal-3')), 'hidden');
    assert.equal(stageState(one, stage('4-jigsaw-2')), 'hidden');
    assert.equal(stageState(one, stage('4-noregion-1')), 'hidden');
    assert.equal(stageState(one, stage('4-color-diff-1')), 'hidden');

    const two = markClear(one, '4-jigsaw-1', false);
    assert.equal(stageState(two, stage('4-jigsaw-2')), 'playable');
    assert.equal(stageState(two, stage('4-noregion-1')), 'playable');
    assert.equal(stageState(two, stage('4-jigsaw-3')), 'hidden');
    assert.equal(stageState(two, stage('4-noregion-2')), 'hidden');
    assert.equal(stageState(two, stage('4-color-diff-1')), 'hidden');
  });

  it('opens the color area after the last vanilla base', () => {
    const one = clearAll(empty, ['tutorial-1', 'tutorial-2', 'tutorial-3', '4-normal-1', '4-jigsaw-1', '4-noregion-1']);
    assert.equal(stageState(one, stage('4-color-diff-1')), 'playable');
    assert.equal(stageState(one, stage('4-color-same-1')), 'hidden');
    assert.equal(stageState(one, stage('4-color-link-2')), 'hidden');
    assert.equal(stageState(one, stage('4-color-sum-1')), 'hidden');
  });

  it('unlocks mixed after both color links and opens color-sum', () => {
    const one = clearAll(empty, ['tutorial-1', 'tutorial-2', 'tutorial-3', '4-normal-1', '4-jigsaw-1', '4-noregion-1']);
    const two = markClear(one, '4-color-diff-1', false);
    assert.equal(stageState(two, stage('4-color-diff-2')), 'playable');
    assert.equal(stageState(two, stage('4-color-link-2')), 'hidden');
    assert.equal(stageState(two, stage('4-color-same-1')), 'playable');

    const three = markClear(two, '4-color-same-1', false);
    assert.equal(stageState(three, stage('4-color-same-2')), 'playable');
    assert.equal(stageState(three, stage('4-color-link-2')), 'playable');
    assert.equal(stageState(three, stage('4-color-link-3')), 'hidden');
    assert.equal(stageState(three, stage('4-color-sum-1')), 'hidden');

    const four = markClear(three, '4-color-link-2', false);
    assert.equal(stageState(four, stage('4-color-link-3')), 'playable');
    assert.equal(stageState(four, stage('4-color-sum-1')), 'playable');
    assert.equal(stageState(four, stage('4-color-sum-2')), 'hidden');

    const five = markClear(four, '4-color-sum-1', false);
    assert.equal(stageState(five, stage('4-color-sum-2')), 'playable');
    assert.equal(stageState(five, stage('4-color-sum-3')), 'hidden');
    assert.equal(stageState(five, stage('4-secret-sum-1')), 'playable');
    assert.equal(stageState(five, stage('4-secret-sum-2')), 'hidden');
    assert.equal(stageState(five, stage('4-secret-rank-1')), 'hidden');
  });

  it('opens the combination area after the secret base and advances by one', () => {
    const secret = clearAll(empty, [
      'tutorial-1',
      'tutorial-2',
      'tutorial-3',
      '4-normal-1',
      '4-jigsaw-1',
      '4-noregion-1',
      '4-color-diff-1',
      '4-color-same-1',
      '4-color-link-2',
      '4-color-sum-1',
      '4-secret-sum-1',
      '4-secret-rank-1',
    ]);
    assert.equal(stageState(secret, stage('4-jigsaw-color-link-2')), 'playable');
    assert.equal(stageState(secret, stage('4-jigsaw-color-link-3')), 'hidden');
    assert.equal(stageState(secret, stage('4-noregion-color-same-sum-2')), 'hidden');

    const one = markClear(secret, '4-jigsaw-color-link-2', false);
    assert.equal(stageState(one, stage('4-jigsaw-color-link-3')), 'playable');
    assert.equal(stageState(one, stage('4-noregion-color-same-sum-2')), 'playable');
    assert.equal(stageState(one, stage('4-noregion-color-same-sum-3')), 'hidden');
    assert.equal(stageState(one, stage('4-color-same-secret-sum-2')), 'hidden');

    const two = markClear(one, '4-noregion-color-same-sum-2', false);
    assert.equal(stageState(two, stage('4-noregion-color-same-sum-3')), 'playable');
    assert.equal(stageState(two, stage('4-color-same-secret-sum-2')), 'playable');
    assert.equal(stageState(two, stage('4-color-same-secret-sum-3')), 'hidden');

    const three = markClear(two, '4-color-same-secret-sum-2', false);
    assert.equal(stageState(three, stage('4-color-same-secret-sum-3')), 'playable');
    assert.equal(stageState(three, stage('4-jigsaw-secret-2')), 'playable');
    assert.equal(stageState(three, stage('4-jigsaw-secret-3')), 'hidden');
  });

  it('opens the 6×6 island after the 4×4 combination and mirrors the area chain', () => {
    const before = clearAll(empty, [
      '4-secret-rank-1',
      '4-jigsaw-color-link-2',
      '4-noregion-color-same-sum-2',
      '4-color-same-secret-sum-2',
    ]);
    assert.equal(stageState(before, stage('4-jigsaw-secret-2')), 'playable');
    assert.equal(stageState(before, stage('6-normal-1')), 'hidden');

    const six = markClear(before, '4-jigsaw-secret-2', false);
    assert.equal(stageState(six, stage('6-normal-1')), 'playable');
    assert.equal(stageState(six, stage('6-normal-2')), 'hidden');
    assert.equal(stageState(six, stage('6-jigsaw-1')), 'hidden');

    const one = markClear(six, '6-normal-1', false);
    assert.equal(stageState(one, stage('6-normal-2')), 'playable');
    assert.equal(stageState(one, stage('6-jigsaw-1')), 'playable');
    assert.equal(stageState(one, stage('6-normal-3')), 'hidden');

    const two = markClear(one, '6-jigsaw-1', false);
    assert.equal(stageState(two, stage('6-jigsaw-2')), 'playable');
    assert.equal(stageState(two, stage('6-noregion-1')), 'playable');
    assert.equal(stageState(two, stage('6-color-link-1')), 'hidden');

    const three = markClear(two, '6-noregion-1', false);
    assert.equal(stageState(three, stage('6-noregion-2')), 'playable');
    assert.equal(stageState(three, stage('6-knight-1')), 'playable');
    assert.equal(stageState(three, stage('6-color-link-1')), 'hidden');

    const four = markClear(three, '6-knight-1', false);
    assert.equal(stageState(four, stage('6-knight-2')), 'playable');
    assert.equal(stageState(four, stage('6-color-link-1')), 'playable');
    assert.equal(stageState(four, stage('6-color-link-2')), 'hidden');
    assert.equal(stageState(four, stage('6-color-sum-1')), 'hidden');

    const mixed = markClear(four, '6-color-link-1', false);
    assert.equal(stageState(mixed, stage('6-color-link-2')), 'playable');
    assert.equal(stageState(mixed, stage('6-color-sum-1')), 'playable');

    const next = markClear(mixed, '6-color-sum-1', false);
    assert.equal(stageState(next, stage('6-secret-sum-1')), 'playable');
    assert.equal(stageState(next, stage('6-knight-secret-rank-2')), 'hidden');

    const combo6 = clearAll(next, [
      '6-secret-sum-1',
      '6-secret-rank-1',
      '6-knight-secret-rank-2',
      '6-jigsaw-knight-secret-2',
      '6-noregion-knight-color-link-2',
    ]);
    assert.equal(stageState(combo6, stage('6-jigsaw-knight-secret-sum-2')), 'playable');
    assert.equal(stageState(combo6, stage('4-random')), 'hidden');
  });

  it('reveals all challenge stages together after the last 6×6 combination', () => {
    for (const key of ['4-random', '4-daily', '6-random', '6-daily']) {
      assert.equal(stageState(empty, stage(key)), 'hidden');
    }

    const four = clearAll(empty, ['4-color-same-secret-sum-2']);
    for (const key of ['4-random', '4-daily', '6-random', '6-daily']) {
      assert.equal(stageState(four, stage(key)), 'hidden');
    }

    const six = clearAll(empty, ['6-jigsaw-knight-secret-sum-2']);
    for (const key of ['4-random', '4-daily', '6-random', '6-daily']) {
      assert.equal(stageState(six, stage(key)), 'playable');
      assert.deepEqual(stage(key).unlock, ['challenge']);
    }
  });
});

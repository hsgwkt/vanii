import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { stageList, stageMap } from '../game/stages.js';
import { SKY_RASTER_SIZE, SKY_VIEW_SIZE, STAGE_SKY_RECIPES, skyRecipeFor, skySvgDataUrl, skySvgMarkup } from './sky-svg.js';
import { themeFor } from './themes.js';

// シード未指定時（skyRecipeFor の引数なし）に使われるレシピ
const DEFAULT_SKY = { fill: 'soft-band', overlay: 'none', sky: 'none', ground: 'soft-hills', flip: false };

/**
 * SVG 文字列の `<polygon>` から頂点列を取り出す。
 * @param {string} svg
 * @returns {[number, number][][]}
 */
function polygonVertices(svg) {
  return [...svg.matchAll(/<polygon[^>]*points="([^"]+)"/g)].map((m) => {
    const nums = m[1].split(/[\s,]+/).map(Number);
    /** @type {[number, number][]} */
    const points = [];
    for (let i = 0; i + 1 < nums.length; i += 2) points.push([nums[i], nums[i + 1]]);
    return points;
  });
}

/**
 * SVG 文字列の `<path>` から絶対座標の M / L 頂点列を取り出す（曲線・弧の制御点は見ない）。
 * @param {string} svg
 * @returns {[number, number][][]}
 */
function pathVertices(svg) {
  return [...svg.matchAll(/<path[^>]*d="([^"]+)"/g)].map((m) => {
    /** @type {[number, number][]} */
    const points = [];
    for (const c of m[1].matchAll(/[ML]\s*(-?[\d.]+)\s+(-?[\d.]+)/g)) points.push([Number(c[1]), Number(c[2])]);
    return points;
  });
}

/**
 * 頂点列の座標範囲を返す。
 * @param {[number, number][]} points
 */
function bounds(points) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

describe('shared sky-svg', () => {
  it('builds self-contained SVG markup with explicit raster size and all sky colors for every area', () => {
    for (const area of Object.keys(stageMap.areas)) {
      const svg = skySvgMarkup(area);
      assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
      assert.ok(svg.includes(`width="${SKY_RASTER_SIZE}" height="${SKY_RASTER_SIZE}"`));
      assert.ok(svg.includes(`viewBox="0 0 ${SKY_VIEW_SIZE} ${SKY_VIEW_SIZE}"`));
      assert.ok(!svg.includes('<filter'));
      assert.ok(!svg.includes('mix-blend-mode'));
      assert.ok(!svg.includes('<foreignObject'));
      for (const color of themeFor(area).sky) {
        assert.ok(svg.includes(`stop-color="${color}"`));
      }
    }
  });

  it('defines fixed unique recipes for all 67 non-challenge stages with zero intra-area motif or ground duplicates', () => {
    const regularStages = stageList.filter((stage) => stage.area !== 'challenge');
    assert.equal(regularStages.length, 67);
    assert.equal(Object.keys(STAGE_SKY_RECIPES).length, regularStages.length);

    /** @type {Set<string>} */
    const globalKeys = new Set();
    /** @type {Map<string, { sky: Set<string>, ground: Set<string> }>} */
    const byArea = new Map();

    for (const stage of regularStages) {
      assert.ok(Object.hasOwn(STAGE_SKY_RECIPES, stage.key), `missing recipe for ${stage.key}`);
      const r1 = skyRecipeFor(stage.key, 12345);
      const r2 = skyRecipeFor(stage.key, 67890);
      assert.deepEqual(r1, r2, `regular stage ${stage.key} should ignore seed`);

      const sig = `${r1.fill}|${r1.overlay}|${r1.sky}|${r1.ground}|${r1.flip ? 1 : 0}`;
      assert.ok(!globalKeys.has(sig), `duplicate global recipe at ${stage.key}: ${sig}`);
      globalKeys.add(sig);

      let bucket = byArea.get(stage.area);
      if (bucket == null) {
        bucket = { sky: new Set(), ground: new Set() };
        byArea.set(stage.area, bucket);
      }
      assert.ok(!bucket.sky.has(r1.sky), `duplicate sky motif ${r1.sky} in area ${stage.area} (${stage.key})`);
      assert.ok(!bucket.ground.has(r1.ground), `duplicate ground ${r1.ground} in area ${stage.area} (${stage.key})`);
      bucket.sky.add(r1.sky);
      bucket.ground.add(r1.ground);

      const svg = skySvgMarkup(stage.area, stage.key);
      assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
      assert.ok(svg.endsWith('</svg>'));
    }

    assert.equal(skyRecipeFor('tutorial-1').fill, 'blind-stripe');
    assert.equal(skyRecipeFor('tutorial-2').fill, 'arc-glow');
    assert.equal(skyRecipeFor('tutorial-2').overlay, 'sunburst');
    assert.equal(skyRecipeFor('tutorial-3').fill, 'soft-band');
    assert.equal(skyRecipeFor('tutorial-3').overlay, 'diag-beam');
  });

  it('keeps the seeded recipe for a known challenge pair', () => {
    assert.deepEqual(skyRecipeFor('4-random', 1), {
      fill: 'soft-band',
      overlay: 'none',
      sky: 'noctilucent',
      ground: 'sharp-peaks',
      flip: true,
    });
    assert.deepEqual(skyRecipeFor('6-daily', 20260417), {
      fill: 'arc-glow',
      overlay: 'none',
      sky: 'sun-halo',
      ground: 'city-skyline',
      flip: false,
    });
  });

  it('derives deterministic seed-linked recipes for challenge stages without double radio-waves', () => {
    const challengeStages = stageList.filter((stage) => stage.area === 'challenge');
    assert.equal(challengeStages.length, 4);

    // 同一 (stageKey, seed) の決定性と、シード未指定時の DEFAULT_SKY へのフォールバック
    for (const stage of challengeStages) {
      assert.deepEqual(skyRecipeFor(stage.key, 20260417), skyRecipeFor(stage.key, 20260417));
      assert.deepEqual(skyRecipeFor(stage.key), DEFAULT_SKY, `${stage.key} should fall back without a seed`);
      const fallbackSvg = skySvgMarkup(stage.area, stage.key);
      assert.ok(fallbackSvg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
      assert.ok(fallbackSvg.endsWith('</svg>'));
    }

    // 複数シード走査で二重電波弧回避・バリエーション・ステージ間差異を確認
    const seenZ1 = new Set();
    let diffZ1Z3 = 0;
    let diffZ2Z4 = 0;
    for (let i = 0; i < 1000; i++) {
      const seed = ((i + 1) * 2654435761) >>> 0;
      const z1 = skyRecipeFor('4-random', seed);
      const z2 = skyRecipeFor('4-daily', seed);
      const z3 = skyRecipeFor('6-random', seed);
      const z4 = skyRecipeFor('6-daily', seed);
      for (const r of [z1, z2, z3, z4]) {
        assert.ok(!(r.sky === 'radio-waves' && r.ground === 'abstract-tower'), `double radio-waves for seed ${seed}`);
      }
      seenZ1.add(`${z1.fill}|${z1.overlay}|${z1.sky}|${z1.ground}|${z1.flip}`);
      if (JSON.stringify(z1) !== JSON.stringify(z3)) diffZ1Z3++;
      if (JSON.stringify(z2) !== JSON.stringify(z4)) diffZ2Z4++;
    }
    assert.ok(seenZ1.size > 100);
    assert.ok(diffZ1Z3 > 950);
    assert.ok(diffZ2Z4 > 950);
  });

  it('extends contrail, aurora, meteor, and lighthouse beams to the viewport edges', () => {
    // 4-normal-2 (B1+) は図形オーバーレイを持たないため、負の x は上空の飛行機雲だけ
    const contrail = bounds(polygonVertices(skySvgMarkup('vanilla', '4-normal-2')).flat());
    assert.ok(contrail.minX < 0, 'contrail should start outside the left edge');

    // 6-knight-secret-rank-2 (I1) の path はオーロラのみ。2 本以上が画面の天地いっぱいに伸びる
    const curtains = pathVertices(skySvgMarkup('combination6', '6-knight-secret-rank-2')).filter((pts) => {
      const b = bounds(pts);
      return b.minY <= 0 && b.maxY >= SKY_VIEW_SIZE;
    });
    assert.ok(curtains.length >= 2, 'aurora curtains should span the full height');

    // 4-jigsaw-secret-3 (E4ex) の polygon は流星と電波塔のアンテナだけ。流星は左上の外から入る
    const meteor = bounds(polygonVertices(skySvgMarkup('combination', '4-jigsaw-secret-3')).flat());
    assert.ok(meteor.minX < 0 && meteor.minY < 0, 'meteor should start outside the top-left');

    // 4-noregion-2 (B3+) の灯台は左右の外端へ光が届き、2 本は光源の頂点を共有する
    const beams = polygonVertices(skySvgMarkup('vanilla', '4-noregion-2'));
    const toLeft = beams.find((pts) => pts.some(([x]) => x <= 0));
    const toRight = beams.find((pts) => pts.some(([x]) => x >= SKY_VIEW_SIZE));
    assert.ok(toLeft != null && toRight != null, 'lighthouse beams should reach both edges');
    const sharesLamp = toLeft.some(([x, y]) => toRight.some(([tx, ty]) => tx === x && ty === y));
    assert.ok(sharesLamp, 'the two beams should share the lamp vertex');
  });

  it('falls back to vanilla colors for an unknown area', () => {
    assert.equal(skySvgMarkup('unknown-area', '4-normal-1'), skySvgMarkup('vanilla', '4-normal-1'));
  });

  it('encodes SVG markup into a utf-8 data URL', () => {
    const url = skySvgDataUrl('tutorial', 'tutorial-1', 1);
    assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
    assert.equal(decodeURIComponent(url.slice('data:image/svg+xml;charset=utf-8,'.length)), skySvgMarkup('tutorial', 'tutorial-1', 1));
  });
});

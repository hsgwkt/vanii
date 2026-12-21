import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { themeFor } from '../shared/themes.js';
import { ringGradient, routeColors, transitionDirection } from './transition.js';

describe('画面遷移の同心円計算', () => {
  it('タイトル行きは指定エリア（省略時は はじまり）の空色を淡→濃で返す', () => {
    const fallback = routeColors({ screen: 'title', stage: '', seed: 0 });
    assert.deepEqual(fallback, [...themeFor('tutorial').sky].reverse());

    const latest = routeColors({ screen: 'title', stage: '', seed: 0 }, 'secret6');
    assert.deepEqual(latest, [...themeFor('secret6').sky].reverse());
  });

  it('プレイ行きはステージ所属エリアの空色を淡→濃で返す', () => {
    const colors = routeColors({ screen: 'play', stage: '4-color-diff-1', seed: 1 });
    assert.deepEqual(colors, [...themeFor('color').sky].reverse());
  });

  it('遷移方向はプレイ行きが in、タイトル戻りが out になる', () => {
    assert.equal(transitionDirection({ screen: 'play', stage: '4-color-diff-1', seed: 1 }), 'in');
    assert.equal(transitionDirection({ screen: 'title', stage: '', seed: 0 }), 'out');
  });

  it('中心から一番遠い頂点基準で色数に応じて等分し、最外周は四隅まで塗り切る', () => {
    const first = ringGradient(0, 5, '#aaa');
    const middle = ringGradient(2, 5, '#bbb');
    const last = ringGradient(4, 5, '#ccc');

    assert.match(
      first,
      /^radial-gradient\(circle farthest-corner at 50% 50%, #aaa 0 calc\(20% \+ 0\.5px\), transparent calc\(20% \+ 1px\)\)$/,
    );
    assert.match(
      middle,
      /transparent 0 calc\(40% - 1px\), #bbb calc\(40% - 0\.5px\) calc\(60% \+ 0\.5px\), transparent calc\(60% \+ 1px\)/,
    );
    assert.match(last, /transparent 0 calc\(80% - 1px\), #ccc calc\(80% - 0\.5px\)\)$/);
  });

  it('4色のエリアでも 25% 刻みで等分される', () => {
    const second = ringGradient(1, 4, '#abc');
    assert.match(second, /calc\(25% - 1px\), #abc calc\(25% - 0\.5px\) calc\(50% \+ 0\.5px\)/);
  });
});

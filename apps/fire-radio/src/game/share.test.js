import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decodeShare, encodeShare, formatShareText } from './share.js';
import { stageList } from './stages.js';

/**
 * @param {string} text
 * @returns {bigint}
 */
function parseBase36(text) {
  let value = 0n;
  for (const char of text) {
    const code = char.charCodeAt(0);
    const digit = code <= 57 ? code - 48 : code - 87;
    value = value * 36n + BigInt(digit);
  }
  return value;
}

describe('share token', () => {
  it('round-trips every stage and seed', () => {
    for (const stage of stageList) {
      for (const seed of [0, 1, 20261117, 0xffffffff]) {
        assert.deepEqual(decodeShare(encodeShare(stage.key, seed)), { stage: stage.key, seed });
      }
    }
  });

  it('gives every stage a different token', () => {
    const tokens = new Set(stageList.map((stage) => encodeShare(stage.key, 1)));
    assert.equal(tokens.size, stageList.length);
  });

  it('changes when the stage or seed changes', () => {
    assert.equal(encodeShare('tutorial-1', 1), '22j0px5g0vu2c');
    assert.notEqual(encodeShare('tutorial-1', 1), encodeShare('tutorial-2', 1));
    assert.notEqual(encodeShare('tutorial-1', 1), encodeShare('tutorial-1', 2));
    assert.notEqual(encodeShare('tutorial-1', 1), encodeShare('tutorial-1', 3));
  });

  it('produces a URL-safe base36 token', () => {
    const token = encodeShare('4-normal-3', 42);
    assert.match(token, /^[0-9a-z]+$/);
    assert.ok(token.length <= 13);
  });

  it('rejects a stage hash outside the catalog', () => {
    const seedCode = parseBase36(encodeShare('tutorial-1', 1)) & 0xffffffffn;
    const known = new Set(stageList.map((stage) => Number(parseBase36(encodeShare(stage.key, 1)) >> 32n)));
    let unknown = 0;
    while (known.has(unknown)) unknown++;
    const token = ((BigInt(unknown) << 32n) | seedCode).toString(36);
    assert.equal(decodeShare(token), null);
  });

  it('rejects malformed tokens', () => {
    assert.equal(decodeShare(''), null);
    assert.equal(decodeShare('!!!!'), null);
    assert.equal(decodeShare('A'), null);
    assert.equal(decodeShare('1-2'), null);
    assert.equal(decodeShare('1 2'), null);
    assert.equal(decodeShare('3w5e11264sgsg'), null);
    assert.equal(decodeShare('zzzzzzzzzzzzz'), null);
    assert.equal(decodeShare('zzzzzzzzzzzzzz'), null);
    assert.equal(decodeShare(` ${encodeShare('tutorial-1', 1)}`), null);
  });

  it('rejects an unknown stage', () => {
    assert.throws(() => encodeShare('tutorial-9', 1), /Unknown stage/);
  });
});

describe('formatShareText', () => {
  it('formats in-progress text', () => {
    assert.equal(formatShareText({ name: 'C3', subtitle: '色と色', cleared: false, time: null }), '#FIRERADIO C3 色と色 に挑戦中！');
  });

  it('formats cleared text without time when time is locked', () => {
    assert.equal(formatShareText({ name: 'A1', subtitle: 'はじめの', cleared: true, time: null }), '#FIRERADIO A1 はじめの をクリア！');
  });

  it('formats cleared text with time', () => {
    assert.equal(
      formatShareText({ name: 'C3', subtitle: '色と色', cleared: true, time: '01:24' }),
      '#FIRERADIO C3 色と色 をクリア！（01:24）',
    );
  });

  it('omits extra spaces when subtitle is empty', () => {
    assert.equal(formatShareText({ name: 'Z1', subtitle: '', cleared: false, time: null }), '#FIRERADIO Z1 に挑戦中！');
  });
});

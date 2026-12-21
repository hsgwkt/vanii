import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isApplePlatform } from './platform.js';

describe('isApplePlatform', () => {
  it('iPhone / iPad / iPod を Apple 系と判定する', () => {
    assert.equal(isApplePlatform({ platform: 'iPhone', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' }), true);
    assert.equal(isApplePlatform({ platform: 'iPad', userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)' }), true);
    assert.equal(isApplePlatform({ platform: '', userAgent: 'Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)' }), true);
  });

  it('macOS やデスクトップ UA の iPadOS を Apple 系と判定する', () => {
    assert.equal(isApplePlatform({ userAgentData: { platform: 'macOS' }, platform: 'MacIntel', userAgent: '' }), true);
    assert.equal(isApplePlatform({ platform: 'MacIntel', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }), true);
  });

  it('Windows / Android / Linux / 未定義は Apple 系ではない', () => {
    assert.equal(isApplePlatform({ userAgentData: { platform: 'Windows' }, platform: 'Win32', userAgent: 'Windows NT 10.0' }), false);
    assert.equal(isApplePlatform({ userAgentData: { platform: 'Android' }, platform: 'Linux armv81', userAgent: 'Android 15' }), false);
    assert.equal(isApplePlatform({ platform: 'Linux x86_64', userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' }), false);
    assert.equal(isApplePlatform(null), false);
  });
});

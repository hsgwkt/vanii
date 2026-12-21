import { effect } from 'elii';
import { activity } from 'app-state';
import soundSystem from 'sound';
import { settings } from './app/model.js';
import assets from './assets.js';

const seCh = soundSystem.createChannel();
const bgmCh = soundSystem.createChannel();

// 最初の入力イベント（解禁の試行）で解決する。オーバーレイの開始合図に使う
export const activated = soundSystem.activated;

/**
 * @param {import('sound').Channel} ch
 * @param {Parameters<typeof assets.get>[0]} path
 * @param {import('sound').SoundOptions} options
 */
function sound(ch, path, options = {}) {
  return ch.sound(assets.get(path).blob(), options);
}

export const se = {
  ch: seCh,
  click: sound(seCh, 'se/click.mp3', { baseVolume: 0.2 }),
  place: sound(seCh, 'se/place.mp3', { baseVolume: 1 }),
  start: sound(seCh, 'se/start.mp3', { baseVolume: 0.4 }),
  clear: sound(seCh, 'se/clear.mp3', { baseVolume: 0.3 }),
};

export const bgm = {
  ch: bgmCh,
  title: sound(bgmCh, 'bgm/title.mp3', { baseVolume: 0.2, loop: { start: 11.033696, end: 96.367029 } }),
  clear: sound(bgmCh, 'bgm/clear.mp3', { baseVolume: 0.2, loop: { start: 12.818481, end: 89.618481 } }),
};

// 設定の音量（0〜100）をチャンネルへ。解禁前でも値は保持される
effect(() => {
  const value = settings.get();
  seCh.volume(value.sound / 100);
  bgmCh.volume(value.bgm / 100);
});

// タブ非表示はマスターをミュート
activity.subscribe('visible', (visible) => soundSystem.setMuted(!visible));

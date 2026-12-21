# sound

Web Audio API ベースの薄い音声再生モジュールです。外部パッケージに依存しません。

## Install

```bash
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/sound
```

ソースは JavaScript のまま配ります（ビルドなし。型は JSDoc）。

## Quick start

```js
import audio from 'sound';

// 音量系統（チャンネル）と音源は AudioContext の生成前でも作れる
const bgm = audio.createChannel({ volume: 0.8 });
const se = audio.createChannel({ volume: 1.0 });

const title = bgm.sound(assets.get('bgm/title.mp3').blob(), {
  baseVolume: 0.7,
  loop: { start: 4.0, end: 64.0 },
});
const tap = se.sound(assets.get('se/tap.mp3').blob(), {
  minInterval: 0.05,
});

// 最初の入力イベントで AudioContext の生成と resume が自動で走る。init は不要
// それまでの play() は無視され、false を返す
button.addEventListener('click', () => {
  title.play(0, 1.0, 1.0); // baseVolume 0.7 に 1 秒かけてフェードイン
  tap.play(0.1, 0.8);
});

// 最初の入力イベントを受け付けた通知。音が鳴るか（running になるか）は待たない
audio.activated.then(() => {
  console.log('activated');
});

// 実際に音が鳴らせる状態（running）になった通知。ポリシー次第では解決しない
audio.ready.then(() => {
  console.log('audio is ready');
});

// 非アクティブ時はミュートする（ゲームの進行を止めるかはゲーム側で決める）
document.addEventListener('visibilitychange', () => {
  audio.setMuted(document.hidden);
});

// チャンネル内で再生中の音源を列挙して止める（delay, duration）
for (const s of bgm.playing()) {
  s.stop(0, 0.8);
}

// 系統の音量変更（value, delay, duration）
bgm.volume(0.5, 0, 0.2);
```

## API

| API                                        | 役割                                                                                                                                                  |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audio.activated`                          | 最初の入力イベントを受け付けたとき解決する `Promise<void>`。`running` になったかは待たない                                                            |
| `audio.ready`                              | 最初に `AudioContext` が `running` になったとき解決する `Promise<void>`（以後は解決済みのまま。ポリシー次第では解決しない）                           |
| `audio.createChannel(options?)`            | 音量系統を作る（`options`: `{ volume? }`）                                                                                                            |
| `audio.setMuted(muted)`                    | master をミュートする（`true` で 0、`false` で 1 へ 0.05 秒で。全チャンネルに効く）                                                                   |
| `channel.sound(source, options?)`          | 音源オブジェクトを作る（`source`: `Blob \| Promise<Blob>`、`options`: `{ baseVolume?, loop?, minInterval? }`）                                        |
| `channel.volume(value, delay?, duration?)` | 系統の音量を変更する（`delay` 秒後から `duration` 秒かけて）                                                                                          |
| `channel.playing()`                        | 系統内で再生中（待機中含む）の音源一覧を返す                                                                                                          |
| `sound.play(delay?, volume?, duration?)`   | 再生する（`volume` は `baseVolume` に掛ける倍率で既定 `1`、`duration` は開始からのフェードイン）。受理で `true`、無視で `false` の `Promise<boolean>` |
| `sound.volume(value, delay?, duration?)`   | 再生中の音量を変更する（`baseVolume` に掛ける倍率、`duration` の最小は `0.05` 秒）                                                                    |
| `sound.stop(delay?, duration?)`            | 停止する（`delay` 秒後から `duration` 秒かけてフェードアウト）                                                                                        |

default export はシステムのインスタンスで、`audio` はその例です。`channel` は `audio.createChannel()`、`sound` は `channel.sound()` の戻り値です。

音量は再生ごとで、`play()` の `volume`（既定 `1`）は `baseVolume` に掛ける倍率です。最終音量は `baseVolume × play()` の `volume` × チャンネル音量で、`play()` の `volume` は次の再生に引き継がれません。`play()` は `AudioContext` がまだ無い（最初の入力イベント前）なら無視され `false` を返します。一度 `running` になったあと `suspended` / `interrupted` に戻った場合は、次の入力イベントで自動的に `resume()` を試し、`play()` は次の `running` まで待ちます。渡された `source` オブジェクトをキーにデコード結果を `WeakMap` でキャッシュします。

## 音の解禁

ブラウザ・OS のポリシー次第で音を鳴らせるかは事前に分からないため、このパッケージは入力イベント（`pointerdown` / `pointerup` / `touchend` / `keydown` / `click`）を常設で拾い、ジェスチャ内で `AudioContext` の生成と `resume()` を行います。`init()` のような明示 API はありません。バックグラウンドや OS の割り込みから戻ったときも、次の入力イベントで `resume()` を試します。

`activated` は「最初の入力を受け付けた」ことだけを表し、音が実際に鳴るかは待ちません。起動演出のように「操作されたら進める」用途には `activated`、音に合わせたい用途には `ready` を使います。`ready` は環境によっては解決しないため、画面の進行を `ready` に依存させないでください。

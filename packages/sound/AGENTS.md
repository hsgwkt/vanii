# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。振る舞いの詳細な正はこのファイルと実装（`src/`）。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。

## 目的

- Web Audio API を使った薄い音声再生モジュール。依存ゼロ
- ブラウザ・OS のポリシーに左右される音の解禁（`AudioContext` の生成と `resume()`）も内包する
- npm レジストリ公開はしない。エントリは `sound`（`src/index.js` + `src/index.d.ts`）
- 実装の簡易さを優先。使わない機能は足さない

## やらないこと（現時点）

- npm レジストリへの公開
- 外部パッケージへの依存（`asset-pack` 等も import しない）
- オーディオシステム自体の AudioContext など Web Audio オブジェクトの公開（システムインスタンスは default export で出す）
- `init()` のような明示的な解禁 API や、解禁の可否を事前に判定する API（入力イベントから自動で行う。外に出すのは最初の入力 `activated` と最初の `running` `ready` だけ）
- `master` の音量調整（ミュートの on/off のみ持つ）やチャンネル一括操作メソッド（列挙 `playing()` で足りる間は足さない）

## レイアウト

```
src/index.js       # 公開エントリ（createSoundSystem() のインスタンスを default export）
src/index.d.ts     # default の型と公開型の再 export
src/sound.js       # 実装（createSoundSystem と既定インスタンスの生成）
src/types.d.ts     # AudioSource / Channel / Sound 等の型
src/sound.test.js  # モック AudioContext による単体テスト
package.json
```

`createSoundSystem` はテスト分離用の内部エクスポートであり、公開エントリには出さない。公開エントリ（`src/index.js`）は `createSoundSystem()` の既定インスタンスを default export し、`activated` / `ready` / `createChannel` / `setMuted` を公開する。モジュールのトップレベル以外の関数は `const` の関数変数にする。

## 公開 API と振る舞い

### アクティベーションと `activated` / `ready`

- `AudioContext` の生成と `resume()` は入力イベントのハンドラ内で行う。音を鳴らせるかはブラウザ・OS のポリシー次第で事前に分からないため、`init()` は持たない
- 拾うイベントは `pointerdown` / `pointerup` / `touchend` / `keydown` / `click`。`document`（テストでは注入した `EventTarget`）に `capture`・`passive` で常設する。`once` にはしない（停止からの復帰にも使う）
- `activated` は `Promise<void>` で、最初の入力イベントのハンドラで解決する一度きりの Promise。`AudioContext` の生成より先に解決するので、`running` にならない環境でも画面の進行を止めない
- 最初の入力イベントで `AudioContext` を作る。生成時点で `running` なら内部 `ready` を即解決し、そうでなければ `resume()` を呼び、解決を待たずに同じタスクで無音 1 サンプルを `start()`（`playSilent`）して呼び水にする（iOS Safari で `resume()` が再生開始まで解決しない挙動への対策）
- `ready` は `Promise<void>` で、最初に `running` になった時点で解決する一度きりの Promise。以後は解決済みのまま（停止しても解決し直さない）。ポリシー次第では解決しないため、画面の進行を依存させない
- 内部には再武装する `ready`（`play()` が待つ）がある。一度解決した後に `suspended` / `interrupted` へ戻ると、`onstatechange` で次の `running` を待つ新しい `ready` を作る（`readyPending` が false のときだけ。pending のものは作り直さない）。公開する `ready` は初期 Promise から値なしで派生させたもので、再武装の影響を受けない
- `AudioContext` がまだ無い（最初の入力イベント前）の `play()` は無視して `false` を返す（待たない）。生成後は `running` を待って再生する。再停止中の `play()` は復帰するまで待つ
- `onstatechange` は `unlock()` で 1 回だけ設定し、`running` での解決（`readyPending = false`）と、再停止での `ready` の作り直しを行う
- `closed` は扱わない（コンテキストを外に出さず、自分でも閉じないため到達しない）
- テスト用に `createSoundSystem({ now, target })` を受けられる（`now` は `minInterval` 用の現在時刻、`target` は `EventTarget`）

### `Channel` と `Sound`

- オーディオグラフは `[BufferSource] -> [soundGain] -> [channelGain] -> [masterGain] -> [destination]`
- `setMuted(muted)`：`masterGain` を `0`/`1` に `0.05` 秒で切り替える（全チャンネルに効く）。`AudioContext` 生成前は状態だけ保持し、`masterGain` の生成時に反映する
- 音量は再生ごと。`play()` の `volume`（既定 `1`）は `baseVolume` に掛ける倍率で、前回の再生や `volume()` の値を引き継がない
- 最終音量は `baseVolume × play()` の `volume` × チャンネル音量（再生中の `sound.volume()` は倍率を上書きする）
- `channel.volume(value, delay = 0, duration = 0)`、`sound.volume(value, delay = 0, duration = 0)`（`value` は `baseVolume` に掛ける倍率）は `linearRampToValueAtTime` で変化する（ノイズ対策として `duration` の最小値は `0.05` 秒）。`delay <= 0` は現在の実効値から、`delay > 0` は保持値から滑らかに遷移する。GainNode がまだ無い（再生前・未 `ready`）場合は値の保持もしない
- `play(delay = 0, volume = 1, duration = 0)`：`ready` とデコード完了後、`delay` 秒後に `baseVolume × volume` で開始する。`duration > 0` なら開始時刻から `duration` 秒かけて `0` から `baseVolume × volume` へフェードインする。受理されたら `true`、`AudioContext` 生成前や minInterval で無視された場合は `false`、デコード失敗は reject
- `stop(delay = 0, duration = 0)`：再生中なら `delay` 秒後から `duration` 秒かけて `0` へフェードアウトし、完了時刻に停止。待機中（再生開始前）または即時 `stop()` はキャンセル・同期的な `playing()` 解除を行う
- 同じ音源オブジェクトは重ねない。新しい `play()` が受理されたら前の再生／待機を止めて新しく鳴らす（待機中だった `play()` は `false` で解決する）
- `loop`（`boolean | { start?, end? }`、既定 `false`）：`true` なら全体、`{ start?, end? }` ならその範囲でループする
- `minInterval`（秒、既定 `0`）：指定値未満の連発は無視し（`play()` は `false`）、再生中の音も止めない
- `channel.playing()`：`play()` が受理されてから再生終了（`ended`）または即時 `stop()` までの音源配列を返す
- キャッシュ：渡された `source` オブジェクト（`Blob | Promise<Blob>`）をキーに `WeakMap` で `Promise<AudioBuffer>` を共有する

## 変更するとき

1. 振る舞いを変えたら対応する `*.test.js` を更新する
2. 対外向けの説明・API 概要を変えたら **`README.md`** を更新する
3. 詳細仕様・内部メモを変えたら **このファイルを更新する**
4. 大きな新機能は詳細未定なら **先に要件を質問確認してから着手**

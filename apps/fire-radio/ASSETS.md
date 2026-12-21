# ASSETS

画像・音源の置き場と読み込み方。アセットの入口は [`src/assets.js`](./src/assets.js)、音の再生は [`src/audio.js`](./src/audio.js)、全体構成は [`AGENTS.md`](./AGENTS.md)、残タスクは [`TODO.md`](./TODO.md)。

## 置き場

```
assets/
  images/   # 画像
  bgm/      # BGM
  se/       # 効果音
```

- キーは `assets/` からの相対パス（`images/photo.png`、`bgm/title.mp3`、`se/click.mp3`）。ファイル名は小文字ケバブケースにする
- ファイルを置けば登録作業なしで読み込める（一覧から自動で拾う）
- 画像は **PNG のみ** 寸法を entries に載せる（`.png` 以外は binary 扱いで寸法を持たない）
- 音は `.wav` / `.mp3` / `.ogg` を audio として扱う（duration などのメタは持たない）
- 空ディレクトリを保つため `.gitkeep` を置く。`.` で始まる名前は開発サーバーの一覧に載らないのでアセットにならない
- 再配布できる素材だけを置く（音源の選定は [`TODO.md`](./TODO.md)）

## 読み込み（開発）

- [`src/assets.js`](./src/assets.js) … `collectAssets` が `assets/` の一覧 HTML を再帰で辿り、Blob 付き entries から `createAssets` を作って default export する
- [`src/audio.js`](./src/audio.js) … `sound` のチャンネルと効果音（`se`）・BGM（`bgm`）、設定音量、ミュート、起動演出の合図にする `activated` を組み立てる

```js
import { se } from './audio.js';

se.click.play();
```

開発は一覧 HTML を返すルートの `npm run dev` が前提。Vite では一覧を読めない（比較用）。`assets.js` を import した時点で `assets/` 全体の取得が始まる。音の解禁は `sound` が入力イベントで自動的に行う。

## 公開用の生成物

公開 workflow はコピー前に `publish:prepare`（[`scripts/publish-prepare.mjs`](./scripts/publish-prepare.mjs)）を実行する。`buildAssets` が次を生成する。

- `src/assets.js` … `createAssets` 済みの本番用モジュール（開発用を上書き）
- `assets.bin` … pack（`src/assets.js` から見て `../assets.bin`）

Vite は本番用の `src/assets.js` をバンドルし、`new URL('../assets.bin', import.meta.url)` から pack を `dist/assets/` へハッシュ付きで書き出す。

- 素材の `assets/` は公開リポジトリへコピーしない
- `publish:prepare` は開発チェックアウトの `src/assets.js` を上書きするので、公開 workflow からだけ実行する

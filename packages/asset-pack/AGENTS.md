# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。振る舞いの詳細な正はこのファイルと実装（`src/`）。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。

## 目的

- HTML ゲーム向けの薄いアセット管理。`createAssets` 済みの assets モジュールを入口にし、blob（開発）／offset（pack）で分岐
- 開発では `collectAssets` がディレクトリ一覧の HTML を辿り、各ファイルを取得して Blob と画像寸法を持つ entries を作れる（offset なし）
- npm レジストリ公開はしない。ランタイムは `asset-pack`（`src/index.js` + `src/index.d.ts`。実装は `src/assets.js`）、ビルドは `asset-pack/build`（JavaScript + JSDoc）
- 実装の簡易さを優先。使わない機能は足さない

## やらないこと

- npm レジストリへの公開
- Vite plugin（必要になるまで。まずは `buildAssets` + npm script）
- ZIP や独自ヘッダ付き書庫（連結バイト列 + entries の offset のみ）
- 画像変換・アトラス・圧縮・CDN 戦略
- 音声の duration などフォーマット依存メタ（mp3/ogg のヘッダ解析は厚いので持たない。`kind: "audio"` のみ）
- 開発／本番で別 config ファイルを必須にすること
- 生成物に `assetsDir` などアプリ固有のパス設定を焼き込むこと（pack の相対 URL は生成物に含める）
- MIME を entries に焼くこと（拡張子から実行時に付ける。ビルド側の kind 判定と表は `kind.js` で共通化済み）
- サーバー固有の一覧 JSON（一覧は HTML の `<a href>` だけを契約にする）
- `collectAssets` に offset を付けること（開発は Blob）
- pack なしの `buildAssets`（開発の一覧は `collectAssets` が担当）
- assetsBase での直読み（開発は `collectAssets` の Blob、本番は pack）

## レイアウト

```
src/index.js      # createAssets / collectAssets の再 export
src/index.d.ts    # createAssets / collectAssets と公開型の再 export（BuildAssetsOptions は含めない）
src/assets.js     # createAssets（ランタイム）
src/collect.js    # collectAssets（一覧 HTML → entries。ブラウザ）
src/build.js      # buildAssets / formatAssetsModule（Node）
src/entry.js      # entryFromBytes（同期。build / collect 共有）
src/kind.js       # 拡張子 → kind（build / collect 共有）
src/types.d.ts    # エントリ、アセット、createAssets / buildAssets の型
src/meta.js       # PNG 寸法（DataView。Node / ブラウザ共用）
src/*.test.js
package.json
```

## 公開 API

| API                                    | 役割                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `createAssets(catalog)`                | `get(path)`。同期メタ + `blob`。`EntryToAsset` で kind を型付け。packPath は catalog から |
| `collectAssets(base)`                  | 一覧 HTML を辿り、各ファイルを取得して entries を返す（offset なし。Blob 付き。ブラウザ） |
| `buildAssets(options)`                 | `assetsBase` を走査し、pack を書き、`modulePath` に assets モジュールを書く               |
| `formatAssetsModule(entries, packUrl)` | `createAssets` を呼ぶ assets モジュールの文字列（default export）                         |
| `entryFromBuffer(path, buffer)`        | 1 ファイル分のエントリ生成（`Buffer` を `entryFromBytes` に渡す）                         |

### 設定の置き方（アプリ側）

- パス類はアプリの `assets.config.js` など 1 箇所に置く（パッケージはレイアウトを決めない）
- ビルド入力は `assetsBase`（アセット根のディレクトリ）
- pack のビルド出力はファイルパス。`buildAssets` の `packPath` は必須（開発の一覧は `collectAssets` が担当）
- 生成物の `packPath` は assets モジュールからの相対 URL を `new URL(..., import.meta.url)` で解決したもの。`createAssets` は catalog から読む
- 生成物は `createAssets` を呼ぶ assets モジュール。開発モジュールも `collectAssets` の entries を `createAssets` に渡して default export する（`packPath` なし）

### ランタイム

- `createAssets(catalog)`。`catalog` は `{ entries, packPath? }`
- エントリに `blob` があればそれを返す（開発の `collectAssets`）
- エントリに `offset` があるとき catalog の `packPath` 必須。pack は初回 fetch をキャッシュして slice
- `blob` も `offset` も無い entry は throw
- pack から切った Blob は拡張子から `type` を付ける（`.png` → `image/png`、`.wav` → `audio/wav`、`.mp3` → `audio/mpeg`、`.ogg` → `audio/ogg`、他 → `application/octet-stream`）
- メタは entries 由来のみ（実行時に Image/Audio で測らない）
- 未知パスや kind 不一致の実行時チェックはしない（生成 entries のキーと `EntryToAsset` に寄せる）

### 一覧からの収集（開発）

- ブラウザ専用。`fetch` + `DOMParser` でディレクトリ一覧の HTML を辿り、再帰的にファイルを集める
- 対象は base 配下・同一 origin・クエリ／ハッシュなしの `<a href>`。ディレクトリは末尾 `/`。`../` は base 外なので無視される
- 一覧の各ファイルを取得し、Blob を entries に載せる。画像は先頭の PNG ヘッダから寸法を読む。size はバイト数。offset は付けない
- 開発モジュールは `collectAssets` の entries を `createAssets` に渡して default export する（`packPath` なし）
- 一覧が読めない、または Content-Type が HTML でないときは throw
- `DOMParser` はグローバル。Node のテストは happy-dom を差す

### ビルド

- 走査は `glob('**/*.*')` の再帰。キーは `assetsBase` からの相対パスで `\` を `/` にする
- 拡張子: `.png` → image（寸法付き）、`.wav` `.mp3` `.ogg` → audio（`kind` + `size` のみ）、他 → binary
- `entryFromBuffer` は Buffer を `entryFromBytes` に渡す。build の entries に Blob は載せない
- メタが取れない image は throw
- `formatAssetsModule(entries, packUrl)` は `createAssets` を import し、`{ entries, packPath: new URL(packUrl, import.meta.url).href }` を渡して default export する文字列を書く。`packUrl` は `modulePath` のディレクトリから `packPath` への相対
- `packPath` は必須。常に pack を書き、entries は offset 付き。連結順は glob の走査順（順は安定させない）
- pack 書き込みは `createWriteStream` + `finished` で完了を待つ

## 変更するとき

1. 振る舞いを変えたら対応する `*.test.js` を更新する
2. 対外向けの説明・API 概要を変えたら **`README.md` を更新する**
3. 詳細仕様・内部メモを変えたら **このファイルを更新する**
4. 大きな新機能は詳細未定なら **先に要件を質問確認してから着手**

# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。振る舞いの詳細な正はこのファイルと実装（`src/server.js`）。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。

## 目的

- ディレクトリを静的ファイルとして配信する
- `index.html` が無いディレクトリの URL（末尾 `/`）は HTML の一覧を返す
- npm レジストリ公開はしない。コマンド名は `server`（`package.json` の `bin`、実体は `src/server.js`。import すると listen する。export はしない）
- 実装の簡易さを優先。使わない機能は足さない

## やらないこと

- npm レジストリへの公開
- 一覧の JSON / 独自メタデータ（HTML の `<a href>` だけを契約にする）
- POST などの書き込み
- テスト用のライブラリ化（listen はスクリプトの先頭で行う）

## レイアウト

```
src/server.js       # CLI。bin の `server`。読むと listen する
src/server.test.js  # 使用中ポートの繰り上げと一覧
package.json
```

## CLI

| 引数      | 既定        | 役割                                                |
| --------- | ----------- | --------------------------------------------------- |
| 位置引数  | `.`         | 配信ルート。1 つまで。`realpath` して使う           |
| `--host`  | `127.0.0.1` | bind                                                |
| `--port`  | `8080`      | 1〜65535 の整数。使用中なら次の番号                 |
| `--allow` | `**`        | 相対パスの glob。繰り返し可。どれかに一致が必要     |
| `--deny`  | なし        | 相対パスの glob。繰り返し可。どれかに一致したら拒否 |

glob はサーバへ渡す前にシェルが展開する。`npm run dev` もスクリプト内の引用符で `packages/**` と `apps/**` をそのまま渡す。

`parseArgs` は `strict: true`。

`--port` が使用中（`EADDRINUSE`）のときは 1 ずつ増やして再 bind する。65535 でも使えなければそのエラーで終了する。ログの URL は実際に bind したポート。

## 応答

- GET と HEAD のみ。他は 405（`Allow: GET, HEAD`）
- パスの decode に失敗、`/` で始まらない、`//` で始まる、は 400
- パスが空、または `/` で終わるときは `index.html` を返す。無ければそのディレクトリの一覧 HTML
- 一覧は `<!doctype html>` + `<a href>`。ファイルはそのまま、ディレクトリは末尾 `/`。href は URL エンコード、表示は HTML エスケープ、名前順
- 一覧の各エントリにも allow / deny を適用する（一覧自体は `index.html` のパスで判定）
- 一覧は `text/html; charset=utf-8`、`Cache-Control: no-store`。HEAD は本文なし
- `/dir`（末尾スラッシュ無し）は 404（301 しない）
- 配信ルートの外、allow 不一致、deny 一致、読めないファイルは 404
- 拡張子から Content-Type。未知は `application/octet-stream`
- `X-Content-Type-Options: nosniff`。HEAD は本文なし
- 処理中の例外は、ヘッダ前なら 500、送信後なら接続を切る

## 変更するとき

1. 対外向けの説明を変えたら **`README.md` を更新する**
2. 詳細仕様・内部メモを変えたら **このファイルを更新する**
3. 大きな新機能は詳細未定なら **先に要件を質問確認してから着手**

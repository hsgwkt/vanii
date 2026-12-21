# server

ディレクトリを静的ファイルとして配信する小さな HTTP サーバです。

## 使い方

リポジトリルートから（`index.html`、`packages/**`、`apps/**` だけ許可）:

```bash
npm run dev
```

直接起動するとき:

```bash
server [root] [--host 127.0.0.1] [--port 8080] [--allow glob] [--deny glob]
```

位置引数は配信ルートで、省略時はカレントディレクトリです。`--allow` と `--deny` は繰り返せます。既定の allow は `**` です。glob はシェルが展開するので、引用符で囲みます（`server . --allow 'apps/**'`）。指定したポートが使用中なら、空いている次の番号で待ち受け、ログの URL がそのポートです。

`index.html` が無いディレクトリの URL（末尾 `/`）は、そのディレクトリの HTML 一覧を返します。一覧は `<a href>` のファイルと末尾 `/` のディレクトリだけで、名前順、`--allow` / `--deny` でフィルタされます。`Content-Type` は `text/html; charset=utf-8`、`Cache-Control: no-store`、HEAD は本文なしです。`/dir`（末尾スラッシュ無し）は 404 のままです。

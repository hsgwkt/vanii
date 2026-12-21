# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。`elii` の仕様は [`../../packages/elii/AGENTS.md`](../../packages/elii/AGENTS.md)。

## 目的

- `elii` の検証足場（Todo）。公開対象
- 実装の簡易さを優先。デモ専用の抽象化は足さない

## レイアウト

```
index.html
vite.config.js    # エイリアスなし（workspaces で elii を解決）、base: './'、viteHtmlFlags、eliiSource（elii/vite。ビルド時に elii(import.meta.url) を相対パスへ置換）
package.json
src/
  main.js         # mount
  model.js        # state / actions
  App.js          # ページシェル
  global.css      # ページ全体の通常 CSS
  components/
    Composer.js / Toolbar.js / TodoList.js / TodoItem.js
```

`index.html` の Vite 向け印:

- `data-vite-remove` — `vite` 起動時に要素ごと削除（`npm run dev` 用の import map）
- `data-vite-unwrap` — `vite` 起動時にラッパーだけ外して中身を残す

コンポーネントは CamelCase。各 UI で `elii(import.meta.url)`。複数行の `html` はタグ直後で改行する（`\` エスケープは使わない）。

## 変更するとき

1. デモの使い方・起動方法を変えたら **`README.md`** を更新する
2. 構成・約束を変えたら **このファイル** を更新する

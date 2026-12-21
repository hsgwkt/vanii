# todo-demo

`elii` の検証用 Todo アプリです。

## 起動

リポジトリルートから（`npm run dev`。配信ルートはモノレポ直下で、開く URL は `/apps/todo-demo/`）:

```bash
npm run dev
```

Vite 経路と比較するとき:

```bash
npm run dev -w todo-demo
```

同じ `index.html` を使います。`npm run dev` は import map の絶対パスで `elii` / `signals` / `h-tag` を解決し、Vite は `data-vite-remove` の import map を外して workspaces で解決します。

## 構成

`src/` 配下。UI は `src/components/`。コンポーネントは CamelCase。各 UI で `elii(import.meta.url)` を使い、ページ全体のスタイルは通常の CSS（`src/global.css`）です。

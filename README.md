# vanii

バニラフロントエンドの工作集です。公開するアプリと、そこから切り出した小さなライブラリ・ツール群を置いています。

## アプリ（`apps/`）

| アプリ                            | 役割                 |
| --------------------------------- | -------------------- |
| [`fire-radio`](./apps/fire-radio) | FIRE RADIO           |
| [`todo-demo`](./apps/todo-demo)   | `elii` の検証用 Todo |

## ライブラリ（`packages/`）

| パッケージ                            | 役割                                           |
| ------------------------------------- | ---------------------------------------------- |
| [`elii`](./packages/elii)             | `html` / `css` / `each`（signals も再 export） |
| [`signals`](./packages/signals)       | シグナルコア                                   |
| [`h-tag`](./packages/h-tag)           | hyperscript のタグ化（`build.bind(h)`）        |
| [`asset-pack`](./packages/asset-pack) | ゲーム向けアセットカタログ／pack               |
| [`sound`](./packages/sound)           | Web Audio ベースの薄い音声再生                 |
| [`app-state`](./packages/app-state)   | ページ可視状態の監視                           |
| [`ts-strip`](./packages/ts-strip)     | TypeScript の型構文を行・列をずらさず取り除く  |
| [`server`](./packages/server)         | 静的ファイル配信                               |

## Install

```bash
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/elii
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/signals
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/h-tag
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/ts-strip
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/asset-pack
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/sound
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/app-state
```

各パッケージの使い方はそれぞれの `README.md` を見てください。

## ライセンス

[ISC](./LICENSE)

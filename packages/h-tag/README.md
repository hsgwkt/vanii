# h-tag

hyperscript（`h(type, props, …children)`）を HTML 風のタグ付きテンプレートにする薄いパーサです。DOM 非依存・ランタイム依存なし。

## Install

```bash
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/h-tag
```

ソースは JavaScript のまま配ります（ビルドなし。型は JSDoc）。

```js
import { build } from 'h-tag'

const html = build.bind(h)
const tree = html`<div class="x"><span>${child}</span></div>`
```

## API

|         |                                                         |
| ------- | ------------------------------------------------------- |
| `build` | `build.bind(h)` でタグ関数を作る。inside-out に畳み込む |

ルートはちょうど 1 つの結果が必要です。void は `<br />` のように明示します。

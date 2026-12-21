# app-state

ページの可視状態を監視する小さなモジュールです。利用側は `visibilitychange` や `focus` / `blur` を直接扱わず、購読するだけで済みます。依存はありません。

## Install

```bash
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/app-state
```

ソースは JavaScript のまま配ります（ビルドなし。型は JSDoc と `.d.ts`）。

## Quick start

```js
import { activity } from 'app-state';

// タブの可視状態（連続量）。登録時に現在値で 1 回、あとは変化したキーだけ
const off = activity.subscribe('visible', (visible) => {
  console.log(visible);
});
activity.get(); // { visible, focused, active }
off();
```

## API

| API                                 | 役割                                                                                                                 |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `activity.get()`                    | `{ visible, focused, active }` を返す                                                                                |
| `activity.subscribe(key, listener)` | `key` は `'visible' \| 'focused' \| 'active'`。登録時に現在値で 1 回、そのキーが変わったときだけ呼ぶ。解除関数を返す |

## 振る舞い

- `visible` … `document.visibilityState !== 'hidden'`
- `focused` … `document.hasFocus()`
- `active` … `visible && focused`
- 監視するイベントは `visibilitychange`、`focus` / `blur`、`pageshow` / `pagehide`。`pagehide` から `pageshow` の間（bfcache 含む）はすべて false になる
- DOM が無い環境では `{ visible: true, focused: true, active: true }`

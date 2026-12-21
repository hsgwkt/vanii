# signals

最小の signals 実装です。ランタイム依存はありません。DOM 非依存です。

## Install

```bash
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/signals
```

ソースは JavaScript のまま配ります（ビルドなし。型は JSDoc）。

```js
import { state, computed, effect, isSignal } from 'signals'
```

`elii` からも同じ API を再 export します。

## API

|                        |                                                                          |
| ---------------------- | ------------------------------------------------------------------------ |
| `state(initial)`       | 書き込み可能な Signal（`.get()` / `.set()`）                             |
| `computed(fn)`         | 導出 Signal（読取で再計算、書込は楽観的上書き）。getter 内の寿命も束ねる |
| `effect(fn, options?)` | 副作用。dispose 関数を返す。`{ immediate: true }` で初回のみ同期         |
| `scope(fn)`            | `fn` 互換のラッパ。呼び出しごとに `onCleanup` / 子 effect の寿命を束ねる |
| `cleanup(fn)`          | `scope` した関数の現行分を捨てる（未登録は no-op）                       |
| `onCleanup(fn)`        | 現在の scoped 実行に掃除を登録（実行時は untrack）                       |
| `untrack(fn)`          | 購読・依存を集めずに実行                                                 |
| `isSignal(value)`      | Signal 判定                                                              |

値の代入は直値のみです（`.set(value)`）。オブジェクトの中身の変更は追わないので、変更は新しい参照で `set` します（例: `user.set({ ...user.get(), name: 'b' })`）。

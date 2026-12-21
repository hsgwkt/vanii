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

|                        |                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `state(initial)`       | 書き込み可能な Signal（`.get()` / `.set()`）                                                      |
| `computed(fn)`         | 導出 Signal（読取で再計算、書込は楽観的上書き）。getter 内の寿命も束ねる                          |
| `effect(fn, options?)` | 副作用。dispose 関数を返す。`{ immediate: true }` で初回のみ同期。実行後に依存が 0 なら即 dispose |
| `scope(fn)`            | `fn` 互換のラッパ。呼び出しごとに `onCleanup` / 子 effect の寿命を束ねる                          |
| `cleanup(fn)`          | `scope` した関数の現行分を捨てる（未登録は no-op）                                                |
| `onCleanup(fn)`        | 現在の scoped 実行に掃除を登録（実行時は untrack）                                                |
| `untrack(fn)`          | 購読・依存を集めずに実行                                                                          |
| `isSignal(value)`      | Signal 判定                                                                                       |
| `toSignal(value)`      | 値でも Signal でも受け取り Signal に揃える。既に Signal ならそのまま                              |
| `toSignals(props)`     | props の各値を Signal にした新しいオブジェクトを返す（浅い）                                      |
| `toValue(value)`       | Signal なら値を取り出し、そうでなければそのまま返す                                               |

値の代入は直値のみです（`.set(value)`）。オブジェクトの中身の変更は追わないので、変更は新しい参照で `set` します（例: `user.set({ ...user.get(), name: 'b' })`）。

`toSignal` は Signal でない値を新しい `state` で包みます。`toSignals` はそれを各キーに適用した新しいオブジェクトを返します（入力を変更せず、ネストは変換しません）。型 `ToSignal` / `ToSignals` / `SignalProp` / `SignalProps` も export します。

`toValue` は Signal なら `.get()`、そうでなければそのまま返します。effect / computed の中で読むと依存を集めます。型 `ToValue` も export します。

`effect` は実行後に依存を 1 つも読んでいなければ即 dispose します。その回の `onCleanup` や子 effect もそこで片付きます。

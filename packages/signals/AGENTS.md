# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。振る舞いの詳細な正はこのファイルと実装（`src/`）。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。

## 目的

- DOM 非依存の最小 signals。ランタイム依存なし
- npm レジストリ公開はしない。エントリは `signals`（`src/index.js` + `src/index.d.ts`。実装は `src/signal.js` / `src/to-signal.js`）
- 実装の簡易さを優先。使わない機能は足さない

## やらないこと

- npm レジストリへの公開
- 深いリアクティブ / Proxy
- `state` の自動 dispose / ended 後 throw
- スケジューラの高度化（優先度、同期 flush API など）

## レイアウト

```
src/index.js        # 公開エントリ（signal.js / to-signal.js の再 export）
src/index.d.ts      # 関数と公開型の再 export
src/signal.js       # state / computed / effect / scope などの実装
src/to-signal.js    # toSignal / toSignals / toValue
src/types.d.ts      # Signal や toSignal 系の型（SignalConfig / SignalContext は内部）
src/index.test.js
src/to-signal.test.js
package.json
```

## 公開 API（詳細）

| API                    | 役割                                                                                                                                                            |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `state(initial)`       | `.get()` / `.set()`。任意で `equals`                                                                                                                            |
| `computed(fn)`         | `.get()`（読取で導出）/ `.set()`（楽観的上書き）。内部で `scope(fn)` し、生成時の ambient に `cleanup` を載せる                                                 |
| `effect(fn, options?)` | 副作用。内部で `scope` を持ち各実行で呼び直す。`{ immediate: true }` で初回のみ同期。実行後に依存が 0 なら即 dispose。dispose 関数を返す                        |
| `scope(fn)`            | `fn` と同じ呼び出し形（`this` / 引数 / 戻り値）のラッパ。各呼び出しで前回を掃除し、その間の `onCleanup` / 子 effect を束ねる。外側 ambient には自動では載らない |
| `cleanup(fn)`          | `scope` で包んだ関数の現行分を捨てる。未登録は no-op。二重呼び出しも no-op。自分の実行中の `cleanup(fn)` は非推奨（定義しない）                                 |
| `onCleanup(fn)`        | 現在の scoped 実行（effect / `scope(fn)` の呼び出し中、computed の再計算中）に掃除を登録。外は no-op。実行時は `untrack`                                        |
| `untrack(fn)`          | effect 購読も computed 依存も集めない                                                                                                                           |
| `isSignal(value)`      | Signal 判定（型ガード。`WeakSet`）                                                                                                                              |
| `toSignal(value)`      | 値または Signal を Signal に揃える。既に Signal なら同じものを返し、それ以外は `state(value)`                                                                   |
| `toSignals(props)`     | props の各値を `toSignal` した新しいオブジェクトを返す（浅い、入力を変更しない）                                                                                |
| `toValue(value)`       | Signal なら値を取り出し、そうでなければそのまま返す（effect / computed 内では依存を集める）                                                                     |
| `Signal`（型のみ）     | `{ get, set }`。値としては出さない。内部は `SignalContext` をクロージャで保持し、依存グラフは Context 同士で繋ぐ                                                |

参考モデルは signals（Preact 等）。命名は短く簡易さ優先。`elii` からも同じ API を再 export する。

### toSignal / toSignals / toValue

- `toSignal(value)` は `isSignal(value)` なら同じ Signal を返す。それ以外は新しい `state(value)` を作る（scope には載らない。`.set()` はその signal にだけ効く）
- `toSignals(props)` は `Object.entries(props)` の各値を `toSignal` した新しいオブジェクトを返す。入力を変更せず、ネストは変換しない
- `toValue(value)` は `isSignal(value)` なら `.get()`、そうでなければそのまま返す。effect / computed の中で読めば依存を集め、外ではその場の値を読むだけ
- キーが無い optional prop は結果にもキーが無い。明示的に `undefined` を渡した場合はキーがあるので `state(undefined)` になる
- 型 `ToValue<T> = T extends Signal<infer U> ? U : T` / `ToSignal<T>` / `ToSignals<T>` / `SignalProp<T>` / `SignalProps<T>` を公開する。`ToSignal<T> = Signal<ToValue<T>>` で Signal を 1 層だけ剥がす（`ToSignal<Signal<Input>>` は `Signal<Input>`）
- `ToSignals` は optional を保ち、`a?: string` は `a?: Signal<string | undefined>` になる。`SignalProp<T>` は `T | ToSignal<T>`
- `elii` からも関数と型を再 export する

### モデル

- `state` / `computed` は pull（世代カウンタ）。親子の sinks リンクは持たない
- `effect` だけが読取時に触った Signal へ push 購読する。state の `set` が effect を起こす
- 追跡は **値そのものだけ**。オブジェクトの子プロパティは追わない
- 子を mutation した場合は新しい参照で `set` する（`set({ ...get(), x })`）。通知専用の API は持たない
- 等価判定はデフォルト `Object.is`（`equals` で変更可）。同じなら代入は何もしない
- `.set()` は **直値のみ**（updater 関数なし）。値として関数を持てる

### computed

- 読取時に依存の世代を見て必要なら再計算しキャッシュ
- 値が `equals` で変わったときだけ世代を進める
- `computed.set(x)` は楽観的上書き。依存が変わると次の読取で導出値に戻る
- 循環依存は非対応
- getter 内の `onCleanup` / 子 `effect` は **その再計算回** に載る。再計算前に前回分を捨てる
- `computed(...)` 呼び出し時の ambient に `cleanup` を載せる（親と一緒に捨てたいとき）。載せたくないなら `scope` で切り離してから作る

### effect / scope / 寿命

- `effect` はデフォルトで作成時・依存更新時とも **microtask 遅延**。同期ターン内の複数更新は自然にまとまる → `batch` 不要
- `effect(fn, { immediate: true })` は **初回だけ同期実行**。以降の再実行は通常どおり microtask 遅延
- `effect` は内部で `scope` した関数を各実行で呼び直す。再実行前に前回が cleanup される
- `task` は `run()` 後に `deps.size === 0` ならその場で dispose する。依存のない effect は再実行されないので、親 scope が無くても終了する
- このとき登録済みの `onCleanup` と子 effect もその場で片付く。依存のない `effect` を親 scope の寿命にぶら下げる用途には使えない（`onCleanup` を直接使う）
- `immediate: true` で即 dispose した effect は、外側 scope に `dispose` を登録しない（`if (!ended) onCleanup(dispose)`）
- クリーンアップは `onCleanup` で登録（戻り値ではない）。**再実行の直前** と **effect dispose / `cleanup(fn)` 時** に呼ばれる。実行は `untrack` 下
- `effect` は dispose 関数を返す。外側の scoped 実行中に作った effect は、その scope の cleanup で破棄される
- **`state` は scope / effect に自動では載らない**。明示 dispose も無い
- `scope(fn)` は外側 ambient から独立。親と一緒に捨てるなら `onCleanup(() => cleanup(fn))`
- `cleanup` 後も同じ関数を再度呼び出せる（新しい実行として再開）。自分の scoped 実行中の `cleanup(fn)` は非推奨（定義しない）
- ambient は `activeScopeRun`（実行中の cleanups Set）。`activeComputing` / `activeTracking` と同様、現行コンテキストの印
- `track` は `activeTracking` を差し替えるとき `activeComputing` も切る
- `untrack` は effect 購読も computed 依存も集めない
- scoped 関数の台帳は `WeakMap`（関数 → その scope の `cleanup`。`cleanup(fn)` はそれを呼ぶだけ）

## 変更するとき

1. 振る舞いを変えたら対応する `*.test.js` を更新する
2. 対外向けの説明・API 概要を変えたら **`README.md` を更新する**
3. 詳細仕様・内部メモを変えたら **このファイルを更新する**
4. 大きな新機能は詳細未定なら **先に要件を質問確認してから着手**

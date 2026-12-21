# elii

DOM 向けの小さなリアクティブライブラリです。`signals` と lit 風の `html` / `css` で要素とモジュール単位のスタイルを作ります。ランタイム依存はありません（内部で `signals` / `h-tag` を使います）。

フレームワークではありません。`render` / `mount` もなく、作ったノードを自分で `append` します。

## Install

```bash
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/elii
```

公開 API は named export。default export は `elii(source)` です。signals API も再 export します。ソースは JavaScript のまま配ります（ビルドなし。型は JSDoc）。

```js
import elii, { state } from 'elii'
```

## Quick start

```js
import elii, { state } from 'elii'

const { html, css } = elii(import.meta.url)

css`
  .title {
    color: teal;
  }
`

const name = state('world')
document.body.append(html`<h1 class="title">Hello ${name}</h1>`)
name.set('elii')
```

`elii(source)` はファイル単位の class 名空間を作り、同じ変換を `html` / `css` / `className` に渡します。

## Vite でビルドする

Vite のビルドでは全モジュールが1つのチャンクにまとまり、`elii(import.meta.url)` が出力チャンクの URL を指します。そのままではファイルごとの class 名空間が同じハッシュになり衝突するため、`elii/vite` のプラグインで `elii(import.meta.url)` を Vite のルート相対のソースパスへ置き換えます。

```js
import { defineConfig } from 'vite';
import { eliiSource } from 'elii/vite';

export default defineConfig({
  plugins: [eliiSource()],
});
```

## コンポーネント

コンポーネントは、引数を受けて要素を返す関数です。top-level は初期化に使い、signal の `get()` は `untrack` で読みます。表示の更新は html の穴と `computed` に任せます。`computed` の中でコンポーネントを呼ぶときは `untrack` で包みます。

インスタンスの signal は、それを使う最も浅い親で作ります。子へは引数で渡し、操作は関数で渡します。global に置くのは、画面をまたぐもの、離れた箇所から触るもの、`history.state` や `localStorage` と結びつくものだけです。

後から変えたい prop は Signal で渡します。コンポーネント側が生値も受け取れるようにするなら、`toSignal` / `toSignals` で Signal に揃えます（既に Signal ならそのまま使われます）。

## API

### signals

`signals` の再 export です。詳細は [`signals` の README](../signals/README.md)。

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
| `toSignal(value)`      | 値でも Signal でも受け取り Signal に揃える。既に Signal ならそのまま     |
| `toSignals(props)`     | props の各値を Signal にした新しいオブジェクトを返す（浅い）             |
| `toValue(value)`       | Signal なら値を取り出し、そうでなければそのまま返す                      |

`toSignal` / `toSignals` / `toValue` と型 `ToSignal` / `ToSignals` / `SignalProp` / `SignalProps` / `ToValue` は `signals` の再 export です。`toSignal` は生値を新しい `state` にし、既存の Signal はそのまま使われます。`toValue` は Signal なら `.get()`、それ以外はそのまま返します。

### storage / history state

|                                                |                                                 |
| ---------------------------------------------- | ----------------------------------------------- |
| `localStorageSignal(key, initial, options?)`   | `localStorage` 同期（オブジェクト / JSON）      |
| `sessionStorageSignal(key, initial, options?)` | `sessionStorage` 同期                           |
| `historyStateSignal(initial, options?)`        | `history.state` 同期（`push` / `replace` 付き） |

値はプレーンオブジェクト限定です。読み出しは `initial` のクローンに保存内容を載せます。History の `.set()` はメモリ上の楽観的上書きで、履歴操作は `push` / `replace` です。

### each

```js
html`<ul>
  ${each(
    items,
    (item) => item.id,
    (item, index) => html`<li>${computed(() => item.get().name)}</li>`,
  )}
</ul>`
```

|                        |                                 |
| ---------------------- | ------------------------------- |
| `each(list, map)`      | keyed map。`Signal<R[]>` を返す |
| `each(list, key, map)` | key 関数付き（重複は throw）    |

`map` の `item` / `index` は Signal です。行の DOM は一度だけ作り、表示の更新は穴の `computed` に任せる使い方がおすすめです。

### html / css / elii

|                                 |                                                            |
| ------------------------------- | ---------------------------------------------------------- |
| `html` / `createHtml(options?)` | 要素を 1 つ返すタグ関数。SVGにも対応。                     |
| `css` / `createCss(options?)`   | `<style>` を `document.head` に追加して返す                |
| `elii(source)`                  | `{ html, css, className }`（class 名をファイル単位で隔離） |

- `html` のルートは常に要素がちょうど 1 つです。
- 一部のSVGタグ（`a` / `script` / `style` / `title`）はHTMLタグとして扱います。
- `onclick=${fn}` / `onclick=${{ handler: fn, options: { passive: false } }}` → イベント（`options` は `addEventListener` の第3引数）
- `ref=${el => ...}` → 生成時に一度呼ぶ
- `class` → string・辞書・配列。辞書の値や配列要素には Signal も使えます（例: `class=${{ active: isActive }}`）
- `style` → string・辞書
- `className(name)` → その名空間で変換した class 名を返す。変換済みの名前は別の `elii` インスタンスでも二重変換しない
- それ以外 → プロパティまたは属性

`${signal}` の穴だけが更新されます。`${signal.get()}` のように直値を渡すと追跡しません。`class` の辞書値・配列要素に埋め込んだ Signal も、その class 属性の更新として追跡されます。

# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。振る舞いの詳細な正はこのファイルと実装（`src/`）。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。signals の詳細は [`../signals/AGENTS.md`](../signals/AGENTS.md)、h-tag は [`../h-tag/AGENTS.md`](../h-tag/AGENTS.md)。

## 目的

- DOM 向けの最小 `html` / `css` / `each`。default `elii(source)` で class 名空間。`signals` と `h-tag` に依存
- npm レジストリ公開はしない。エントリは `elii`（`src/index.js` + `src/index.d.ts`。default 関数は `src/elii.js`）と、ビルド補助の `elii/vite`（`src/vite.js`）
- 実装の簡易さを優先。使わない機能は足さない
- モノレポ上は **web アプリ向け代表パッケージ**（造語ブランドはここに留める）。分割の基準はルート [`AGENTS.md`](../../AGENTS.md) の「パッケージの位置付け」

## やらないこと

- npm レジストリへの公開
- `render` / `mount`、トップレベル multi-root / `DocumentFragment` 返却
- バインディング記号、動的タグ名、属性スプレッド、SSR、keyed リスト差分

## レイアウト

```
src/index.js        # 公開エントリ（named + default の再 export。signals も再 export）
src/index.d.ts      # 関数と公開型の再 export
src/elii.js         # default elii(source)
src/types.d.ts      # HistoryStateSignal（実行しない型）
src/each.js         # each(list, key?, map)
src/storage-signal.js # localStorage / sessionStorage / history.state 用 Signal
src/html.js         # html`…` / createHtml（h-tag を利用）
src/utils.js        # 内部ユーティリティ（shortHash など）
src/css.js          # css`…` / createCss
src/vite.js         # Vite ビルド用プラグイン eliiSource()
src/*.test.js
package.json
```

記述例の default import は `import elii, { state } from 'elii'`。

## Vite プラグイン（`elii/vite`）

- `eliiSource()` は Vite のビルド時だけ、`elii(import.meta.url)` を Vite の root 相対のソースパス（例: `elii("src/app/App.js")`）へ置換する
- Vite のバンドル後は `import.meta.url` が出力チャンクの URL になり、全モジュールで class 名のハッシュが同じになるための対策
- 置換対象はリテラルな `elii(import.meta.url)` だけ。Worker や asset の `new URL(..., import.meta.url)` は触らない
- root は `config.root`。クエリ付き id は `?` 以降を落とし、パス区切りは `/` に統一する
- dev では動かさない（`apply: 'build'`）。テストは `src/vite.test.js`

## コンポーネントの作り（推奨）

ライブラリは強制しない。コンポーネントは、引数を受けて要素を返す関数。`each` の行も同じ（行の DOM は一度作り、更新は穴の `computed` に任せる）。

### top-level

- 関数の top-level は初期化だけを行い、リアクティブな再実行を持たない。再実行が要る部分は `computed` / `effect` / html の穴の中に書く
- top-level で signal を `get()` する場合は `untrack` で読む。受け取った signal 引数も同じ
- 初期値は一度読んで定数にする。インスタンスの寿命のあいだ変わらないものを signal にしない
- `computed` の中でコンポーネントを呼ぶときは `untrack` で包む。依存の更新で関数全体が再実行されると、中で作った state と DOM が作り直される

### state の置き場所

- インスタンス単位の signal は、それを使う最も浅い共通の親の top-level で作る
- 兄弟が共有する派生値は親で 1 つ作り、子へ渡す。1 つのコンポーネントだけが使うものは、そのコンポーネントで作る
- コンポーネント内の `effect` や html の穴の購読は、呼び出し元の scoped 実行（`computed` の再計算、`effect`）と一緒に破棄される。`state` 自体に破棄はなく、画面を捨てるときはコンポーネントを呼んだ `computed` を再実行して作り直す

### 引数と global

- 親から子へは引数で渡す。操作は関数で渡す
- 後から変わる prop は Signal で渡す。コンポーネント側が生値も受けるなら `toSignal(value)` / `toSignals(props)` で Signal に揃える（既に Signal ならそのまま）
- global に置くのは、次のどれかに当てはまるものだけ。画面をまたぐ、または寿命が画面より長い。離れた複数のコンポーネントから触られ、引数で運ぶと中継が増えるだけになる。外部システムと結びつく（`history.state`、`localStorage`）
- 迷ったら次で決める。「その画面に入り直したら捨てたいか」（捨てたいならコンポーネント）。「引数で運ぶと中継するだけの層が増えるか」（増えるなら global）

### 遷移と書き込み

- 状態遷移は純関数にして、コンポーネントには signal の配線だけを書く。変わらない遷移は同じ値を返し、`set` 側で何も起きないようにする
- 共有 signal への書き込みは `untrack` か `effect` の中で行う。`computed` の評価中に書くと、その評価の依存に巻き込まれる。画面を捨てるときの後始末は `onCleanup`

## 公開 API（詳細）

### signals

`signals` の再 export（`toSignal` / `toSignals` / `toValue` と型 `ToSignal` / `ToSignals` / `SignalProp` / `SignalProps` / `ToValue` を含む）。仕様は [`../signals/AGENTS.md`](../signals/AGENTS.md)。

### storage / history state

| API                                            | 役割                                                       |
| ---------------------------------------------- | ---------------------------------------------------------- |
| `localStorageSignal(key, initial, options?)`   | `localStorage` と同期する書き込み可能 Signal               |
| `sessionStorageSignal(key, initial, options?)` | `sessionStorage` と同期する書き込み可能 Signal             |
| `historyStateSignal(initial, options?)`        | `history.state` と同期する Signal。`push` / `replace` 付き |

- 値は **プレーンオブジェクト限定**（JSON）。`options` は `SignalOptions`（`equals?`）と同じ
- 読み出しは常に `initial` の `structuredClone` に、保存／`history.state` の列挙プロパティを `Object.assign`（`isPlainObject` のときだけ）
- 欠損・ JSON 不正・非プレーンオブジェクト → クローンした `initial` のみ
- 永続化は内部 `effect`（作成時・更新時とも microtask）。代入で effect が走れば現在値も書く
- タブ間 `storage` イベント追従はしない。永続化 effect の寿命は通常の `effect` と同じ（scoped 内で作ると親と一緒に破棄）
- `historyStateSignal` は内部 `state`。`.set()` はメモリ上の楽観的上書き（history は触らない）。履歴への反映は `push` / `replace`（渡した値を signal にも載せる。URL は変えない）
- 作成時に `history.state` が空でも `replaceState` で埋めない。`popstate` のときは上記マージで signal を入れ直す（リスナーは外さない）

### each

| API                    | 役割                                        |
| ---------------------- | ------------------------------------------- |
| `each(list, map)`      | リストを keyed に map。`Signal<R[]>` を返す |
| `each(list, key, map)` | key 関数付き。重複 key は throw             |

- `map(item, index)` の `item` / `index` は `Signal`
- 各行は `scope(() => computed(() => map(...)))` で作る。行 `computed` の寿命を list 再計算から切り離し、`cleanup(row)` で捨てる
- 公開値は行 computed の `.get()` を並べた `R[]`。同じ key の `R` は再利用される
- `map` が `item` / `index` を読めば行 computed が再実行され、そのとき前回の `onCleanup` / 子 effect を捨ててからやり直す
- **推奨:** 行の DOM などは一度だけ作り、更新は穴用の `computed` / Signal に任せる（`map` 本体で `.get()` を読まない）
- key 省略時: non-null object → `item`、それ以外 → `index`。key 算出は `untrack`。他 Signal を読まない想定
- 消えた key は `cleanup(row)` のうえ cache から外す。`each` 呼び出し時の `onCleanup` で全行 cleanup + cache 破棄

### html / css / elii

| API                    | 役割                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------- |
| `createHtml(options?)` | タグ関数を作る（`transformClass` 可）                                               |
| `html`                 | `createHtml()` の省略形（変換無し）                                                 |
| `createCss(options?)`  | タグ関数を作る。`transformClass` があれば `.class` を変換してから注入               |
| `css`                  | `createCss()` の省略形（変換無し）                                                  |
| `elii(source)`         | default。`source`（`import.meta.url` 等）→ `shortHash` → `{ html, css, className }` |

マウント用の `render` は置かない。呼び出し側が `append` 等する。

#### elii（default）

**`transformClass` のみ。** `shortHash(source)` で接尾辞を作り、同じ変換関数を `html` / `css` に渡し、単体変換関数 `className` としても返す。通常は `elii(import.meta.url)`。変換済みのクラス名はモジュール共通の `Set` に保持し、既に変換済みの名前が渡された場合は別の `elii` インスタンスでも二重変換せずそのまま返す。入れ子で別ファクトリーのノードを差し込んだ場合、外側の変換は内側ノードへ再適用しない。

#### css / transformClass

- 実行すると `<style>` を作り **`document.head` に追加**し、その要素を返す
- CSS: `.([A-Za-z_][\w-]*)` を関数で置換（`.5rem`、コメント `/* … */`、文字列リテラル `"…" / '…'`、`url(…)` 内は対象外）
- `:global(.name)` → `.name`（変換しない・unwrap）。これ以外の global 記法は無し
- HTML: 静的 `class="…"` と動的 `class=`（string / 配列 / 辞書）をトークン化して同じ関数で `map`
- 補間値は文字列化。`null` / `undefined` は空文字。reactive 自動購読は無し

#### html の戻り値

- **常にルートはちょうど 1 つの `HTMLElement | SVGElement`**（`Text` / Fragment は返さない）
- テキストのみやルート 0 / 2 以上 → throw
- 複数ノードは子穴の配列で渡す。トップレベル multi-root は無し
- ルート直下の reactive だけ（`` html`${view}` ``）は不可。要素で包む
- reactive な子穴は更新用コメント sentinel を残すことがある（静的穴の sentinel は除去）
- タグ名までの返却型推論は行わない。必要ならキャスト
- SVG 名前空間にするのは、小文字の SVG 専用タグ（`a` / `script` / `style` / `title` は HTML）と、`/.[A-Z]/` に合うタグ（`linearGradient` など）。それ以外は `createElement`。HTML 文書ではタグ名を小文字化するので、`Div` は `div` になる。大文字が続く `DIV` は SVG の `DIV` になる

#### バインディング

記号プレフィックス（`?` / `.` / `@`）は無し。属性値は最終的にすべて `bindAttr` へ。

| 表記                           | 値                                            |
| ------------------------------ | --------------------------------------------- |
| `name=${value}`（unquoted 穴） | 生値（parts が単体）                          |
| `name="…"`（quoted）           | parts が単体ならそのまま、複数なら `join('')` |
| `name`（値なし）               | `true`                                        |

1. **`on…`** → イベント（`onclick` → `click`）。値は関数、または `{ handler, options? }`（`options` は `addEventListener` の第3引数と同じ `capture` / `passive` / `once` など）。listener は要素側の台帳（WeakMap）に handler と options を保持して差し替え、`removeEventListener` にも前回と同じ options を渡す。`onCleanup` では外さない
2. **`ref`** → 関数なら生成時に `untrack(() => fn(el))`。接続/切断では呼ばない。属性にはしない
3. **`class`** → string / `Record<string, boolean>` / 配列 / null。object の各値と配列要素には Signal も使える（`{ active: isActive }` / `['base', extraSignal]`）
4. **`style`** → string / 辞書 / null。キーが `el.style` にあればプロパティ代入（`fontSize`）、なければ `setProperty`（`font-size`、`--gap`）
5. **`HTMLElement` かつ `name in el`** → プロパティ代入（`value` / `checked` は現在値）
6. **それ以外** → 属性（名前は書いたまま。null/undefined 削除、boolean は toggle）。HTML 要素では属性名が小文字化される。SVG は書いた綴りのまま `setAttribute`

子 / テキスト `${value}`:

- `Node` / 入れ子の html 結果 / 配列 OK。配列内の `null` も飛ばし、後続の挿入位置は保つ
- `null` / `undefined` → 何も挿入しない
- `false` などそれ以外 → **文字列化**

#### リアクティブ（html）

属性は Signal かどうかにかかわらず `effect(() => setAttr(el, name, toValue(value), transformClass), { immediate: true })` で束ねる。値や `class` の object 値・配列要素に埋め込んだ Signal は effect が読み、依存が 0 なら即 dispose される。子穴は `isSignal(part)` なら **その穴だけ** effect で更新する。全体の作り直しはしない。`${name.get()}` のように直値を渡した場合は追跡しない。購読の寿命は `effect` と同じ（作られた scoped 実行 / computed 再計算に載る）。

#### やらないこと（html）

- `render` / `mount`
- トップレベル multi-root / `DocumentFragment` 返却
- バインディング記号、動的タグ名、属性スプレッド、SSR、keyed リスト差分

## 実装メモ（内部）

- html パースは `h-tag` の `build.bind(h)`。`template.innerHTML` / `cloneNode` は使わない
- 属性バインドは `bind` を使わず全属性を `effect` で包む（`toValue(value)` → `setAttr`）。静的な属性は依存 0 の effect が即 dispose される
- void は `<name … />` の明示形式が必須
- 属性の複数 parts join は文字列化のみ（reactive 追跡しない）。単一引用符属性は非対応
- `utils`（`shortHash` 含む）は公開エントリに出さない（テストや内部から直接 import）
- `h-tag` は内部利用。signals API は再 export する

## 変更するとき

1. 振る舞いを変えたら対応する `*.test.js` を更新する
2. 対外向けの説明・API 概要を変えたら **`README.md` を更新する**
3. 詳細仕様・内部メモを変えたら **このファイルを更新する**
4. 大きな新機能は詳細未定なら **先に要件を質問確認してから着手**

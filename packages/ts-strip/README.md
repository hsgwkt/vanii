# ts-strip

TypeScript から型構文だけを取り除き、素の JavaScript にする小さな変換器です。
汎用パーサは持たず、正規表現で処理します。

変換で**行も列もずらさない**（取り除いた型は同じ長さの空白に置き換える）ため、ソースマップなしでもスタックトレースやブレークポイントの行番号がソースと一致します。Service Worker 内など、軽量な実行時変換向きです。

## Install

```bash
npm install git+https://github.com/hsgwkt/vanii.git#path:packages/ts-strip
```

## Usage

```js
import { strip } from 'ts-strip';

const js = strip(tsSource);
```

Service Worker 向けに、`.ts` リクエストを strip して返すヘルパもあります。

```js
import { adaptTsRequest } from 'ts-strip/sw-util';

self.addEventListener('fetch', (event) => {
  const response = adaptTsRequest(event.request);
  if (response) event.respondWith(response);
});
```

## Prettier 設定

この変換器は、次の整形結果を前提に正規表現を組んでいます。
整形を外れた入力の動作は考慮されません。

```json
{
  "useTabs": false,
  "semi": true,
  "arrowParens": "always"
}
```

- `useTabs: false` — `type` / `interface` の閉じ `}` を、開始行と同じスペースインデントで特定する
- `semi: true` — 文末が行内で確定する
- `arrowParens: "always"` — 引数を常に `( )` で囲む
- 比較はスペース付き（`a < b`）、ジェネリクスは密着（`Foo<T>`）。複数行に折ったジェネリクスの閉じ `>` 前インデントは可

テンプレートリテラル内の HTML タグは残し、`${…}` 内の型だけ取り除きます。

## TypeScript 設定

`tsconfig` で次を必須にしてください。実行時に残る構文は TypeScript 側で弾かれます。

```json
{
  "compilerOptions": {
    "erasableSyntaxOnly": true
  }
}
```

## 禁止事項

- 値と型の混在 import `import { X, type Y }` — import 文を分ける
- 配列分割の型注釈 `[...]: T`（`{ [k]: v }` と区別できない）
- クラスのフィールド注釈・修飾子（未対応）

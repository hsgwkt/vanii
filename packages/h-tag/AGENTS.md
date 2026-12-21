# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。振る舞いの詳細な正はこのファイルと実装（`src/`）。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。

## 目的

- tagged template → `h(type, props, …children)` の畳み込み。DOM / バインディングは持たない
- npm レジストリ公開はしない。エントリは `h-tag`（`src/index.js` + `src/index.d.ts`。実装は `src/build.js`）
- 実装の簡易さを優先。使わない機能は足さない

## やらないこと

- npm レジストリへの公開
- DOM 生成、`template.innerHTML` / `cloneNode`
- 動的タグ名、属性スプレッド、SSR、reactive 追跡
- 単一引用符属性
- テンプレート骨格のキャッシュ

## レイアウト

```
src/index.js        # build の再 export
src/index.d.ts      # build と H / Build の再 export
src/build.js        # 実装
src/types.d.ts      # H / Build
src/index.test.js
package.json
```

## 公開 API（詳細）

| API     | 役割                                                             |
| ------- | ---------------------------------------------------------------- |
| `build` | `Build`。`build.bind(h)` でタグ関数を返す。inside-out に畳み込む |
| `H<T>`  | `(type, props, …children) => T`                                  |
| `Build` | `bind` を持つインターフェース                                    |

### 振る舞い

- 骨格は tagged template の静的部分。穴はプレースホルダに置換してからパース
- HTML コメントは除去
- 属性: `name=${v}`（unquoted）は生値、`name="…"`（quoted）は parts が単体ならそのまま・複数なら `join('')`、値なしは `true`
- 子穴の値はフィルタしない（`null` / `false` もそのまま `h` に渡す）
- ルートはちょうど 1 つの `h` 結果。テキストのみ・空・multi-root・値だけのルートは throw
- void は `<name … />` の明示形式が必須

## 変更するとき

1. 振る舞いを変えたら対応する `*.test.js` を更新する
2. 対外向けの説明・API 概要を変えたら **`README.md` を更新する**
3. 詳細仕様・内部メモを変えたら **このファイルを更新する**
4. 大きな新機能は詳細未定なら **先に要件を質問確認してから着手**

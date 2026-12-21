# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。振る舞いの詳細な正はこのファイルと実装。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。

## 目的

- TypeScript から型構文だけを取り除き、行・列をずらさない JS にする
- 汎用パーサ / AST は持たない。正規表現とプレースホルダ退避
- エントリは `ts-strip`（`src/index.js` + `src/index.d.ts`、JS のまま）
- 実装の簡易さを優先。使わない機能は足さない

## やらないこと

- 汎用パーサ / AST
- ソースマップ生成
- 禁止事項に挙げた構文のサポート拡大（必要になるまで）

## レイアウト

```
src/index.js        # 本体（export function strip）
src/index.d.ts      # 公開型
src/index.test.js
src/sw-util.js      # Service Worker 向け（adaptTsRequest）
package.json
```

## 公開 API

| API                       | 役割                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `strip(code)`             | 型構文を同長の空白に置換した文字列を返す。行の増減はしない                                  |
| `adaptTsRequest(request)` | `ts-strip/sw-util`。`.ts` リクエストを strip した JS レスポンスにする（非 `.ts` は `null`） |

## 処理順序

退避は共通の `stash(code, re, token, stashed)`。スタックは 1 本。

1. **STASH** — `STASH`（エスケープ・文字列・`>=` 系）を `TOKEN_STASH`、`STASH_ARROW`（`=>`）を `TOKEN_ARROW` へ
2. **TEMPLATE** — `stashTemplates`。静的部分と `` ` `` を `TOKEN_STASH` へ（専用トークンは持たない）
   - `${` は先頭から順に切り、`{…}` は深さで取って**生のまま残す**（後段の括弧処理用）
   - 穴の中のネストテンプレは、残った `` ` `` を次周回で拾う
   - 静的 HTML の `</…>` を正規表現と誤認しないための先行退避（消すのではなく守る）
3. **COMMENTS** — `STASH_COMMENTS` を `TOKEN_STASH` へ（消さず残す）
   - REGEX より前。`/* … / … */` 末尾を正規表現と誤認しないため
   - テンプレより後（静的部分内の `/*` `//` をコメント扱いしない）
4. **REGEX** — `STASH_REGEX` を `TOKEN_STASH` へ（初期 STASH とは別タイミング）
   - `/*` / `//` 開始は除外。テンプレ・コメント済みのあと
   - 後段の `!` や rewrite の `as` から本体を守る。除算への誤ヒットは復元で戻る
5. **ERASE** — 型構文を `fillSpace`  
   `import type` / `export type {…|*}` / `type` / `interface` / オーバーロード / `x!`
   - `x!` は REGEX より後必須（`/x!/` を壊す）。型宣言行は前後どちらでもよいが ERASE に同梱
6. **BRACKET** — 同種ネストだけ禁じてヒットし、中身を再帰退避。括弧種ごとに別トークン
   - `()` / `{}` / `[]` / `<>` — 同種の入れ子が無いときだけマッチ。中身は再帰
   - `<>` — `<` 直後スペースなし（比較除外）。`>` 直前スペースは可（複数行ジェネリクス）
   - テンプレ静的 HTML は STASH 済み。穴の `{…}` だけが `{}` として来る
7. **ROOT** — 残り全体を `TOKEN_ROOT` で退避
8. **rewrite** — スタックを前から（最内→外→ROOT）。`STRUCTURAL`（括弧類と ROOT）だけ対象
   - `<>` — 直前文脈でジェネリクスなら空白化（静的 HTML は STASH 済みでここには来ない）
   - `()` — 引数注釈 / this / 分割後の `: T` / `as`
   - `{}` — 注釈・`as`（親が `import`/`export` 直前なら rename の `as` を残す）
   - ROOT 他 — 戻り（`TOKEN_PAREN` の後の `: T`）・`const`/`let`・`as` / `satisfies`
9. **復元** — スタック逆順。トークンが残っている offset だけ戻す

## 入力前提

- Prettier: `useTabs: false` / `semi: true` / `arrowParens: "always"`  
  比較は `a < b`（`<` 直後スペース）。ジェネリクスは `Foo<T>` または複数行で `>` 前にインデント可。`<` 直後の改行はジェネリクス側で普通（スペースとは別）
- TypeScript: `erasableSyntaxOnly: true` 必須
- 機械的に弾けるものは上記前提に任せ、README の禁止事項には「前提下でも誤変換するもの」だけを書く

## 検証

```bash
npm test
```

## 保留

- クラスのフィールド注釈・修飾子
- 配列分割の `]: T`

## 変更するとき

1. 振る舞いを変えたら `src/index.test.js` を更新する
2. 対外向けの説明を変えたら **`README.md` を更新する**
3. 詳細仕様・内部メモを変えたら **このファイルを更新する**
4. 大きな新機能は詳細未定なら **先に要件を質問確認してから着手**

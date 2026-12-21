# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。振る舞いの詳細な正はこのファイルと実装（`src/`）。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。

## 目的

- アプリから見たページ可視状態を監視し、利用側から `visibilitychange` や `focus` / `blur` を隠す
- 依存ゼロ。シグナルは使わずコールバックで提供する（`signals` / `elii` に依存しない）
- npm レジストリ公開はしない。エントリは `app-state`（`src/index.js` + `src/index.d.ts`）
- 実装の簡易さを優先。使わない機能は足さない

## やらないこと

- npm レジストリへの公開
- `signals` / `elii` への依存、Signal の提供
- Promise の提供（`subscribe` のみ）
- 入力イベントの監視（ユーザーアクティベーションは `sound` が音の解禁のために自分で扱う）
- 入力が無い時間の計測（アイドル検知）

## レイアウト

```
src/index.js           # activity の再 export
src/index.d.ts         # インスタンスの宣言と公開型の再 export
src/activity.js        # createActivity（内部）と既定インスタンス
src/types.d.ts         # 公開型
src/activity.test.js
package.json
```

既定インスタンスだけを公開し、`createActivity` はテスト分離用の内部エクスポート（`index.js` には出さない）。モジュールのトップレベル以外の関数は `const` の関数変数にする。

## API と振る舞い

### activity

- `get()` … `{ visible, focused, active }` のコピーを返す
- `subscribe(key, listener)` … `key` は `visible` / `focused` / `active`。登録と同時に現在値で呼び、以降はそのキーの値が変わったときだけ呼ぶ。戻り値は解除関数
- `visible` は `document.visibilityState !== 'hidden'`、`focused` は `document.hasFocus()`、`active` は両方の AND
- 監視は `visibilitychange`（document）、`focus` / `blur` / `pageshow` / `pagehide`（window）
- `pagehide` で内部の `leaving` を立て、`pageshow` で戻す。`leaving` 中はすべて false を返し、`read` を呼ばない
- イベントごとに全キーを計算し直し、キー単位で差分のある購読者だけに通知する（関係ないキーの変化では呼ばない）
- DOM が無い環境では `{ visible: true, focused: true, active: true }` を返し、リスナーも付けない
- テスト用に `createActivity({ read, doc, win })` を受けられる（`read` は状態の読み取り関数、`doc` / `win` は `EventTarget`）

## 変更するとき

1. 振る舞いを変えたら対応する `*.test.js` を更新する
2. 対外向けの説明・API 概要を変えたら **`README.md`** を更新する
3. 詳細仕様・内部メモを変えたら **このファイル** を更新する
4. 大きな新機能は詳細未定なら **先に要件を質問確認してから着手**

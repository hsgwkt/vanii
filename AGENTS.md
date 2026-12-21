# AGENTS.md

このリポジトリは、バニラフロントエンドの工作集 vanii の公開用リポジトリです。AI が内容を読むときの入口として置いています。開発用のリポジトリではないため、ここを直接編集しても次の書き出しで上書きされます。

## 見るところ

- 概要・公開アプリ・ライブラリ一覧: [README.md](./README.md)
- 各ライブラリの API と使い方: `packages/<name>/README.md`
- 配信先: GitHub Pages の `/vanii/`
- 配信の設定: [.github/workflows/deploy.yml](./.github/workflows/deploy.yml)

## 構成

- `packages/` … 小さなライブラリやツール。外から import / install して使う
- `apps/` … GitHub Pages で配信するアプリ。今は [`apps/fire-radio/`](./apps/fire-radio) と [`apps/todo-demo/`](./apps/todo-demo) がある

仕様の詳細は、各パッケージの `README.md` と実装を正とします。

# 過去作移行台帳

2020〜2025 の年次ゲーム6本を、このモノレポの `apps/` へ移すための台帳。セッションをまたぐ決定・進捗・基準をここに集約する。作業を進めたら、状態や方針の変化をそのつどこのファイルへ反映する。

最終棚卸し: 2026-12-22。以下はソースの静的確認によるもので、各アプリの実行・挙動確認はまだしていない。

## 決定事項（2026-12-22）

### 対象と進め方

- 対象は下の6本。移行先は `apps/<元リポジトリ名>/` を予定する。
- `apps/fire-radio` は対象外。現行 `elii` に揃った比較基準としてだけ参照する。
- 年次ゲームではない手元の実験ディレクトリ（`test-2d-stg`、`test-3d`、`webgpu-game`、`test-2d-adv` など）は対象外。
- この台帳を作った時点では、6本ともアプリ本体の移植には着手していない。
- 元リポジトリは基準SHAのスナップショットとして取り込む。コミット履歴は移さない。旧リポジトリはそのまま残す。
- 実装・ビルド・文書などは全般的に現行モノレポの形に合わせる。
- 公開用ビルドは6本とも Vite。元リポジトリにビルドがなかった FIRE RUNNER SAN も、移行後は `package.json` と Vite 設定を持たせる。開発時はルートの `npm run dev` でソースを直接動かす。
- 最初に着手するのは FIRE RISE（2026-12-22 決定）。次は FIRE SEEKER が候補。

### 仕様の考え方

- 遊びが維持されていれば、旧作への忠実さは求めない。リプレイやシードの互換性も不要。
- バグ修正・仕様改善は可。無理に再現するより、スマートな実装を優先する。
- 仕様変更が必要なときは、実装前に確認する。

### ライブラリ・アセット

- ライブラリはまず既存パッケージで足りるかを確認する。重なる内容なら既存を使い、機能が足りなければ既存を直す。完全に新しい内容なら `packages/` 直下に独立したパッケージを都度追加する。
- ゲーム用の共通ライブラリを最初に一括して作ることはしない。実際の移植で必要になったものから、都度判断する。
- アセットは事前にロードし、ゲームループの中から同期で取得できる形を想定する。未ロードなら `null` などを返せる API にする。同期ネットワーク通信はしない。API の詳細は実装時に決める。

### プレイレコードの保存

- Firebase は使わない。スコア記録・リプレイ・ユーザー名などのプレイレコードは、新しく `packages/` に追加するストアパッケージ（プレイレコードのストアクライアント）を使う。
- パッケージは保存先を localStorage に限定しない。現段階では保存先の実装が localStorage なだけ。
- 端末をまたぐと記録は見つからない。存在しないキーは「記録が見つからない」エラーとして扱う。アプリ側に端末限定の注意書きや、そのための専用フォールバックは入れない。
- ランキング・リプレイ・ユーザー名変更などの利用実装は一通り残し、保存先をこのストアに置き換える。
- Google アカウント連携は FIRE RUNNER SAN だけにあり、移行では削る。Firebase Analytics も使わない。

## 作品一覧

基準コミットは 2026-12-22 時点の各リポジトリの既定ブランチ HEAD。

| 年   | 作品             | 元リポジトリ                                                                                | 移行先（予定）           | 基準コミット                                                                                                       | 状態           |
| ---- | ---------------- | ------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------ | -------------- |
| 2020 | FIRE RUNNER SAN  | [hasegawa-campfire/fire-runner-san](https://github.com/hasegawa-campfire/fire-runner-san)   | `apps/fire-runner-san/`  | [`f21754f`](https://github.com/hasegawa-campfire/fire-runner-san/commit/f21754f1780bb04738ebd760c65e51ee026e4445)  | 未着手         |
| 2021 | FIRE SHOOTER SAN | [hasegawa-campfire/fire-shooter-san](https://github.com/hasegawa-campfire/fire-shooter-san) | `apps/fire-shooter-san/` | [`79f9335`](https://github.com/hasegawa-campfire/fire-shooter-san/commit/79f93350bd67d27de62e208fcb95b12ad7f44222) | 未着手         |
| 2022 | FIRE LINER       | [hasegawa-campfire/fire-liner](https://github.com/hasegawa-campfire/fire-liner)             | `apps/fire-liner/`       | [`357e73c`](https://github.com/hasegawa-campfire/fire-liner/commit/357e73cf1272d486a98da9bbb86484fd09d8b279)       | 未着手         |
| 2023 | FIRE MAX         | [hasegawa-campfire/fire-max](https://github.com/hasegawa-campfire/fire-max)                 | `apps/fire-max/`         | [`ed6cb30`](https://github.com/hasegawa-campfire/fire-max/commit/ed6cb309ae8a1258e0a59ef605a79aa279b3a03f)         | 未着手         |
| 2024 | FIRE SEEKER      | [hasegawa-campfire/fire-seeker](https://github.com/hasegawa-campfire/fire-seeker)           | `apps/fire-seeker/`      | [`498d98f`](https://github.com/hasegawa-campfire/fire-seeker/commit/498d98fa090c8644429f43350faaf7ad4fd04047)      | 未着手         |
| 2025 | FIRE RISE        | [hasegawa-campfire/fire-rise](https://github.com/hasegawa-campfire/fire-rise)               | `apps/fire-rise/`        | [`c901b30`](https://github.com/hasegawa-campfire/fire-rise/commit/c901b30bbe805c53f8d6742901f56221bf2ebd90)        | 未着手（最初） |

## 各作品の棚卸し

### 2020 FIRE RUNNER SAN

- 公開: <https://hasegawa-campfire.github.io/fire-runner-san/>
- 元リポジトリ: `hasegawa-campfire/fire-runner-san`、`main`、基準コミット `f21754f1780bb04738ebd760c65e51ee026e4445`（2020-12-07）。
- 内容: シンプルなランゲーム。
- 入口・ビルド: ルート `index.html`。`package.json` なし、ビルドなしの素の JS / CSS。
- 実装メモ: `app/` `player/` `land/` など画面・機能ごとに JS と CSS。Canvas 2D / WebGL の利用は見当たらない。Firebase のコードあり。`lib/` に button / event / firebase / util。専用のアセット梱包処理はない。
- ライセンス表記: リポジトリ直下に LICENSE なし。`package.json` もない。

### 2021 FIRE SHOOTER SAN

- 公開: <https://hasegawa-campfire.github.io/fire-shooter-san/>
- 元リポジトリ: `hasegawa-campfire/fire-shooter-san`、`main`、基準コミット `79f93350bd67d27de62e208fcb95b12ad7f44222`（2021-12-10）。
- 内容: シンプルなシューティングゲーム。
- 入口・ビルド: `src/index.html`。Parcel 2、`yarn.lock`。`package.json` に `firebase` 9.6.0。
- 実装メモ: `src/lib/game/` に runner / sprite / input（gamepad・key・pointer）/ audio / graphic / hit / tween / pack などのゲーム用ライブラリ。Canvas の `getContext` 利用あり。Firebase のコードあり。`packing.mjs` は sharp を使う画像加工スクリプト。
- ライセンス: `package.json` に MIT。

### 2022 FIRE LINER

- 公開: <https://hasegawa-campfire.github.io/fire-liner/>
- 元リポジトリ: `hasegawa-campfire/fire-liner`、`main`、基準コミット `357e73cf1272d486a98da9bbb86484fd09d8b279`（2022-12-19）。
- 内容: シンプルなパズルゲーム。
- 入口・ビルド: `src/index.html`。Parcel 2、`package-lock.json`。`package.json` に `firebase`。`tsconfig.json` あり。
- 実装メモ: `src/local_modules/` に WebGL 描画（`graphics/`）、asset、audio、font、input、loop、tween、util。Canvas 2D / WebGL の利用あり。
- アセット: `src/local_modules/asset/build.mjs` が `data.bin` と `data.js` を作り、`index.js` が `fetch` した ArrayBuffer を Promise のままキャッシュして返す。
- ライセンス: `package.json` に MIT。

### 2023 FIRE MAX

- 公開: <https://hasegawa-campfire.github.io/fire-max/>
- 元リポジトリ: `hasegawa-campfire/fire-max`、`master`、基準コミット `ed6cb309ae8a1258e0a59ef605a79aa279b3a03f`（2023-12-26）。
- 内容: シンプルなモグラたたきゲーム。
- 入口・ビルド: `src/index.html`。esbuild を `build.mjs` から実行、`package-lock.json`。独自 HTML モジュール（`src/lib/html-modules.mjs`）と 43 個の HTML ファイル。
- 実装メモ: `src/lib/` に el.js、css-anime、css-prop、bin-util、bin、audio、loop、random。Service Worker あり。Firebase の利用は見当たらない。
- アセット: `src/bin/` の音声を `bin-util.mjs` の `packBin` が `dist/data.bin` にまとめ、`bin.js` が `fetch('./data.bin')` の ArrayBuffer を Promise でキャッシュする。画像は `src/assets/`。
- ライセンス: `package.json` に MIT。

### 2024 FIRE SEEKER

- 公開: <https://hasegawa-campfire.github.io/fire-seeker/>
- 元リポジトリ: `hasegawa-campfire/fire-seeker`、`main`、基準コミット `498d98fa090c8644429f43350faaf7ad4fd04047`（2024-12-25）。
- 内容: シンプルなマインスイーパー風ゲーム。
- 入口・ビルド: `src/index.html`。esbuild を `build.mjs` から実行、`package-lock.json`。独自 HTML モジュール（`src/lib/html-modules.mjs`）と 19 個の HTML ファイル。
- 実装メモ: `src/lib/el/` にリアクティブ DOM ライブラリ（attr / each / if / text / mount / reactive / shadow など）。`src/lib/` に bin-util、bin、audio、loop、random。Service Worker あり。Firebase の利用は見当たらない。
- アセット: FIRE MAX と同系の `packBin` / `fetch('./data.bin')` 方式。画像は `src/assets/`。
- ライセンス: `package.json` に MIT。

### 2025 FIRE RISE

- 公開: <https://hasegawa-campfire.github.io/fire-rise/>
- 元リポジトリ: `hasegawa-campfire/fire-rise`、`main`、基準コミット `c901b30bbe805c53f8d6742901f56221bf2ebd90`（2026-05-13）。
- 内容: 焚き火さんをまとめて積み上げる、火力上昇パズルゲーム。
- 入口・ビルド: `src/index.html`。esbuild を `build.mjs` から実行、`package-lock.json`、`tsconfig.json`、`type: "module"`。
- 実装メモ: 旧 `elii` を `src/local_modules/elii/` に同梱。同じ `local_modules/` に独自 HTML モジュールと esbuild プラグイン。`src/lib/` に asset、audio、random、route-state、state、user-activation、utils。Service Worker あり。Firebase の利用は見当たらない。
- アセット: `src/lib/asset-util.mjs` の `packAssets` が `assets.bin` を作り、`asset.js` / `asset.dev.js` が読み込む。同期取得まわりを確認するときの入口。
- ライセンス: `package.json` に ISC。

## 横断メモ

- 実装は毎年作り直されておらず、独自ライブラリが年をまたいで同系のファイル名のまま残っている（`active-state.js`、`audio.js`、`bin*`、`html-modules`、`loop`、`random` など）。FIRE RISE の内包 `elii` もその流れ。
- 6本ともテストファイルは見当たらない。
- Firebase のコードは FIRE RUNNER SAN / FIRE SHOOTER SAN / FIRE LINER にある。FIRE MAX 以降は Service Worker がある。
- アセットの読み込みは作品ごとの独自実装。FIRE LINER、FIRE MAX、FIRE SEEKER は `fetch` した ArrayBuffer を Promise でキャッシュする形。FIRE RISE は `asset.js` と `asset.dev.js` で本番用・開発用の入口が分かれている。同期取得の要件を検討するときは、まずこれら実際の読み込み口を並べる。
- 年次のゲーム用ライブラリを別に作るとして、素材になりそうなまとまりは FIRE SHOOTER SAN の `src/lib/game/`、FIRE LINER の `src/local_modules/graphics` ほか、FIRE SEEKER の `src/lib/el/`。採用範囲は未定。

## 旧 Firebase 機能の棚卸し（参考、2026-12-22）

確認した範囲では、FIRE RUNNER SAN / FIRE SHOOTER SAN / FIRE LINER のゲーム進行とスコア計算そのものは Firebase に依存していない。依存しているのは記録まわり。移行後はこれらをストアパッケージに置き換え、Firebase は使わない。FIRE MAX 以降に Firebase の利用はない。

| 作品             | 旧 Firebase が担っていたもの                                                              | 移行後                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| FIRE RUNNER SAN  | 結果の保存、ユーザーごとの最高記録、トップ100、Google 認証、名前、リプレイ取得、Analytics | 結果・ランキング・名前・リプレイはストアへ置き換える。Google 認証と Analytics は削る |
| FIRE SHOOTER SAN | normal / ex のトップ100、名前、リプレイの保存・共有、自己記録更新の判定、Analytics        | ストアへ置き換える。Analytics は削る                                                 |
| FIRE LINER       | スコアトライアルのトップ100、自分の順位・ベスト・リプレイ、名前、Analytics                | ストアへ置き換える。Analytics は削る                                                 |

- 3本とも旧実装では、Firebase SDK の読み込み・初期化やデータ取得がモジュールの読み込み時に走る。移行ではこのデータ層をストアパッケージに置き換える。
- 旧 Firebase のデータと旧リプレイ URL は引き継がない（現行との互換性は不要という方針）。
- Google アカウント連携を使っていたのは FIRE RUNNER SAN だけ。FIRE SHOOTER SAN と FIRE LINER は匿名認証と名前だけ。
- 旧実装のリプレイは、プレイ中の入力ログとシードを記録し、終了時に Firestore へ保存して得た ID を `?r=` に載せ、再現時にその ID でログを取得する。ランキングの再生ボタンも同じ ID を使う。移行後はこの保存・取得をストアパッケージに置き換える。
- 保存先が localStorage の間は、端末をまたいだ記録は見つからない。その場合は存在しないキーとしてエラーにする（決定事項のとおり、アプリ側の注意書きや専用フォールバックは入れない）。

## FIRE LINER のランキング（参考）

- ランキングがページ内の HTML 領域ではなく、ゲーム画面内の独立した `ranking` シーンになっているのは FIRE LINER だけ。タイトル画面の `btnRanking` から遷移する。FIRE RUNNER SAN と FIRE SHOOTER SAN のランキングはページ側の HTML。
- ランキング・TIPS・ユーザー名変更の利用実装は残す。Firebase 依存のデータ層だけストアに置き換える。

## Service Worker の棚卸し（2026-12-22）

- FIRE MAX / FIRE SEEKER / FIRE RISE の3本にある。それぞれ開発用の `src/sw.dev.js` と本番用の `src/sw.js` がある。
- 開発用 SW は、独自 HTML モジュール（`.m.html`）のリクエストをその場で JavaScript に変換して返すためのもの。旧開発環境専用で、現行の `elii` と Vite の構成では不要。移行では持ってこない。
- 本番用 SW はオフラインキャッシュ。ビルド時に `dist` のファイル一覧を注入し（FIRE MAX は `CACHE_FILES`、FIRE SEEKER / FIRE RISE は `CACHE_PATTERNS`）、install でキャッシュする。キャッシュ名は `package.json` の version。activate で旧バージョンのキャッシュを削除し、fetch はキャッシュ優先。
- FIRE MAX はインストール時の事前キャッシュのみ。FIRE SEEKER / FIRE RISE は事前キャッシュに加えて、Google Fonts などの応答も実行時にキャッシュする。
- `manifest.json` で fullscreen の PWA 設定をしている。本番用 SW の登録は HTML のフラグで切り替えている。
- 現行 `fire-radio` には `public/sw.js` があり、本番ビルド時だけ version 付きで登録する。同一オリジンと Google Fonts を実行時にキャッシュし、ナビゲーションは network first。残す場合はこの形へ揃える。
- 本番用のオフラインキャッシュ SW は6本すべてに入れる（2026-12-22 決定）。`fire-radio` の形に揃え、旧開発用 SW は持ってこない。
- SW は共有パッケージにせず、各アプリの公開ディレクトリに素の `sw.js` を置く（2026-12-22 決定）。キャッシュはオリジン内で共有されるので、`CACHE_PREFIX` はアプリごとに変える。

## 未決・次にやること

- 次は新しいセッションで FIRE RISE の詳細調査から始める。元リポジトリの基準 SHA で内容を取得し、現行のアプリ構成・Vite・`elii` に合わせる作業を進める。
- ストアパッケージの名前・公開 API・保存するデータの詳細は実装時に決める。
- 各アプリを元の状態で動かし、挙動と依存を確認する（6本とも未実施）。
- 1本あたりの作業単位は未定。

# 採用技術メモ（TECH.md）

FIRE RADIO で採用しているモダンフロントエンド技術の記録。制作後の技術まとめ記事の素材として、新しい Web プラットフォーム API・CSS 機能を採用／変更するたびに更新する。

## 方針

- **公開想定の Web アプリ** であり、**フロントエンド技術紹介の側面** を兼ねる
- サポート方針は `autoprefixer` などの自動処理やベンダープレフィックス以外、**レガシー環境へのフォローはしない**
- 最新のモダンブラウザで動く技術は積極的に採用する。一部のモダンブラウザで未対応であっても、**動作に支障が出ない（プログレッシブに効く）機能なら採用 OK** とする

---

## HTML / DOM API

| 技術                                                       | 主な利用箇所                                                                                     | 用途・狙い                                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`<dialog>` + `showModal()` / `::backdrop` / `closedby`** | `shared/ui/Modal.js`                                                                             | 設定・ヘルプ・フル履歴の共通モーダル殻。トップレイヤー・フォーカス管理に加え、`closedby="any" \| "none"`（Light Dismiss）で暗幕クリック・Esc 閉じの可否まで標準属性に委ねる                                                                                                                                                             |
| **Invoker Commands API（`command` / `commandfor`）**       | `index.html`, `shared/Header.js`, `shared/ui/Modal.js`, `shared/modals/Help.js`, `play/Rules.js` | `command="show-modal"` / `command="close"` で開閉ハンドラを宣言的に記述（引数のあるログは `LogModal.open` が対象を決めてから `showModal`）。`index.html` では `'command' in HTMLButtonElement.prototype` をモダンブラウザ判定の基準線にして動的 `import()` で起動し、非対応・JS 無効時は `<noscript>`＋`<script nomodule>` で案内を表示 |
| **`beforetoggle` イベント（`ToggleEvent`）**               | `shared/ui/Modal.js`                                                                             | `<dialog>` が開く直前のフック（ヘルプの先頭頁リセット・ログの最下段スクロール等）                                                                                                                                                                                                                                                       |
| **`inert` 属性**                                           | `play/Photo.js`, `play/Play.js`, `title/StageSheet.js`, `shared/modals/Help.js`                  | クリア後の盤面、アクティベート待機中のシート、非表示ヘルプ頁の操作・フォーカスを一括抑止                                                                                                                                                                                                                                                |
| **`ResizeObserver`**                                       | `title/StagePickupOverlay.js`                                                                    | ステージ選択時の丸抜きスポットライト座標を画面リサイズへ自動追従                                                                                                                                                                                                                                                                        |

## View Transitions API

| 技術                                                                                       | 主な利用箇所        | 用途・狙い                                                                                                                                                          |
| ------------------------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`document.startViewTransition({ update, types })`**                                      | `app/transition.js` | タイトル⇄プレイ／もう一問の画面遷移。行き先エリアの空色数に連動した同心円リング（360ms・波フェード＋画面クロスフェード）を四隅の雲ごと重ねて切り替え                |
| **`:active-view-transition-type()` / `view-transition-class` / `::view-transition-new()`** | `global.css`        | `vt-in`（内→外）と `vt-out`（外→内）の方向切替を CSS 側だけで出し分け、複数リングの共通スタイルは `view-transition-class: vt-ring` で一括指定。非対応環境は即時切替 |

## CSS モダン機能

| 技術                                                                                                     | 主な利用箇所                                                                                                                                                                       | 用途・狙い                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **CSS Nesting**                                                                                          | 全 UI コンポーネント                                                                                                                                                               | プリプロセッサなしで同一要素の修飾・疑似クラス・疑似要素を整理                                                                                                                                                                                                |
| **`@starting-style` + `allow-discrete`（`overlay` / `display`）**                                        | `shared/ui/Modal.js`                                                                                                                                                               | `<dialog>` 本体と `::backdrop` の開閉両方向トランジションを JS 制御・`@keyframes` なしで純 CSS 実装                                                                                                                                                           |
| **CSS Anchor Positioning（`anchor-name` / `anchor()`）**                                                 | `play/ClearPad.js`, `play/ClearWave.js`                                                                                                                                            | クリア時の全幅貫通ゆる波（`.page` 直下の背面層）の Y 座標を、`ClearPad` 内の `.wave-anchor`（`anchor-name: --wave`）へ `top: anchor(--wave center)` で揃え、DOM 階層をまたぐ位置同期を JS の座標計測なしで実現                                                |
| **`@property`（CSS Properties and Values API）**                                                         | `play/Board.js`, `title/Title.js`                                                                                                                                                  | `Board.js` では `--cell` を `<length>` 型で登録して `1em`（`calc(100cqi / var(--size))`）を算出済み長さとして子孫へ安全に継承。`Title.js` では `--logo-docked` を `<number>` 型で登録し Scroll-Driven Animations の 2 値切替を `calc()` / `transition` へ接続 |
| **CSS Scroll-Driven Animations（`animation-timeline: scroll(root)` / `animation-range`）**               | `title/Title.js`                                                                                                                                                                   | JS のスクロールリスナーなしで、`@property --logo-docked` の `steps(1, end)` 2 値切替＋`opacity` の `transition` と、移動・スケール用の別キーフレームを組み合わせて中央ロゴ⇄左上ミニロゴを切り替え（`@supports` で制御）                                       |
| **三角関数（`cos()` / `sin()`）＋ `sibling-index()` / `sibling-count()`（Values 5）**                    | `play/Cell.js`, `play/SuitButton.js`, `play/Rules.js`                                                                                                                              | メモ 4 スート・秘密数字候補の円弧配置角（`calc(180deg - sibling-index() * 36deg)`）やルール付箋の重なり順（`calc(sibling-count() - sibling-index() + 1)`）を連番セレクタ・JS 計算なしで純 CSS 算出                                                            |
| **CSS `random()`（Values 5）**                                                                           | `play/Suit.js`, `play/Rules.js`, `play/HintNote.js`, `play/BoardOverlay.js`, `shared/OnAirStamp.js`                                                                                | 手置きスート・ルール付箋・ヒント付箋・ON AIR スタンプ・手書きマーカーの角度と微ズレを JS なしで要素ごとに付与（個別プロパティ `rotate` / `translate` の未対応時無視フォールバックと `@supports` で完全プログレッシブ対応）                                    |
| **個別変形プロパティ（`rotate` / `translate`）**                                                         | `play/Suit.js`, `play/Rules.js`, `play/HintNote.js`, `play/BoardOverlay.js`, `shared/OnAirStamp.js`, `shared/ui/Button.js` 等                                                      | 基本角やアニメーション用 `transform` と干渉させず、別レイヤーのランダム微ズレやボタン押下オフセットを独立して合成                                                                                                                                             |
| **CSS `linear()` イージング関数**                                                                        | `play/SuitButton.js`                                                                                                                                                               | ダイヤル指針の物理バネ減衰を単一トランジションで表現                                                                                                                                                                                                          |
| **CSS Masking（`mask-image` × `repeating-conic-gradient()` / `radial-gradient()`）**                     | `play/Background.js`, `title/StagePickupOverlay.js`                                                                                                                                | プレイ背景では `repeating-radial-gradient()` の同心円へ `repeating-conic-gradient()` の 1° 刻みマスクを掛けて SVG なしの破線レーダーリングを描画。タイトルでは `radial-gradient()` マスクで選択ステージ中心だけを丸抜きする暗幕を構成                         |
| **Container Queries / `cqi`**                                                                            | `play/Board.js`, `play/BoardSkeleton.js`, `shared/modals/HelpPages.js`                                                                                                             | 盤面コンテナ幅を基準にした 1 マス相対サイズ計算（`--cell`）、ヘルプ図解の狭幅時仕切り非表示                                                                                                                                                                   |
| **CSS Subgrid（`grid-template-columns: subgrid`）**                                                      | `title/LogList.js`                                                                                                                                                                 | ログ行ボタンを親グリッドの列トラックへ継承させ、日付・ステージ名・クリア印・タイムを固定幅指定なしで縦揃え                                                                                                                                                    |
| **`:has()` 擬似クラス**                                                                                  | `shared/modals/Settings.js`                                                                                                                                                        | 透明な `<input>` の `:focus-visible` からカスタムスライダーつまみ・ラジオ丸のフォーカス枠を制御                                                                                                                                                               |
| **Small / Dynamic Viewport Units (`svmin` / `dvh`)**                                                     | `global.css`, `title/Title.js`, `play/Play.js`, `shared/modals/Help.js`, `title/LogModal.js`                                                                                       | `calc(14px + 1.4svmin)` で縦画面サイズを保ちつつ横画面バー表示時の 1 画面収まりとスクロール中の安定を両立し、画面・モーダル高は `dvh` で追従                                                                                                                  |
| **スクロール制御（`scrollbar-gutter: stable` / `overflow-anchor: none` / `overscroll-behavior: none`）** | `global.css`                                                                                                                                                                       | スクロールバー有無によるガタつき防止、DOM 差し替え時の Scroll Anchoring によるスクロール飛び抑止、端バウンス・プルリフレッシュ抑止                                                                                                                            |
| **`paint-order: stroke fill`**                                                                           | `title/TitleLogo.js`, `shared/ui/Icon.js`, `shared/Cloud.js`, `play/Suit.js`, `play/BoardMarks.js`, `play/HintNote.js` 等                                                          | SVG・テキストの外向き白縁や縁取り付きシャドウを内側を潰さず描画                                                                                                                                                                                               |
| **Relative Color Syntax（`rgb(from ...)`）**                                                             | `shared/ui/Modal.js`, `title/StagePickupOverlay.js`, `title/Title.js`, `title/Background.js`, `play/RankBar.js`, `play/Rules.js`, `play/SuitButton.js`, `shared/modals/Help.js` 等 | テーマ影色・ボーダー色・方眼色から透明度派生（半透明色には `calc(alpha * ...)`）を直接生成し、エリアテーマ切替へ自動追従                                                                                                                                      |
| **`color-mix()`**                                                                                        | `play/Rules.js`, `shared/modals/Help.js`                                                                                                                                           | 付箋の帯色やパンチ穴背景など、テーマ色同士の 2 色混合を自動派生                                                                                                                                                                                               |
| **`text-box-trim` / `text-box-edge`**                                                                    | `title/LogList.js`, `title/StageSheet.js`                                                                                                                                          | `Stick No Bills` の下側メトリクス余白を `trim-end` + `text alphabetic` で削り、ログ行の日付・タイムを他要素と中央揃え                                                                                                                                         |
| **`text-autospace: normal`**                                                                             | `global.css`                                                                                                                                                                       | 和文と英数字の間の八分アキをブラウザ側で自動挿入し、本文に手打ちの半角スペースを入れずに読みやすく組む                                                                                                                                                        |
| **`box-decoration-break: clone`**                                                                        | `shared/modals/HelpPages.js`                                                                                                                                                       | ヘルプ本文の `<mark>` ラインマーカーが行をまたいで折り返しても、各行に均一な余白・角丸を適用                                                                                                                                                                  |
| **SVG `<clipPath>`（立体交差）**                                                                         | `shared/logo-svg.js`, `title/TitleLogo.js`, `play/share-card.js`                                                                                                                   | 楕円を背面 SVG・前面 SVG（下半分 `<clipPath>`）の 2 層に分け、タイトル画面とシェアカードの両方で文字の前後をくぐる 3D 交差を共通表現                                                                                                                          |
| **CSS カスタムプロパティによるエリア別テーマ**                                                           | `shared/themes.js`, `global.css`                                                                                                                                                   | 10 エリアのページ背景グラデ・空 5 色（SVG 風景へ渡す）・影色・アイコン色・マーカー色をルート属性注入だけで一括切替                                                                                                                                            |
| **3 書体トークン（`--font-hand` / `--font-ui` / `--font-print`）**                                       | `global.css`                                                                                                                                                                       | Web フォントは 2 書体（`Yusei Magic`・`Stick No Bills`）に留め、機材 UI は組み込み `system-ui` 系ゴシックを活用                                                                                                                                               |

## JavaScript / プラットフォーム・アーキテクチャ

| 技術                                                                                    | 主な利用箇所                                                          | 用途・狙い                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ビルドなしネイティブ ESM + Import Maps ＆ 同一 `index.html` の Vite 8 ビルド**        | `index.html`, `vite.config.js`, `packages/server`                     | 開発時はビルドステップなしで Import Maps 経由でブラウザが直接ソースを実行。本番は Vite 8 で同じ `index.html` を共用し、自作 HTML フラグプラグイン（`data-vite-remove` / `data-vite-unwrap`）で開発用 Import Map を除去してバンドル                                                                                                             |
| **Top-Level `await` + バイナリアセットパック（`asset-pack`）**                          | `src/assets.js`, `scripts/publish-prepare.mjs`, `packages/asset-pack` | 開発時は Top-Level `await` で一覧 HTML から `fetch`＋`Blob` 収集、公開時は `publish:prepare` が単一バイナリ（`assets.bin`）へ連結し、本番用の `src/assets.js` に上書きして `Blob.slice()` で切り出す（ランタイム側コードは開発／本番共通）                                                                                                     |
| **Import Attributes（JSON Modules: `with { type: 'json' }`）**                          | `title/Title.js`                                                      | ビルド時の環境変数注入なしでブラウザ・Vite・Node から `package.json` のバージョンを直接参照                                                                                                                                                                                                                                                    |
| **独自極小リアクティブライブラリ（`elii` / `signals`）**                                | 全 UI                                                                 | Fine-grained Signals と tagged template（`html` / `css`）による軽量 DOM 更新・クラス自動スコープ化                                                                                                                                                                                                                                             |
| **Web Audio API（`packages/sound`）＋ Page Visibility API（`packages/app-state`）**     | `src/audio.js`, `packages/sound`, `packages/app-state`                | `AudioContext` / `GainNode` / `AudioBufferSourceNode` によるループ区間指定・フェード制御・`WeakMap` デコードキャッシュ・`Promise.withResolvers()` を使った常設入力イベントでの解禁（詳細は下部メモ）。`visibilitychange` / `pageshow` / `pagehide` により bfcache 含む非表示時は自動でマスターミュート                                         |
| **Web Workers（Module Worker・1 ファイル兼用）**                                        | `play/generate-worker.js`                                             | 盤面のランダム生成をバックグラウンド実行。メイン側ラッパーと Worker 本体を 1 モジュールに統合                                                                                                                                                                                                                                                  |
| **Web Share API Level 1 / Level 2 (`navigator.share` / `navigator.canShare`)**          | `app/share.js`, `play/Play.js`                                        | 対応環境のみシェアボタンを表示（クリップボード代替は持たない）。`canShare({ files })` で PNG 添付可否を事前判定し、Level 2 対応時はシェアカード画像を添付（iOS 等の URL 欠落対策として `text` に URL 同梱）、Level 1 のみ環境では Canvas 生成を省き同期でテキスト＋URL を共有                                                                  |
| **WebMCP Imperative API (`document.modelContext.registerTool` / `waitForToolsUntil`)**  | `play/webmcp.js`, `play/Play.js`, `src/types.d.ts`                    | プレイ画面にいる間だけ、AI ツール向けに `fire_radio_get_board`（盤面・ルールの読み取り、解答非包含）と `fire_radio_highlight_cells`（任意のマス指定マーカー）を登録。登録ごとの `AbortSignal` で画面離脱時に解除し、`toolchange` を待たず追従。WebMCP 非対応環境は no-op のプログレッシブ強化                                                  |
| **PWA（Web App Manifest + Service Worker オフラインキャッシュ）**                       | `public/manifest.webmanifest`, `public/sw.js`, `src/main.js`          | ビルド時の文字列生成や外部プラグインを使わず、素の `public/sw.js` を本番ビルド時（`import.meta.env?.PROD`）のみ `?v=<package.jsonのversion>` 付きで登録。アクセスされた同一オリジン・Google Fonts を動的にキャッシュし、バージョン更新時は旧キャッシュを自動削除（ナビゲーションは Network First＋オフライン時 `./index.html` フォールバック） |
| **Canvas 2D（`Path2D` / `roundRect` / `toBlob`）+ `img.decode()` + 自己完結 SVG 共有**  | `play/share-card.js`, `shared/sky-svg.js`, `shared/logo-svg.js`       | iOS Safari を含む全モダン環境で 4:5 の PNG シェアカードを生成。背景風景（`sky-svg.js`）とロゴ背面／前面（`logo-svg.js`）は自己完結 SVG を DOM（`<img>`）と Canvas（`img.decode()` 後に `drawImage`）で共有し、スート・雲・アイコン・手がかりパスも既存 SVG パス定義を `Path2D` で再利用して表現変更への自動追従を両立                          |
| **History API (`history.state`)**                                                       | `app/model.js`, `app/share.js`                                        | 通常遷移は URL を変えず `history.state` で管理。共有 URL `?s=` だけ起動時に復号して `replaceState` で URL から消去                                                                                                                                                                                                                             |
| **`BigInt` + 自前 base36 エンコード**                                                   | `game/share.js`                                                       | ステージハッシュ（FNV-1a 32bit）とシードを撹拌し、最大 13 文字の URL 安全な共有トークンへ圧縮                                                                                                                                                                                                                                                  |
| **Font Loading API (`document.fonts.load` / `document.fonts.ready`) + SVG `getBBox()`** | `title/TitleLogo.js`, `play/share-card.js`                            | タイトルロゴの Web フォント読込後の実寸フィットに加え、共有 URL 直リンク等でタイトル画面を通らずプレイ画面を開いた際に未読込となり得る `Stick No Bills` を `share-card.js` のトップレベルで先読みし、Canvas 描画時のフォント欠落を防ぐ                                                                                                         |
| **JSDoc + TypeScript `checkJs`（ビルドレス型検査）**                                    | `tsconfig.json`, `src/types.d.ts`                                     | `.js` のまま完全な型検査を実現し、トランスパイルなしで実行可能                                                                                                                                                                                                                                                                                 |
| **Node.js 標準テストランナー（`node --test`）**                                         | `src/**/*.test.js`                                                    | 外部テストフレームワーク不要で純関数・ロジック群を高速検証                                                                                                                                                                                                                                                                                     |
| **DeviceOrientation API + Screen Orientation API**                                      | `title/compass.js`                                                    | コンパスステッカーの実方位連動。`deviceorientationabsolute`（標準 `alpha`）と Apple 独自 `webkitCompassHeading` を `alpha` 基準で統一し、`screen.orientation` で画面回転を補正（`unwrapAngle` で 359°↔0° 跨ぎの逆回転を防止）                                                                                                                  |

---

## 検討したが採用を見送った技術

| 技術                                                              | 検討箇所                 | 見送った理由                                                                                                                                                                                           |
| ----------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **HTML-in-Canvas（`content="drawable"` / `drawElementImage()`）** | シェア用カード画像の生成 | 既存 DOM（`Photo` / `Board` 等）の仕様変更へ自動追従できる点が魅力だったが、Chrome / Edge 157+ のみで Web Share API 画像共有に対応する Safari（特にモバイル iOS Safari）を外してしまうため採用を見送り |
| **SVG `<foreignObject>` → Canvas で PNG 化**                      | シェア用カード画像の生成 | 既存 DOM 流用は可能だが、Google Fonts（日本語分割サブセット）の外部読込不可、`cqi` / `calc(14px + 1.4svmin)` / `mix-blend-mode`＋`<mask>` の Safari 描画崩れリスクが高く維持コストが大きいため見送り   |

---

## 記事向けメモ：Web Audio API と User Activation のズレ

音再生の解禁・復帰まわりの設計で踏んだ、HTML Standard と Web Audio API・各ブラウザ実装の構造的なズレの記録。

### 1. 2 つの仕様が 1 対 1 で結びついていない

- **HTML Standard（`navigator.userActivation`）**
  - `hasBeenActive`（sticky activation）: ページ内で一度でも意味のある操作（クリック・タップ・キー入力等）があったか。一度 `true` になったら戻らず、**同一オリジン内の遷移・リロード・履歴移動（bfcache 含む）でも引き継がれる**。
  - `isActive`（transient activation）: 直近の数秒間の操作ウィンドウ内か（`requestFullscreen()`・`navigator.share()` など 1 回の操作に 1 回だけ許す API 用）。
  - ブラウザは activation triggering input event（`keydown`、`mousedown`、mouse の `pointerdown`、非 mouse の `pointerup`、`touchend`）をディスパッチする直前に activation notification を実行する。
- **Web Audio API（`AudioContext` の `allowed to start`）**
  - 仕様上、音の開始許可（`allowed to start`）は「通常は sticky activation 等を根拠にする」とされつつ、**最終的な許可条件はブラウザ・OS のポリシーに委ねられている**。
  - その結果、`hasBeenActive` と `AudioContext` の開始許可は一致しない。

### 2. 実装時に踏んだ不条理

1. **`hasBeenActive === true` なのに音が鳴らない（ロード直後の罠）**
   - モノレポのルート（`/`）からのリンク遷移やリロードで、HTML 仕様通りに `hasBeenActive === true` のままページが始まる。
   - 一方で `AudioContext` の独自許可は引き継がれない場合があるため、一見「異常値」に見えるが実際には **仕様通り `hasBeenActive` は `true` なのに音はブロックされる** 状態が起きる。
2. **逆に `hasBeenActive === false` でも鳴ることがある**
   - ユーザーの自動再生許可設定や Chrome のメディアエンゲージメント（MEI）などにより、操作前から `running` になる環境もある。
3. **`resume()` が必要かは分かるが、通るかは実行前に判別不可能**
   - `ctx.state !== 'running'`（`suspended` / `interrupted`）を見れば `resume()` が必要か自体は確実に分かる。
   - しかし「いま `resume()` を呼んで成功するか」を事前に調べるクロスブラウザ手段は存在しない。専用 API 案の `navigator.getAutoplayPolicy('audiocontext')` は Firefox（112+）のみ実装で、Chrome / Edge / Safari は未実装。
   - かといって起動時に `new AudioContext()` を試すと、ブロック環境では Chrome コンソールに警告（`The AudioContext was not allowed to start...`）が出る。
4. **Safari（WebKit / iOS）固有のさらに厳しい挙動**
   - `navigator.userActivation.hasBeenActive` の変化を `requestAnimationFrame` ポーリング等で検知してから `AudioContext` を作る／`resume()` すると、入力イベントの同期コールスタック外扱いになり解除されないことがある。
   - iOS Safari では `resume()` 単体では実際の再生開始まで解決しない挙動があり、同じタスク内で 1 サンプルの無音を `start()` する呼び水（`packages/sound/src/sound.js` の `playSilent`）が必要。
   - バックグラウンド移動・ロック・着信等で OS 側から独自状態 `interrupted` に落とされると、autoplay とは別のオーディオセッション割り込み扱いになり、`visibilitychange` 復帰時の `resume()` が無視されたり Promise が未解決のまま放置されたりする（次のユーザー操作イベント内での再 `resume()` が必要になる）。

### 3. 設計上の結論

- **`hasBeenActive` は「音を鳴らせるか」の判定根拠にはならない。** 事前判別は原理的に不可能なので、アプリ側にアクティベーションの仕組みは置かない
- クロスブラウザで原理上できるのは **「ユーザー操作（や復帰）の同期タイミングで `resume()` を試みて、`AudioContext.state === 'running'`（`onstatechange`）になったかを見る」** ことだけ。
- そのため、`sound` が入力イベント（`pointerdown` / `pointerup` / `touchend` / `keydown` / `click`）を常設で拾い、その場で `AudioContext` の生成と `resume()` を行う（`init()` は持たない）。停止からの復帰も次の入力イベントで自動的に試す
- 外に出すのは「最初の入力を受け付けた」`activated` と「最初に `running` になった」`ready` の2つ。どちらも一度きりの Promise
- 起動演出は `activated` を合図に表示を始める。`ready` は待たないので、音が鳴らせない環境でも画面が止まらない。音を鳴らす側は `play()` が内部で `running` を待つ
- 起動時は「音は使えない」と決め打ちし、最初の入力で解禁されたことにする。復帰はオーバーレイを出さず、次の入力イベントに任せる
- アプリ側に残るのは `app-state` のページ可視状態だけ

### 4. 決め打ちした状態モデル

音が鳴らせるかは観測できないので、次のように**決め打ち**した。

- ページロード時 = 使えない（何も観測しない。`AudioContext` はまだ作らない）
- activation triggering input event のハンドラ = 解禁を試みた（`AudioContext` の生成と `resume()` を同じ同期処理で行う）
- 外には「入力を受け付けた」`activated` と「`running` になった」`ready` を一度だけ出す

この形にすると、`hasBeenActive` のように「この文書で解禁を試みていないのに true」という状態が起こらない。起動演出は `activated` を合図に表示を開始するので、音が鳴らせない環境でも画面は止まらない。表示と音を同時に始めたい場合は、演出の開始時に `play()` を呼べば内部で `running` を待つ。復帰（バックグラウンド・OS の割り込み）は表示を続けたまま、次の入力イベントで `resume()` するだけでよい。

---

## 記事向けメモ：DeviceOrientationEvent と Screen Orientation API のズレ

コンパスステッカーの画面回転補正で踏んだ、DeviceOrientation / Screen Orientation の仕様差と iPadOS 実機バグの記録。

### 1. 2 つの系統で「向き」と「基準辺」が違う

- **W3C 標準（Android 等：`deviceorientationabsolute` / `event.alpha`）**
  - `event.absolute === true` のとき、端末の **natural orientation（自然方向）の上辺** が真北なら `alpha = 0`、**反時計回り**に増える（北=0, 西=90, 南=180, 東=270）。
  - `screen.orientation.angle` も同じ natural orientation 基準で反時計回り（物理的に左回しで `+90`）。
  - したがって縦端末でも横タブレットでも基準が一致し、`normalizeAngle(360 - alpha + angle)` の 1 式で画面上辺の時計回り方位角が出る。
- **Apple 独自（iOS / iPadOS：`webkitCompassHeading` / `webkitCompassAccuracy`）**
  - `event.absolute` は常に `false`（`alpha` は開始時基準の相対角）。ユーザー操作内での `DeviceOrientationEvent.requestPermission()` が必要。
  - `webkitCompassHeading` は**時計回り**（北=0, 東=90）で、端末の natural orientation とは無関係に**常に `portrait-primary` の上辺**が基準。
  - `webkitCompassAccuracy` は誤差（度）で負の値が無効・未校正。未定義なら問題なし扱い（なお `event.webkitCompassAccuracy ?? 0 < 0` は演算子優先順位でバグるため括弧が必須）。

### 2. 実機（iPad mini）で踏んだ不条理

1. **iPadOS の `screen.orientation.angle` が仕様と逆回り**
   - natural が横（`landscape-primary: 0`）の端末で、W3C 仕様なら左回しで `+90`（`landscape-primary: 0 → portrait-primary: 90 → landscape-secondary: 180 → portrait-secondary: 270`）。
   - しかし iPad mini 実機（iPadOS 26 世代）では、通常の縦持ち（`portrait-primary`）で `angle = 90` かつ、**物理的に右（時計回り）へ回すと `+90` 増える**（`90 → 180 → 270 → 0`）。非推奨の `window.orientation` だけ通常縦 `0`・左回し `+90` だった。
2. **値だけでは「仕様通りの横端末」と「バグのある iPad」を判別できない**
   - どちらも `landscape-primary: 0` / `portrait-primary: 90` / `landscape-secondary: 180` / `portrait-secondary: 270` という同じ `(type, angle)` の組み合わせを取る（右倒しと左倒しの割り当てが入れ替わっているだけ）。
   - そのため `screen.orientation` の値だけから回転方向バグの有無を一般判定することは原理的に不可能。
3. **実機検証の前提**
   - `DeviceOrientationEvent` はセキュアコンテキスト（HTTPS）必須のため LAN の HTTP では動かない。デプロイ前の確認には VS Code のポートフォワーディング（Dev Tunnels）＋数値ダンプ用ミニ HTML が手軽だった。

### 3. 設計上の結論（割り切りと単純化）

- 非推奨の `window.orientation` は使わず、標準の `screen.orientation` のみに絞る。
- ズレが生じるのは **`webkitCompassHeading` があり、かつ natural が横の端末（実質 iPad のみ）** と割り切る。
  - Android（縦端末・横タブレットとも）は `webkitCompassHeading` がなく、`alpha` と `angle` の基準が一致するため補正不要。
  - iPhone は `webkitCompassHeading` があるが natural が `portrait-primary: 0` で基準も回転方向も一致するため補正不要。
- natural が横かは `orientation.type.startsWith('portrait') ? angle % 180 === 90 : angle % 180 === 0` で判定し、該当時だけ `angle = 90 - angle` で 90° オフセットと逆回りを一括補正する。
- 計算自体は標準の `alpha`（反時計回り）基準に揃え、非標準の変換（`alpha = 360 - event.webkitCompassHeading` と iPad 補正）をすべて 1 つの `if` ブロックに閉じ込める。
- イベントリスナーも `'ondeviceorientationabsolute' in window` でイベント名だけ分岐し、ハンドラは `event.absolute` を見る 1 本に統合する（iOS / iPadOS では `event.absolute` が常に `false` なので、`webkitCompassAccuracy < 0` 時は即 `null` 返しでよい）。
- **トレードオフ**: 将来 iPadOS の `screen.orientation.angle` バグが W3C 準拠に修正された場合、横基準 Apple 端末の補正方向が反転し得る（値から事前判別できないため割り切り）。

# AGENTS.md

AI / 開発継続用のメモ。**対外ドキュメントは [`README.md`](./README.md)**。モノレポ共通はルート [`AGENTS.md`](../../AGENTS.md)。`elii` の仕様は [`../../packages/elii/AGENTS.md`](../../packages/elii/AGENTS.md)。

## 目的

- スート 4 種（♠♥♦♣）の 4×4 / 6×6 の数独。**公開想定の Web アプリ**
- **ブラウザサポート方針**: `autoprefixer` などの自動処理・ベンダープレフィックス以外、レガシー環境へのフォローはしない
- **フロントエンド技術紹介の側面**: 最新のモダンブラウザで動く Web プラットフォーム／CSS 機能は積極的に採用する（一部モダンブラウザで未対応であっても、動作的に支障がない演出・改善であれば採用してよい）。採用した技術は [`TECH.md`](./TECH.md) に記録し、制作後の技術記事執筆に活かす
- 広さとルールは内部では独立。入口はステージマップで、4×4 のはじまり（A）と、4×4（B〜E）／6×6（F〜I）のバニラ・黒と赤・秘密・ミックス、最下部のチャレンジ（Z）を出す
- アレンジルールは [`ARRANGE.md`](./ARRANGE.md)。プレイヤーへの出し方の構成は [`COURSE.md`](./COURSE.md)。見た目とモチーフの方向性は [`DESIGN.md`](./DESIGN.md) で、デザインの相談はこのメモを指針にする
- エンジンはサイズ 4×4 / 6×6。領域は通常／ジグソー／なし。ルールはナイト、色マス、異色リンク、同色リンク、同色数、不等号、秘密和。いまのカタログは 4×4 と 6×6 とチャレンジの 71 段
- 既定の起動はルートの `npm run dev`（`packages/server`。配信ルートはモノレポ直下）。Vite は比較用（このパッケージの `dev`、ポート 5174）
- 実装の簡易さを優先。使わない機能は足さない

## レイアウト

```
index.html
vite.config.js    # base: './'、viteHtmlFlags（data-vite-* の処理。エントリ解析前に order: 'pre' で適用）、eliiSource（elii/vite。ビルド時に elii(import.meta.url) を相対パスへ置換）。既定ポート 5174
package.json
tsconfig.json  # このパッケージだけの型検査。アンビエント型を他パッケージへ出さない
assets/        # 画像・音源の置き場。images/ bgm/ se/ の 3 つ（詳細は ASSETS.md）
public/        # Vite の静的配信ファイル（manifest.webmanifest / sw.js / favicon.svg / apple-touch-icon.png / icon-192.png / icon-512.png / ogp.png）。asset-pack には含めない
scripts/
  publish-prepare.mjs # 公開前に buildAssets で assets.bin と本番用 src/assets.js を作る
ARRANGE.md     # アレンジルールまとめ
ASSETS.md      # アセットの置き場と読み込み方
COURSE.md      # プレイヤーへの出し方（4×4 / 6×6 / チャレンジは実装済み）
DESIGN.md      # デザインの指針。画面のベース、マップのあしらい、タイトル、コンセプト、未決、相談の進め方
TECH.md        # 採用したモダンフロントエンド技術の記録（制作後の技術記事向け）
TODO.md        # 完成までの残タスク一覧
dev-tools/
  README.md        # 開発用監査ツールの実行方法と注意
  audit-lib.js     # 監査用の生成・ヒント文・待ち時間シミュレーションの共通関数
  level-audit.js   # L1/L2/L3 のヒント成立・手数・手がかり使用・再試行回数を測る試作ランナー
  profile-audit.js # ルール別のL1/L2/L3プロファイルを、共通の時間予算で監査する試作ランナー
  volume-audit.js  # 固定マス数（手数）によるバニラの段階を監査する試作ランナー
  combo-audit.js   # 4×4 / 6×6の2〜3ルール組み合わせを広く監査する試作ランナー
  challenge-audit.js # チャレンジ候補のヒント成立を監査する試作ランナー
src/
  types.d.ts      # アンビエント型。import せず名前をそのまま使う
  main.js         # 本番ビルド時のみ SW 登録（?v=package.json の version）、共有 URL の反映、開発時のみデバッグモジュールを動的 import、App のマウント
  assets.js       # 画像・音源の入口。開発用は collectAssets が assets/ の一覧 HTML を辿る（公開時は publish:prepare が本番用モジュールに上書き）
  audio.js        # 音の再生口。sound のチャンネルと効果音 4 枠（click / place / start / clear）・BGM 2 枠（title / clear、プレイ中は無音）、設定音量の反映、activity のミュート、最初の入力で解決する activated の再 export を繋ぐ
  app/            # 画面横断の状態とルーティング
    ActivateOverlay.js # 初回アクセス時のアクティベート導線（PUSH TO TUNE IN）。画面全体を薄く暗くする淡い暗幕（タップでフェードアウト）＋下寄り 70% の角丸なし灰塗り白文字キャプション（矩形ごとゆっくり ON/OFF 点滅）。画面のタップ／キー入力は `sound` の常設リスナーが拾い、最初の入力イベントを受け付けた時点（`audio.js` が再 export する `activated`）で暗幕とキャプションが消え、画面中央から灰波紋 1 輪を広げて保留していた画面スタートを開始する。音が鳴らせるか（`ready`）は待たない。個別のクリック／キーハンドラは持たない。起動時は音が使えない前提なので常に生成される
    App.js        # 画面切り替え。route の変化を transition.js 経由で反映（遷移開始時に bgm.ch.stop(0, 0.3) で前の BGM をフェードアウト）し、画面インスタンスごとに 1 回だけ true になる ready（activated && !transitioning で発火、抜ける旧画面は戻さない）を Play / Title へ渡す。初回は ActivateOverlay を重ねる（activated は false で始まり、最初の入力と波紋のあとに true になる）。shell は持たない
    debug.js      # デバッグ。読み込まれると window.__fireRadioDebug に全開放・リセットを生やす。main が開発時だけ動的 import する
    debug.test.js # 読み込み時に unlockAll / resetAll を生やすことを確認
    model.js      # global。route（history.state）、activated（初期値は false。ActivateOverlay が最初の入力後に true にする）、ヘルプの解放、進捗、途中経過の保存、プレイ履歴、設定（サポート表示・音量）の signal、goto、replayStage。起動時にヘルプ解放・進捗・途中経過・履歴を一度だけ型の形へ戻す。play は import しない
    share.js      # 共有 URL の生成、Web Share API（ステージ URL の shareStage。files 共有対応時は PNG カード添付＋URL を text 同梱、非対応時はテキスト＋URL へフォールバック。supportsImageShare で事前判定）、起動時の ?s= の復元
    transition.js # 画面遷移（View Transitions API）。行き先エリアの空色数に連動した同心円リング（淡→濃、farthest-corner 等分）を生成し、プレイ行き/もう一問は内→外、タイトル戻りは外→内で 360ms の波フェード（埋め切らない・最大不透明度 80%）＋画面クロスフェードを実行し、完了後にコールバックを呼ぶ
    transition.test.js # 画面遷移の配色・方向・同心円グラデーション計算の確認
  engine/         # 純粋なパズルエンジン。UI / signal / model を import しない
    grid.js       # 座標・近傍
    digit.js      # 色と秘密数字
    regions.js    # 通常／ジグソー領域
    generate.js   # 問題生成。generatePuzzleParts は削除したセル・手がかりの trace も返す。開始盤の固定セルを決めてから未成立の手がかりを種類を均して minClueCount まで残す。メインからは同期。Worker は play/generate-worker.js が兼ねる
    solver.js     # 一意解探索（MRV＋前向き検査）。矛盾マスと完成
    solver.test.js # 一意解探索の固定ケース（一意・手がかり削除・追加削除・6×6 空白・秘密数字）
    cell-test.js  # 盤面の占有・クォータ・矛盾判定
    rank.js       # 秘密数字のランクパターン（マスク・絞り込み・初期マスク）
    houses.js     # 行・列・領域の家とピア
    clue-check.js # 部分盤で色の手がかりが破れているか（規則は clues/）
    bits.js       # 候補マスクのビット演算（POPCOUNT・LOWEST_BIT）
    puzzle.test.js # 生成・領域・完成判定の確認
    tutorial.test.js # チュートリアル（A1〜A3）の生成・シード決定性・ヒントの確認
    difficulty.test.js # analyzePuzzle の maxSteps 打ち切りの確認
    clues/        # 手がかり（プレーンオブジェクト）
      ...
    board.js      # 盤面の候補・矛盾・完成判定・色マスの参照
    board.test.js # 盤面判定の確認
    deduce.js     # 論理推論（候補絞り込み・背理法・証明ステップ数）。nextDeduction はヒント探索、analyzePuzzle は難易度解析用
    deduce.test.js # 推論と全ステージ解析の確認
    hint.js       # 仮置きなし優先・最小証明ステップの確定スートマス探索。findHint がヒント本体で、深さ1・証明ステップ10を既定にする。呼び出し側は options で上書きできる。確定空白は返さない
    hint.test.js  # ヒントの確認
  game/           # 純粋な製品ルール。DOM / signal / model を import しない
    stages.js     # ステージ定義とマップ。4×4 / 6×6 / チャレンジの 71 段、エリア参照、6 列×34 行の手置き（段の row / col）、エリア間接続（links 9 本・うち海峡 3 本。接続先はエリアの entryKey）、フィールドステッカー配置（stickers 36 枚）、ラベル、requires。公開する Stage は profile と unlock を必ず持つ。定義で空の unlock と既定と同じ profile は書かず、stageList が足す。profile.keepLiveClues は stageList が決め、Spec が手がかりルールを持つステージなら難易度にかかわらず true にする。名前とサブタイトル。キーから Stage。未知のキーは先頭へ戻して console.error
    challenge.js  # チャレンジのシードから Spec を作る。監査済みの組み合わせ候補（4×4 / 6×6）から1つ選び、最大削減と手がかり下限（4×4 が 6、6×6 が 8）。日付シード
    start.js      # 出題の純関数。固定・毎回新規・デイリーのどれかから、再開・結果閲覧・開始・もう一問・Spec を決める
    start.test.js # カタログ全段の分類と、保存・当日クリア・リスタートの確認
    challenge.test.js # チャレンジ Spec の決定性と生成の確認
    stages.test.js # マップ配置と条件の確認
    debug.js      # デバッグ用の全開放進捗・全ヘルプ ID。DOM を知らない
    debug.test.js # 全開放で全ステージが遊べ、ラベルが出ることを確認
    progress.js   # 進捗の純関数。空の進捗（emptyProgress）、ステージ記録（clear・回数・初回年月日・ベストタイム）、全ステージコンプリート段階（completionLevel）／ステージタイム有無判定（hasStageTime：チュートリアルのみ無効）、条件評価、全エリア（tutorial 含む）共通の電波塔シグナル展開判定、隠れ／ロック／選択可、NEW とクリアの印、日付・時間整形
    progress.test.js # 記録・ベストタイム更新規則・タイム有無・条件・表示状態の確認
    history.js    # プレイ履歴（交信ログ）の純関数。(stage, seed) の開始・クリア情報を最新先頭で保持（最大 1000 件、お気に入り保護）。デイリー向けにより良い記録だけ 1 行へ統合する recordBestClear（履歴と残した行を返す）と、クリア済み照合の findClearedEntry を持つ
    history.test.js # プレイ履歴の追記・クリア更新・デイリー最良統合・上限の確認
    save.js       # 途中経過の保存の純関数。ステージ名ごとに1件だけ持ち、同じステージは上書き。シード照合
    save.test.js  # 上書き・削除・シード照合の確認
    share.js      # 共有トークンの encode / decode（stage の FNV-1a 32bit ハッシュと seed を撹拌して base36 の1文字列化）と、プレイ／クリア共通のシェア本文整形 formatShareText
    share.test.js # 共有トークンの往復・一意性・シードによる変化・不正トークンと、シェア本文整形の確認
    input.js      # 入力と選択の遷移（applyGesture。置く・メモ・秘密数字・元に戻す・選択の維持と解除）と最初の間違いマス特定（firstWrongCell）
    input.test.js # 入力遷移の確認
    help.js       # ヘルプ 15 ページのカタログ（ID・表示順・タイトル）と解放・初期ページ判定。basic / assist / memo とルールページ。ステージのフラグから未解放を決める。model は import しない
    help.test.js  # 解放対象の確認
  shared/         # 画面をまたぐUI・テーマ
    Cloud.js      # ページの四隅に置く SVG の雲（ちぎり雲付き・非対称）。1rem = 10 単位の viewBox で画面端の2辺をクリップし、灰縁（--border）の外にもう 1 層白縁を重ねて背面に --photo-shadow の影縁なし不透明ソリッド影を落とす。trim 指定で幅を縮めて右端へ引っ込められる。パス定義 CLOUDS は share-card.js と共有
    Header.js     # ヘッダー。左右の Cloud('top-left' / 'top-right'、シェア非表示時は trim: 24 で右へ引っ込める) の手前に、戻る（プレイ時）、シェア（プレイ時かつ Web Share API 対応時・shareDisabled で無効化可）、設定、ヘルプのラベル付き IconButton を並べる。中央の見出しスロットは現状 Title / Play とも null（ステージ名は Photo の StageTitle）
    Footer.js     # フッター。左右の Cloud('bottom-left' / 'bottom-right') と、タイトル画面のみ左下雲の隅に控えめなバージョン表記（package.json の version に v を付けて表示、pointer-events: none）
    logo-svg.js   # タイトルロゴの背面楕円 SVG・前面楕円（下半分クリップ）＋軌道 4 スート SVG 生成（logoLayout / logoBackSvgMarkup / logoFrontSvgMarkup / loadLogoLayerImages）。title/TitleLogo.js と play/share-card.js で共有する唯一の定義
    logo-svg.test.js # ロゴ幾何計算・背面／前面自己完結 SVG 生成・data URL 往復の確認
    sky-svg.js    # ポラロイド内風景（Sky）の直交 4 層自己完結 SVG 生成（skyRecipeFor / skySvgMarkup / skySvgDataUrl / loadSkyImage、width="800" height="800" viewBox="0 0 400 400"）。通常 67 ステージは固定レシピ（エリア内上空・下端被りゼロ、全体重複ゼロ）、チャレンジ 4 ステージは (stageKey, seed) 決定的ハッシュで抽選（二重電波弧回避）。play/Sky.js・title/StageSheet.js・play/share-card.js で共有する唯一の定義
    sky-svg.test.js # 全エリア・全 71 ステージの Sky SVG 生成、重複ゼロ検証、チャレンジのシード決定性・二重電波弧回避、data URL 往復の確認
    suit-shapes.js # 丸み 4 スートの共通 SVG パス（play/Suit・shared/logo-svg・play/share-card で共有）
    themes.js     # エリア別カラーテーマ定義（確定 10 パレット・全帯対白比 ≥ 1.66・背景輝度に合わせて実効比を揃えた gridLine・下広 5 段 SKY_BAND_STOPS）とプレイ／タイトル用 CSS カスタムプロパティ生成（`--sky-mid` 含む）
    themes.test.js # 全エリアのテーマ定義・対白コントラスト比・下広段帯・タイトル用テーマ・フォールバックの確認
    OnAirStamp.js # ポラロイド右下の角丸 ON AIR スタンプ（日付入り・同色朱赤）と、マス／ログ行共通のミニクリア印（MiniClearStamp）
    modals/
      Help.js     # ヘルプのノート／レポート用紙モーダル（ノートと同様の四辺無地余白＋テーマ連動方眼・細印刷枠＋左上パンチ穴）。全ページを CSS グリッドで重ねて最大高さ揃え＋長文のみ内部スクロール（外余白なし）。フッター区切り線なし、ページ送りボタンは枠・背景・影なしでワイド、導入最終頁の「閉じる」だけ枠線＋太字。ページ本体は HelpPages.js から描画する。IntroHelp と unlockedTools も持つ
      HelpPages.js # ヘルプ全 15 ページの本文・ミニ再現図解を `html` タグで直接定義する（`<mark>` ラインマーカー・スート着色・見出しアイコン・外部リンク・2 列クレジット・ラフ 2 重塗り `--sky-mid` ミニ盤面）
      Settings.js # 設定のラジオ筐体モーダル（赤印なし・実線区切り・内部スクロール可。ヘッダーのみ上下 50% のオフホワイト極薄ツートン、ボディは #f7f5ee フラット）。効果音・BGM は 10 刻み目盛り横線＋左側太線＋無地の長細い白い矩形つまみ（ミュート・数値なし）。assist 解放後に出すサポート表示は枠なし縦 3 段ラジオボタン（最小 / 標準 / 最大＋説明）を縦線で繋ぎ、選択中＝白丸・非選択＝中点で示す
    ui/           # 汎用UI。engine / game / app を import しない
      Button.js     # クリック要素。押下中は 1px 下がって opacity 0.8。disabled / inert の見た目は各 UI に委ね cursor: default のみ。pressed は aria-pressed。pointerdown（キーボード操作時は click）に se.click を再生し、instant: true（盤面マス・プレイ操作パッド）は pointerdown で即実行する
      Icon.js       # 塗りの SVG アイコン（単一 path、fill-rule="evenodd"）。名前で引く（play / resume / tower / log / favorite 含む）。share は Apple 系（lib/platform.js）で U 字オープントレイ＋上向き矢印へ自動切替。border（本体縁取り）・shadow（影縁なしの不透明ソリッド影。border 併用時は細い外周白縁を挟む）・sticker（白縁＋灰縁＋細い紙上影のダイカットステッカー）・twoTone（本体の上下 50% 水平ツートン、--icon-top / --icon-bot 指定可）を指定可能。ヘッダー、操作段、モーダル、マップ、シートで共有
      IconButton.js # アイコンのボタン。text（文字列または Signal）を渡すとマーカー付きの見えるラベルを縦に並べる。border / shadow / twoTone を Icon へ、instant を Button へ渡す。svg 色は --icon-color（ツートン下色は --icon-bot）、マーカー色は --marker で指定可能。disabled 時は半透過を使わず影なし＋グレー単色面＋グレーマーカーにする。押下中は薄い背景。label はアクセシブル名
      Modal.js      # モーダルの共通殻。dialog、dismiss、beforetoggle の onShow、showModal()。淡め有彩色 ::backdrop、チル浮き 180ms、右上角はみ出し丸の白バッジ閉じるボタン（シートのポラロイドと公約数共通）
  title/          # タイトル画面
    Background.js # タイトル画面全体の固定背景（position: fixed）。淡め空＋影なしの淡い白方眼ドット＋シームレス SVG マスクタイルの 45° 斜線ストライプ（3本束＋1本、色は --grid-line 連動で暗めエリアの白線ギラつきを抑制）。全ステージクリア時は斜線の真上を正立・均一サイズ（0.92rem）・均一速度（16s）の白い丸み 5 芒星（1 タイル 16 個）が純 CSS タイルで右上 45° へ登り、完全クリア時は総数を増やさず約 3 割（5 個）が --note-bg 色へ色づく
    Title.js      # 1本スクロールのタイトル画面。起動時に initialSeed を 1 つ先取りし、未セーブ時の小ポラロイド表示と新規 PLAY 開始シードを一致させる（RESTART は新規 rngSeed）。追従する雲ヘッダー／フッター、雲・初回アクティベート暗幕より手前・中央固定の .hero-logo（z-index: 1010）とスクロール時に左上へ現れる .dock-logo（タップで最上部へ戻る・純CSS Scroll-Driven Animations、テーマの --border 連動色）、本文枠 .body（横画面は左ノート＋右シート枠の 2 カラム）内の四辺無地余白付きテーマ連動方眼ノート .note（高さをコンテンツ任せにし上部空余白を確保）の中に StageMap を置き、全雲・シートより下に画面全体丸抜き暗幕の StagePickupOverlay、下端 fixed の StageSheet と LogModal を並べる。初期は未選択（サマリ）で最後プレイステージへ自動スクロール。選択中ステージの 2 度押しで開始（セーブあり時はつづきから再開）、ボタン・シート・ヘッダー・モーダル以外の余白クリックで選択解除。エリア展開を progress へ保存し、「はじめから」で保存を消す
    TitleLogo.js  # タイトルロゴ（decorative=true でボタン内用の span 版も返せる）。Stick No Bills 600 の 2 色 SVG <text>（あせた朱赤＋テーマ連動濃色、getBBox で viewBox と軌道幅を自動フィット・丸角白縁＋控えめ淡影）を shared/logo-svg.js の背面楕円 SVG・前面楕円＋遠近差付き 4 スート SVG で挟んで立体交差させる
    MapSticker.js # フィールドマップのダイカットステッカー SVG（24 種：地形・自然、ランドマーク・乗り物、万能装飾）。紙白フチ＋--border 主線＋--note-shadow 薄いフラット影＋あせた減色パレット。コンパスは縁を少し太くし、--compass-deg でステッカー本体を回転可能（実コンパス稼働中のみ少し浮き＋影深め＋中心軸ピンを表示）
    StageMap.js   # ステージマップ。6 列×34 行の S 字蛇行地形を半透過マーカー枠線＋ずらし面で描き、エリア間の手書き蛇行曲線点線（海峡 3 箇所は水色マーカー帯を併記）、鍵なし白抜きロック、右上マス幅連動（45%）の MiniClearStamp、あせた朱の NEW シール、screenReady 後に現れる丸型・本体静止の電波塔シグナル（マスタード黄×朱塔＋朱実線／黄破線の 2 コマ波紋）、エリア展開連動の MapSticker（コンパスはクリックで実コンパス ON/OFF の隠しオマケ）、カウントなし付箋エリアラベルを重ねる
    compass.js    # コンパスステッカーのオマケ実動作。モジュールスコープの signal（compassActive / compassAngle）と toggleCompass、方位計算純関数（normalizeAngle / extractCompassHeading / unwrapAngle）。クリックで ON/OFF（DeviceOrientationEvent 非搭載・iOS 権限拒否時はそのまま OFF）、OFF 時は最短経路で元の向きへ戻す
    compass.test.js # コンパス方位計算（iOS / 絶対方位 / 最短経路アンラップ）の確認
    StagePickupOverlay.js # ステージ選択時の丸抜きオーバーレイピックアップ。ページ全体へベーステーマ影色 18% の暗幕を四隅の雲・ロゴ・シートより下（z-index: 10）に敷き、選択マスの中心を縁なし・半径 0.8×（マス幅比）で radial-gradient 丸抜きにする。pointer-events: none で他マス直接切替、座標移動は即時・出現／解除のみ軽いフェード（ResizeObserver でリサイズ追従）
    StageSheet.js # 常時 fixed な操作シート（screenReady 後に表示）。極薄ツートン筐体のラジオユニット本体（高さ 3rem・左角丸 0.8rem・右半円、左端電波塔＋上下余白なし実線区切り、常時表示の二重枠灰液晶〔同色左揃え ● ON AIR（全クリアで ● ALL ON AIR、完全クリアで ★ ALL ON AIR）＋クリア数 / 解放済みエリアのステージ総数〕・スピーカードット・小丸 RESTART〔セーブあり時、およびデイリー当日クリア済み時に有効〕・両端円形カプセルのエリア代表色〔ステージマスと同じ markerFill＋白地〕×選択色アイコンのメインキー〔セーブなし ▶ PLAY / セーブあり |▶ RESUME、未選択時無効。デイリーは当日セーブ一致時のみ |▶ RESUME、当日クリア済み時は |▶ RESULT で結果閲覧を開く〕）と外側の紙（shared/sky-svg.js の 4 層風景をトリミングなしの正方形で映すポラロイド写真〔縦は幅 6.4rem、横は幅 9.8rem 固定〕・独立4辺枠の連続紙ログ用紙〔両端省スペース送り穴＋縦破線ミシン目〕）。横はノート右カラム位置で下端 fixed（ログ→写真→ラジオ）、縦は下端 fixed で基本幅（足りなければ縮み）＋右上に独立ログメモ紙片
    LogList.js    # ログ用紙・フル履歴モーダル共通の行リスト（薄い点線区切り）。行全体がクリック対象で、お気に入りアイコン枠（登録済みはあせた朱ハートのステッカー）・年月日・（全体ログ時のみ）ステージ名・薄い破線丸のクリア印枠（クリア済みは MiniClearStamp）・時間（未クリア時は --:--）を縦に揃えて左寄せ、右端＝中断セーブ一致時のみ控えめな (中断あり)＋実行アイコン（▶）
    LogModal.js   # フル履歴モーダル（連続紙ログ用紙準拠・両端送り穴＋縦破線ミシン目）。open(stageKey) で対象を決めてから開く。空文字は全体、ステージキーはそのステージ。タイトルは「ログ」／「ログ <ステージ名>」、右上にクリア数（アシスト有無問わず）。上が過去・下が最新で並べ、表示時に最下段へスクロール。行クリックでモーダルを閉じて該当の問題を開く
    terrain.js    # 圧縮行レイアウト（ステージ・エリア間リンク・付箋・ステッカー）、マーカー 4 画線・ずらし面、手書き蛇行曲線点線＆海峡帯ジオメトリ（linkGeometry）の純関数
    terrain.test.js # レイアウト圧縮・エリア展開（リンク＆ステッカー連動）・マーカー＆曲線リンクジオメトリの確認
  play/           # プレイ画面
    Play.js       # プレイ画面。stage / spec、対局状態と入力、生成、実プレイ時間計測、進捗・履歴記録、共有、エリア別カラーテーマ適用、レイアウト（タイトルと同じ 3 行グリッドへ本文を重ね、縦は上下余白、横は 2 カラムを上下中央揃え。Photo と Pad / ClearPad / ErrorPad の状態切替、クリア時のみ全幅貫通の ClearWave を .page 直下の背面層へ重ねる。生成中・screenReady 前は盤面とパッドを控え、タイマー・導入ヘルプも開始まで保留）を持つ。局面は phase.js。保存の復元・記録と完成時の削除。ヒントは HintNote.js、導入ヘルプは Help.js に分ける
    phase.js      # プレイ画面の局面。tuning / failed / play / clear / review のどれか一つ。生成失敗が先、未生成は tuning、結果閲覧は完成より先。遷移の screenReady は含まない。boardViewOf は盤面スロットの粗い区分（none / tuning / failed / board）で、play → clear / review では 'board' のまま。Play はこれだけを購読して盤面 DOM を作り直さない（スートの CSS random() の傾き・ズレを再抽選させない）
    phase.test.js # 局面の優先順と、クリア・結果閲覧で盤面スロットの区分が変わらないことの確認
    Photo.js      # ポラロイド盤面の塊。上フチのルール付箋（Rules、付箋なしでも 1 行分の領域を常時確保）、白枠とテーマ影、写真内の風景（Sky）、クリア瞬間の薄い白フラッシュ（--grid-line 連動・460ms）、下キャプション（StageTitle）、クリア時の押印（stamp）、ヒント付箋（hint）を持ち、盤面は board スロットで受ける
    ClearPad.js   # クリア後の操作段。タイム有効時のみ白マーカー下線付きの TIME / BEST、全幅貫通波線（ClearWave）の位置アンカー、上下極薄ツートンのツールボタン（マップへ・もう一問・お気に入り〔チュートリアル以外、トグルでハートあせた朱単色〕・シェア）を並べる。ボタンは instant で自分の pointerdown のときだけ実行し、Pad から ClearPad へ差し替わった直後に直前のタップの互換 click が新しいボタンへ当たっても反応しない。clear-enter の遅延中は visibility: hidden で当たり判定も消す（透明なまま押させない）
    ClearWave.js  # クリア時（ON AIR）のみ画面左端〜右端まで突き抜ける 1 本の細めシンプル白ゆる波（固定ピッチ・超チル）。Play の .page 直下（背景より前・ポラロイド／操作段より背面の z-index: 1）に置き、ClearPad の .wave-anchor（anchor-name: --wave）の Y 中心へ CSS アンカーで揃える
    ErrorPad.js   # 盤面生成に失敗したときの操作段。上下極薄ツートンの「マップへ」ボタンのみを出す
    Sky.js        # ポラロイド写真の中に敷く風景。shared/sky-svg.js の自己完結 SVG を (area, stageKey, seed) で img 描画し、タイトル小ポラロイド・シェアカード（Canvas 2D）と見た目を一致させる
    share-card.js # シェア用カード画像（4:5・960×1200・案B・右上ロゴ＋左上＆右下の対角 2 雲）の Canvas 2D 生成（generateShareCardFile / drawShareCard）。盤面は初期盤面（puzzle.start）のみ、風景は (area, stage.key, seed) で shared/sky-svg.js と共有、付箋はナイト時のみ前面に貼り（Icon の help パス共有）、ロゴは shared/logo-svg.js の 3 層構成を共有、クリア時は ON AIR 印とタイム解禁時のみ TIME / BEST を描く。トップレベルで files 共有対応時のみ Stick No Bills フォントとロゴ SVG 画像を事前プリロードする
    StageTitle.js # プレイ画面のポラロイド下余白に表示するステージ名とサブタイトル
    HintNote.js   # ポラロイド右下角へ角はみ出し・右上がりで右から貼る1行ヒント付箋と、ヒントの探索・状態（createHint）。アシスト利用の記録も持つ。自動消去せず盤操作まで残る。成功は左端の濃い黄帯（1.8rem）へ太白縁付き答えスート（1.56rem・-5°）を天地いっぱいに印字し（高さは ok/wrong と同一の1行維持）、本文に1行の理由（⬚はインライン角丸照準 SVG、スート文字は赤黒着色）。候補なしは順調、間違い時は Undo 履歴から最も古い間違いマスを1つ赤枠で指摘し警告色付箋を出す
    hint-plan.js  # ヒントの短い1行理由と盤面の補助マス（auxCells）を組み立てる純関数。裸単騎・隠れ単騎と、ナイト・色マス・空白数・手がかり1つ・交差/ペア1つ・仮置き1つまで。説明できない証明は null で、そのときの付箋文は同じファイルの coarseHintText。領域の呼び名は 4×4 通常を含めすべて「領域」。補助マスと ⬚ 参照は交差・ペア・別マス仮置きの3パターンのみ
    hint-support.js # 証明を説明可能な手筋に分類する。文字列生成をせず、プロファイル生成の判定にも使う。空白クォータは家（行・列・領域）も返す。複合根拠は tier の高い手筋を主因として1つ選び、pointing/pair が複数あるときは pair 優先・同種なら最後を主因にしつつ patternCount も返す
    hint-plan.test.js # ヒント文の1行形式・領域名・ナイト/色マス/空白/手がかり・補助マスと ⬚ 参照・複数パターン時の主因選択の確認
    hint-support.test.js # 説明できない証明の拒否・複合根拠の主因選択・複数パターンの件数と優先順・空白クォータの家の保持の確認
    profile-generate.js # Stage.profile を満たすまでシードを変えて生成する。プールなし。tier 範囲・手がかり下限・使用手がかり数・2重パターン除外（仮置き主因は除く）を見る。keepLiveClues なら、開始盤で成り立っていない手がかりが欠けた種類へ削った手がかりから 1 つ戻す
    profile-generate.test.js # プロファイル生成・手がかり使用条件・不成立時・全 71 段の充足の確認
    generate-worker.js # Worker 呼び出し側と Worker 本体を兼ねる。メインでは generatePuzzleInWorker(spec, seed, { profile, onPuzzle, onError }) を返し、Worker では profile があれば generatePuzzleForProfile、なければ generatePuzzle を実行して puzzle を返す
    webmcp.js     # WebMCP。プレイ画面にいる間だけ document.modelContext へ fire_radio_get_board（盤面・ルールの読み取り）と fire_radio_highlight_cells（任意のマス指定マーカー）を登録し、AbortSignal で解除する。盤面スナップショットは cells/fixed/regions/counts/clues/conflicts/userNotes/secretNumberCandidates とルールを 1-based 座標で返し、puzzle.completed（解答）・候補・ヒント探索の結果は含めない。highlight は既存の hintMark を描くだけで markAssist・入力・選択・セーブには触れない。WebMCP 非対応では no-op
    webmcp.test.js # WebMCP のルール文・盤面スナップショット（解答非包含、1-based 座標、領域、メモ、矛盾）・ツール入出力・登録解除の確認
    Board.js      # 盤グリッド。Play から BoardProps を受け取り、conflicts を計算して BoardBack（z:1）→ Cell 層（z:2）→ BoardFront（z:3）→ BoardOverlay（z:4）の 4 層で重ねる
    BoardSkeleton.js # 生成中（TUNING...・ドット 1→2→3 点滅）および生成失敗時（電波塔に赤バツ＋「問題の作成に失敗しました」）のポラロイド内表示。白枠線のみの矩形を共用し、Board / Cell は使わない
    BoardMarks.js # 盤面の静的 SVG 層 2 枚（1マス=100 座標系）。BoardBack（z-index: 1、機械的な純白領域区切り線 → 手描き白破線の色リンク）と BoardFront（z-index: 3、手描き細線の不等号 → Yusei Magic 400 白縁の秘密和、同一辺ペアは辺沿いに 2 つ並列）
    BoardOverlay.js # 盤の前面マーカー層（SVG、1マス=25×25 の viewBox、z-index: 4）。選択（傾き楕円）、関連（足元下線）、ガイド（控えめ傾き楕円）、ヒント対象（角度なし 4 画矩形：通常は蛍光イエロー・間違い指摘は赤）、ヒント補助マス（蛍光イエローの角丸照準＝4 隅角丸 L 字）、矛盾（右肩赤ミニバツ）を半透過マーカーで描く
    state.js      # 盤面・パッドの状態判定の純関数（relatedCells / boardGuides / padGuides）
    state.test.js # 関連マス・盤面ガイド・パッドガイド判定の確認
    Cell.js       # 1マスの動的層（z-index: 2）。100% 基準の Button 内に空きマス小丸／色マス（CellDot）・スート・手メモ・同色数シール（ColorSum）のみを描き、領域区切り・色リンク・辺手がかりは BoardMarks、選択・関連・ガイド・ヒント・矛盾は BoardOverlay へ委ねる。固定マスも通常マスとして選択可。タップは onTap(index) へ渡すだけ
    Pad.js        # 操作3段。段は actionRow、suitRow、RankBar。操作段は IconButton に text と twoTone を渡す（上下極薄ツートン、メモは ON/OFF 切替）。消す選択中は上移動 -3px＋ラベル下線色変更、ガイド時はアイコンの面・縁・影を淡いガイド単色に。元に戻すは履歴なしで disabled。ヒントは assist 解放後、メモは memo 解放後だけ出し、列数は表示ボタン数に合わせる。数字段は 4 連連結バーの RankBar。横画面は操作段とスート段を2×2にする。padGuides でスート・消す・秘密数のガイドを一括計算する
    Rules.js      # ルール名とヘルプのアイコン。Button + Icon（縁取り）を左帯付きの右上がり付箋スタイル（-5°〜-7°）にし、左ほど手前で軽く重ねながら（-0.45rem）ポラロイドの上フチへ最大 4 枚 1 行に並べる。1件は rule。basic、size6、secret は出さない
    SuitButton.js # スートの入力。2 重円ダイヤル式（外円・内円ともラジオ筐体と同じオフホワイト上下極薄ツートンにし、極細の隙間に 1 本の回転指針を持ち、配置数 0〜定数を上側 180°〔9 時〜3 時〕で示す。超過は終端止め・色変化なし）。--border 枠＋外周白縁＋不透明ソリッド影（--photo-shadow、ガイド時は --guide-shadow）。通常は SuitIcon、メモ中は灰縁付きミニスート SuitMark に置き換える。選択中は内円の上端半月キャップ（濃い区切り線付き）、操作ガイド時は縁・面・影をガイド色に。秘密数字候補を内円下弧に出す
    RankBar.js    # 秘密数字の 4 連連結プリセットバー（縦横共通 9.5rem × 1.28rem 中央寄せ）。ラジオ筐体と同じオフホワイト上下極薄ツートン地に --border 枠＋細い外周白縁＋不透明ソリッド影を 1 つにまとめ、内部を淡い縦線で 4 区切り。選択中は該当区画の上端キャップ（左右余白あり・濃い区切り線付き）、操作ガイド時はバー全体の縁・面・影をガイド色に
    Suit.js       # 盤面のスート。shared/suit-shapes.js の丸っこい単一外周パスを使うステッカー（太め白縁＋細め灰縁）。固定は濃ベタ・影なし、手置きは 3 層入れ子（濃→中→濃）・影あり。SuitIcon は SuitButton、メモ用のミニスート SuitMark（濃色塗り＋白縁、border: true で灰縁付き）は Cell・SuitButton と共有
    Background.js # プレイ画面全体の背景。テーマの空グラデ（--page-bg）＋白方眼に地図・レーダーの同心円を重ね、クリア時に中心から電波波紋を広げる
    layout.js     # 盤面の静的 SVG ジオメトリ純関数（CELL_UNIT=100 座標系の cellPoint / regionEdges / linkCurve / secretEdgeLayout）
    layout.test.js # 盤面の境界線分・リンクカーブ・秘密手がかり配置（単独／ペア接線並列）の確認
    suits.js      # スートの表示用定数（グリフ・赤）
    marks/        # セル内の動的マーク（Cell 層 z-index: 2 内）
      CellDot.js      # 空きマス小丸・色マス。手描き風の白小丸（0.23 * --cell）、色マスはその中心をスート色（赤 #d63b50 / 黒 #2e3746）で塗り潰し。同色数併用時も残す
      ColorSum.js     # 同色数。文字ギリギリの極小四角シール（0.22 * --cell、白地・--border 細枠・--note-shadow 影・-5°）。空マスは小丸に半分重ね（42%, 41%）、スート上は中心から微ズレ（44%, 43%）
  lib/            # アプリを知らない汎用関数
    array.js      # 添字列
    platform.js   # Apple 系プラットフォーム（iOS / iPadOS / macOS）判定
    platform.test.js # Apple 系プラットフォーム判定の確認
    random.js     # 乱数。Mulberry32 の一歩、0..1 の hash01、FNV-1a 32bit
    random.test.js # 同じ一歩、hash01、FNV-1a の確認
  global.css      # ルートのスタイル。画面の短辺（svmin）に比例する rem、フォント、リセット、スクロールバーの溝、overflow-anchor: none、文字の選択禁止
```

`index.html` の Vite 向け印:

- `data-vite-remove` — `vite` 起動時に要素ごと削除（`npm run dev` 用の import map）
- `data-vite-unwrap` — `vite` 起動時にラッパーだけ外して中身を残す

`index.html` は Google Fonts から Yusei Magic と Stick No Bills（wght 600）を読む。`viewport` は `user-scalable=no` で拡大させない。

コンポーネントは CamelCase。CSS のクラス名は kebab-case。各 UI で `elii(import.meta.url)`。複数行の `html` はタグ直後で改行する（`\` エスケープは使わない）。モジュールのトップレベル以外の関数は `const` の関数変数にする。CSS のネストは、同一要素の修飾・疑似クラス・疑似要素を基本にする。子孫セレクタのネストは、繰り返さず読めるなど整理のメリットがあるときだけにする。Vite のパッケージエイリアスは使わず、workspaces で解決する。共有する型は `src/types.d.ts` のアンビエント宣言で、import せず名前をそのまま使う。

## 構成の約束

- `title/` と `play/` は画面固有。互いを import しない
- `engine/` は DOM / signal / model を import しない。依存は `engine/` 内と `lib/` だけ。テストはステージ定義のために `game/` を読んでよい（実行時の依存ではない）
- `game/` は DOM / signal / model を import しない。依存は `engine/` と `lib/`
- `shared/ui/` は engine / game / app を import しない（`Button.js` のみ既定音のため `audio.js` を読む）
- `shared/Header.js` と `shared/modals/` は `app/model.js` を読んでよい
- 画面共通UIは `shared/`、画面専用UIは `title/` / `play/`
- `src/assets.js` は `asset-pack` だけを import する。`src/audio.js` は `sound` / `app-state` / `app/model.js` を読んでよい
- テストは対象のモジュールの隣に置く

## アセット

- 置き場は `assets/`（`images/` / `bgm/` / `se/`）。キーは `assets/` からの相対パス。置き方の詳細は [`ASSETS.md`](./ASSETS.md)
- 開発は `src/assets.js` が `collectAssets` で一覧 HTML を辿り、entries から `createAssets` を作る。`src/audio.js` が `sound` のチャンネル・効果音・設定音量・ミュートを組み立てる。一覧を返すルートの `npm run dev` が前提で、Vite では読めない（比較用）
- 公開時はコピー前に `npm run publish:prepare --workspaces --if-present` が `scripts/publish-prepare.mjs` を実行し、`buildAssets` で `assets.bin`（アプリ直下）と本番用の `src/assets.js` を生成する。本番用モジュールは `new URL('../assets.bin', import.meta.url)` を参照し、Vite が `dist/assets/` へハッシュ付きで書き出す
- 素材の `assets/` は公開リポジトリへコピーしない。`publish:prepare` は開発チェックアウトの `src/assets.js` を上書きするので、公開 workflow からだけ実行する
- 空ディレクトリを保つ `.gitkeep` は `.` で始まるため一覧に載らず、アセットにならない
- 画面の可視状態は `app-state`、音の解禁（入力イベント）は `sound` に任せる。アプリ側では `visibilitychange` / 入力イベントを直接扱わない
- 音は効果音 4 枠（`se.click` / `se.place` / `se.start` / `se.clear`）と BGM 2 枠（`bgm.title` / `bgm.clear`、プレイ中は無音）。`Button` は `pointerdown`（キーボード操作時は `click`）に `se.click` を鳴らし、`se.place`（盤面への配置・消去・メモ確定時）と `se.start`（ステージ開始・もう一問・エリア解放の実行時）は各アクション実行時に重ねて鳴らす。BGM は遷移開始時に `App.js` が `bgm.ch.stop(0, 0.3)` でフェードアウトし、タイトルの `screenReady` で `bgm.title`、クリア閲覧の `screenReady` で `bgm.clear` を `play()`、プレイクリア時は `bgm.clear.play(1)` で一拍おいて鳴らし始める。`sound` が入力イベントで AudioContext を解禁し、最初の入力は `activated` で受け取って起動演出の合図にする（音の `running` は待たない）。タブ非表示のミュートは `activity` の `visible`、音量は設定 signal を `effect` でチャンネルへ反映する

## 実装・修正の約束

- 初回アクティベートのオーバーレイは `ontouchstart=${{ handler, options: { passive: false } }}` で `preventDefault()` し、iOS でタッチ後に遅れて出る互換 click を抑止する（`pointerdown` の `preventDefault()` では iOS の click は止まらない）。`blocking` は `waiting` / `sending` の間だけ
- タイトル初期表示の自動スクロール時は `.hero-logo` / `.dock-logo` の `opacity` を `@starting-style` で 0 から始める。深い位置から始まるときは 0→0 で transition が走らず、一番上から始まるときだけ 200ms でフェードインする
- 既存のコードや構成を尊重する必要はない。負債になる構造を引きずらず、常に最適な設計へ作り直す（最小限の修正にこだわらない）
- 開発中（リリース前）はストレージ保存形式の変更に対する旧形式の互換・フォールバック処理を書かず、最新の形式を唯一の正とする
- CSS のサイズ・線幅・影などは SVG 内部の座標系を除き `px` を使わず `rem` に統一する（表示サイズはルートの `font-size` で一括スケールさせる）。要素のリセットは `src/global.css` に寄せる
- 指示がない限り `:hover` 系の演出は付けない
- `npm run format` で他パッケージに整形差分が出た場合も、戻さずそのまま含めてよい

## コンポーネントの作り

推奨は [`../../packages/elii/AGENTS.md`](../../packages/elii/AGENTS.md) の「コンポーネントの作り」。このアプリでは次のように当てる。

- top-level の定数は `spec`、`puzzle`、盤の枠線。`Play` が `puzzle`、`input`、`selection`、`memoOn`、局面 `phase` と入力操作を持つ。ヒントは `HintNote.js` の `createHint` が `notice`、`hintMark`、`assistUsed`、`markAssist`、`tap`、`highlight`（WebMCP の任意マス指定。ヒント探索・アシスト記録なし）を持ち、同じファイルの `HintNote` が表示する。`Board` は `conflicts`、`Pad` は `suitGuides` と `secret` を内部に持つ。`Cell` は自分の穴（`value` など）、`Help` はページの `index` を持つ。`Title` は選んだステージのキー（`selected`）を持つ
- `Board` は `BoardProps`、`Cell` は `CellProps` を引数で受け、`app/model.js` を import しない。タップは `onTap`。`Board` は背面静的 SVG（`BoardBack`：領域区切り・色リンク、`z-index: 1`）→ セル層（`Cell`：`z-index: 2`）→ 前面静的 SVG（`BoardFront`：不等号・秘密和、`z-index: 3`）→ 前面マーカー層（`BoardOverlay`：`z-index: 4`）の 4 層で重ね、盤面状態判定は `play/state.js` の純関数に集約する
- `StageMap` は `StageMapData`、`progress` signal、`selected` signal、`onSelect`、`onOpenArea` を受け、`app/model.js` を import しない。ステージ選択時の強調はマップ内の枠囲いではなく、`Title` 直下の `StagePickupOverlay`（全雲・ロゴ・シートより下の `z-index: 10` にベーステーマ影色 18% の暗幕を敷き、選択マス中心を縁なし・半径 0.8× で丸抜き）が担う。`StageSheet` は `Modal` を使わない常時 fixed 表示のコンポーネントで、`selected`、`progress`、`saves`、`history`、`onStart`、`onClose`、`onOpenEntry`、`onOpenLog` を受ける。ラジオ本体は灰液晶（`● ON AIR`＋クリア数）・スピーカードット・`RESTART`（セーブあり時・デイリー当日クリア済み時に有効）・メインキー（未選択時無効、セーブなし `▶` `PLAY` / セーブあり `|▶` `RESUME` / デイリー当日クリア済み `|▶` `RESULT`）を常時出し、外側に全体／ステージ別ログと選択時ポラロイドを添える。フル履歴は `LogModal`（`Modal`）で開く
- global（`app/model.js`）は `route`、ヘルプの解放、進捗の `progress`、途中経過の保存の `saves`、設定の `settings` signal。設定は computed や setter を置かず、使う側が直接読む／書く。進捗と保存も同じく `progress.js` / `save.js` の純関数を通して読み書きする
- 状態遷移は `game/input.js` の純関数。盤面判定は `engine/board.js`、ヒントは `engine/hint.js`。導入ヘルプの解放と `showModal` は `untrack` の中。モーダルはそれを開くコンポーネントの中にあり、画面を捨てると要素ごと消える
- `App` の `view` は `App` の中の `computed`。`route` が play なら `Play(state)`、そうでなければ `Title(state)`
- `Button` はクリック性質だけを持つ。押下中は共通で 1px 下がって薄くなる。見た目は持たず、幅・配置・選択の見せ方は親か `IconButton` / `SuitButton` が外側から当てる。マスはボタンの種類にしない
- アイコンは `Icon` から名前で引く。ヘッダー・操作段は `IconButton`（`text` あり、縦2段。ヘッダーは `--icon-size` / `--label-size` 等で小ぶりに調整）、モーダルは `IconButton`（ラベルなし、2rem 角、中身 1.25rem）。ルールは `Button` + `Icon` でテキストごとクリッカブルにする。文字ボタンの余白は親の CSS
- `SuitButton` はスート段だけ。2 重円ダイヤル式（極細の隙間の 1 本指針が配置数 0〜定数に応じて上側 180°〔9 時〜3 時〕を回転、超過は終端止め・色変化なし、内円は淡い極細線）で、メモ中はミニスート（`SuitMark`）に置き換える。`--border` 枠＋外周白縁＋不透明ソリッド影（`--photo-shadow`）を持ち、選択中は内円の上端半月キャップ（濃い区切り線付き）、操作ガイド時は縁・白・影をガイド色にする。操作ガイドの有無と範囲はサポート表示とメモ状態に従う。秘密数字の候補は内円下弧に出す。`RankBar` は秘密数字の 4 連連結プリセットバー（縦横共通 9.5rem × 1.28rem 中央寄せ）で、白地に `--border` 枠＋細い外周白縁＋不透明ソリッド影を 1 つにまとめ、選択中は該当区画の上端キャップ、スート選択中はバー全体をガイド色にする

## 画面

- 通常は URL を変えない（共有 URL の `?s=` だけは起動時に読む）。`historyStateSignal` で画面を持つ。初期は `{ screen: 'title', stage: '', seed: 0 }`。プレイは `{ screen: 'play', stage, seed }`。`stage` はステージキー、`seed` は生成の引数。画面を変えるのは `goto` で、同じ screen なら何もしない。足りない `stage` と `seed` は今の値を残して `push` する。`main` が `takeSharedRoute` で `?s=` を復号し、`route.replace` でプレイへ移してから URL から `s` を消す。復号できないトークンと、ステージハッシュが一覧にないトークンはタイトルへ戻す。`Title` の PLAY と 2 度押しは `playState`、RESTART は `restartSeed`。出題は `stageDeal` の固定・毎回新規（はじまり・本編・ランダムチャレンジ）・デイリー。固定はステージが `seed` を持つときだけで、カタログには持たせていない。
- `App` の `view` は `displayed` signal（`route` から遷移演出を経て更新）だけを依存にする。`goto` / `replayStage` / `popstate` による 2 回目以降の `route` 変化は `app/transition.js` が View Transitions API（`types: ['vt-in']` / `['vt-out']`）で 360ms の中央同心円遷移（行き先エリアの `sky` を淡→濃・色数等分・`farthest-corner = 100%`、プレイ行き・もう一問は内→外、タイトル戻りは外→内、雲も覆う。疑似要素スタイルは `global.css`、最大 8 色対応）を行う。非対応環境は即時切替。`Title` の自動スクロール（`queueMicrotask`）が完了した状態で新スナップショットを撮るため `update` は 1 microtask 待つ。route が変わるたびに `Play` を作り直す。対局の生成は `Play` の top-level で Worker を開始する。既プレイ記録は結果閲覧以外の初期化で行い、導入ヘルプは局面が `play` か `clear` になってから開き、クリア記録は局面が `clear` になったときに行う。未知のステージキーは `getStage` が先頭のステージを返して `console.error` する
- `Spec` はカタログ側。サイズ、領域、ルール、残すマス数 `minCellCount`、残す手がかり数 `minClueCount` で、フィールドはすべて必須。`regionType` は `normal` / `jigsaw` / `none`
- 対局は `Play` のインスタンスが持つ。`spec` は不変。生成結果は `session`（`tuning` / `failed` / `live`）に入り、`puzzle` は生成前だけダミーを返す。画面の局面は `playPhase` が `tuning` / `failed` / `play` / `clear` / `review` のどれか一つを返す。遷移の `screenReady` は局面に入れない。`input` は現在の puzzle から `startInput` で作り、本物になったら作り直す。ステージ名とシードの合う保存があれば、`input` とアシスト利用を保存から復元し、本物の puzzle になっても入力は作り直さない。入力は 1 つの signal `input`（`{ cells, notes, secrets, undos }`）に入れ、`selection`、`memoOn` と並べて `Play` の `state` にする。ヒントの `hintMark`、`assistUsed`、`notice` は `HintNote.js` が持つ。`selection` はスート、消す、マス、秘密数字のどれか1つで、解除条件を満たすまで残る。解除は、同じ対象の再押し、マス選択中のメモオフのスート、マス選択中の消す、スート選択中かつメモオフのマス押しのあとそのスートの配置数が規定数と等しいとき、元に戻す、ヒント、クリア、背景など操作のない場所のクリックだけである。規定数は盤の一辺である。シードは `Spec` にも `Puzzle` にも入れない。サイズとナイトも `Puzzle` に入れず、`Spec` のルールとしてエンジンへ渡す。`notes` はマスごとの手メモ、`secrets` はスートごとの秘密数字候補、`undos` は操作履歴。塗るヒントマスは `hintMark` に `{ cell, auxCells }`（対象マス＋交差・ペア・別マス仮置き時の補助マス）を入れ、盤が変わるか次のヒントまでだけ残す。`assistUsed` はその対局でアシストを使ったか（ヒントを押したか、サポート表示が最大のときにスートかマスを押したか）。ヘルプの解放は `localStorage` の `{ ids }`、進捗は `progress` signal（`progress.js` の純関数で読み書き）、途中経過は `saves` signal（`save.js` の純関数で読み書き）。起動時にヘルプ解放・進捗・途中経過・履歴を一度だけ型の形へ戻し、純関数と画面は欠けた配列を埋め直さない。サポート表示は `app/model.js` の `settings` signal。初期は `about` だけ。モーダルの開閉はメモリのみ
- `title` … 1 本スクロールのステージマップ画面。4×4 のはじまり（`A1`〜`A3`）と、4×4（`B`〜`E`）／6×6（`F`〜`I`）のバニラ・黒と赤・秘密・ミックス、最下部のチャレンジ（`Z1`〜`Z4`）の全 10 エリア 71 ステージを 6 列×34 行の 4 近傍連結塊＋エリア間 1 行あけ S 字配置で手置きし、全 9 本のエリア間を手書き風の蛇行曲線点線で結ぶ（うち海峡 3 箇所 `row 3, 18, 32` は 1 本の水色マーカー帯を併記）。途中の未表示空行は `terrain.js` の `buildMapLayout` で自動圧縮する。未展開の次エリアは入口マスに電波塔シグナルを出し、タップで `openedAreas` へ記録してエリア全マス・所属フィールドステッカー（計 24 種・36 枚）・付箋エリアラベル（エリア記号＋エリア名・カウントなし、6×6 エリア展開前は `4×4` 注記を出さない）を展開する。ロック中マスは鍵なしの白抜きマーカー枠線のみ、解放済みは面塗り＋ステージ名（エリア記号込み：`A1` / `B1` / `B1+` / `B1ex` 等）＋サブタイトル（未プレイは左上角にあせた朱の `NEW` シールを小さく貼る）、クリア済みは右上に `MiniClearStamp`（丸／二重縁星）。既定は未選択（サマリ）で、初期表示時に最後プレイステージへ自動スクロールする。シートは常時 fixed 表示（横はノート右カラム位置で下端固定・ログ→写真→ラジオ、縦は下端固定で基本幅・幅不足時のみ縮小＋独立ログメモ紙片）
- `title` の進捗 … `localStorage` の `fire-radio.progress` に `{ stages: { 'tutorial-1': { played, clear, clears, clearDate, bestMs } }, openedAreas: string[], lastStage: string | null }`。`openedAreas` は電波塔タップで展開したエリア ID を保持し、`lastStage` は最後にプレイ画面を開いたステージキー（タイトル画面のカラーテーマ・自動スクロール先・タイトル戻り遷移色に使用）を保持する。`clear` は `null` / `'assisted'` / `'clean'`。`Play` の初期化時に既プレイ（`markPlayed`、レビュー時は除く）、完成したときにクリアを記録する。ヒントを押したときと、サポート表示が最大のときにスートかマスを押したときだけアシストあり（ヒントがマスを示さなかった場合も含む）。アシストなしのクリアは、あとでアシストありに戻さない。クリア回数 `clears` は毎回加算する。クリア日 `clearDate`（`YYYY.MM.DD`）は初回クリア時に記録し、アシストなし（`clean`）へ昇格したときだけ上書きする。ベストタイム `bestMs` は `assisted` のみの間は最速更新、`clean` 初回で無条件置き換え、以降は `clean` 限定で最速更新する。タイム記録・表示はチュートリアルのみ無効で、それ以外の全エリアは最初から有効。記録・条件・保存・履歴・共有ハッシュ・空レシピはすべて表示名と分離した不変のステージキー（`tutorial-1`、`4-normal-1`、`4-daily` など）を使う。記録はプレーンオブジェクトで、今後フィールドが増えても `markPlayed` / `markClear` は既存のフィールドを残す
- `title` の保存 … `localStorage` の `fire-radio.saves` に `{ stages: { 'tutorial-1': { seed, assisted, elapsedMs, input } } }`。`input` は `{ cells, notes, secrets, undos }` で、`assisted` はアシストを使ったか、`elapsedMs` は実プレイ経過時間（タブ非表示・モーダル表示中は一時停止し、`visibilitychange` / `pagehide` / 離脱時にも既存保存へ書き戻す）。ステージキーごとに1件だけで同じステージは上書きし、シードごとには分けない。開始しただけでは保存せず、`Play` で履歴が変わった操作（置く・消す・メモ・秘密数字・元に戻す）のたびに保存する。ヒントを押したときも保存する（マスを示したかは問わず、履歴が空でも保存する）。サポート表示が最大でスートかマスを押してアシスト利用になったときは、そのステージの保存があれば `assisted` を更新する（保存がなければ作らない）。履歴が空に戻っても保存は消さない。プレイ開始時にステージキーとシードの合う保存があれば `input`・`assisted`・`elapsedMs` を復元し、合わなければ使わない。完成したらそのステージの保存を消す。「はじめから」は保存を消してから、通常の開始と同じシードで始める
- プレイ履歴 … `localStorage` の `fire-radio.history` に `{ entries: [{ stage, seed, playedAt, clearedAt, assisted, elapsedMs, favorite }] }`。最新先頭で最大 1000 件保持し、超過時はお気に入り登録済みを残して古い非お気に入りから削る。チュートリアルは履歴へ記録しない。開いただけでは登録せず、途中保存が作られて再開可能になったタイミング（盤面操作・ヒント押下の `saveInput`）で未クリア記録を登録し、クリア時に同じ `(stage, seed)` の未クリア記録を上書き更新する。クリア画面（チュートリアル除く）の「お気に入り」ボタンからトグルでき、登録済みの行はログ左端にハートアイコンを表示する
- `title` の条件 … エリアを開くとそのエリアの全ステージが現れ、`game/stages.js` の `requires` を満たすと選べる。満たさないステージはロック中（白抜き枠）で、未到達のエリアは入口の電波塔シグナルだけを出す。`clears` はクリア済みの総数。条件も記録もステージキーで書く。`A3` クリアで `B1` が電波塔になり、開くと `B1` が選べて `B1+` / `B2` がロック。`B3` クリアで `C1`、`C4` クリアで `D1`、`D2` クリアで `E1`。`E4` クリアで 6×6 の `F1`、`F4` クリアで `G1`、`G2` クリアで `H1`、`H2` クリアで `I1`、`I4` クリアでチャレンジの `Z1`〜`Z4` が開く。エリアのラベルは、そのエリアの最初のステージが見えたら出す
- デバッグ … 開発時のみ `main` が `app/debug.js` を動的 import し、モジュールの読み込み時に `window.__fireRadioDebug` へ `unlockAll()` と `resetAll()` を生やす。本番ビルド（`import.meta.env.PROD`）では動的 import ごと除かれ、デバッグモジュールはバンドルされない。`import.meta.env` の無い素の開発サーバーでは `PROD` が undefined なので有効。`unlockAll` は全ステージをクリア済み・全ヘルプを解放し、`resetAll` は進捗・ヘルプ・設定を初期化する。どちらも途中経過の保存を消して再読み込みし、タイトルのスナップショットを更新する。入口は開発者コンソールだけ
- カタログ … 4×4 は A はじまり（`A1`〜`A3`）、B バニラ（`B1`〜`B3`、各 3 段階 無印/`+`/`ex`）、C 黒と赤（`C1` 異色L1/L2、`C2` 同色L1/L2、`C3` 混合L2/L3、`C4` 同色数L1〜L3）、D 秘密（`D1` 秘密和、`D2` 不等号、各 3 段階）、E ミックス（`E1`〜`E4`、各 無印/`ex`）の 35 段。6×6 は F バニラ（`F1`〜`F4`、`F4` はナイト）、G 黒と赤（`G1`〜`G2`）、H 秘密（`H1`〜`H2`）、I ミックス（`I1`〜`I4`）の 32 段。Z チャレンジは `Z1`（ランダム4）、`Z2`（デイリー4）、`Z3`（ランダム6）、`Z4`（デイリー6）の 4 段。合計 71 段。ミックスは L1 を省略し、無印を L2、`ex` を L3 とする（内部 L1 は持つがマップに置かない）。4×4 の本編（`B`〜`D`）は段階 1 が 8 マス公開、段階 2 が 6 マス公開、ミックス（`E`）の無印が 4 マス公開（いずれも `tier 1–2` 上限）、最上位（`ex`）は `minCellCount` 0 の最大削減（`E1ex`〜`E4ex` は `tier 4` 固定）。6×6 は段階 1 が 27、段階 2 が 23（いずれも `tier 1–2` 上限）、最上位はすべて `minCellCount` 0（`G2ex` / `H2ex` は `tier 2–4`、`F4ex` は `tier 3–4`、`I` の `ex` は `tier 4` 固定）。6×6 のミックス（`I`）の L2 はすべて 8 マス公開（`tier 1–2`）、`ex` は 0。手がかり下限は 4×4 が 6（同色リンクのみの `C2` 系は 4）、6×6 が 12。ただし `F1`〜`F4` は 6、6×6 チャレンジは 8、`I1ex` / `I3ex` は 8、`I2ex` は 6、`I4ex` は 4、`G2ex` は 16、`H2ex` は 12。色マスは非色エリアの段階 1（`B1`〜`B3`、`D1`〜`D2`、`F1`〜`F4`、`H1`〜`H2`）に付ける。
- `play` … プレイ。選択時は `goto('play', key, seed, review)`。戻るは `goto('title')`。未知のキーは先頭のステージで開く。Spec は `specAt`。デイリーの日付シードは `stageDeal` の `today`。クリア印の日付は、タイトルのポラロイドがクリア日（`clearDate`：初回クリア日、アシストなし昇格時のみ上書き）、プレイ画面（クリア直後・結果閲覧・シェアカード）はその問題をクリアした日。デイリー（`isDaily`）はクリア日・ログ・クリア印のいずれも常に盤面の日（`formatDailySeedDate(seed)`）を使い、当日セーブ一致時のみ再開扱いとし、`PLAY`・マップ 2 度押し・`RESTART` いずれも押下時点の現在日付でシード／当日判定を行う。未クリア行はログへ残さずクリア時のみ `recordBestClear` で同一 `(stage, seed)` をより良い記録（`clean` 優先・最速更新、お気に入り引継）1 行へ統合し、プレイ画面のクリア日時はその戻り値の行を使う。当日クリア済み時は `PLAY`／マップ 2 度押しで今日の結果閲覧を開き、`RESTART` で同じ当日問題を最初から再走できる。`spec` は生成後は不変。クリア済みログから開いたとき（`review != null`）は `puzzle.completed` を埋めたクリア状態で開き、波紋・押印・パッドの初回演出を省いて静かに表示し、進捗・履歴・セーブは変更しない。
- 盤面と入力は history に載せない。プレイに入るたび（押下、戻る／進む、再読込）に `Play` を作り直し、キーの `Spec` とシードからダミーを置いて非同期生成する。ステージ名とシードの合う保存があれば入力を復元し、なければ本物の開始盤に戻す。選択、メモのオン、メモ、秘密数字、ヒントの表示、モーダルはそのとき捨てる。未解放のヘルプがあれば、そのページだけの導入モーダルを出してから解放する。盤の生成中はポラロイド内に `BoardSkeleton`（`TUNING...`）を出して操作段は非表示にし、生成に失敗したらモーダルは出さず `BoardSkeleton({ failed: true })`（赤バツ付き電波塔＋「問題の作成に失敗しました」）と `ErrorPad`（上下極薄ツートンの「マップへ」ボタン）へ切り替える
- 操作段は上段が元に戻す、消す、メモ、ヒント（IconButton の text とラベル）。ヒントは assist 解放後、メモは memo 解放後だけ出す。段の列数は表示ボタン数（2〜4）に合わせる。中段はスート4つの円形ボタン。下段の 1〜4 は不等号か秘密和があるときだけ。ヘッダーはタイトル・プレイとも四隅の雲の上にラベル付き IconButton を並べ、戻る（プレイ時のみ）、シェア（プレイ時かつ Web Share API があるときだけ。ステージ＋シード URL）、設定、ヘルプの順。タイトルロゴは `.hero-logo` / `.dock-logo`、ステージ名は Photo の `StageTitle` に置く。設定・ヘルプは最初から開け、設定のサポート表示だけ assist 解放まで隠す。基本以外のルール名にはヘルプのアイコンを付ける。秘密数のページは開始時の導入とヘルプ一覧から開く。盤の下の説明文は出さない
- シェア … 共有 URL は `?s=<トークン>`。`game/share.js` がステージキーの FNV-1a 32bit ハッシュを、シードから作ったマスク（`mix32(seed ^ SCRAMBLE_KEY)`）で撹拌し、シードと合わせて BigInt にまとめて base36 の1文字列にする（最大13文字）。`BigInt()` は base36 を解釈しないため、`parseBase36` を自前で持つ。同じステージでもシードが変わればトークン全体が変わる。バージョンと CRC は持たない。方式を変えるときは `SCRAMBLE_KEY` を変える。復号したステージハッシュは `stageList` のハッシュと照合してステージキーに戻し、一覧にないハッシュはタイトルへ戻す。復元可能な難読化で、改ざん検出はしない。受信側はロック中でもそのステージを直接プレイし、盤面の入力は共有しない。デイリーも共有した時点のシードで固定される。共有ボタンは `navigator.share` がある環境だけ出し、クリップボードなどへの代替はしない。共有 URL の生成と Web Share は `app/share.js`、起動時の復元は `takeSharedRoute`（`main` が `route` を渡して呼ぶ）
- 選択はスート、消す、マス、秘密数字のどれか1つである。解除条件を満たすまで選択は残る。別の選択への持ち替えは解除ではない。メモのオンオフでは解除しない。プレイを開き直したときの未選択は新しい対局の初期値であり、解除条件ではない
- 解除条件は次の8つだけである。選択中の同じスート、消す、秘密数字、またはマスをもう一度押す。マス選択中にメモオフでスートを押す。盤が変わらなくても解除し、固定マスも含む。マス選択中に消すを押す。消す対象がなくても解除する。スート選択中かつメモオフでマスを押したあと、そのスートの配置数が規定数と等しい。規定数は盤の一辺で、固定マスも数に入る。5枚が4枚に戻ったときも、4枚のまま固定マスを押したときも外す。メモオンでは外さない。元に戻す。履歴が空でも解除する。ヒントを押す。クリアになる。背景などボタン・ヘッダー操作域・モーダル以外の操作のない場所をクリックする
- スート選択中のマス操作は配置か手メモで、選択は残る。メモオフで、押したあとの配置数が規定数と等しいときは外す。消す選択中のマス操作は消去で、選択は残る。固定マスは編集しない。消す選択は残る。スート選択は、メモオフで配置数が規定数のときだけ外す。マス選択中のスートは配置か手メモで、マス選択中の消すはそのマスを消す。秘密数字の選択中にスートを押すと、そのスートの候補をトグルし、選択は残る。スート選択中に秘密数字を押すと、そのスートの候補をトグルし、選択は残る
- 持ち替えは解除ではない。別のマスを押すとそのマスの選択になる。秘密数字の選択中にマスを押すとマス選択になる。マス選択中に秘密数字を押すと秘密数字の選択になる。スート選択中に別のスートか消すを押すとその選択になる。消す選択中にスートか秘密数字を押すとその選択になる
- 固定マス（開始盤のスート、固定空白）も選択できる。ただし編集はしない。スートも消すも選んでいないとき、盤のマスを押すとそのマス選択になる。スートボタンは選ばない
- スートボタン選択中は同じスートの全マス、盤面のスート入りマス選択中は自身を除く同じスートのマス、空きマス選択中はそのマスの行・列・領域にあるスート入りマスを、前面のラベル風下線（`--select-marker`）で関連マス表示する。縦横クロス線は出さない。サポート表示が最小なら表示しない
- 関連マス・選択・ガイド・ヒント・矛盾はすべて盤面前面の半透過マーカー（`BoardOverlay`）で表現し、スートや空きマス本体は変えない。選択は傾き楕円（`-12°`、1 箇所の短い重なり付き）、ヒント対象は蛍光イエローの角度なし 4 画矩形囲い（はみ出し 0・太さ 2.1）、ヒント補助マス（交差・ペア・別マス仮置きのみ）は蛍光イエローの角丸照準（4 隅角丸 L 字）、矛盾は右肩の赤ミニバツ（2 画・手書き角度 `41° / -49°`）。すべて共存できる
- 操作ガイドは盤面とパッドで文法を分ける。盤面は控えめ傾き楕円（`-12°`、白丸・色マス/同色数・手置きスートの各サイズに合わせ、1 箇所の短い重なり付き）。パッドは対象が元から持つ縁・白・影を淡いガイド色（`--guide-white` / `--guide-border` / `--guide-shadow`）にする（アニメなし）。範囲は、スート選択中（メモ ON/OFF 共通）は空きマス（最大時は候補通過マスのみ）と秘密数字ボタン、編集可能マス選択中はスートボタン（メモ ON の手置きスート時は非ガイド、最大時は配置候補のみ）に加えて消せる対象があるとき（メモ OFF の手置きスート／メモ ON のメモあり空きマス）は消すボタン、固定マスはなし、消す選択中は手置きスート（メモ ON 時はメモあり空きマス、サイズは空きマスと揃える）、秘密数選択中は全スートボタン。最小は操作ガイドを残したまま、関連マスとメモ補助を出さない
- モーダルはそれを開く画面の中に置く。画面を捨てると要素ごと消え、`App` では閉じない。共通殻は `Modal` の透明な `dialog` で、淡め有彩色 `::backdrop`（`--photo-shadow` 20%）、チル浮き 180ms、`dismiss` が真のときだけ右上角はみ出し丸の白バッジ閉じるボタン（シートのポラロイドと公約数共通）と背面タップ・Esc 閉じ（`closedby`）を提供する。本文は設定（ラジオ筐体：ヘッダーのみ上下極薄ツートン＋ボディフラット・赤印なし・実線区切り）、ヘルプ（ノート／レポート用紙：四辺無地余白＋テーマ連動方眼・細印刷枠・左上パンチ穴・全ページ CSS グリッド重ねによる最大高さ固定・フッター区切り線なし・枠と背景なしのワイド左右ボタン・導入最終頁は右下枠線＋太字「閉じる」）、フル履歴（既存ログ用紙準拠・上が過去下が最新・開いたとき最下段スクロール）がそれぞれ `Modal` を返す。設定とヘルプ一覧は `Header`、導入とルールのヘルプは `Play`、フル履歴は `Title`。`showModal(dialog)` は接続済みで閉じている dialog を開く。開く直前の処理は `beforetoggle` の `onShow`。ログの対象ステージは `LogModal.open` が持ってから開く。固定モーダルを引数なしで開くボタンは `command="show-modal"`、解放済み一覧が変わる `Header` のヘルプは `computed` で最新の `Help` へ追従させ `showModal` で開く。内側の閉じるは `command="close"`。殻がその `commandfor` を自分の dialog に付ける。ヘルプのページ送りは `Help` の中だけで、開くたびに最初のページへ戻しスクロール位置も先頭へ戻す
- ヘルプは 15 ページ。カタログ順は about, basic, assist, memo, size6, ルール系（jigsaw, none, knight, color-cell, color-link, color-sum, secret, secret-sum, secret-rank）, challenge。色リンクは異色・同色を `color-link` 1 ページへ統合し、プレイ中のルール付箋も異色・同色・混合いずれも「色リンク」1 枚に統一する。about は最初から解放済みで、開始時の対象には入れない。basic は全ステージの対象（操作方法は載せずルールのみ）。assist は A1 以外、memo は A1 / A2 以外のステージ開始で対象に加える（ステージの assist / memo フラグで決める）。領域・サイズ・各ルールは Spec、不等号か秘密和なら secret も対象。チャレンジ 4 段（Z1〜Z4）は `Stage.unlock: ['challenge']` でチャレンジページ（ランダム・デイリー兼用）を解放する。開始時に出すのは対象のうち未解放のものだけ。見たページは保存する。一覧は解放済みを数字と前後の矢印で見せ、端は無効のままアイコンは変えない。ヘッダーから開く最初のページは、選択画面では about、プレイでは secret、size6、basic の順で該当するもの。開始時だけ、戻るは先頭で無効、進むは最終ページで枠線＋太字の「閉じる」文字ボタンに入れ替わる。1ページの開始時は数字と戻るを出さず、右下に「閉じる」を残す。ルールのヘルプはその1ページだけで、数字も進むも戻るも出さない
- ヒントは、置いたマスが完成盤と違うなら「間違いがある」を付箋で示す。合っていれば、論理推論（裸単騎・隠れ単騎・6×6の空白枠・手がかり連動・交差制限・ペア・仮置き背理法・ナイトの利き）でスートが確定できる空きマスを探す（推論本体は `deduce.js`）。ヒントは仮置き深さ1・証明ステップ10までに制限し、それを超える場合や指すマスがない場合は「ここまでは順調です」とする。成功時は左端の濃い黄帯に白縁付きの答えスートを印字し、本文に 1 行の短い理由（裸単騎＝`{行|列|領域|…}を見ると他に候補がない`、隠れ単騎＝`{行|列|領域}を見るとここだけ`、ナイト／色マス／空白数／手がかり＝`〜で絞られる`、交差・ペア・仮置き＝`〜ため`。難易度星は出さない）を付箋で出す。交差・ペア・別マス仮置きの 3 パターンのみ盤面の補助マスに角丸照準を描き、付箋文中では `⬚` をインライン角丸照準アイコンとして参照する。確定空白は見ない。完成していれば何もしない。塗ったマスは盤が変わるまで残す。ヒントを押したら、マスを示したかにかかわらず `assistUsed` を立て、その時点の入力を保存する。サポート表示が最大のときは、スートボタンか盤面を押した時点でもアシスト利用にする（消すボタンと秘密数字のボタンは対象外）。付箋は自動では消えず、ヒントマスと同じく盤を操作するまで残る。矛盾マスの赤は盤の常時表示で、ヒントの正誤には使わない。関連マスとは別の表示
- WebMCP … `Play` がインスタンスごとに `registerFireRadioTools` を呼び、`document.modelContext` がある環境だけツールを登録する（`window.navigator.modelContext` は使わない）。`fire_radio_get_board` は生成中・失敗時は読み取り不可の状態を返し、`play` / `clear` / `review` では `cells`（`empty` / `blank` / スート）、`fixed`、1-based の領域 ID 行列（領域なしは `null`）、スート別の配置数と残り数、手がかり（色マス／色リンク／同色数／不等号／秘密和を 1-based の `{row,column}` へ変換）、盤に表示中の矛盾マス、手メモ、秘密ルール時だけ秘密数字候補メモ、`rules.base` と有効な `rules.active` を返す。`puzzle.completed` や解答、候補の自動計算、ヒント探索の結果は含めない。ルール文は Spec・領域・ナイト・各手がかり・秘密数字の意味を列挙し、4×4 は空白なし、6×6 は行・列・領域ごとにスート 4 種と空白 2 マスという完成条件を説明する。さらにプレイヤーが入力できるのはスートだけで空白入力は存在せず、6×6 では必要数のスートを置き切った後に残った未入力マスが空白として完成扱いになることを、盤面ツールの description と `rules.base` の両方に明記する。`fire_radio_highlight_cells` は `{ row, column }` の主マス 1 つと任意の `relatedCells` を受け取り、`createHint.highlight` で既存の黄色ヒント枠（主マスは四画枠、関連マスは四隅の角丸照準）だけを描く。付け替え時に古いヒント付箋は消し、盤操作で消える既存 effect に乗る。`markAssist`・`selection`・`input`・`saves` には触れず、解消後は拒否する。登録は同じ `AbortSignal` を渡し、`waitForToolsUntil` があれば登録完了 Promise を渡す。`Play` の破棄で `abort()`。非対応環境では no-op。`document.modelContext` の最小のアンビエント型は `src/types.d.ts`
- 論理推論（`deduce.js`）… 候補削除・確定・秘密数字パターン絞込みの依存を DAG で辿り、結論に至るユニークなステップ数（`steps`）と仮置き深さ（`assumeDepth`）を返す。現在はヒント（`hint.js` → `nextDeduction`）と難易度解析で使用。`analyzePuzzle(size, regions, knight, cells, clues, options?)` は開始盤から解ける限り 1 手ずつ進めて `solved` / `aborted` / `steps` / `maxSteps` / `totalSteps` / `maxAssumeDepth` を返す全体解析関数。`solved` は全スートが確定したかで、6×6 の空白マスは未確定のままでもよい。`maxSteps` を渡すと、1 手がその上限を超えた時点で `aborted: true` で打ち切る
- クリアはモーダルを出さず、その場で進捗・履歴を記録して途中保存を消し、選択を解除して盤面を `inert` にする。ポラロイド内に薄い白フラッシュ（`Photo.js`）を瞬間点灯しつつ背景同心円の中心から電波波紋を広げ、ポラロイド右下に角丸 `ON AIR` スタンプ（`OnAirStamp`）を押し、操作段を `ClearPad`（画面両端を突き抜ける 1 本の細めシンプル白ゆる波＋タイム有効時のみ白マーカー下線付き `TIME` / `BEST`＋上下極薄ツートンのツールボタン `マップへ` / `もう一問` / `お気に入り`〔チュートリアル以外〕 / `シェア`）へ入れ替える。「次のステージ」ボタンは置かず、マップへ戻って解放を確認する。「もう一問」は固定シード・デイリー以外のステージで `replayStage`（`route.replace`）により新シードで再開始する
- 設定は効果音、BGM、サポート表示の 3 項目。`app/model.js` の `settings` signal を直接読み書きし、`fire-radio.settings` に `{ support, sound, bgm }` を保存する。効果音と BGM は 10 刻み（0〜100）の目盛り横線＋左側太線＋無地の白い長細矩形つまみ（ミュートボタン・数値表示なし）。assist が解放されるまでサポート表示は出さない。サポート表示は枠なし縦 3 段のラジオボタン（最小・標準・最大と各説明文）を縦線で繋ぎ、選択中＝白丸・非選択＝中点で示す。既定は効果音／BGM 100、サポート表示 標準。音量は効果音 4 枠・BGM 2 枠のチャンネルへ反映し、効果音スライダー変更時は `se.click` でプレビュー再生する
- メモだけがオン／オフ。開始時は選択なし。選択はスート、消す、秘密数字、マスのどれか1つ。選択中の同じ対象をもう一度押すと外れる
- スート選択かつメモオフなら空きへ置く。同じスートなら空に戻し、別スートなら置き換える。メモオンなら空きマスのそのスート候補だけをトグルする。スートが入っているマスと固定マスは変えない。消す選択中はメモオフなら手置きスートだけ、メモオンなら手メモだけを消す。メモオンでスート入りのマスを押してもスートは残り、隠れた手メモだけ消える。マス選択中の消すも同じ対象で、実行後に選択解除
- 手メモのうち、いまの盤では置けないものはメモ補助で淡色表示する。メモ自体は標準では不透明。サポート表示が最小なら淡色表示しない。プレイヤーが消していない限り残す。盤面では4種とも白丸の下側に、スートごとの固定位置で下弦に並べる。同色数の数字と重ならない半径にする。判定は行・列・領域・ナイト・色マス・色リンク・同色数・不等号・秘密和だけ見る（`candidates`）
- スート選択中に 1〜4 を押すと、そのスートの秘密数字候補をトグルする。秘密数選択中にスートを押すと、そのスートの候補をトグルする。秘密数は同じものを再度押すと解除。候補の初期値は 1〜4 がすべて残っている。アプリは絞らない
- 「元に戻す」は、置いた・消した・メモのトグル・秘密数字のトグルを操作順に戻す。履歴がなければ無効。選択は解除する

## 見た目

- 方向性とモチーフは [`DESIGN.md`](./DESIGN.md)。見た目・デザインの相談はこのメモを先に読む。以下は実装のいまの見た目
- ページ背景の描画は各画面の `Background` に一本化する（`body` は下地色 `#fff` のみ、方眼刻みは `html` の `--grid-size: 1.5rem` を共有）。プレイの背面は `play/Background`（画面全体の淡い空グラデ＋白方眼＋地図・レーダーの同心円）。盤面は `Photo`（白いポラロイド枠＋エリアテーマの `--photo-shadow` によるフラット影）にまとめ、中に `Sky`（`shared/sky-svg.js` の直交 4 層 SVG 風景を area・ステージキー・シードで描く 1 枚の `<img>`）と盤面、下余白に `StageTitle`、上フチに少し重ねて `Rules` の付箋を貼る。タイトルの背面は `title/Background`（最後プレイエリア連動の淡め空＋淡い白方眼ドット＋細い 45° 斜線ストライプ＋全クリ／完全クリア時の星演出）で、その上に `.body` の生成り白方眼ノートを載せる
- タイトル画面のロゴ（`TitleLogo`）はヘッダー内に入れず、雲（`.header` `z-index: 25`）および初回アクティベート暗幕（`z-index: 1000`）より手前の中央固定 `.hero-logo`（`z-index: 1010`、`pointer-events: none`、縦 `top: 4.2rem`・横 `top: 1.5rem`）と左上固定の `.dock-logo`（`z-index: 28`、`top: 0.3rem`・`left: 0.45rem`・`scale(0.5)`・タップでページ最上部へ戻る `Button`）の 2 箇所を置く。`@supports (animation-timeline: scroll(root))` で `@property --logo-docked` を `4.5rem..4.6rem` の `steps(1, end)` で 2 値切替して `opacity` を 200ms `transition` させつつ、`.hero-logo` の移動・縮小（`1.5rem..4.8rem`）を別キーフレームで組み合わせる（スクロール不可時や非対応時は中央ロゴのみ表示）。書体は `Stick No Bills 600`（`font-size: 3.5rem`・縦横共通、320px 幅でテキストが収まり楕円のはみ出しは許容）、2 色（`FIRE`＋`♥♦`＝`#dc3545`、`RADIO`＋`-11°` 極細楕円＋`♠♣`＝最後プレイエリアの `photoShadow` 連動）、1 層白縁（文字 `stroke-width: 22`・楕円 `0.036em`・スート `8.5 / scale`）＋控えめ淡影。ノート `.body` は `align-self: start` で高さをコンテンツ任せにし、上部マージン（縦画面 `12.5rem`・横画面 `10.5rem`）を取って開始、下部クリアランスは外側マージン（縦画面 `6.5rem`・横画面 `5rem`）で確保する。スクロールするとロゴ・雲の下へ潜る
- ステージマップは地形。6 列の CSS グリッドに `grid-row` / `grid-column` で手動配置し、置いたセルだけが地形になる（グリッドは埋め尽くさない、折り返さない）。セル間の `gap` は 0、角丸なし。各セルは `aspect-ratio: 1` の正方形で、セル自体は透明のまま、SVG のリンク層・マーカー層がエリア間の手書き蛇行曲線点線（海峡は水色マーカー帯併記）・半透過の 4 画枠線・ずらし面を描く。境界線は 1 マス = 100 単位の座標系で、外周は太め・同エリアの境目は細めにし、外側に開いた角は丸める。接続判定はステージ同士だけで、ラベル・ステッカーは地形に含めない。ラベルはステージではなく、エリア定義の `code` / `label` / `note` からテーマ色の付箋（エリア記号＋エリア名＋6×6 出現後の `4×4` / `6×6` 注記）を重ね、空き余白にはエリア展開連動のフィールドマップ・ステッカー（`MapSticker`）を重ねる。ロックは鍵なしの白抜き枠線のみ、非表示は DOM ごと出さない。選べるステージはエリア記号込みのステージ名（`A1` / `B1` / `B1+` / `B1ex` 等）とサブタイトルを最初から出し、未プレイ（初回）は左上角にあせた朱の `NEW` シールを小さく貼る。クリアは右上の朱赤ミニクリア印 `MiniClearStamp`（`assisted`＝二重縁の丸、`clean`＝二重縁の丸み星。`ON` 文字なし）
- ステージのタイルは `.cell.stage` が持ち、中の `Button` は透明で名前と印だけを置く。Button のスタイルは要素セレクタ（`.stage > button`）か外側のセルに置く
- ステージの操作パネルは `Modal` ではない常時 fixed の `StageSheet`（`screenReady` 後に表示）。ラジオユニット（灰液晶・スピーカードット・小丸 `RESTART`〔セーブあり時・デイリー当日クリア済み時に有効〕・カプセル `PLAY`）を常に出し、上にログ用紙と選択中ポラロイドを積む。横画面は 2 カラム枠（37.15rem）の右端（15.2rem・ノート右端へ 1rem 重ねる）の下端にログ→ポラロイド→ラジオの順で固定し、縦画面は下端に基本幅（足りなければ縮む）でラジオユニット＋左ミニポラロイド＋右ログメモ紙片を置く。暗幕・ハンドルは持たず、開いたままマップのステージを選べる。ポラロイド右上の丸い閉じるボタンで選択解除し、`PLAY` で開始（保存があれば `RESTART` と `|▶`）
- マップは条件でセルが増えると縦に伸びる。ヘッダーとロゴは上に残り、マップだけがその下を通る
- 画面の向きは `@media (orientation: landscape)`（幅ではなく縦横比）。縦画面は1カラムで、プレイはヘッダー、ポラロイド（上フチ付箋＋盤＋下キャプション）、操作段、タイトルはヘッダーの下にロゴとマップ。横画面は2カラムで、プレイはポラロイド（付箋含む）とその右に操作段（9.5rem）、タイトルはマップ（残り幅）とその右に 15.2rem のシート。ヘッダーは横画面でも上。大きさは高さで切らず、rem 幅（盤 20rem、操作段 9.5rem、タイトルのノート 22.4rem / 横枠 37.15rem・シート 15.2rem など）で決めて入りきらない分はページごとスクロールする
- ページは shell を持たない。画面全体がページで、盤・マップ・操作段・シートは rem 幅（盤 20rem、操作段 9.5rem、タイトルのノート 22.4rem / 横枠 37.15rem・シート 15.2rem など）を持ち、`min(..., 100%)` と `margin-inline: auto` で中央に置く。ヘッダーとフッターは画面いっぱいに広がる。画面が広いと外側に余白ができるが、背景の方眼は画面全体に続く。タイトル・プレイとも `.page` を `min-height: 100dvh`（フォールバック `100vh`）の3段グリッド（`auto 1fr auto`）にし、`.header` を上端、`.footer` を下端に `position: sticky` で追従させ、入りきらない分は縦にスクロールする
- ルートのスタイル（`global.css`）… `box-sizing: border-box`、`html` と `body` の余白 0、`overscroll-behavior: none`、`html` に `scrollbar-gutter: stable`（スクロールバーの溝を常に確保）と `overflow-x: hidden`、共通の `--border` / `--note-shadow` / `--grid-size` と 3 書体変数（`--font-hand`: `Yusei Magic`、`--font-ui`: 組み込み UI ゴシック、`--font-print`: `Stick No Bills`）。`body` 既定は `--font-hand`（紙面の手書き・`ClearPad` の `TIME`/`BEST`・ログの日時以外・アイコンボタンのラベル・ヘルプ全体）、機材・システム表示（`Settings`・`StageSheet` の `.radio-unit`・`RankBar`・`SuitButton` 円弧・`BoardSkeleton`・`ActivateOverlay`・`Footer` バージョン表記）は `--font-ui`、タイトル・クリア印系・ログの日時／タイム（`TitleLogo`・`OnAirStamp`・`LogList` の日付／時間・`StageSheet` の `BEST` タイム）は `--font-print`（`font-weight: 600`）を使う（`NEW` 等のステッカー類はデザインごとに選択）。`line-height: 1`・`font-weight: 400`・`overflow-wrap: anywhere`・`user-select: none`・`touch-action: manipulation`・`cursor: default`、下地色は `#fff`（方眼は各画面の `Background` が描く）。長い文章（ヘルプ、設定の項目）は各所で `line-height` を 1.4〜1.5 に上げる
- ルートの `font-size` は画面の短辺に比例させる。`calc(14px + 1.4svmin)`。上限は設けない。縦画面サイズを維持しつつ横画面でもアドレスバー表示時に 1 画面へ収める。画面内の余白と文字は `rem` で、表示サイズの調整はこの 1 箇所に任せる（縦横のレイアウトは orientation で切り替える）
- 盤は 20rem の正方形（狭い画面では画面幅に合わせて縮む）。画面の高さでは切らない（入りきらなければスクロールする）。1 マスは `--cell: 1em`（`font-size: calc(100cqi / var(--size))`）で、静的な `BoardMarks` は 1 マス = 100 単位、`BoardOverlay` は 1 マス = 25×25 の viewBox 座標系
- 通常のボタンは背景も枠も持たない。押下中は 1px 下がって opacity 0.8。先祖が inert のボタンは disabled と同じ表示。操作段は縁取り＋シャドウ付きアイコンとマーカー付きラベルで、消す選択中は上移動 `-3px`＋ラベル下線を選択色、メモは `メモ ON` / `メモ OFF` ラベル切替。ヘッダーは縁取り付きアイコン（テーマの `--note-bg`）、モーダルは素のアイコン。IconButton は押下中に薄い背景も付く。文字ボタンの余白は親が決める。スートのボタンはオフホワイト上下極薄ツートンの 2 重円ダイヤルに `--border` 枠＋外周白縁＋不透明ソリッド影で、選択中は上端半月キャップ（濃い区切り線付き）
- 操作段は縦画面が盤の下、横画面が盤の右のカラム（9.5rem）。段は上から操作（元に戻す、消す、メモ、ヒント）、スート、数字（秘密数のときだけ）。縦画面の操作段は表示ボタン数（2〜4）に合わせて並び、横画面は操作段とスート段が2×2、数字段は4つ並び。スートの円は段の幅で決まり、アイコンは通常 52%（秘密数は 44%・上寄せ）、メモ中は `SuitMark` に置き換えて 24%（秘密数は 22%・上寄せ）、円弧の数字は 0.58rem
- 選択・ガイド・ヒント・矛盾の色は `global.css` の CSS 変数（`--select` / `--select-edge` / `--select-marker`、`--guide-white` / `--guide-border` / `--guide-shadow` / `--guide-marker`、`--hint-marker`、`--conflict-marker`）で定義し、エリアテーマ（`shared/themes.js`）が `themeStyleFor` で上書きする
- 盤面のマスは円形のタップ領域を持つ。メモは白丸の下弦、標準では不透明、同色数は極小四角シール（`ColorSum`）、スートボタンはメモ中にミニスート（`SuitMark`）へ置き換える。秘密数の数字段はオフホワイト上下極薄ツートン地に `--border` 枠＋細い外周白縁＋不透明ソリッド影の 4 連連結バー（9.5rem × 1.28rem）で、選択中は該当区画の上端キャップ。元に戻すは履歴がなければ無効
- ヒント付箋はポラロイド右下角へ角はみ出し・右上がり（`-2.6°`）で右からスライドして貼り、盤や Pad の操作を邪魔しないよう `pointer-events: none`。自動では消えず、盤を操作したらヒントマスと一緒に消す

## ルール（現状）

- 内部値は `-1` が未入力、`0` が空白、`1`〜`4` がスート。盤面は丸っこい SVG ステッカー（太め白縁＋細め灰縁）で、固定は濃ベタ・影なし、手置きは 3 層入れ子・影あり。スートの入力ボタンは円形で中央にスート、秘密ルールの盤では秘密数字の候補を円弧に出す。メモ中はスートボタンをミニスート（`SuitMark`）に置き換える。手メモは丸っこいミニスート SVG（濃色塗り＋白縁）。秘密数の数字段は 4 連連結バー
- 通常領域は 4×4 なら 2×2、6×6 なら横 3×縦 2。ジグソーなら盤の一辺と同じマス数の辺連結領域（4 または 6 マス）。領域なしなら行・列と残り数だけ。領域・行・列は各スート高々 1。通常／ジグソー／なしは排他
- 各スートの使用枚数はサイズから決まる。4×4 は各 4 枚。6×6 は各 6 枚で、各行・列・領域に空白が 2 マスずつ残る。完成盤はスートを順に、各行へ 1 個ずつ列を選んで置く。列・領域・ナイトで置けなければ戻す。4 種置き終わった余りが空白。埋まらなければ領域ごと引き直す
- ナイトは全体ルール。チェスのナイト先とスートの重複を禁止する
- 色マスは、そのマスに置けるスートを赤か黒の2種に限る。置ける空マスの手描き白小丸（`CellDot`）の中心をスート色（赤／黒）で塗り潰す（サイズは無色の小丸と同じ。同色数併用時も残す）。固定空白には置かない。盤面メモリに持つ（history には載せない）
- 色リンクは異色リンクと同色リンクの総称。異色リンクは縦横に隣接する 2 マスの中心を線で結び、色が違うことを示す。同色リンクは斜めに隣接する 2 マスの中心を線で結び、色が同じことを示す。線は白の細い破線で、小丸より下に置く。見た目は同じで、向きが意味を持つ。盤面メモリに持つ（history には載せない）
- 同色数は、そのマスを中心にした 3×3（自分を含む）のうち同色の数。最低 1。数字に独立した色はなく、基準はマスのスート。スートが空のあいだは赤黒どちらでも読め、置いた色で確定する。数字は文字ギリギリの極小四角シール（`ColorSum`：白地・`--border` 細枠・`--note-shadow` 影・微傾き）で描き、空マスでは小丸に半分重ね、スート上では中心からわずかに左上へ重ねる。固定空白は色なしとして数えず、数字も置かない。色を指定して数える方は見送る。盤面メモリに持つ（history には載せない）
- 不等号は辺の中央に、小さい方へ向けた白縁の手描き細線の山で置く。秘密和は隣り合う 2 マスの秘密数字の和で、辺の中央に `Yusei Magic` 400 の白縁数字で出す。線も数字も濃い灰色（`--border`）。端点はどちらもスートで、空白のマスには付けない。同一辺に重なるときはスートを避けて辺（接線方向）に沿って 2 つ並列する。両ルールは別々に選べ、併用時は同じ秘密数字を共有する
- 不等号または秘密和の完成判定は盤面だけ。生成の一意性は盤面と秘密数字の組で見る。探索は候補の少ない空きマスからスートか空白を試し、置いたらピアの候補を消して矛盾を早く見つけ、行・列・領域・ナイトの占有を足して戻す。手がかりは範囲を外れたマスを返し、探索中は置いたマスが関わる色の手がかりと秘密数字のパターンだけを検査して枝を切り、葉では全体の有無を見る。探索とプレイで同じ判定を使う。手がかりは盤面メモリに持つ（history には載せない）
- ジグソーは盤を 4×4 なら 4 マス、6×6 なら 6 マスの辺連結領域に分ける。飛び地は禁止。4×4 は数字を置ける 5 種（2×4 の同じ向き、2×4 の上下違い、階段の L+Z が 2 つ、階段の T が 4 つ、L の渦巻き）から等確率で選び、回転か反転を 1 つ付ける。直線、2×2、数字を置けない L+Z と T が 2 つずつの階段は入れない。6×6 は種から隣の空きを広げ、詰まったらやり直す。直線や矩形は採用しない。ナイトなどで完成盤が作れなければ領域ごと引き直す。盤面メモリに持つ（history には載せない）
- 完成盤は各スートがサイズ枚ずつで、行・列・領域・ナイトの重複がなく、手がかりが成り立つこと（`isSolved`）。未入力の `-1` は枚数に入らない。`0` は空白。プレイの完成は `cells` が `completed` と一致すること
- 空白ヒントは書き換え不可で、印は置かない。置ける空マスだけ中央に白い小丸を出す。同色数でも小丸の大きさは変えない。盤に背景色はつけず、外枠は描かず、領域の白い区切りだけ盤の内側に残す。6×6 の完成解にある空白 12 マスから、一意解に必要な分だけ生成時に公開する。追加公開は将来のヒント開示機構で扱い、タイトルの独立ルールにはしない
- 開始盤は `start`、完成盤は `completed`、プレイ中の盤は `cells`。`start` と `cells` は `-1` が未入力、`0` が固定空白、`1`〜`4` がスート。`completed` に未入力はなく、穴を開ける前の盤。開始時は `start` をコピーし、穴に置いたスートだけを書き換える。消すときは `-1` に戻す。固定マスは `start` のまま残す。生成は穴を開ける前に `completed` へコピーする
- 問題は一意解になるようランダム生成。マスヒントを削ってから、色マス・異色・同色・同色数・不等号・秘密和は種類を混ぜてシャッフルし、一意性を保つ分まで減らす
- 難易度プロファイル … `Stage.profile` の `minTier` / `maxTier` / `minUsedClues` / `maxAttempts` / `keepLiveClues` を満たすまで、`seed + attempt * 0x9e3779b9` でシードを変えて `generatePuzzleParts` をやり直す。ヒントと同じ探索制限（深さ1・証明ステップ10）で `analyzePuzzle` し、`classifyHintSupport` が全ステップを説明可能と判定したものだけを採用する。プールは持たない。`keepLiveClues` は `stageList` が付け、Spec が手がかりルール（色マス・異色・同色・同色数・不等号・秘密和）を持つときは難易度にかかわらず true。true のときは、残した手がかりが開始盤でもう成り立っている種類に、削った手がかりのうち開始盤で成り立っていないものを種類ごとに 1 つ戻す。それでも欠ける種類があれば採用しない
- ヒントマスは書き換え不可。重複セルを表示

## 変更するとき

1. 生成・判定の振る舞いを変えたら、対象のモジュールの隣の `*.test.js` を更新する
2. 起動方法・対外向けの説明を変えたら **`README.md`** を更新する
3. 構成・約束を変えたら **このファイル** を更新する
4. アレンジルールを変えたら **`ARRANGE.md`** を更新する
5. 出し方の構成案を変えたら **`COURSE.md`** を更新する
6. 見た目・モチーフの方向性や判断基準を変えたら **`DESIGN.md`** を更新する
7. モダン Web 技術・CSS 機能を新たに採用／変更したら **`TECH.md`** を更新する
8. アセットの置き場・読み込み方を変えたら **`ASSETS.md`** を更新する

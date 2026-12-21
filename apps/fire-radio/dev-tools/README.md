# 開発用の難易度監査ツール

本番コードからは import しない、開発時だけの監査スクリプトです。Node から直接実行します。

```bash
node dev-tools/level-audit.js
node dev-tools/profile-audit.js
node dev-tools/volume-audit.js
node dev-tools/combo-audit.js
node dev-tools/challenge-audit.js
```

生成には本番と同じ `src/engine/generate.js`、判定には `analyzePuzzle` と `buildHintPlan` を使います。

## 一覧

- `audit-lib.js` … 共通処理。Spec 作成、生成、証明ステップ、ヒント文の成立、待ち時間シミュレーション。
- `level-audit.js` … 任意の Spec を L1/L2/L3 相当で監査する。tier、手数、手がかり使用数、成功率を見る。
- `profile-audit.js` … ルール別の `Stage.profile` 候補を、時間予算つきで監査する。
- `volume-audit.js` … 固定マス数を変えたバニラの段階を監査する。
- `combo-audit.js` … 4×4 / 6×6 の2〜3ルール組み合わせを広く監査する。
- `challenge-audit.js` … チャレンジの組み合わせ候補を監査する。

## 注意

- 出力は都度変わるため、成果物としてコミットしない。
- 監査結果を仕様へ反映したら、`COURSE.md` と `AGENTS.md` の該当箇所を更新する。
- 本番の生成は `Stage.profile` と `src/play/profile-generate.js` を通る。ツール側の再試行実装と混同しない。

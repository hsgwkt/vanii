/**
 * 進捗の純関数。signal は持たない。
 * ステージごとの記録は { played, clear, clears, clearDate, bestMs }。
 * clear はアシストあり 'assisted'、アシストなし 'clean'。
 * 記録と条件のキーは、どちらも不変のステージキー（4-normal-1 など）を使う。
 */

/**
 * 進捗を空に戻す。
 * @returns {Progress}
 */
export function emptyProgress() {
  return { stages: {}, openedAreas: [], lastStage: null };
}

/**
 * @param {Progress} progress
 * @param {string} key
 * @returns {StageRecord}
 */
export function recordOf(progress, key) {
  return progress.stages[key] ?? { played: false, clear: null, clears: 0, clearDate: null, bestMs: null };
}

/**
 * @param {Progress} progress
 * @param {string} key
 * @returns {Progress}
 */
export function markPlayed(progress, key) {
  const record = recordOf(progress, key);
  if (record.played && progress.lastStage === key) return progress;
  return { ...withRecord(progress, key, { ...record, played: true }), lastStage: key };
}

/**
 * アシストなしのクリアは、あとでアシストありに戻さない。
 * クリア回数は毎回加算する。
 * クリア日（clearDate）は初回クリア時に記録し、アシストなし（clean）へ昇格したときだけ上書きする。
 * ベストタイムは assisted のみの間は最速更新、clean 初回で無条件置き換え、以降は clean 限定で最速更新する。
 *
 * @param {Progress} progress
 * @param {string} key
 * @param {boolean} assisted
 * @param {{ date?: string, elapsedMs?: number | null }} [options]
 * @returns {Progress}
 */
export function markClear(progress, key, assisted, options = {}) {
  const record = recordOf(progress, key);
  const wasClean = record.clear === 'clean';
  const clear = assisted && !wasClean ? 'assisted' : 'clean';
  const clears = record.clears + 1;
  const updateDate = record.clear == null || (!wasClean && !assisted);
  const clearDate = updateDate && options.date != null ? options.date : record.clearDate;
  const bestMs = bestTime(record.bestMs, wasClean, assisted, options.elapsedMs).bestMs;
  return {
    ...withRecord(progress, key, {
      ...record,
      played: true,
      clear,
      clears,
      clearDate,
      bestMs,
    }),
    lastStage: key,
  };
}

/**
 * 今回のクリアでベストタイムが更新されるかを判定する（表示用の純関数）。
 *
 * @param {StageRecord} before
 * @param {boolean} assisted
 * @param {number | null | undefined} elapsedMs
 * @returns {boolean}
 */
export function isBestUpdate(before, assisted, elapsedMs) {
  return bestTime(before.bestMs, before.clear === 'clean', assisted, elapsedMs).updated;
}

/**
 * ベストタイムの次の値と、今回のクリアを BEST と表示するか。
 * 無効なタイム、または clean のあとの assisted は記録を変えない。
 * 最初の clean はタイムが同じでも BEST にする。同じ区分ではより短いときだけ更新する。
 *
 * @param {number | null | undefined} prevBest
 * @param {boolean} wasClean
 * @param {boolean} assisted
 * @param {number | null | undefined} elapsedMs
 * @returns {{ bestMs: number | null, updated: boolean }}
 */
function bestTime(prevBest, wasClean, assisted, elapsedMs) {
  const valid = sanitizeMs(elapsedMs);
  const prev = sanitizeMs(prevBest);
  if (valid == null || (wasClean && assisted)) return { bestMs: prev, updated: false };
  if (!wasClean && !assisted) return { bestMs: valid, updated: true };
  const updated = prev == null || valid < prev;
  return { bestMs: updated ? valid : prev, updated };
}

/**
 * @param {number | null | undefined} ms
 * @returns {number | null}
 */
function sanitizeMs(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return null;
  return Math.round(ms);
}

/**
 * @param {Progress} progress
 * @returns {number}
 */
export function clearCount(progress) {
  return Object.values(progress.stages).filter((record) => record.clear != null).length;
}

/**
 * 保存済みの進捗を stages と openedAreas 付きの形に戻す。すでに揃っていれば同じオブジェクトを返す。
 * ステージ表だけ欠けていても、展開済みエリアは残す。
 * @param {unknown} value
 * @returns {Progress}
 */
export function normalizeProgress(value) {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) {
    return emptyProgress();
  }
  const source = /** @type {{ stages?: unknown, openedAreas?: unknown, lastStage?: unknown }} */ (value);
  const stagesOk = source.stages != null && typeof source.stages === 'object' && !Array.isArray(source.stages);
  const areasOk = Array.isArray(source.openedAreas);
  const stageOk = source.lastStage == null || typeof source.lastStage === 'string';
  if (stagesOk && areasOk && stageOk) return /** @type {Progress} */ (value);
  return {
    stages: stagesOk ? /** @type {Progress['stages']} */ (source.stages) : {},
    openedAreas: areasOk ? /** @type {string[]} */ (source.openedAreas) : [],
    lastStage: typeof source.lastStage === 'string' ? source.lastStage : null,
  };
}

/**
 * 展開済みエリアに属するステージ総数（ロック中のステージも含む）。
 *
 * @param {Progress} progress
 * @param {Pick<Stage, 'area'>[]} stages
 * @returns {number}
 */
export function openedStageCount(progress, stages) {
  return stages.filter((stage) => isAreaOpened(progress, stage.area)).length;
}

/**
 * 全ステージのコンプリート段階を返す。
 * 未達成は 'none'、全ステージクリア済み（assisted 含む）は 'all'、全ステージアシストなしクリアは 'clean'。
 *
 * @param {Progress} progress
 * @param {Pick<Stage, 'key'>[]} stages
 * @returns {CompletionLevel}
 */
export function completionLevel(progress, stages) {
  if (stages.length === 0) return 'none';
  let allClean = true;
  for (const stage of stages) {
    const clear = recordOf(progress, stage.key).clear;
    if (clear == null) return 'none';
    if (clear !== 'clean') allClean = false;
  }
  return allClean ? 'clean' : 'all';
}

/**
 * ステージでタイムを記録・表示するか。
 * チュートリアル（tutorial）はタイム無し、それ以外の全エリアは最初から有効。
 *
 * @param {Pick<Stage, 'area'>} stage
 * @returns {boolean}
 */
export function hasStageTime(stage) {
  return stage.area !== 'tutorial';
}

/**
 * ローカル日付を YYYY.MM.DD 形式で返す（押印の日付用）。
 *
 * @param {Date} [now]
 * @returns {string}
 */
export function formatStampDate(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

/**
 * ISO 日時文字列をローカル日付 YYYY.MM.DD 形式へ整形する。
 *
 * @param {string} iso
 * @returns {string}
 */
export function formatIsoDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10).replaceAll('-', '.');
  return formatStampDate(date);
}

/**
 * 経過ミリ秒を MM:SS（1時間以上は H:MM:SS）へ整形する。
 *
 * @param {number} ms
 * @returns {string}
 */
export function formatDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * @param {Progress} progress
 * @param {StageCondition} condition
 * @returns {boolean}
 */
export function meets(progress, condition) {
  if ('played' in condition) return recordOf(progress, condition.played).played;
  if ('cleared' in condition) return recordOf(progress, condition.cleared).clear != null;
  if ('clean' in condition) return recordOf(progress, condition.clean).clear === 'clean';
  return clearCount(progress) >= condition.clears;
}

/**
 * 条件はすべて満たす必要がある。空なら常に満たす。
 * @param {Progress} progress
 * @param {StageCondition[] | undefined} conditions
 * @returns {boolean}
 */
export function meetsAll(progress, conditions) {
  return (conditions ?? []).every((condition) => meets(progress, condition));
}

/**
 * 条件を満たすか。エリアが開いていれば、満たさないステージはロック表示になる。
 * @param {Progress} progress
 * @param {Stage} stage
 * @returns {'hidden' | 'playable'}
 */
export function stageState(progress, stage) {
  return meetsAll(progress, stage.requires) ? 'playable' : 'hidden';
}

/**
 * 指定エリアに到達済み（エリア内にプレイ可能なステージが 1 つ以上ある）か。
 *
 * @param {Progress} progress
 * @param {Stage[]} stages
 * @param {string} area
 * @returns {boolean}
 */
export function isAreaReached(progress, stages, area) {
  if (area === 'tutorial') return true;
  return stages.some((stage) => stage.area === area && stageState(progress, stage) === 'playable');
}

/**
 * 指定エリアが展開済みか。チュートリアルを含め全エリアとも電波塔シグナルで展開する。
 *
 * @param {Progress} progress
 * @param {string} area
 * @returns {boolean}
 */
export function isAreaOpened(progress, area) {
  return progress.openedAreas.includes(area);
}

/**
 * 指定エリアを展開済みに記録する。
 *
 * @param {Progress} progress
 * @param {string} area
 * @returns {Progress}
 */
export function openArea(progress, area) {
  if (progress.openedAreas.includes(area)) return progress;
  return { ...progress, openedAreas: [...progress.openedAreas, area] };
}

/**
 * マップ上の表示状態（エリア単位表示＋未展開エリアの電波塔シグナル）。
 *
 * @param {Progress} progress
 * @param {Stage} stage
 * @param {Stage[]} stages
 * @param {StageArea} areaInfo
 * @returns {MapStageState}
 */
export function mapStageState(progress, stage, stages, areaInfo) {
  if (isAreaOpened(progress, stage.area)) {
    return stageState(progress, stage) === 'playable' ? 'playable' : 'locked';
  }
  if (stage.key === areaInfo.entryKey && isAreaReached(progress, stages, stage.area)) {
    return 'signal';
  }
  return 'hidden';
}

/**
 * 6×6 エリアが展開済み（4×4 / 6×6 注記を付箋へ出してよい）か。
 *
 * @param {Progress} progress
 * @param {Stage[]} stages
 * @returns {boolean}
 */
export function hasSize6Visible(progress, stages) {
  return stages.some((stage) => stage.spec.size === 6 && stage.area !== 'challenge' && isAreaOpened(progress, stage.area));
}

/**
 * 選べるステージの印。未プレイ 'new'、クリア 'assisted' / 'clean'、プレイ済みで未クリアは null。
 * @param {Progress} progress
 * @param {string} key
 * @returns {'new' | ClearLevel | null}
 */
export function markOf(progress, key) {
  const record = recordOf(progress, key);
  if (record.clear != null) return record.clear;
  return record.played ? null : 'new';
}

/**
 * @param {Progress} progress
 * @param {string} key
 * @param {StageRecord} record
 * @returns {Progress}
 */
function withRecord(progress, key, record) {
  return { ...progress, stages: { ...progress.stages, [key]: record } };
}

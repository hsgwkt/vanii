/**
 * プレイ履歴（交信ログ）の純関数。signal は持たない。
 * 遊んだ (stage, seed) を時系列（最新先頭）で保持し、クリア時にはクリア情報を追記する。
 * 上限超過時はお気に入り登録済みを残し、古い非お気に入りから切り捨てる。
 */

export const MAX_HISTORY_ENTRIES = 1000;

/**
 * @returns {PlayHistory}
 */
export function emptyHistory() {
  return { entries: [] };
}

/**
 * 保存済みの履歴を配列付きの形に戻す。すでに配列なら同じオブジェクトを返す。
 * @param {unknown} value
 * @returns {PlayHistory}
 */
export function normalizeHistory(value) {
  if (value != null && typeof value === 'object' && Array.isArray(/** @type {{ entries?: unknown }} */ (value).entries)) {
    return /** @type {PlayHistory} */ (value);
  }
  return emptyHistory();
}

/**
 * 上限を超えた分を古い非お気に入りから削る。お気に入り登録済みの行は削らない。
 *
 * @param {HistoryEntry[]} entries
 * @returns {HistoryEntry[]}
 */
function trimEntries(entries) {
  let excess = entries.length - MAX_HISTORY_ENTRIES;
  if (excess <= 0) return entries;
  const drop = new Set();
  for (let i = entries.length - 1; i >= 0 && excess > 0; i--) {
    if (entries[i].favorite === true) continue;
    drop.add(i);
    excess -= 1;
  }
  return drop.size === 0 ? entries : entries.filter((_, i) => !drop.has(i));
}

/**
 * プレイ開始を記録する。同じ (stage, seed) の未クリア記録がすでにあれば重複させず先頭へ寄せる。
 *
 * @param {PlayHistory} history
 * @param {{ stage: string, seed: number, playedAt: string }} entry
 * @returns {PlayHistory}
 */
export function recordPlayStart(history, { stage, seed, playedAt }) {
  const entries = history.entries;
  const index = entries.findIndex((item) => item.stage === stage && item.seed === seed && item.clearedAt == null);
  if (index !== -1) {
    const existing = entries[index];
    if (index === 0) return history;
    const rest = entries.filter((_, i) => i !== index);
    return { entries: [{ ...existing, playedAt }, ...rest] };
  }
  /** @type {HistoryEntry} */
  const next = {
    stage,
    seed,
    playedAt,
    clearedAt: null,
    assisted: null,
    elapsedMs: null,
    favorite: false,
  };
  return { entries: trimEntries([next, ...entries]) };
}

/**
 * クリア情報を記録する。同じ (stage, seed) の未クリア記録があれば更新し、なければ新規追加する。
 *
 * @param {PlayHistory} history
 * @param {{ stage: string, seed: number, clearedAt: string, assisted: boolean, elapsedMs: number | null }} clear
 * @returns {PlayHistory}
 */
export function recordPlayClear(history, { stage, seed, clearedAt, assisted, elapsedMs }) {
  const entries = history.entries;
  const index = entries.findIndex((item) => item.stage === stage && item.seed === seed && item.clearedAt == null);
  const rounded = typeof elapsedMs === 'number' && Number.isFinite(elapsedMs) && elapsedMs >= 0 ? Math.round(elapsedMs) : null;
  if (index !== -1) {
    const existing = entries[index];
    const updated = {
      ...existing,
      clearedAt,
      assisted,
      elapsedMs: rounded,
    };
    const rest = entries.filter((_, i) => i !== index);
    return { entries: [updated, ...rest] };
  }
  /** @type {HistoryEntry} */
  const next = {
    stage,
    seed,
    playedAt: clearedAt,
    clearedAt,
    assisted,
    elapsedMs: rounded,
    favorite: false,
  };
  return { entries: trimEntries([next, ...entries]) };
}

/**
 * 指定の (stage, seed) のクリア済み記録を返す。なければ null。
 *
 * @param {PlayHistory} history
 * @param {string} stage
 * @param {number} seed
 * @returns {HistoryEntry | null}
 */
export function findClearedEntry(history, stage, seed) {
  const entries = history.entries;
  return entries.find((item) => item.stage === stage && item.seed === seed && item.clearedAt != null) ?? null;
}

/**
 * 既存のクリア記録より今回のクリアの方が良いか（clean 優先、同区分ならタイムが速い方）。
 *
 * @param {HistoryEntry} existing
 * @param {{ assisted: boolean, elapsedMs: number | null }} next
 * @returns {boolean}
 */
function isBetterClear(existing, next) {
  const prevClean = existing.assisted !== true;
  const nextClean = !next.assisted;
  if (prevClean && !nextClean) return false;
  if (!prevClean && nextClean) return true;
  if (next.elapsedMs == null) return false;
  if (existing.elapsedMs == null) return true;
  return next.elapsedMs < existing.elapsedMs;
}

/**
 * 同じ (stage, seed) を1行に統合し、より良いクリア記録だけを残す（デイリー向け）。
 * 戻り値は次の履歴と、残した行。既存の方が良い・同等なら履歴オブジェクトはそのまま、更新時はお気に入りを引き継ぐ。
 *
 * @param {PlayHistory} history
 * @param {{ stage: string, seed: number, clearedAt: string, assisted: boolean, elapsedMs: number | null }} clear
 * @returns {{ history: PlayHistory, entry: HistoryEntry }}
 */
export function recordBestClear(history, { stage, seed, clearedAt, assisted, elapsedMs }) {
  const entries = history.entries;
  const rounded = typeof elapsedMs === 'number' && Number.isFinite(elapsedMs) && elapsedMs >= 0 ? Math.round(elapsedMs) : null;
  const index = entries.findIndex((item) => item.stage === stage && item.seed === seed && item.clearedAt != null);
  if (index === -1) {
    const next = recordPlayClear(history, { stage, seed, clearedAt, assisted, elapsedMs: rounded });
    const entry = findClearedEntry(next, stage, seed) ?? {
      stage,
      seed,
      playedAt: clearedAt,
      clearedAt,
      assisted,
      elapsedMs: rounded,
      favorite: false,
    };
    return { history: next, entry };
  }
  const existing = entries[index];
  if (!isBetterClear(existing, { assisted, elapsedMs: rounded })) return { history, entry: existing };
  /** @type {HistoryEntry} */
  const updated = {
    ...existing,
    clearedAt,
    assisted,
    elapsedMs: rounded,
  };
  const rest = entries.filter((_, i) => i !== index);
  return { history: { entries: [updated, ...rest] }, entry: updated };
}

/**
 * 指定のクリア記録がお気に入り登録済みかを返す。
 *
 * @param {PlayHistory} history
 * @param {{ stage: string, seed: number, clearedAt: string }} target
 * @returns {boolean}
 */
export function isFavorite(history, { stage, seed, clearedAt }) {
  const entries = history.entries;
  return entries.some((item) => item.stage === stage && item.seed === seed && item.clearedAt === clearedAt && item.favorite === true);
}

/**
 * 指定のクリア記録のお気に入り登録をトグルする。一致する記録がなければ同じ history を返す。
 *
 * @param {PlayHistory} history
 * @param {{ stage: string, seed: number, clearedAt: string }} target
 * @returns {PlayHistory}
 */
export function toggleFavorite(history, { stage, seed, clearedAt }) {
  const entries = history.entries;
  const index = entries.findIndex((item) => item.stage === stage && item.seed === seed && item.clearedAt === clearedAt);
  if (index === -1) return history;
  const next = entries.slice();
  next[index] = { ...next[index], favorite: next[index].favorite !== true };
  return { entries: trimEntries(next) };
}

/**
 * 全体（stageKey が空）または指定ステージの履歴を新しい順で返す。
 *
 * @param {PlayHistory} history
 * @param {string} stageKey
 * @returns {HistoryEntry[]}
 */
export function entriesFor(history, stageKey) {
  const entries = history.entries;
  return stageKey === '' ? entries : entries.filter((item) => item.stage === stageKey);
}

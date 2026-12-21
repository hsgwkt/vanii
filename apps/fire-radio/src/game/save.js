/**
 * 途中経過の保存の純関数。signal は持たない。
 * 保存はステージキーごとに1件だけ持つ。同じステージは上書きし、シードは使うときの照合に使う。
 */

/**
 * @returns {Saves}
 */
export function emptySaves() {
  return { stages: {} };
}

/**
 * 保存済みの途中経過をステージ表付きの形に戻す。すでに表なら同じオブジェクトを返す。
 * @param {unknown} value
 * @returns {Saves}
 */
export function normalizeSaves(value) {
  if (value != null && typeof value === 'object') {
    const stages = /** @type {{ stages?: unknown }} */ (value).stages;
    if (stages != null && typeof stages === 'object' && !Array.isArray(stages)) return /** @type {Saves} */ (value);
  }
  return emptySaves();
}

/**
 * @param {Saves} saves
 * @param {string} key
 * @returns {SaveRecord | null}
 */
export function saveOf(saves, key) {
  return saves.stages[key] ?? null;
}

/**
 * 同じステージの保存は上書きする。
 * @param {Saves} saves
 * @param {string} key
 * @param {SaveRecord} record
 * @returns {Saves}
 */
export function writeSave(saves, key, record) {
  return { ...saves, stages: { ...saves.stages, [key]: record } };
}

/**
 * 保存がなければ同じ値を返す。
 * @param {Saves} saves
 * @param {string} key
 * @returns {Saves}
 */
export function dropSave(saves, key) {
  if (saves.stages[key] == null) return saves;
  const stages = { ...saves.stages };
  delete stages[key];
  return { ...saves, stages };
}

/**
 * シードの合う保存だけを返す。別のシードの保存は使わない。
 * @param {Saves} saves
 * @param {string} key
 * @param {number} seed
 * @returns {SaveRecord | null}
 */
export function resumeOf(saves, key, seed) {
  const record = saveOf(saves, key);
  return record != null && record.seed === seed ? record : null;
}

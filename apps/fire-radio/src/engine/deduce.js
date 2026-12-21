import { candidates } from './board.js';
import { digitRankPatterns } from './digit.js';
import { getGrid } from './grid.js';
import { buildHouses, buildPeers } from './houses.js';
import { ALL_RANKS_MASK, RANK_PATTERN_COUNT, initialRankMask, rankPairOk } from './rank.js';
import { LOWEST_BIT, POPCOUNT } from './bits.js';

const ALL_CAND_MASK = 0b11111;
const ALL_SUITS_MASK = 0b11110;
const RED_MASK = (1 << 2) | (1 << 3);
const BLACK_MASK = (1 << 1) | (1 << 4);

/** @type {Record<DeductionRule, number>} */
const RULE_WEIGHT = {
  'naked-single': 1,
  'hidden-single': 2,
  'blank-quota': 2,
  'clue-eliminate': 3,
  pointing: 4,
  pair: 5,
  assume: 6,
  contradiction: 6,
};

/**
 * @typedef {object} DeduceContext
 * @property {number} size
 * @property {number} cellCount
 * @property {number[] | null} regions
 * @property {boolean} knight
 * @property {Clue[]} clues
 * @property {boolean} hasSecret
 * @property {Grid} grid
 * @property {number[][]} houses
 * @property {number[][]} rowHouses
 * @property {number[][]} colHouses
 * @property {number[][]} regHouses
 * @property {number[][]} peers
 */

/**
 * @typedef {object} DeduceState
 * @property {number[]} cells
 * @property {Uint8Array} cands
 * @property {number} rankMask
 * @property {ProofStep[]} steps
 * @property {Int32Array} assignStep
 * @property {Int32Array} elimStep
 * @property {Int32Array} rankElimStep
 */

/**
 * @typedef {{ ok: true } | { ok: false, deps: number[] }} StepResult
 */

// ---- 公開 API ----

/**
 * 現在の盤面から論理的に確定できるスートを探索し、仮置き深さが最も浅い段階（仮置きなしを最優先）の中で証明ステップ数が最小の 1 手を返す。
 * 確定できるスートが無ければ null。
 *
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cells
 * @param {Clue[]} clues
 * @param {{ maxAssumeDepth?: number }} [options]
 * @returns {Deduction | null}
 */
export function nextDeduction(size, regions, knight, cells, clues, options = {}) {
  const maxAssumeDepth = options.maxAssumeDepth ?? 2;
  const ctx = createContext(size, regions, knight, clues);
  const initial = createInitialState(ctx, cells);
  if (initial == null) return null;

  const base = cloneState(initial);
  const prop = propagate(ctx, base);
  if (!prop.ok) return null;

  return bestStep(ctx, base, cells, maxAssumeDepth);
}

/**
 * 直接推論を優先し、無ければ仮置きで 1 手探す。
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @param {number[]} initialCells
 * @param {number} maxAssumeDepth
 * @returns {Deduction | null}
 */
function bestStep(ctx, st, initialCells, maxAssumeDepth) {
  const direct = bestSuitDeduction(st, initialCells);
  if (direct != null || maxAssumeDepth <= 0) return direct;
  return searchByAssumption(ctx, st, initialCells, maxAssumeDepth);
}

/**
 * 開始盤面から確定できる限り 1 手ずつ進め、問題全体の解析結果を返す。
 *
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {number[]} cells
 * @param {Clue[]} clues
 * @param {{ maxAssumeDepth?: number, maxSteps?: number }} [options]
 * @returns {PuzzleAnalysis}
 */
export function analyzePuzzle(size, regions, knight, cells, clues, options = {}) {
  const maxAssumeDepth = options.maxAssumeDepth ?? 2;
  const stepLimit = options.maxSteps ?? Infinity;
  const ctx = createContext(size, regions, knight, clues);
  const current = cells.slice();
  /** @type {Deduction[]} */
  const steps = [];
  let maxSteps = 0;
  let totalSteps = 0;
  let maxAssumeDepthUsed = 0;
  let aborted = false;

  while (true) {
    const state = createInitialState(ctx, current);
    if (state == null) break;
    const prop = propagate(ctx, state);
    if (!prop.ok) break;

    const step = bestStep(ctx, state, current, maxAssumeDepth);
    if (step == null) break;

    if (step.steps > stepLimit) {
      if (step.steps > maxSteps) maxSteps = step.steps;
      aborted = true;
      break;
    }

    steps.push(step);
    current[step.index] = step.digit;
    if (step.steps > maxSteps) maxSteps = step.steps;
    totalSteps += step.steps;
    if (step.assumeDepth > maxAssumeDepthUsed) maxAssumeDepthUsed = step.assumeDepth;
  }

  const consistent = isConsistent(ctx, current);
  const solved = isSuitsPlaced(ctx, current, consistent);
  return {
    solved,
    aborted,
    steps,
    maxSteps,
    totalSteps,
    maxAssumeDepth: maxAssumeDepthUsed,
  };
}

/**
 * @param {DeduceContext} ctx
 * @param {number[]} current
 * @returns {boolean}
 */
function isConsistent(ctx, current) {
  const st = createInitialState(ctx, current);
  if (st == null) return false;
  return propagate(ctx, st).ok;
}

/**
 * 全スートが所定数だけ置かれているか。6×6 の空白マスは -1 のままでもよい
 * （スートが埋まれば残りは空白として確定する）。
 * @param {DeduceContext} ctx
 * @param {number[]} cells
 * @param {boolean} consistent
 */
function isSuitsPlaced(ctx, cells, consistent) {
  if (!consistent) return false;
  const counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < cells.length; i++) {
    const d = cells[i];
    if (d > 0) counts[d]++;
  }
  return counts[1] === ctx.size && counts[2] === ctx.size && counts[3] === ctx.size && counts[4] === ctx.size;
}

// ---- 状態とヘルパー ----

/**
 * @param {number} size
 * @param {number[] | null} regions
 * @param {boolean} knight
 * @param {Clue[]} clues
 * @returns {DeduceContext}
 */
function createContext(size, regions, knight, clues) {
  const cellCount = size * size;
  const grid = getGrid(size);
  const { rowHouses, colHouses, regHouses, houses } = buildHouses(size, regions);
  const cellIdxs = Array.from({ length: cellCount }, (_, i) => i);
  const peers = buildPeers(grid, regions, knight, cellIdxs);

  const hasSecret = clues.some((c) => c.kind === 'secret-rank' || c.kind === 'secret-sum');

  return {
    size,
    cellCount,
    regions,
    knight,
    clues,
    hasSecret,
    grid,
    houses,
    rowHouses,
    colHouses,
    regHouses,
    peers,
  };
}

/**
 * @param {DeduceContext} ctx
 * @param {number[]} cells
 * @returns {DeduceState | null}
 */
function createInitialState(ctx, cells) {
  const cands = new Uint8Array(ctx.cellCount);
  const assignStep = new Int32Array(ctx.cellCount).fill(-1);
  const elimStep = new Int32Array(ctx.cellCount * 5).fill(-1);
  const rankElimStep = new Int32Array(RANK_PATTERN_COUNT).fill(-1);

  for (let i = 0; i < ctx.cellCount; i++) {
    const value = cells[i];
    if (value >= 0) {
      cands[i] = 1 << value;
      continue;
    }
    const list = candidates(ctx.size, ctx.regions, ctx.knight, cells, ctx.clues, i);
    let mask = 0;
    for (let k = 0; k < list.length; k++) {
      const digit = list[k];
      if (ctx.size === 4 && digit === 0) continue;
      mask |= 1 << digit;
    }
    if (mask === 0) return null;
    cands[i] = mask;
  }

  let rankMask = ctx.hasSecret ? ALL_RANKS_MASK : 1;
  if (ctx.hasSecret) {
    rankMask = initialRankMask(ctx.clues, cells);
    if (rankMask === 0) return null;
  }

  return {
    cells: cells.slice(),
    cands,
    rankMask,
    steps: [],
    assignStep,
    elimStep,
    rankElimStep,
  };
}

/**
 * @param {DeduceState} st
 * @returns {DeduceState}
 */
function cloneState(st) {
  return {
    cells: st.cells.slice(),
    cands: new Uint8Array(st.cands),
    rankMask: st.rankMask,
    steps: st.steps.slice(),
    assignStep: new Int32Array(st.assignStep),
    elimStep: new Int32Array(st.elimStep),
    rankElimStep: new Int32Array(st.rankElimStep),
  };
}

/**
 * @param {DeduceState} st
 * @param {ProofStep} step
 * @returns {number}
 */
function pushStep(st, step) {
  const id = st.steps.length;
  st.steps.push(step);
  return id;
}

/**
 * 未記録 (-1) を除き、ユニークな依存ステップ ID だけをフィルタする。
 * @param {number[]} rawDeps
 * @returns {number[]}
 */
function uniqueDeps(rawDeps) {
  /** @type {number[]} */
  const out = [];
  for (let i = 0; i < rawDeps.length; i++) {
    const d = rawDeps[i];
    if (d >= 0 && !out.includes(d)) out.push(d);
  }
  return out;
}

/**
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @param {number} index
 * @param {number} digit
 * @param {DeductionRule} rule
 * @param {number[]} rawDeps
 * @param {'row' | 'col' | 'region'} [house]
 * @param {number} [houseIndex]
 */
function assignCell(ctx, st, index, digit, rule, rawDeps, house, houseIndex) {
  const stepId = pushStep(st, {
    rule,
    index,
    digit,
    cost: 1,
    deps: uniqueDeps(rawDeps),
    ...(house ? { house } : {}),
    ...(houseIndex != null ? { houseIndex } : {}),
  });
  st.cells[index] = digit;
  st.assignStep[index] = stepId;
  const oldMask = st.cands[index];
  for (let d = 0; d < 5; d++) {
    if (d !== digit && (oldMask & (1 << d)) !== 0) {
      st.elimStep[index * 5 + d] = stepId;
    }
  }
  st.cands[index] = 1 << digit;
  if (digit > 0) {
    const bit = 1 << digit;
    const peers = ctx.peers[index];
    for (let k = 0; k < peers.length; k++) {
      const peer = peers[k];
      if ((st.cands[peer] & bit) !== 0) {
        st.cands[peer] &= ~bit;
        st.elimStep[peer * 5 + digit] = stepId;
      }
    }
  }
}

/**
 * @param {DeduceState} st
 * @param {number} index
 * @param {number} digit
 * @param {number} stepId
 * @returns {boolean}
 */
function eliminateCand(st, index, digit, stepId) {
  const bit = 1 << digit;
  if ((st.cands[index] & bit) === 0) return false;
  st.cands[index] &= ~bit;
  st.elimStep[index * 5 + digit] = stepId;
  return true;
}

/**
 * マスの候補削除ステップ。mask に含まれる候補だけを対象にする。
 * @param {DeduceState} st
 * @param {number} index
 * @param {number} [mask] 既定は全候補
 * @returns {number[]}
 */
function elimDeps(st, index, mask = ALL_CAND_MASK) {
  /** @type {number[]} */
  const deps = [];
  const base = index * 5;
  for (let d = 0; d < 5; d++) {
    if ((mask & (1 << d)) === 0) continue;
    const s = st.elimStep[base + d];
    if (s !== -1) deps.push(s);
  }
  return deps;
}

// ---- 整合性と伝播 ----

/**
 * 候補が尽きたマス、各家のスート・空白の数、秘密数字パターンの矛盾を見る。
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {StepResult}
 */
function checkConsistency(ctx, st) {
  for (let i = 0; i < ctx.cellCount; i++) {
    if (st.cands[i] === 0) return { ok: false, deps: elimDeps(st, i) };
  }

  const houseRes = checkHouses(ctx, st);
  if (!houseRes.ok) return houseRes;

  if (ctx.hasSecret && st.rankMask === 0) {
    /** @type {number[]} */
    const deps = [];
    for (let p = 0; p < RANK_PATTERN_COUNT; p++) {
      const s = st.rankElimStep[p];
      if (s !== -1) deps.push(s);
    }
    return { ok: false, deps };
  }

  return { ok: true };
}

/**
 * 各家に各スートが高々 1 つ入れること、6×6 では空白が 2 つ入ることを見る。
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {StepResult}
 */
function checkHouses(ctx, st) {
  for (let h = 0; h < ctx.houses.length; h++) {
    const house = ctx.houses[h];
    for (let suit = 1; suit <= 4; suit++) {
      const bit = 1 << suit;
      let count = 0;
      let placed = 0;
      for (let k = 0; k < house.length; k++) {
        const idx = house[k];
        if ((st.cands[idx] & bit) !== 0) count++;
        if (st.cells[idx] === suit) placed++;
      }
      if (count === 0) {
        /** @type {number[]} */
        const deps = [];
        for (let k = 0; k < house.length; k++) {
          const s = st.elimStep[house[k] * 5 + suit];
          if (s !== -1) deps.push(s);
        }
        return { ok: false, deps };
      }
      if (placed > 1) {
        /** @type {number[]} */
        const deps = [];
        for (let k = 0; k < house.length; k++) {
          const idx = house[k];
          if (st.cells[idx] === suit && st.assignStep[idx] !== -1) deps.push(st.assignStep[idx]);
        }
        return { ok: false, deps };
      }
    }

    if (ctx.size === 6) {
      let blankPoss = 0;
      let placedBlanks = 0;
      for (let k = 0; k < house.length; k++) {
        const idx = house[k];
        if ((st.cands[idx] & 1) !== 0) blankPoss++;
        if (st.cells[idx] === 0) placedBlanks++;
      }
      if (blankPoss < 2) {
        /** @type {number[]} */
        const deps = [];
        for (let k = 0; k < house.length; k++) {
          const s = st.elimStep[house[k] * 5];
          if (s !== -1) deps.push(s);
        }
        return { ok: false, deps };
      }
      if (placedBlanks > 2) {
        /** @type {number[]} */
        const deps = [];
        for (let k = 0; k < house.length; k++) {
          const idx = house[k];
          if (st.cells[idx] === 0 && st.assignStep[idx] !== -1) deps.push(st.assignStep[idx]);
        }
        return { ok: false, deps };
      }
    }
  }
  return { ok: true };
}

/**
 * 優先度順に非仮置き推論を回す。
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {StepResult}
 */
function propagate(ctx, st) {
  while (true) {
    const ok = checkConsistency(ctx, st);
    if (!ok.ok) return ok;

    if (stepNakedSingles(ctx, st)) continue;
    if (stepHiddenSingles(ctx, st)) continue;
    if (ctx.size === 6 && stepBlankQuota(ctx, st)) continue;

    const clueRes = stepClues(ctx, st);
    if (!clueRes.ok) return clueRes;
    if (clueRes.changed) continue;

    if (ctx.regions != null && stepPointing(ctx, st)) continue;
    if (stepPairs(ctx, st)) continue;
    break;
  }
  return checkConsistency(ctx, st);
}

// ---- 推論規則 ----

/**
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {boolean}
 */
function stepNakedSingles(ctx, st) {
  let changed = false;
  for (let i = 0; i < ctx.cellCount; i++) {
    if (st.cells[i] !== -1) continue;
    const mask = st.cands[i];
    if (POPCOUNT[mask] !== 1) continue;
    const digit = LOWEST_BIT[mask];
    const deps = elimDeps(st, i, ALL_CAND_MASK & ~(1 << digit));
    assignCell(ctx, st, i, digit, 'naked-single', deps);
    changed = true;
  }
  return changed;
}

/**
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {boolean}
 */
function stepHiddenSingles(ctx, st) {
  for (let h = 0; h < ctx.houses.length; h++) {
    const house = ctx.houses[h];
    for (let suit = 1; suit <= 4; suit++) {
      const bit = 1 << suit;
      let target = -1;
      let count = 0;
      let already = false;
      for (let k = 0; k < house.length; k++) {
        const idx = house[k];
        if (st.cells[idx] === suit) {
          already = true;
          break;
        }
        if (st.cells[idx] === -1 && (st.cands[idx] & bit) !== 0) {
          target = idx;
          count++;
        }
      }
      if (already || count !== 1) continue;
      const houseRule = h < ctx.size ? 'row' : h < ctx.size * 2 ? 'col' : 'region';
      const houseIndex = h < ctx.size ? h : h < ctx.size * 2 ? h - ctx.size : h - ctx.size * 2;
      /** @type {number[]} */
      const deps = [];
      for (let k = 0; k < house.length; k++) {
        const idx = house[k];
        if (idx === target) continue;
        const s = st.elimStep[idx * 5 + suit];
        if (s !== -1) deps.push(s);
      }
      assignCell(ctx, st, target, suit, 'hidden-single', deps, houseRule, houseIndex);
      return true;
    }
  }
  return false;
}

/**
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {boolean}
 */
function stepBlankQuota(ctx, st) {
  for (let h = 0; h < ctx.houses.length; h++) {
    const house = ctx.houses[h];
    const houseRule = h < ctx.size ? 'row' : h < ctx.size * 2 ? 'col' : 'region';
    const houseIndex = h < ctx.size ? h : h < ctx.size * 2 ? h - ctx.size : h - ctx.size * 2;
    let placedBlanks = 0;
    /** @type {number[]} */
    const openBlanks = [];
    for (let k = 0; k < house.length; k++) {
      const idx = house[k];
      if (st.cells[idx] === 0) placedBlanks++;
      else if (st.cells[idx] === -1 && (st.cands[idx] & 1) !== 0) openBlanks.push(idx);
    }

    if (placedBlanks === 2 && openBlanks.length > 0) {
      /** @type {number[]} */
      const deps = [];
      for (let k = 0; k < house.length; k++) {
        const idx = house[k];
        if (st.cells[idx] === 0 && st.assignStep[idx] !== -1) deps.push(st.assignStep[idx]);
      }
      const stepId = pushStep(st, { rule: 'blank-quota', house: houseRule, houseIndex, cost: 1, deps: uniqueDeps(deps) });
      for (let k = 0; k < openBlanks.length; k++) {
        eliminateCand(st, openBlanks[k], 0, stepId);
      }
      return true;
    }

    if (placedBlanks + openBlanks.length === 2 && openBlanks.length > 0) {
      /** @type {number[]} */
      const deps = [];
      for (let k = 0; k < house.length; k++) {
        const idx = house[k];
        if ((st.cands[idx] & 1) === 0 && st.elimStep[idx * 5] !== -1) {
          deps.push(st.elimStep[idx * 5]);
        }
      }
      for (let k = 0; k < openBlanks.length; k++) {
        assignCell(ctx, st, openBlanks[k], 0, 'blank-quota', deps, houseRule, houseIndex);
      }
      return true;
    }
  }
  return false;
}

/**
 * 手がかりを 1 巡し、変更があれば返す。順序は手がかりの並び順。
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {{ ok: true, changed: boolean } | { ok: false, deps: number[] }}
 */
function stepClues(ctx, st) {
  if (ctx.hasSecret) {
    const secretRes = stepSecretClues(ctx, st);
    if (!secretRes.ok || secretRes.changed) return secretRes;
  }

  for (let c = 0; c < ctx.clues.length; c++) {
    const clue = ctx.clues[c];
    if (clue.kind === 'color-diff' || clue.kind === 'color-same') {
      const res = stepColorLink(clue, st, c);
      if (!res.ok || res.changed) return res;
    } else if (clue.kind === 'color-sum') {
      const res = stepColorSum(ctx, clue, st, c);
      if (!res.ok || res.changed) return res;
    }
  }

  return { ok: true, changed: false };
}

/**
 * 手がかりの端点から空白候補を外す。
 * @param {DeduceState} st
 * @param {number} index
 * @param {number} clue
 * @returns {boolean}
 */
function dropBlank(st, index, clue) {
  if ((st.cands[index] & 1) === 0) return false;
  const stepId = pushStep(st, { rule: 'clue-eliminate', index, clue, cost: 1, deps: [] });
  eliminateCand(st, index, 0, stepId);
  return true;
}

/**
 * 相手の色から見てあり得ない色の候補を外す。
 * @param {DeduceState} st
 * @param {number} target
 * @param {number} other
 * @param {boolean} keepRed
 * @param {boolean} keepBlack
 * @param {number} clue
 * @returns {boolean}
 */
function pruneColorCands(st, target, other, keepRed, keepBlack, clue) {
  const dropMask = (keepRed ? 0 : RED_MASK) | (keepBlack ? 0 : BLACK_MASK);
  if ((st.cands[target] & dropMask) === 0) return false;
  const stepId = pushStep(st, {
    rule: 'clue-eliminate',
    index: target,
    clue,
    cost: 1,
    deps: uniqueDeps(elimDeps(st, other, ALL_SUITS_MASK)),
  });
  for (let d = 1; d <= 4; d++) {
    if ((dropMask & (1 << d)) !== 0) eliminateCand(st, target, d, stepId);
  }
  return true;
}

/**
 * 色リンク 1 本の候補削除。
 * @param {ColorDiffClue | ColorSameClue} clue
 * @param {DeduceState} st
 * @param {number} clueId
 * @returns {{ ok: true, changed: boolean } | { ok: false, deps: number[] }}
 */
function stepColorLink(clue, st, clueId) {
  const same = clue.kind === 'color-same';
  const m1 = st.cands[clue.idx1];
  const m2 = st.cands[clue.idx2];
  const r1 = (m1 & RED_MASK) !== 0;
  const b1 = (m1 & BLACK_MASK) !== 0;
  const r2 = (m2 & RED_MASK) !== 0;
  const b2 = (m2 & BLACK_MASK) !== 0;

  // 端点の空白は初期で消えているが、安全のため除去
  if (dropBlank(st, clue.idx1, clueId) || dropBlank(st, clue.idx2, clueId)) return { ok: true, changed: true };

  const wantR1 = same ? r2 : b2;
  const wantB1 = same ? b2 : r2;
  if (pruneColorCands(st, clue.idx1, clue.idx2, wantR1, wantB1, clueId)) return { ok: true, changed: true };

  const wantR2 = same ? r1 : b1;
  const wantB2 = same ? b1 : r1;
  if (pruneColorCands(st, clue.idx2, clue.idx1, wantR2, wantB2, clueId)) return { ok: true, changed: true };

  return { ok: true, changed: false };
}

/**
 * 同色数 1 つの候補削除と矛盾。
 * @param {DeduceContext} ctx
 * @param {ColorSumClue} clue
 * @param {DeduceState} st
 * @param {number} clueId
 * @returns {{ ok: true, changed: boolean } | { ok: false, deps: number[] }}
 */
function stepColorSum(ctx, clue, st, clueId) {
  const neighbors = ctx.grid.aroundCellIdxs[clue.idx];
  let minR = 0;
  let maxR = 0;
  let minB = 0;
  let maxB = 0;
  for (let i = 0; i < neighbors.length; i++) {
    const mn = st.cands[neighbors[i]];
    const hasR = (mn & RED_MASK) !== 0;
    const hasB = (mn & BLACK_MASK) !== 0;
    const has0 = (mn & 1) !== 0;
    if (hasR && !hasB && !has0) minR++;
    if (hasR) maxR++;
    if (hasB && !hasR && !has0) minB++;
    if (hasB) maxB++;
  }

  const redTooMany = minR + 1 > clue.sum;
  const redTooFew = maxR + 1 < clue.sum;
  const blackTooMany = minB + 1 > clue.sum;
  const blackTooFew = maxB + 1 < clue.sum;
  const redOk = !redTooMany && !redTooFew;
  const blackOk = !blackTooMany && !blackTooFew;
  const centerMask = st.cands[clue.idx];
  const dropCenterMask = (centerMask & 1) | (redOk ? 0 : RED_MASK) | (blackOk ? 0 : BLACK_MASK);

  if ((centerMask & dropCenterMask) !== 0) {
    /** @type {number[]} */
    const deps = [];
    if (!redOk && (centerMask & RED_MASK) !== 0) {
      for (let i = 0; i < neighbors.length; i++) {
        const ni = neighbors[i];
        const mn = st.cands[ni];
        if (redTooMany && (mn & RED_MASK) !== 0 && (mn & (BLACK_MASK | 1)) === 0) {
          deps.push(...elimDeps(st, ni, BLACK_MASK | 1));
        } else if (redTooFew && (mn & RED_MASK) === 0) {
          deps.push(...elimDeps(st, ni, RED_MASK));
        }
      }
    }
    if (!blackOk && (centerMask & BLACK_MASK) !== 0) {
      for (let i = 0; i < neighbors.length; i++) {
        const ni = neighbors[i];
        const mn = st.cands[ni];
        if (blackTooMany && (mn & BLACK_MASK) !== 0 && (mn & (RED_MASK | 1)) === 0) {
          deps.push(...elimDeps(st, ni, RED_MASK | 1));
        } else if (blackTooFew && (mn & BLACK_MASK) === 0) {
          deps.push(...elimDeps(st, ni, BLACK_MASK));
        }
      }
    }
    const stepId = pushStep(st, { rule: 'clue-eliminate', index: clue.idx, clue: clueId, cost: 1, deps: uniqueDeps(deps) });
    for (let d = 0; d < 5; d++) {
      if ((dropCenterMask & (1 << d)) !== 0) eliminateCand(st, clue.idx, d, stepId);
    }
    if (st.cands[clue.idx] === 0) return { ok: false, deps: elimDeps(st, clue.idx) };
    return { ok: true, changed: true };
  }

  const centerSuits = st.cands[clue.idx] & ALL_SUITS_MASK;
  const allRed = centerSuits !== 0 && (centerSuits & BLACK_MASK) === 0;
  const allBlack = centerSuits !== 0 && (centerSuits & RED_MASK) === 0;
  if (allRed || allBlack) {
    const targetMask = allRed ? RED_MASK : BLACK_MASK;
    const otherMask = allRed ? BLACK_MASK | 1 : RED_MASK | 1;
    const need = clue.sum - 1;
    /** @type {number[]} */
    const forcedCells = [];
    /** @type {number[]} */
    const optional = [];
    /** @type {number[]} */
    const excludedCells = [];

    for (let i = 0; i < neighbors.length; i++) {
      const ni = neighbors[i];
      const mn = st.cands[ni];
      const canT = (mn & targetMask) !== 0;
      const canOther = (mn & otherMask) !== 0;
      if (canT && !canOther) forcedCells.push(ni);
      else if (canT && canOther) optional.push(ni);
      else excludedCells.push(ni);
    }

    if (forcedCells.length > need) {
      const deps = elimDeps(st, clue.idx, otherMask);
      for (let i = 0; i < forcedCells.length; i++) deps.push(...elimDeps(st, forcedCells[i], otherMask));
      return { ok: false, deps: uniqueDeps(deps) };
    }
    if (forcedCells.length + optional.length < need) {
      const deps = elimDeps(st, clue.idx, otherMask);
      for (let i = 0; i < excludedCells.length; i++) deps.push(...elimDeps(st, excludedCells[i], targetMask));
      return { ok: false, deps: uniqueDeps(deps) };
    }

    if (forcedCells.length === need && optional.length > 0) {
      const deps = elimDeps(st, clue.idx, otherMask);
      for (let i = 0; i < forcedCells.length; i++) deps.push(...elimDeps(st, forcedCells[i], otherMask));
      const stepId = pushStep(st, { rule: 'clue-eliminate', index: clue.idx, clue: clueId, cost: 1, deps: uniqueDeps(deps) });
      for (let i = 0; i < optional.length; i++) {
        const ni = optional[i];
        for (let d = 1; d <= 4; d++) {
          if ((targetMask & (1 << d)) !== 0) eliminateCand(st, ni, d, stepId);
        }
      }
      return { ok: true, changed: true };
    }

    if (forcedCells.length + optional.length === need && optional.length > 0) {
      const deps = elimDeps(st, clue.idx, otherMask);
      for (let i = 0; i < excludedCells.length; i++) deps.push(...elimDeps(st, excludedCells[i], targetMask));
      const stepId = pushStep(st, { rule: 'clue-eliminate', index: clue.idx, clue: clueId, cost: 1, deps: uniqueDeps(deps) });
      for (let i = 0; i < optional.length; i++) {
        const ni = optional[i];
        for (let d = 0; d < 5; d++) {
          if ((otherMask & (1 << d)) !== 0) eliminateCand(st, ni, d, stepId);
        }
      }
      return { ok: true, changed: true };
    }
  }

  return { ok: true, changed: false };
}

/**
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {{ ok: true, changed: boolean } | { ok: false, deps: number[] }}
 */
function stepSecretClues(ctx, st) {
  for (let c = 0; c < ctx.clues.length; c++) {
    const clue = ctx.clues[c];
    if (clue.kind !== 'secret-rank' && clue.kind !== 'secret-sum') continue;

    const idx1 = clue.kind === 'secret-rank' ? clue.greater : clue.idx1;
    const idx2 = clue.kind === 'secret-rank' ? clue.less : clue.idx2;
    const m1 = st.cands[idx1] & ALL_SUITS_MASK;
    const m2 = st.cands[idx2] & ALL_SUITS_MASK;

    let nextRankMask = st.rankMask;
    for (let p = 0; p < RANK_PATTERN_COUNT; p++) {
      if ((nextRankMask & (1 << p)) === 0) continue;
      const rank = digitRankPatterns[p];
      let ok = false;
      for (let d1 = 1; d1 <= 4 && !ok; d1++) {
        if ((m1 & (1 << d1)) === 0) continue;
        for (let d2 = 1; d2 <= 4; d2++) {
          if (d1 === d2 || (m2 & (1 << d2)) === 0) continue;
          if (rankPairOk(clue, rank, d1, d2)) {
            ok = true;
            break;
          }
        }
      }
      if (!ok) nextRankMask &= ~(1 << p);
    }

    if (nextRankMask !== st.rankMask) {
      /** @type {number[]} */
      const deps = [...elimDeps(st, idx1), ...elimDeps(st, idx2)];
      for (let p = 0; p < RANK_PATTERN_COUNT; p++) {
        if ((st.rankMask & (1 << p)) === 0 && st.rankElimStep[p] !== -1) deps.push(st.rankElimStep[p]);
      }
      const unique = uniqueDeps(deps);
      if (nextRankMask === 0) return { ok: false, deps: unique };
      const stepId = pushStep(st, { rule: 'clue-eliminate', clue: c, cost: 1, deps: unique });
      const dropped = st.rankMask & ~nextRankMask;
      for (let p = 0; p < RANK_PATTERN_COUNT; p++) {
        if ((dropped & (1 << p)) !== 0) st.rankElimStep[p] = stepId;
      }
      st.rankMask = nextRankMask;
      return { ok: true, changed: true };
    }

    let ok1 = 0;
    let ok2 = 0;
    for (let p = 0; p < RANK_PATTERN_COUNT; p++) {
      if ((st.rankMask & (1 << p)) === 0) continue;
      const rank = digitRankPatterns[p];
      for (let d1 = 1; d1 <= 4; d1++) {
        if ((m1 & (1 << d1)) === 0) continue;
        for (let d2 = 1; d2 <= 4; d2++) {
          if (d1 === d2 || (m2 & (1 << d2)) === 0) continue;
          if (rankPairOk(clue, rank, d1, d2)) {
            ok1 |= 1 << d1;
            ok2 |= 1 << d2;
          }
        }
      }
    }

    const drop1 = st.cands[idx1] & ~ok1;
    const drop2 = st.cands[idx2] & ~ok2;
    if (drop1 !== 0 || drop2 !== 0) {
      /** @type {number[]} */
      const deps = [...elimDeps(st, idx1), ...elimDeps(st, idx2)];
      for (let p = 0; p < RANK_PATTERN_COUNT; p++) {
        if ((st.rankMask & (1 << p)) === 0 && st.rankElimStep[p] !== -1) deps.push(st.rankElimStep[p]);
      }
      const stepId = pushStep(st, { rule: 'clue-eliminate', index: drop1 !== 0 ? idx1 : idx2, clue: c, cost: 1, deps: uniqueDeps(deps) });
      for (let d = 0; d < 5; d++) {
        if ((drop1 & (1 << d)) !== 0) eliminateCand(st, idx1, d, stepId);
        if ((drop2 & (1 << d)) !== 0) eliminateCand(st, idx2, d, stepId);
      }
      return { ok: true, changed: true };
    }
  }
  return { ok: true, changed: false };
}

/**
 * 交差制限 (Pointing / Claiming)。
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {boolean}
 */
function stepPointing(ctx, st) {
  if (!ctx.regions) return false;
  const regions = ctx.regions;

  // 領域 -> 行 / 列
  for (let rIdx = 0; rIdx < ctx.regHouses.length; rIdx++) {
    const reg = ctx.regHouses[rIdx];
    for (let suit = 1; suit <= 4; suit++) {
      const bit = 1 << suit;
      let row = -1;
      let sameRow = true;
      let col = -1;
      let sameCol = true;
      /** @type {number[]} */
      const locked = [];
      for (let k = 0; k < reg.length; k++) {
        const idx = reg[k];
        if (st.cells[idx] === suit) {
          locked.length = 0;
          break;
        }
        if (st.cells[idx] !== -1 || (st.cands[idx] & bit) === 0) continue;
        locked.push(idx);
        const r = ctx.grid.rowOf[idx];
        const c = ctx.grid.colOf[idx];
        if (row === -1) row = r;
        else if (row !== r) sameRow = false;
        if (col === -1) col = c;
        else if (col !== c) sameCol = false;
      }
      if (locked.length < 2) continue;

      if (sameRow) {
        const line = ctx.rowHouses[row];
        const targets = line.filter((idx) => regions[idx] !== rIdx && st.cells[idx] === -1 && (st.cands[idx] & bit) !== 0);
        if (targets.length > 0) {
          const deps = reg
            .filter((idx) => ctx.grid.rowOf[idx] !== row && st.elimStep[idx * 5 + suit] !== -1)
            .map((idx) => st.elimStep[idx * 5 + suit]);
          const stepId = pushStep(st, {
            rule: 'pointing',
            digit: suit,
            patternKind: 'region-line',
            region: rIdx,
            line: 'row',
            lineIndex: row,
            cells: locked,
            cost: 1,
            deps: uniqueDeps(deps),
          });
          for (const t of targets) eliminateCand(st, t, suit, stepId);
          return true;
        }
      }

      if (sameCol) {
        const line = ctx.colHouses[col];
        const targets = line.filter((idx) => regions[idx] !== rIdx && st.cells[idx] === -1 && (st.cands[idx] & bit) !== 0);
        if (targets.length > 0) {
          const deps = reg
            .filter((idx) => ctx.grid.colOf[idx] !== col && st.elimStep[idx * 5 + suit] !== -1)
            .map((idx) => st.elimStep[idx * 5 + suit]);
          const stepId = pushStep(st, {
            rule: 'pointing',
            digit: suit,
            patternKind: 'region-line',
            region: rIdx,
            line: 'col',
            lineIndex: col,
            cells: locked,
            cost: 1,
            deps: uniqueDeps(deps),
          });
          for (const t of targets) eliminateCand(st, t, suit, stepId);
          return true;
        }
      }
    }
  }

  // 行 / 列 -> 領域
  const lines = [...ctx.rowHouses, ...ctx.colHouses];
  for (let l = 0; l < lines.length; l++) {
    const line = lines[l];
    for (let suit = 1; suit <= 4; suit++) {
      const bit = 1 << suit;
      let regId = -1;
      let sameReg = true;
      /** @type {number[]} */
      const locked = [];
      for (let k = 0; k < line.length; k++) {
        const idx = line[k];
        if (st.cells[idx] === suit) {
          locked.length = 0;
          break;
        }
        if (st.cells[idx] !== -1 || (st.cands[idx] & bit) === 0) continue;
        locked.push(idx);
        const r = regions[idx];
        if (regId === -1) regId = r;
        else if (regId !== r) sameReg = false;
      }
      if (locked.length < 2 || !sameReg) continue;

      const reg = ctx.regHouses[regId];
      const lineSet = new Set(line);
      const targets = reg.filter((idx) => !lineSet.has(idx) && st.cells[idx] === -1 && (st.cands[idx] & bit) !== 0);
      if (targets.length > 0) {
        const deps = line
          .filter((idx) => regions[idx] !== regId && st.elimStep[idx * 5 + suit] !== -1)
          .map((idx) => st.elimStep[idx * 5 + suit]);
        const stepId = pushStep(st, {
          rule: 'pointing',
          digit: suit,
          patternKind: 'line-region',
          region: regId,
          line: l < ctx.size ? 'row' : 'col',
          lineIndex: l % ctx.size,
          cells: locked,
          cost: 1,
          deps: uniqueDeps(deps),
        });
        for (const t of targets) eliminateCand(st, t, suit, stepId);
        return true;
      }
    }
  }

  return false;
}

/**
 * 各家の裸のペアと隠れたペアを順に見る。
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @returns {boolean}
 */
function stepPairs(ctx, st) {
  for (let h = 0; h < ctx.houses.length; h++) {
    const house = ctx.houses[h];
    if (stepNakedPair(st, house)) return true;
    if (stepHiddenPair(st, house)) return true;
  }
  return false;
}

/**
 * 裸のペア（空白を含まない2スート）。
 * @param {DeduceState} st
 * @param {number[]} house
 * @returns {boolean}
 */
function stepNakedPair(st, house) {
  for (let a = 0; a < house.length; a++) {
    const ia = house[a];
    const ma = st.cands[ia];
    if (st.cells[ia] !== -1 || (ma & 1) !== 0 || POPCOUNT[ma] !== 2) continue;
    for (let b = a + 1; b < house.length; b++) {
      const ib = house[b];
      if (st.cells[ib] !== -1 || st.cands[ib] !== ma) continue;
      /** @type {number[]} */
      const targets = [];
      for (let k = 0; k < house.length; k++) {
        const ic = house[k];
        if (ic !== ia && ic !== ib && st.cells[ic] === -1 && (st.cands[ic] & ma) !== 0) {
          targets.push(ic);
        }
      }
      if (targets.length === 0) continue;
      /** @type {number[]} */
      const deps = [];
      for (let d = 0; d < 5; d++) {
        if ((ma & (1 << d)) !== 0) continue;
        if (st.elimStep[ia * 5 + d] !== -1) deps.push(st.elimStep[ia * 5 + d]);
        if (st.elimStep[ib * 5 + d] !== -1) deps.push(st.elimStep[ib * 5 + d]);
      }
      /** @type {number[]} */
      const pairDigits = [];
      for (let d = 1; d <= 4; d++) if ((ma & (1 << d)) !== 0) pairDigits.push(d);
      const stepId = pushStep(st, {
        rule: 'pair',
        cells: [ia, ib],
        digits: pairDigits,
        pairKind: 'naked',
        cost: 1,
        deps: uniqueDeps(deps),
      });
      for (const ic of targets) {
        for (let d = 1; d <= 4; d++) {
          if ((ma & (1 << d)) !== 0) eliminateCand(st, ic, d, stepId);
        }
      }
      return true;
    }
  }
  return false;
}

/**
 * 隠れたペア（2スートが同じ2マスに限られる）。
 * @param {DeduceState} st
 * @param {number[]} house
 * @returns {boolean}
 */
function stepHiddenPair(st, house) {
  /** @type {number[][]} */
  const places = [[], [], [], [], []];
  for (let suit = 1; suit <= 4; suit++) {
    const bit = 1 << suit;
    for (let k = 0; k < house.length; k++) {
      const idx = house[k];
      if (st.cells[idx] === suit) {
        places[suit] = [];
        break;
      }
      if (st.cells[idx] === -1 && (st.cands[idx] & bit) !== 0) places[suit].push(idx);
    }
  }

  for (let s1 = 1; s1 <= 4; s1++) {
    if (places[s1].length !== 2) continue;
    for (let s2 = s1 + 1; s2 <= 4; s2++) {
      if (places[s2].length !== 2) continue;
      if (places[s1][0] !== places[s2][0] || places[s1][1] !== places[s2][1]) continue;
      const ia = places[s1][0];
      const ib = places[s1][1];
      const pairMask = (1 << s1) | (1 << s2);
      if ((st.cands[ia] & ~pairMask) === 0 && (st.cands[ib] & ~pairMask) === 0) continue;

      /** @type {number[]} */
      const deps = [];
      for (let k = 0; k < house.length; k++) {
        const ic = house[k];
        if (ic === ia || ic === ib) continue;
        if (st.elimStep[ic * 5 + s1] !== -1) deps.push(st.elimStep[ic * 5 + s1]);
        if (st.elimStep[ic * 5 + s2] !== -1) deps.push(st.elimStep[ic * 5 + s2]);
      }
      const stepId = pushStep(st, {
        rule: 'pair',
        cells: [ia, ib],
        digits: [s1, s2],
        pairKind: 'hidden',
        cost: 1,
        deps: uniqueDeps(deps),
      });
      for (let d = 0; d < 5; d++) {
        if ((pairMask & (1 << d)) !== 0) continue;
        eliminateCand(st, ia, d, stepId);
        eliminateCand(st, ib, d, stepId);
      }
      return true;
    }
  }
  return false;
}

// ---- 証明 DAG ----

/**
 * roots から依存 DAG を辿り、minStepId 以降のステップ ID と総コスト、minStepId 未満の ID を返す。
 * @param {ProofStep[]} steps
 * @param {number[]} roots
 * @param {number} minStepId
 * @returns {{ ids: number[], cost: number, parentIds: number[] }}
 */
function collectDag(steps, roots, minStepId) {
  /** @type {Set<number>} */
  const visited = new Set();
  /** @type {Set<number>} */
  const parentIds = new Set();
  const stack = roots.slice();

  while (stack.length > 0) {
    const id = /** @type {number} */ (stack.pop());
    if (id < 0) continue;
    if (id < minStepId) {
      parentIds.add(id);
      continue;
    }
    if (visited.has(id)) continue;
    visited.add(id);
    const step = steps[id];
    for (let i = 0; i < step.deps.length; i++) {
      stack.push(step.deps[i]);
    }
  }

  const ids = [...visited].sort((a, b) => a - b);
  let cost = 0;
  for (let i = 0; i < ids.length; i++) cost += steps[ids[i]].cost;
  return { ids, cost, parentIds: [...parentIds] };
}

/**
 * 結論 stepId に至るまでに本当に使った証明ステップ一覧と総コストを DAG から収集する。
 * @param {DeduceState} st
 * @param {number} targetStepId
 * @returns {{ steps: number, maxWeight: number, proof: ProofStep[] }}
 */
function buildProof(st, targetStepId) {
  const { ids, cost } = collectDag(st.steps, [targetStepId], 0);
  let maxWeight = 0;
  const proof = ids.map((id) => {
    const step = st.steps[id];
    const w = RULE_WEIGHT[step.rule];
    if (w > maxWeight) maxWeight = w;
    return step;
  });
  return { steps: cost, maxWeight, proof };
}

/**
 * 子状態での矛盾証明から、子ステップ数・サブ証明・親への依存を抽出する。
 * @param {DeduceState} child
 * @param {number} baseStepCount
 * @param {number[]} rawDeps
 * @returns {{ subCost: number, subProof: ProofStep[], parentDeps: number[] }}
 */
function extractChildContradiction(child, baseStepCount, rawDeps) {
  const { ids, cost, parentIds } = collectDag(child.steps, rawDeps, baseStepCount);
  return { subCost: cost, subProof: ids.map((id) => child.steps[id]), parentDeps: parentIds };
}

/**
 * 初期状態から新たに確定したスートマスのうち、最小コストのものを返す。
 * @param {DeduceState} st
 * @param {number[]} initialCells
 * @param {number} [assumeDepth]
 * @returns {Deduction | null}
 */
function bestSuitDeduction(st, initialCells, assumeDepth = 0) {
  /** @type {{ deduction: Deduction, maxWeight: number } | null} */
  let best = null;

  for (let i = 0; i < initialCells.length; i++) {
    if (initialCells[i] !== -1) continue;
    const digit = st.cells[i];
    if (digit <= 0) continue;
    const stepId = st.assignStep[i];
    if (stepId < 0) continue;
    const { steps, maxWeight, proof } = buildProof(st, stepId);
    const candidate = {
      deduction: { index: i, digit, steps, assumeDepth, proof },
      maxWeight,
    };
    if (best == null || isBetterCandidate(candidate, best)) {
      best = candidate;
    }
  }

  return best ? best.deduction : null;
}

/**
 * @param {{ deduction: Deduction, maxWeight: number }} a
 * @param {{ deduction: Deduction, maxWeight: number }} b
 * @returns {boolean}
 */
function isBetterCandidate(a, b) {
  if (a.deduction.assumeDepth !== b.deduction.assumeDepth) {
    return a.deduction.assumeDepth < b.deduction.assumeDepth;
  }
  if (a.deduction.steps !== b.deduction.steps) {
    return a.deduction.steps < b.deduction.steps;
  }
  if (a.maxWeight !== b.maxWeight) {
    return a.maxWeight < b.maxWeight;
  }
  return a.deduction.index < b.deduction.index;
}

// ---- 仮置き探索 ----

/**
 * 仮置き深さ depth = 1..maxDepth の反復深化で背理法を探す。
 * @param {DeduceContext} ctx
 * @param {DeduceState} base
 * @param {number[]} initialCells
 * @param {number} maxDepth
 * @returns {Deduction | null}
 */
function searchByAssumption(ctx, base, initialCells, maxDepth) {
  for (let depth = 1; depth <= maxDepth; depth++) {
    const found = tryAssumptionDepth(ctx, base, initialCells, depth);
    if (found != null) return found;
  }
  return null;
}

/**
 * @typedef {object} Refutation
 * @property {number} index
 * @property {number} digit
 * @property {number} subCost
 * @property {ProofStep[]} subProof
 * @property {number[]} parentDeps
 */

/**
 * @param {DeduceContext} ctx
 * @param {DeduceState} st
 * @param {number} depth
 * @returns {Refutation[]}
 */
function collectRefutations(ctx, st, depth) {
  /** @type {Refutation[]} */
  const list = [];

  for (let i = 0; i < ctx.cellCount; i++) {
    if (st.cells[i] !== -1) continue;
    const mask = st.cands[i];
    if (POPCOUNT[mask] < 2) continue;

    for (let d = 0; d < 5; d++) {
      if ((mask & (1 << d)) === 0) continue;
      const ref = refuteCandidate(ctx, st, i, d, depth);
      if (ref != null) list.push(ref);
    }
  }

  list.sort((a, b) => a.subCost - b.subCost || a.index - b.index || a.digit - b.digit);
  return list;
}

/**
 * 背理法の結果をステップとして記録し、候補を 1 つ削除する。
 * @param {DeduceState} st
 * @param {Refutation} ref
 */
function applyRefutation(st, ref) {
  const stepId = pushStep(st, {
    rule: 'contradiction',
    index: ref.index,
    digit: ref.digit,
    cost: 1 + ref.subCost,
    deps: uniqueDeps(ref.parentDeps),
    subProof: ref.subProof,
  });
  eliminateCand(st, ref.index, ref.digit, stepId);
}

/**
 * 「index = digit」と仮定して深さ depth 以内で矛盾するか調べる。
 * @param {DeduceContext} ctx
 * @param {DeduceState} parent
 * @param {number} index
 * @param {number} digit
 * @param {number} depth
 * @returns {Refutation | null}
 */
function refuteCandidate(ctx, parent, index, digit, depth) {
  const baseStepCount = parent.steps.length;
  // baseStepCount 以降を子状態独自の証明ステップとして区別する
  const child = cloneState(parent);
  assignCell(ctx, child, index, digit, 'assume', []);

  const prop = propagate(ctx, child);
  if (!prop.ok) {
    const { subCost, subProof, parentDeps } = extractChildContradiction(child, baseStepCount, prop.deps);
    return { index, digit, subCost, subProof, parentDeps };
  }

  if (depth <= 1) return null;

  // ネストした仮置き: 子状態でさらに depth - 1 の背理法を進めて矛盾に到達できるか
  while (true) {
    const subRefs = collectRefutations(ctx, child, depth - 1);
    if (subRefs.length === 0) return null;
    applyRefutation(child, subRefs[0]);
    const nextProp = propagate(ctx, child);
    if (!nextProp.ok) {
      const { subCost, subProof, parentDeps } = extractChildContradiction(child, baseStepCount, nextProp.deps);
      return { index, digit, subCost, subProof, parentDeps };
    }
  }
}

/**
 * 指定した仮置き深さでスート確定マスを探す。
 * 1つの矛盾削除で即スート確定するルートがあれば、そのうち最小ステップのものを返す。
 * 複数回の矛盾削除の重ね合わせでようやくスート確定する場合も順次適用して探す。
 *
 * @param {DeduceContext} ctx
 * @param {DeduceState} base
 * @param {number[]} initialCells
 * @param {number} depth
 * @returns {Deduction | null}
 */
function tryAssumptionDepth(ctx, base, initialCells, depth) {
  const work = cloneState(base);

  while (true) {
    const refs = collectRefutations(ctx, work, depth);
    if (refs.length === 0) return null;

    // 1つだけの矛盾削除で即スート確定するなら、その中で最小ステップを返す
    /** @type {Deduction | null} */
    let bestDirect = null;
    for (let r = 0; r < refs.length; r++) {
      const ref = refs[r];
      const probe = cloneState(work);
      applyRefutation(probe, ref);
      const prop = propagate(ctx, probe);
      if (!prop.ok) continue;

      const deduced = bestSuitDeduction(probe, initialCells, depth);
      if (deduced != null) {
        if (
          bestDirect == null ||
          deduced.steps < bestDirect.steps ||
          (deduced.steps === bestDirect.steps && deduced.index < bestDirect.index)
        ) {
          bestDirect = deduced;
        }
      }
    }
    if (bestDirect != null) return bestDirect;

    // このラウンドで見つかった独立な矛盾候補をコストの浅い順に並列適用し、
    // 確定したスートが出た時点で依存 DAG から最小証明だけを取り出す
    let applied = false;
    for (let r = 0; r < refs.length; r++) {
      const ref = refs[r];
      if ((work.cands[ref.index] & (1 << ref.digit)) === 0) continue;
      applyRefutation(work, ref);
      applied = true;
    }
    if (!applied) return null;

    const prop = propagate(ctx, work);
    if (!prop.ok) return null;

    const deduced = bestSuitDeduction(work, initialCells, depth);
    if (deduced != null) return deduced;
  }
}

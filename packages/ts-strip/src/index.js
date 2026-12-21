// @ts-nocheck — 公開型は index.d.ts。実装は正規表現で、checkJs の対象にしない。
const TOKEN_STASH = '\ue001';
const TOKEN_ARROW = '\ue002';
const TOKEN_ANGLE = '\ue003'; // <>
const TOKEN_BRACE = '\ue004'; // {}
const TOKEN_PAREN = '\ue005'; // ()
const TOKEN_SQUARE = '\ue006'; // []
const TOKEN_ROOT = '\ue007';

const STASH = [
  /\\(?:x[0-9a-f]{2}|u[0-9a-f]{4}|U[0-9a-f]{8}|u\{[0-9a-f]{1,6}\}|.)/gi, // エスケープ
  /"[^"\r\n]*"|'[^'\r\n]*'/g, // 文字列
  />>>=|>>=|>=|<<=|<=/g, // <>に絡む演算子
];

const STASH_ARROW = /=>/g;
const STASH_COMMENTS = /\/\*.*?\*\/|(?:^| ) *\/\/.*?$/gms;
const STASH_REGEX = /\/(?![*/])(?:[^\/\[\n\r]|\[[^\]\n\r]*\])+\/[gimsuydv]*/g;

const ERASE = [
  /^( *)import type .*?; *$/gms,
  /^( *)export type [{*].*?; *$/gms,
  /^( *)(export )?type [A-Za-z_$][\w$]*(<.*?>)? =\s*(\{.*?^\1};|.*?;) *$/gms,
  /^( *)(export )?interface [A-Za-z_$][^\n\r]* \{.*?^\1} *$/gms,
  /^( *)(export )?function [^{;]+; *$/gm,
  /(?<=[\w$\])])!/g,
];

// <>: < 直後スペースなし（比較除外）。> 直前スペース可（複数行ジェネリクス）
const BRACKET = /<(?! )[^<>]*>|\{[^{}]*\}|\([^()]*\)|\[[^[\]]*\]/g;

const BRACKET_TOKEN = {
  '<': TOKEN_ANGLE,
  '{': TOKEN_BRACE,
  '(': TOKEN_PAREN,
  '[': TOKEN_SQUARE,
};

const RE_PARAM_ANNOTATION = new RegExp(
  `(?<=(^ *|, )(\\.\\.\\.)?[\\w$]+)\\??: (?:[^,=<]|${TOKEN_ANGLE}+|${TOKEN_BRACE}+|${TOKEN_PAREN}+|${TOKEN_SQUARE}+|${TOKEN_STASH}+)+`,
  'gm',
);
const RE_THIS_PARAM = /^ *this *(, )?/m;
const RE_DESTRUCTURE_TYPE = new RegExp(`(?<=${TOKEN_BRACE}): .+?(?=,|$)`, 'g');
const RE_RETURN_TYPE = new RegExp(`(?<=${TOKEN_PAREN}): .+?(?= \\{| ${TOKEN_BRACE}| ${TOKEN_ARROW})`, 'g');
const RE_VAR_TYPE = /(?<=(const|let) [\w$]+): .+?(?= = |;)/g;
const RE_ASSERTION = new RegExp(
  ` (as|satisfies) (?:${TOKEN_STASH}+|${TOKEN_ANGLE}+|${TOKEN_BRACE}+|${TOKEN_PAREN}+|${TOKEN_SQUARE}+|[\\w$.[\\]]| \\| | & )+`,
  'g',
);

const STRUCTURAL = new Set([TOKEN_ANGLE, TOKEN_BRACE, TOKEN_PAREN, TOKEN_SQUARE, TOKEN_ROOT]);

export function strip(code) {
  const stashed = [];

  // エスケープ・文字列・演算子を退避
  for (const re of STASH) code = stash(code, re, TOKEN_STASH, stashed);
  code = stash(code, STASH_ARROW, TOKEN_ARROW, stashed);

  // テンプレートリテラルを退避（静的部分のみ）
  code = repeatToConverge(code, (code) => stashTemplates(code, stashed));

  // コメント・正規表現リテラルを退避
  code = stash(code, STASH_COMMENTS, TOKEN_STASH, stashed);
  code = stash(code, STASH_REGEX, TOKEN_STASH, stashed);

  // 文脈不要で消せる型構文を空白化
  for (const re of ERASE) code = code.replace(re, fillSpace);

  // 残りの括弧を退避
  code = stashBrackets(code, 0, stashed);

  // 残り全体を ROOT として退避
  stashed.push([0, code, TOKEN_ROOT]);
  code = TOKEN_ROOT.repeat(code.length);

  // 最内→外→ROOT の順で中身を rewrite
  for (let i = 0; i < stashed.length; i++) {
    const [offset, match, token] = stashed[i];
    if (!STRUCTURAL.has(token)) continue;

    const parent = findParent(stashed, i); // 親を取得
    const parentMatch = parent ? parent[1] : null;
    const localOffset = parent ? offset - parent[0] : 0;
    stashed[i][1] = rewrite(match, token, parentMatch, localOffset);
  }

  // スタック逆順に復元
  for (const [offset, match, token] of stashed.toReversed()) {
    if (code[offset] === token) {
      code = code.slice(0, offset) + match + code.slice(offset + match.length);
    }
  }

  return code;
}

function stash(code, re, token, stashed) {
  return code.replaceAll(re, (match, offset) => {
    stashed.push([offset, match, token]);
    return token.repeat(match.length);
  });
}

function repeatToConverge(value, fn) {
  for (let next = fn(value); next !== value; next = fn(value)) value = next;
  return value;
}

/** テンプレを ERASE / 括弧より前に潰す。穴の {…} は生のまま残し、ネストは周回で拾う */
function stashTemplates(code, stashed) {
  let [result] = code.match(/[^`]*/s);
  if (result.length < code.length) {
    stashed.push([result.length, '`', TOKEN_STASH]);
    result += TOKEN_STASH;
  }
  while (result.length < code.length) {
    // 閉じ ` まで（${ なし）か、最初の穴直前の $ まで
    const m = code.slice(result.length).match(/^(?:[^`$]|\$(?!\{))*`|^(?:[^`$]|\$(?!\{))*?\$(?=\{)/s);
    if (!m) throw new Error('Invalid template literal');
    stashed.push([result.length, m[0], TOKEN_STASH]);
    result += TOKEN_STASH.repeat(m[0].length);
    if (m[0].endsWith('`')) {
      // このテンプレは閉じた。残りは次周回へ（穴内ネストや後続テンプレ）
      result += code.slice(result.length);
    } else {
      // `${` の {…} は後段 stashBrackets 用に残す
      result += takeBalancedBrace(code.slice(result.length));
    }
  }
  return result;
}

function takeBalancedBrace(code) {
  for (let depth = 0, i = 0; i < code.length; i++) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}' && --depth === 0) return code.slice(0, i + 1);
  }
  throw new Error('Invalid template literal');
}

/** 括弧をトークン化。ヒットしたら両端を除いた中身を先に再帰退避する */
function stashBrackets(code, baseOffset, stashed) {
  return repeatToConverge(code, (code) => {
    return code.replaceAll(BRACKET, (match, offset) => {
      const token = BRACKET_TOKEN[match[0]];
      const inner = stashBrackets(match.slice(1, -1), baseOffset + offset + 1, stashed);
      match = match[0] + inner + match.at(-1);
      stashed.push([baseOffset + offset, match, token]);
      return token.repeat(match.length);
    });
  });
}

function findParent(stashed, i) {
  const [offset, match] = stashed[i];
  const end = offset + match.length;
  for (let j = i + 1; j < stashed.length; j++) {
    const entry = stashed[j];
    const [po, pm, pt] = entry;
    if (!STRUCTURAL.has(pt)) continue;
    if (po <= offset && po + pm.length >= end) return entry;
  }
  return null;
}

function rewrite(match, token, parentMatch, localOffset) {
  if (token === TOKEN_ROOT) {
    return stripAssertions(stripTypeAnnotations(match));
  }

  if (token === TOKEN_ANGLE) {
    return isGeneric(parentMatch, localOffset) ? fillSpace(match) : match;
  }

  if (token === TOKEN_PAREN) {
    return stripAssertions(stripParams(match));
  }

  if (token === TOKEN_BRACE) {
    let s = stripTypeAnnotations(match);
    if (!isImportExportBindings(parentMatch, localOffset)) s = stripAssertions(s);
    return s;
  }

  if (token === TOKEN_SQUARE) {
    return stripAssertions(stripTypeAnnotations(match));
  }

  return match;
}

function isGeneric(parentMatch, localOffset) {
  // 静的 HTML は stashTemplates 済みなのでここには来ない。直前文脈でジェネリクスか判定
  if (!parentMatch) return false;
  const before = parentMatch.slice(0, localOffset);
  return /(?:^|[^\w$])(?:async\s+)?function\s*$/.test(before) || /(?:=\s*|,\s*)$/.test(before) || /[\w$]$/.test(before);
}

function isImportExportBindings(parentMatch, localOffset) {
  if (!parentMatch) return false;
  const before = parentMatch.slice(0, localOffset);
  return /(?:^|[\n;])\s*(?:import|export)\b[\s\n]*$/.test(before);
}

function stripParams(match) {
  let content = match.slice(1, -1);
  content = content.replace(RE_PARAM_ANNOTATION, fillSpace).replace(RE_THIS_PARAM, fillSpace);
  content = content.replace(RE_DESTRUCTURE_TYPE, fillSpace);
  return `(${content})`;
}

function stripTypeAnnotations(s) {
  return s.replace(RE_RETURN_TYPE, fillSpace).replace(RE_VAR_TYPE, fillSpace).replace(RE_DESTRUCTURE_TYPE, fillSpace);
}

function stripAssertions(s) {
  return s.replace(RE_ASSERTION, fillSpace);
}

function fillSpace(str) {
  return str.replace(/./g, ' ');
}

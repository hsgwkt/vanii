import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { strip } from './index.js';

describe('strip', () => {
  it('preserves line count', () => {
    const src = 'const a: number = 1;\nconst b = 2;\n';
    assert.equal(strip(src).split('\n').length, src.split('\n').length);
  });

  it('blanks import type and keeps value imports', () => {
    const out = strip(`import type { Foo } from './foo.js';\nimport { getFoo } from './foo.js';\n`);
    const lines = out.split('\n');
    assert.match(lines[0], /^ +$/);
    assert.equal(lines[1], "import { getFoo } from './foo.js';");
  });

  it('blanks type and interface declarations', () => {
    const out = strip(`type Id = string;\n\ninterface Props {\n  id: Id;\n}\n\nconst x = 1;\n`);
    const lines = out.split('\n');
    assert.match(lines[0], /^ +$/);
    assert.match(lines[2], /^ +$/);
    assert.match(lines[3], /^ +$/);
    assert.match(lines[4], /^ +$/);
    assert.equal(lines[6], 'const x = 1;');
  });

  it('keeps line comments and :// inside strings', () => {
    const out = strip(`// leading\nconst url = 'https://example.com'; // trailing\n`);
    assert.equal(out, `// leading\nconst url = 'https://example.com'; // trailing\n`);
  });

  it('strips parameter, return, and variable annotations', () => {
    const out = strip(
      `function add(a: number, b = 2, list: Map<string, number>): number {\n  return a + b + list.size;\n}\nconst mul = (a: number, b?: number): number => a * (b ?? 1);\nlet flag: boolean | 'auto' = 'auto';\n`,
    );
    assert.match(out, /function add\(a +, b = 2, list +\) +\{/);
    assert.match(out, /const mul = \(a +, b +\) +=> a \* \(b \?\? 1\);/);
    assert.match(out, /let flag += 'auto';/);
  });

  it('strips destructuring parameter annotations', () => {
    const out = strip(`function greet({ id, count }: Props): string {\n  return id;\n}\n`);
    assert.match(out, /function greet\(\{ id, count \} +\) +\{/);
  });

  it('strips mixed regular and destructuring parameter annotations', () => {
    const out = strip(`function f(a: number, { id }: Props, b?: string): void {\n  return id;\n}\n`);
    assert.match(out, /function f\(a +, \{ id \} +, b +\) +\{/);
    assert.doesNotMatch(out, /number|Props|string|void/);
  });

  it('keeps computed property values that look like ]: type', () => {
    const out = strip(`const computedParts = parts.map((p) => (isSignal(p) ? { [Symbol.toPrimitive]: () => p.get() } : p));\n`);
    assert.match(out, /\{ \[Symbol\.toPrimitive\]: \(\) => p\.get\(\) \}/);
  });

  it('keeps import rename as and strips type assertions', () => {
    const out = strip(
      `import { getFoo as getBar } from './foo.js';\nexport const mode = 'auto' as 'auto' | 'manual';\nconst nums = [1, 2] as const;\nconst conf = { retry: 3 } satisfies FooData;\n`,
    );
    assert.match(out, /import \{ getFoo as getBar \} from '\.\/foo\.js';/);
    assert.match(out, /export const mode = 'auto' +;/);
    assert.match(out, /const nums = \[1, 2\] +;/);
    assert.match(out, /const conf = \{ retry: 3 \} +;/);
    assert.doesNotMatch(out, /\bas const\b/);
    assert.doesNotMatch(out, /\bsatisfies\b/);
  });

  it('strips named function generics', () => {
    const out = strip(`function first<T>(items: T[]): T {\n  return items[0];\n}\n`);
    assert.match(out, /function first +\(items +\) +\{/);
  });

  it('strips call-site generics including new', () => {
    const out = strip(
      `const todos = state<Todo[]>([]);\nconst cache = new Map<unknown, Entry<T, R>>();\nconst seen = new Set<EffectFn>();\n`,
    );
    assert.match(out, /const todos = state +\(\[\]\);/);
    assert.match(out, /const cache = new Map +\(\);/);
    assert.match(out, /const seen = new Set +\(\);/);
    assert.doesNotMatch(out, /Todo|Entry|unknown|EffectFn/);
  });

  it('strips class and method generics', () => {
    const out = strip(`class Signal<T = any> {\n  static state<T>(value: T): Signal<T> {\n    return new Signal({ value });\n  }\n}\n`);
    assert.match(out, /class Signal +\{/);
    assert.match(out, /static state +\(value +\)/);
    assert.doesNotMatch(out, /<T/);
  });

  it('strips intersection assertions', () => {
    const out = strip(`(el as HTMLElement & Record<string, unknown>)[name] = value;\n`);
    assert.match(out, /^\(el +\)\[name\] = value;/);
    assert.doesNotMatch(out, /Record/);
    assert.doesNotMatch(out, /&/);
  });

  it('strips rest parameter annotations', () => {
    const out = strip(`function f(a: number, ...values: unknown[]): void {\n  return values;\n}\n`);
    assert.match(out, /function f\(a +, \.\.\.values +\) +\{/);
  });

  it('strips non-null assertions without touching !=', () => {
    const out = strip(`const x = localName!.toUpperCase();\nif (a != b && c !== d) return x;\n`);
    assert.match(out, /localName \.toUpperCase/);
    assert.match(out, /a != b && c !== d/);
  });

  it('strips anonymous and arrow generics', () => {
    const out = strip(
      `export const build = function <T>(this: H<T>, strings: TemplateStringsArray, ...values: unknown[]): T {\n  return this as T;\n}\nconst run = <T>(x: T): T => x;\n`,
    );
    assert.match(out, /function +\( +strings +, \.\.\.values +\) +\{/);
    assert.doesNotMatch(out.split('\n')[0], /\bthis\b/);
    assert.match(out, /const run = +\(x +\) +=> x;/);
  });

  it('removes this parameters entirely', () => {
    const out = strip(`function f(this: H<T>, x: number): void {\n  return this(x);\n}\n`);
    assert.match(out, /function f\( +x +\) +\{/);
    assert.match(out, /return this\(x\);/);
  });

  it('blanks single-line function overload signatures', () => {
    const src = `export function each<T, R>(list: L, map: M): R[];\nexport function each<T, R>(list: L, key: K, map: M): R[];\nexport function each<T, R>(list: L, keyOrMap: K | M, maybeMap?: M): R[] {\n  return list;\n}\n`;
    const out = strip(src);
    const lines = out.split('\n');
    assert.match(lines[0], /^ +$/);
    assert.match(lines[1], /^ +$/);
    assert.match(lines[2], /export function each +\(list +, keyOrMap +, maybeMap +\) +\{/);
  });

  it('blanks multi-line function overload signatures', () => {
    const src = `export function each<T, R>(
  list: Signal<T[]>,
  map: EachMapFn<T, R>,
): Signal<Signal<R>[]>;
export function each<T, R>(
  list: Signal<T[]>,
  key: EachKeyFn<T>,
  map: EachMapFn<T, R>,
): Signal<Signal<R>[]>;
export function each<T, R>(list: Signal<T[]>, keyOrMap: EachKeyFn<T> | EachMapFn<T, R>, maybeMap?: EachMapFn<T, R>): Signal<Signal<R>[]> {
  return list;
}
`;
    const out = strip(src);
    assert.equal(out.split('\n').length, src.split('\n').length);
    assert.doesNotMatch(out, /EachMapFn|EachKeyFn|Signal<T/);
    assert.match(out, /export function each +\(list +, keyOrMap +, maybeMap +\) +\{/);
    assert.match(out, /return list;/);
  });

  it('strips generics that contain arrow types', () => {
    const out = strip(`const a: Set<() => void> = new Set();\nconst b = use<Map<string, () => number>>(x);\n`);
    assert.match(out, /const a += new Set\(\);/);
    assert.match(out, /const b = use +\(x\);/);
    assert.doesNotMatch(out, /void|string|number/);
  });

  it('blanks export type star re-exports', () => {
    const out = strip(`export type * from './types.js';\nexport type * as Types from './types.js';\nexport const x = 1;\n`);
    const lines = out.split('\n');
    assert.match(lines[0], /^ +$/);
    assert.match(lines[1], /^ +$/);
    assert.equal(lines[2], 'export const x = 1;');
  });

  it('keeps block comments that contain // or / before */', () => {
    const out = strip(`const x = 1; /* a // b */ const y = 2;\nconst z = 3; /* a / b */\n`);
    assert.equal(out, `const x = 1; /* a // b */ const y = 2;\nconst z = 3; /* a / b */\n`);
  });

  it('does not strip as inside string literals', () => {
    const out = strip(`const tip = 'known as foo';\n`);
    assert.equal(out, `const tip = 'known as foo';\n`);
  });

  it('keeps regex literals that look like as, //, or !', () => {
    const out = strip(
      String.raw`const a = / as Foo /;
const b = /foo \/\/ bar/;
const c = /x!/;
const y: number = 1;
`,
    );
    assert.match(out, /const a = \/ as Foo \/;/);
    assert.match(out, /const b = \/foo \\\/\\\/ bar\/;/);
    assert.equal(out.includes('const c = /x!/;'), true);
    assert.match(out, /const y += 1;/);
  });

  it('keeps regex with flags and does not break spaced division', () => {
    const out = strip(`const re = / foo /g;\nconst x = a / b / c;\n`);
    assert.equal(out, `const re = / foo /g;\nconst x = a / b / c;\n`);
  });

  it('keeps multiline import rename as', () => {
    const out = strip(`import {\n  getFoo as getBar,\n} from './foo.js';\nconst x = 1 as number;\n`);
    assert.match(out, /getFoo as getBar/);
    assert.match(out, /const x = 1 +;/);
  });

  it('keeps html tags in templates and strips types in holes', () => {
    const out = strip('html`<div class="x">${(n: number) => n}</div>`;\n');
    assert.match(out, /html`<div class="x">/);
    assert.match(out, /<\/div>`/);
    assert.match(out, /\(n +\) +=> n/);
  });

  it('keeps multiline html tags including closing tags after text', () => {
    const src = `html\`
  <form
    class="composer"
    onsubmit=\${(e: Event) => {
      e.preventDefault();
    }}
  >
    <button type="submit">Add</button>
  </form>\`;
`;
    const out = strip(src);
    assert.match(out, /<form/);
    assert.match(out, /<button type="submit">Add<\/button>/);
    assert.match(out, /<\/form>/);
    assert.match(out, /\(e +\) +=>/);
  });

  it('strips params between adjacent template literals', () => {
    const src = `const resolve = (s: string) => s;
const a = (i: number) => \`\\x00\${i}\\x00\`;
const b = (t: string) => \`\\x01\${t}\\x01\`;
`;
    const out = strip(src);
    assert.match(out, /const resolve = \(s +\) +=> s;/);
    assert.match(out, /const a = \(i +\) +=>/);
    assert.match(out, /const b = \(t +\) +=>/);
    assert.doesNotMatch(out, /: string|: number/);
  });

  it('strips types in nested template holes', () => {
    const out = strip('html`<div>${html`<span>${(n: number) => n}</span>`}</div>`;\n');
    assert.match(out, /<div>/);
    assert.match(out, /<span>/);
    assert.match(out, /\(n +\) +=> n/);
    assert.doesNotMatch(out, /: number/);
  });

  it('strips types in every hole of a template', () => {
    const out = strip(`html\`
  <form onsubmit=\${(e: SubmitEvent) => {
    e.preventDefault();
  }}>
    <input oninput=\${(e: Event) => {
      draft = (e.target as HTMLInputElement).value;
    }} />
  </form>\`;
`);
    assert.match(out, /\(e +\) +=> \{\n    e\.preventDefault/);
    assert.match(out, /\(e +\) +=> \{\n      draft/);
    assert.doesNotMatch(out, /SubmitEvent|: Event|HTMLInputElement/);
  });
});

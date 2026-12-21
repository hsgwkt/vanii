/** @import { Plugin } from "vite" */
import path from 'node:path';

/**
 * ビルド時に `elii(import.meta.url)` を Vite のルート相対のソースパスへ置換する。
 *
 * Vite のバンドル後は全モジュールの `import.meta.url` が同じチャンク URL を指すため、
 * そのままでは `elii(source)` の class 名空間がモジュール間で衝突する。ソースパスを
 * 渡すことで、ファイル単位で一意な値にする。
 *
 * @returns {Plugin}
 */
export function eliiSource() {
  let root = '';
  return {
    name: 'vite-elii-source',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    transform(code, id) {
      if (!code.includes('import.meta.url')) return null;
      const cleanId = id.split('?', 1)[0];
      const rel = path.relative(root, cleanId).replaceAll('\\', '/');
      const next = code.replace(/\belii\(\s*import\.meta\.url\s*\)/g, `elii(${JSON.stringify(rel)})`);
      if (next === code) return null;
      return { code: next, map: null };
    },
  };
}

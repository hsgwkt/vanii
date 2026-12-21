/**
 * 公開用のアセットを生成する。assets/ の素材から asset-pack の生成物を作り、
 * 開発用の src/assets.js を本番用モジュールに、assets.bin をアプリ直下に書き出す。
 */
import path from 'node:path';
import { buildAssets } from 'asset-pack/build';

const appDir = path.resolve(import.meta.dirname, '..');

await buildAssets({
  assetsBase: path.join(appDir, 'assets'),
  modulePath: path.join(appDir, 'src/assets.js'),
  packPath: path.join(appDir, 'assets.bin'),
});

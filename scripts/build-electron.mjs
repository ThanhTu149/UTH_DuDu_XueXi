#!/usr/bin/env node
/**
 * Bundle Electron main + preload (TypeScript) → dist-electron/*.cjs
 * Chạy: npm run build:electron (hoặc tự động trong npm run build / npm start)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as esbuild } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

if (!fs.existsSync(path.join(root, 'dist', 'island.html'))) {
  console.warn('! dist/island.html chưa có. Hãy chạy `npm run build` để Vite build web + island trước.');
}
fs.rmSync(path.join(root, 'dist-electron'), { recursive: true, force: true });
await esbuild({
  entryPoints: {
    main: path.join(root, 'electron', 'main.ts'),
    preload: path.join(root, 'electron', 'preload.ts'),
  },
  outdir: path.join(root, 'dist-electron'),
  outExtension: { '.js': '.cjs' },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['electron', 'linkedom'],
  sourcemap: false,
  minify: false,
  logLevel: 'warning',
});
console.log('✓ dist-electron/main.cjs + preload.cjs đã sẵn sàng.');
console.log('  Chạy app: npm start   (hoặc npm run build && npx electron .)');

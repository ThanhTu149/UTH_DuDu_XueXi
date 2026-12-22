#!/usr/bin/env node
/**
 * Đóng gói bản Windows x64 portable vào release/DuDu × UTH-win32-x64/.
 * Yêu cầu: đã chạy `npm run build` trước. Sau đó có thể chạy file .exe trong thư mục đó.
 *
 *   npm run package:win
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

if (!fs.existsSync(path.join(root, 'dist', 'island.html')) || !fs.existsSync(path.join(root, 'dist-electron', 'main.cjs'))) {
  console.error('Chưa có bản build. Hãy chạy `npm run build` trước.');
  process.exit(1);
}

const outDir = path.join(root, 'release');
fs.mkdirSync(outDir, { recursive: true });
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

console.log('› Đang đóng gói DuDu × UTH cho Windows x64 (có thể mất 30–90 giây)…');
const appPaths = await packager({
  dir: root,
  out: outDir,
  name: 'DuDu × UTH',
  executableName: 'DuDu × UTH',
  platform: 'win32',
  arch: 'x64',
  overwrite: true,
  asar: true,
  prune: true,
  appVersion: packageJson.version,
  appCopyright: 'Copyright © 2026 Lê Thanh Tú',
  ignore: [
    /^\/\.git($|\/)/,
    /^\/\.github($|\/)/,
    /^\/docs($|\/)/,
    /^\/tests($|\/)/,
    /^\/scripts($|\/)/,
    /^\/src($|\/)/,
    /^\/screenshots-temp($|\/)/,
    /^\/release($|\/)/,
    /^\/dist-electron\/(main|preload)\.cjs\.map$/,
    /^\/README\.md$/,
    /^\/\.gitignore$/,
  ],
});

console.log('✓ Đã tạo app portable:');
for (const appPath of appPaths) console.log('  ' + path.relative(root, appPath));
console.log('  Mở thư mục release/DuDu × UTH-win32-x64/ và chạy "DuDu × UTH.exe".');

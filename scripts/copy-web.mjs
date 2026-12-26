import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const outDir = join(root, 'www');

if (existsSync(outDir)) {
  rmSync(outDir, { recursive: true, force: true });
}
mkdirSync(outDir, { recursive: true });

const entries = [
  'index.html',
  'styles.css',
  'app.js',
  'data.js',
  'sw.js',
  'manifest.webmanifest',
  'assets',
];

for (const entry of entries) {
  const src = join(root, entry);
  if (existsSync(src)) {
    cpSync(src, join(outDir, entry), { recursive: true });
  }
}

console.log('Copied web assets to www/');

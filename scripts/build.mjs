// Prépare le déploiement :
//  - dist/   : les fichiers servis (sans tests, docs ni outils) ;
//  - worker/ : un Worker Cloudflare qui embarque ces fichiers et les sert.
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const FILES = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'img', 'fonts', 'icons'];
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const f of FILES) cpSync(f, `dist/${f}`, { recursive: true });

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};
const cacheFor = (path) =>
  /^\/(fonts|icons|img)\//.test(path) ? 'public, max-age=2592000' : 'no-cache';

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));

const entries = walk('dist').map((file) => {
  const path = '/' + file.slice('dist/'.length).split('\\').join('/');
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  return [path, { type, cache: cacheFor(path), b64: readFileSync(file).toString('base64') }];
});

rmSync('worker', { recursive: true, force: true });
mkdirSync('worker');
cpSync('scripts/worker.js', 'worker/index.js');
writeFileSync('worker/files.js', `// Généré par scripts/build.mjs — ne pas modifier.\nexport const FILES = ${JSON.stringify(Object.fromEntries(entries))};\n`);
console.log(`dist/ et worker/ prêts (${entries.length} fichiers)`);

#!/usr/bin/env node
// Sert un dossier comme Workers Static Assets, sans API : en-têtes de _headers, index.html (200) pour un chemin inconnu.
//
//   node tools/check/serve.mjs [port] [dossier]     défaut : 8799 dist
//
// « / » d'un dossier de sources marche aussi. Avec l'API : npm run preview (wrangler dev).
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join, resolve, extname, sep } from 'node:path';

const [port = 8799, dir = 'dist'] = process.argv.slice(2);
const root = resolve(dir);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const get = (f) => {
  try {
    return readFileSync(f);
  } catch {
    return null;
  }
};
const rules = [];
for (const l of String(get(join(root, '_headers')) ?? '').split('\n')) {
  if (!l.trim() || l.startsWith('#')) continue;
  if (/^\S/.test(l)) rules.push([l.trim().replace(/\*$/, ''), []]);
  else rules.at(-1)[1].push([l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]);
}
createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.startsWith('/api/')) {
    // 503 et non 404 : l'app garde alors ses envois en file, comme hors ligne
    res.writeHead(503, { 'content-type': 'application/json' });
    return res.end('{"error":"api"}');
  }
  let file = resolve(join(root, path.endsWith('/') ? `${path}index.html` : path));
  let body = file.startsWith(root + sep) ? get(file) : null;
  if (!body) body = get((file = join(root, 'index.html')));
  res.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
  res.setHeader('cache-control', 'public, max-age=0, must-revalidate');
  for (const [pre, hs] of rules) if (path.startsWith(pre)) for (const [k, v] of hs) res.setHeader(k, v);
  res.end(body);
}).listen(Number(port), '127.0.0.1', () => console.log(`http://127.0.0.1:${port} -> ${root}`));

// Variante de déploiement sans Workers Static Assets : les fichiers de dist/ sont embarqués dans le
// Worker (worker/embed.js), qui les sert lui-même avec les mêmes règles (en-têtes de dist/_headers,
// index.html pour tout chemin inconnu). Utile quand l'envoi des fichiers statiques est impossible
// (réseau qui réécrit l'en-tête Authorization, comme les sessions cloud de Claude Code).
//
//   npm run deploy:embed   (= build, puis ce script, puis wrangler deploy -c wrangler.embed.jsonc)
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

// Règles de cache : celles de dist/_headers (chemin -> Cache-Control), sinon revalidation à chaque fois.
const rules = [];
let pattern = null;
for (const line of readFileSync('dist/_headers', 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  if (!/^\s/.test(line)) pattern = line.trim();
  else if (/^\s*cache-control:/i.test(line) && pattern) rules.push([pattern.replace(/\*$/, ''), line.split(':').slice(1).join(':').trim()]);
}
const cacheFor = (p) => rules.find(([pre]) => p.startsWith(pre))?.[1] ?? 'public, max-age=0, must-revalidate';

const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const files = {};
for (const file of walk('dist')) {
  const path = `/${file.slice('dist/'.length).split('\\').join('/')}`;
  if (path === '/_headers') continue;
  files[path] = { type: TYPES[extname(file)] ?? 'application/octet-stream', cache: cacheFor(path), b64: readFileSync(file).toString('base64') };
}

writeFileSync(
  'worker/embed.js',
  `// Généré par scripts/embed.mjs — ne pas modifier.
import api, { Table, Profiles, Lobby, Match } from './index.js';

const FILES = ${JSON.stringify(files)};
const bytes = new Map();
const body = (p) => {
  if (!bytes.has(p)) bytes.set(p, Uint8Array.from(atob(FILES[p].b64), (c) => c.charCodeAt(0)));
  return bytes.get(p);
};

// Remplace env.ASSETS : fichier connu, sinon index.html (application d'une seule page).
const ASSETS = {
  async fetch(request) {
    const url = new URL(request.url);
    let p = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    if (!FILES[p]) p = '/index.html';
    const f = FILES[p];
    const etag = '"' + p.length + '-' + f.b64.length + '-' + f.b64.slice(-12) + '"';
    const headers = { 'content-type': f.type, 'cache-control': f.cache, 'x-content-type-options': 'nosniff', etag };
    if (request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
    return new Response(request.method === 'HEAD' ? null : body(p), { headers });
  },
};

export default {
  fetch(request, env, ctx) {
    return api.fetch(request, { ...env, ASSETS }, ctx);
  },
};
export { Table, Profiles, Lobby, Match };
`
);
console.log(`worker/embed.js prêt (${Object.keys(files).length} fichiers embarqués)`);

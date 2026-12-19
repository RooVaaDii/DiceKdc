// Prépare le déploiement :
//  - dist/   : les fichiers servis par Workers Static Assets (sans tests, docs ni outils),
//              plus dist/_headers (règles de cache) ;
//  - worker/ : le Worker Cloudflare (API : tables en direct, profils, trophées).
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const FILES = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons', 'fonts', 'img'];
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const f of FILES) cpSync(f, `dist/${f}`, { recursive: true });

// Cache long pour les icônes et bibliothèques ; le reste (code, sw.js, index.html)
// garde le cache par défaut de Cloudflare (revalidation à chaque chargement).
const LONG = 'public, max-age=2592000';
writeFileSync(
  'dist/_headers',
  [
    '# Généré par scripts/build.mjs — ne pas modifier.',
    '/*',
    '  X-Content-Type-Options: nosniff',
    ...['/icons/*', '/fonts/*', '/img/*', '/js/vendor/*'].flatMap((p) => [p, `  Cache-Control: ${LONG}`]),
    '',
  ].join('\n'),
);

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const count = walk('dist').length - 1; // sans _headers

// Code et styles minifiés fichier par fichier (sans regroupement : les modules restent ceux du dépôt).
// Sans esbuild (npm install non fait), les fichiers partent tels quels.
let esbuild = null;
try {
  esbuild = await import('esbuild');
} catch {
  console.warn('esbuild absent : dist/ non minifié');
}
if (esbuild) {
  let before = 0;
  let after = 0;
  for (const file of walk('dist')) {
    const ext = extname(file);
    if (!['.js', '.mjs', '.css'].includes(ext) || file.includes('dice3d-lib')) continue;
    const src = readFileSync(file, 'utf8');
    const { code } = esbuild.transformSync(src, { loader: ext === '.css' ? 'css' : 'js', minify: true, legalComments: 'none', charset: 'utf8' });
    writeFileSync(file, code);
    before += Buffer.byteLength(src);
    after += Buffer.byteLength(code);
  }
  console.log(`minifié : ${Math.round(before / 1024)} Ko -> ${Math.round(after / 1024)} Ko`);
}

rmSync('worker', { recursive: true, force: true });
mkdirSync('worker');
cpSync('scripts/worker.js', 'worker/index.js');
cpSync('js/elo.js', 'worker/elo.js');
cpSync('js/stats.js', 'worker/stats.js');
cpSync('js/unlocks.js', 'worker/unlocks.js');
// Duel en ligne : le moteur pur (l'objet Match arbitre avec les règles de l'app) et les modules du duel.
for (const f of ['game.js', 'rules.js', 'powers.js']) cpSync(`js/${f}`, `worker/${f}`);
cpSync('scripts/online.js', 'worker/online.js');
cpSync('js/online', 'worker/online', { recursive: true });
console.log(`dist/ (${count} fichiers + _headers) et worker/ prêts`);

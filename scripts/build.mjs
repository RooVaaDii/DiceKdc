// Prépare le déploiement :
//  - dist/   : les fichiers servis par Workers Static Assets. Scripts et styles regroupés et minifiés (esbuild), nommés
//              d'après leur contenu ; sw.js reçoit la liste des fichiers et leurs empreintes ; _headers : cache et sécurité.
//  - worker/ : le Worker Cloudflare (API) et tous les modules qu'il importe, trouvés en suivant ses imports.
// Les sources restent servies telles quelles en développement (npm start). Contrôle du résultat : tools/check/dist.mjs.
//
//   node scripts/build.mjs [dossier]     dossier : racine où écrire dist/ et worker/ (défaut : ici ; essais : ailleurs)
import { cpSync, rmSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, relative, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(process.argv[2] ?? ROOT);
const DIST = join(OUT, 'dist');
const src = (f) => readFileSync(join(ROOT, f), 'utf8');
const sha = (data) => createHash('sha256').update(data);
const short = (data) => sha(data).digest('hex').slice(0, 8).toUpperCase();
const kb = (n) => `${Math.round(n / 1024)} Ko`;
const fail = (msg) => {
  console.error(`ÉCHEC du build : ${msg}`);
  process.exit(1);
};
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));

const esbuild = await import('esbuild').catch(() => fail('esbuild absent. Lance « npm install », puis recommence.'));
const MIN = { minify: true, legalComments: 'none', charset: 'utf8' };
const css = (code) => esbuild.transformSync(code, { ...MIN, loader: 'css' }).code;

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
for (const f of ['manifest.webmanifest', 'icons', 'fonts', 'img']) cpSync(join(ROOT, f), join(DIST, f), { recursive: true });
/** Écrit un fichier de dist/ nommé d'après son contenu ; rend son chemin. */
function put(dir, name, ext, code) {
  const file = `${dir}/${name}-${short(code)}${ext}`;
  mkdirSync(join(DIST, dir), { recursive: true });
  writeFileSync(join(DIST, file), code);
  return file;
}

/* ---------- Styles ---------- */

// Départ : les feuilles d'index.html, dans leur ordre, chacune sous sa condition d'écran. L'Ossuaire : les siennes,
// listées par js/ui/ossuaire-porte.js.
let html = src('index.html');
const LINK = /  <link rel="preload" as="style" href="([^"]+)"(?: media="([^"]+)")?>\n/g;
const links = [...html.matchAll(LINK)];
if (!links.length) fail('aucune feuille de style dans index.html');
const startCss = put('css', 'app', '.css', css(links.map(([, f, media]) => (media ? `@media ${media} {\n${src(f)}\n}` : src(f))).join('\n')));
const ossNames = /const SHEETS = [^?]+\? \[([^\]]+)\]/.exec(src('js/ui/ossuaire-porte.js'))?.[1].match(/[\w-]+/g);
if (!ossNames?.length) fail('feuilles de L’Ossuaire introuvables dans js/ui/ossuaire-porte.js');
const ossCss = put('css', 'ossuaire', '.css', css(ossNames.map((n) => src(`css/ossuaire-${n}.css`)).join('\n')));
const linked = new Set([...links.map((l) => l[1]), ...ossNames.map((n) => `css/ossuaire-${n}.css`)]);
for (const f of readdirSync(join(ROOT, 'css'))) if (!linked.has(`css/${f}`)) fail(`css/${f} n'est liée nulle part (index.html, ossuaire-porte.js)`);

/* ---------- Scripts ---------- */

// Bibliothèque 3D : déjà minifiée, chargée à la demande par son adresse (js/ui/dice3d.js), hors du regroupement.
const lib = put('js/vendor', 'dice3d-lib', '.js', readFileSync(join(ROOT, 'js/vendor/dice3d-lib.js')));
const MOVED = { 'js/vendor/dice3d-lib.js': lib };

// Tous les paquets sortent dans dist/js/ : les adresses calculées depuis l'emplacement d'un module (import.meta.url) sont
// réécrites depuis là. Un import() au chemin calculé échapperait au regroupement : ceux qu'on connaît deviennent de vrais
// imports, tout autre arrête le build.
const PLUGIN = {
  name: 'emplacements',
  setup(b) {
    b.onLoad({ filter: /[\\/]js[\\/].*\.js$/ }, (a) => {
      const file = relative(ROOT, a.path).split('\\').join('/');
      if (file.startsWith('js/vendor/')) return null;
      let code = readFileSync(a.path, 'utf8');
      code = code.replace(/new URL\((['"`])(\.\.?\/[^'"`]+)\1\s*,\s*import\.meta\.url\)/g, (_, q, rel) => {
        const target = posix.join(posix.dirname(file), rel);
        return `new URL(${q}../${MOVED[target] ?? target}${q}, import.meta.url)`;
      });
      if (file === 'js/ui/ossuaire/combat-info.js') {
        const names = [];
        code = code.replace(/optional\('(\.\/[\w-]+\.js)'\)/g, (_, p) => `_opt${names.push(p) - 1}`).replace(/^const optional = .*$/m, '');
        code = names.map((p, i) => `import * as _opt${i} from '${p}';`).join('') + code;
      }
      const bare = code.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '$1');
      const odd = [...bare.matchAll(/\bimport\(\s*([^'")\s][^)]*)\)/g)].map((m) => m[1]).filter((x) => !(file === 'js/ui/dice3d.js' && x.includes('LIB')));
      if (odd.length) return { errors: [{ text: `import() au chemin calculé, invisible au regroupement : ${odd.join(' ; ')}` }] };
      return { contents: code, loader: 'js' };
    });
  },
};
const built = await esbuild
  .build({
    absWorkingDir: ROOT,
    entryPoints: ['js/app.js'],
    outdir: join(DIST, 'js'),
    bundle: true,
    splitting: true,
    format: 'esm',
    target: 'es2022',
    ...MIN,
    entryNames: '[name]-[hash]',
    chunkNames: '[name]-[hash]',
    define: { __OSS_CSS__: JSON.stringify([ossCss]) },
    plugins: [PLUGIN],
    metafile: true,
    logLevel: 'warning',
  })
  .catch(() => fail('regroupement des scripts (voir plus haut)'));
const outputs = Object.fromEntries(Object.entries(built.metafile.outputs).map(([f, o]) => [relative(DIST, resolve(ROOT, f)).split('\\').join('/'), o]));
const entry = Object.keys(outputs).find((f) => outputs[f].entryPoint === 'js/app.js');
/** Paquets dont l'entrée a besoin tout de suite : demandés en même temps qu'elle. */
const first = new Set();
(function need(f) {
  for (const i of outputs[f].imports) {
    const p = relative(DIST, resolve(ROOT, i.path)).split('\\').join('/');
    if (i.kind === 'import-statement' && !first.has(p)) (first.add(p), need(p));
  }
})(entry);

/* ---------- Page ---------- */

let n = 0;
html = html.replace(LINK, () => (n++ ? '' : `  <link rel="preload" as="style" href="${startCss}">\n${[...first].map((f) => `  <link rel="modulepreload" href="${f}">\n`).join('')}`));
html = html.replace(/\s*<!--[\s\S]*?-->/g, '').replace(/<style>([\s\S]*?)<\/style>/g, (_, c) => `<style>${css(c).trim()}</style>`);
const inline = [];
html = html.replace(/<script>([\s\S]*?)<\/script>/g, (_, c) => {
  const code = esbuild.transformSync(c, { ...MIN, target: 'es2022' }).code.trim();
  inline.push(`'sha256-${sha(code).digest('base64')}'`);
  return `<script>${code}</script>`;
});
html = html.replace('src="js/app.js"', `src="${entry}"`).replace(/^\s+/gm, '');
if (!html.includes(entry)) fail('js/app.js introuvable dans index.html');
writeFileSync(join(DIST, 'index.html'), html);

/* ---------- En-têtes ---------- */

// Cache : un chemin inconnu renvoie index.html en 200 ; un script absent, le temps d'un déploiement, laisserait donc une
// page HTML sous son nom. D'où un jour et non un an : le service worker garde les fichiers de toute façon, et vérifie leur
// empreinte. Le reste (index.html, sw.js) est revalidé à chaque fois.
// Sécurité : aucun script en ligne, sauf celui de l'écran de chargement (son empreinte). Les styles en ligne sont partout.
// 'self' ne couvre pas wss: dans les anciens Safari : les adresses de l'app sont citées (à compléter si elle déménage).
const HOSTS = ['dicekdc', 'dicekdc-preprod'].map((w) => `wss://${w}.romain-vadillo.workers.dev`).join(' ');
const CSP = [
  "default-src 'self'",
  `script-src 'self' ${inline.join(' ')}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${HOSTS}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');
const headers = [
  '# Généré par scripts/build.mjs : ne pas modifier.',
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  X-Frame-Options: DENY',
  '  Referrer-Policy: same-origin',
  `  Content-Security-Policy: ${CSP}`,
  ...['/icons/*', '/fonts/*', '/img/*'].flatMap((p) => [p, '  Cache-Control: public, max-age=2592000']),
  ...['/js/*', '/css/*'].flatMap((p) => [p, '  Cache-Control: public, max-age=86400']),
  '',
].join('\n');
writeFileSync(join(DIST, '_headers'), headers);

/* ---------- Service worker ---------- */

const lists = { MUST: {}, MAY: {}, LAZY: {} };
// le service worker suit cet ordre : d'abord les images des premiers écrans
const SOON = ['img/modes/', 'img/heads/', 'img/bank/', 'fonts/', 'img/taunts/', 'img/camp/'];
const rank = (f) => (SOON.findIndex((d) => f.startsWith(d)) + 1 || SOON.length + 1);
const files = walk(DIST).map((abs) => [relative(DIST, abs).split('\\').join('/'), abs]).sort(([a], [b]) => rank(a) - rank(b));
for (const [f, abs] of files) {
  // hors du précache : images de lancement d'iOS (chargées par le système), licences des polices
  if (f === '_headers' || f.startsWith('icons/lancement/') || f.endsWith('.txt')) continue;
  const list = /\.(html|js|css)$/.test(f) ? 'MUST' : f.startsWith('img/ossuaire/') ? 'LAZY' : 'MAY';
  lists[list][f] = sha(readFileSync(abs)).digest('hex').slice(0, 16);
}
const swSrc = src('sw.js');
const BLOCK = /\/\* build:start \*\/[\s\S]*?\/\* build:end \*\//;
if (!BLOCK.test(swSrc)) fail('repères build:start / build:end absents de sw.js');
const version = sha(JSON.stringify(lists) + headers + swSrc).digest('hex').slice(0, 12);
const block = [`const CACHE = "des-de-taverne-${version}";`, ...Object.entries(lists).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};`)].join('\n');
writeFileSync(join(DIST, 'sw.js'), esbuild.transformSync(swSrc.replace(BLOCK, () => block), { ...MIN, target: 'es2022' }).code);

/* ---------- Worker ---------- */

// scripts/ d'abord, js/ ensuite : dans worker/, les deux dossiers sont à plat (worker.js y devient index.js).
const placed = new Map(); // destination -> source
(function follow(file) {
  const dir = file.startsWith('scripts/') ? 'scripts' : 'js';
  const dest = file === 'scripts/worker.js' ? 'index.js' : posix.relative(dir, file);
  if (placed.has(dest)) {
    if (placed.get(dest) !== file) fail(`worker/${dest} : deux sources, ${placed.get(dest)} et ${file}`);
    return;
  }
  placed.set(dest, file);
  for (const [, spec] of src(file).matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|^\s*import\s*['"](\.[^'"]+)['"]/gm)) {
    if (!spec) continue;
    const at = posix.join(posix.dirname(file), spec);
    const found = [at, dir === 'scripts' ? posix.join('js', posix.relative('scripts', at)) : null].find((p) => p && existsSync(join(ROOT, p)));
    if (!found) fail(`${file} importe ${spec}, introuvable`);
    follow(found);
  }
})('scripts/worker.js');
const WORKER = join(OUT, 'worker');
rmSync(WORKER, { recursive: true, force: true });
for (const [dest, file] of placed) {
  mkdirSync(dirname(join(WORKER, dest)), { recursive: true });
  cpSync(join(ROOT, file), join(WORKER, dest));
}

/* ---------- Bilan ---------- */

const size = (f) => statSync(join(DIST, f)).size;
const js = Object.keys(outputs).filter((f) => f.endsWith('.js'));
console.log(`version ${version}`);
console.log(`départ : ${entry} ${kb(size(entry))}${[...first].map((f) => ` + ${f} ${kb(size(f))}`).join('')}, ${startCss} ${kb(size(startCss))}`);
console.log(`à la demande : ${js.filter((f) => f !== entry && !first.has(f)).map((f) => `${f} ${kb(size(f))}`).join(', ')}, ${ossCss} ${kb(size(ossCss))}, ${lib} ${kb(size(lib))}`);
console.log(`dist/ (${walk(DIST).length - 1} fichiers) et worker/ (${[...placed.values()].join(', ')}) prêts`);

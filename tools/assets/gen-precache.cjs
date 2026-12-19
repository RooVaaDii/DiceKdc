#!/usr/bin/env node
/* Liste de précache du service worker, générée depuis les fichiers présents sur le disque.
 *
 *   node tools/assets/gen-precache.cjs           réécrit ASSETS dans sw.js (entre « precache:start/end »)
 *   node tools/assets/gen-precache.cjs --check   n'écrit rien ; échoue si :
 *       - la liste de sw.js diffère du disque,
 *       - le code livré cite un fichier img/, fonts/ ou icons/ absent du précache,
 *       - le précache dépasse 4,5 Mo (installation hors ligne complète).
 *
 * Contenu : page, manifeste, css/**.css, js/**.js|mjs (dont js/vendor et js/ui), icons/*, fonts/*.woff2.
 * Hors précache : img/ossuaire/** (portraits de l'Ossuaire), chargés à la demande et mis en cache au premier
 *   affichage par sw.js (cachedApp) ; hors ligne avant ce premier affichage, le mode retombe sur ses sceaux SVG.
 * Branche minimale : ni sprites ni images ; deux polices (titres, boutons) en woff2.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SW = path.join(ROOT, 'sw.js');
const OFFLINE_BUDGET = 4.5 * 1024 * 1024;
// Images chargées à la demande (pas d'installation hors ligne) : voir l'en-tête.
const LAZY = /^img\/ossuaire\//;

function walk(dir, filter) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  const out = [];
  for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(rel, filter));
    else if (filter(rel)) out.push(rel);
  }
  return out.sort();
}
const flat = (dir, re) => walk(dir, (f) => re.test(f) && path.dirname(f) === dir);

function collect() {
  const groups = [
    ['index.html', 'manifest.webmanifest'].filter((f) => fs.existsSync(path.join(ROOT, f))),
    walk('css', (f) => /\.css$/.test(f)),
    walk('js', (f) => /\.(m?js)$/.test(f) && !/\.test\.m?js$/.test(f)),
    flat('icons', /\.(png|svg|webp|ico)$/),
    flat('fonts', /\.woff2$/),
    walk('img', (f) => /\.(webp|svg|png)$/.test(f) && !LAZY.test(f)),
  ];
  return ['./', ...groups.flat()];
}

function currentList(src) {
  const m = src.match(/\/\/ precache:start\n([\s\S]*?)\/\/ precache:end/);
  if (!m) throw new Error('marqueurs « // precache:start » / « // precache:end » absents de sw.js');
  const arr = m[1].match(/const ASSETS = (\[[\s\S]*?\]);/);
  if (!arr) throw new Error('const ASSETS introuvable entre les marqueurs');
  return { block: m[0], list: JSON.parse(arr[1].replace(/'/g, '"').replace(/,\s*\]/, ']')) };
}

function render(list) {
  const lines = list.map((f) => `  '${f}',`).join('\n');
  return `// precache:start\nconst ASSETS = [\n${lines}\n];\n// precache:end`;
}

function bytesOf(list) {
  return list.reduce((s, f) => (f === './' ? s : s + fs.statSync(path.join(ROOT, f)).size), 0);
}

// Références d'images, de polices ou d'icônes dans le code livré qui ne seraient pas précachées.
function strayRefs(list) {
  const set = new Set(list);
  const code = list.filter((f) => /\.(html|css|m?js)$/.test(f) && !f.startsWith('js/vendor/'));
  const warn = [];
  for (const f of code) {
    const txt = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const re = /(?:\.\.\/|\.\/|\/)?((?:img|fonts|icons)\/[A-Za-z0-9_\-./]+\.(?:webp|png|jpe?g|svg|woff2?))/g;
    let m;
    while ((m = re.exec(txt))) {
      const ref = m[1];
      if (set.has(ref) || LAZY.test(ref)) continue;
      const exists = fs.existsSync(path.join(ROOT, ref));
      warn.push(`${f} -> ${ref}${exists ? ' (présent, non précaché)' : ' (ABSENT du disque)'}`);
    }
  }
  return [...new Set(warn)];
}

async function main() {
  const check = process.argv.includes('--check');
  const list = collect();
  const src = fs.readFileSync(SW, 'utf8');
  const { block, list: cur } = currentList(src);
  const total = bytesOf(list);
  const cache = (src.match(/const CACHE = '([^']+)'/) || [])[1];
  console.log(`CACHE = ${cache}`);
  console.log(`précache : ${list.length} entrées, ${(total / 1024).toFixed(1)} KB (budget hors ligne ${(OFFLINE_BUDGET / 1024).toFixed(0)} KB)`);
  const stray = strayRefs(list);

  if (!check) {
    fs.writeFileSync(SW, src.replace(block, render(list)));
    console.log('sw.js : liste réécrite');
    return;
  }
  let fail = false;
  const a = new Set(cur), b = new Set(list);
  const missing = list.filter((f) => !a.has(f));
  const extra = cur.filter((f) => !b.has(f));
  if (missing.length || extra.length || cur.join() !== list.join()) {
    fail = true;
    console.error('ÉCHEC : la liste de sw.js diffère du disque (relancer sans --check)');
    missing.forEach((f) => console.error(`  manque dans sw.js : ${f}`));
    extra.forEach((f) => console.error(`  en trop dans sw.js : ${f}`));
  } else console.log('sw.js : liste conforme au disque');
  if (total > OFFLINE_BUDGET) { fail = true; console.error('ÉCHEC : précache au-delà de 4,5 Mo'); }
  if (stray.length) { fail = true; stray.forEach((w) => console.error(`ÉCHEC : référence hors précache : ${w}`)); }
  else console.log('références img/, fonts/, icons/ du code : toutes précachées');
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(`ÉCHEC : ${e.message}`); process.exit(1); });

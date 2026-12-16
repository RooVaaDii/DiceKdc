#!/usr/bin/env node
/* Liste de précache du service worker, générée depuis les fichiers présents sur le disque.
 *
 *   node tools/assets/gen-precache.cjs           réécrit ASSETS dans sw.js (entre « precache:start/end »)
 *   node tools/assets/gen-precache.cjs --check   n'écrit rien ; échoue si :
 *       - la liste de sw.js diffère du disque,
 *       - un chemin cité par js/sprites.js n'existe pas, ou une taille diffère de img/v2/manifest.json,
 *       - le précache dépasse 4,5 Mo (installation hors ligne complète, PLAN 6.1).
 *
 * Contenu (PLAN 6.4) : page, manifeste, css/**.css, js/**.js|mjs (dont js/vendor et js/ui),
 * fonts/*.woff2, icons/*, img/v2/*.webp, img/tex/*. Les anciens dossiers img/cab, img/ref, img/ui
 * et les SVG de img/ ne sont pas précachés. Les références de code vers des images hors liste
 * sont signalées (avertissement).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..');
const SW = path.join(ROOT, 'sw.js');
const OFFLINE_BUDGET = 4.5 * 1024 * 1024;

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
    flat('fonts', /\.woff2$/),
    flat('icons', /\.(png|svg|webp|ico)$/),
    flat('img/v2', /\.webp$/),
    flat('img/tex', /\.(jpg|jpeg|png|webp|svg)$/),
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

// Références d'images dans le code livré qui ne seraient ni précachées ni présentes.
function strayRefs(list) {
  const set = new Set(list);
  const code = list.filter((f) => /\.(html|css|m?js)$/.test(f) && !f.startsWith('js/vendor/'));
  const warn = [];
  for (const f of code) {
    const txt = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const re = /(?:\.\.\/|\.\/|\/)?(img\/[A-Za-z0-9_\-./]+\.(?:webp|png|jpe?g|svg))/g;
    let m;
    while ((m = re.exec(txt))) {
      const ref = m[1];
      if (set.has(ref)) continue;
      const exists = fs.existsSync(path.join(ROOT, ref));
      warn.push(`${f} -> ${ref}${exists ? ' (présent, non précaché)' : ' (ABSENT du disque)'}`);
    }
  }
  return [...new Set(warn)];
}

async function checkSprites() {
  const errors = [];
  const file = path.join(ROOT, 'js', 'sprites.js');
  if (!fs.existsSync(file)) return ['js/sprites.js absent'];
  const mod = await import(pathToFileURL(file).href);
  // 1. tout chemin d'image cité existe
  const paths = new Set();
  (function visit(v) {
    if (typeof v === 'string') { if (/^img\/.+\.(webp|png|jpe?g|svg)$/.test(v)) paths.add(v); }
    else if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === 'object') Object.values(v).forEach(visit);
  })(Object.fromEntries(Object.entries(mod).filter(([, v]) => typeof v !== 'function')));
  for (const p of paths) if (!fs.existsSync(path.join(ROOT, p))) errors.push(`sprites.js : ${p} absent du disque`);
  // 2. les noms de sprites cités existent dans SPRITES
  const S = mod.SPRITES || {};
  const names = [];
  (function visit(v, key) {
    if (key === 'sprite' && typeof v === 'string') names.push(v);
    else if (Array.isArray(v)) v.forEach((x) => visit(x));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => visit(x, k));
  })({ MATS: mod.MATS, GAINS: mod.GAINS, DICE_FACES: mod.DICE_FACES, PLAYER: mod.PLAYER, SCORE: mod.SCORE });
  names.push(...(mod.SHIELDS || []), ...Object.values(mod.ICONS || {}), ...Object.keys(mod.SLICES || {}));
  if (mod.SHIELD_ACTIVE) names.push(mod.SHIELD_ACTIVE);
  if (mod.SHIELD_DISABLED) names.push(mod.SHIELD_DISABLED);
  for (const n of new Set(names)) if (!S[n]) errors.push(`sprites.js : sprite « ${n} » cité mais absent de SPRITES`);
  // 3. tailles conformes à img/v2/manifest.json, dans les deux sens
  const manPath = path.join(ROOT, 'img', 'v2', 'manifest.json');
  if (!fs.existsSync(manPath)) errors.push('img/v2/manifest.json absent');
  else {
    const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
    const byFile = new Map(man.files.map((f) => [`img/v2/${f.file}`, f]));
    for (const [n, s] of Object.entries(S)) {
      const m = byFile.get(s.src);
      if (!m) errors.push(`sprites.js : ${n} (${s.src}) absent de manifest.json`);
      else if (m.w !== s.w || m.h !== s.h) errors.push(`sprites.js : ${n} ${s.w}×${s.h} ≠ manifest ${m.w}×${m.h}`);
    }
    const listed = new Set(Object.values(S).map((s) => s.src));
    for (const f of byFile.keys()) if (!listed.has(f)) errors.push(`manifest.json : ${f} absent de SPRITES`);
    for (const f of byFile.keys()) if (!fs.existsSync(path.join(ROOT, f))) errors.push(`manifest.json : ${f} absent du disque`);
  }
  return { errors, paths: paths.size, names: new Set(names).size, sprites: Object.keys(S).length };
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
  stray.slice(0, 12).forEach((w) => console.warn(`  avertissement : ${w}`));
  if (stray.length > 12) console.warn(`  avertissement : … et ${stray.length - 12} autres références d'images hors précache`);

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
  const sp = await checkSprites();
  if (Array.isArray(sp)) { fail = true; sp.forEach((e) => console.error(`ÉCHEC : ${e}`)); }
  else if (sp.errors.length) { fail = true; sp.errors.forEach((e) => console.error(`ÉCHEC : ${e}`)); }
  else console.log(`js/sprites.js : ${sp.paths} chemins présents, ${sp.names} noms résolus, ${sp.sprites} tailles conformes au manifeste`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => { console.error(`ÉCHEC : ${e.message}`); process.exit(1); });

#!/usr/bin/env node
// Contrôle de dist/ et worker/ avant de publier (npm run check:dist ; lancé par predeploy).
//
//   node tools/check/dist.mjs [dossier]      dossier : racine qui contient dist/ et worker/ (défaut : le dépôt)
//
//  - sw.js : chaque fichier listé existe avec cette empreinte, chaque fichier de dist/ est listé (ou exclu exprès),
//    installation hors ligne complète sous 4,5 Mo ;
//  - page et paquets : tout fichier cité (scripts, styles, images, polices, icônes) existe, aucun module des sources
//    n'est resté non regroupé ;
//  - _headers : tout script en ligne d'index.html est autorisé par son empreinte, aucun attribut on…= ;
//  - worker/ : chaque module importé est là.
// Code de sortie 1 au moindre écart.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const BUDGET = 4.5 * 1024 * 1024;
const root = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
const at = (...p) => join(root, 'dist', ...p);
const bad = [];
const check = (ok, msg) => ok || bad.push(msg);
const read = (f) => readFileSync(at(f), 'utf8');
const walk = (dir, base = '') => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n), `${base}${n}/`) : [`${base}${n}`]));
const sha = (data, enc = 'hex') => createHash('sha256').update(data).digest(enc);

if (!existsSync(at('index.html'))) {
  console.error('ÉCHEC : dist/ absent (npm run build)');
  process.exit(1);
}
const files = walk(at());

/* sw.js */
const src = read('sw.js');
const cache = /\bCACHE\s*=\s*"([^"]+)"/.exec(src)?.[1];
const lists = [...src.matchAll(/=\s*(\{(?:"[^"]+":"[0-9a-f]{16}",?)+\})/g)].map((m) => JSON.parse(m[1]));
check(cache && !cache.endsWith('-dev'), 'sw.js : nom de cache absent ou de développement');
check(lists.length === 3, `sw.js : 3 listes attendues, ${lists.length} trouvées`);
const [must = {}, may = {}, lazy = {}] = lists;
const listed = { ...must, ...may, ...lazy };
for (const [f, h] of Object.entries(listed)) check(existsSync(at(f)) && sha(readFileSync(at(f))).slice(0, 16) === h, `sw.js : ${f} absent ou d'une autre empreinte`);
for (const f of files) check(listed[f] || f === '_headers' || f === 'sw.js' || f.endsWith('.txt') || f.startsWith('icons/lancement/'), `${f} : ni installé, ni exclu`);
for (const f of files.filter((x) => /\.(html|js|css)$/.test(x) && x !== 'sw.js')) check(must[f], `${f} : page, script ou style qui n'est pas obligatoire`);
const bytes = Object.keys({ ...must, ...may }).reduce((s, f) => s + (existsSync(at(f)) ? statSync(at(f)).size : 0), 0);
check(bytes <= BUDGET, `installation hors ligne : ${(bytes / 1048576).toFixed(2)} Mo, au-delà de 4,5 Mo`);

/* fichiers cités */
const cited = new Set();
for (const f of files.filter((x) => /\.(html|js|css|webmanifest)$/.test(x) && x !== 'sw.js' && !x.startsWith('js/vendor/'))) {
  const txt = read(f);
  for (const m of txt.matchAll(/\b((?:img|fonts|icons)\/[\w\-./]+\.(?:webp|png|jpe?g|svg|woff2?))/g)) cited.add(m[1]);
  for (const m of txt.matchAll(/["'`](?:\.\.?\/)?((?:js\/|css\/)(?:vendor\/)?[\w-]+\.(?:js|css))["'`]/g)) cited.add(m[1]);
  if (f.startsWith('js/')) for (const m of txt.matchAll(/["'`]\.\/((?:vendor\/)?[\w-]+\.js)["'`]/g)) cited.add(`js/${m[1]}`);
}
for (const f of cited) check(files.includes(f), `cité mais absent de dist/ : ${f}`);
for (const f of files.filter((x) => /\.(js|css)$/.test(x) && x !== 'sw.js')) check(/-[A-Z0-9]{8}\.(js|css)$/.test(f), `${f} : sans empreinte dans son nom`);

/* sécurité */
const html = read('index.html');
const csp = /Content-Security-Policy: (.*)/.exec(read('_headers'))?.[1] ?? '';
const scripts = /script-src ([^;]*)/.exec(csp)?.[1] ?? '';
check(scripts && !/unsafe|\*|https?:/.test(scripts), `_headers : script-src trop large ou absent (${scripts})`);
for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) check(scripts.includes(sha(code, 'base64')), 'index.html : script en ligne que la CSP refusera');
check(!/<[^>]+\son\w+=/i.test(html), 'index.html : attribut on…= refusé par la CSP');
for (const h of ['X-Frame-Options', 'Referrer-Policy', 'X-Content-Type-Options']) check(read('_headers').includes(h), `_headers : ${h} absent`);

/* worker/ */
const w = join(root, 'worker');
check(existsSync(join(w, 'index.js')), 'worker/index.js absent');
if (existsSync(w))
  for (const f of walk(w).filter((x) => x !== 'embed.js'))
    for (const m of readFileSync(join(w, f), 'utf8').matchAll(/^\s*(?:import|export)\s(?:[^'"]*?from\s*)?['"](\.[^'"]+)['"]/gm)) {
      const p = posix.join(posix.dirname(f), m[1]);
      check(existsSync(join(w, p)), `worker/${f} importe ${p}, absent`);
    }

console.log(`${cache} : ${Object.keys(must).length} fichiers obligatoires, ${Object.keys(may).length} tolérés, ${Object.keys(lazy).length} à la demande ; ${(bytes / 1048576).toFixed(2)} Mo hors ligne ; ${cited.size} références`);
bad.forEach((m) => console.error(`ÉCHEC : ${m}`));
if (!bad.length) console.log('dist/ et worker/ : tout est en ordre');
process.exit(bad.length ? 1 : 0);

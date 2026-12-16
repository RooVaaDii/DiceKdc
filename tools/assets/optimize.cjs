#!/usr/bin/env node
/* Sprites V2 : sources du prototype (KCDICE/v2/sprites) -> img/v2/*.webp
 *
 * Re-runnable : relancer après chaque mise à jour du prototype.
 *
 *   NODE_PATH=/private/tmp/claude-503/s/766124109821/scratchpad/tools/node_modules \
 *   node tools/assets/optimize.cjs \
 *     --src /Users/vadillo_r/Documents/Perso/Dev/KCDICE/v2/sprites \
 *     [--assets /Users/vadillo_r/Documents/Perso/Dev/KCDICE/v2/desktop/assets] \
 *     [--out img/v2] [--dry]
 *
 * Règles (PLAN.md section 6 + amendement 1) :
 *   - jamais d'agrandissement (resize uniquement si listé, withoutEnlargement) ;
 *   - une sortie n'est jamais plus lourde que sa source (sinon : copie de la source si c'est déjà
 *     du WebP, échec sinon) ;
 *   - img/v2 au total <= 3,0 Mo ;
 *   - écrit img/v2/manifest.json { file, w, h, bytes, src, srcW, srcH, srcBytes, q, action }.
 * Les .webp de img/v2 absents de la liste sont supprimés (dossier possédé par ce script), sauf les
 * icônes de pouvoirs pw-*.webp, écrites par tools/assets/extract-powers.cjs : fichiers et entrées du
 * manifeste conservés tels quels (et comptés dans le budget).
 *
 * Fichier .cjs + require : le dépôt est "type": "module" et l'ESM ignore NODE_PATH.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..', '..');
const BUDGET = 3.0 * 1024 * 1024;

// ---------------------------------------------------------------------------------------------
// Liste des sprites livrés. name = nom de sortie (sans .webp), src = fichier source.
// mode 'bg' : réencodé seulement si >= 15 % plus léger que la source WebP, sinon copié tel quel.
// from 'assets' : pris dans --assets (dossier assets du proto desktop) au lieu de --src.
// ---------------------------------------------------------------------------------------------
const ALPHA_Q = 90;
const LIST = [
  // Fonds
  { name: 'bg-desktop', src: 'bg-desktop.webp', q: 82, mode: 'bg', group: 'backgrounds' },
  { name: 'bg-mobile', src: 'bg-mobile.webp', q: 82, mode: 'bg', group: 'backgrounds' },
  // Tapis (velours seulement)
  { name: 'mat-velvet-landscape', src: 'mat-velvet-landscape.webp', q: 80, group: 'mat' },
  { name: 'mat-velvet-portrait', src: 'mat-velvet-portrait.webp', q: 80, group: 'mat' },
  // Panneau joueur, planche C, taille native (amendement 1)
  { name: 'player-panel-clean', src: 'player-panel-clean.png', q: 88, group: 'player' },
  { name: 'player-panel-bg', src: 'player-panel-bg.png', q: 88, group: 'player' },
  { name: 'player-portrait', src: 'player-portrait.png', q: 88, group: 'player' },
  { name: 'player-ribbon', src: 'player-ribbon.png', q: 88, group: 'player' },
  { name: 'player-tag', src: 'player-tag.png', q: 88, group: 'player' },
  { name: 'player-vignette', src: 'player-vignette.png', q: 88, group: 'player' },
  { name: 'player-separator', src: 'player-separator.png', q: 88, group: 'player' },
  // rinceaux des marges de la travée gauche (proto desktop final : .pl-margin, réduits à 36 px de large)
  { name: 'player-rinceau', src: 'player-rinceau.png', q: 88, group: 'player' },
  // Barème
  { name: 'score-panel-bg', src: 'score-panel-bg.png', q: 86, group: 'scores' },
  { name: 'score-herald', src: 'score-herald.png', q: 86, group: 'scores' },
  { name: 'score-lettrine', src: 'score-lettrine.png', q: 86, group: 'scores' },
  { name: 'score-title', src: 'score-title.png', q: 86, group: 'scores' },
  { name: 'score-ornament-top', src: 'score-ornament-top.png', q: 86, group: 'scores' },
  { name: 'score-separator', src: 'score-separator.png', q: 86, group: 'scores' },
  // Plaques
  { name: 'plate-blue-long', src: 'plate-blue-long.png', q: 88, group: 'plates' },
  { name: 'plate-brown-long', src: 'plate-brown-long.png', q: 88, group: 'plates' },
  { name: 'plate-parchment-long', src: 'plate-parchment-long.png', q: 88, group: 'plates' },
  { name: 'plate-brown', src: 'plate-brown.png', q: 88, group: 'plates' },
  { name: 'plate-gray', src: 'plate-gray.png', q: 88, group: 'plates' },
  // Navigation
  { name: 'nav-tab-active', src: 'nav-tab-active.png', q: 88, group: 'nav' },
  { name: 'nav-tab-inactive', src: 'nav-tab-inactive.png', q: 88, group: 'nav' },
  { name: 'nav-column-full', src: 'nav-column-full.png', q: 88, group: 'nav' },
  { name: 'nav-pointer', src: 'nav-pointer.png', q: 88, group: 'nav' },
  // Cadres
  { name: 'frame-parchment', src: 'frame-parchment.png', q: 88, group: 'frames' },
  { name: 'frame-dark', src: 'frame-dark.png', q: 88, group: 'frames' },
  { name: 'ribbon-parchment', src: 'ribbon-parchment.png', q: 88, group: 'frames' },
  { name: 'swatch-brown', src: 'swatch-brown.png', q: 88, group: 'frames' },
  // Écus
  { name: 'shield-active-glow', src: 'shield-active-glow.png', q: 88, group: 'shields' },
  { name: 'shield-blue-fleur', src: 'shield-blue-fleur.png', q: 88, group: 'shields' },
  { name: 'shield-red-lion', src: 'shield-red-lion.png', q: 88, group: 'shields' },
  { name: 'shield-stripes', src: 'shield-stripes.png', q: 88, group: 'shields' },
  { name: 'shield-tower', src: 'shield-tower.png', q: 88, group: 'shields' },
  { name: 'shield-eagle', src: 'shield-eagle.png', q: 88, group: 'shields' },
  { name: 'shield-checker', src: 'shield-checker.png', q: 88, group: 'shields' },
  { name: 'shield-disabled', src: 'shield-disabled.png', q: 88, group: 'shields' },
  // Gains (5 paliers de BANK_TIERS ; gain-750 non livré)
  { name: 'gain-250', src: 'gain-250.png', q: 85, group: 'gains' },
  { name: 'gain-500', src: 'gain-500.png', q: 85, group: 'gains' },
  { name: 'gain-1000', src: 'gain-1000.png', q: 85, group: 'gains' },
  { name: 'gain-1500', src: 'gain-1500.png', q: 85, group: 'gains' },
  { name: 'gain-3000', src: 'gain-3000.png', q: 85, group: 'gains' },
  // Faces de dés 2D : 400 -> 192 px
  { name: 'die-face-bone', src: 'die-face-bone.png', q: 88, width: 192, group: 'dice' },
  { name: 'die-face-marble', src: 'die-face-marble.png', q: 88, width: 192, group: 'dice' },
  { name: 'die-face-obsidian', src: 'die-face-obsidian.png', q: 88, width: 192, group: 'dice' },
  { name: 'die-face-amber', src: 'die-face-amber.png', q: 88, width: 192, group: 'dice' },
  // Icônes et ornements
  ...['dice', 'swords', 'chart', 'book', 'check', 'undo', 'close', 'scroll', 'trophy', 'star']
    .map((n) => ({ name: `ico-${n}`, src: `ico-${n}.png`, q: 90, group: 'icons' })),
  { name: 'ornament-star', src: 'ornament-star.png', q: 90, group: 'icons' },
  { name: 'ornament-fleur', src: 'ornament-fleur.png', q: 90, group: 'icons' },
  // Tuile de parchemin (246×356, proto desktop/assets) : fond tuilé des feuilles et panneaux
  { name: 'parchment', src: 'parchment.webp', q: 82, mode: 'bg', from: 'assets', group: 'textures' },
];

// ---------------------------------------------------------------------------------------------
function args(argv) {
  const o = { out: 'img/v2', dry: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry') o.dry = true;
    else if (a === '--src' || a === '--assets' || a === '--out') o[a.slice(2)] = argv[++i];
    else throw new Error(`argument inconnu : ${a}`);
  }
  if (!o.src) throw new Error('--src <dossier sprites du proto> requis');
  o.src = path.resolve(o.src);
  o.assets = path.resolve(o.assets || path.join(o.src, '..', 'desktop', 'assets'));
  o.out = path.resolve(ROOT, o.out);
  return o;
}

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

async function encode(item, opt) {
  const srcPath = path.join(item.from === 'assets' ? opt.assets : opt.src, item.src);
  if (!fs.existsSync(srcPath)) throw new Error(`source absente : ${srcPath}`);
  const srcBuf = fs.readFileSync(srcPath);
  const meta = await sharp(srcBuf).metadata();
  const srcIsWebp = meta.format === 'webp';

  let pipe = sharp(srcBuf);
  if (item.width) pipe = pipe.resize({ width: item.width, withoutEnlargement: true });
  const { data, info } = await pipe
    .webp({ quality: item.q, alphaQuality: ALPHA_Q, effort: 6 })
    .toBuffer({ resolveWithObject: true });

  let out = data, w = info.width, h = info.height, action = 'encoded';
  if (item.mode === 'bg') {
    // fond : réencodé seulement si le gain atteint 15 %
    if (data.length > srcBuf.length * 0.85) {
      if (!srcIsWebp) throw new Error(`${item.src} : mode bg réservé aux sources WebP`);
      out = srcBuf; w = meta.width; h = meta.height; action = 'copied (gain < 15 %)';
    }
  } else if (data.length >= srcBuf.length) {
    if (srcIsWebp && !item.width) {
      out = srcBuf; w = meta.width; h = meta.height; action = 'copied (réencodage pas plus léger)';
    } else {
      throw new Error(`${item.src} : sortie ${data.length} o >= source ${srcBuf.length} o`);
    }
  }
  if (w > meta.width || h > meta.height) throw new Error(`${item.src} : agrandi (${meta.width}×${meta.height} -> ${w}×${h})`);
  if (out.length > srcBuf.length) throw new Error(`${item.src} : sortie plus lourde que la source`);
  return {
    file: `${item.name}.webp`, w, h, bytes: out.length,
    src: path.relative(path.dirname(opt.src), srcPath), srcW: meta.width, srcH: meta.height, srcBytes: srcBuf.length,
    q: action === 'encoded' ? item.q : null, action, group: item.group, buf: out,
  };
}

async function main() {
  const opt = args(process.argv);
  const names = new Set();
  for (const it of LIST) {
    if (names.has(it.name)) throw new Error(`doublon : ${it.name}`);
    names.add(it.name);
  }
  const results = [];
  for (const it of LIST) results.push(await encode(it, opt));

  // icônes de pouvoirs (extract-powers.cjs) : entrées reprises du manifeste existant
  const manPath = path.join(opt.out, 'manifest.json');
  const kept = fs.existsSync(manPath)
    ? JSON.parse(fs.readFileSync(manPath, 'utf8')).files.filter((f) => /^pw-/.test(f.file) && fs.existsSync(path.join(opt.out, f.file)))
    : [];
  const manifestFiles = results.map(({ buf, ...r }) => r).concat(kept);
  const manifest = {
    generatedBy: 'tools/assets/optimize.cjs',
    source: opt.src,
    budgetBytes: BUDGET,
    files: manifestFiles,
  };
  // le manifeste compte dans le budget : on l'évalue avec un total provisoire puis définitif
  const imgTotal = manifestFiles.reduce((s, r) => s + r.bytes, 0);
  manifest.totalBytes = imgTotal;
  let json = JSON.stringify(manifest, null, 2) + '\n';
  const total = imgTotal + Buffer.byteLength(json);
  manifest.totalBytes = total;
  json = JSON.stringify(manifest, null, 2) + '\n';

  console.log('file'.padEnd(28), 'native'.padEnd(10), 'output'.padEnd(10), 'source'.padStart(10), 'output'.padStart(10), ' action');
  for (const r of results) {
    console.log(
      r.file.padEnd(28), `${r.srcW}×${r.srcH}`.padEnd(10), `${r.w}×${r.h}`.padEnd(10),
      kb(r.srcBytes).padStart(10), kb(r.bytes).padStart(10), ` ${r.action}${r.q ? ` q${r.q}` : ''}`,
    );
  }
  const srcTotal = results.reduce((s, r) => s + r.srcBytes, 0);
  if (kept.length) console.log(`(+ ${kept.length} icônes de pouvoirs pw-*.webp conservées, ${kb(kept.reduce((s, f) => s + f.bytes, 0))})`);
  console.log(`\n${results.length} fichiers : sources ${kb(srcTotal)} -> img/v2 ${kb(total)} (dont manifest.json), budget ${kb(BUDGET)}`);
  if (total > BUDGET) {
    console.error(`ÉCHEC : img/v2 dépasse le budget (${total} > ${BUDGET} octets)`);
    process.exit(1);
  }
  if (opt.dry) { console.log('(--dry : rien écrit)'); return; }

  fs.mkdirSync(opt.out, { recursive: true });
  const keep = new Set(results.map((r) => r.file).concat('manifest.json'));
  for (const f of fs.readdirSync(opt.out)) {
    if (!keep.has(f) && !/^pw-/.test(f) && /\.(webp|png|jpg)$/i.test(f)) {
      fs.unlinkSync(path.join(opt.out, f));
      console.log(`supprimé (hors liste) : ${f}`);
    }
  }
  for (const r of results) fs.writeFileSync(path.join(opt.out, r.file), r.buf);
  fs.writeFileSync(path.join(opt.out, 'manifest.json'), json);
  console.log(`écrit : ${path.relative(ROOT, opt.out)}/ (+ manifest.json)`);
}

main().catch((e) => { console.error(`ÉCHEC : ${e.message}`); process.exit(1); });

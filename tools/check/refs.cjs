#!/usr/bin/env node
// Références cassées : chaque fichier cité par la page, les feuilles de style, le code, le manifeste et la
// liste de précache du service worker doit répondre 200 avec le bon type de contenu.
//
//   NODE_PATH=…/node_modules PW_CHROME=…/chrome-headless-shell node tools/check/refs.cjs http://127.0.0.1:8799
//
// Pourquoi : le serveur renvoie index.html (200, text/html) pour tout chemin inconnu (application d'une
// seule page). Une image ou un script absent ne donne donc ni 404 ni erreur console : seul le type trahit.
//  1. statique : index.html (src, href), css/*.css (url(), relatifs à la feuille), js/**/*.js hors
//     js/vendor (imports statiques et dynamiques, new URL(…, import.meta.url), chaînes « img/… »,
//     « fonts/… », « icons/… »), js/sprites.js (SPRITES), manifest.webmanifest (icônes), sw.js (ASSETS) ;
//  2. à l'exécution (Chromium headless, sans fenêtre) : préparation, panneaux, partie dans l'app avec un
//     lancer, vrais dés, tirage des pouvoirs, dans les trois dispositions ; chaque réponse image, feuille,
//     script, police ou manifeste est contrôlée (noms construits à l'exécution compris).
// Code de sortie 1 si une référence est cassée.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.resolve(__dirname, '..', '..');
const BASE = (process.argv[2] || 'http://127.0.0.1:8799').replace(/\/$/, '');
const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';

const TYPES = {
  '.js': /javascript/,
  '.mjs': /javascript/,
  '.css': /^text\/css/,
  '.webp': /^image\/webp/,
  '.png': /^image\/png/,
  '.jpg': /^image\/jpeg/,
  '.jpeg': /^image\/jpeg/,
  '.svg': /^image\/svg\+xml/,
  '.woff2': /^font\/woff2/,
  '.html': /^text\/html/,
  '.webmanifest': /^application\/(manifest\+)?json/,
};

const refs = new Map(); // chemin depuis la racine -> Set(origines)
function add(p, from) {
  p = p.split(/[?#]/)[0];
  if (!p || /^(data:|https?:|blob:|mailto:)/.test(p)) return;
  if (!refs.has(p)) refs.set(p, new Set());
  refs.get(p).add(from);
}
const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
function resolveFrom(file, spec) {
  if (spec.startsWith('/')) return spec.slice(1);
  return rel(path.resolve(path.dirname(path.join(ROOT, file)), spec));
}
function walk(dir, re) {
  const out = [];
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const r = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(r, re));
    else if (re.test(r)) out.push(r);
  }
  return out;
}

async function collectStatic() {
  // index.html
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const m of html.matchAll(/\s(?:src|href)="([^"#][^"]*)"/g)) add(resolveFrom('index.html', m[1]), 'index.html');
  // feuilles de style
  for (const f of walk('css', /\.css$/)) {
    const css = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) add(resolveFrom(f, m[1]), f);
  }
  // code
  for (const f of walk('js', /\.m?js$/).filter((f) => !f.startsWith('js/vendor/'))) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/(?:^|\n)\s*import\s+(?:[^'"]*?from\s+)?['"](\.{1,2}\/[^'"]+)['"]/g)) add(resolveFrom(f, m[1]), f);
    for (const m of src.matchAll(/import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) add(resolveFrom(f, m[1]), f);
    for (const m of src.matchAll(/load\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) add(resolveFrom(f, m[1]), f);
    for (const m of src.matchAll(/new URL\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*,\s*import\.meta\.url\s*\)/g)) add(resolveFrom(f, m[1]), f);
    // chemins d'images, polices, icônes dans des chaînes (relatifs à la page) ; les gabarits ${…} sont vus à l'exécution
    for (const m of src.matchAll(/['"`]((?:img|fonts|icons)\/[A-Za-z0-9_\-./]+\.(?:webp|png|jpe?g|svg|woff2))['"`]/g)) add(m[1], f);
  }
  // sprites.js : tous les sprites livrés
  const sprites = await import(pathToFileURL(path.join(ROOT, 'js/sprites.js')).href);
  for (const s of Object.values(sprites.SPRITES ?? {})) if (s?.src) add(s.src, 'js/sprites.js');
  // manifeste
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  for (const i of man.icons ?? []) add(i.src.replace(/^\.?\//, ''), 'manifest.webmanifest');
  if (man.start_url) add(man.start_url.replace(/^\.?\//, '') || 'index.html', 'manifest.webmanifest');
  // précache
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const list = JSON.parse(sw.match(/const ASSETS = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));
  for (const p of list) add(p === './' ? '' : p, 'sw.js');
}

function expectType(p, type) {
  if (p === '' || p.endsWith('/')) return /^text\/html/.test(type);
  const ext = path.extname(p).toLowerCase();
  const re = TYPES[ext];
  if (!re) return !/^text\/html/.test(type);
  return re.test(type);
}

async function checkStatic() {
  await collectStatic();
  const bad = [];
  const list = [...refs.keys()].sort();
  await Promise.all(
    list.map(async (p) => {
      let res;
      try {
        res = await fetch(`${BASE}/${p}`, { redirect: 'manual' });
      } catch (e) {
        bad.push(`${p} : ${e.message}`);
        return;
      }
      const type = res.headers.get('content-type') || '';
      await res.arrayBuffer();
      if (res.status !== 200) bad.push(`${p} : HTTP ${res.status} (cité par ${[...refs.get(p)].join(', ')})`);
      else if (!expectType(p, type)) bad.push(`${p} : type ${type} (cité par ${[...refs.get(p)].join(', ')})`);
    })
  );
  return { count: list.length, bad };
}

async function checkRuntime() {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const seen = new Map(); // url -> {status, type, kind}
  const errors = [];
  const VIEWS = [
    ['portrait', 430, 932],
    ['wide', 1440, 900],
    ['low', 844, 390],
  ];
  const step = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    for (const [name, w, h] of VIEWS) {
      for (const scenario of ['app', 'real', 'powers']) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
        const page = await ctx.newPage();
        page.on('response', async (r) => {
          const kind = r.request().resourceType();
          if (!['image', 'stylesheet', 'script', 'font', 'manifest', 'document'].includes(kind)) return;
          const u = new URL(r.url());
          if (u.origin !== new URL(BASE).origin || u.pathname.startsWith('/api/')) return;
          seen.set(u.pathname, { status: r.status(), type: r.headers()['content-type'] || '', kind, where: `${name}/${scenario}` });
        });
        page.on('pageerror', (e) => errors.push(`${name}/${scenario} pageerror: ${e.message}`));
        await page.goto(`${BASE}/?test=1`);
        await page.waitForFunction(() => window.__dk && document.body.dataset.screen, null, { timeout: 15000 });
        for (const tab of ['table', 'classement', 'regles']) {
          await page.evaluate((t) => document.querySelector(`#tabs [data-tab="${t}"]`)?.click(), tab);
          await step(150);
          await page.evaluate(() => document.querySelector('#pane [data-act="close"]')?.click());
        }
        await page.evaluate(async (scenario) => {
          const q = (s) => document.querySelector(s);
          q(`[data-act="setup-opt"][data-key="roll"][data-v="${scenario === 'real' ? 'real' : 'app'}"]`)?.click();
          if (scenario === 'powers') q('[data-act="setup-opt"][data-key="mode"][data-v="powers"]')?.click();
          q('[data-act="setup-start"]')?.click();
        }, scenario);
        await step(400);
        if (scenario === 'app') {
          await page.evaluate(async () => {
            const G = await import('/js/game.js');
            window.__dk.act(G.rollDice);
          });
          await step(3200);
          await page.evaluate(() => document.querySelector('[data-act="game-bareme"]')?.click());
          await step(200);
        } else if (scenario === 'powers') {
          await step(1500);
        }
        await page.waitForLoadState('networkidle').catch(() => {});
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
  const bad = [];
  for (const [p, r] of seen) {
    if (r.status !== 200 && r.status !== 304) bad.push(`${p} : HTTP ${r.status} (${r.kind}, ${r.where})`);
    else if (r.kind !== 'document' && !expectType(p.slice(1), r.type)) bad.push(`${p} : type ${r.type} (${r.kind}, ${r.where})`);
  }
  return { count: seen.size, bad, errors };
}

(async () => {
  let failed = 0;
  const s = await checkStatic();
  console.log(`statique : ${s.count} références`);
  for (const b of s.bad) console.log(`  ÉCHEC  ${b}`);
  failed += s.bad.length;
  if (process.argv.includes('--static')) process.exit(failed ? 1 : 0);
  const r = await checkRuntime();
  console.log(`exécution : ${r.count} fichiers chargés (3 dispositions × préparation, panneaux, partie dans l'app, vrais dés, pouvoirs)`);
  for (const b of r.bad) console.log(`  ÉCHEC  ${b}`);
  for (const e of r.errors) console.log(`  ÉCHEC  ${e}`);
  failed += r.bad.length + r.errors.length;
  console.log(failed ? `\nrefs : ${failed} échec(s)` : '\nrefs : toutes les références répondent 200 avec le bon type');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(`ÉCHEC : ${e.stack || e.message}`);
  process.exit(1);
});

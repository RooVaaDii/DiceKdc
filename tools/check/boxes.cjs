#!/usr/bin/env node
// Relevé des boîtes, sans fenêtre (Chromium headless) : garantie « téléphone inchangé » des chantiers grand écran.
//
//   NODE_PATH=…/node_modules node tools/check/boxes.cjs save    ref.json  [options]
//   NODE_PATH=…/node_modules node tools/check/boxes.cjs compare ref.json[,ref2.json…]  [options]
//
// Les fichiers LOCAUX du projet sont servis sous l'origine de la prod par interception (aucun port occupé) ;
// les GET /api/ sont relayés à la prod (ou rejoués depuis --api=fichier.json, enregistré au premier passage),
// toute autre requête /api/ reçoit 503. Mode ?test=1 (window.__dk), Math.random rendu déterministe.
//
// Écrans relevés : accueil, page d'un mode, Classement (Trophées), Profil (Exploits, Statistiques, Armoiries),
// Règles, Table, Moi, partie avant et après un lancer, feuilles menu et barème, panneau en partie, fin, tirage.
// Pour chaque sélecteur : les boîtes (getBoundingClientRect) des 6 premiers éléments, et scrollWidth/scrollHeight.
//
// Options
//   --vps=390x844,375x667,844x390   formats (défaut : les trois formats téléphone)
//   --api=fichier.json              réponses de l'API figées (rejouées si le fichier existe, sinon enregistrées)
//   --overlay=dossier               fichiers servis en priorité depuis ce dossier (ex. copies d'avant un lot)
//   --strip=regex                   lignes d'index.html retirées si elles correspondent (ex. "wide-|pointer\.css")
//   --tol=0.5                       tolérance de comparaison, en px
// Code de sortie 1 si compare trouve un écart (ou une erreur de page).
'use strict';
const path = require('node:path');
const fs = require('node:fs');

let pw;
try {
  pw = require('playwright-core');
} catch {
  pw = require('playwright');
}
const { chromium } = pw;

const EXE =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const ROOT = path.resolve(__dirname, '..', '..');
const ORIGIN = 'https://dicekdc.romain-vadillo.workers.dev';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function opt(name, dflt = null) {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? a.slice(name.length + 3) : dflt;
}

/** Interception : fichiers locaux (ou du dossier overlay), API relayée ou rejouée. */
async function serve(page, { overlay = null, strip = null, api = null } = {}) {
  const cache = api && fs.existsSync(api) ? JSON.parse(fs.readFileSync(api, 'utf8')) : null;
  const rec = api && !cache ? {} : null;
  await page.route('**/*', async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.origin !== ORIGIN) return route.abort();
    if (u.pathname.startsWith('/api/')) {
      if (req.method() !== 'GET') return route.fulfill({ status: 503, body: '' });
      const key = u.pathname + u.search;
      if (cache) {
        const c = cache[key];
        if (!c) return route.fulfill({ status: 503, body: '' });
        return route.fulfill({ status: c.status, contentType: c.type, body: Buffer.from(c.body, 'base64') });
      }
      try {
        const res = await route.fetch();
        const body = await res.body();
        if (rec) rec[key] = { status: res.status(), type: res.headers()['content-type'] || 'application/json', body: body.toString('base64') };
        return route.fulfill({ response: res, body });
      } catch {
        return route.fulfill({ status: 503, body: '' });
      }
    }
    if (req.method() !== 'GET') return route.abort();
    const rel = decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname);
    let f = path.join(ROOT, rel);
    if (overlay && fs.existsSync(path.join(overlay, rel)) && fs.statSync(path.join(overlay, rel)).isFile()) f = path.join(overlay, rel);
    else if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f);
    if (strip && rel === '/index.html') {
      const re = new RegExp(strip);
      body = body.toString('utf8').split('\n').filter((l) => !re.test(l)).join('\n');
    }
    return route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body });
  });
  return () => rec && fs.writeFileSync(api, JSON.stringify(rec));
}

/** Math.random déterministe (mêmes noms de bots, mêmes tirages d'un passage à l'autre). */
const SEED = () => {
  let s = 0x9e3779b9;
  Math.random = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1e9) / 1e9;
  };
};

async function launch() {
  return chromium.launch({ executablePath: EXE, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
}

/** Ouvre l'app (?test=1) à un format donné ; renvoie { ctx, page, errs, done }. */
async function openApp(browser, [w, h], o = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', deviceScaleFactor: o.dpr ?? 2, reducedMotion: o.reducedMotion ?? 'no-preference', hasTouch: !!o.touch });
  const page = await ctx.newPage();
  if (o.seed !== false) await page.addInitScript(SEED);
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/503|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text());
  });
  const done = await serve(page, o);
  await page.goto(ORIGIN + '/?test=1', { waitUntil: 'load' });
  await page.waitForSelector('.screen.setup', { timeout: 15000 });
  await sleep(o.settle ?? 1500);
  return { ctx, page, errs, done };
}

/** Boîtes des sélecteurs (6 premiers éléments chacun), arrondies au centième. */
function boxesOf(sels) {
  const r2 = (n) => Math.round(n * 100) / 100;
  const out = {};
  for (const s of sels) {
    const els = [...document.querySelectorAll(s)].slice(0, 6);
    out[s] = els.map((el) => {
      const r = el.getBoundingClientRect();
      return [r2(r.left), r2(r.top), r2(r.width), r2(r.height), el.scrollWidth, el.scrollHeight];
    });
  }
  const d = document.scrollingElement;
  out['@doc'] = [[0, 0, innerWidth, innerHeight, d.scrollWidth, d.scrollHeight]];
  return out;
}

const SHELL = ['#shell', '#app', '#pane', '#tabs', '#tabs .tab', '.tab-ico', '.tab-label'];
const SCREENS = {
  home: [...SHELL, '.screen', '.app-head', '.mode-list', '.mode-banner', '.setup-join, [data-act="setup-join"]'],
  mode: [...SHELL, '.screen', '.sm-head', '.sm-details', '.sec-players', '.p-list', '.p-row', '.p-adder', '.sec-game', '.seg', '.action-bar', '.setup-start'],
  pane: [...SHELL, '.pane', '.pane-x', '.pane-title', '.pane-body', '.rank-tabs', '.rank-body', '.troph-row', '.troph-row .plate', '.pro', '.pro-top', '.pro-show', '.pro-show .plate', '.pro-tabs', '.pro-body', '.pro-road', '.pf-tiles', '.pro-grid', '.sw', '.rules-cols', '.score-table', '.join-form', '.invite', '.open-tables', '.table-open-wrap'],
  game: [...SHELL, '.screen.game', '.game-top', '.scores', '.score', '.table-area', '.tray-in', '.dice-zone', '.dice-zone .die', '.tray-foot', '.sel-line', '.powers', '.actions', '.actions .btn'],
  sheet: ['#sheet', '.sheet', '.sheet-x', '.sheet-title', '.sheet-actions', '.sheet .btn'],
  over: [...SHELL, '.screen', '.over-head', '.rk-list', '.action-bar', '.action-bar .btn'],
  draft: [...SHELL, '.screen', '.pw-card', '.action-bar', '.draft-actions'],
};

/** Parcours complet à un format : renvoie { écran: boîtes }. */
async function walk(page) {
  const R = {};
  // relevé pris une fois la mise en page stable (deux relevés identiques à 400 ms d'écart, 8 essais au plus) :
  // polices, images et données arrivent à leur rythme
  const m = async (name, kind, wait = 0) => {
    if (wait) await sleep(wait);
    let prev = JSON.stringify(await page.evaluate(boxesOf, SCREENS[kind]));
    for (let i = 0; i < 8; i++) {
      await sleep(400);
      const now = JSON.stringify(await page.evaluate(boxesOf, SCREENS[kind]));
      if (now === prev) break;
      prev = now;
    }
    R[name] = JSON.parse(prev);
  };
  const ev = (fn, arg) => page.evaluate(fn, arg);
  await m('home', 'home');
  await ev(() => document.querySelector('[data-act="setup-opt"][data-key="mode"][data-v="classic"]')?.click());
  await m('mode', 'mode', 600);
  await ev(() => window.__dk.core.openPane('classement'));
  await m('classement', 'pane', 2500);
  const pid = await ev(() => document.querySelector('[data-act="rank-profile"]')?.dataset.id || null);
  await ev((id) => window.__dk.core.openPane('profil', { id: id || 'essai', from: 'classement' }), pid);
  await sleep(2500);
  await ev(() => document.querySelector('.reveal .rv-skip')?.click());
  for (const t of ['exploits', 'stats', 'armes']) {
    await ev((t) => document.querySelector(`[data-act="pro-tab"][data-tab="${t}"]`)?.click(), t);
    await m('profil-' + t, 'pane', 900);
  }
  await ev(() => window.__dk.core.openPane('regles'));
  await m('regles', 'pane', 600);
  await ev(() => window.__dk.core.openPane('table'));
  await m('table', 'pane', 800);
  await ev(() => window.__dk.core.openPane('moi'));
  await m('moi', 'pane', 800);
  await ev(() => window.__dk.core.closePane());
  await sleep(300);
  // partie : deux joueurs au moins, dés de l'app
  const n = await ev(() => document.querySelectorAll('.p-row').length);
  for (let i = n; i < 2; i++) {
    await ev(() => document.querySelector('[data-act="setup-add-bot"]')?.click());
    await sleep(200);
  }
  await ev(() => document.querySelector('[data-act="setup-opt"][data-key="roll"][data-v="app"]')?.click());
  await sleep(200);
  await ev(() => document.querySelector('[data-act="setup-start"]')?.click());
  await page.waitForSelector('.screen.game', { timeout: 8000 });
  await m('game', 'game', 2500);
  await ev(() => document.querySelector('[data-act="game-roll"]')?.click());
  await m('game-lance', 'game', 4500);
  await ev(() => document.querySelector('[data-act="menu-open"]')?.click());
  await m('feuille-menu', 'sheet', 600);
  await ev(() => window.__dk.core.closeModal());
  await ev(() => document.querySelector('[data-act="game-bareme"]')?.click());
  await m('feuille-bareme', 'sheet', 600);
  await ev(() => window.__dk.core.closeModal());
  await ev(() => window.__dk.core.openPane('regles'));
  await m('game-regles', 'pane', 700);
  await ev(() => window.__dk.core.closePane());
  await sleep(300);
  await ev(() => window.__dk.act((g) => ({ ...g, phase: 'over', winners: [0], players: g.players.map((p, i) => (i ? p : { ...p, score: g.target })) })));
  await m('over', 'over', 1500);
  // tirage des pouvoirs
  await ev(() => window.__dk.core.quitToSetup());
  await sleep(600);
  await ev(() => document.querySelector('[data-act="setup-back"]')?.click());
  await sleep(400);
  await ev(() => document.querySelector('[data-act="setup-opt"][data-key="mode"][data-v="powers"]')?.click());
  await sleep(500);
  await ev(() => document.querySelector('[data-act="setup-start"]')?.click());
  await sleep(2500);
  await ev(() => document.querySelector('#app .draft')?.click());
  await m('tirage', 'draft', 1200);
  return R;
}

/** Écarts entre deux relevés (au-delà de tol px). */
function diff(A, B, tol) {
  const out = [];
  for (const vp of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[vp] ?? {};
    const b = B[vp] ?? {};
    for (const scr of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (scr === 'errs') continue;
      const sa = a[scr] ?? {};
      const sb = b[scr] ?? {};
      for (const sel of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
        const ea = sa[sel] ?? [];
        const eb = sb[sel] ?? [];
        if (ea.length !== eb.length) {
          out.push(`${vp} ${scr} ${sel} : ${ea.length} élément(s) -> ${eb.length}`);
          continue;
        }
        ea.forEach((ra, i) => {
          const rb = eb[i];
          const bad = ra.some((v, k) => Math.abs(v - rb[k]) > (k >= 4 ? 1 : tol));
          if (bad) out.push(`${vp} ${scr} ${sel}[${i}] : [${ra.join(', ')}] -> [${rb.join(', ')}]`);
        });
      }
    }
  }
  return out;
}

async function main() {
  const [cmd, file] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  if (!['save', 'compare'].includes(cmd) || !file) {
    console.error('usage : boxes.cjs save|compare fichier.json [--vps=…] [--api=…] [--overlay=…] [--strip=…] [--tol=0.5]');
    process.exit(2);
  }
  const vps = opt('vps', '390x844,375x667,844x390').split(',').map((s) => s.split('x').map(Number));
  const o = { overlay: opt('overlay'), strip: opt('strip'), api: opt('api') };
  const tol = Number(opt('tol', '0.5'));
  const browser = await launch();
  const all = {};
  let errors = 0;
  try {
    for (const vp of vps) {
      const { ctx, page, errs, done } = await openApp(browser, vp, { ...o, dpr: vp[0] < 800 ? 3 : 2 });
      const key = vp.join('x');
      try {
        all[key] = await walk(page);
      } catch (e) {
        all[key] = { ERR: { x: [[0, 0, 0, 0, 0, 0]] } };
        errs.push('parcours : ' + e.message.split('\n')[0]);
      }
      all[key].errs = errs;
      errors += errs.length;
      for (const e of errs) console.log(`${key} ${e}`);
      done();
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  const count = Object.values(all).reduce((n, R) => n + Object.entries(R).filter(([k]) => k !== 'errs').reduce((m, [, s]) => m + Object.values(s).reduce((q, l) => q + l.length, 0), 0), 0);
  if (cmd === 'save') {
    fs.writeFileSync(file, JSON.stringify(all));
    console.log(`relevé enregistré : ${file} (${Object.keys(all).length} formats, ${count} boîtes, ${errors} erreur(s) de page)`);
    process.exit(errors ? 1 : 0);
  }
  // plusieurs relevés de référence (a.json,b.json) : un écart ne compte que s'il sépare le relevé de chacun d'eux
  // (certaines boîtes varient d'un chargement à l'autre, à fichiers identiques : la référence en garde les états)
  const refs = file.split(',').map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const sets = refs.map((ref) => new Set(diff(ref, all, tol).map((l) => l.split(' : ')[0])));
  const d = diff(refs[0], all, tol).filter((l) => sets.every((s) => s.has(l.split(' : ')[0])));
  for (const l of d.slice(0, 80)) console.log(l);
  console.log(`comparaison : ${count} boîtes, ${d.length} écart(s) au-delà de ${tol} px, ${errors} erreur(s) de page`);
  process.exit(d.length || errors ? 1 : 0);
}

module.exports = { EXE, ROOT, ORIGIN, sleep, serve, launch, openApp, boxesOf, walk, diff, SEED };
if (require.main === module) main().catch((e) => {
  console.error(e);
  process.exit(1);
});

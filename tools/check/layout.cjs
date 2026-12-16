#!/usr/bin/env node
/* Contrôle mécanique des trois compositions de la coquille (agent D), sans fenêtre (Chromium headless).
 *
 *   export NODE_PATH=/private/tmp/claude-503/s/766124109821/scratchpad/tools/node_modules
 *   export PW_CHROME=…/chrome-headless-shell
 *   node tools/check/layout.cjs http://127.0.0.1:8792 [--only 390x844,1280x720] [--verbose]
 *
 * Pour chaque viewport (390×844, 430×932, 844×390, 932×430, 1280×720, 1440×900, 1920×1080) :
 *   - data-layout attendu (portrait / low / wide) sur <body> et <html> ;
 *   - préparation : pas de débordement horizontal ; 4 onglets ; chaque panneau s'ouvre et se ferme ;
 *   - partie (dés de l'app, 2 joueurs ; puis 4 joueurs ; puis vrais dés) : aucun défilement de page,
 *     pas de débordement, toutes les commandes d'action dans le viewport, cibles >= 44 px en portrait
 *     et low, [data-dice-zone] non vide, Jouer ouvre le menu ; après un lancer, dés affichés ;
 *   - zéro erreur console (hors /api/ contre un serveur statique), toutes les images chargées
 *     (<img> complètes, aucune requête d'image/feuille/script en échec).
 * Code de sortie 1 en cas d'échec. Fichier .cjs : le dépôt est en ESM et l'ESM ignore NODE_PATH.
 */
'use strict';
const { chromium } = require('playwright-core');

const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const args = process.argv.slice(2);
const BASE = (args.find((a) => /^https?:\/\//.test(a)) || 'http://127.0.0.1:8792').replace(/\/$/, '');
const onlyArg = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const VERBOSE = args.includes('--verbose');

const VIEWPORTS = [
  [390, 844, 'portrait'],
  [430, 932, 'portrait'],
  [844, 390, 'low'],
  [932, 430, 'low'],
  [1280, 720, 'wide'],
  [1440, 900, 'wide'],
  [1920, 1080, 'wide'],
].filter(([w, h]) => !onlyArg || onlyArg.includes(`${w}x${h}`));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  // départ propre : pas de partie sauvegardée d'un passage précédent
  await ctx.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('__layout_init')) {
        localStorage.clear();
        sessionStorage.setItem('__layout_init', '1');
      }
    } catch {
      /* stockage indisponible */
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/\/api\//.test(t) || /\/api\//.test(m.location()?.url ?? '')) return;
    errors.push(t);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => {
    if (r.url().includes('/api/') || r.failure()?.errorText === 'net::ERR_ABORTED') return;
    failed.push(`${r.url()} ${r.failure()?.errorText}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().includes('/api/')) failed.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(BASE + '/?test=1');
  await page.waitForFunction(() => window.__dk && document.body.dataset.screen, null, { timeout: 15000 });
  return { ctx, page, errors, failed };
}

const tap = async (page, sel) => {
  const ok = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el || el.disabled) return false;
    el.click();
    return true;
  }, sel);
  if (!ok) throw new Error(`élément absent ou désactivé : ${sel}`);
};
const until = async (page, fn, arg, ms, what) => {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms, polling: 50 });
  } catch {
    throw new Error(`délai dépassé : ${what}`);
  }
};

/** Mesures de la page : débordements, commandes hors viewport, petites cibles, zone des dés. */
function measure(layout) {
  const vw = innerWidth;
  const vh = innerHeight;
  const se = document.scrollingElement;
  const out = { overflowX: se.scrollWidth - vw, overflowY: se.scrollHeight - vh, outside: [], small: [], zone: null, images: [] };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden]');
  };
  const label = (el) => el.id ? `#${el.id}` : `${el.tagName.toLowerCase()}${el.dataset.act ? `[data-act=${el.dataset.act}]` : ''}${el.dataset.tab ? `[data-tab=${el.dataset.tab}]` : ''}${el.dataset.i ? `[i=${el.dataset.i}]` : ''}${el.dataset.v ? `[v=${el.dataset.v}]` : ''}`;
  const controls = [...document.querySelectorAll('#shell button, #shell [data-act]')].filter(visible).filter((el) => !el.closest('#pane') && !el.closest('#dice-layer'));
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    if (r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5) out.outside.push(`${label(el)} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
    if (layout !== 'wide' && (r.width < 43.5 || r.height < 43.5)) out.small.push(`${label(el)} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`);
  }
  const z = document.querySelector('[data-dice-zone]');
  if (z) {
    const r = z.getBoundingClientRect();
    out.zone = { w: Math.round(r.width), h: Math.round(r.height), inView: r.left >= -10 && r.top >= -10 && r.right <= vw + 10 && r.bottom <= vh + 10 };
  }
  out.images = [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src'));
  return out;
}

async function checkPanes(page, failures, where) {
  const tabs = await page.evaluate(() => [...document.querySelectorAll('#tabs [data-tab]')].map((t) => t.dataset.tab));
  if (JSON.stringify(tabs) !== JSON.stringify(['jouer', 'table', 'classement', 'regles'])) failures.push(`${where} : onglets ${tabs}`);
  for (const name of ['table', 'classement', 'regles']) {
    await tap(page, `#tabs [data-tab="${name}"]`);
    try {
      await until(page, (n) => !document.getElementById('pane').hidden && document.querySelector(`#pane .pane-${n}`), name, 3000, `panneau ${name}`);
    } catch (e) {
      failures.push(`${where} : ${e.message}`);
      continue;
    }
    await sleep(400); // fin de l'animation d'entrée
    // le panneau tient dans le viewport et l'onglet est marqué
    const st = await page.evaluate(() => {
      const r = document.querySelector('#pane .pane').getBoundingClientRect();
      const t = document.querySelector('#tabs .tab[aria-pressed="true"]');
      return { in: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, w: r.width, h: r.height, tab: t?.dataset.tab, x: document.querySelector('#pane [data-act="close"]')?.getBoundingClientRect().width };
    });
    if (!st.in || st.w < 200 || st.h < 150) failures.push(`${where} : panneau ${name} hors viewport ou trop petit (${Math.round(st.w)}×${Math.round(st.h)})`);
    if (st.tab !== name) failures.push(`${where} : onglet actif ${st.tab} au lieu de ${name}`);
    await tap(page, '#pane [data-act="close"]');
    const closed = await page.evaluate(() => document.getElementById('pane').hidden);
    if (!closed) failures.push(`${where} : panneau ${name} pas fermé`);
  }
}

async function startGame(page, { players = 2, real = false } = {}) {
  await tap(page, `[data-act="setup-opt"][data-key="roll"][data-v="${real ? 'real' : 'app'}"]`).catch(() => {});
  for (let i = 2; i < players; i++) await tap(page, '[data-act="setup-add-bot"]').catch(() => tap(page, '[data-act="setup-add"]'));
  await tap(page, '[data-act="setup-start"]');
  await until(page, () => document.body.dataset.screen === 'game' || document.body.dataset.screen === 'draft', null, 5000, 'écran de jeu');
  // la partie commence par un humain (le premier joueur) ; on ne laisse pas les bots jouer pendant les mesures
}

function report(where, m, failures, layout) {
  if (m.overflowX > 0.5) failures.push(`${where} : débordement horizontal ${m.overflowX}px`);
  if (m.overflowY > 0.5) failures.push(`${where} : défilement vertical ${m.overflowY}px`);
  for (const o of m.outside) failures.push(`${where} : hors viewport ${o}`);
  if (layout !== 'wide') for (const s of m.small) failures.push(`${where} : cible < 44 px ${s}`);
  if (!m.zone || m.zone.w < 40 || m.zone.h < 40) failures.push(`${where} : [data-dice-zone] vide ${JSON.stringify(m.zone)}`);
  else if (!m.zone.inView) failures.push(`${where} : [data-dice-zone] hors viewport`);
  for (const i of m.images) failures.push(`${where} : image non chargée ${i}`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const all = [];
  for (const [w, h, want] of VIEWPORTS) {
    const tag = `${w}×${h}`;
    const failures = [];
    const notes = [];
    const { ctx, page, errors, failed } = await open(browser, w, h);
    try {
      const lay = await page.evaluate(() => ({ body: document.body.dataset.layout, html: document.documentElement.dataset.layout }));
      if (lay.body !== want || lay.html !== want) failures.push(`data-layout ${JSON.stringify(lay)} au lieu de ${want}`);
      const ms = await page.evaluate(() => {
        const se = document.scrollingElement;
        return { x: se.scrollWidth - innerWidth };
      });
      if (ms.x > 0.5) failures.push(`préparation : débordement horizontal ${ms.x}px`);
      await checkPanes(page, failures, 'préparation');

      // partie : 2 joueurs, dés de l'app
      await startGame(page);
      await sleep(250);
      let m = await page.evaluate(measure, want);
      report('partie (2 j.)', m, failures, want);
      // Jouer ouvre le menu en partie
      await tap(page, '#tabs [data-tab="jouer"]');
      await sleep(400);
      const menu = await page.evaluate(() => !document.getElementById('modal').hidden);
      if (!menu) failures.push('partie : Jouer n\'ouvre pas le menu');
      else {
        const inView = await page.evaluate(() => {
          const r = document.querySelector('#modal .sheet').getBoundingClientRect();
          return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
        });
        if (!inView) failures.push('partie : feuille du menu hors viewport');
        await tap(page, '#modal [data-act="close"]');
      }
      await checkPanes(page, failures, 'partie');
      // lancer : dés affichés (DiceView, 3D ou 2D, ou repli 2D de l'écran)
      await tap(page, '#btn-roll');
      await until(page, () => !!window.__dk.game.turn.roll, null, 3000, 'lancer');
      await sleep(1600);
      const dice = await page.evaluate(() => {
        const L = document.getElementById('dice-layer');
        return {
          canvas: !!L.querySelector('canvas'),
          d2: L.querySelectorAll('.die2d').length,
          fb: document.querySelectorAll('#app .fb-die').length,
          mode: L.className,
          n: window.__dk.game.turn.roll.length,
        };
      });
      if (!dice.canvas && dice.d2 < dice.n && dice.fb < dice.n) failures.push(`après lancer : dés non affichés ${JSON.stringify(dice)}`);
      notes.push(`dés : ${dice.canvas ? '3D (canvas)' : dice.d2 ? `2D DiceView (${dice.d2})` : `repli 2D (${dice.fb})`}`);
      m = await page.evaluate(measure, want);
      report('partie après lancer', m, failures, want);
      // fiche du joueur et barème (portrait, low)
      await tap(page, '[data-act="game-profile"][data-i="0"]');
      await sleep(400);
      const prof = await page.evaluate(() => {
        const s = document.querySelector('#modal .profile-sheet');
        if (!s) return null;
        const r = s.getBoundingClientRect();
        const art = s.querySelector('.profile-panel').getBoundingClientRect();
        return { in: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, aw: art.width, ah: art.height };
      });
      if (!prof) failures.push('fiche du joueur absente');
      else {
        if (!prof.in) failures.push('fiche du joueur hors viewport');
        if (prof.aw > 130.5 || prof.ah > 397) failures.push(`fiche : planche ${prof.aw}×${prof.ah} > 130×397`);
      }
      await page.evaluate(() => document.querySelector('#modal [data-act="close"]')?.click());
      if (want !== 'wide') {
        await tap(page, '[data-act="game-bareme"]');
        await sleep(400);
        const bar = await page.evaluate(() => {
          const s = document.querySelector('#modal .bareme-sheet');
          if (!s) return null;
          const r = s.getBoundingClientRect();
          return { in: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, rows: s.querySelectorAll('.row').length, scroll: s.scrollHeight > s.clientHeight + 1 };
        });
        if (!bar || bar.rows !== 10) failures.push(`barème : ${JSON.stringify(bar)}`);
        else if (!bar.in) failures.push('barème hors viewport');
        else if (bar.scroll) notes.push('barème : la feuille défile');
        await page.evaluate(() => document.querySelector('#modal [data-act="close"]')?.click());
      } else {
        const bays = await page.evaluate(() => ({
          l: !!document.querySelector('#bay-l .pl-panel'),
          r: document.querySelectorAll('#bay-r .scores .row').length,
          name: document.querySelector('#bay-l .player-name')?.textContent.trim(),
        }));
        if (!bays.l || bays.r !== 10 || !bays.name) failures.push(`travées : ${JSON.stringify(bays)}`);
      }
      await ctx.close();

      // 4 joueurs (bandeau en rangée)
      {
        const o = await open(browser, w, h);
        await startGame(o.page, { players: 4 });
        await o.page.evaluate(() => (window.__dk.fast = false));
        await sleep(250);
        const m4 = await o.page.evaluate(measure, want);
        report('partie (4 j.)', m4, failures, want);
        for (const e of o.errors) errors.push(e);
        for (const f of o.failed) failed.push(f);
        await o.ctx.close();
      }
      // vrais dés (pavé des faces, Rien ne marque)
      {
        const o = await open(browser, w, h);
        await startGame(o.page, { real: true });
        await sleep(250);
        const mr = await o.page.evaluate(measure, want);
        report('vrais dés', mr, failures, want);
        const pad = await o.page.evaluate(() => document.querySelectorAll('[data-act="game-keep"]').length);
        if (pad !== 6) failures.push(`vrais dés : pavé de ${pad} faces`);
        for (const e of o.errors) errors.push(e);
        for (const f of o.failed) failed.push(f);
        await o.ctx.close();
      }
    } catch (e) {
      failures.push(`exception : ${e.message}`);
      await ctx.close().catch(() => {});
    }
    for (const e of [...new Set(errors)]) failures.push(`console : ${e}`);
    for (const f of [...new Set(failed)]) failures.push(`requête en échec : ${f}`);
    all.push({ tag, want, failures, notes });
    console.log(`${failures.length ? 'ÉCHEC' : 'OK   '} ${tag} (${want})${notes.length ? ' — ' + notes.join(' ; ') : ''}`);
    for (const f of failures) console.log(`      ${f}`);
    if (VERBOSE) console.log(JSON.stringify({ tag, notes }, null, 0));
  }
  await browser.close();
  const bad = all.filter((r) => r.failures.length).length;
  console.log(`\n${all.length - bad}/${all.length} viewports OK`);
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

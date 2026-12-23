#!/usr/bin/env node
// Contrôle de mise en page, sans fenêtre (Chromium headless), aux cinq formats de MINIMAL.md.
//
//   npm run check ui      ou      node tools/check/ui.cjs http://127.0.0.1:8080 [--vp=393x852] [--shots dossier]
//
// Pour chaque format et chaque écran (préparation, partie dés de l'app, partie vrais dés à 3 joueurs,
// tirage des pouvoirs, fin, Table, Classement, Règles) :
//   - pas de défilement horizontal, aucun bouton hors de l'écran (hors listes qui défilent) ;
//   - pas de texte qui déborde de son bouton ;
//   - cibles tactiles d'au moins 44 × 44 px, et pas de chevauchement entre deux boutons ;
//   - rien sous les zones sûres ni sous la barre d'onglets ;
//   - les nœuds de l'écran de jeu survivent à une sélection (morph) ; temps touche -> DOM < 16 ms (médiane).
// Sortie : une ligne par cas ; code 1 au premier écart.
'use strict';
const { chromium } = require('playwright-core');
const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const fs = require('node:fs');
const path = require('node:path');

const BASE = (process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'http://127.0.0.1:8080').replace(/\/$/, '');
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const VIEWPORTS = [
  [393, 852],
  [375, 667],
  [430, 932],
  [844, 390],
  [1440, 900],
];
const MIN_TAP = 44;
const VP = (process.argv.find((a) => a.startsWith('--vp=')) ?? '').slice(5);

/** Mesures dans la page : renvoie la liste des écarts. */
function audit(MIN_TAP) {
  const out = [];
  const W = innerWidth;
  const H = innerHeight;
  const doc = document.scrollingElement;
  if (doc.scrollWidth > W + 1) out.push(`défilement horizontal (${doc.scrollWidth} > ${W})`);
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const st = getComputedStyle(el);
    return st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.01;
  };
  // conteneur qui défile (liste, écran) : un bouton peut en sortir
  const scroller = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const st = getComputedStyle(p);
      if (/(auto|scroll)/.test(st.overflowX + st.overflowY) && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) return p;
    }
    return null;
  };
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.classList.length ? `.${[...el.classList].slice(0, 2).join('.')}` : ''}${el.dataset.act ? `[${el.dataset.act}]` : ''}`;
  const sheetOpen = !document.getElementById('sheet')?.hidden;
  const root = sheetOpen ? document.getElementById('sheet') : document.getElementById('shell');
  const tabs = document.getElementById('tabs');
  // onglets : barre en bas, ou rail à gauche sur ordinateur (css/wide-shell.css)
  const bar = tabs && visible(tabs) ? tabs.getBoundingClientRect() : null;
  const under = (r) => !!bar && (bar.height > bar.width ? r.left < bar.right - 1 : r.bottom > bar.top + 1);
  const targets = [...root.querySelectorAll('button, a[href], input, select, [role="button"]')].filter(visible);
  const rects = [];
  for (const el of targets) {
    if (el.closest('#pane[hidden]') || (el.closest('#app') && document.body.dataset.tab !== 'jouer')) continue;
    const r = el.getBoundingClientRect();
    const sc = scroller(el);
    const inTabs = !!el.closest('#tabs');
    if (!sc) {
      if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) out.push(`${name(el)} hors de l'écran (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)})`);
      if (!inTabs && !sheetOpen && under(r)) out.push(`${name(el)} sous les onglets`);
    }
    const small = el.matches('.die, .kept-pick') && el.closest('.pad, .real-tray, .kept-row') ? 40 : MIN_TAP; // pavé des vrais dés : 40 toléré
    if (el.tagName !== 'INPUT' && (r.width < small - 0.5 || r.height < small - 0.5)) out.push(`${name(el)} trop petit (${Math.round(r.width)}×${Math.round(r.height)})`);
    // texte qui déborde du bouton
    if (el.tagName === 'BUTTON' && !el.classList.contains('die')) {
      for (const t of [el, ...el.querySelectorAll('*')]) {
        const st = getComputedStyle(t);
        if (st.textOverflow === 'ellipsis' || t.matches('.head')) continue; // .head : médaillon d'image, rognée exprès
        if (t.scrollWidth > t.clientWidth + 1 && t.clientWidth > 0 && st.overflowX !== 'visible') out.push(`${name(el)} : texte coupé`);
      }
      // contenu (texte compris) plus large ou plus haut que le bouton
      const range = document.createRange();
      range.selectNodeContents(el);
      const cr = range.getBoundingClientRect();
      const ell = [...el.querySelectorAll('*')].some((t) => getComputedStyle(t).textOverflow === 'ellipsis');
      if (!ell && cr.width && (cr.left < r.left - 1 || cr.right > r.right + 1 || cr.top < r.top - 1 || cr.bottom > r.bottom + 1)) out.push(`${name(el)} : texte qui dépasse`);
    }
    rects.push({ el, r, sc });
  }
  // chevauchements entre cibles (même conteneur de défilement)
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      if (a.el.contains(b.el) || b.el.contains(a.el) || a.sc !== b.sc) continue;
      // barre d'actions collée en bas : le contenu qui défile passe dessous, c'est voulu
      if (!!a.el.closest('.action-bar') !== !!b.el.closest('.action-bar')) continue;
      const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (ox > 1 && oy > 1) out.push(`${name(a.el)} chevauche ${name(b.el)}`);
    }
  return [...new Set(out)];
}

async function main() {
  const browser = await chromium.launch({ executablePath: CHROME });
  let fails = 0;
  const report = (vp, what, errs) => {
    if (errs.length) fails++;
    console.log(`${errs.length ? 'FAIL' : 'PASS'}  ${vp.padEnd(9)} ${what}${errs.length ? `\n        - ${errs.slice(0, 8).join('\n        - ')}` : ''}`);
  };
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [w, h] of VIEWPORTS.filter((v) => !VP || v.join('x') === VP)) {
    const vp = `${w}×${h}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: w < 900, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const ready = () => page.waitForFunction(() => window.__dk && document.body.dataset.screen, null, { timeout: 15000 });
    const fresh = async () => {
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await ready();
    };
    const click = (sel) =>
      page.evaluate((s) => {
      // écran Jouer : les réglages sont sur la page d'un mode (celui des réglages gardés) ; une bannière se touche depuis l'accueil
      const home = document.querySelector('.setup-home');
      const toMode = /data-key="mode"/.test(s);
      if (home && !toMode && /setup-(opt|add|start|remove|starter|bot|roster|known)/.test(s)) document.querySelector(`[data-act="setup-opt"][data-key="mode"][data-v="${window.__dk?.setup?.mode ?? 'classic'}"]`)?.click();
      if (!home && toMode) document.querySelector('[data-act="setup-back"]')?.click();
      document.querySelector(s)?.click();
      }, sel);
    const check = async (what) => {
      await page.waitForTimeout(120);
      report(vp, what, await page.evaluate(audit, MIN_TAP));
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${what.replace(/\W+/g, '-')}-${w}x${h}.png`) });
    };
    await page.goto(`${BASE}/?test=1`);
    await ready();
    await fresh();
    await check('préparation');
    for (const t of ['table', 'classement', 'regles']) {
      await click(`#tabs [data-tab="${t}"]`);
      await check(`onglet ${t}`);
    }
    await click('#tabs [data-tab="jouer"]');

    // partie, dés de l'app
    await click('[data-act="setup-opt"][data-key="roll"][data-v="app"]');
    await click('[data-act="setup-start"]');
    await check('partie (app), avant lancer');
    await click('#btn-roll');
    await page.waitForFunction(() => !!window.__dk.game.turn.roll);
    const before = await page.evaluate(() => (window.__keep = [...document.querySelectorAll('#app .scores, #app [data-dice-zone], #btn-bank, #btn-roll')]).length);
    const times = [];
    for (let k = 0; k < 6; k++) {
      const dt = await page.evaluate(() => {
        const d = document.querySelector('[data-act="game-toggle"]');
        if (!d) return null;
        const t0 = performance.now();
        d.click();
        return performance.now() - t0;
      });
      if (dt != null) times.push(dt);
    }
    times.sort((a, b) => a - b);
    const median = times[(times.length / 2) | 0] ?? 0;
    const kept = await page.evaluate(() => window.__keep.filter((n) => n.isConnected).length);
    report(vp, `nœuds gardés à la sélection, touche -> DOM ${median.toFixed(1)} ms`, [
      ...(kept === before ? [] : [`${before - kept} nœud(s) recréé(s)`]),
      ...(median < 16 ? [] : [`médiane ${median.toFixed(1)} ms ≥ 16 ms`]),
    ]);
    await page.evaluate(() => {
      const one = window.__dk.game.turn.roll.find((d) => d.v === 1 || d.v === 5);
      if (one) document.querySelector(`[data-act="game-toggle"][data-c="${one.c}"]`)?.click();
    });
    await check('partie (app), dés lancés');
    await click('#game-burger');
    await check('menu de la partie');
    await page.keyboard.press('Escape');
    // un tour encaissé, puis le classement de la partie en cours (4 onglets, moyennes, journal)
    await click('#btn-bank');
    await page.waitForTimeout(100);
    await click('#game-burger');
    await click('[data-act="menu-history"]');
    await check('classement en partie');
    await page.keyboard.press('Escape');

    // partie, vrais dés, 3 joueurs
    await fresh();
    await click('[data-act="setup-add"]');
    await click('[data-act="setup-opt"][data-key="roll"][data-v="real"]');
    await click('[data-act="setup-start"]');
    await click('[data-act="game-keep"][data-v="1"]');
    await click('[data-act="game-keep"][data-v="5"]');
    await check('partie (vrais dés, 3 joueurs)');

    // 6 joueurs
    await fresh();
    for (let k = 0; k < 4; k++) await click('[data-act="setup-add"]');
    await click('[data-act="setup-opt"][data-key="roll"][data-v="app"]');
    await click('[data-act="setup-start"]');
    await check('partie (6 joueurs)');

    // 10 joueurs (le maximum)
    await fresh();
    for (let k = 0; k < 8; k++) await click('[data-act="setup-add"]');
    await click('[data-act="setup-opt"][data-key="roll"][data-v="app"]');
    await click('[data-act="setup-start"]');
    await check('partie (10 joueurs)');

    // tirage des pouvoirs
    await fresh();
    await click('[data-act="setup-opt"][data-key="mode"][data-v="powers"]');
    await check('préparation (pouvoirs)');
    await page.evaluate(() => (window.__dk.fast = true));
    await click('[data-act="setup-start"]');
    await page.waitForTimeout(200);
    await check('tirage des pouvoirs');

    // fin de partie : humain + bot, rythme rapide
    await fresh();
    await click('[data-act="setup-add-bot"]');
    await click('[data-act="setup-opt"][data-key="target"][data-v="1500"]');
    await page.evaluate(() => (window.__dk.fast = true));
    await click('[data-act="setup-start"]');
    for (let k = 0, t0 = Date.now(); Date.now() - t0 < 40000; k++) {
      const st = await page.evaluate(() => {
        const g = window.__dk.game;
        if (!g || g.phase !== 'playing') return 'end';
        if (g.players[g.current].bot) return 'bot';
        if (!g.turn.roll) return document.querySelector('#btn-roll')?.click(), 'roll';
        const n = {};
        for (const d of g.turn.roll) n[d.v] = (n[d.v] ?? 0) + 1;
        const ds = g.turn.roll.filter((d) => d.v === 1 || d.v === 5 || n[d.v] >= 3);
        if (!ds.length) return document.querySelector('#btn-roll')?.click(), 'farkle';
        if (!g.turn.selection.length) for (const d of ds) document.querySelector(`[data-act="game-toggle"][data-c="${d.c}"]`)?.click();
        document.querySelector('#btn-bank')?.click();
        return 'bank';
      });
      if (st === 'end') break;
      await page.waitForTimeout(st === 'bot' ? 40 : 10);
    }
    await page.waitForTimeout(300);
    if ((await page.evaluate(() => document.body.dataset.screen)) === 'over') await check('fin de partie');
    else report(vp, 'fin de partie', [`partie non terminée : ${await page.evaluate(() => JSON.stringify({ s: document.body.dataset.screen, sheet: !document.getElementById('sheet').hidden, g: window.__dk.game && { ph: window.__dk.game.phase, cur: window.__dk.game.current, sc: window.__dk.game.players.map((p) => p.score), roll: window.__dk.game.turn.roll, sel: window.__dk.game.turn.selection } }))}`]);
    report(vp, 'erreurs de la page', errors);
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n${fails} cas en écart` : '\nTout est en place.');
  process.exit(fails ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

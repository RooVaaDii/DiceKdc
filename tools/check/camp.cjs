#!/usr/bin/env node
// Mise en page de la campagne, sans fenêtre (Chromium headless) : chaque écran préparé par le moteur, à deux
// tailles de téléphone, avec des zones sûres simulées.
//
//   NODE_PATH=…/node_modules PW_CHROME=…/chrome-headless-shell node tools/check/camp.cjs http://127.0.0.1:8871 [--json=sortie.json]
//
// Écrans : héros, acte, carte, combat, victoire, talent, dé pipé, relique, taverne (préparés par les fonctions du
// moteur via window.__dk.act, comme les gestes de l'interface ; ?test=1). Tailles : 393 × 852 (zones sûres 59 / 34,
// iPhone récent) et 375 × 667 (20 / 0, iPhone SE). Les zones sûres sont simulées en posant --safe-t et --safe-b
// (Chromium headless n'en a pas).
// Contrôles, sur #app et la feuille ouverte :
//   défilement  rien ne déborde en largeur (page et .screen) ;
//   cibles      chaque élément touchable visible fait au moins 44 × 44 px ;
//   zones sûres aucun élément touchable ni texte sous la zone du haut ou du bas (échantillonnage elementFromPoint) ;
//   principal   un seul .btn-primary visible à l'écran (feuille comprise si elle est ouverte) ;
//   console     aucune erreur (API bloquée : 503 ignorés).
// Code de sortie 1 si un contrôle échoue.
'use strict';
const fs = require('node:fs');

const BASE = (process.argv[2] || 'http://127.0.0.1:8871').replace(/\/?$/, '/');
const JSON_OUT = (process.argv.find((a) => a.startsWith('--json=')) ?? '').slice(7) || null;
const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const SIZES = [
  { name: '393x852', width: 393, height: 852, safeT: 59, safeB: 34 },
  { name: '375x667', width: 375, height: 667, safeT: 20, safeB: 0 },
];
const MIN = 44;

/** Dans la page : contrôles de l'écran affiché. */
function measure({ min, safeT, safeB }) {
  const W = innerWidth;
  const H = innerHeight;
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return null;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return null;
    if (el.closest('[aria-hidden="true"], [hidden], .sheet-ghost')) return null;
    if (r.bottom <= 0 || r.top >= H || r.right <= 0 || r.left >= W) return null;
    return r;
  };
  const sheet = document.querySelector('#sheet:not([hidden]) .sheet');
  const roots = [document.querySelector('#app'), sheet].filter(Boolean);
  const name = (el) => `${el.tagName.toLowerCase()}${el.dataset.act ? `[${el.dataset.act}]` : ''}.${[...el.classList].slice(0, 3).join('.')}`;
  const TOUCH = 'button, a[href], input, select, textarea, [role="button"], [data-act]';
  // défilement horizontal
  const hscroll = [];
  if (document.documentElement.scrollWidth > W) hscroll.push(`page ${document.documentElement.scrollWidth}px`);
  for (const s of document.querySelectorAll('#app .screen, #sheet .sheet')) if (s.scrollWidth > s.clientWidth + 1) hscroll.push(`${name(s)} ${s.scrollWidth}/${s.clientWidth}px`);
  // cibles
  const small = [];
  const seen = new Set();
  for (const root of roots)
    for (const el of root.querySelectorAll(TOUCH)) {
      const t = el.closest(TOUCH) === el ? el : el.closest(TOUCH);
      if (seen.has(t)) continue;
      seen.add(t);
      const r = vis(t);
      if (!r) continue;
      if (r.width < min - 0.5 || r.height < min - 0.5) small.push(`${name(t)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
  // zones sûres : ce qui est dessiné dans la bande du haut et du bas
  const safe = new Set();
  const textual = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const bands = [];
  if (safeT) bands.push([1, safeT - 1]);
  if (safeB) bands.push([H - safeB + 1, H - 1]);
  for (const [y0, y1] of bands)
    for (let y = y0; y <= y1; y += Math.max(1, Math.floor((y1 - y0) / 3)))
      for (let x = 2; x < W; x += 8) {
        const el = document.elementFromPoint(x, y);
        if (!el || el === document.body || el === document.documentElement) continue;
        if (el.closest('#tabs') && !el.closest('.tab')) continue; // fond de la barre d'onglets : il y est fait pour
        const t = el.closest(TOUCH);
        if (t) safe.add(`touchable ${name(t)} (y=${y})`);
        else if (textual(el)) safe.add(`texte ${name(el)} (y=${y})`);
      }
  // bouton principal
  const prim = [...document.querySelectorAll('#app .btn-primary'), ...(sheet ? sheet.querySelectorAll('.btn-primary') : [])].filter((b) => vis(b) || b.closest('.action-bar'));
  return { screen: document.body.dataset.screen, camp: window.__dk.game?.campaign?.screen ?? null, sheet: !!sheet, hscroll, small, safe: [...safe].slice(0, 12), safeN: safe.size, primary: prim.length, primaryList: prim.map(name) };
}

(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = [];
  let fails = 0;
  for (const size of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
    // zones sûres simulées (les variables de l'app, posées en premier : la feuille de l'app les redéfinit sur :root,
    // d'où !important)
    await ctx.addInitScript(({ t, b }) => {
      const st = document.createElement('style');
      st.textContent = `:root { --safe-t: ${t}px !important; --safe-b: ${b}px !important; }`;
      document.addEventListener('DOMContentLoaded', () => document.head.append(st));
    }, { t: size.safeT, b: size.safeB });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      if (/status of 503/.test(m.text()) || /\/api\//.test(m.location()?.url ?? '')) return;
      errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    await page.goto(`${BASE}?test=1`);
    await page.waitForFunction(() => window.__dk && document.body.dataset.screen, null, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);

    /** Prépare un état dans la page (fonction qui joue des gestes du moteur par window.__dk.act), attend, mesure. */
    const check = async (label, prep, wait = 900, arg = null) => {
      const before = errors.length;
      await page.evaluate(prep, arg);
      await page.waitForTimeout(wait);
      await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => ((i.onload = i.onerror = r), setTimeout(r, 2000))))));
      const m = await page.evaluate(measure, { min: MIN, safeT: size.safeT, safeB: size.safeB });
      m.errors = errors.slice(before);
      const ok = !m.hscroll.length && !m.small.length && !m.safeN && m.primary === 1 && !m.errors.length;
      if (!ok) fails++;
      report.push({ size: size.name, label, ok, ...m });
      const flags = [
        m.hscroll.length ? `défilement ${m.hscroll.join(', ')}` : '',
        m.small.length ? `cibles < 44 : ${m.small.length}` : '',
        m.safeN ? `zones sûres : ${m.safeN}` : '',
        m.primary !== 1 ? `principal : ${m.primary}` : '',
        m.errors.length ? `console : ${m.errors.length}` : '',
      ].filter(Boolean);
      console.log(`${size.name}  ${label.padEnd(22)} [${m.screen}/${m.camp}${m.sheet ? '+feuille' : ''}]  ${flags.length ? flags.join(' · ') : 'ok'}`);
    };
    // lancement : 2 joueurs, dés de l'app ; la feuille d'explication est fermée
    await page.evaluate(() => {
      const core = window.__dk.core;
      const s = core.getSetup();
      Object.assign(s, { mode: 'adventure', roll: 'app', names: ['Léa', 'Tom'], bots: [null, null] });
      core.setSetup(s);
      core.startGame();
    });
    await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelector('#sheet [data-act="close"]')?.click());
    await check('héros', () => {}, 500);
    // aides dans la page : modules du moteur, étape où un lieu est proposé, victoire immédiate
    await page.evaluate(() => {
      window.__ck = {
        async m() {
          return { C: await import(new URL('js/campaign/engine.js', document.baseURI).href), G: await import(new URL('js/game.js', document.baseURI).href) };
        },
        edit(fn) {
          window.__dk.act((g) => {
            const n = structuredClone(g);
            fn(n);
            return n;
          });
        },
        /** Va à l'étape qui propose `place` et y entre. */
        async goTo(place) {
          const { C } = await this.m();
          const c = window.__dk.game.campaign;
          for (let s = 0; s < 7; s++) {
            const k = C.choicesOf({ ...c, step: s }).indexOf(place);
            if (k < 0) continue;
            this.edit((n) => (n.campaign.step = s));
            window.__dk.act(C.choosePlace, k);
            return true;
          }
          throw new Error(`aucune étape ne propose ${place}`);
        },
        /** Le joueur courant encaisse 1,1,1 sur un ennemi à 10 PV : victoire. */
        async win() {
          const { C, G } = await this.m();
          this.edit((n) => (n.campaign.fight.hp = 10));
          window.__dk.act(G.rollDice);
          this.edit((n) => (n.turn.roll = [1, 1, 1, 2, 3, 4].map((v, c) => ({ c, v }))));
          for (const c of [0, 1, 2]) window.__dk.act(G.toggleRolled, c);
          window.__dk.act(C.campBank, {});
        },
      };
    });
    await check('acte', async () => {
      const { C } = await window.__ck.m();
      window.__dk.act(C.chooseClass, 0, 'chevalier');
      window.__dk.act(C.chooseClass, 1, 'mage');
      window.__dk.act(C.depart);
    });
    await check('carte', async () => {
      const { C } = await window.__ck.m();
      window.__dk.act(C.toMap);
    }, 1400);
    // premier combat : la feuille des règles courtes s'ouvre (maybeIntro) ; on la ferme, comme au départ
    await check('combat', async () => {
      await window.__ck.goTo('fight');
      await new Promise((r) => setTimeout(r, 400));
      window.__dk.core.closeModal();
    }, 1800);
    await check('victoire', () => window.__ck.win(), 6000);
    await check('carte (étape 2)', async () => {
      const { C } = await window.__ck.m();
      while (window.__dk.game.campaign.screen !== 'map') window.__dk.act(C.proceed);
    }, 1400);
    await check('taverne', async () => {
      window.__ck.edit((n) => (n.campaign.gold = 200));
      await window.__ck.goTo('tavern');
    });
    // boss vaincu avec de l'XP en réserve : talents, dés pipés, relique
    await check('victoire (boss)', async () => {
      const { C } = await window.__ck.m();
      window.__dk.act(C.leave);
      await window.__ck.goTo('boss');
      window.__ck.edit((n) => n.campaign.heroes.forEach((h) => (h.xp += 150)));
      await window.__ck.win();
    }, 6500);
    for (const want of ['talent', 'dice', 'relic']) {
      await check(want === 'talent' ? 'talent' : want === 'dice' ? 'dé pipé' : 'relique', async (w) => {
        const { C } = await window.__ck.m();
        for (let k = 0; k < 12 && window.__dk.game.campaign.screen !== w; k++) {
          const c = window.__dk.game.campaign;
          if (c.screen === 'talent') window.__dk.act(C.chooseTalent, c.pending.opts[0]);
          else if (c.screen === 'dice') window.__dk.act(C.diceSkip);
          else window.__dk.act(C.proceed);
        }
      }, 1200, want);
    }
    report.push({ size: size.name, label: '(console, tout le passage)', errors });
    await ctx.close();
  }
  await browser.close();
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(report, null, 1));
  console.log(fails ? `\n${fails} écran(s) en défaut` : '\ntout est conforme');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});

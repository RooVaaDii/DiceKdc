#!/usr/bin/env node
// L'Ossuaire, contrôle adverse sans fenêtre (Chromium headless) : des descentes jouées AU HASARD par des touchers
// sur les data-act visibles, jusqu'à la victoire ou la mort, sans aucune triche sur la run (ni PV, ni or).
//
//   NODE_PATH=…/node_modules node tools/check/ossuaire-hasard.cjs http://127.0.0.1:8877 [--json=sortie.json]
//     [--descentes=1,2,3] [--minutes=25] [--sans-sortie]
//
// Trois descentes, graines différentes (Math.random est semé avant le chargement : la graine de la run en dépend),
// héritages et cercles différents (méta préparée par actMeta ; héritage et cercle choisis par les boutons de la
// préparation) :
//   1. graine 1101, Le Fossoyeur, sans cercle (méta neuve) ;
//   2. graine 2202, Le Parieur, cercle 3, entrée par un autre biome si un déblocage l'ouvre (achats faits à la
//      Chapelle par ses boutons) ;
//   3. graine 3303, Le Flagellant, cercle 8.
// Le joueur tire au sort parmi les boutons visibles et actifs (#sheet s'il est ouvert, sinon #app), avec des poids
// qui font avancer la run (bouton principal, Encaisser, Entrer). Sont exclus pendant la run : sortir du mode,
// abandonner, la Chapelle et une nouvelle descente (on veut la fin naturelle de la run).
// Relevés :
//   erreurs      console.error, exceptions, avertissements « [ossuaire] » ;
//   sans issue   aucun bouton touchable pendant 25 s, ou le même état pendant 400 gestes ;
//   sans effet   un toucher qui ne change rien (run, écran, état d'interface, feuille, HTML) : compté par action ;
//   recouvert    un bouton à l'écran dont le centre est sous un autre élément n'est pas touchable : exclu et compté ;
//   rechargement à chaque nouvelle phase rencontrée, puis tous les 45 gestes (en combat aussi pendant une
//                séquence) : la run en mémoire doit égaler la sauvegarde ; après reload, l'écran Jouer annonce la
//                descente, l'accueil du mode propose « Reprendre », et la run reprise égale la sauvegarde ;
//   fin          écran de fin atteint, méta : +1 descente exactement (jamais deux fins comptées) ;
//   texte        aucun identifiant brut, undefined, NaN, null ni gabarit {x} dans le texte ou les aria-label.
// Descentes 4 à 6 (--descentes=4,5,6) : même joueur au hasard, mais « appliqué » en combat (il garde le meilleur et
// encaisse bien plus souvent), pour aller plus bas sans aucune triche.
// Combat (passe UX 2) : chaque tour commence par « Lancer » (le joueur au hasard le touche) ; pendant qu'un lancer
// roule ou qu'une séquence d'annonces se joue (fx.js, tour ennemi), il attend, et touche l'écran une fois sur deux pour
// abréger (comme un joueur pressé) ; relevés : aucune valeur de dé dans le DOM avant « Lancer », aucun effet pendant
// un lancer ni avant son atterrissage (window.__oss.combat.debug()).
// Puis, sauf --sans-sortie, l'entrée et la sortie du mode : quitter par le menu (écran Jouer, #tabs visible, plus de
// data-oss ni --oss-depth, bannière « Descente en cours »), revenir et reprendre ; reload en plein combat et
// reprise ; sortie en plein combat puis partie classique (aucun cube de l'Ossuaire sur sa table, faces 3D du premier
// lancer égales à l'état) ; bannières Classique et Campagne qui s'ouvrent encore.
// Entrée d'un biome (js/ui/ossuaire/entry.js) : au départ et après le Passeur, l'écran « entry » précède la carte ; le
// joueur au hasard touche « Descendre » (bouton principal) ; un rechargement avant ce geste ramène à l'entrée.
// Code de sortie 1 si un relevé est en défaut (les « sans effet » sont listés, à trier à la main).
'use strict';
const fs = require('node:fs');

const BASE = (process.argv[2] || 'http://127.0.0.1:8871').replace(/\/?$/, '/');
const arg = (name) => (process.argv.find((a) => a.startsWith(`--${name}=`)) ?? '').split('=').slice(1).join('=') || null;
const JSON_OUT = arg('json');
const ONLY = (arg('descentes') ?? '1,2,3').split(',').map(Number).filter(Boolean);
const MINUTES = Number(arg('minutes') ?? 25);
const EXITS = !process.argv.includes('--sans-sortie');
// --tuto : tutos actifs (?tuto=1) ; le joueur au hasard les feuillette comme le reste, et ils ne doivent jamais bloquer
const TUTO = process.argv.includes('--tuto');
const QS = TUTO ? '?test=1&tuto=1' : '?test=1';
const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const RUN_KEY = 'des-de-taverne.ossuaire.run.v1';

const PLANS = [
  { n: 1, seed: 1101, heritage: 'fossoyeur', cercle: 0, meta: null },
  { n: 2, seed: 2202, heritage: 'parieur', cercle: 3, meta: 'chapelle' },
  { n: 3, seed: 3303, heritage: 'flagellant', cercle: 8, meta: 'tout' },
  // joueur appliqué (toujours au hasard, mais en combat il garde le meilleur et encaisse bien plus souvent) : pour
  // descendre plus bas sans tricher
  { n: 4, seed: 4404, heritage: 'apothicaire', cercle: 0, meta: null, applique: true },
  { n: 5, seed: 5505, heritage: 'forgeron', cercle: 1, meta: 'tout', applique: true },
  { n: 6, seed: 6606, heritage: 'usurier', cercle: 2, meta: 'tout', applique: true },
];
const APPLIQUE = { 'oss-cb-roll': 6, 'oss-cb-hold': 0.3, 'oss-cb-best': 6, 'oss-cb-reroll': 0.7, 'oss-cb-bank': 7 };

/** Générateur déterministe (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Poids d'un bouton pour le joueur au hasard (0 : jamais). */
const NEVER = new Set(['oss-quit', 'oss-abandon', 'oss-home-new', 'oss-home-chapel', 'oss-pre-back', 'oss-pre-go', 'oss-pre-go-yes', 'oss-end-new', 'oss-end-home', 'oss-chap-back', 'oss-chap-buy']);
const WEIGHT = {
  close: 1.2,
  'oss-menu': 0.08,
  'oss-rules': 0.15,
  'oss-bag': 0.25,
  'oss-info': 0.35,
  'oss-fiole': 0.5,
  'oss-map-biome': 0.15,
  'oss-map-sel': 2,
  'oss-map-enter': 5,
  'oss-cb-hold': 2.5,
  'oss-cb-best': 2.5,
  'oss-cb-reroll': 1.4,
  'oss-cb-bank': 3.5,
  'oss-cb-next': 6,
  'oss-cb-roll': 6,
  'oss-cb-foe': 0.2,
  'oss-cb-tally': 0.2,
  'oss-cb-note': 0.2,
  'oss-cb-rune': 0.6,
  'oss-cb-rune-use': 3,
  'oss-cb-fiole': 0.4,
  'oss-cb-fiole-use': 3,
  'oss-shop-reroll': 0.4,
  'oss-home-resume': 10,
  'oss-tuto-next': 3,
  'oss-tuto-prev': 0.3,
  'oss-tuto-done': 3,
  'oss-tuto-off': 0.03,
};

/** Dans la page : état, boutons candidats (marqués data-fz), signature. */
function probe() {
  const s = window.__oss.session.state();
  const sheet = document.querySelector('#sheet:not([hidden]) .sheet');
  const root = sheet ?? document.querySelector('#app');
  const shown = (el) => {
    if (el.disabled || el.closest('[aria-hidden="true"], [hidden], .sheet-ghost, [inert]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && Number(cs.opacity) > 0.05;
  };
  for (const el of document.querySelectorAll('[data-fz]')) delete el.dataset.fz;
  const cands = [];
  const covered = [];
  for (const el of root.querySelectorAll('[data-act]')) {
    if (!shown(el)) continue;
    // un doigt ne touche que ce qui est dessus : bouton à l'écran mais recouvert par autre chose → exclu (et relevé)
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx > 0 && cy > 0 && cx < innerWidth && cy < innerHeight) {
      const hit = document.elementFromPoint(cx, cy);
      if (hit && hit !== el && !el.contains(hit) && !hit.closest('#dice-layer')) {
        covered.push(`${el.dataset.act} sous ${hit.tagName.toLowerCase()}.${[...hit.classList].slice(0, 2).join('.')}`);
        continue;
      }
    }
    // la croix et le voile de la feuille comptent pour une seule sortie
    if (el.classList.contains('sheet-back')) continue;
    el.dataset.fz = String(cands.length);
    cands.push({ act: el.dataset.act, primary: el.classList.contains('btn-primary'), sure: !!el.dataset.sure, text: (el.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60) });
  }
  // texte brut affiché (identifiant, valeur perdue, gabarit)
  const RAW = /\b(undefined|NaN|null)\b|\[object|\{[a-zA-Z]+\}|\b[a-z]+_[a-z_]+\b|\b[a-z]+[A-Z][a-zA-Z]*\b/;
  const raw = [];
  for (const r of [document.querySelector('#app'), sheet].filter(Boolean)) {
    const walk = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const m = !n.parentElement?.closest('svg, style, script') && n.textContent.match(RAW);
      if (m) raw.push(`« ${m[0]} » dans « ${n.textContent.trim().slice(0, 60)} »`);
    }
    for (const el of r.querySelectorAll('[aria-label]')) {
      const m = el.getAttribute('aria-label').match(RAW);
      if (m) raw.push(`« ${m[0]} » dans aria-label « ${el.getAttribute('aria-label').slice(0, 60)} »`);
    }
  }
  let rolling = false;
  try {
    rolling = !!window.Dice3D?._test?.state?.().rolling;
  } catch {
    /* 3D pas montée */
  }
  // combat : dés en vol, séquence en cours, annonce affichée (le joueur attend) ; relevés de la passe UX 2
  const dbg = document.body.dataset.oss === 'combat' ? window.__oss.combat.debug?.() ?? null : null;
  const fxBusy = !!window.__fxm?.fxBusy?.();
  const busy = !!dbg && (dbg.busy || !dbg.landed);
  const ux = [];
  if (dbg) {
    if (dbg.early.length) ux.push(`effet pendant un lancer (${dbg.early.join(', ')})`);
    if (dbg.landed && dbg.firstEffectAt != null && dbg.landedAt > 0 && dbg.firstEffectAt < dbg.landedAt) ux.push(`${dbg.firstEffect} avant l'atterrissage`);
    if (dbg.gated && !dbg.busy) {
      // un dé scellé (malédiction) ne montre que son type sous le cadenas : pas compté
      const n = [...document.querySelectorAll('#app .oss-combat [data-v], #app .oss-combat .die[data-slot], #die-ghosts [data-v]')].filter((e) => !e.closest('.is-sealed')).length;
      if (n) ux.push(`${n} valeur(s) de dé dans le DOM avant Lancer`);
    }
  }
  const app = document.querySelector('#app')?.innerHTML ?? '';
  const ui = JSON.stringify(s.ui, (k, v) => (typeof v === 'function' ? undefined : v));
  let h = 0;
  const str = `${JSON.stringify(s.run)}|${s.view}|${ui}|${sheet ? sheet.innerHTML : ''}|${app}`;
  for (let i = 0; i < str.length; i++) h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0;
  return {
    screen: document.body.dataset.screen,
    oss: document.body.dataset.oss ?? null,
    view: s.view,
    phase: s.run?.phase ?? null,
    cphase: s.run?.combat?.phase ?? null,
    hp: s.run?.hp ?? null,
    biome: s.run?.map?.biome ?? null,
    biomeIndex: s.run?.biomeIndex ?? null,
    sheet: !!sheet,
    rolling: rolling || busy || fxBusy,
    ux,
    cands,
    covered,
    raw,
    sig: h,
    runSig: JSON.stringify(s.run ?? null).length,
  };
}

(async () => {
  const { chromium } = require('playwright-core');
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = { descentes: [], sortie: null };
  let fails = 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function openPage(seed) {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/api/**', (r) => r.fulfill({ status: 503, body: '' }));
    // graine : Math.random semé à chaque chargement (la graine de la run vient de Math.random dans newRun)
    await ctx.addInitScript((seed) => {
      let a = seed >>> 0;
      Math.random = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }, seed);
    // --tuto : pendant les étapes scriptées (préparation, rechargement, sortie), une feuille de tuto qui monte est
    // passée d'office ; le joueur au hasard, lui, les feuillette (window.__autoSkip faux pendant la boucle)
    if (TUTO) await ctx.addInitScript(() => {
      window.__autoSkip = true;
      window.__skipped = 0;
      setInterval(() => {
        if (!window.__autoSkip) return;
        const b = document.querySelector('#sheet:not([hidden]) [data-act="oss-tuto-done"]');
        if (b) {
          b.click();
          window.__skipped++;
        }
      }, 60);
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => {
      const t = m.text();
      if (m.type() === 'error') {
        if (/status of 503/.test(t) || /\/api\//.test(m.location()?.url ?? '')) return;
        errors.push(t);
      } else if (m.type() === 'warning' && /\[ossuaire\]/.test(t)) errors.push(`warn: ${t}`);
    });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    await page.goto(`${BASE}${QS}`);
    await page.waitForFunction(() => window.__dk && window.__oss && document.body.dataset.screen, null, { timeout: 15000 });
    await loadFx(page);
    return { ctx, page, errors };
  }

  /** fx.js (annonces), même instance que l'écran de combat : window.__fxm, relu après chaque chargement. */
  async function loadFx(page) {
    await page.evaluate(async () => {
      window.__fxm = await import(new URL('js/ui/ossuaire/fx.js', document.baseURI).href);
    });
  }

  /** Ferme une feuille de tuto ouverte (étapes scriptées seulement) ; rend le nombre fermé. */
  async function skipTuto(page, wait = 0) {
    let n = 0;
    const t0 = Date.now();
    for (;;) {
      const did = await page.evaluate(() => {
        const b = document.querySelector('#sheet:not([hidden]) [data-act="oss-tuto-done"]');
        if (!b) return false;
        b.click();
        return true;
      });
      if (did) {
        n++;
        await sleep(120);
        continue;
      }
      if (Date.now() - t0 >= wait) return n;
      await sleep(100);
    }
  }

  /** Écran Jouer → bannière de l'Ossuaire → accueil du mode. */
  async function enterMode(page) {
    await page.click('[data-act="setup-opt"][data-v="ossuaire"]');
    await page.waitForFunction(() => document.body.dataset.screen === 'ossuaire' && document.body.dataset.oss === 'home', null, { timeout: 8000 });
    if (TUTO) await skipTuto(page, 0);
  }

  /* ---------------------------------------------------------------- */
  /* Une descente au hasard                                            */
  /* ---------------------------------------------------------------- */
  async function descent(plan) {
    const t0 = Date.now();
    const R = rng(plan.seed * 7 + 13);
    const { ctx, page, errors } = await openPage(plan.seed);
    const out = { n: plan.n, seed: plan.seed, heritage: plan.heritage, cercle: plan.cercle, defects: [], noop: {}, covered: {}, reloads: 0, steps: 0, screens: {}, kinds: {}, acts: {} };
    const defect = (msg) => {
      out.defects.push(msg);
      console.log(`  [${plan.n}] DÉFAUT ${msg}`);
    };
    try {
      await enterMode(page);
      // méta : la Chapelle par ses boutons (descente 2), ou tout ouvert (descente 3)
      if (plan.meta) {
        await page.evaluate(({ mode, cercle }) => {
          const { session, content } = window.__oss;
          session.actMeta(window.__dk.core, (meta) => {
            meta.cendresBank = 99999;
            meta.cercleMax = cercle;
            if (mode === 'tout') meta.unlocked = Object.keys(content.UNLOCKS);
          });
        }, { mode: plan.meta, cercle: plan.cercle });
        if (plan.meta === 'chapelle') {
          await page.click('[data-act="oss-home-chapel"]');
          await page.waitForFunction(() => document.body.dataset.oss === 'chapel');
          // acheter tout ce qui s'achète, par les boutons (un achat peut en ouvrir un autre)
          for (let k = 0; k < 60; k++) {
            const did = await page.evaluate(() => {
              const b = [...document.querySelectorAll('#app [data-act="oss-chap-buy"]:not([disabled])')][0];
              if (!b) return false;
              b.click();
              return true;
            });
            if (!did) break;
            await sleep(60);
            await page.evaluate(() => document.querySelector('#sheet:not([hidden]) .btn-primary[data-act^="oss-chap"]')?.click());
            await sleep(60);
          }
          const owned = await page.evaluate(() => window.__oss.session.state().meta.unlocked.length);
          out.chapelBought = owned;
          await page.click('[data-act="oss-chap-back"]');
          await sleep(100);
        }
      }
      // préparation : héritage et cercle par les boutons
      await page.click('[data-act="oss-home-new"]');
      await page.waitForFunction(() => document.body.dataset.oss === 'prerun');
      if (TUTO) out.tutoSkipped = await skipTuto(page, 0);
      const herBtn = `[data-act="oss-pre-her"][data-id="${plan.heritage}"]`;
      if (await page.$(herBtn)) await page.click(herBtn);
      else defect(`héritage ${plan.heritage} non jouable à la préparation`);
      for (let k = 0; k < 12; k++) {
        const c = await page.evaluate(() => window.__oss.session.state().ui.prerun?.cercle ?? 0);
        if (c === plan.cercle) break;
        const sel = `[data-act="oss-pre-cercle"][data-v="${c < plan.cercle ? 1 : -1}"]:not([disabled])`;
        if (!(await page.$(sel))) {
          defect(`cercle ${plan.cercle} inatteignable (bloqué à ${c})`);
          break;
        }
        await page.click(sel);
      }
      const altBiome = await page.$$('[data-act="oss-pre-biome"]');
      if (altBiome.length > 1) await altBiome[altBiome.length - 1].click();
      await page.click('[data-act="oss-pre-go"]');
      // l'entrée du biome précède la carte (le joueur au hasard touche « Descendre » comme le reste)
      await page.waitForFunction(() => document.body.dataset.oss === 'entry', null, { timeout: 5000 });
      const start = await page.evaluate(() => {
        const s = window.__oss.session.state();
        return { runs: s.meta.runs, wins: s.meta.wins, seed: s.run.seed, heritage: s.run.heritage, cercle: s.run.cercle, biome: s.run.map.biome, hp: s.run.hp };
      });
      out.start = start;
      if (start.heritage !== plan.heritage) defect(`héritage de la run ${start.heritage} ≠ ${plan.heritage}`);
      if (start.cercle !== plan.cercle) defect(`cercle de la run ${start.cercle} ≠ ${plan.cercle}`);
      console.log(`  [${plan.n}] départ : graine ${start.seed}, ${start.heritage}, cercle ${start.cercle}, ${start.biome}, ${start.hp} PV`);

      if (TUTO) await page.evaluate(() => (window.__autoSkip = false));
      const seenPhases = new Set();
      let lastReloadStep = 0;
      let idleSince = Date.now();
      let sameSince = 0;
      let lastSig = null;
      let ended = false;
      for (let step = 0; Date.now() - t0 < MINUTES * 60000; step++) {
        const p = await page.evaluate(probe);
        out.screens[p.oss] = (out.screens[p.oss] ?? 0) + 1;
        for (const k of p.covered) out.covered[k] = (out.covered[k] ?? 0) + 1;
        for (const u of p.ux) if (!out.ux?.[u]) {
          (out.ux ??= {})[u] = true;
          defect(`combat : ${u}`);
        }
        for (const r of p.raw) if (!out.raw?.[r]) {
          (out.raw ??= {})[r] = p.oss;
          defect(`texte brut sur ${p.oss} : ${r}`);
        }
        if (p.oss === 'end') {
          ended = true;
          break;
        }
        if (p.screen !== 'ossuaire') {
          defect(`sorti du mode sans le vouloir (écran ${p.screen})`);
          break;
        }
        // rechargement : chaque nouvelle phase (ou phase de combat), puis tous les 45 gestes
        const ph = `${p.phase}/${p.cphase ?? ''}`;
        const due = (!seenPhases.has(ph) && p.phase && p.view == null) || out.steps - lastReloadStep >= 45;
        seenPhases.add(ph);
        if (due && p.phase && p.view == null && p.phase !== 'victory' && p.phase !== 'defeat') {
          lastReloadStep = out.steps;
          const r = await reloadCheck(page, errors);
          out.reloads++;
          for (const d of r) defect(`rechargement (${ph}) : ${d}`);
          if (r.some((d) => /fatal/.test(d))) break;
          continue;
        }
        if (p.sig === lastSig) sameSince++;
        else sameSince = 0;
        lastSig = p.sig;
        if (sameSince > 400) {
          defect(`même état pendant 400 relevés : ${p.oss}/${p.phase}/${p.cphase ?? ''}`);
          break;
        }
        const cands = p.cands
          .map((c, i) => {
            let w = NEVER.has(c.act) ? 0 : (plan.applique ? APPLIQUE[c.act] : undefined) ?? WEIGHT[c.act] ?? 1;
            if (c.primary && w > 0) w *= 3;
            if (p.oss === 'home' && c.act !== 'oss-home-resume') w = 0;
            return { ...c, i, w };
          })
          .filter((c) => c.w > 0);
        // en combat, tant que les dés roulent ou qu'une séquence se joue, on attend
        // (une feuille ouverte, un tuto par exemple, se touche même pendant une séquence : c'est ce que fait un joueur)
        if (!cands.length || (p.oss === 'combat' && p.rolling && !p.sheet)) {
          if (Date.now() - idleSince > 25000) {
            defect(`sans issue : aucun bouton pendant 25 s sur ${p.oss}/${p.phase}/${p.cphase ?? ''}${p.sheet ? ' + feuille' : ''}`);
            break;
          }
          // un joueur pressé touche l'écran pour abréger l'annonce (une fois sur deux)
          if (p.oss === 'combat' && R() < 0.5) await page.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })));
          await sleep(150);
          continue;
        }
        idleSince = Date.now();
        let x = R() * cands.reduce((a, c) => a + c.w, 0);
        let pick = cands[cands.length - 1];
        for (const c of cands) if ((x -= c.w) <= 0) {
          pick = c;
          break;
        }
        const where = `${p.oss}${p.sheet ? '+feuille' : ''}`;
        out.acts[pick.act] = (out.acts[pick.act] ?? 0) + 1;
        const clicked = await page.evaluate((i) => {
          const el = document.querySelector(`[data-fz="${i}"]`);
          if (!el) return false;
          el.click();
          return true;
        }, pick.i);
        out.steps++;
        if (!clicked) continue;
        if (p.oss === 'map' && pick.act === 'oss-map-enter') {
          const kind = await page.evaluate(() => window.__oss.session.state().run?.phase);
          out.kinds[kind] = (out.kinds[kind] ?? 0) + 1;
        }
        // sans effet : rien n'a bougé 400 ms après le toucher
        await sleep(90);
        let after = await page.evaluate(probe);
        if (after.sig === p.sig) {
          await sleep(320);
          after = await page.evaluate(probe);
          if (after.sig === p.sig) {
            const k = `${pick.act} @ ${where}${pick.text ? ` « ${pick.text} »` : ''}`;
            out.noop[k] = (out.noop[k] ?? 0) + 1;
          }
        }
        if (out.steps % 150 === 0) console.log(`  [${plan.n}] ${out.steps} gestes, ${p.biome} (${(p.biomeIndex ?? 0) + 1}), ${p.hp} PV, ${Math.round((Date.now() - t0) / 1000)} s`);
      }
      // fin
      const fin = await page.evaluate(() => {
        const s = window.__oss.session.state();
        return {
          oss: document.body.dataset.oss,
          phase: s.run?.phase ?? null,
          biomes: s.run?.biomePath ?? [],
          stats: s.run?.stats ?? null,
          runs: s.meta.runs,
          wins: s.meta.wins,
          saved: localStorage.getItem('des-de-taverne.ossuaire.run.v1'),
          title: document.querySelector('.oss-end-title')?.textContent ?? null,
          primary: [...document.querySelectorAll('#app .btn-primary')].map((b) => b.dataset.act),
          tutos: (() => {
            try {
              return Object.keys(JSON.parse(localStorage.getItem('des-de-taverne.ossuaire.tuto.v1') || '{}').seen || {});
            } catch {
              return ['(stockage illisible)'];
            }
          })(),
        };
      });
      out.end = fin;
      out.tutos = fin.tutos;
      if (!ended) defect(`pas de fin en ${MINUTES} min (${fin.oss}/${fin.phase}, ${out.steps} gestes)`);
      else {
        if (fin.runs !== start.runs + 1) defect(`méta : ${fin.runs - start.runs} descente(s) comptée(s) au lieu d'une`);
        if (fin.phase === 'victory' && fin.wins !== start.wins + 1) defect('méta : victoire non comptée');
        if (fin.saved && fin.saved !== 'null') defect('run finie encore sauvegardée');
        if (!fin.primary.includes('oss-end-new')) defect('écran de fin sans « Nouvelle descente »');
        // reload sur l'écran de fin : plus de descente en cours
        await page.reload();
        await page.waitForFunction(() => window.__oss && document.body.dataset.screen, null, { timeout: 15000 });
        const meta = await page.evaluate(() => document.querySelector('[data-act="setup-opt"][data-v="ossuaire"]')?.textContent.replace(/\s+/g, ' ') ?? '');
        if (/Descente en cours/.test(meta)) defect('après la fin et un reload, la bannière annonce encore une descente');
      }
    } catch (e) {
      defect(`exception : ${String(e.message).split('\n')[0]}`);
    }
    out.errors = errors.slice();
    if (errors.length) defect(`console : ${[...new Set(errors)].slice(0, 6).join(' | ')}`);
    out.seconds = Math.round((Date.now() - t0) / 1000);
    await ctx.close();
    return out;
  }

  /** Reload au milieu de la run : sauvegarde fidèle, reprise par l'accueil, même run. */
  async function reloadCheck(page, errors) {
    const bad = [];
    const pre = await page.evaluate((key) => {
      const s = window.__oss.session.state();
      return { saved: localStorage.getItem(key), mem: JSON.stringify(s.run), phase: s.run?.phase, cphase: s.run?.combat?.phase ?? null, oss: document.body.dataset.oss };
    }, RUN_KEY);
    if (!pre.saved) {
      bad.push('aucune sauvegarde de la run en cours');
      return bad;
    }
    if (JSON.stringify(JSON.parse(pre.saved)) !== pre.mem) bad.push(`run en mémoire ≠ sauvegarde (${diffPaths(JSON.parse(pre.saved), JSON.parse(pre.mem)).slice(0, 5).join(', ')})`);
    await page.reload();
    await page.waitForFunction(() => window.__dk && window.__oss && document.body.dataset.screen, null, { timeout: 15000 });
    await loadFx(page);
    const jouer = await page.evaluate(() => ({
      screen: document.body.dataset.screen,
      banner: document.querySelector('[data-act="setup-opt"][data-v="ossuaire"]')?.textContent.replace(/\s+/g, ' ').trim() ?? null,
    }));
    if (!jouer.banner) {
      bad.push(`fatal : pas de bannière Ossuaire après reload (écran ${jouer.screen})`);
      return bad;
    }
    if (!/Descente en cours/.test(jouer.banner)) bad.push(`bannière sans « Descente en cours » : ${jouer.banner}`);
    await enterMode(page);
    if (!(await page.$('[data-act="oss-home-resume"]'))) {
      bad.push('fatal : accueil sans « Reprendre la descente »');
      return bad;
    }
    await page.click('[data-act="oss-home-resume"]');
    await sleep(150);
    if (TUTO) await page.evaluate(() => (window.__autoSkip = false));
    const post = await page.evaluate(() => {
      const s = window.__oss.session.state();
      return { run: JSON.stringify(s.run), oss: document.body.dataset.oss, view: s.view };
    });
    // en combat, la reprise relance aussitôt les étapes automatiques (tour ennemi, fin) : on compare au moment de la reprise
    const a = JSON.parse(pre.saved);
    const b = JSON.parse(post.run);
    const d = diffPaths(a, b);
    if (d.length && !(pre.phase === 'combat' && ['enemyTurn', 'won', 'lost', 'wagerLost', 'busted'].includes(pre.cphase))) bad.push(`run reprise ≠ sauvegarde (${d.slice(0, 5).join(', ')})`);
    // l'entrée d'un biome pas encore validée se revoit après le rechargement
    const want = pre.oss === 'entry' ? 'entry' : pre.phase === 'victory' || pre.phase === 'defeat' ? 'end' : pre.phase;
    if (post.oss !== want && !(pre.phase === 'combat' && post.oss !== 'home')) bad.push(`écran repris ${post.oss} au lieu de ${want}`);
    return bad;
  }

  function diffPaths(a, b, path = '', out = []) {
    if (out.length > 20) return out;
    if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || a === null || b === null || typeof a !== 'object') {
      if (JSON.stringify(a) !== JSON.stringify(b)) out.push(path || '(racine)');
      return out;
    }
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffPaths(a[k], b[k], `${path}.${k}`, out);
    return out;
  }

  /* ---------------------------------------------------------------- */
  /* Entrée et sortie du mode                                          */
  /* ---------------------------------------------------------------- */
  async function exits() {
    const res = { defects: [], notes: [] };
    const bad = (m) => {
      res.defects.push(m);
      console.log(`  [sortie] DÉFAUT ${m}`);
    };
    const { ctx, page, errors } = await openPage(4404);
    try {
      const tabsShown = () => page.evaluate(() => {
        const t = document.querySelector('#tabs');
        if (!t) return 'absent';
        const r = t.getBoundingClientRect();
        return getComputedStyle(t).display !== 'none' && r.height > 0 ? 'visible' : 'caché';
      });
      const t0 = await tabsShown();
      res.notes.push(`#tabs sur l'écran Jouer avant le mode : ${t0}`);
      await enterMode(page);
      if ((await tabsShown()) === 'visible') bad('#tabs visible dans le mode');
      await page.click('[data-act="oss-home-new"]');
      if (TUTO) await skipTuto(page, 0);
      await page.click('[data-act="oss-pre-go"]');
      await page.waitForFunction(() => document.body.dataset.oss === 'entry');
      await page.click('#app [data-act="oss-entry-go"]');
      await page.waitForFunction(() => document.body.dataset.oss === 'map');
      if (TUTO) await skipTuto(page, 0);
      // quitter par le menu
      await page.click('#app [data-act="oss-menu"]');
      await page.click('#sheet [data-act="oss-quit"]');
      await sleep(200);
      const out1 = await page.evaluate(() => ({
        screen: document.body.dataset.screen,
        oss: document.body.dataset.oss ?? null,
        tier: document.body.dataset.ossTier ?? null,
        depth: document.body.style.getPropertyValue('--oss-depth'),
        sheet: !document.querySelector('#sheet')?.hidden,
        banner: document.querySelector('[data-act="setup-opt"][data-v="ossuaire"]')?.textContent.replace(/\s+/g, ' ').trim() ?? null,
        layer: document.querySelector('#dice-layer') ? getComputedStyle(document.querySelector('#dice-layer')).display : 'absent',
      }));
      res.notes.push(`après « Reprendre plus tard » : ${JSON.stringify(out1)}`);
      if (out1.screen === 'ossuaire') bad('toujours dans le mode après « Reprendre plus tard »');
      if (out1.oss || out1.tier || out1.depth) bad(`marques du mode restées sur <body> : ${JSON.stringify(out1)}`);
      if (out1.sheet) bad('feuille restée ouverte après la sortie');
      if (out1.layer === 'block') bad('calque des dés 3D visible sur l’écran Jouer');
      if (!/Descente en cours/.test(out1.banner ?? '')) bad(`bannière : ${out1.banner}`);
      const t1 = await tabsShown();
      if (t1 !== t0) bad(`#tabs ${t1} après la sortie (avant : ${t0})`);
      // revenir et reprendre
      await enterMode(page);
      if (!(await page.$('[data-act="oss-home-resume"]'))) bad('pas de « Reprendre » au retour');
      else {
        await page.click('[data-act="oss-home-resume"]');
        await page.waitForFunction(() => document.body.dataset.oss === 'map', null, { timeout: 4000 }).catch(() => bad('la reprise ne mène pas à la carte'));
      }
      // combat, dés posés, un dé gardé, puis reload en plein combat
      await page.evaluate(async () => {
        const s = window.__oss.session.state();
        const n = window.__oss.run.reachableNodes(s.run).find((x) => x.kind === 'combat') ?? window.__oss.run.reachableNodes(s.run)[0];
        document.querySelector(`[data-act="oss-map-sel"][data-id="${n.id}"]`).click();
        await new Promise((r) => setTimeout(r, 80));
        document.querySelector('[data-act="oss-map-enter"]').click();
      });
      // début de tour : « Lancer », puis les dés posés (promesse d'atterrissage du combat)
      const gated = await page.waitForFunction(() => window.__oss.combat.debug?.()?.gated, null, { timeout: 12000 }).then(() => true, () => false);
      if (TUTO) await skipTuto(page, 0);
      if (gated) await page.evaluate(() => document.querySelector('#app [data-act="oss-cb-roll"]')?.click());
      const inCombat = await page.waitForFunction(() => {
        const d = window.__oss.combat.debug?.();
        return window.__oss.session.state().run?.combat?.phase === 'selecting' && d && d.landed && !d.busy;
      }, null, { timeout: 12000 }).then(() => true, () => false);
      if (!inCombat) res.notes.push('la première salle n’est pas un combat : reload en combat non testé');
      else {
        await sleep(500);
        await page.evaluate(() => document.querySelector('#app [data-act="oss-cb-best"]:not([disabled])')?.click());
        await sleep(200);
        const before = await page.evaluate(() => JSON.stringify(window.__oss.session.state().run.combat));
        await page.reload();
        await page.waitForFunction(() => window.__oss && document.body.dataset.screen, null, { timeout: 15000 });
        await loadFx(page);
        await enterMode(page);
        await page.click('[data-act="oss-home-resume"]');
        await sleep(300);
        const after = await page.evaluate(() => ({ c: JSON.stringify(window.__oss.session.state().run?.combat), oss: document.body.dataset.oss }));
        if (after.oss !== 'combat') bad(`reload en combat : repris sur ${after.oss}`);
        if (after.c !== before) bad('reload en combat : état du combat différent');
        const ok3d = await page.waitForFunction(() => {
          const z = document.querySelector('[data-dice-zone]');
          const st = window.Dice3D?._test?.state?.();
          return z && st && !st.rolling && (st.count > 0 || z.querySelectorAll('.die').length > 0);
        }, null, { timeout: 10000 }).then(() => true, () => false);
        if (!ok3d) bad('reload en combat : aucun dé à l’écran');
        const can = await page.evaluate(() => !!document.querySelector('#app [data-act="oss-cb-bank"]:not([disabled]), #app [data-act="oss-cb-best"]:not([disabled])'));
        if (!can) bad('reload en combat : ni Encaisser ni Garder le meilleur');
        const faces = await page.evaluate(() => {
          const shown = window.Dice3D._test.faces().map((f) => (typeof f === 'number' ? f : f?.v ?? f?.value)).sort().join(',');
          const want = window.__oss.session.state().run.combat.dice.filter((d) => d.state === 'table').map((d) => (d.value === 0 ? 1 : d.value)).sort().join(',');
          return { shown, want };
        });
        res.notes.push(`faces 3D après reload : ${faces.shown} (état : ${faces.want}, Joker lu comme 1)`);
        if (faces.shown !== faces.want) bad(`faces 3D ${faces.shown} ≠ état ${faces.want}`);
      }
      // sortir en plein combat (cubes 3D posés), puis une partie classique : aucun cube de l'Ossuaire ne doit y rester,
      // et le premier lancer montre les faces de l'état
      await page.click('#app [data-act="oss-menu"]');
      await page.click('#sheet [data-act="oss-quit"]');
      await sleep(200);
      const cubesAfterQuit = await page.evaluate(() => window.Dice3D?._test?.state?.().count ?? -1);
      res.notes.push(`cubes 3D encore dans la scène après la sortie en plein combat : ${cubesAfterQuit}`);
      await page.click('[data-act="setup-opt"][data-key="mode"][data-v="classic"]');
      await sleep(200);
      await page.click('[data-act="setup-opt"][data-key="roll"][data-v="app"]').catch(() => {});
      await page.click('[data-act="setup-start"]');
      const inGame = await page.waitForFunction(() => document.body.dataset.screen === 'game', null, { timeout: 6000 }).then(() => true, () => false);
      if (!inGame) bad('la partie classique ne se lance pas');
      else {
        await sleep(400);
        const stale = await page.evaluate(() => ({ count: window.Dice3D?._test?.state?.().count ?? -1, roll: !!window.__dk.game.turn.roll }));
        res.notes.push(`partie classique lancée ; cubes avant le premier lancer : ${stale.count}`);
        if (!stale.roll && stale.count > 0) bad(`${stale.count} cube(s) de l’Ossuaire visibles sur la table classique avant le premier lancer`);
        await page.click('#btn-roll, [data-act="roll"]');
        await page.waitForFunction(() => !!window.__dk.game.turn.roll, null, { timeout: 4000 });
        await page.waitForFunction(() => !window.Dice3D?._test?.state?.().rolling, null, { timeout: 8000, polling: 50 }).catch(() => {});
        await sleep(200);
        const f = await page.evaluate(() => {
          const want = window.__dk.game.turn.roll.map((d) => d.v).sort().join(',');
          const st = window.Dice3D?._test?.state?.();
          const got = st?.count > 0 ? window.Dice3D._test.faces().map((x) => (typeof x === 'number' ? x : x?.v ?? x?.value)).sort().join(',') : '(2D)';
          return { want, got, layer: getComputedStyle(document.querySelector('#dice-layer')).display };
        });
        res.notes.push(`partie classique, premier lancer : faces 3D ${f.got}, état ${f.want}, #dice-layer ${f.layer}`);
        if (f.got !== '(2D)' && f.got !== f.want) bad(`partie classique : faces 3D ${f.got} ≠ état ${f.want}`);
        await page.evaluate(() => window.__dk.core.closeModal?.());
        // retour à l'écran Jouer sans finir la partie : la partie classique est gardée, on repart des bannières
        await page.goto(`${BASE}${QS}`);
        await page.waitForFunction(() => window.__oss && document.body.dataset.screen, null, { timeout: 15000 });
        await page.evaluate(() => localStorage.removeItem('des-de-taverne.partie.v1'));
        await page.goto(`${BASE}${QS}`);
        await page.waitForFunction(() => window.__oss && document.body.dataset.screen, null, { timeout: 15000 });
      }
      for (const m of ['classic', 'adventure']) {
        await page.evaluate(() => {
          // retour aux bannières si une page de mode est ouverte
          document.querySelector('[data-act="setup-back"], [data-act="setup-home"]')?.click();
        });
        await sleep(150);
        const b = await page.$(`[data-act="setup-opt"][data-key="mode"][data-v="${m}"]`);
        if (!b) {
          bad(`bannière ${m} absente`);
          continue;
        }
        await b.click();
        await sleep(300);
        const st = await page.evaluate(() => ({ screen: document.body.dataset.screen, start: !!document.querySelector('[data-act="setup-start"]'), html: document.querySelector('#app')?.textContent.length ?? 0 }));
        res.notes.push(`bannière ${m} : écran ${st.screen}, bouton de départ ${st.start ? 'présent' : 'absent'}`);
        if (st.screen === 'ossuaire') bad(`la bannière ${m} ouvre l’Ossuaire`);
      }
    } catch (e) {
      bad(`exception : ${String(e.message).split('\n')[0]}`);
    }
    if (errors.length) bad(`console : ${[...new Set(errors)].slice(0, 6).join(' | ')}`);
    await ctx.close();
    return res;
  }

  const plans = PLANS.filter((p) => ONLY.includes(p.n));
  console.log(`descentes au hasard : ${plans.map((p) => p.n).join(', ')} (en parallèle, ${MINUTES} min au plus chacune)${TUTO ? ', tutos actifs (?tuto=1)' : ''}`);
  report.descentes = await Promise.all(plans.map((p) => descent(p)));
  for (const d of report.descentes) {
    if (d.defects.length) fails++;
    console.log(`\ndescente ${d.n} (graine ${d.seed}, ${d.heritage}, cercle ${d.cercle}) : ${d.defects.length ? 'DÉFAUT' : 'ok'}, ${d.seconds} s`);
    if (TUTO) console.log(`  tutos vus : ${(d.tutos ?? []).join(', ') || 'aucun'}`);
    if (d.chapelBought != null) console.log(`  Chapelle : ${d.chapelBought} déblocages achetés par les boutons`);
    console.log(`  fin : ${d.end?.oss}/${d.end?.phase} « ${d.end?.title ?? ''} », biomes ${(d.end?.biomes ?? []).join(' → ')}, ${d.steps} gestes, ${d.reloads} rechargements`);
    console.log(`  salles entrées : ${Object.entries(d.kinds).map(([k, v]) => `${k}×${v}`).join(', ')}`);
    console.log(`  écrans (relevés) : ${Object.entries(d.screens).map(([k, v]) => `${k}×${v}`).join(', ')}`);
    if (d.end?.stats) console.log(`  stats : ${JSON.stringify(d.end.stats)}`);
    const no = Object.entries(d.noop).sort((a, b) => b[1] - a[1]);
    console.log(`  touchers sans effet : ${no.length ? '' : 'aucun'}`);
    for (const [k, v] of no.slice(0, 25)) console.log(`    ${v}× ${k}`);
    const cov = Object.entries(d.covered).sort((a, b) => b[1] - a[1]);
    console.log(`  boutons recouverts (relevés) : ${cov.length ? '' : 'aucun'}`);
    for (const [k, v] of cov.slice(0, 12)) console.log(`    ${v}× ${k}`);
    for (const m of d.defects) console.log(`  DÉFAUT ${m}`);
  }
  if (EXITS) {
    console.log('\nentrée et sortie du mode :');
    report.sortie = await exits();
    for (const n of report.sortie.notes) console.log(`  ${n}`);
    if (report.sortie.defects.length) fails++;
    console.log(`  ${report.sortie.defects.length ? report.sortie.defects.map((d) => `DÉFAUT ${d}`).join('\n  ') : 'ok'}`);
  }
  await browser.close();
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(report, null, 1));
  console.log(fails ? `\n${fails} relevé(s) en défaut` : '\ntout est conforme');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});

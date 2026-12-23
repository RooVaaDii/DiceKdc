#!/usr/bin/env node
// Coquille grand écran, sans fenêtre (Chromium headless) : mesures aux quatre largeurs et contrôles du lot
// coquille (PLAN 6.4). Fichiers locaux servis par interception, comme tools/check/boxes.cjs (aucun port).
//
//   npm run check wide      ou      node tools/check/wide.cjs [--api=fichier.json] [--vp=390x844] [--json=sortie.json]
// Sans --api, les lectures d'API sont relayées à la prod (boxes.cjs) ; npm run check donne un fichier vide : rien ne sort.
//
// Formats : 390 × 844, 844 × 390, 820 × 1180, 1280 × 800, 1440 × 900.
// Contrôles (une ligne « ok » ou « ÉCART » chacun ; code 1 au moindre écart) :
//   feuilles      matchMedia(media) des css/wide-*.css : faux au téléphone, vrai à partir de 700 × 600
//   défilement    scrollWidth ≤ largeur sur html, #app, #pane, à chaque écran
//   rail          ordinateur : #tabs en colonne (84 px de large, toute la hauteur), visible en partie
//   barre         tablette : #tabs en bas, .screen de 680 px au plus
//   colonne       ordinateur : Classement ouvert d'office à l'accueil, #pane de largeur --dock, #app visible à côté
//   page          Profil, Moi, Classement agrandi : #pane sur les colonnes 2 et 3
//   choix gardé   Classement refermé : il ne revient pas après rechargement ; rouvert par l'onglet : il revient
//   focus         feuille ouverte au clavier : 12 Tab restent dans .sheet ; Échap rend le focus à l'origine
//   glissé        glissé de 120 px à la souris sur une feuille centrée : la boîte ne bouge pas
//   partie        panneau ouvert en partie : par-dessus la colonne de droite, .dice-zone inchangée
//   raccourcis    Espace lance les dés ; Espace et C dans un champ n'agissent pas ; C ouvre le Classement
//   palier        fenêtre 1 280 -> 1 000 -> 1 280 : panneau d'office refermé puis rouvert, sans erreur
//   erreurs       aucune erreur de page
'use strict';
const fs = require('node:fs');
const { launch, openApp, sleep } = require('./boxes.cjs');

const opt = (n, d = null) => (process.argv.find((a) => a.startsWith(`--${n}=`)) ?? '').slice(n.length + 3) || d;
const API = opt('api');
const JSON_OUT = opt('json');
const VPS = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1440, 900]].filter((v) => !opt('vp') || v.join('x') === opt('vp'));
const WIDES = fs.readdirSync(`${__dirname}/../../css`).filter((f) => /^wide-/.test(f)).length;
const results = [];
const tables = {};
let bad = 0;
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  if (!ok) bad++;
  console.log(`${ok ? 'ok    ' : 'ÉCART '} ${name}${detail ? ` : ${detail}` : ''}`);
}

const BOX = (sels) => {
  const r = (n) => Math.round(n * 10) / 10;
  const o = {};
  for (const s of sels) {
    const el = document.querySelector(s);
    if (!el) {
      o[s] = null;
      continue;
    }
    const b = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    o[s] = { x: r(b.left), y: r(b.top), w: r(b.width), h: r(b.height), vis: st.visibility !== 'hidden' && st.display !== 'none' };
  }
  return o;
};
const HSCROLL = () => {
  const out = [];
  const d = document.scrollingElement;
  if (d.scrollWidth > innerWidth + 1) out.push(`html ${d.scrollWidth}>${innerWidth}`);
  for (const id of ['app', 'pane']) {
    const el = document.getElementById(id);
    // défilement possible : contenu plus large et débord non masqué (un débord masqué est noté à part)
    if (el && !el.hidden && el.scrollWidth > el.clientWidth + 1) {
      if (getComputedStyle(el).overflowX === 'hidden') out.masked = (out.masked ?? []).concat(`#${id} ${el.scrollWidth}>${el.clientWidth} (rogné)`);
      else out.push(`#${id} ${el.scrollWidth}>${el.clientWidth}`);
    }
    const scr = el?.querySelector('.screen');
    if (scr && scr.scrollWidth > scr.clientWidth + 1) out.push(`#${id} .screen ${scr.scrollWidth}>${scr.clientWidth}`);
  }
  return { scroll: out, masked: out.masked ?? [] };
};
const SHELL_SELS = ['#tabs', '#tabs .tab', '#app', '#pane', '#app .screen', '#pane .pane', '.pane-wide'];

async function screens(page, key) {
  const ev = (f, a) => page.evaluate(f, a);
  const T = (tables[key] = {});
  const seen = async (name) => {
    T[name] = await ev(BOX, SHELL_SELS);
    T[name].tab = await ev(() => `${document.body.dataset.tab}/${document.body.dataset.pane ?? '-'}`);
    const h = await ev(HSCROLL);
    check(`${key} ${name} : pas de défilement horizontal`, !h.scroll.length, [...h.scroll, ...h.masked].join(', '));
  };
  await ev(() => window.__dk.core.closePane());
  await sleep(300);
  await seen('accueil');
  await ev(() => document.querySelector('[data-act="setup-opt"][data-key="mode"][data-v="classic"]')?.click());
  await sleep(500);
  await seen('mode');
  for (const p of ['classement', 'regles', 'table', 'moi']) {
    await ev((p) => window.__dk.core.openPane(p), p);
    await sleep(p === 'classement' ? 1500 : 600);
    await seen(p);
  }
  const pid = await ev(() => {
    window.__dk.core.openPane('classement');
    return document.querySelector('[data-act="rank-profile"]')?.dataset.id || null;
  });
  await sleep(600);
  await ev((id) => window.__dk.core.openPane('profil', { id: id || 'essai', from: 'classement' }), pid);
  await sleep(2000);
  await ev(() => document.querySelector('.reveal .rv-skip')?.click());
  for (const t of ['exploits', 'stats', 'armes']) {
    await ev((t) => document.querySelector(`[data-act="pro-tab"][data-tab="${t}"]`)?.click(), t);
    await sleep(700);
    await seen('profil-' + t);
  }
  await ev(() => window.__dk.core.closePane());
  await sleep(300);
}

async function startGame(page) {
  const ev = (f, a) => page.evaluate(f, a);
  await ev(() => window.__dk.core.quitToSetup());
  await sleep(300);
  await ev(() => document.querySelector('[data-act="setup-opt"][data-key="mode"][data-v="classic"]')?.click());
  await sleep(300);
  await ev(() => document.querySelector('[data-act="setup-opt"][data-key="roll"][data-v="app"]')?.click());
  await sleep(200);
  await ev(() => document.querySelector('[data-act="setup-start"]')?.click());
  await page.waitForSelector('.screen.game', { timeout: 8000 });
  await sleep(2000);
}

async function main() {
  const browser = await launch();
  try {
    for (const [w, h] of VPS) {
      const key = `${w}x${h}`;
      const { ctx, page, errs, done } = await openApp(browser, [w, h], { api: API, dpr: w < 800 ? 3 : 2 });
      const ev = (f, a) => page.evaluate(f, a);
      const phone = w < 700 || h < 600;
      const desk = w >= 1100 && h >= 600;

      // feuilles larges : actives seulement à partir de 700 × 600
      const mm = await ev(() => [...document.querySelectorAll('link[rel="stylesheet"][media]')].map((l) => [l.getAttribute('href'), matchMedia(l.media).matches]));
      const wides = mm.filter(([href]) => /wide-/.test(href));
      check(`${key} feuilles wide-*.css (${wides.length}) ${phone ? 'inactives' : 'actives'}`, wides.length === WIDES && wides.every(([, m]) => m === !phone), JSON.stringify(wides));

      // D3 : Classement ouvert d'office à l'accueil (ordinateur seulement)
      const boot = await ev(() => ({ tab: document.body.dataset.tab, pane: document.body.dataset.pane ?? null }));
      check(`${key} accueil : Classement ${desk ? 'ouvert d’office' : 'fermé'}`, desk ? boot.tab === 'classement' && boot.pane === 'col' : boot.tab === 'jouer', JSON.stringify(boot));

      if (desk) {
        const b = await ev(BOX, ['#tabs', '#app', '#pane', '#tabs .tab', '#tabs .tab[data-tab="moi"]']);
        const dock = await ev(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dock')) || null);
        const dockPx = await ev(() => {
          const d = document.createElement('div');
          d.style.cssText = 'position:absolute;width:var(--dock)';
          document.body.append(d);
          const v = d.getBoundingClientRect().width;
          d.remove();
          return v;
        });
        check(`${key} rail : #tabs en colonne 84 × ${h}`, b['#tabs'].x === 0 && b['#tabs'].w === 84 && b['#tabs'].h === h && b['#tabs .tab'].w === 84, JSON.stringify(b['#tabs']));
        check(`${key} rail : 5 onglets empilés, Moi en pied`, (await ev(() => document.querySelectorAll('#tabs .tab').length)) === 5 && b['#tabs .tab[data-tab="moi"]'].y > h / 2, JSON.stringify(b['#tabs .tab[data-tab="moi"]']));
        const labelOverflow = await ev(() => [...document.querySelectorAll('#tabs .tab-label')].filter((l) => l.scrollWidth > l.clientWidth + 1 || l.getBoundingClientRect().width > 84).map((l) => l.textContent));
        check(`${key} rail : libellés tenus dans 84 px`, !labelOverflow.length, labelOverflow.join(', '));
        check(`${key} colonne : #pane de largeur --dock (${Math.round(dockPx)} px)`, Math.abs(b['#pane'].w - dockPx) < 0.6 && Math.abs(b['#pane'].x + b['#pane'].w - w) < 0.6, JSON.stringify(b['#pane']) + ' dock=' + dock);
        check(`${key} colonne : #app visible à côté`, b['#app'].vis && b['#app'].x === 84 && Math.abs(b['#app'].x + b['#app'].w - b['#pane'].x) < 0.6, JSON.stringify(b['#app']));
        // Agrandir
        const hasWide = await ev(() => !!document.querySelector('#pane .pane-wide'));
        await ev(() => document.querySelector('#pane .pane-wide')?.click());
        await sleep(400);
        const big = await ev(BOX, ['#pane', '#app']);
        const pg = await ev(() => document.body.dataset.pane);
        check(`${key} Agrandir : Classement en page (colonnes 2 et 3)`, hasWide && pg === 'page' && big['#pane'].x === 84 && Math.abs(big['#pane'].w - (w - 84)) < 0.6 && !big['#app'].vis, JSON.stringify(big['#pane']));
        await ev(() => document.querySelector('#pane .pane-wide')?.click());
        await sleep(300);
        check(`${key} Réduire : retour en colonne`, (await ev(() => document.body.dataset.pane)) === 'col');
        // Profil et Moi : toujours en page
        for (const p of ['moi', 'profil']) {
          await ev((p) => window.__dk.core.openPane(p, p === 'profil' ? { id: 'essai', from: 'classement' } : undefined), p);
          await sleep(800);
          await ev(() => document.querySelector('.reveal .rv-skip')?.click());
          const pb = await ev(BOX, ['#pane']);
          check(`${key} ${p} : #pane sur les colonnes 2 et 3`, pb['#pane'].x === 84 && Math.abs(pb['#pane'].w - (w - 84)) < 0.6, JSON.stringify(pb['#pane']));
        }
        // choix gardé : refermer au bouton fermer, recharger
        await ev(() => window.__dk.core.openPane('classement'));
        await sleep(400);
        await ev(() => document.querySelector('#pane .pane-x')?.click());
        await sleep(300);
        const closed = await ev(() => ({ open: window.__dk.core.paneOpen(), pref: localStorage.getItem('des-de-taverne.classement-ouvert.v1') }));
        await page.reload({ waitUntil: 'load' });
        await page.waitForSelector('.screen.setup');
        await sleep(1200);
        const after = await ev(() => window.__dk.core.paneOpen());
        check(`${key} choix gardé : refermé, il ne revient pas au rechargement`, !closed.open && !after, JSON.stringify(closed) + ' après=' + after);
        await ev(() => document.querySelector('#tabs .tab[data-tab="classement"]')?.click());
        await sleep(300);
        await page.reload({ waitUntil: 'load' });
        await page.waitForSelector('.screen.setup');
        await sleep(1200);
        check(`${key} choix gardé : rouvert par l'onglet, il revient`, await ev(() => window.__dk.core.paneName() === 'classement'));
      } else if (!phone) {
        const b = await ev(BOX, ['#tabs', '.screen']);
        check(`${key} barre : #tabs en bas, pleine largeur`, Math.abs(b['#tabs'].y + b['#tabs'].h - h) < 0.6 && b['#tabs'].w === w, JSON.stringify(b['#tabs']));
        check(`${key} colonne de 680 px au plus`, b['.screen'].w <= 680 && b['.screen'].w > 560, JSON.stringify(b['.screen']));
      }

      await screens(page, key);

      // feuille : focus retenu, puis rendu à l'origine (au clavier)
      await startGame(page);
      await ev(() => document.querySelector('[data-act="game-bareme"]')?.focus());
      const origin = await ev(() => document.activeElement?.dataset.act);
      await page.keyboard.press('Enter');
      await sleep(500);
      const trail = [];
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        trail.push(await ev(() => !!document.activeElement?.closest('#sheet .sheet')));
      }
      const sheetBox0 = await ev(() => document.querySelector('#sheet .sheet')?.getBoundingClientRect().toJSON());
      if (!phone) check(`${key} feuille barème : 560 px`, Math.abs(sheetBox0.width - 560) < 0.6, `largeur ${sheetBox0?.width}`);
      // glissé à la souris de 120 px (depuis le titre, zone sans contrôle)
      const t = await ev(() => {
        const el = document.querySelector('#sheet .sheet-title') ?? document.querySelector('#sheet .sheet');
        const r = el.getBoundingClientRect();
        return { x: r.left + 20, y: r.top + r.height / 2 };
      });
      await page.mouse.move(t.x, t.y);
      await page.mouse.down();
      await page.mouse.move(t.x, t.y + 60, { steps: 4 });
      await page.mouse.move(t.x, t.y + 120, { steps: 4 });
      const during = await ev(() => document.querySelector('#sheet .sheet')?.getBoundingClientRect().toJSON());
      await page.mouse.up();
      await sleep(400);
      const afterDrag = await ev(() => ({ open: window.__dk.core.modalOpen(), box: document.querySelector('#sheet .sheet')?.getBoundingClientRect().toJSON() }));
      if (!phone) {
        check(`${key} glissé de 120 px sur la feuille centrée : boîte immobile`, during && Math.abs(during.y - sheetBox0.y) < 0.5 && Math.abs(during.x - sheetBox0.x) < 0.5 && afterDrag.open, `avant y=${sheetBox0?.y} pendant y=${during?.y} ouverte=${afterDrag.open}`);
      } else {
        check(`${key} glissé sur la feuille du bas : toujours actif (téléphone)`, !afterDrag.open || (during && during.y > sheetBox0.y + 50), `avant y=${sheetBox0?.y} pendant y=${during?.y} ouverte=${afterDrag.open}`);
      }
      check(`${key} focus : 12 Tab restent dans la feuille`, trail.every(Boolean), trail.map((x) => (x ? 1 : 0)).join(''));
      if (await ev(() => window.__dk.core.modalOpen())) await page.keyboard.press('Escape');
      await sleep(400);
      const back = await ev(() => document.activeElement?.dataset.act ?? document.activeElement?.tagName);
      check(`${key} focus : rendu à l'élément d'origine à la fermeture`, origin === 'game-bareme' && back === 'game-bareme', `origine=${origin} après=${back}`);

      await ev(() => document.querySelector('[data-act="menu-open"]')?.click());
      await sleep(400);
      await ev(() => document.querySelector('#sheet [data-act="menu-quit"]')?.click());
      await sleep(400);
      const qs = await ev(() => ({ cls: document.querySelector('#sheet .sheet')?.className, w: document.querySelector('#sheet .sheet')?.getBoundingClientRect().width }));
      check(`${key} feuille de confirmation (abandon)${phone ? '' : ' : 420 px'}`, /confirm/.test(qs.cls ?? '') && (phone || Math.abs(qs.w - 420) < 0.6), JSON.stringify(qs));
      await ev(() => window.__dk.core.closeModal());
      await sleep(300);
      // feuille « ? » (raccourcis) et confirmation (quitter : menu, puis Abandonner)
      await ev(() => document.activeElement?.blur());
      await page.keyboard.press('?');
      await sleep(400);
      const ks = await ev(() => ({ open: !!document.querySelector('#sheet .sheet.keys-sheet'), w: document.querySelector('#sheet .sheet')?.getBoundingClientRect().width, rows: document.querySelectorAll('#sheet .keys-list .row').length }));
      check(`${key} touche ? : feuille des raccourcis`, ks.open && ks.rows === 13 && (phone || Math.abs(ks.w - 560) < 0.6), JSON.stringify(ks));
      await page.keyboard.press('Escape');
      await sleep(300);

      // partie : rail visible, panneau par-dessus la colonne de droite, tapis immobile
      const g0 = await ev(BOX, ['#tabs', '.dice-zone', '.table-area', '#app']);
      await ev(() => window.__dk.core.openPane('regles'));
      await sleep(600);
      const g1 = await ev(BOX, ['#tabs', '.dice-zone', '#pane', '#app']);
      const same = ['x', 'y', 'w', 'h'].every((k) => Math.abs(g0['.dice-zone'][k] - g1['.dice-zone'][k]) < 0.5);
      check(`${key} partie : .dice-zone inchangée à l'ouverture d'un panneau`, same, `${JSON.stringify(g0['.dice-zone'])} -> ${JSON.stringify(g1['.dice-zone'])}`);
      if (desk) {
        check(`${key} partie : rail visible`, g0['#tabs'].vis && g0['#tabs'].w === 84 && g0['#tabs'].h === h, JSON.stringify(g0['#tabs']));
        check(`${key} partie : panneau sur la colonne de droite, #app inchangé`, g1['#pane'].x + g1['#pane'].w === w && g1['#app'].x === 84 && g1['#app'].w === w - 84 && g1['#app'].vis, `pane ${JSON.stringify(g1['#pane'])} app ${JSON.stringify(g1['#app'])}`);
      }
      await ev(() => window.__dk.core.closePane());
      await sleep(300);

      // raccourcis : Espace sur body lance ; C ouvre le Classement ; dans un champ, rien
      await ev(() => document.activeElement?.blur());
      const r0 = await ev(() => window.__dk.rollsShown);
      const before = await ev(() => !!window.__dk.game.turn?.roll);
      await page.keyboard.press(' ');
      await sleep(600);
      const rolled = await ev(() => !!window.__dk.game.turn?.roll);
      check(`${key} raccourci : Espace sur body lance les dés`, !before && rolled, `avant=${before} après=${rolled} rollsShown ${r0}->${await ev(() => window.__dk.rollsShown)}`);
      await sleep(3500);
      await page.keyboard.press('c');
      await sleep(400);
      check(`${key} raccourci : C ouvre le Classement`, (await ev(() => window.__dk.core.paneName())) === 'classement');
      await ev(() => window.__dk.core.closePane());
      await ev(() => window.__dk.core.quitToSetup());
      await sleep(400);
      if (desk) await ev(() => window.__dk.core.closePane());
      await ev(() => document.querySelector('[data-act="setup-opt"][data-key="mode"][data-v="classic"]')?.click());
      await sleep(400);
      // feuilles : choix de la tête (720 px, 7 par rangée) ; confirmation (420 px) plus bas, en partie
      await ev(() => document.querySelector('[data-act="setup-head"]')?.click());
      await sleep(500);
      const hs = await ev(() => {
        const sh = document.querySelector('#sheet .sheet.heads');
        const picks = [...document.querySelectorAll('#sheet .head-pick')];
        const top = picks[0]?.getBoundingClientRect().top;
        return { open: !!sh, w: sh?.getBoundingClientRect().width, perRow: picks.filter((p) => Math.abs(p.getBoundingClientRect().top - top) < 2).length };
      });
      check(`${key} feuille des têtes ${phone ? '(téléphone)' : ': 720 px, 7 par rangée'}`, hs.open && (phone || (Math.abs(hs.w - 720) < 0.6 && hs.perRow === 7)), JSON.stringify(hs));
      await ev(() => window.__dk.core.closeModal());
      await sleep(300);
      await ev(() => document.querySelector('#app input.name')?.focus());
      const v0 = await ev(() => document.querySelector('#app input.name')?.value ?? null);
      const p0 = await ev(() => window.__dk.core.paneName());
      await page.keyboard.press(' ');
      await page.keyboard.press('c');
      await sleep(300);
      const st = await ev(() => ({ screen: document.body.dataset.screen, pane: window.__dk.core.paneName(), v: document.activeElement?.value ?? null, inField: !!document.activeElement?.matches('input.name') }));
      check(`${key} raccourci : Espace et C dans input.name n'agissent pas (le texte est saisi)`, v0 !== null && st.inField && st.screen === 'setup' && st.pane === p0 && /\sc$/.test(st.v ?? ''), JSON.stringify({ v0, p0, ...st }));
      await ev(() => document.activeElement?.blur());

      // palier : 1 280 -> 1 000 -> 1 280
      if (desk) {
        await ev(() => window.__dk.core.quitToSetup());
        await ev(() => localStorage.removeItem('des-de-taverne.classement-ouvert.v1'));
        await page.reload({ waitUntil: 'load' });
        await page.waitForSelector('.screen.setup');
        await sleep(1200);
        const a = await ev(() => window.__dk.core.paneName());
        await page.setViewportSize({ width: 1000, height: h });
        await sleep(600);
        const b = await ev(() => ({ pane: window.__dk.core.paneName(), wide: !!document.querySelector('.pane-wide'), tabsBottom: document.getElementById('tabs').getBoundingClientRect().bottom }));
        await page.setViewportSize({ width: w, height: h });
        await sleep(600);
        const c = await ev(() => ({ pane: window.__dk.core.paneName(), wide: !!document.querySelector('.pane-wide') }));
        check(`${key} palier ${w} -> 1000 -> ${w} : Classement d'office refermé puis rouvert`, a === 'classement' && b.pane === null && Math.abs(b.tabsBottom - h) < 0.6 && c.pane === 'classement' && c.wide, JSON.stringify({ a, b, c }));
      }

      check(`${key} aucune erreur de page`, !errs.length, errs.slice(0, 4).join(' | '));
      done();
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  console.log('\nBoîtes principales (x, y, largeur × hauteur) :');
  for (const [vp, T] of Object.entries(tables)) {
    console.log(`\n${vp}`);
    for (const [scr, o] of Object.entries(T)) {
      const f = (s) => (o[s] ? `${o[s].x},${o[s].y} ${o[s].w}×${o[s].h}${o[s].vis ? '' : ' (caché)'}` : '-');
      console.log(`  ${scr.padEnd(16)} ${o.tab.padEnd(16)} tabs ${f('#tabs').padEnd(22)} app ${f('#app').padEnd(24)} pane ${f('#pane').padEnd(24)} .screen ${f('#app .screen').padEnd(22)} .pane ${f('#pane .pane')}`);
    }
  }
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ results, tables }, null, 1));
  console.log(`\n${results.length - bad} / ${results.length} contrôles conformes`);
  process.exit(bad ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

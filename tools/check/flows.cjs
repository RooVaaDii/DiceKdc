#!/usr/bin/env node
// Parcours de bout en bout, sans fenêtre (Chromium headless), section 8 du plan.
//
//   NODE_PATH=…/node_modules PW_CHROME=…/chrome-headless-shell node tools/check/flows.cjs http://127.0.0.1:8799 [n…]
//
// Chaque scénario vérifie ses prérequis à l'exécution (API /api/health, coquille V2 #shell, Dice3D,
// #power-note) : absent, la partie concernée est notée PENDING avec sa raison, sans échouer.
// Aucune erreur console n'est tolérée, sauf, contre un simple serveur statique (pas d'API), les 404 et
// WebSocket refusés vers /api/ (la table en direct et les profils réessaient en boucle).
// Sortie : une ligne par scénario, puis la couverture F1–F28 ; code 1 si un scénario échoue.
'use strict';
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');

const BASE = (process.argv[2] || 'http://127.0.0.1:8790').replace(/\/$/, '');
const ONLY = process.argv.slice(3).map(Number).filter(Boolean);
const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const FIXTURES = path.join(__dirname, '../../tests/fixtures/old-states.json');

let API = false; // /api/health répond (wrangler dev)
let browser;

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

class Pending extends Error {}
const pending = (why) => {
  throw new Pending(why);
};
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(ctxOpts = {}, url = '/?test=1', init = null, { noApi = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, serviceWorkers: 'block', ...ctxOpts });
  if (init) await ctx.addInitScript(init.fn, init.arg);
  // noApi : la page joue sans serveur (cache semé seul juge), même si l'API répond
  if (noApi) await ctx.route('**/api/**', (r) => r.abort());
  const offApi = !API || noApi;
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // sans API : requêtes /api/ refusées par le serveur statique (404, 501) et WebSocket de la table
    if (offApi && (/\/api\//.test(t) || /\/api\//.test(m.location()?.url ?? '') || /ERR_FAILED|ERR_ABORTED/.test(t))) return;
    errors.push(t);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => {
    if (offApi && r.url().includes('/api/')) return;
    if (r.failure()?.errorText === 'net::ERR_ABORTED') return;
    if (page.__offline) return;
    errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`);
  });
  await page.goto(BASE + url);
  await page.waitForFunction(() => window.__dk && document.body.dataset.screen, null, { timeout: 15000 });
  return { ctx, page, errors };
}

/** Clic DOM (l'écran se redessine souvent : on évite l'attente de stabilité de Playwright). */
async function tap(page, sel) {
  const ok = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el || el.disabled) return false;
    el.click();
    return true;
  }, sel);
  assert(ok, `élément absent ou désactivé : ${sel}`);
}
const has = (page, sel) => page.evaluate((s) => !!document.querySelector(s), sel);
const count = (page, sel) => page.evaluate((s) => document.querySelectorAll(s).length, sel);
const game = (page) => page.evaluate(() => window.__dk.game && JSON.parse(JSON.stringify(window.__dk.game)));
async function until(page, fn, arg, ms = 15000, what = 'condition') {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms, polling: 50 });
  } catch {
    throw new Error(`délai dépassé : ${what}`);
  }
}
/** Joue un coup du moteur dans la page : act(G[fn], ...args). */
const act = (page, fn, ...args) =>
  page.evaluate(
    async ([fn, args]) => {
      const G = await import('/js/game.js');
      return window.__dk.act(G[fn], ...args);
    },
    [fn, args]
  );
/** Coup « raisonnable » pour le joueur humain courant (la logique du bot Téméraire). */
const humanMove = (page) =>
  page.evaluate(async () => {
    const G = await import('/js/game.js');
    const BOT = await import('/js/bot.js');
    const g = window.__dk.game;
    if (!g || g.phase === 'over') return 'over';
    if (BOT.botToPlay(g)) return 'bot';
    const as = { ...g, players: g.players.map((p, i) => (i === BOT.actor(g) ? { ...p, bot: 'hardi' } : p)) };
    const m = BOT.nextMove(as);
    if (!m) return 'none';
    const args = m.fn.startsWith('draft') ? [...m.args, Math.random] : m.args;
    if (!window.__dk.act(G[m.fn], ...args)) window.__dk.act(G.farkle);
    return m.fn;
  });
async function playToEnd(page, ms = 90000) {
  const t0 = Date.now();
  for (;;) {
    // Chromium perd parfois la promesse d'un evaluate quand deux pages WebGL tournent vite
    // (« Resulting promise was garbage collected ») : le coup n'a pas eu lieu ou a eu lieu ; on relit l'état.
    const r = await humanMove(page).catch((e) => {
      if (/garbage collected/.test(e.message)) return 'retry';
      throw e;
    });
    if (r === 'over') return;
    if (Date.now() - t0 > ms) throw new Error('la partie ne finit pas');
    await sleep(r === 'bot' ? 40 : 5);
  }
}
/** Réglages par l'écran de préparation. */
async function setOpt(page, key, v) {
  await tap(page, `[data-act="setup-opt"][data-key="${key}"][data-v="${v}"]`);
}
async function setName(page, i, name) {
  await page.evaluate(
    ([i, name]) => {
      const el = document.querySelectorAll('#app input.name')[i];
      el.value = name;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    },
    [i, name]
  );
}
const ROLL = '#btn-roll, [data-act="roll"], [data-act="reroll"]';
const BANK = '#btn-bank, [data-act="bank"]';
const shell = (page) => has(page, '#shell');
/** Faces affichées == faces de l'état (Dice3D si présent, sinon les dés 2D de l'écran actuel). */
async function facesMatch(page) {
  // Dice3D : faces lues sur les maillages affichés -> attendre la fin du lancer (sinon faces en vol)
  await page
    .waitForFunction(() => !window.Dice3D?._test?.state || !window.Dice3D._test.state().rolling, null, { timeout: 6000, polling: 50 })
    .catch(() => {});
  return page.evaluate(() => {
    const roll = window.__dk.game.turn.roll ?? [];
    const want = roll.map((d) => d.v).sort().join(',');
    if (window.Dice3D?._test?.faces) {
      const f = window.Dice3D._test.faces();
      const got = (Array.isArray(f) ? f : []).map((x) => (typeof x === 'number' ? x : x.v ?? x.value)).sort().join(',');
      return { ok: got === want, got, want, via: 'Dice3D' };
    }
    const els = [...document.querySelectorAll('[data-act="toggle-roll"][data-v], .die2d[data-v]')];
    const got = els.map((e) => +e.dataset.v).sort().join(',');
    return { ok: got === want, got, want, via: '2D' };
  });
}
async function clean(ctx, errors, label) {
  await ctx.close();
  assert(!errors.length, `${label} : erreurs console\n    ${errors.join('\n    ')}`);
}

/* ------------------------------------------------------------------ */
/* Scénarios                                                           */
/* ------------------------------------------------------------------ */

const S = [];
const def = (n, title, covers, fn) => S.push({ n, title, covers, fn });

def(1, 'Chargement à froid ; quatre onglets ; ouvrir et fermer chaque panneau', ['F21', 'F23', 'F26', 'F28'], async () => {
  const { ctx, page, errors } = await open();
  const notes = [];
  assert((await page.evaluate(() => document.body.dataset.screen)) === 'setup', 'écran de préparation attendu');
  if (await shell(page)) {
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#tabs [data-tab]')].map((t) => t.dataset.tab));
    assert(JSON.stringify(tabs) === JSON.stringify(['jouer', 'table', 'classement', 'regles']), `onglets : ${tabs}`);
    for (const name of ['table', 'classement', 'regles']) {
      await tap(page, `#tabs [data-tab="${name}"]`);
      await until(page, (n) => !document.getElementById('pane').hidden && document.querySelector(`#pane .pane-${n}`), name, 3000, `panneau ${name}`);
      assert((await page.evaluate(() => document.body.dataset.tab)) === name, 'data-tab');
      await tap(page, '#pane [data-act="close"]');
      assert(await page.evaluate(() => document.getElementById('pane').hidden), `panneau ${name} pas fermé`);
    }
  } else {
    notes.push('onglets de la coquille V2 (#tabs) : PENDING agent D ; panneaux vérifiés dans la feuille de repli');
    for (const [act, name] of [['setup-join', 'table'], ['setup-history', 'classement'], ['setup-rules', 'regles']]) {
      await tap(page, `[data-act="${act}"]`);
      assert(await has(page, `#modal:not([hidden]) .pane-${name}`), `panneau ${name} absent`);
      await page.keyboard.press('Escape');
      assert(await page.evaluate(() => document.getElementById('modal').hidden), `panneau ${name} pas fermé (Échap)`);
    }
  }
  // contenus : règles (barème + pouvoirs), classement (onglets), table (formulaire)
  const openPane = async (name) => {
    if (await shell(page)) await tap(page, `#tabs [data-tab="${name}"]`);
    else await tap(page, `[data-act="${{ table: 'setup-join', classement: 'setup-history', regles: 'setup-rules' }[name]}"]`);
  };
  await openPane('regles');
  assert((await count(page, '.score-table tr')) === 8 && (await count(page, '.pw-rules li')) === 21, 'règles : barème et 21 pouvoirs');
  await tap(page, '[data-act="close"]');
  await openPane('classement');
  assert((await count(page, '[data-act="rank-tab"]')) === 3, 'classement : 3 onglets hors partie');
  await tap(page, '[data-act="close"]');
  await openPane('table');
  assert(await has(page, 'form[data-form="table-join"] input[name="code"]'), 'table : formulaire de code');
  await page.fill('#join-code', 'AB');
  await page.evaluate(() => document.querySelector('form[data-form="table-join"]').requestSubmit());
  assert((await page.textContent('.join-err')).includes('5 caractères'), 'code invalide signalé');
  await tap(page, '[data-act="table-open"]');
  assert((await has(page, '.pane-table svg.qr')) && /^[A-HJ-NP-Z2-9]{5}$/.test((await page.textContent('.invite-code')).trim()), 'table ouverte : QR et code');
  assert(await has(page, '.pane-table [data-act="table-copy"]'), 'copier le lien');
  await tap(page, '[data-act="table-leave"]');
  assert((await page.textContent('#toast')).includes('quittée'), 'table quittée (bulle)');
  assert(!(await page.evaluate(() => JSON.parse(localStorage.getItem('des-de-taverne.table.v1')).code)), 'plus de table');
  await clean(ctx, errors, 'S1');
  return notes;
});

def(2, 'Partie classique, dés de l’app, 2 joueurs : lancer, faces = état, garder, encaisser, main suivante', ['F1', 'F4', 'F7', 'F8', 'F9', 'F22', 'F25'], async () => {
  const { ctx, page, errors } = await open();
  await setOpt(page, 'roll', 'app');
  await setOpt(page, 'target', 1500);
  await tap(page, '[data-act="setup-start"]');
  let g = await game(page);
  assert(g && g.virtual && g.target === 1500 && g.players.length === 2, 'partie dans l’app, objectif 1500');
  assert(g.players.map((p) => p.name).join() === 'Aldric,Bertille', 'noms proposés');
  const notes = [];
  for (let k = 0; k < 30; k++) {
    g = await game(page);
    await tap(page, ROLL);
    await until(page, () => !!window.__dk.game.turn.roll, null, 3000, 'lancer');
    await sleep(120);
    const f = await facesMatch(page);
    assert(f.ok, `faces affichées ${f.got} ≠ état ${f.want} (${f.via})`);
    if (!notes.length) notes.push(`faces vérifiées via ${f.via}`);
    g = await game(page);
    const one = g.turn.roll.find((d) => d.v === 1 || d.v === 5);
    if (!one) {
      await act(page, 'farkle');
      continue;
    }
    const cur = g.current;
    const sel = `[data-act="toggle-roll"][data-c="${one.c}"]`;
    if (await has(page, sel)) await tap(page, sel);
    else await act(page, 'toggleRolled', one.c); // dés 3D : clic sur la toile non simulé ici
    g = await game(page);
    assert(g.turn.selection.length === 1, 'dé gardé');
    const pts = one.v === 1 ? 100 : 50;
    await tap(page, BANK);
    g = await game(page);
    assert(g.players[cur].score === pts, `score ${g.players[cur].score} ≠ ${pts}`);
    assert(g.current === 1 - cur, 'la main passe');
    // Classement pendant la partie : onglet « Cette partie » avec le journal
    await page.evaluate(() => document.querySelector('[data-act="history"], #tabs [data-tab="classement"]').click());
    assert((await page.getAttribute('[data-act="rank-tab"][aria-selected="true"]', 'data-tab')) === 'partie', 'onglet Cette partie par défaut');
    assert((await count(page, '.log .log-row')) >= 1, 'journal de la partie');
    await tap(page, '[data-act="close"]');
    // reprise après rechargement (F25)
    await page.reload();
    await page.waitForFunction(() => window.__dk?.game);
    assert((await game(page)).players[cur].score === pts, 'partie reprise après rechargement');
    await clean(ctx, errors, 'S2');
    return notes;
  }
  throw new Error('aucun 1 ni 5 en 30 lancers');
});

def(3, 'Humain + bot (rythme rapide) jusqu’à la fin ; écran de fin ; annuler ; revanche ; nouvelle partie', ['F5', 'F10', 'F11', 'F12', 'F19', 'F22', 'F28'], async () => {
  const { ctx, page, errors } = await open();
  await setName(page, 0, 'Ysolde');
  await tap(page, '[data-act="setup-add-bot"]');
  await tap(page, '[data-act="setup-bot-level"][data-i="2"]'); // Rusé -> Téméraire
  await tap(page, '[data-act="setup-remove"][data-i="1"]');
  await setOpt(page, 'target', 1500);
  assert(await has(page, '[data-act="setup-opt"][data-key="roll"][data-v="real"][disabled]'), 'dés de l’app imposés avec un bot');
  await tap(page, '[data-act="setup-start"]');
  await page.evaluate(() => (window.__dk.fast = true));
  let g = await game(page);
  assert(g.players[1].bot === 'hardi' && g.virtual, 'bot téméraire, dés de l’app');
  assert(g.players[0].guest === undefined, 'nom saisi : pas invité');
  await playToEnd(page);
  await until(page, () => document.querySelector('#app .screen.over'), null, 5000, 'écran de fin');
  g = await game(page);
  assert(g.winners.length >= 1 && (await count(page, '.rk-list .rk')) === 2, 'classement de fin');
  const past = await page.evaluate(() => JSON.parse(localStorage.getItem('des-de-taverne.historique.v1')));
  assert(past?.[0]?.id === g.id, 'partie finie dans l’historique');
  assert(JSON.parse(await page.evaluate(() => localStorage.getItem('des-de-taverne.joueurs.v1'))).includes('Ysolde'), 'habitué retenu');
  const queued = () => page.evaluate((id) => (JSON.parse(localStorage.getItem('des-de-taverne.envois.v1') || '[]') || []).some((x) => x.op === 'result' && x.gameId === id), g.id);
  assert(await queued(), 'résultat mis en file à la fin (queueResult)');
  // annuler après la fin : on revient au dernier geste humain, la partie sort de l'historique
  await tap(page, '[data-act="undo"]');
  g = await game(page);
  assert(g.phase === 'playing' && !BOT_TURN(g), 'annuler après la fin');
  assert((await page.textContent('#toast')).includes('Action annulée'), 'bulle « Action annulée »');
  const past2 = await page.evaluate(() => JSON.parse(localStorage.getItem('des-de-taverne.historique.v1')) || []);
  assert(!past2.some((x) => x.id === g.id), 'fin annulée retirée de l’historique');
  assert(!(await queued()), 'résultat retiré de la file (cancelResult)');
  await page.evaluate(() => (window.__dk.fast = true));
  await playToEnd(page);
  await until(page, () => document.querySelector('#app .screen.over'), null, 5000, 'écran de fin (2)');
  const first = await game(page);
  await tap(page, '[data-act="over-rematch"]');
  g = await game(page);
  assert(g.id !== first.id && g.starter === (first.starter + 1) % 2 && g.players.every((p) => p.score === 0), 'revanche : le suivant commence');
  await page.evaluate(() => (window.__dk.fast = true));
  await playToEnd(page);
  await until(page, () => document.querySelector('#app .screen.over'), null, 5000, 'écran de fin (3)');
  await tap(page, '[data-act="over-new"]');
  assert((await page.evaluate(() => document.body.dataset.screen)) === 'setup', 'nouvelle partie : préparation');
  const names = await page.evaluate(() => [...document.querySelectorAll('#app input.name')].map((i) => i.value));
  assert(names[0] === 'Ysolde', 'réglages gardés');
  await clean(ctx, errors, 'S3');
  return [];
});
function BOT_TURN(g) {
  return !!g.players[g.current]?.bot;
}

def(4, 'Pouvoirs avec un bot : tirage complet ; note de pouvoir', ['F12', 'F13', 'F14', 'F16', 'F18', 'F28'], async () => {
  const { ctx, page, errors } = await open();
  await setOpt(page, 'mode', 'powers');
  await tap(page, '[data-act="setup-add-bot"]');
  await tap(page, '[data-act="setup-remove"][data-i="1"]');
  await tap(page, '[data-act="setup-start"]');
  assert((await page.evaluate(() => document.body.dataset.screen)) === 'draft', 'écran de tirage');
  assert((await count(page, '.pw-card')) === 5, '5 cartes');
  await page.evaluate(() => document.querySelector('#app .draft')?.click()); // toucher : apparition passée
  for (let k = 0; k < 3; k++) {
    // les pouvoirs manuels d'abord (pour jouer une fiche plus bas)
    const id = await page.evaluate(() => {
      const free = [...document.querySelectorAll('.pw-card:not(.on)')];
      return (free.find((c) => ['tricheur', 'heraut', 'plombe', 'fortune'].includes(c.dataset.id)) ?? free[0]).dataset.id;
    });
    await tap(page, `.pw-card[data-id="${id}"]`);
  }
  let g = await game(page);
  assert(Object.values(g.draft.colors).sort().join() === '0,1,4', `couleurs préférées 0,1,4 : ${Object.values(g.draft.colors)}`);
  assert(!(await has(page, '[data-act="draft-color"]')), 'dés de l’app : pas de « changer »');
  await tap(page, '[data-act="draft-ok"]');
  assert((await page.textContent('#toast')).includes('de tirer'), 'bulle « À … de tirer »');
  await page.evaluate(() => (window.__dk.fast = true));
  await until(page, () => window.__dk.game.phase === 'playing', null, 20000, 'tirage du bot');
  g = await game(page);
  assert(g.players.every((p) => p.powers?.length === 3), '3 pouvoirs chacun');
  const notes = [];
  // Pouvoirs de la table (menu)
  await tap(page, '[data-act="menu-open"], [data-act="menu"]');
  await tap(page, '[data-act="menu-powers"]');
  assert((await count(page, '.pw-table > li')) === 2 && (await count(page, '.pw-table .pw-item')) === 6, 'pouvoirs de la table');
  await tap(page, '[data-act="close"]');
  // un pouvoir manuel joué depuis sa fiche agit sur le lancer (évènement « power »)
  await until(page, () => window.__dk.game.phase === 'over' || (window.__dk.game.current === 0 && !window.__dk.game.turn.roll), null, 30000, 'tour humain');
  g = await game(page);
  const me = g.players[0];
  const manual = g.phase === 'playing' && me.powers.find((p) => ['tricheur', 'heraut', 'plombe', 'fortune'].includes(p.id));
  if (!manual) notes.push('pas de pouvoir manuel tiré (Tricheur, Héraut, Plombé, Fortune) : fiche non jouée');
  else {
    await act(page, 'rollDice');
    await tap(page, `[data-act="power"][data-id="${manual.id}"], [data-act="game-power"][data-id="${manual.id}"]`);
    const sel = manual.id === 'plombe' ? '[data-act="menu-power-play"][data-v="1"]' : '[data-act="menu-power-play"]';
    if (!(await page.evaluate((s) => !!document.querySelector(s) && !document.querySelector(s).disabled, sel))) {
      notes.push(`${manual.id} : dé pas dans le lancer, fiche non jouable`);
      await tap(page, '[data-act="close"]');
    } else {
      await tap(page, sel);
      g = await game(page);
      assert(g.last?.type === 'power' && g.last.id === manual.id, `pouvoir joué : ${JSON.stringify(g.last)}`);
      if (!(await has(page, '#power-note'))) notes.push('#power-note : PENDING agent C (notify.js) ; pouvoir joué vérifié');
      else {
        await until(page, () => (document.getElementById('power-note')?.textContent ?? '').trim().length > 0, null, 3000, 'note de pouvoir');
        const txt = await page.textContent('#power-note');
        assert(txt.includes(me.name), `note sans le nom du joueur : ${txt}`);
      }
    }
  }
  await clean(ctx, errors, 'S4');
  notes.push(await fortuneCheck());
  return notes;
});

/** Dame Fortune (dés de l'app) : tout le lancer relancé sous la même clé -> un nouveau lancer à l'écran,
 *  faces = état ; un redessin du même état (redimensionnement) ne relance pas. */
async function fortuneCheck() {
  const { ctx, page, errors } = await open();
  await setOpt(page, 'roll', 'app');
  await tap(page, '[data-act="setup-start"]');
  await until(page, () => !!window.Dice3D, null, 10000, 'Dice3D chargé');
  // pouvoir donné au joueur 0 (état seul : dé noir, Dame Fortune)
  await page.evaluate(() => window.__dk.act((s) => ({ ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, powers: [{ id: 'fortune', c: 0 }] } : p)) })));
  await act(page, 'rollDice');
  let f = await facesMatch(page);
  assert(f.ok, `Fortune : premier lancer ${f.got} ≠ ${f.want}`);
  const before = await page.evaluate(() => JSON.stringify(window.Dice3D._test.state().lastRoll));
  const played = await act(page, 'playPower', 'fortune');
  assert(played, 'Dame Fortune jouée');
  const rolled = await page
    .waitForFunction((b) => window.Dice3D._test.state().rolling || JSON.stringify(window.Dice3D._test.state().lastRoll) !== b, before, { timeout: 3000, polling: 30 })
    .then(() => true)
    .catch(() => false);
  assert(rolled, 'Dame Fortune : pas de nouveau lancer à l’écran');
  f = await facesMatch(page);
  assert(f.ok, `Fortune : faces ${f.got} ≠ état ${f.want}`);
  const after = await page.evaluate(() => JSON.stringify(window.Dice3D._test.state().lastRoll));
  await page.setViewportSize({ width: 431, height: 932 });
  await sleep(600);
  const again = await page.evaluate(() => ({ rolling: window.Dice3D._test.state().rolling, last: JSON.stringify(window.Dice3D._test.state().lastRoll) }));
  assert(!again.rolling && again.last === after, 'Dame Fortune : un redessin a relancé les dés');
  await clean(ctx, errors, 'S4 Fortune');
  return 'Dame Fortune : nouveau lancer forcé, faces = état, pas de relance au redimensionnement';
}

def(5, 'Vrais dés : pas de toile, pavé ; garder / relancer / rien ne marque ; menu, abandon ; pouvoirs couleur puis face', ['F2', 'F3', 'F6', 'F9', 'F11', 'F14', 'F15', 'F27'], async () => {
  const { ctx, page, errors } = await open();
  await tap(page, '[data-act="setup-add"]');
  assert((await count(page, '#app .p-row')) === 3, 'joueur ajouté');
  await tap(page, '[data-act="setup-starter"][data-i="2"]');
  await tap(page, '[data-act="setup-remove"][data-i="1"]');
  await tap(page, '[data-act="setup-start"]');
  let g = await game(page);
  assert(g.players.length === 2 && g.current === 1 && g.starter === 1, 'le premier joueur suit le retrait');
  assert(!g.virtual && (await count(page, 'canvas')) === 0, 'vrais dés : aucune toile');
  const KEEP = (v) => `[data-act="keep"][data-v="${v}"]:not([data-c]), [data-act="game-keep"][data-v="${v}"]`;
  assert(await has(page, KEEP(1)), 'pavé des faces');
  await tap(page, KEEP(2));
  g = await game(page);
  assert(g.turn.selection.length === 1 && !(await page.evaluate(() => !document.querySelector('[data-act="reroll"], #btn-roll')?.disabled)), 'un 2 seul ne marque pas');
  await tap(page, '[data-act="unkeep"][data-i="0"], [data-act="game-unkeep"][data-i="0"]');
  await tap(page, KEEP(1));
  await tap(page, '[data-act="reroll"], #btn-roll');
  g = await game(page);
  assert(g.turn.points === 100 && g.turn.diceLeft === 5, 'relance : 100 gardés, 5 dés');
  await tap(page, KEEP(5));
  await tap(page, BANK);
  g = await game(page);
  assert(g.players[1].score === 150 && g.current === 0, 'encaisser 150');
  await tap(page, '[data-act="farkle"], #btn-farkle');
  g = await game(page);
  assert(g.current === 1 && g.log.at(-1).t === 'farkle', 'rien ne marque');
  // Pouvoirs, vrais dés : tirage (changer la couleur), puis couleur -> face
  await tap(page, '[data-act="menu-open"], [data-act="menu"]');
  for (const m of ['menu-resume', 'menu-table', 'menu-history', 'menu-rules', 'menu-quit']) assert(await has(page, `#modal [data-act="${m}"]`), `menu : ${m}`);
  await tap(page, '[data-act="menu-quit"]');
  assert(await has(page, '#modal [data-act="menu-quit-yes"]'), 'abandon : confirmation');
  await tap(page, '[data-act="menu-quit-yes"]');
  await setOpt(page, 'mode', 'powers');
  await tap(page, '[data-act="setup-start"]');
  for (let player = 0; player < 2; player++) {
    await page.evaluate(() => document.querySelector('#app .draft')?.click());
    for (let k = 0; k < 3; k++) {
      const id = await page.evaluate(() => [...document.querySelectorAll('.pw-card:not(.on)')][0].dataset.id);
      await tap(page, `.pw-card[data-id="${id}"]`);
    }
    if (player === 0) {
      const id = await page.evaluate(() => document.querySelector('[data-act="draft-color"]').dataset.id);
      const before = (await game(page)).draft.colors[id];
      await tap(page, `[data-act="draft-color"][data-id="${id}"]`);
      assert((await game(page)).draft.colors[id] !== before, 'changer de dé');
    }
    await tap(page, '[data-act="draft-ok"]');
  }
  g = await game(page);
  assert(g.phase === 'playing' && !g.virtual, 'partie à pouvoirs, vrais dés');
  const cur = g.current;
  const c = g.players[cur].powers[0].c;
  await tap(page, `[data-act="pick"][data-c="${c}"], [data-act="game-pick"][data-c="${c}"]`);
  await tap(page, `[data-act="keep"][data-v="1"][data-c="${c}"], [data-act="game-keep"][data-v="1"][data-c="${c}"]`);
  g = await game(page);
  assert(g.turn.selection.length === 1 && g.turn.selection[0].c === c && g.turn.selection[0].v === 1, 'couleur puis face');
  // détail d'un pouvoir (F15) et sauvetage proposé si l'on en a (F17)
  const pw = g.players[cur].powers[0].id;
  await tap(page, `[data-act="power"][data-id="${pw}"], [data-act="game-power"][data-id="${pw}"]`);
  assert(await has(page, '#modal:not([hidden]) .pw-detail'), 'détail du pouvoir');
  await tap(page, '[data-act="close"]');
  await clean(ctx, errors, 'S5');
  return [];
});

def(6, 'Deux pages à la même table : coup, note de pouvoir, annulation propagés', ['F19', 'F21'], async () => {
  if (!API) pending('API absente (wrangler dev + build requis)');
  const A = await open();
  await setOpt(A.page, 'roll', 'app');
  await tap(A.page, '[data-act="setup-start"]');
  await until(A.page, () => JSON.parse(localStorage.getItem('des-de-taverne.table.v1') || '{}').code, null, 5000, 'table ouverte');
  const code = await A.page.evaluate(() => JSON.parse(localStorage.getItem('des-de-taverne.table.v1')).code);
  const B = await open({}, `/?t=${code}&test=1`);
  const id = (await game(A.page)).id;
  await until(B.page, (id) => window.__dk.game?.id === id, id, 10000, 'B reçoit la partie');
  await tap(A.page, ROLL);
  const roll = JSON.stringify((await game(A.page)).turn.roll);
  await until(B.page, (r) => JSON.stringify(window.__dk.game?.turn.roll) === r, roll, 10000, 'B reçoit le lancer');
  await tap(A.page, '[data-act="undo"], #btn-undo');
  await until(B.page, () => !window.__dk.game?.turn.roll, null, 10000, 'B reçoit l’annulation');
  const notes = [];
  if (!(await has(B.page, '#power-note'))) notes.push('note de pouvoir sur B : PENDING agent C');
  await clean(B.ctx, B.errors, 'S6 B');
  await clean(A.ctx, A.errors, 'S6 A');
  return notes;
});

/** Sans API : cache des profils semé (format de profiles.js) -> écarts sur l'écran de fin, trophées au classement et aux puces. */
async function profilesDisplay() {
  const old = JSON.parse(fs.readFileSync(FIXTURES, 'utf8'));
  const over = structuredClone(old.over);
  over.game.players[0].pid = 'p-ana';
  const id = over.game.id;
  const seed = {
    'des-de-taverne.partie.v1': over,
    'des-de-taverne.profils.v1': {
      rev: 7,
      at: Date.now(),
      profiles: [
        { id: 'p-ana', name: 'Ana', crest: 1, trophies: 316, games: 1, wins: 1 },
        { id: 'p-bert', name: 'Bert', crest: 2, trophies: 284, games: 1, wins: 0 },
        { id: 'p-cid', name: 'Cid', crest: 3, trophies: 300, games: 0, wins: 0 },
      ],
      results: { [id]: { rated: true, deltas: [{ pid: 'p-ana', name: 'Ana', before: 300, after: 316, delta: 16 }, { pid: 'p-bert', name: 'Bert', before: 300, after: 284, delta: -16 }] } },
    },
    'des-de-taverne.migre.v1': { roster: true },
    // partie finie déjà enregistrée sur l'appareil, sans écarts (ils arrivent avec le résultat)
    'des-de-taverne.historique.v1': [
      { id, at: 1, endedAt: 2, target: over.game.target, diceCount: 6, rounds: over.game.round, mode: 'classic', winners: over.game.winners, players: over.game.players.map((p) => ({ name: p.name, score: p.score, turns: p.turns, bestTurn: p.bestTurn, farkles: p.farkles })) },
    ],
  };
  const init = {
    fn: (seed) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v));
    },
    arg: seed,
  };
  const { ctx, page, errors } = await open({}, '/?test=1', init, { noApi: true });
  await until(page, () => document.querySelectorAll('#app .rk-delta').length === 2, null, 5000, 'écarts sur l’écran de fin');
  const deltas = await page.evaluate(() => [...document.querySelectorAll('#app .rk-delta')].map((e) => e.textContent.trim()));
  assert(deltas.includes('+16') && deltas.includes('−16'), `écarts affichés : ${deltas}`);
  const past = await page.evaluate((id) => JSON.parse(localStorage.getItem('des-de-taverne.historique.v1')).find((g) => g.id === id), id);
  assert(past?.deltas?.length === 2, 'écarts gardés dans l’historique');
  await page.evaluate(() => document.querySelector('#tabs [data-tab="classement"], [data-act="setup-history"]')?.click());
  if (!(await has(page, '.pane-classement'))) await tap(page, '[data-act="over-new"]');
  if (!(await has(page, '.pane-classement'))) await tap(page, '[data-act="setup-history"]');
  await tap(page, '[data-act="rank-tab"][data-tab="trophees"]');
  const rows = await page.evaluate(() => [...document.querySelectorAll('.troph-row')].map((r) => r.querySelector('.tr-name').textContent + ' ' + r.querySelector('.tr-troph').textContent.trim()));
  assert(rows[0] === 'Ana 316' && rows.length === 3, `classement : ${rows}`);
  await tap(page, '[data-act="rank-tab"][data-tab="parties"]');
  assert((await count(page, '.pg-delta')) === 2, 'écarts dans les parties passées');
  await tap(page, '[data-act="close"]');
  if ((await page.evaluate(() => document.body.dataset.screen)) !== 'setup') await tap(page, '[data-act="over-new"]');
  const troph = await page.evaluate(() => [...document.querySelectorAll('#app .p-row .p-troph')].map((e) => e.textContent.trim()));
  assert(troph[0] === '316' && troph[1] === '284', `trophées des lignes : ${troph}`);
  assert((await page.textContent('.setup-chips')).includes('Cid'), 'puce d’un profil partagé');
  // pid résolu par le nom au lancement ; nom laissé vide : invité
  await setName(page, 1, '');
  await tap(page, '[data-act="setup-start"]');
  const g = await game(page);
  assert(g.players[0].pid === 'p-ana' && g.players[1].guest === true && !g.players[1].pid, `identités : ${JSON.stringify(g.players.map((p) => [p.pid, p.guest]))}`);
  await clean(ctx, errors, 'S7 affichage');
}

def(7, 'Profils : résultat envoyé une fois depuis deux pages ; écarts affichés ; humain + bot sans effet', ['F10', 'F22'], async () => {
  await profilesDisplay();
  if (!API) return ['affichage des écarts, classement, puces et pid / invité vérifiés sur cache semé ; envoi au serveur : PENDING API (wrangler dev + build)'];
  const tag = Math.random().toString(36).slice(2, 6);
  const A = await open();
  await setName(A.page, 0, `Ana${tag}`);
  await setName(A.page, 1, `Bert${tag}`);
  await setOpt(A.page, 'roll', 'app');
  await setOpt(A.page, 'target', 1500);
  await tap(A.page, '[data-act="setup-start"]');
  await until(A.page, () => JSON.parse(localStorage.getItem('des-de-taverne.table.v1') || '{}').code, null, 5000, 'table');
  const code = await A.page.evaluate(() => JSON.parse(localStorage.getItem('des-de-taverne.table.v1')).code);
  const B = await open({}, `/?t=${code}&test=1`);
  await until(B.page, () => !!window.__dk.game, null, 10000, 'B suit la partie');
  await playToEnd(A.page);
  await until(B.page, () => window.__dk.game?.phase === 'over', null, 10000, 'B voit la fin');
  const flush = (p) =>
    p.evaluate(async () => {
      const P = await import('/js/profiles.js');
      await P.flush({ force: true });
      return P.resultFor(window.__dk.game.id);
    });
  const ra = await flush(A.page);
  const rb = await flush(B.page);
  assert(ra?.rated && ra.deltas?.length === 2, 'résultat classé, 2 écarts');
  assert(rb?.duplicate === true && JSON.stringify(rb.deltas) === JSON.stringify(ra.deltas), 'second envoi : duplicate, mêmes écarts');
  await until(A.page, () => document.querySelectorAll('.rk-delta').length === 2, null, 5000, 'écarts sur l’écran de fin');
  await clean(B.ctx, B.errors, 'S7 B');
  // humain + bot : trophées inchangés
  const before = await A.page.evaluate(async (n) => (await import('/js/profiles.js')).byName(n)?.trophies, `Ana${tag}`);
  await tap(A.page, '[data-act="over-new"]');
  await A.page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('des-de-taverne.reglages.v1'));
    return s;
  });
  await tap(A.page, '[data-act="setup-add-bot"]'); // 2 joueurs minimum : le bot d'abord, puis on retire Bert
  await tap(A.page, '[data-act="setup-remove"][data-i="1"]');
  await tap(A.page, '[data-act="setup-start"]');
  await A.page.evaluate(() => (window.__dk.fast = true));
  await playToEnd(A.page);
  const r2 = await flush(A.page);
  assert(r2 && r2.rated === false, 'humain + bot : non classé');
  const after = await A.page.evaluate(async (n) => {
    const P = await import('/js/profiles.js');
    await P.refresh();
    return P.byName(n)?.trophies;
  }, `Ana${tag}`);
  assert(after === before, `trophées changés : ${before} -> ${after}`);
  await clean(A.ctx, A.errors, 'S7 A');
  return [];
});

def(8, 'Hors ligne : après installation du service worker, recharger et jouer ; file d’envoi', ['F24', 'F25'], async () => {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(BASE + '/?test=1');
  await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 20000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 });
  await page.waitForFunction(() => window.__dk);
  await sleep(500); // le pré-cache se termine
  // chemin absent : le serveur répond index.html (200) ; le service worker ne doit pas le garder sous ce nom
  const leaked = await page.evaluate(async () => {
    const urls = ['/img/v2/absent-pour-test.webp', '/js/absent-pour-test.js', '/css/absent-pour-test.css'];
    const types = [];
    for (const u of urls) types.push(await fetch(u).then((r) => r.headers.get('content-type')).catch(() => 'erreur'));
    await new Promise((r) => setTimeout(r, 300));
    const name = (await caches.keys()).find((k) => k.startsWith('des-de-taverne'));
    const c = await caches.open(name);
    const kept = [];
    for (const u of urls) if (await c.match(u, { ignoreSearch: true })) kept.push(u);
    const html = (await c.match('index.html')) || (await c.match('./'));
    return { kept, types, html: !!html };
  });
  assert(!leaked.kept.length, `HTML gardé en cache sous un nom de fichier : ${leaked.kept} (${leaked.types})`);
  assert(leaked.html, 'index.html en cache');
  await ctx.setOffline(true);
  page.__offline = true;
  await page.reload();
  await page.waitForFunction(() => window.__dk && document.body.dataset.screen === 'setup', null, { timeout: 15000 });
  await setOpt(page, 'roll', 'app');
  await setOpt(page, 'target', 1500);
  await tap(page, '[data-act="setup-start"]');
  assert((await game(page))?.virtual, 'partie lancée hors ligne');
  const notes = [];
  // fin de partie hors ligne : un résultat en file (deux humains nommés)
  await playToEnd(page);
  const pend = await page.evaluate(async () => (await import('/js/profiles.js')).pending());
  assert(pend >= 1, `file d’envoi hors ligne : ${pend}`);
  if (!API) notes.push('retour en ligne puis file vide : PENDING API (wrangler dev)');
  else {
    await ctx.setOffline(false);
    page.__offline = false;
    const left = await page.evaluate(async () => {
      const P = await import('/js/profiles.js');
      await P.flush({ force: true });
      return P.pending();
    });
    assert(left === 0, `file non vidée en ligne : ${left}`);
  }
  await ctx.close();
  assert(!errors.length, errors.join('\n'));
  return notes;
});

def(9, 'Migration : anciennes clés semées avant chargement ; la partie reprend, l’historique s’affiche, les habitués partent une fois', ['F5', 'F22', 'F25'], async () => {
  const old = JSON.parse(fs.readFileSync(FIXTURES, 'utf8'));
  const seed = {
    'des-de-taverne.partie.v1': old.classicReal,
    'des-de-taverne.reglages.v1': { names: ['Ana', 'Bert'], bots: [null, null], starter: 0, target: 2000, diceCount: 6, mode: 'classic', roll: 'real' },
    'des-de-taverne.historique.v1': [
      { id: 'old-1', at: 1, endedAt: 2, target: 1500, diceCount: 6, rounds: 4, mode: 'classic', winners: [0], players: [{ name: 'Ana', score: 1600, turns: 4, bestTurn: 700, farkles: 1 }, { name: 'Bert', score: 900, turns: 4, bestTurn: 400, farkles: 2 }] },
    ],
    'des-de-taverne.joueurs.v1': ['Ana', 'Bert', 'Cid'],
    'des-de-taverne.table.v1': { clientId: 'TESTCLIENT', code: null, rev: null, queue: [] },
  };
  const init = {
    fn: (seed) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v));
    },
    arg: seed,
  };
  const { ctx, page, errors } = await open({}, '/?test=1', init);
  const g = await game(page);
  assert(g?.id === old.classicReal.game.id && g.turn.points === old.classicReal.game.turn.points, 'partie reprise');
  assert((await page.evaluate(() => document.body.dataset.screen)) === 'game', 'écran de jeu');
  // historique : panneau Classement, onglet Parties
  await page.evaluate(() => document.querySelector('[data-act="history"], #tabs [data-tab="classement"]')?.click());
  await tap(page, '[data-act="rank-tab"][data-tab="parties"]');
  assert((await page.textContent('.past')).includes('Ana'), 'partie passée affichée');
  await tap(page, '[data-act="rank-tab"][data-tab="habitues"]');
  assert((await count(page, '.rs-row')) === 3, 'habitués affichés');
  await tap(page, '[data-act="close"]');
  // habitués postés une fois : drapeau posé, un seul envoi « ensure » (ou déjà parti si l'API répond)
  await until(page, () => JSON.parse(localStorage.getItem('des-de-taverne.migre.v1') || 'null')?.roster === true, null, 5000, 'drapeau de migration');
  const outbox = () => page.evaluate(() => (JSON.parse(localStorage.getItem('des-de-taverne.envois.v1') || '[]') || []).filter((x) => x.op === 'ensure'));
  const ob1 = await outbox();
  await page.reload();
  await page.waitForFunction(() => window.__dk?.game);
  await sleep(300);
  const ob2 = await outbox();
  const notes = [];
  if (API) {
    assert(ob2.length === 0, 'habitués envoyés');
    const names = await page.evaluate(async () => (await (await fetch('/api/profiles')).json()).profiles.map((p) => p.name));
    assert(['Ana', 'Bert', 'Cid'].every((n) => names.includes(n)), 'profils créés');
  } else {
    assert(ob1.length === 1 && ob1[0].names.join() === 'Ana,Bert,Cid', `un envoi en file : ${JSON.stringify(ob1)}`);
    assert(ob2.length === 1, 'pas de second envoi au rechargement');
    notes.push('création côté serveur : PENDING API ; mise en file unique vérifiée');
  }
  await clean(ctx, errors, 'S9');
  return notes;
});

def(10, 'Lancer en maintenant : appui, glisser, relâcher -> lancer = état ; Échap annule', ['F7', 'F20'], async () => {
  const { ctx, page, errors } = await open();
  const ready = (await shell(page)) && (await page.evaluate(() => !!document.querySelector('#dice-layer')));
  if (!ready) {
    await ctx.close();
    pending('coquille V2 et écran de jeu (agent D) et Dice3D (agent C) requis');
  }
  await setOpt(page, 'roll', 'app');
  await tap(page, '[data-act="setup-start"]');
  await until(page, () => !!window.Dice3D, null, 10000, 'Dice3D chargé');
  const notesS10 = [];
  const box = await page.locator('#btn-roll').boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  // Échap pendant la prise : aucun lancer
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y - 30, { steps: 4 });
  await sleep(300);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  assert(!(await game(page)).turn.roll, 'Échap : pas de lancer');
  // prise, glisser vers le haut, relâcher
  await page.mouse.move(x, y);
  await page.mouse.down();
  await sleep(260);
  const p1 = { x: x + 10, y: y - 60 };
  await page.mouse.move(p1.x, p1.y, { steps: 6 });
  await sleep(250);
  // dés en main, visibles, sous le pointeur (coordonnées du calque #dice-layer)
  const held = await page.evaluate(({ px, py }) => {
    const h = window.Dice3D._test?.hand?.();
    const L = document.getElementById('dice-layer').getBoundingClientRect();
    const st = window.Dice3D._test.state();
    if (!h) return null;
    return { n: h.n, visible: h.visible, gap: Math.hypot(h.anchor[0] - (px - L.left), h.anchor[1] - (py - L.top)), die: st.diePx, want: window.__dk.game.diceCount };
  }, { px: p1.x, py: p1.y });
  assert(held && held.n === held.want, `dés en main : ${JSON.stringify(held)}`);
  assert(held.visible.length === held.n && held.visible.every(Boolean), `dés en main visibles : ${held.visible}`);
  assert(held.gap <= held.die, `main sous le pointeur : écart ${held.gap.toFixed(1)} px > un dé (${held.die.toFixed(1)} px)`);
  // glissé vers le haut et la gauche, puis lâcher
  const p2 = { x: x - 60, y: y - 260 };
  await page.mouse.move(p2.x, p2.y, { steps: 6 });
  await page.mouse.up();
  await until(page, () => !!window.__dk.game.turn.roll, null, 3000, 'lancer après relâchement');
  const thrown = await page.evaluate(() => window.Dice3D._test.lastThrow?.());
  assert(thrown && thrown.given, `vitesse du geste transmise : ${JSON.stringify(thrown && { given: thrown.given, velocity: thrown.velocity })}`);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const cos = (thrown.shownDir[0] * dx + thrown.shownDir[1] * dy) / Math.hypot(dx, dy) / Math.hypot(...thrown.shownDir);
  assert(cos > 0.8, `départ affiché dans le sens du glissé : cos ${cos.toFixed(3)}`);
  const f = await facesMatch(page);
  assert(f.ok, `faces ${f.got} ≠ état ${f.want}`);
  const after = await page.evaluate(() => {
    const st = window.Dice3D._test.state();
    const dice = window.Dice3D._test.dice();
    return { rolling: st.rolling, inZone: st.inZonePx, count: st.count, want: window.__dk.game.turn.roll.length, shown: dice.filter((d) => d.onCanvas && d.opacity > 0.9 && !d.held).length };
  });
  assert(!after.rolling && after.count === after.want && after.shown === after.want, `dés posés et visibles après le lancer : ${JSON.stringify(after)}`);
  assert(after.inZone, 'dés dans la zone de jeu après le lancer');
  notesS10.push(`main : ${held.n} dés, écart au pointeur ${held.gap.toFixed(1)} px ; départ cos ${cos.toFixed(3)} ; ${after.shown} dés visibles dans la zone`);
  await clean(ctx, errors, 'S10');
  return notesS10;
});

/* ------------------------------------------------------------------ */
/* Couverture F1–F28 (scénarios ici ; tests unitaires dans tests/)     */
/* ------------------------------------------------------------------ */

const UNIT = {
  F1: 'game.test (création, noms)',
  F4: 'game.test (validations)',
  F7: 'virtual.test',
  F8: 'rules.test',
  F9: 'game.test, virtual.test',
  F10: 'game.test (fin, égalités, classement)',
  F11: 'game.test (revanche), game.test (pid gardés)',
  F12: 'bot.test',
  F13: 'powers.test',
  F14: 'powers.test (tirage, couleurs 0/1/4)',
  F15: 'powers.test',
  F16: 'powers.test, virtual.test',
  F17: 'powers.test',
  F18: 'powers.test',
  F25: 'compat.test (états v1)',
};
const MANUAL = {
  F20: 'animations : jugées à l’œil par Romain (headless : rAF limité)',
  F24: 'mise à jour sur controllerchange : non simulée',
  F26: 'wake lock, vibration, plein écran, clavier iOS : non simulables headless (Entrée / Échap couverts en S1)',
};

(async () => {
  try {
    const r = await fetch(`${BASE}/api/health`);
    API = r.ok && (await r.json()).ok === true;
  } catch {
    API = false;
  }
  browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const results = [];
  for (const s of S) {
    if (ONLY.length && !ONLY.includes(s.n)) continue;
    const t0 = Date.now();
    try {
      const notes = (await s.fn()) || [];
      results.push({ ...s, status: notes.some((n) => /PENDING/.test(n)) ? 'PASS (partiel)' : 'PASS', notes });
    } catch (e) {
      results.push({ ...s, status: e instanceof Pending ? 'PENDING' : 'FAIL', notes: [process.env.STACK ? e.stack : e.message] });
    }
    const r = results.at(-1);
    console.log(`${r.status.padEnd(14)} S${s.n} ${s.title} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    for (const n of r.notes) console.log(`               - ${n}`);
  }
  await browser.close();
  console.log(`\nAPI ${API ? 'présente' : 'absente'} · ${BASE}`);
  console.log('\nCouverture :');
  for (let i = 1; i <= 28; i++) {
    const f = `F${i}`;
    const by = results.filter((r) => r.status.startsWith('PASS') && r.covers.includes(f)).map((r) => `S${r.n}`);
    const parts = [by.length ? by.join(', ') : null, UNIT[f], MANUAL[f]].filter(Boolean);
    console.log(`  ${f.padEnd(4)} ${parts.join(' · ') || '— non couvert'}`);
  }
  process.exit(results.some((r) => r.status === 'FAIL') ? 1 : 0);
})();

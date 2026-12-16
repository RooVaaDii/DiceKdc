#!/usr/bin/env node
/*
 * Contrôle headless des dés (js/dice-view.js, js/dice2d.js, js/notify.js) sur une page d'essai
 * servie en mémoire (page.route), le reste (js/, css/, img/) venant du serveur donné.
 *
 *   NODE_PATH=…/node_modules PW_CHROME=…/chrome-headless-shell node tools/check/dice.cjs http://127.0.0.1:8791
 *
 * WebGL logiciel (SwiftShader), comme v2/dice3d/tests/headless-check.js. Aucune fenêtre, aucune capture.
 * Vérifie : faces Dice3D = valeurs après sync ; matières appliquées (Dice3D._test.looks) ; changement
 * d'un seul dé (dé 2D posé à sa place) ; pose directe sans animation ; where(c) ; flash ; mode 'off'
 * sans canvas ; repli 2D sans Dice3D ; bascule 2D à chaud (contexte perdu, lancer refusé) ; dés en main
 * si le bundle expose grab ; file de notes de pouvoirs (nom du pouvoir et du joueur).
 */
'use strict';
const { chromium } = require('playwright-core');

const BASE = (process.argv[2] || 'http://127.0.0.1:8791').replace(/\/$/, '');
const EXE = process.env.PW_CHROME || '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const FIXTURE = `${BASE}/__dice-fixture.html`;

const HTML = `<!DOCTYPE html>
<html lang="fr" data-layout="wide"><head><meta charset="utf-8">
<link rel="stylesheet" href="css/dice.css"><link rel="stylesheet" href="css/anim.css"><link rel="stylesheet" href="css/notify.css">
<style>
  html, body { margin: 0; background: #1b100a; }
  #stage { position: relative; width: 1000px; height: 600px; }
  #app { position: absolute; inset: 0; }
  .mat { position: absolute; left: 200px; top: 140px; width: 600px; height: 340px; background: #4a0f12; }
  .slot { position: absolute; left: 20px; top: 20px; --die: 40px; }
</style></head>
<body>
  <div id="stage"><div id="app"><div class="mat" data-dice-zone></div><span class="slot">__SLOT__</span></div><div id="dice-layer" aria-hidden="true"></div></div>
  <div id="power-note" aria-live="polite"></div><div id="fx" aria-hidden="true"></div>
  <script type="module">
    import * as DV from './js/dice-view.js';
    import { showPowerNotes, clearPowerNotes } from './js/notify.js';
    import { powerEventsOf } from './js/power-events.js';
    import { stylesFor } from './js/dice-styles.js';
    import { dieHtml } from './js/dice2d.js';
    import * as G from './js/game.js';
    import * as FX from './js/fx.js';
    import * as UI from './js/anim.js';
    window.FX = FX; window.UI = UI;
    window.DV = DV; window.showPowerNotes = showPowerNotes; window.clearPowerNotes = clearPowerNotes;
    window.powerEventsOf = powerEventsOf; window.stylesFor = stylesFor; window.G = G;
    document.querySelector('.slot').innerHTML = dieHtml(5, 'amber', 'in-slot', { c: 4 });
    window.clicks = [];
    DV.init({ layer: document.getElementById('dice-layer'), onDieClick: (c) => window.clicks.push(c) });
    window.zone = document.querySelector('[data-dice-zone]');
    window.view = (key, vals, extra = {}) => ({
      key, zoneEl: window.zone, interactive: true, invalid: false, from: 'bottom', animate: true,
      dice: vals.map((v, c) => ({ c, v, style: extra.styles ? extra.styles[c] : 'bone', selected: !!(extra.sel || []).includes(c) })),
      ...extra,
    });
    window.fixtureReady = true;
  </script>
</body></html>`;

const results = [];
let failed = 0;
function check(name, ok, detail = '') {
  results.push({ name, ok });
  if (!ok) failed++;
  console.log(`${ok ? 'OK ' : 'KO '} ${name}${detail ? ` — ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openPage(browser, { blockBundle = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 620 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    // le bundle volontairement bloqué (repli 2D) produit une erreur de chargement attendue
    if (blockBundle && /dice3d\.bundle\.js/.test(m.location()?.url ?? '')) return;
    errors.push(`console: ${m.text()} (${m.location()?.url ?? ''})`);
  });
  await page.route(FIXTURE, (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: HTML.replace('__SLOT__', '') }));
  if (blockBundle) await page.route('**/js/vendor/dice3d.bundle.js', (route) => route.abort());
  await page.goto(FIXTURE);
  await page.waitForFunction(() => window.fixtureReady === true, null, { timeout: 15000 });
  return { ctx, page, errors };
}

async function waitMode(page, want, ms = 20000) {
  try {
    await page.waitForFunction((w) => window.DV._state().mode === w, want, { timeout: ms });
    return true;
  } catch {
    return false;
  }
}
async function settle3d(page) {
  // termine le lancer en cours puis attend la fin (busyUntil) et l'immobilité
  await page.evaluate(() => {
    try { window.Dice3D._test.skip(); } catch {}
  });
  await page.waitForFunction(() => window.DV.busyUntil() <= Date.now() && !window.Dice3D._test.state().rolling, null, { timeout: 15000 });
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ARGS });
  try {
    /* ---------------- 3D ---------------- */
    {
      const { ctx, page, errors } = await openPage(browser);
      const vals = [1, 5, 2, 3, 4, 6];
      const styles = ['obsidian', 'marble', 'bone', 'bone', 'amber', 'bone'];
      await page.evaluate(([v, s]) => window.DV.sync(window.view('k1', v, { styles: s })), [vals, styles]);
      const is3d = await waitMode(page, '3d');
      const gl = await page.evaluate(() => {
        const c = document.querySelector('#dice-layer canvas');
        const g = c && c.getContext('webgl2');
        return { canvas: !!c, gl: !!g && !g.isContextLost(), supported: !!window.Dice3D?.isSupported?.() };
      });
      check('3D : bundle chargé, WebGL 2, mode 3d', is3d && gl.canvas && gl.gl, JSON.stringify(gl));
      if (is3d) {
        await settle3d(page);
        const faces = await page.evaluate(() => window.Dice3D._test.faces());
        check('3D : sync → faces affichées = valeurs', same(faces, vals), `faces ${faces} / demandé ${vals}`);
        await page.waitForFunction(() => window.Dice3D._test.stylesReady(), null, { timeout: 15000 }).catch(() => {});
        const looks = await page.evaluate(() => window.Dice3D._test.looks());
        const okLooks = looks.length === 6 && looks.every((l, i) => l.style === styles[i] && l.look === styles[i] && l.texValue === vals[i]);
        check('3D : matières appliquées (looks : style, habillage, face texturée)', okLooks, JSON.stringify(looks.map((l) => `${l.style}/${l.look}/${l.texValue}`)));

        // where(c) : centre dans la zone de jeu, px client
        const w = await page.evaluate(() => {
          const z = window.zone.getBoundingClientRect();
          return [0, 1, 2, 3, 4, 5].map((c) => {
            const p = window.DV.where(c);
            return p && p.x >= z.left && p.x <= z.right && p.y >= z.top && p.y <= z.bottom && p.size > 10;
          });
        });
        check('3D : where(c) dans la zone pour les 6 dés', w.every(Boolean), JSON.stringify(w));

        // sélection : le dé choisi se soulève (setSelected)
        await page.evaluate(([v, s]) => window.DV.sync(window.view('k1', v, { styles: s, sel: [0] })), [vals, styles]);
        await sleep(400);
        const pose = await page.evaluate(() => (typeof window.Dice3D._test.pose === 'function' ? window.Dice3D._test.pose(0) : null));
        check('3D : sélection transmise (pose du dé 0 soulevée)', !!pose && JSON.stringify(pose).length > 2, JSON.stringify(pose)?.slice(0, 160));

        // un seul dé change (Tricheur) : il quitte la 3D, un dé 2D culbute à sa place
        const v2 = vals.slice();
        v2[2] = 6;
        const before = await page.evaluate(() => window.DV.where(2));
        await page.evaluate(([v, s]) => window.DV.sync(window.view('k1', v, { styles: s, sel: [0] })), [v2, styles]);
        await sleep(450);
        const one = await page.evaluate(() => ({
          st: window.DV._state(),
          faces: window.Dice3D._test.faces(),
          flat: document.querySelector('#dice-layer > .die2d.flat')?.dataset.face,
          w: window.DV.where(2),
        }));
        check(
          'Reface d’un seul dé : retiré de la 3D, dé 2D à sa place sur la nouvelle face',
          one.st.flats.includes(2) && !one.st.onTable.some(([c]) => c === 2) && one.faces.length === 5 && one.flat === '6' && Math.hypot(one.w.x - before.x, one.w.y - before.y) < 3,
          `flats ${one.st.flats} · faces 3D ${one.faces} · face 2D ${one.flat}`
        );
        const others = await page.evaluate(() => window.Dice3D._test.faces());
        check('Reface : les autres dés ne bougent pas', same(others, [1, 5, 3, 4, 6]), `${others}`);

        // flash : anneau sur un dé de la table, pulsation d'un dé gardé (emplacements)
        const fl = await page.evaluate(() => {
          window.DV.flash(1);
          window.DV.flash(4); // sur la table aussi
          const ring = document.querySelectorAll('#dice-layer .die-flash').length;
          return ring;
        });
        check('flash(c) : anneau posé sur le dé', fl === 2, `${fl} anneau(x)`);

        // pose directe (annuler) : pas d'animation, faces exactes tout de suite
        const v3 = [6, 6, 2];
        const inst = await page.evaluate(async (v) => {
          window.DV.sync({ ...window.view('k2', v), animate: false });
          await new Promise((r) => setTimeout(r, 30));
          return { faces: window.Dice3D._test.faces(), rolling: window.Dice3D._test.state().rolling, busy: window.DV.busyUntil() <= Date.now(), flats: window.DV._state().flats };
        }, v3);
        check('Pose directe (animate:false) : immobile, faces = valeurs, dés 2D retirés', same(inst.faces, v3) && !inst.rolling && inst.busy && inst.flats.length === 0, JSON.stringify(inst));

        // where() d'un dé retiré par le lancer suivant : dernière position connue
        const kept = await page.evaluate(() => {
          const p0 = window.DV.where(0);
          window.DV.sync({ ...window.view('k3', [3, 3]), animate: false });
          const p1 = window.DV.where(2); // plus sur la table : dernière position
          return { p0, p1 };
        });
        check('where(c) d’un dé retiré : dernière position connue', !!kept.p1 && kept.p1.size > 0, JSON.stringify(kept.p1));

        // Dame Fortune : plusieurs dés changent sous la même clé → nouveau lancer
        await page.evaluate(() => window.DV.sync(window.view('k4', [2, 2, 3, 4])));
        await settle3d(page);
        await page.evaluate(() => window.DV.sync(window.view('k4', [5, 1, 3, 6])));
        await settle3d(page);
        const fort = await page.evaluate(() => window.Dice3D._test.faces());
        check('Plusieurs dés changés (Dame Fortune) : relancés, faces = valeurs', same(fort, [5, 1, 3, 6]), `${fort}`);

        // clic sur un dé 3D → onDieClick(c)
        const tf = await page.evaluate(() => (typeof window.Dice3D._test.topFace === 'function' ? window.Dice3D._test.topFace(1) : null));
        if (tf && tf.center) {
          const L = await page.evaluate(() => {
            const r = document.getElementById('dice-layer').getBoundingClientRect();
            return { x: r.left, y: r.top };
          });
          await page.mouse.click(L.x + tf.center[0], L.y + tf.center[1]);
          const clicks = await page.evaluate(() => window.clicks.slice());
          check('Clic sur un dé 3D → onDieClick(couleur)', clicks.includes(1), JSON.stringify(clicks));
        } else check('Clic sur un dé 3D → onDieClick(couleur)', false, `topFace indisponible : ${JSON.stringify(tf)}`);

        // dés en main (si le bundle expose l'API)
        const hasHand = await page.evaluate(() => typeof window.Dice3D.grab === 'function');
        if (hasHand) {
          const z = await page.evaluate(() => {
            const r = window.zone.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.bottom - 30, top: r.top, bottom: r.bottom };
          });
          const g = await page.evaluate((p) => ({ ok: window.DV.grab({ count: 4, styles: ['obsidian', 'bone', 'bone', 'amber'], x: p.x, y: p.y }), holding: window.DV.holding() }), z);
          await sleep(80);
          const h0 = await page.evaluate(() => window.Dice3D._test.hand());
          for (let i = 1; i <= 8; i++) {
            await page.evaluate(([p, k]) => window.DV.moveHand(p.x - k * 10, p.y - k * 14), [z, i]);
            await sleep(16);
          }
          // la main est lissée image par image : en WebGL logiciel les images sont rares, on en attend quelques-unes
          await page
            .waitForFunction((f0) => (window.Dice3D._test.hand()?.frames ?? 0) >= f0 + 6, h0?.frames ?? 0, { timeout: 4000, polling: 50 })
            .catch(() => {});
          await sleep(100);
          const h = await page.evaluate(() => window.Dice3D._test.hand());
          const mean = (pts) => pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]);
          const m0 = h0 ? mean(h0.screen) : [0, 0];
          const m1 = h ? mean(h.screen) : [0, 0];
          check('Dés en main : la main suit le pointeur (vers le haut et la gauche)', !!h0 && !!h && m1[1] < m0[1] - 20 && m1[0] < m0[0] - 10, `centre ${m0.map(Math.round)} → ${m1.map(Math.round)} · ancre ${h0?.anchor?.map(Math.round)} → ${h?.anchor?.map(Math.round)} · pointeur ${h?.pointer?.map(Math.round)} · images ${h0?.frames}→${h?.frames}`);
          // un rendu de l'app pendant la main (act → render → sync) ne doit pas lancer
          await page.evaluate(() => window.DV.sync(window.view('k5', [1, 1, 5, 2])));
          const stillHolding = await page.evaluate(() => window.DV.holding());
          const rel = page.evaluate(() => window.DV.release(window.view('k5', [1, 1, 5, 2]), { vx: 0, vy: -900 }).then(() => true, () => false));
          await sleep(200);
          await settle3d(page);
          await rel;
          const fh = await page.evaluate(() => ({ faces: window.Dice3D._test.faces(), lt: typeof window.Dice3D._test.lastThrow === 'function' ? window.Dice3D._test.lastThrow() : null, s: window.Dice3D._test.state() }));
          check('Dés en main : grab, la main suit, sync pendant la main sans lancer', g.ok && g.holding && !!h && h.n === 4 && stillHolding, `grab ${g.ok} · main ${h ? `n=${h.n}, visibles ${JSON.stringify(h.visible)}` : 'null'} · tenue après sync ${stillHolding}`);
          check('Dés en main : après le lâcher, dés posés dans la zone, départ dans le sens du geste', fh.s.inZonePx !== false && (fh.lt?.shownCos ?? fh.lt?.cos ?? 0) > 0.8, `inZonePx ${fh.s.inZonePx} · shownCos ${fh.lt?.shownCos}`);
          check('Dés en main : release → faces = valeurs', same(fh.faces, [1, 1, 5, 2]), `faces ${fh.faces} · lastThrow ${JSON.stringify(fh.lt)?.slice(0, 200)}`);
          // annulation
          const cg = await page.evaluate(() => {
            const ok = window.DV.grab({ count: 2, x: 500, y: 400 });
            window.DV.cancelGrab();
            return { ok, holding: window.DV.holding(), faces: window.Dice3D._test.faces() };
          });
          check('Dés en main : cancelGrab repose la table', cg.ok && !cg.holding && same(cg.faces, [1, 1, 5, 2]), JSON.stringify(cg));
        } else check('Dés en main : API grab absente du bundle (non vérifié)', true, 'bundle sans grab');

        // mode off : plus de canvas
        const off = await page.evaluate(() => {
          window.DV.sync(null);
          return { mode: window.DV.mode, canvas: !!document.querySelector('#dice-layer canvas'), dice: document.querySelectorAll('#dice-layer .die2d').length };
        });
        check('sync(null) → mode off, aucun canvas, aucun dé', off.mode === 'off' && !off.canvas && off.dice === 0, JSON.stringify(off));
      }
      check('3D : aucune erreur console', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }

    /* ---------------- bascule à chaud : contexte perdu ---------------- */
    {
      const { ctx, page, errors } = await openPage(browser);
      await page.evaluate(() => window.DV.sync(window.view('a', [4, 2, 6])));
      if (await waitMode(page, '3d')) {
        await settle3d(page);
        await page.evaluate(() => {
          const g = document.querySelector('#dice-layer canvas').getContext('webgl2');
          g.getExtension('WEBGL_lose_context').loseContext();
        });
        const ok = await waitMode(page, '2d', 5000);
        await sleep(100);
        const s = await page.evaluate(() => window.DV._state());
        check('Contexte WebGL perdu → bascule 2D à chaud, mêmes faces', ok && !s.canvas && same(s.dice2d, [4, 2, 6]), JSON.stringify(s));
      } else check('Contexte WebGL perdu → bascule 2D', false, 'pas de 3D');
      check('Contexte perdu : aucune erreur console', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }

    /* ---------------- bascule à chaud : lancer refusé ---------------- */
    {
      const { ctx, page, errors } = await openPage(browser);
      await page.evaluate(() => window.DV.sync(window.view('a', [1, 2])));
      if (await waitMode(page, '3d')) {
        await settle3d(page);
        await page.evaluate(() => {
          window.Dice3D.roll = () => Promise.reject(new Error('refus simulé'));
          window.DV.sync(window.view('b', [3, 4, 5]));
        });
        const ok = await waitMode(page, '2d', 5000);
        await sleep(900);
        const s = await page.evaluate(() => window.DV._state());
        check('Lancer refusé → bascule 2D, faces = valeurs', ok && same(s.dice2d, [3, 4, 5]), JSON.stringify(s));
      } else check('Lancer refusé → bascule 2D', false, 'pas de 3D');
      check('Lancer refusé : aucune erreur console', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }

    /* ---------------- repli 2D : Dice3D absent ---------------- */
    {
      const { ctx, page, errors } = await openPage(browser, { blockBundle: true });
      await page.evaluate(() => window.DV.sync(window.view('k1', [6, 5, 4, 1, 2], { styles: ['obsidian', 'marble', 'bone', 'bone', 'amber'] })));
      const ok = await waitMode(page, '2d');
      await sleep(900);
      const s = await page.evaluate(() => ({
        st: window.DV._state(),
        d3: typeof window.Dice3D,
        styles: [...document.querySelectorAll('.dice2d .die2d')].map((e) => e.dataset.style),
        pips: [...document.querySelectorAll('.dice2d .die2d')].map((e) => e.querySelectorAll('.pip').length),
        w: window.DV.where(3),
      }));
      check('Repli 2D sans Dice3D : mode 2d, pas de canvas, faces = valeurs', ok && s.d3 === 'undefined' && !s.st.canvas && same(s.st.dice2d, [6, 5, 4, 1, 2]), JSON.stringify(s.st));
      check('Repli 2D : matières et pastilles', same(s.styles, ['obsidian', 'marble', 'bone', 'bone', 'amber']) && same(s.pips, [6, 5, 4, 1, 2]), `${s.styles} · ${s.pips}`);
      check('Repli 2D : where(c)', !!s.w && s.w.size > 10, JSON.stringify(s.w));
      // reface 2D, clic, main 2D
      await page.evaluate(() => window.DV.sync(window.view('k1', [6, 5, 3, 1, 2], { styles: ['obsidian', 'marble', 'bone', 'bone', 'amber'] })));
      await sleep(400);
      const r = await page.evaluate(() => window.DV._state().dice2d);
      check('Repli 2D : un seul dé change de face sur place', same(r, [6, 5, 3, 1, 2]), `${r}`);
      await page.click('.dice2d .die2d[data-c="1"]');
      const clicks = await page.evaluate(() => window.clicks.slice());
      check('Repli 2D : clic → onDieClick(couleur)', same(clicks, [1]), JSON.stringify(clicks));
      const hand = await page.evaluate(async () => {
        const ok = window.DV.grab({ count: 3, x: 500, y: 430 });
        window.DV.moveHand(520, 380);
        const inHand = document.querySelectorAll('.dice2d .in-hand').length;
        await window.DV.release(window.view('k2', [2, 2, 2]), { vx: 0, vy: -500 });
        return { ok, inHand, faces: window.DV._state().dice2d };
      });
      check('Repli 2D : dés en main puis lâcher', hand.ok && hand.inHand === 3 && same(hand.faces, [2, 2, 2]), JSON.stringify(hand));
      check('Repli 2D : aucune erreur console', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }

    /* ---------------- notes de pouvoirs ---------------- */
    {
      const { ctx, page, errors } = await openPage(browser, { blockBundle: true });
      const n = await page.evaluate(() => {
        const G = window.G;
        let g = G.newGame({ names: ['Mahaut', 'Ysolde'], mode: 'powers', rng: () => 0.3 });
        g.phase = 'playing';
        g.draft = null;
        g.players[0].powers = [{ id: 'voleur', c: 2, used: false }];
        g.players[1].score = 800;
        const s = G.togglePower(g, 'voleur');
        const evs = window.powerEventsOf(s.last, s);
        window.showPowerNotes(evs);
        const el = document.getElementById('power-note');
        return { count: el.querySelectorAll('.pnote').length, text: el.textContent.replace(/\s+/g, ' ').trim(), live: el.getAttribute('aria-live'), pe: getComputedStyle(el).pointerEvents };
      });
      check('Note de pouvoir : nom du pouvoir et du joueur affichés', n.count === 1 && /Le Voleur/.test(n.text) && /Mahaut/.test(n.text) && /Ysolde/.test(n.text), n.text);
      check('Note de pouvoir : non bloquante, annoncée poliment', n.pe === 'none' && n.live === 'polite', JSON.stringify({ pe: n.pe, live: n.live }));
      const q = await page.evaluate(async () => {
        window.clearPowerNotes();
        const mk = (i) => ({ id: ['dragon', 'percepteur', 'chevalier', 'jumeau', 'mage'][i], player: 'Gauvain', seat: 1, title: `P${i}`, text: `effet ${i}`, rarity: i ? 'commun' : 'legend' });
        window.showPowerNotes([0, 1, 2, 3, 4].map(mk));
        const shown = document.querySelectorAll('#power-note .pnote').length;
        window.showPowerNotes([0, 1, 2, 3, 4].map(mk)); // même lot répété aussitôt : ignoré
        const again = document.querySelectorAll('#power-note .pnote').length;
        await new Promise((r) => setTimeout(r, 3700));
        const later = [...document.querySelectorAll('#power-note .pnote .pn-name')].map((e) => e.textContent);
        return { shown, again, later };
      });
      check('File de notes : 3 à l’écran, les suivantes attendent, lot répété ignoré', q.shown === 3 && q.again === 3 && q.later.includes('P3') && q.later.includes('P4'), JSON.stringify(q));
      check('Notes : aucune erreur console', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    /* ---------------- animations (fx.js, anim.js) ---------------- */
    {
      const { ctx, page, errors } = await openPage(browser, { blockBundle: true });
      const tiers = await page.evaluate(async () => {
        const out = [];
        for (const pts of [150, 450, 900, 2000, 3500]) {
          window.FX.bankFx({ points: pts }, { name: 'Mahaut', total: 4000, reached: null, note: pts === 900 ? 'dont +120 de l’Usurier' : null });
          const img = document.querySelector('#fx .fx-plate-img');
          await new Promise((r) => (img.complete ? r() : img.addEventListener('load', r, { once: true })));
          await new Promise((r) => setTimeout(r, 450));
          const amount = document.querySelector('#fx .fx-amount');
          const a = amount.getBoundingClientRect();
          const p = document.querySelector('#fx .fx-plate').getBoundingClientRect();
          out.push({
            tier: [...document.querySelector('#fx .fx-bank').classList].find((c) => c.startsWith('tier-')),
            src: img.getAttribute('src'),
            natural: img.naturalWidth,
            w: Math.round(p.width),
            text: amount.textContent,
            inside: a.left >= p.left && a.right <= p.right && a.top >= p.top && a.bottom <= p.bottom,
            fs: parseFloat(getComputedStyle(amount).fontSize),
          });
        }
        window.FX.clearFx();
        return out;
      });
      const want = ['gain-250', 'gain-500', 'gain-1000', 'gain-1500', 'gain-3000'];
      check(
        'Encaissement : 5 paliers sur les panneaux gain-*, chiffre dans le cartouche',
        tiers.length === 5 && tiers.every((t, i) => t.tier === `tier-${i}` && t.src.includes(want[i]) && t.natural > 600 && t.inside && t.fs > 8 && t.w <= 540),
        JSON.stringify(tiers.map((t) => `${t.tier} ${t.src.split('/').pop()} ${t.w}px ${t.text} fs${t.fs.toFixed(1)} ${t.inside ? 'dans' : 'HORS'}`))
      );
      const combo = await page.evaluate(() => {
        window.FX.comboFx({ type: 'keep', dice: [1, 1, 1], colors: [0, 3, 4], combos: [{ label: 'Brelan de 1', points: 1000, dice: [1, 1, 1] }], points: 1000, tags: [] }, 'Mahaut', ['obsidian', 'bone', 'bone', 'marble', 'amber', 'bone']);
        const r = { kind: document.querySelector('#fx .fx-combo')?.className, styles: [...document.querySelectorAll('#fx .fx-die .die2d')].map((e) => e.dataset.style), banner: document.querySelector('#fx .fx-banner')?.textContent };
        window.FX.farkleFx({ name: 'Ysolde', points: 350 });
        r.farkle = document.querySelector('#fx .fx-farkle')?.textContent.replace(/\s+/g, ' ').trim();
        window.FX.drawFx({ name: 'Le Dragon', rarity: 'legend', label: 'légendaire', icon: '<svg class="pw-icon"></svg>' });
        r.draw = !!document.querySelector('#fx .fx-draw .fx-banner');
        window.UI.confetti(12, 200);
        r.confetti = document.querySelectorAll('#fx-ui .cf').length;
        const slot = document.querySelector('.slot .die2d');
        window.UI.flyDie('<span class="die2d" data-style="bone"><span class="face"></span></span>', { x: 500, y: 300, size: 40, angle: 12 }, slot);
        r.fly = document.querySelectorAll('#fx-ui .fly-die').length;
        return r;
      });
      check('Combinaison : dés aux matières données, banderole de parchemin', /k-triple/.test(combo.kind) && JSON.stringify(combo.styles) === '["obsidian","marble","amber"]' && combo.banner === 'Brelan de 1 !', JSON.stringify(combo));
      check('Rien ne marque, tirage, feuilles d’or, dé qui vole depuis where()', /Ysolde perd 350/.test(combo.farkle) && combo.draw && combo.confetti === 12 && combo.fly === 1, JSON.stringify(combo));
      check('Animations : aucune erreur console', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${results.length - failed}/${results.length} contrôles OK`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});

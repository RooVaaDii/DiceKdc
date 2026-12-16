#!/usr/bin/env node
/* Écran de jeu : tout tient, rien ne déborde, le tapis prend la place (agent G, ronde 4).
 * Sans fenêtre (Chromium headless).
 *
 *   export NODE_PATH=/private/tmp/claude-503/s/766124109821/scratchpad/tools/node_modules
 *   node tools/check/game-fit.cjs http://127.0.0.1:8801 [--only 393x852,1440x900] [--json out.json]
 *        [--no-keep] [--no-pwa] [--mat-only]
 *
 * Pour chaque viewport (393×852, 375×667, 430×932 portrait mobile DPR 3 ; 844×390 low mobile DPR 3 ;
 * 1440×900, 1920×1080 wide DPR 2) et chaque état :
 *   c2-start  classique, 2 joueurs, votre tour, avant le lancer (« Lancer · 6 dés »)
 *   c2-sel    classique, 2 joueurs, lancer + sélection valide, points du tour à 5 chiffres
 *   p2-sel    pouvoirs, 2 joueurs, trois puces (une utilisée), sélection valide
 *   p4-bot    pouvoirs, 4 joueurs dont 2 bots, tour d'un bot, scores 10 000+, dernier tour
 *   c4-start  classique, 4 joueurs, votre tour
 *   r2-sel    vrais dés, classique, une face gardée
 *   rp2-pick  vrais dés, pouvoirs, pavé des couleurs
 * (noms de 12 caractères, scores de 10 000 et plus)
 *   - aucun texte hors de sa boîte (bouton, plaque, ruban, puce, case) ni rogné par un ancêtre
 *     overflow:hidden, aucune boîte de texte qui défile (scrollWidth/Height > client), aucune ellipse ;
 *   - cibles tactiles >= 44 × 44 px (toutes dispositions) ; commandes dans le viewport ; pas de défilement ;
 *   - aire du tapis (.mat, boîte extérieure) et de l'aire des dés ([data-dice-zone]) en px² et en % ;
 *   - bug 2 (--no-keep pour sauter) : sélection puis désélection d'un dé -> mêmes nœuds (puces, écus,
 *     plaques, images de #app et des travées), aucun nouvel évènement « load » d'image ;
 *   - mode installé simulé (--no-pwa pour sauter) : display-mode standalone (CDP) et marges sûres
 *     émulées (59 / 34 px) : racine et #shell = 100vh, plaques juste au-dessus de la marge du bas, rien
 *     de coupé. Ne reproduit PAS le défaut réel d'iOS (fenêtre trop courte au lancement).
 * Code de sortie 1 en cas d'échec. Fichier .cjs : le dépôt est en ESM et l'ESM ignore NODE_PATH.
 */
'use strict';
const fs = require('fs');
const { chromium } = require('playwright-core');

const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const args = process.argv.slice(2);
const BASE = (args.find((a) => /^https?:\/\//.test(a)) || 'http://127.0.0.1:8801').replace(/\/$/, '');
const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const onlyArg = opt('--only')?.split(',');
const stateArg = opt('--states')?.split(',');
const JSON_OUT = opt('--json');
const MAT_ONLY = args.includes('--mat-only');
const DO_KEEP = !args.includes('--no-keep') && !MAT_ONLY;
const DO_PWA = !args.includes('--no-pwa') && !MAT_ONLY;

const VIEWPORTS = [
  [393, 852, 'portrait', 3, true],
  [375, 667, 'portrait', 3, true],
  [430, 932, 'portrait', 3, true],
  [844, 390, 'low', 3, true],
  [1440, 900, 'wide', 2, false],
  [1920, 1080, 'wide', 2, false],
].filter(([w, h]) => !onlyArg || onlyArg.includes(`${w}x${h}`));

const STATES = ['c2-start', 'c2-sel', 'p2-sel', 'p4-bot', 'c4-start', 'r2-sel', 'rp2-pick'].filter((s) => !stateArg || stateArg.includes(s));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, [w, h, , dpr, mobile], { pwa = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    try {
      localStorage.clear();
    } catch {
      /* stockage indisponible */
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/\/api\//.test(t) || /\/api\//.test(m.location()?.url ?? '')) return;
    errors.push(t);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  let cdp = null;
  if (pwa) {
    cdp = await ctx.newCDPSession(page);
    // Chromium 145 headless n'émule pas display-mode (setEmulatedMedia l'ignore) : on l'essaie, puis on
    // simule côté page (matchMedia et navigator.standalone avant tout script, règles @media réécrites).
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] }).catch(() => {});
    await ctx.addInitScript(() => {
      const mm = window.matchMedia.bind(window);
      const fake = (q) => /display-mode:\s*(standalone|fullscreen)/.test(q);
      window.matchMedia = (q) => (fake(q) ? { matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
      Object.defineProperty(navigator, 'standalone', { get: () => true });
    });
    try {
      // iPhone 15 : portrait 59 / 34 ; paysage 0 / 21 et 59 à gauche et à droite
      const land = w > h;
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: land ? { top: 0, bottom: 21, left: 59, right: 59 } : { top: 59, bottom: 34, left: 0, right: 0 } });
      page.__insets = true;
    } catch {
      page.__insets = false;
    }
  }
  await page.goto(BASE + '/?test=1');
  await page.waitForFunction(() => window.__dk && document.body.dataset.screen === 'setup', null, { timeout: 15000, polling: 50 });
  // module des règles exposé par un vrai <script type=module> (un import() lancé depuis evaluate peut
  // ne jamais se résoudre : « Resulting promise was garbage collected »)
  await page.addScriptTag({ type: 'module', content: "import * as G from '/js/game.js'; window.__G = G;" });
  await page.waitForFunction(() => !!window.__G, null, { timeout: 10000, polling: 50 });
  if (pwa) {
    page.__rules = await page.evaluate(() => {
      let n = 0;
      const walk = (rules) => {
        for (const r of rules) {
          if (r instanceof CSSMediaRule && /display-mode:\s*(standalone|fullscreen)/.test(r.media.mediaText)) {
            r.media.mediaText = 'all';
            n++;
          }
          if (r.cssRules) walk(r.cssRules);
        }
      };
      for (const sh of document.styleSheets) {
        try {
          walk(sh.cssRules);
        } catch {
          /* feuille d'une autre origine */
        }
      }
      window.dispatchEvent(new Event('resize'));
      return n;
    });
    await sleep(200);
  }
  return { ctx, page, errors };
}

/** Pose un état de partie complet (module game.js de l'app : même instance que l'app). */
async function setState(page, name) {
  await page.evaluate(async (name) => {
    const G = window.__G;
    const LONG = ['Maximilienne', 'Bartholomieu', 'Gwendolyne', 'Enguerrand'];
    const powers = name.startsWith('p') || name.startsWith('rp');
    const real = name.startsWith('r');
    const n = name.includes('4') ? 4 : 2;
    const bots = name === 'p4-bot' ? [null, null, 'ruse', 'hardi'] : [];
    let g = G.newGame({ names: LONG.slice(0, n), mode: powers ? 'powers' : 'classic', virtual: !real, bots, target: 10000, rng: () => 0.42 });
    g = { ...g, phase: 'playing', draft: null };
    const PW = [
      [{ id: 'ange', c: 0 }, { id: 'percepteur', c: 1 }, { id: 'alchimiste', c: 4 }],
      [{ id: 'tricheur', c: 0 }, { id: 'menestrel', c: 1 }, { id: 'chevalier', c: 4 }],
      [{ id: 'heraut', c: 0 }, { id: 'usurier', c: 1 }, { id: 'sorciere', c: 4 }],
      [{ id: 'dragon', c: 0 }, { id: 'plombe', c: 1 }, { id: 'porte', c: 4 }],
    ];
    const scores = n === 2 ? [10250, 9950] : [10250, 9950, 12400, 8700];
    g.players = g.players.map((p, i) => ({ ...p, score: scores[i], ...(powers ? { powers: PW[i].map((x, k) => ({ ...x, used: k === 1 })) } : {}) }));
    g.finalRound = { by: 0 };
    g.round = 12;
    g.current = name === 'p4-bot' ? 2 : 0;
    g.starter = 0;
    const roll = [{ c: 0, v: 1 }, { c: 1, v: 5 }, { c: 2, v: 3 }, { c: 3, v: 4 }, { c: 4, v: 6 }, { c: 5, v: 6 }];
    if (name.endsWith('-sel') && !real) g.turn = { ...g.turn, roll, rolls: 1, points: 10000 };
    if (name === 'p4-bot') g.turn = { ...g.turn, roll, rolls: 1, points: 1250 };
    if (name === 'r2-sel') g.turn = { ...g.turn, rolls: 1, points: 10000 };
    window.__dk.act(() => g);
    if (name.endsWith('-sel') && !real) {
      window.__dk.act(G.toggleRolled, 0);
      window.__dk.act(G.toggleRolled, 1);
    }
    if (name === 'r2-sel') window.__dk.act(G.addDie, 1);
  }, name);
  try {
    await page.waitForFunction(() => document.body.dataset.screen === 'game', null, { timeout: 15000, polling: 100 });
  } catch (e) {
    const st = await page.evaluate(() => ({ screen: document.body.dataset.screen, phase: window.__dk?.game?.phase }));
    throw new Error(`état ${name} non posé : ${JSON.stringify(st)}`);
  }
  await sleep(450);
  // entrée de l'écran (screen-in, anim.css) : attendre la fin des animations finies de #app
  await page.evaluate(() => new Promise((done) => { setTimeout(done, 1500); Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming?.().iterations !== Infinity && a.effect?.target?.closest?.('#app')).map((a) => a.finished.catch(() => {}))).then(done); })).catch(() => sleep(800));
}

/** Mesures dans la page. */
function measure(layout) {
  const vw = innerWidth;
  const vh = innerHeight;
  const se = document.scrollingElement;
  const T = 1; // tolérance (px)
  const out = { scrollY: se.scrollHeight - vh, scrollX: se.scrollWidth - vw, text: [], small: [], outside: [], ellipsis: [], mat: null, zone: null };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0 || e.hidden) return false;
    }
    return true;
  };
  const label = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return `${el.tagName.toLowerCase()}${id}${cls}`;
  };
  const root = document.querySelector('#app .screen.game');
  if (!root) return { error: 'pas d’écran de jeu' };
  const scopes = [root, document.getElementById('game-burger'), document.querySelector('#tabs')].filter(Boolean);
  const BOX = 'button, .ribbon, .pw-chip, .slot, .pl-badge, .hd-cap, .scoreboard';
  const walker = (scope) => document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  const range = document.createRange();
  for (const scope of scopes) {
    const w = walker(scope);
    for (let t = w.nextNode(); t; t = w.nextNode()) {
      const el = t.parentElement;
      if (!visible(el) || el.closest('.sr-only')) continue;
      // texte masqué à l'œil (lecteurs d'écran seulement : boîte de 1 px)
      let hiddenText = false;
      for (let a = el; a && a !== root; a = a.parentElement) {
        const r = a.getBoundingClientRect();
        if (r.width <= 1.5 && r.height <= 1.5) hiddenText = true;
      }
      if (hiddenText) continue;
      range.selectNodeContents(t);
      const rs = [...range.getClientRects()].filter((r) => r.width > 0);
      if (!rs.length) continue;
      const tb = { l: Math.min(...rs.map((r) => r.left)), t: Math.min(...rs.map((r) => r.top)), r: Math.max(...rs.map((r) => r.right)), b: Math.max(...rs.map((r) => r.bottom)) };
      const txt = t.nodeValue.trim().slice(0, 24);
      // texte dans sa boîte : horizontalement strict ; verticalement, la boîte de ligne (jambages compris)
      // boîte visible : bouton, plaque, ruban, puce, case ; noms et scores : le cadre sombre du bandeau
      let box = el.closest(BOX);
      if (box && box.matches('.scoreboard')) box = box.querySelector('.band');
      if (box) {
        const br = box.getBoundingClientRect();
        const csb = getComputedStyle(box);
        // boîte visible : bordure peinte (border-image) comprise
        if (tb.l < br.left - T || tb.r > br.right + T) out.text.push(`« ${txt} » déborde de ${label(box)} en largeur (${(tb.l - br.left).toFixed(1)} / ${(br.right - tb.r).toFixed(1)})`);
        // vertical : l'œil (bande des capitales ≈ 70 % du corps) doit être dans la boîte
        const fs = parseFloat(getComputedStyle(el).fontSize);
        const mid = (tb.t + tb.b) / 2;
        const eyeT = mid - fs * 0.36;
        const eyeB = mid + fs * 0.36;
        if (eyeT < br.top - T || eyeB > br.bottom + T) out.text.push(`« ${txt} » déborde de ${label(box)} en hauteur (${(eyeT - br.top).toFixed(1)} / ${(br.bottom - eyeB).toFixed(1)})`);
        void csb;
      }
      // rogné par un ancêtre overflow != visible
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
          const ar = a.getBoundingClientRect();
          if (tb.l < ar.left - T || tb.r > ar.right + T || (tb.t + tb.b) / 2 < ar.top || (tb.t + tb.b) / 2 > ar.bottom) out.text.push(`« ${txt} » rogné par ${label(a)}`);
          if (a.scrollWidth > a.clientWidth + T && a.contains(el) && a === el) out.text.push(`« ${txt} » : ${label(a)} défile en largeur (${a.scrollWidth} > ${a.clientWidth})`);
          if (a.scrollHeight > a.clientHeight + 2 && a === el) out.text.push(`« ${txt} » : ${label(a)} défile en hauteur (${a.scrollHeight} > ${a.clientHeight})`);
        }
        if (a === root) break;
      }
      const cs = getComputedStyle(el);
      if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + T) out.ellipsis.push(`« ${txt} » coupé par une ellipse (${label(el)})`);
      if (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 2) out.ellipsis.push(`« ${txt} » coupé par line-clamp (${label(el)})`);
      if (tb.l < -T || tb.r > vw + T || tb.t < -T || tb.b > vh + T) out.outside.push(`« ${txt} » hors viewport`);
    }
  }
  const controls = [...document.querySelectorAll('#shell button, #game-burger')].filter(visible).filter((el) => !el.closest('#pane') && !el.closest('#dice-layer'));
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    if (r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5) out.outside.push(`${label(el)} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
    if (r.width < 43.5 || r.height < 43.5) out.small.push(`${label(el)}${el.dataset.act ? `[${el.dataset.act}]` : ''} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`);
  }
  const box = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), a: Math.round(r.width * r.height), pct: +((r.width * r.height * 100) / (vw * vh)).toFixed(1) };
  };
  // bug 3 : libellés et légendes des plaques d'action entièrement dans la plaque (boîte de ligne
  // complète, jambages compris), marge minimale relevée
  out.caps = [];
  for (const b of document.querySelectorAll('#app .actions button')) {
    if (!visible(b)) continue;
    const br = b.getBoundingClientRect();
    for (const t of b.querySelectorAll('.lbl > *')) {
      if (!visible(t) || t.getBoundingClientRect().width <= 1.5) continue;
      range.selectNodeContents(t);
      const rs = [...range.getClientRects()].filter((r) => r.width > 0);
      if (!rs.length) continue;
      const l = Math.min(...rs.map((r) => r.left)), r = Math.max(...rs.map((q) => q.right)), tp = Math.min(...rs.map((q) => q.top)), bt = Math.max(...rs.map((q) => q.bottom));
      const m = Math.min(l - br.left, br.right - r, tp - br.top, br.bottom - bt);
      out.caps.push({ b: b.id, t: t.textContent.trim(), m: +m.toFixed(1) });
      if (m < -0.5) out.text.push(`plaque ${b.id} : « ${t.textContent.trim()} » dépasse (${m.toFixed(1)} px)`);
    }
  }
  out.mat = box('#app .mat');
  out.zone = box('[data-dice-zone]');
  out.tabs = (() => {
    const t = document.getElementById('tabs');
    return t && visible(t) ? box('#tabs') : null;
  })();
  out.burger = box('#game-burger');
  return out;
}

/** Bug 2 : sélection / désélection -> mêmes nœuds, aucune image rechargée. */
async function keepNodes(page) {
  return page.evaluate(async () => {
    const G = window.__G;
    const sel = '#app img, #app .pw-chip, #app .crest-btn, #app .plate, #app .pl, #bay-l img, #bay-r img, #game-burger';
    const nodes = [...document.querySelectorAll(sel)];
    nodes.forEach((n, i) => (n.__keep = i + 1));
    let loads = 0;
    const onLoad = (e) => {
      if (e.target?.tagName === 'IMG') loads++;
    };
    document.addEventListener('load', onLoad, true);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const g0 = window.__dk.game;
    const c = (g0.turn.roll ?? []).find((d) => d.v === 5 || d.v === 1)?.c ?? 0;
    const already = (G.selectionColors(g0) ?? []).includes(c);
    window.__dk.act(G.toggleRolled, c);
    await wait(250);
    window.__dk.act(G.toggleRolled, c);
    await wait(250);
    if (!already) {
      window.__dk.act(G.toggleRolled, c);
      await wait(150);
      window.__dk.act(G.toggleRolled, c);
      await wait(150);
    }
    document.removeEventListener('load', onLoad, true);
    const now = [...document.querySelectorAll(sel)];
    const lost = nodes.filter((n) => !n.isConnected).map((n) => n.className?.baseVal ?? n.className ?? n.tagName);
    const fresh = now.filter((n) => !n.__keep).map((n) => (n.getAttribute('src') ?? n.className) + '');
    return { tagged: nodes.length, lost: lost.length, lostList: lost.slice(0, 6), fresh: fresh.length, freshList: fresh.slice(0, 6), loads };
  });
}

/** Mode installé simulé : hauteurs, marge du bas, rien de coupé. */
function pwaMeasure() {
  const vh = innerHeight;
  const sb = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-b')) || 0;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;height:100vh;width:1px;padding-bottom:env(safe-area-inset-bottom);padding-top:env(safe-area-inset-top);visibility:hidden';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const env = { b: parseFloat(cs.paddingBottom), t: parseFloat(cs.paddingTop), vh100: probe.getBoundingClientRect().height }; // border-box : 100vh
  probe.remove();
  const h = (el) => (el ? Math.round(el.getBoundingClientRect().height * 10) / 10 : null);
  const btns = [...document.querySelectorAll('#app .actions button')].filter((b) => b.getBoundingClientRect().height > 0);
  const bottom = Math.max(...btns.map((b) => b.getBoundingClientRect().bottom));
  const cut = [...document.querySelectorAll('#app .screen.game *')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.height > 1.5 && r.width > 1.5 && getComputedStyle(el).position !== 'fixed' && (r.bottom > vh + 0.5 || r.top < -0.5);
  }).map((el) => `${el.className?.baseVal ?? el.className} « ${el.textContent.trim().slice(0, 16)} » ${Math.round(el.getBoundingClientRect().top)}→${Math.round(el.getBoundingClientRect().bottom)}`).slice(0, 5);
  return { vh, env, sb, html: h(document.documentElement), body: h(document.body), shell: h(document.getElementById('shell')), bottom: Math.round(bottom * 10) / 10, gapBottom: Math.round((vh - bottom) * 10) / 10, cut, display: matchMedia('(display-mode: standalone)').matches, appH: getComputedStyle(document.documentElement).getPropertyValue('--app-h').trim() };
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const results = [];
  let failures = 0;
  const fail = (where, msg) => {
    failures++;
    console.log(`  ÉCHEC ${where} : ${msg}`);
  };
  for (const vp of VIEWPORTS) {
    const [w, h, layout] = vp;
    const tag = `${w}×${h}`;
    console.log(`\n== ${tag} (${layout})`);
    const { ctx, page, errors } = await open(browser, vp);
    try {
      for (const st of STATES) {
        await setState(page, st);
        const m = await page.evaluate(measure, layout);
        if (m.error) {
          fail(`${tag} ${st}`, m.error);
          continue;
        }
        results.push({ vp: tag, layout, state: st, mat: m.mat, zone: m.zone, tabs: m.tabs, burger: m.burger });
        const where = `${tag} ${st}`;
        if (m.caps.length) {
          const worst = m.caps.reduce((a, c) => (c.m < a.m ? c : a));
          results[results.length - 1].capMargin = worst.m;
        }
        console.log(`  ${st.padEnd(9)} tapis ${m.mat ? `${m.mat.w}×${m.mat.h} = ${m.mat.a} px² (${m.mat.pct} %)` : '—'} · dés ${m.zone ? `${m.zone.w}×${m.zone.h} (${m.zone.pct} %)` : '—'}${m.caps.length ? ` · plaques : marge min ${Math.min(...m.caps.map((c) => c.m))} px` : ''}`);
        if (MAT_ONLY) continue;
        if (m.scrollY > 0.5) fail(where, `défilement vertical ${m.scrollY}px`);
        if (m.scrollX > 0.5) fail(where, `débordement horizontal ${m.scrollX}px`);
        for (const x of [...new Set(m.text)]) fail(where, x);
        for (const x of [...new Set(m.ellipsis)]) fail(where, x);
        for (const x of [...new Set(m.outside)]) fail(where, `hors viewport ${x}`);
        for (const x of [...new Set(m.small)]) fail(where, `cible < 44 px ${x}`);
        if (st === 'c2-start' && !MAT_ONLY) {
          // navigation en partie : burger (portrait, low) ou arche compacte (wide) ; onglets rendus
          // dès qu'un panneau est ouvert, de nouveau repliés à sa fermeture
          const nav = await page.evaluate(async (layout) => {
            const wait = (ms) => new Promise((r) => setTimeout(r, ms));
            const tabsShown = () => getComputedStyle(document.getElementById('tabs')).display !== 'none';
            const tabsScale = () => {
              const t = document.getElementById('tabs');
              for (const a of t.getAnimations()) a.finish(); // transition figée en headless : on la termine
              return t.getBoundingClientRect().width;
            };
            const o = { layout, tabsInGame: tabsShown(), tabsW: Math.round(tabsScale()) };
            const b = document.getElementById('game-burger');
            o.burger = !!b && getComputedStyle(b).display !== 'none';
            if (o.burger) b.click();
            else document.querySelector('#tabs [data-tab="jouer"]').click();
            await wait(350);
            o.menu = !document.getElementById('modal').hidden && ['menu-table', 'menu-history', 'menu-rules', 'menu-quit'].every((a) => document.querySelector(`#modal [data-act="${a}"]`));
            document.querySelector('#modal [data-act="menu-rules"]')?.click();
            await wait(450);
            o.pane = !document.getElementById('pane').hidden;
            o.tabsWithPane = tabsShown();
            o.tabsWPane = Math.round(tabsScale());
            document.querySelector('#pane [data-act="close"]')?.click();
            await wait(450);
            o.tabsAfter = tabsShown();
            o.tabsWAfter = Math.round(tabsScale());
            return o;
          }, layout);
          const okNav = nav.menu && nav.pane && nav.tabsWithPane && (layout === 'wide' ? !nav.burger && nav.tabsW < nav.tabsWPane * 0.6 && nav.tabsWAfter === nav.tabsW : nav.burger && !nav.tabsInGame && !nav.tabsAfter);
          console.log(`  ${okNav ? 'OK   ' : 'ÉCHEC'} navigation : ${layout === 'wide' ? `arche ${nav.tabsW} px en partie, ${nav.tabsWPane} px avec un panneau` : `burger ${nav.burger}, onglets cachés en partie ${!nav.tabsInGame}, rendus avec un panneau ${nav.tabsWithPane}, recachés ${!nav.tabsAfter}`} ; menu ${nav.menu}`);
          if (!okNav) fail(`${tag} ${st}`, `navigation ${JSON.stringify(nav)}`);
          await setState(page, st);
        }
        if (st === 'p2-sel' && !MAT_ONLY) {
          // feuilles des pouvoirs : détail (nom en gothique), pouvoirs de la table, sauvetage
          const sheets = await page.evaluate(async () => {
            const wait = (ms) => new Promise((r) => setTimeout(r, ms));
            const G = window.__G;
            const check = (name) => {
              const sh = document.querySelector('#modal .sheet');
              if (!sh) return { name, missing: true };
              // headless : l'animation d'entrée peut rester figée sur sa première image ; on la termine
              for (const a of sh.getAnimations({ subtree: true })) a.finish();
              const r = sh.getBoundingClientRect();
              const bad = [];
              for (const el of sh.querySelectorAll('*')) {
                const cs = getComputedStyle(el);
                if (el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible') bad.push(el.textContent.trim().slice(0, 20));
                const q = el.getBoundingClientRect();
                if (q.width > 0 && (q.right > r.right + 1 || q.left < r.left - 1)) bad.push(`hors feuille : ${el.className || el.tagName}`);
              }
              const icons = [...sh.querySelectorAll('img.pw-ico')];
              return { name, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], in: r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, bad: [...new Set(bad)].slice(0, 4), icons: icons.length, iconsOk: icons.every((i) => i.complete && i.naturalWidth > 0), glyph: sh.querySelector('.pw-glyph, svg.pw-big') ? 'ancien glyphe' : null };
            };
            const out = [];
            document.querySelector('#app .pw-chip[data-id="ange"]').click();
            await wait(600);
            const t = document.querySelector('#modal .pw-title');
            out.push({ ...check('détail'), font: t ? getComputedStyle(t).fontFamily.split(',')[0] : null });
            document.querySelector('#modal [data-act="close"]').click();
            document.getElementById('game-burger')?.click() ?? document.querySelector('#tabs [data-tab="jouer"]').click();
            if (document.getElementById('modal').hidden) document.querySelector('#tabs [data-tab="jouer"]').click();
            await wait(300);
            document.querySelector('#modal [data-act="menu-powers"]').click();
            await wait(600);
            out.push({ ...check('table'), items: document.querySelectorAll('#modal .pw-item').length });
            document.querySelector('#modal [data-act="close"]').click();
            // lancer perdu, 1 250 en jeu : l'Ange gardien et la Sorcière proposés
            window.__dk.act((g) => ({ ...g, players: g.players.map((p, i) => (i === g.current ? { ...p, powers: [{ id: 'ange', c: 0 }, { id: 'sorciere', c: 1 }, { id: 'voleur', c: 4 }] } : p)), turn: { ...g.turn, rolls: 1, points: 1250, selection: [], roll: [{ c: 0, v: 2 }, { c: 1, v: 3 }, { c: 2, v: 4 }, { c: 3, v: 6 }, { c: 4, v: 2 }, { c: 5, v: 3 }] } }));
            await wait(300);
            void G;
            document.getElementById('btn-roll').click();
            await wait(600);
            out.push({ ...check('sauvetage'), items: document.querySelectorAll('#modal .rescue-btn').length });
            document.querySelector('#modal [data-act="close"]')?.click();
            return out;
          });
          for (const x of sheets) {
            const ok = !x.missing && x.in && !x.bad.length && x.iconsOk && x.icons > 0 && !x.glyph && (x.name !== 'détail' || x.font === '"Grenze Gotisch"') && (x.name !== 'table' || x.items === 6) && (x.name !== 'sauvetage' || x.items >= 2);
            console.log(`  ${ok ? 'OK   ' : 'ÉCHEC'} feuille ${x.name} : ${x.icons} icônes${x.iconsOk ? ' chargées' : ' NON chargées'}${x.font ? `, titre en ${x.font}` : ''}${x.items != null ? `, ${x.items} entrées` : ''}${x.bad?.length ? `, ${x.bad.join(' / ')}` : ''}`);
            if (!ok) fail(`${tag} ${st}`, `feuille ${JSON.stringify(x)}`);
          }
          await setState(page, st);
        }
        if (DO_KEEP && (st === 'c2-sel' || st === 'p2-sel')) {
          const k = await keepNodes(page);
          const ok = k.lost === 0 && k.fresh === 0 && k.loads === 0;
          console.log(`  ${ok ? 'OK   ' : 'ÉCHEC'} nœuds gardés (${st}) : ${k.tagged} marqués, ${k.lost} perdus, ${k.fresh} nouveaux, ${k.loads} « load » d’image`);
          if (!ok) fail(where, `nœuds recréés ${JSON.stringify(k)}`);
        }
      }
    } catch (e) {
      fail(tag, `exception : ${e.message}`);
    }
    for (const e of [...new Set(errors)]) fail(tag, `console : ${e}`);
    await ctx.close();

    if (DO_PWA && layout !== 'wide') {
      const o = await open(browser, vp, { pwa: true });
      try {
        await setState(o.page, 'p2-sel');
        const p = await o.page.evaluate(pwaMeasure);
        const where = `${tag} installé`;
        const insets = o.page.__insets;
        console.log(`  installé (simulé, ${o.page.__rules} règles @media réécrites, --app-h ${p.appH}) : display-mode ${p.display} · marges émulées ${insets ? `${p.env.t}/${p.env.b}` : 'non (CDP sans setSafeAreaInsetsOverride)'} · html ${p.html} · body ${p.body} · #shell ${p.shell} · 100vh ${p.env.vh100} · bas des plaques ${p.bottom} (écart ${p.gapBottom})`);
        if (!p.display) fail(where, 'display-mode standalone non émulé');
        for (const [k, v] of [['html', p.html], ['body', p.body], ['#shell', p.shell]]) if (Math.abs(v - p.env.vh100) > 1) fail(where, `${k} ${v} ≠ 100vh ${p.env.vh100}`);
        // plaques juste au-dessus de la marge sûre du bas : écart = marge (± 10 px de garde au plus)
        if (p.gapBottom < p.env.b - 0.5) fail(where, `plaques sous la marge sûre (écart ${p.gapBottom} < ${p.env.b})`);
        if (p.gapBottom > p.env.b + 14) fail(where, `vide sous les plaques : ${p.gapBottom} px pour une marge de ${p.env.b} (marge comptée deux fois ?)`);
        if (p.cut.length) fail(where, `éléments coupés : ${p.cut.join(', ')}`);
        const m = await o.page.evaluate(measure, layout);
        for (const x of [...new Set([...m.text, ...m.outside])]) fail(where, x);
      } catch (e) {
        fail(`${tag} installé`, `exception : ${e.message} ${o.errors.slice(0, 3).join(' | ')}`);
      }
      await o.ctx.close();
    }
  }
  await browser.close();
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(results, null, 1));
  console.log(`\n${failures ? `${failures} échec(s)` : 'tout est OK'}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

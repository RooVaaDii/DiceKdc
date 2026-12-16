#!/usr/bin/env node
// Notes de pouvoirs et panneaux de gain : rien ne déborde, rien ne se chevauche (headless, sans fenêtre).
//
//   NODE_PATH=…/node_modules [PW_CHROME=…/chrome-headless-shell] node tools/check/notes-fit.cjs http://127.0.0.1:8802
//
// 1. Toutes les notes que power-events.js sait écrire (les 21 pouvoirs, chaque branche de texte, des
//    nombres de 10 000 et plus, des noms de 18 caractères : le maximum de cleanName) sont posées sur le
//    vrai écran de jeu, à chaque gabarit. Pour chacune : le nom du pouvoir tient dans la banderole (entre
//    ses deux queues), l'effet tient dans son velours en 3 lignes au plus, scrollWidth ≤ clientWidth et
//    scrollHeight ≤ clientHeight, aucun overflow:hidden ni ellipse, le médaillon ne touche aucun texte,
//    la note reste dans l'écran ; trois notes empilées aussi.
// 2. Partage de la scène : un vrai encaissement avec le Dragon (core.act → announce) montre la note puis
//    le panneau, jamais les deux ensemble ; une note qui arrive pendant une animation la coupe.
// 3. Panneaux de gain (5 paliers) jusqu'à +1 234 567 : chiffre dans son cartouche, légendes dans l'écran
//    et hors de l'illustration, séparateur des milliers U+00A0 d'une largeur raisonnable ; banderoles des
//    combinaisons et texte de « rien ne marque ».
// Sortie : une ligne par contrôle et par gabarit ; code 1 si un contrôle échoue.
'use strict';
const { chromium } = require('playwright-core');

const BASE = (process.argv[2] || 'http://127.0.0.1:8802').replace(/\/$/, '');
const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';

const VIEWPORTS = [
  { name: '393×852', width: 393, height: 852, mobile: true },
  { name: '375×667', width: 375, height: 667, mobile: true },
  { name: '430×932', width: 430, height: 932, mobile: true },
  { name: '844×390', width: 844, height: 390, mobile: true },
  { name: '1440×900', width: 1440, height: 900, mobile: false },
  { name: '1920×1080', width: 1920, height: 1080, mobile: false },
];
const NAMES = [
  ['Marguerite-Aliénor', 'MMMMMMMMMMMMMMMMMM'],
  ['MMMMMMMMMMMMMMMMMM', 'Marguerite-Aliénor'],
];

let failed = 0;
let total = 0;
function check(label, ok, detail = '') {
  total++;
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`);
}

async function open(browser, vp, { reduced = true } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.mobile ? 3 : 1,
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    serviceWorkers: 'block',
  });
  await ctx.route('**/api/**', (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  const missingIcons = new Set();
  page.missingIcons = missingIcons;
  // icônes img/v2/pw-<id>.webp pas encore livrées (agent C) : notées à part, pas comptées comme erreurs
  page.on('response', (r) => {
    if (r.status() === 404 && /\/img\/v2\/pw-[a-z]+\.webp$/.test(r.url())) missingIcons.add(r.url().split('/').pop());
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    const where = m.location()?.url ?? '';
    if (m.type() !== 'error' || /\/api\/|ERR_FAILED|ERR_ABORTED/.test(m.text() + where)) return;
    if (/\/img\/v2\/pw-[a-z]+\.webp$/.test(where)) return;
    errors.push(`${m.text()} ${where}`);
  });
  await page.goto(`${BASE}/?test=1`);
  await page.waitForFunction(() => window.__dk && document.body.dataset.screen, null, { timeout: 15000 });
  return { ctx, page, errors };
}

/** Partie Pouvoirs en cours sur le vrai écran de jeu (3 pouvoirs chacun, comme en vrai). */
async function startGame(page, names) {
  await page.evaluate(async (names) => {
    const G = await import('/js/game.js');
    const { POWERS } = await import('/js/powers.js');
    const g = G.newGame({ names, mode: 'powers', virtual: true, rng: () => 0.3 });
    g.phase = 'playing';
    g.draft = null;
    g.players[0].powers = [{ id: 'dragon', c: 0, used: false }, { id: 'heraut', c: 1, used: false }, { id: 'voleur', c: 4, used: false }];
    g.players[1].powers = [{ id: 'ange', c: 2, used: false }, { id: 'fou', c: 3, used: false }, { id: 'mage', c: 5, used: false }];
    g.players[1].score = 15000;
    window.__dk.act(() => g);
  }, names);
  await page.waitForFunction(() => {
    const z = document.querySelector('[data-dice-zone]');
    return z && z.getBoundingClientRect().height > 40;
  }, null, { timeout: 15000 });
  await page.evaluate(() => Promise.all([document.fonts.load('600 16px "Grenze Gotisch"'), document.fonts.load('italic 400 16px "EB Garamond"'), document.fonts.load('700 16px "EB Garamond"')]));
  await page.waitForTimeout(1200); // premières images de la toile 3D (SwiftShader), puis mise en page stable
}

/** Toutes les notes que power-events.js sait écrire, pour le joueur 0 de la partie en cours, qui reçoit pour l'occasion les 21 pouvoirs. */
const EVENTS_JS = async () => {
  const { powerEventsOf } = await import('/js/power-events.js');
  const { POWERS } = await import('/js/powers.js');
  const game = JSON.parse(JSON.stringify(window.__dk.game));
  game.players[0].powers = Object.keys(POWERS).map((id, i) => ({ id, c: i % 6, used: false }));
  const big = 12500;
  const evs = [
    { type: 'power', id: 'tricheur', on: true, player: 0, c: 3, from: 2, to: 6 },
    { type: 'power', id: 'heraut', on: true, player: 0, c: 1, from: 3, to: 4 },
    { type: 'power', id: 'plombe', on: true, player: 0, c: 0, from: 2, to: 6 },
    { type: 'power', id: 'fortune', on: true, player: 0, c: 2, from: null, to: null },
    { type: 'steal', id: 'voleur', player: 0, from: 1, points: big },
    { type: 'rescue', id: 'sorciere', player: 0, points: big },
    { type: 'rescue', id: 'ange', player: 0, points: big },
    { type: 'bank', rescue: 'ange', player: 0, points: big, dice: [], combos: [], tags: [] },
    { type: 'bank', rescue: 'mendiant', player: 0, points: 6250, dice: [], combos: [], tags: [] },
    { type: 'bank', rescue: 'sorciere', player: 0, points: big, dice: [], combos: [], tags: [] },
    {
      type: 'bank',
      player: 0,
      points: 51234,
      bonus: 12345,
      dice: [6, 6, 6, 4, 2, 1],
      tags: ['Forgeron : 4 → 5', 'Alchimiste : 2 → 1', 'Fou : 6 → 1', 'Mage : 2 → 1', 'Jumeau', 'Trèfle', 'Prieur', 'Seigneur ×2'],
      combos: [
        { label: 'Brelan de 6 ×2', points: 12000, dice: [6, 6, 6] },
        { label: 'Trèfle', points: 50, dice: [3] },
        { label: 'Prieur : 1', points: 200, dice: [1] },
        { label: 'Percepteur', points: 1050, dice: [] },
        { label: 'Chevalier', points: 1200, dice: [] },
        { label: 'Ménestrel', points: 1250, dice: [] },
        { label: 'Dragon ×2', points: 25617, dice: [] },
      ],
    },
  ];
  // cochés à la main (vrais dés) : utilisé / de nouveau disponible, pour chaque pouvoir joué
  for (const id of Object.keys(POWERS)) if (['turn', 'game'].includes(POWERS[id].kind)) evs.push({ type: 'power', id, on: true, player: 0 }, { type: 'power', id, on: false, player: 0 });
  const out = [];
  for (const ev of evs) out.push(...powerEventsOf(ev, game));
  return out;
};

/** Pose une note et la mesure. */
const MEASURE_JS = async ({ events }) => {
  const N = await import('/js/notify.js');
  N.clearPowerNotes();
  N.showPowerNotes(events);
  // mesure aussitôt (mise en page forcée, polices déjà chargées) : sous SwiftShader une image peut
  // durer plus que la note elle-même
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const rectsOf = (el) => {
    const rg = document.createRange();
    rg.selectNodeContents(el);
    return [...rg.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
  };
  const inner = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { left: r.left + parseFloat(cs.borderLeftWidth), right: r.right - parseFloat(cs.borderRightWidth), top: r.top + parseFloat(cs.borderTopWidth), bottom: r.bottom - parseFloat(cs.borderBottomWidth) };
  };
  const inside = (a, b, tol = 0.75) => a.left >= b.left - tol && a.right <= b.right + tol && a.top >= b.top - tol && a.bottom <= b.bottom + tol;
  const hit = (a, b) => a.left < b.right - 0.25 && a.right > b.left + 0.25 && a.top < b.bottom - 0.25 && a.bottom > b.top + 0.25;
  const notes = [...document.querySelectorAll('#power-note .pnote')];
  const res = notes.map((n, i) => {
    const e = events[i];
    const medal = n.querySelector('.pn-medal');
    const title = n.querySelector('.pn-title');
    const name = n.querySelector('.pn-name');
    const text = n.querySelector('.pn-text');
    const fs = parseFloat(getComputedStyle(n).fontSize);
    const m = medal.getBoundingClientRect();
    const ring = { left: m.left - 0.16 * fs, right: m.right + 0.16 * fs, top: m.top - 0.16 * fs, bottom: m.bottom + 0.16 * fs };
    const nameRects = rectsOf(name);
    const textRects = rectsOf(text);
    const ribbon = inner(title);
    const velvet = inner(text);
    const lh = parseFloat(getComputedStyle(text).lineHeight);
    const lines = new Set(textRects.map((r) => Math.round(r.top / (lh / 2)))).size;
    const nr = n.getBoundingClientRect();
    const errs = [];
    if (name.textContent !== e.title) errs.push(`nom altéré « ${name.textContent} »`);
    if (!n.classList.contains(`m-${e.style ?? 'bone'}`)) errs.push(`anneau ${n.className} au lieu de m-${e.style}`);
    const ico = n.querySelector('.pn-ico');
    const icon = ico?.tagName === 'IMG' ? 'img' : ico ? 'svg' : 'aucune';
    if (icon === 'img' && !ico.getAttribute('src').includes(`pw-${e.id}`)) errs.push(`icône ${ico.getAttribute('src')}`);
    if (text.textContent.replace(/\s+/g, ' ').trim() !== `${e.player} ${e.text}`.replace(/\s+/g, ' ').trim()) errs.push('texte altéré');
    if (!nameRects.every((r) => inside(r, ribbon))) errs.push(`nom hors banderole ${JSON.stringify(nameRects.map((r) => [Math.round(r.left), Math.round(r.right)]))} vs [${Math.round(ribbon.left)},${Math.round(ribbon.right)}]`);
    if (name.scrollWidth > name.clientWidth + 1) errs.push(`nom scrollWidth ${name.scrollWidth} > ${name.clientWidth}`);
    if (title.scrollWidth > title.clientWidth + 1) errs.push(`banderole scrollWidth ${title.scrollWidth} > ${title.clientWidth}`);
    if (!textRects.every((r) => inside(r, velvet))) errs.push('effet hors du velours');
    if (text.scrollWidth > text.clientWidth + 1 || text.scrollHeight > text.clientHeight + 1) errs.push(`effet scroll ${text.scrollWidth}×${text.scrollHeight} > ${text.clientWidth}×${text.clientHeight}`);
    if (lines > 3) errs.push(`${lines} lignes`);
    if ([...nameRects, ...textRects].some((r) => hit(r, ring))) errs.push('médaillon sur le texte');
    if (nr.left < -0.5 || nr.right > vw + 0.5 || nr.top < -0.5 || nr.bottom > vh + 0.5) errs.push(`note hors écran [${Math.round(nr.left)},${Math.round(nr.top)},${Math.round(nr.right)},${Math.round(nr.bottom)}]`);
    for (const el of [n, n.querySelector('.pn-body'), title, name, text]) {
      const cs = getComputedStyle(el);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') errs.push(`overflow ${cs.overflow} sur ${el.className}`);
      if (cs.textOverflow === 'ellipsis') errs.push(`ellipse sur ${el.className}`);
    }
    const nameFs = parseFloat(getComputedStyle(name).fontSize);
    const textFs = parseFloat(getComputedStyle(text).fontSize);
    return { id: e.id, errs, icon, style: e.style, lines, nameFs, textFs, nameFamily: getComputedStyle(name).fontFamily.split(',')[0], rect: [nr.left, nr.top, nr.right, nr.bottom], ring: getComputedStyle(medal).backgroundImage.slice(0, 40), cls: n.className };
  });
  // notes empilées : aucune ne chevauche sa voisine
  const overlap = res.some((a, i) => res.some((b, j) => j > i && a.rect[1] < b.rect[3] - 0.5 && a.rect[3] > b.rect[1] + 0.5 && a.rect[0] < b.rect[2] && a.rect[2] > b.rect[0]));
  N.clearPowerNotes();
  return { res, overlap, layout: document.documentElement.dataset.layout };
};

/** Encaissement réel avec le Dragon : la note, puis le panneau, jamais ensemble. */
const SEQUENCE_JS = async () => {
  const G = await import('/js/game.js');
  const N = await import('/js/notify.js');
  N.clearPowerNotes();
  const g0 = JSON.parse(JSON.stringify(window.__dk.game));
  g0.current = 0;
  g0.players[0].powers = [{ id: 'dragon', c: 0, used: false }];
  g0.turn.selection = [{ c: 0, v: 1 }, { c: 1, v: 1 }, { c: 2, v: 1 }];
  g0.turn.points = 0;
  window.__dk.act(() => g0);
  const t0 = performance.now();
  const ok = window.__dk.act(G.bank);
  const log = [];
  let both = 0;
  let firstFx = -1;
  let lastNote = -1;
  let fxEnd = -1;
  while (performance.now() - t0 < 9000) {
    const notes = document.querySelectorAll('#power-note .pnote').length;
    const fx = document.getElementById('fx').classList.contains('show') && !!document.querySelector('#fx .fx-bank');
    const t = Math.round(performance.now() - t0);
    if (notes && fx) both++;
    if (notes) lastNote = t;
    if (fx && firstFx < 0) firstFx = t;
    if (!fx && firstFx >= 0 && fxEnd < 0) fxEnd = t;
    if (log.length === 0 || log[log.length - 1].n !== notes || log[log.length - 1].f !== fx) log.push({ t, n: notes, f: fx });
    if (fxEnd >= 0) break;
    await new Promise((r) => setTimeout(r, 25));
  }
  // une note qui arrive pendant une animation la coupe
  const FX = await import('/js/fx.js');
  FX.comboFx({ type: 'keep', dice: [1], colors: [0], combos: [{ label: 'Un 1', points: 100, dice: [1] }], points: 100, tags: [] }, null, null);
  const fxBefore = document.getElementById('fx').classList.contains('show');
  N.showPowerNotes([{ id: 'voleur', player: 'Mahaut', seat: 0, title: 'Le Voleur', text: 'prend 300 points à Ysolde', rarity: 'peu' }]);
  const cut = { fxBefore, fxAfter: document.getElementById('fx').classList.contains('show'), notes: document.querySelectorAll('#power-note .pnote').length };
  N.clearPowerNotes();
  FX.clearFx();
  return { ok, both, firstFx, lastNote, fxEnd, log, cut };
};

/** Panneaux de gain, banderoles de combinaison, rien ne marque. */
const PLATES_JS = async ({ amounts, name }) => {
  const FX = await import('/js/fx.js');
  const N = await import('/js/notify.js');
  N.clearPowerNotes();
  FX.clearFx();
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const inView = (r) => r.left >= -0.5 && r.right <= vw + 0.5 && r.top >= -0.5 && r.bottom <= vh + 0.5;
  const hit = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
  const out = [];
  for (const pts of amounts) {
    FX.bankFx({ points: pts }, { name, total: 1234567, reached: `${name} atteint 10 000 ! Dernier tour pour MMMMMMMMMMMMMMMMMM.`, note: 'dont +12 345 de l’Usurier' });
    // mesure aussitôt : l'image a ses width/height (proportions réservées), le panneau n'attend pas son décodage
    const img = document.querySelector('#fx .fx-plate-img');
    const amount = document.querySelector('#fx .fx-amount');
    const span = amount.querySelector('span');
    const a = amount.getBoundingClientRect();
    const s = span.getBoundingClientRect();
    const ir = img.getBoundingClientRect();
    const errs = [];
    if (!(s.left >= a.left - 0.5 && s.right <= a.right + 0.5 && s.top >= a.top - 0.5 && s.bottom <= a.bottom + 0.5)) errs.push(`chiffre hors cartouche [${s.left.toFixed(1)}, ${s.right.toFixed(1)}] vs [${a.left.toFixed(1)}, ${a.right.toFixed(1)}]`);
    if (amount.scrollWidth > amount.clientWidth + 0.5) errs.push(`chiffre scrollWidth ${amount.scrollWidth} > ${amount.clientWidth}`);
    if (/ /.test(document.getElementById('fx').textContent)) errs.push('U+202F présent');
    // largeur du séparateur des milliers, en em du chiffre
    let sep = null;
    const tn = span.firstChild;
    const k = tn.data.indexOf(' ');
    if (k > 0) {
      const rg = document.createRange();
      rg.setStart(tn, k);
      rg.setEnd(tn, k + 1);
      sep = rg.getBoundingClientRect().width / parseFloat(getComputedStyle(amount).fontSize);
      if (!(sep >= 0.1 && sep <= 0.3)) errs.push(`séparateur ${sep.toFixed(3)} em`);
    } else if (pts >= 1000) errs.push('pas de U+00A0 dans le chiffre');
    for (const sel of ['.fx-title', '.fx-sub', '.fx-note', '.fx-reached']) {
      const el = document.querySelector(`#fx ${sel}`);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (!inView(r)) errs.push(`${sel} hors écran [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}] dans ${vw}×${vh}`);
      if (hit(r, ir)) errs.push(`${sel} sur l'illustration`);
      if (el.scrollWidth > el.clientWidth + 1) errs.push(`${sel} scrollWidth`);
    }
    out.push({ pts, tier: [...document.querySelector('#fx .fx-bank').classList].find((c) => c.startsWith('tier-')), text: span.textContent, fs: parseFloat(getComputedStyle(amount).fontSize), sep, errs });
  }
  // banderoles de combinaison et rien ne marque
  const combos = [];
  const cases = [
    { type: 'keep', dice: [6, 6, 6], colors: [0, 1, 2], combos: [{ label: 'Brelan de 6 ×2', points: 12000, dice: [6, 6, 6] }], points: 12000, tags: [] },
    { type: 'keep', dice: [1, 2, 3, 4, 5, 6], colors: [0, 1, 2, 3, 4, 5], combos: [{ label: 'Suite 1 à 6', points: 1500, dice: [1, 2, 3, 4, 5, 6] }], points: 1500, tags: [] },
    { type: 'hot', dice: [5, 5, 5, 5, 5, 5], colors: [0, 1, 2, 3, 4, 5], combos: [{ label: 'Six 5', points: 40000, dice: [5, 5, 5, 5, 5, 5] }], points: 123456, tags: [] },
  ];
  for (const ev of cases) {
    FX.comboFx(ev, name, null);
    const b = document.querySelector('#fx .fx-banner');
    const sp = b.querySelector('span');
    const br = b.getBoundingClientRect();
    const cs = getComputedStyle(b);
    const inner = { left: br.left + parseFloat(cs.borderLeftWidth), right: br.right - parseFloat(cs.borderRightWidth) };
    const sr = sp.getBoundingClientRect();
    const errs = [];
    if (sr.left < inner.left - 0.5 || sr.right > inner.right + 0.5) errs.push('titre hors banderole');
    if (!inView(br)) errs.push('banderole hors écran');
    for (const el of document.querySelectorAll('#fx .fx-pts, #fx .fx-who')) if (!inView(el.getBoundingClientRect())) errs.push(`${el.className} hors écran`);
    combos.push({ title: sp.textContent, errs });
  }
  FX.farkleFx({ name, points: 12500 });
  const fp = document.querySelector('#fx .fx-farkle .fx-pts');
  const farkle = { text: fp.textContent, errs: inView(fp.getBoundingClientRect()) && fp.scrollWidth <= fp.clientWidth + 1 ? [] : ['texte hors écran'] };
  FX.clearFx();
  return { out, combos, farkle };
};

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const vp of VIEWPORTS) {
      const { ctx, page, errors } = await open(browser, vp);
      let count = 0;
      const bad = [];
      const ids = new Set();
      let stackBad = '';
      let minName = Infinity;
      let maxLines = 0;
      let layout = '';
      let family = '';
      const icons = {};
      const mats = {};
      for (const names of NAMES) {
        await startGame(page, names);
        const events = await page.evaluate(EVENTS_JS);
        for (const e of events) {
          const r = await page.evaluate(MEASURE_JS, { events: [e] });
          layout = r.layout;
          const m = r.res[0];
          if (!m) {
            bad.push(`${e.id}: note absente`);
            continue;
          }
          count++;
          ids.add(e.id);
          family = m.nameFamily;
          icons[m.icon] = (icons[m.icon] || 0) + 1;
          mats[m.style] = (mats[m.style] || 0) + 1;
          minName = Math.min(minName, m.nameFs);
          maxLines = Math.max(maxLines, m.lines);
          if (m.errs.length) bad.push(`${e.id} « ${e.player} ${e.text} » : ${m.errs.join(' ; ')}`);
        }
        // trois notes empilées (les plus longues)
        const longest = events.slice().sort((a, b) => (b.player + b.text).length - (a.player + a.text).length).slice(0, 3);
        const st = await page.evaluate(MEASURE_JS, { events: longest });
        const stErr = st.res.flatMap((m) => m.errs);
        if (st.res.length !== 3 || st.overlap || stErr.length) stackBad = `${st.res.length} notes, chevauchement ${st.overlap}, ${stErr.join(' ; ')}`;
      }
      check(`[${vp.name} ${layout}] ${count} notes (${ids.size}/21 pouvoirs) : nom dans la banderole, effet ≤ 3 lignes dans son velours, médaillon hors du texte, dans l'écran`, bad.length === 0 && ids.size === 21, bad.length ? bad.slice(0, 6).join(' | ') + (bad.length > 6 ? ` (+${bad.length - 6})` : '') : `nom ≥ ${minName.toFixed(1)}px en ${family}, ${maxLines} lignes au plus`);
      check(`[${vp.name}] trois notes empilées sans chevauchement`, !stackBad, stackBad);
      console.log(`     médaillons : icônes ${JSON.stringify(icons)} (svg = repli art.js tant que sprites.powerIcon manque), anneaux ${JSON.stringify(mats)}`);

      const pl = await page.evaluate(PLATES_JS, { amounts: [150, 450, 900, 2000, 3500, 10000, 12345, 125000, 1234567], name: 'Marguerite-Aliénor' });
      const pbad = pl.out.filter((o) => o.errs.length);
      check(
        `[${vp.name}] panneaux de gain (5 paliers, jusqu'à +1 234 567) : chiffre dans le cartouche, légendes hors de l'illustration, séparateur U+00A0`,
        pbad.length === 0 && new Set(pl.out.map((o) => o.tier)).size === 5,
        pbad.length ? pbad.map((o) => `${o.pts}: ${o.errs.join(' ; ')}`).join(' | ') : pl.out.map((o) => `${o.text.replace(/ /g, '␣')} ${o.fs.toFixed(1)}px${o.sep ? ` sep ${o.sep.toFixed(2)}em` : ''}`).join(', ')
      );
      const cbad = [...pl.combos, pl.farkle].filter((c) => c.errs.length);
      check(`[${vp.name}] banderoles de combinaison et « rien ne marque » dans leur boîte`, cbad.length === 0, cbad.map((c) => `${c.title ?? c.text}: ${c.errs.join(' ; ')}`).join(' | '));
      check(`[${vp.name}] aucune erreur console`, errors.length === 0, errors.slice(0, 3).join(' | '));
      if (page.missingIcons.size) console.log(`PENDING [${vp.name}] icônes pas encore livrées (agent C) : ${[...page.missingIcons].join(', ')}`);
      await ctx.close();
    }
    // partage de la scène, animations réelles (sans mouvement réduit)
    for (const vp of [VIEWPORTS[0], VIEWPORTS[4]]) {
      const { ctx, page, errors } = await open(browser, vp, { reduced: false });
      await startGame(page, NAMES[0]);
      const s = await page.evaluate(SEQUENCE_JS);
      check(
        `[${vp.name}] encaissement avec le Dragon : note d'abord, panneau ensuite, jamais ensemble`,
        s.ok && s.both === 0 && s.lastNote >= 0 && s.firstFx > s.lastNote && s.fxEnd > s.firstFx,
        `note jusqu'à ${s.lastNote} ms, panneau de ${s.firstFx} à ${s.fxEnd} ms, ${s.both} relevés communs ; ${JSON.stringify(s.log)}`
      );
      check(`[${vp.name}] une note coupe l'animation en cours`, s.cut.fxBefore && !s.cut.fxAfter && s.cut.notes === 1, JSON.stringify(s.cut));
      check(`[${vp.name}] aucune erreur console (animations)`, errors.length === 0, errors.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`\n${total - failed}/${total} contrôles OK`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});

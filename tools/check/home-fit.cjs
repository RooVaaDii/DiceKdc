#!/usr/bin/env node
/* Préparation et tirage des pouvoirs : tout tient, rien ne passe sous l'arcade, rien n'est flou.
 * Sans fenêtre (Chromium headless).
 *
 *   export NODE_PATH=/private/tmp/claude-503/s/766124109821/scratchpad/tools/node_modules
 *   node tools/check/home-fit.cjs http://127.0.0.1:8804 [--only 393x852,1440x900] [--no-setup] [--no-draft] [--verbose]
 *
 * États :
 *   préparation : vide (2 joueurs, noms proposés) ; 4 joueurs aux noms longs dont un bot, mode Pouvoirs,
 *   habitués et profils à 12 345 trophées ; 6 joueurs ; table rejointe (bandeau + Quitter) ;
 *   tirage : 2 joueurs (vrais dés : bouton « changer ») et 4 joueurs (dés de l'app), les 21 pouvoirs
 *   passés en revue 5 par 5 (+ une main des noms et descriptions les plus longs), sans carte gardée,
 *   puis avec 3 cartes gardées ; joueur au nom de 12 lettres.
 * Viewports : 393×852, 375×667, 430×932 (mobile, DPR 3), 844×390 (mobile, DPR 3), 1440×900, 1920×1080.
 * Contrôles, pour chaque état :
 *   texte   : aucun élément à texte avec scrollWidth > clientWidth ou scrollHeight > clientHeight ;
 *             chaque morceau de texte (Range) dans la boîte intérieure de son bouton / plaque / ruban / carte
 *             (cadre peint du 9-slice exclu ; en hauteur : centre ± 0,35 em) et non rogné par un ancêtre
 *             overflow:hidden ; champs de saisie : la valeur tient (scrollWidth <= clientWidth) ;
 *   arcade  : la zone qui défile commence sous le bas de l'arcade (onglets, panneau actif, pointe) et aucun
 *             élément visible (après rognage par la zone qui défile) ne recouvre un onglet ;
 *   chevauchement : aucune paire de commandes visibles (hors ancêtre / descendant, après rognage par la zone
 *             qui défile) ne se recouvre (> 1 px²) ;
 *   cibles  : chaque commande fait au moins 44 × 44 px ;
 *   netteté : <img> raster <= native / 2 ; border-image : bord <= slice / 2 ; background-image : tuile
 *             <= native / 2 (éléments, ::before et ::after) ;
 *   police gothique : chaque glyphe imprimé dans les titres gothiques existe dans Grenze Gotisch (canvas).
 * Code de sortie 1 en cas d'échec. Fichier .cjs : le dépôt est en ESM et l'ESM ignore NODE_PATH.
 */
'use strict';
const { chromium } = require('playwright-core');

const CHROME =
  process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const args = process.argv.slice(2);
const BASE = (args.find((a) => /^https?:\/\//.test(a)) || 'http://127.0.0.1:8804').replace(/\/$/, '');
const onlyArg = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const VERBOSE = args.includes('--verbose');

const VIEWPORTS = [
  [393, 852, true],
  [375, 667, true],
  [430, 932, true],
  [844, 390, true],
  [1440, 900, false],
  [1920, 1080, false],
].filter(([w, h]) => !onlyArg || onlyArg.includes(`${w}x${h}`));

const LONG = ['Bartholomieu', 'Guillemettes', 'Enguerrandus', 'Marguerites', 'Clothilde', 'Perceval'];
const IDS = 'forgeron percepteur mendiant prieur menestrel fortune ange alchimiste porte tricheur usurier chevalier voleur heraut plombe fou sorciere jumeau seigneur mage dragon'.split(' ');
const HANDS = [];
for (let i = 0; i < IDS.length; i += 5) HANDS.push(IDS.slice(i, i + 5));
while (HANDS.at(-1).length < 5) HANDS.at(-1).push(['sorciere', 'ange', 'mage', 'fortune'][HANDS.at(-1).length - 1]);
HANDS.push(['ange', 'sorciere', 'percepteur', 'heraut', 'mage']); // noms et descriptions les plus longs

const SETUP_KEY = 'des-de-taverne.reglages.v1';
const ROSTER_KEY = 'des-de-taverne.joueurs.v1';
const CACHE_KEY = 'des-de-taverne.profils.v1';
const LIVE_KEY = 'des-de-taverne.table.v1';

function setupState(n, extra = {}) {
  return {
    names: LONG.slice(0, n),
    bots: Array.from({ length: n }, (_, i) => (i === 3 ? 'hardi' : null)),
    starter: 1,
    target: 10000,
    diceCount: 6,
    mode: 'powers',
    roll: 'real',
    ...extra,
  };
}
const PROFILES = {
  rev: 1,
  at: Date.now(),
  profiles: [...LONG, 'Ysoldine', 'Hermengarde'].map((name, i) => ({ id: `p${i}`, name, trophies: 12345 - i * 7, crest: i % 6 })),
  results: {},
};

/* ------------------------------------------------------------------ */
/* Mesures dans la page                                                */
/* ------------------------------------------------------------------ */

async function measure(page) {
  return page.evaluate(async () => {
    const out = { text: [], arch: [], overlap: [], target: [], sharp: [], counts: {} };
    const screen = document.querySelector('#app > .screen');
    if (!screen) return { error: 'pas d’écran' };
    const R = (r) => `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`;
    const desc = (el) => {
      const cls = typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '';
      const act = el.dataset?.act ? `[${el.dataset.act}${el.dataset.id ? `=${el.dataset.id}` : el.dataset.v ? `=${el.dataset.v}` : ''}]` : '';
      return `${el.tagName.toLowerCase()}${cls}${act}`;
    };
    const visible = (el) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const inter = (a, b) => {
      const l = Math.max(a.left, b.left), t = Math.max(a.top, b.top), r = Math.min(a.right, b.right), bt = Math.min(a.bottom, b.bottom);
      return r > l && bt > t ? { left: l, top: t, right: r, bottom: bt, width: r - l, height: bt - t } : null;
    };
    const px = (v) => parseFloat(v) || 0;
    const all = [...screen.querySelectorAll('*')].filter((el) => !el.closest('.sr-only, [hidden]') && visible(el));

    // Rognage : intersection des ancêtres dont l'overflow n'est pas visible.
    const clipOf = (el) => {
      let c = { left: -1e9, top: -1e9, right: 1e9, bottom: 1e9, width: 2e9, height: 2e9 };
      for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
          c = inter(c, a.getBoundingClientRect()) || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
        }
      }
      return c;
    };

    /* ---- texte ---- */
    const BOX = 'button, input, [role="button"], .plate, .iron, .setup-ribbon, .table-banner, .pw-card, .pw-rarity, .draft-head, .setup-note, .p-row';
    // Part du bord 9-slice occupée par le cadre peint (le reste du bord est déjà la face) :
    // plate-blue-long : face à y 38 / 83 et x 62 / 72 du slice ; ruban : la face plate est sous le padding.
    const RIM = { 'plate-blue-long': [0.46, 0.86, 0.46, 0.86] };
    const rimOf = (bis) => RIM[(bis.match(/([\w-]+)\.webp/) || [])[1]] ?? [1, 1, 1, 1];
    const innerBox = (box) => {
      const r = box.getBoundingClientRect();
      const cs = getComputedStyle(box);
      const own = rimOf(cs.borderImageSource);
      let t = px(cs.borderTopWidth) * own[0], rt = px(cs.borderRightWidth) * own[1], b = px(cs.borderBottomWidth) * own[2], l = px(cs.borderLeftWidth) * own[3];
      for (const pseudo of ['::before', '::after']) {
        const ps = getComputedStyle(box, pseudo);
        if (ps.content === 'none' || ps.position !== 'absolute' || ps.borderImageSource === 'none') continue;
        const k = rimOf(ps.borderImageSource);
        const pi = { t: px(ps.top), r: px(ps.right), b: px(ps.bottom), l: px(ps.left) };
        t = Math.max(t, pi.t + px(ps.borderTopWidth) * k[0]);
        rt = Math.max(rt, pi.r + px(ps.borderRightWidth) * k[1]);
        b = Math.max(b, pi.b + px(ps.borderBottomWidth) * k[2]);
        l = Math.max(l, pi.l + px(ps.borderLeftWidth) * k[3]);
      }
      return { left: r.left + l, top: r.top + t, right: r.right - rt, bottom: r.bottom - b };
    };
    let nText = 0;
    for (const el of all) {
      const cs = getComputedStyle(el);
      if (el.tagName === 'INPUT') {
        nText++;
        if (el.scrollWidth > el.clientWidth + 1) out.text.push(`${desc(el)} « ${el.value || el.placeholder} » : valeur ${el.scrollWidth} > ${el.clientWidth} px`);
        // le texte indicatif aussi
        if (!el.value && el.placeholder) {
          const c = document.createElement('canvas').getContext('2d');
          c.font = `italic ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const w = c.measureText(el.placeholder).width;
          const avail = el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight);
          if (w > avail + 1) out.text.push(`${desc(el)} texte indicatif « ${el.placeholder} » ${Math.round(w)} > ${Math.round(avail)} px`);
        }
        continue;
      }
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own.length) continue;
      nText++;
      const scrolls = /auto|scroll/.test(cs.overflowX + cs.overflowY);
      if (cs.display !== 'inline' && !scrolls) {
        if (el.scrollWidth > el.clientWidth + 1) out.text.push(`${desc(el)} « ${el.textContent.trim().slice(0, 40)} » : largeur ${el.scrollWidth} > ${el.clientWidth}`);
        if (el.scrollHeight > el.clientHeight + 1 && cs.overflowY !== 'visible')
          out.text.push(`${desc(el)} « ${el.textContent.trim().slice(0, 40)} » : hauteur ${el.scrollHeight} > ${el.clientHeight}`);
      }
      if (cs.textOverflow === 'ellipsis') out.text.push(`${desc(el)} : text-overflow ellipsis`);
      const box = el.closest(BOX);
      const ib = box ? innerBox(box) : null;
      const clip = clipOf(el);
      const fs = px(cs.fontSize);
      for (const n of own) {
        const rg = document.createRange();
        rg.selectNodeContents(n);
        for (const r of rg.getClientRects()) {
          if (r.width < 1) continue;
          const cy = (r.top + r.bottom) / 2;
          const top = cy - 0.35 * fs, bottom = cy + 0.35 * fs;
          const word = n.textContent.trim().slice(0, 30);
          if (ib && (r.left < ib.left - 1 || r.right > ib.right + 1 || top < ib.top - 1 || bottom > ib.bottom + 1))
            out.text.push(`« ${word} » sort de ${desc(box)} : texte ${R(r)} / intérieur ${Math.round(ib.left)},${Math.round(ib.top)}→${Math.round(ib.right)},${Math.round(ib.bottom)}`);
          // rogné par un ancêtre non défilant ?
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
            const as = getComputedStyle(a);
            const hid = (v) => v === 'hidden' || v === 'clip';
            if (/auto|scroll/.test(as.overflowX + as.overflowY)) break; // zone qui défile : le texte y est atteignable
            if (!hid(as.overflowX) && !hid(as.overflowY)) continue;
            const ar = a.getBoundingClientRect();
            if ((hid(as.overflowX) && (r.left < ar.left - 1 || r.right > ar.right + 1)) || (hid(as.overflowY) && (top < ar.top - 1 || bottom > ar.bottom + 1)))
              out.text.push(`« ${word} » rogné par ${desc(a)}`);
            break;
          }
          void clip;
        }
      }
    }
    out.counts.text = nText;
    // aucune zone ne déborde en largeur
    for (const el of all) {
      const cs = getComputedStyle(el);
      if (/auto|scroll/.test(cs.overflowY) && el.scrollWidth > el.clientWidth + 1) out.text.push(`${desc(el)} défile en largeur (${el.scrollWidth} > ${el.clientWidth})`);
    }

    /* ---- arcade des onglets ---- */
    const tabs = [...document.querySelectorAll('#tabs .tab, #tabs .tab-panel, #tabs .tab-pointer, #tabs .tab-col')]
      .filter((t) => visible(t))
      .map((t) => t.getBoundingClientRect());
    const layout = document.body.dataset.layout;
    const scroller = screen.querySelector('.setup-scroll, .draft-cards');
    if (tabs.length && layout !== 'low') {
      const archBottom = Math.max(...tabs.map((t) => t.bottom));
      const first = screen.firstElementChild?.getBoundingClientRect();
      const st = scroller?.getBoundingClientRect();
      out.counts.archGap = Math.round(((st ?? first).top - archBottom) * 10) / 10;
      if (st && st.top < archBottom - 0.5) out.arch.push(`zone qui défile ${desc(scroller)} commence à ${st.top.toFixed(1)} < bas de l’arcade ${archBottom.toFixed(1)}`);
      if (first && first.top < archBottom - 0.5) out.arch.push(`${desc(screen.firstElementChild)} commence à ${first.top.toFixed(1)} < bas de l’arcade ${archBottom.toFixed(1)}`);
    }
    for (const el of all) {
      const vis = inter(el.getBoundingClientRect(), clipOf(el));
      if (!vis) continue;
      for (const t of tabs) {
        const i = inter(vis, t);
        if (i && i.width * i.height > 1) {
          out.arch.push(`${desc(el)} ${R(vis)} sous l’onglet ${R(t)}`);
          break;
        }
      }
    }

    /* ---- commandes : chevauchement, cibles ---- */
    const ctl = all.filter((el) => el.matches('button, input, select, a[href], [role="button"]'));
    out.counts.controls = ctl.length;
    for (const el of ctl) {
      const r = el.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) out.target.push(`${desc(el)} ${Math.round(r.width)}×${Math.round(r.height)} px`);
    }
    for (let i = 0; i < ctl.length; i++)
      for (let j = i + 1; j < ctl.length; j++) {
        const a = ctl[i], b = ctl[j];
        if (a.contains(b) || b.contains(a)) continue;
        // parties visibles seulement (une commande défilée sous le pied n'est pas visible)
        const va = inter(a.getBoundingClientRect(), clipOf(a));
        const vb = inter(b.getBoundingClientRect(), clipOf(b));
        const x = va && vb && inter(va, vb);
        if (x && x.width * x.height > 1) out.overlap.push(`${desc(a)} ∩ ${desc(b)} : ${Math.round(x.width)}×${Math.round(x.height)} px`);
      }

    /* ---- netteté ---- */
    const nat = new Map();
    const natural = (url) => {
      if (!nat.has(url))
        nat.set(
          url,
          new Promise((res) => {
            const im = new Image();
            im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
            im.onerror = () => res(null);
            im.src = url;
          })
        );
      return nat.get(url);
    };
    const urlsOf = (v) => [...v.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]);
    let nSprites = 0;
    for (const el of all) {
      if (el.tagName === 'IMG' && !/\.svg(\?|$)/.test(el.currentSrc || el.src)) {
        nSprites++;
        const r = el.getBoundingClientRect();
        const w = el.naturalWidth, h = el.naturalHeight;
        if (w && (r.width > w / 2 + 0.5 || r.height > h / 2 + 0.5))
          out.sharp.push(`${desc(el)} ${(el.currentSrc || el.src).split('/').pop()} posé ${r.width.toFixed(1)}×${r.height.toFixed(1)} > native/2 ${w / 2}×${h / 2}`);
      }
      for (const pseudo of [null, '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo);
        if (pseudo && cs.content === 'none') continue;
        const who = `${desc(el)}${pseudo ?? ''}`;
        // border-image
        if (cs.borderImageSource !== 'none') {
          const [u] = urlsOf(cs.borderImageSource);
          const n = u && (await natural(u));
          if (n) {
            nSprites++;
            const sl = cs.borderImageSlice.replace('fill', '').trim().split(/\s+/);
            const s4 = [sl[0], sl[1] ?? sl[0], sl[2] ?? sl[0], sl[3] ?? sl[1] ?? sl[0]].map((v, k) => (v.endsWith('%') ? (parseFloat(v) / 100) * (k % 2 ? n.w : n.h) : parseFloat(v)));
            const bw = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map(px);
            const iw = cs.borderImageWidth.split(/\s+/);
            const w4 = [iw[0], iw[1] ?? iw[0], iw[2] ?? iw[0], iw[3] ?? iw[1] ?? iw[0]].map((v, k) =>
              v === 'auto' ? s4[k] : v.endsWith('px') ? parseFloat(v) : v.endsWith('%') ? NaN : parseFloat(v) * bw[k]
            );
            w4.forEach((w, k) => {
              if (s4[k] > 0 && w > s4[k] / 2 + 0.05) out.sharp.push(`${who} ${u.split('/').pop()} bord ${['haut', 'droite', 'bas', 'gauche'][k]} ${w.toFixed(1)} px > slice/2 ${s4[k] / 2}`);
            });
          }
        }
        // background-image (tuiles)
        if (cs.backgroundImage !== 'none') {
          const us = urlsOf(cs.backgroundImage);
          const sizes = cs.backgroundSize.split(',').map((s) => s.trim());
          const box = pseudo ? null : el.getBoundingClientRect();
          for (let k = 0; k < us.length; k++) {
            const n = await natural(us[k]);
            if (!n) continue;
            nSprites++;
            const sz = (sizes[k] ?? sizes[0]).split(/\s+/);
            const W = box?.width ?? px(cs.width), H = box?.height ?? px(cs.height);
            let w, h;
            if (sz[0] === 'cover' || sz[0] === 'contain') {
              const f = sz[0] === 'cover' ? Math.max(W / n.w, H / n.h) : Math.min(W / n.w, H / n.h);
              w = n.w * f; h = n.h * f;
            } else {
              const one = (v, ref, nn) => (v === 'auto' ? null : v.endsWith('%') ? (parseFloat(v) / 100) * ref : parseFloat(v));
              w = one(sz[0], W, n.w); h = one(sz[1] ?? 'auto', H, n.h);
              if (w == null && h == null) { w = n.w; h = n.h; }
              else if (w == null) w = (h * n.w) / n.h;
              else if (h == null) h = (w * n.h) / n.w;
            }
            if (w > n.w / 2 + 0.5 || h > n.h / 2 + 0.5) out.sharp.push(`${who} fond ${us[k].split('/').pop()} ${w.toFixed(1)}×${h.toFixed(1)} > native/2 ${n.w / 2}×${n.h / 2}`);
          }
        }
      }
    }
    out.counts.sprites = nSprites;
    return out;
  });
}

/** Glyphes des titres gothiques présents dans Grenze Gotisch (comparaison de largeurs au canvas). */
async function gothicGlyphs(page) {
  return page.evaluate(async () => {
    await document.fonts.load('40px "Grenze Gotisch"');
    const els = [...document.querySelectorAll('#app *')].filter((el) => getComputedStyle(el).fontFamily.includes('Grenze'));
    // + tous les noms de pouvoirs et les lettres accentuées du français (noms de joueurs)
    const { POWERS } = await import('/js/powers.js');
    const extra = Object.values(POWERS).map((p) => p.name).join('') + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÀÂÇÉÈÊËÎÏÔÙÛàâçéèêëîïôùûœŒ’\'-';
    const chars = new Set([...els.flatMap((el) => [...(el.value ?? el.textContent)]), ...extra].filter((c) => c.trim()));
    const c = document.createElement('canvas').getContext('2d');
    const missing = [];
    for (const ch of chars) {
      let differs = false;
      for (const fb of ['monospace', 'serif', 'sans-serif']) {
        c.font = `40px "Grenze Gotisch", ${fb}`;
        const a = c.measureText(ch).width;
        c.font = `40px ${fb}`;
        if (Math.abs(a - c.measureText(ch).width) > 0.01) differs = true;
      }
      if (!differs) missing.push(ch);
    }
    return { chars: [...chars].join(''), missing };
  });
}

/* ------------------------------------------------------------------ */
/* États                                                               */
/* ------------------------------------------------------------------ */

async function open(browser, [w, h, mobile], init) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    deviceScaleFactor: mobile ? 3 : 1,
    isMobile: mobile,
    hasTouch: mobile,
    serviceWorkers: 'block',
  });
  await ctx.addInitScript((kv) => {
    if (sessionStorage.getItem('__hf')) return;
    sessionStorage.setItem('__hf', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v));
  }, init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/\/api\/|WebSocket|ERR_CONNECTION|404/.test(m.text() + (m.location()?.url ?? ''))) errors.push(m.text());
  });
  await page.goto(`${BASE}/?test=1`);
  await page.waitForFunction(() => window.__dk && document.body.dataset.screen);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  return { ctx, page, errors };
}

const failures = [];
const totals = { states: 0, text: 0, controls: 0, sprites: 0 };
function record(label, m, errors) {
  totals.states++;
  if (m.error) return failures.push(`${label} : ${m.error}`);
  totals.text += m.counts.text;
  totals.controls += m.counts.controls;
  totals.sprites += m.counts.sprites;
  const groups = { texte: m.text, arcade: m.arch, chevauchement: m.overlap, cibles: m.target, netteté: m.sharp, console: errors };
  const bad = Object.entries(groups).filter(([, v]) => v.length);
  const line = `${bad.length ? 'FAIL' : 'ok  '} ${label}  (textes ${m.counts.text}, commandes ${m.counts.controls}, sprites ${m.counts.sprites}${m.counts.archGap !== undefined ? `, marge sous l’arcade ${m.counts.archGap} px` : ''})`;
  console.log(line);
  for (const [k, v] of bad) {
    const uniq = [...new Set(v)];
    failures.push(`${label} ${k} : ${uniq.length}`);
    for (const x of uniq.slice(0, VERBOSE ? 50 : 6)) console.log(`       ${k} : ${x}`);
    if (uniq.length > (VERBOSE ? 50 : 6)) console.log(`       … ${uniq.length - 6} de plus`);
  }
}

async function setupStates(browser, vp) {
  const tag = `${vp[0]}×${vp[1]}`;
  const cases = [
    ['préparation vide', {}],
    ['préparation 4 joueurs', { [SETUP_KEY]: setupState(4), [ROSTER_KEY]: ['Ysoldine', 'Hermengarde', 'Jehan'], [CACHE_KEY]: PROFILES }],
    ['préparation 6 joueurs', { [SETUP_KEY]: setupState(6, { mode: 'classic', target: 1500, diceCount: 5 }), [CACHE_KEY]: PROFILES }],
    ['préparation table rejointe', { [SETUP_KEY]: setupState(4, { bots: [null, null, null, null] }), [LIVE_KEY]: { clientId: 'hf', code: 'KDC42', rev: 0, queue: [] }, [CACHE_KEY]: PROFILES }],
  ];
  let glyphs = null;
  for (const [name, init] of cases) {
    const { ctx, page, errors } = await open(browser, vp, init);
    record(`${tag} ${name}`, await measure(page), errors);
    if (!glyphs) glyphs = await gothicGlyphs(page);
    await ctx.close();
  }
  return glyphs;
}

async function draftStates(browser, vp, n, roll) {
  const tag = `${vp[0]}×${vp[1]}`;
  const { ctx, page, errors } = await open(browser, vp, {
    [SETUP_KEY]: setupState(n, { bots: Array(n).fill(null), roll, target: 2000 }),
  });
  await page.evaluate(() => document.querySelector('[data-act="setup-start"]').click());
  await page.waitForFunction(() => document.body.dataset.screen === 'draft');
  await page.evaluate(() => {
    window.__dk.fast = true;
    document.querySelector('#app .draft')?.click(); // apparition passée
  });
  let glyphs = null;
  for (let k = 0; k < HANDS.length; k++) {
    for (const marks of [0, 3]) {
      await page.evaluate(
        ([hand, marks, player]) => {
          window.__dk.act((s) => ({
            ...s,
            draft: {
              ...s.draft,
              player,
              hand,
              marks: hand.slice(0, marks),
              colors: Object.fromEntries(hand.slice(0, marks).map((id, i) => [id, [0, 1, 4][i]])),
            },
          }));
        },
        [HANDS[k], marks, n - 1]
      );
      await page.waitForTimeout(40);
      record(`${tag} tirage ${n} j. ${roll === 'real' ? 'vrais dés' : 'app'} main ${k + 1} (${HANDS[k].join(' ')}) gardées ${marks}`, await measure(page), errors.splice(0));
      if (!glyphs) glyphs = await gothicGlyphs(page);
    }
  }
  await ctx.close();
  return glyphs;
}

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const glyphs = [];
  for (const vp of VIEWPORTS) {
    if (!args.includes('--no-setup')) glyphs.push(await setupStates(browser, vp));
    if (!args.includes('--no-draft')) {
      glyphs.push(await draftStates(browser, vp, 2, 'real'));
      glyphs.push(await draftStates(browser, vp, 4, 'app'));
    }
  }
  await browser.close();
  const chars = new Set(glyphs.filter(Boolean).flatMap((g) => [...g.chars]));
  const missing = new Set(glyphs.filter(Boolean).flatMap((g) => g.missing));
  console.log(`\nGothique : ${chars.size} glyphes imprimés (${[...chars].sort().join('')}) ; absents de Grenze Gotisch : ${missing.size ? [...missing].join(' ') : 'aucun'}`);
  if (missing.size) failures.push(`glyphes gothiques absents : ${[...missing].join(' ')}`);
  console.log(`${totals.states} états · ${totals.text} textes · ${totals.controls} commandes · ${totals.sprites} sprites mesurés`);
  if (failures.length) {
    console.log(`\nÉCHEC (${failures.length}) :`);
    for (const f of failures.slice(0, 80)) console.log(`  - ${f}`);
    process.exit(1);
  }
  console.log('\nTout tient.');
})();

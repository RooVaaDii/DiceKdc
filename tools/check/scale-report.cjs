#!/usr/bin/env node
/* Contrôle mécanique de la résolution des rasters (PLAN 6.3 + amendement 1).
 *
 *   export NODE_PATH=/private/tmp/claude-503/s/766124109821/scratchpad/tools/node_modules
 *   export PW_CHROME=/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell
 *   node tools/check/scale-report.cjs http://127.0.0.1:8799 [--path /] [--path '/?test=1'] \
 *        [--eval '<expression JS attendue après chargement>'] [--only wide,portrait,low] [--json out.json] [--verbose]
 *
 * Pour chaque disposition (wide, portrait, low) et chaque viewport, à DPR 2, en headless (aucune fenêtre) :
 *   - lit chaque <img> et, pour chaque élément et ses ::before / ::after, chaque calque
 *     background-image et le border-image (images raster ; SVG ignorés) ;
 *   - calcule l'échelle effective = px d'écran ÷ px natifs (axe le plus étiré) :
 *       <img> : taille rendue (object-fit compris) ;
 *       background : background-size résolu sur la zone d'origine ;
 *       border-image : largeur dessinée ÷ slice pour chaque côté non nul (coins, bouts des 3-slices) —
 *       l'étirement voulu du centre et des bords d'un 9-slice n'est pas compté (affiché en info) ;
 *   - échoue sur toute valeur > 1,0 absente de la liste d'autorisations, ou > valeur autorisée + 5 % ;
 *   - assertion de l'amendement 1 : tout sprite player-* a une taille CSS rendue
 *     <= naturelle × k (wide, k = largeur de scène ÷ 1672) et <= naturelle ÷ 2 (portrait, low).
 * Code de sortie 1 en cas d'échec. Fichier .cjs : le dépôt est en ESM et l'ESM ignore NODE_PATH.
 */
'use strict';
const fs = require('fs');
const { chromium } = require('playwright-core');

const DPR = 2;
const TOL = 1.05;           // marge de 5 % sur les valeurs autorisées
const EPS = 1.005;          // arrondis de mise en page pour le plafond 1,0
const SCENE_W = 1672, SCENE_H = 941;
const CHROME = process.env.PW_CHROME ||
  '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';

const VIEWPORTS = {
  wide: [[1280, 720], [1440, 900], [1512, 982], [1920, 1080]],
  portrait: [[390, 844], [430, 932], [768, 1024]],
  low: [[844, 390], [932, 430]],
};

/* Liste d'autorisations (PLAN 6.3, tableau recalculé depuis le prototype final à l'intégration).
 * wide : ratio = taille posée ÷ native en px de scène ; valeur autorisée = ratio × k × DPR (+5 %),
 *        ce qui reproduit chaque colonne du tableau (k = 0,765 / 0,861 / 0,904 / 1).
 * portrait, low : valeur autorisée fixe à DPR 2 (+5 %). Tout ce qui n'est pas listé : plafond 1,0. */
const ALLOW = {
  wide: [
    { re: /^bg-desktop$/, ratio: 1.0, why: 'scène native 1672' },
    { re: /^player-/, ratio: 1.0, why: 'panneau planche C à 1:1 (amendement 1)' },
    { re: /^score-panel-bg$/, ratio: 881 / 775, why: '340×775 -> 340×881' },
    { re: /^score-(herald|lettrine|title|ornament-top|separator)$/, ratio: 1.0, why: '1:1' },
    { re: /^nav-tab-(active|inactive)$/, ratio: 0.85, why: '200 -> 170' },
    { re: /^nav-column-full$/, ratio: 54 / 64, why: '64 -> 54' },
    { re: /^nav-pointer$/, ratio: 0.85, why: '144 -> 122 (proto, hors tableau du plan)' },
    { re: /^ribbon-parchment$/, ratio: 300 / 267, why: '267 -> 300' },
    { re: /^shield-/, ratio: 76 / 93, why: '93 -> 76' },
    { re: /^gain-/, ratio: 540 / 691, why: '691 -> 540' },
    { re: /^swatch-brown$/, ratio: 76 / 115, why: '115 -> 76' },
    { re: /^plate-gray$/, ratio: 170 / 261, why: '261 -> 170' },
    { re: /^plate-blue-long$/, ratio: 330 / 642, why: '642 -> 330' },
    { re: /^plate-brown$/, ratio: 18 / 28, why: 'slice 28 -> 18 (proto, hors tableau du plan)' },
    { re: /^frame-parchment$/, ratio: 22 / 28, why: 'slice 28 -> 22 (proto, hors tableau du plan)' },
    { re: /^ornament-star$/, ratio: 20 / 34, why: '34 -> 20 (proto, hors tableau du plan)' },
    { re: /^ornament-fleur$/, ratio: 30 / 49, why: '49 -> 30 (proto, hors tableau du plan)' },
  ],
  portrait: [
    { re: /^nav-tab-active$/, max: 1.21, why: '182 -> 93–110 CSS, pas de source plus fine' },
  ],
  low: [],
};

function parseArgs(argv) {
  const o = { base: null, paths: [], evals: [], only: null, json: null, verbose: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--path') o.paths.push(argv[++i]);
    else if (a === '--eval') o.evals.push(argv[++i]);
    else if (a === '--only') o.only = argv[++i].split(',');
    else if (a === '--json') o.json = argv[++i];
    else if (a === '--verbose') o.verbose = true;
    else if (!o.base && /^https?:\/\//.test(a)) o.base = a.replace(/\/$/, '');
    else throw new Error(`argument inconnu : ${a}`);
  }
  if (!o.base) throw new Error('usage : scale-report.cjs <http://hôte:port> [--path /…] [--eval js] [--only wide,portrait,low]');
  if (!o.paths.length) o.paths.push('/');
  return o;
}

// Disposition attendue d'après le viewport (PLAN 2.1), si body[data-layout] est absent.
function expectedLayout(w, h) {
  if (h > w || w / h < 5 / 4) return 'portrait';
  return h < 600 ? 'low' : 'wide';
}

/* --------------------------- collecte dans la page (sérialisée) --------------------------- */
async function collectInPage() {
  const num = (v) => parseFloat(v) || 0;
  const urlsOf = (v) => {
    const out = [];
    const re = /url\((['"]?)(.*?)\1\)/g;
    let m;
    while ((m = re.exec(v || ''))) out.push(m[2]);
    return out;
  };
  // découpe une liste CSS au premier niveau de virgules
  const splitTop = (v) => {
    const out = []; let depth = 0, cur = '';
    for (const ch of v || '') {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  };
  const records = [];
  const all = document.querySelectorAll('body, body *');
  for (const el of all) {
    const rect = el.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) continue;
    const ow = el.offsetWidth || rect.width, oh = el.offsetHeight || rect.height;
    const tscale = Math.max(rect.width / ow || 1, rect.height / oh || 1);
    const csEl = getComputedStyle(el);
    const label = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
      (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '');

    if (el.tagName === 'IMG' && (el.currentSrc || el.src)) {
      records.push({ kind: 'img', el: label, url: el.currentSrc || el.src, w: el.clientWidth || ow, h: el.clientHeight || oh,
        fit: csEl.objectFit, tscale });
    }
    for (const pseudo of [null, '::before', '::after']) {
      const cs = pseudo ? getComputedStyle(el, pseudo) : csEl;
      if (pseudo && (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none')) continue;
      const bw = { t: num(cs.borderTopWidth), r: num(cs.borderRightWidth), b: num(cs.borderBottomWidth), l: num(cs.borderLeftWidth) };
      const pad = { t: num(cs.paddingTop), r: num(cs.paddingRight), b: num(cs.paddingBottom), l: num(cs.paddingLeft) };
      // boîte de bordure : élément -> offset ; pseudo -> largeur calculée si résolue, sinon boîte du parent (inset: 0)
      let boxW = ow, boxH = oh, boxFrom = 'element';
      if (pseudo) {
        const pw = cs.width, ph = cs.height;
        if (/px$/.test(pw) && /px$/.test(ph)) {
          boxW = num(pw); boxH = num(ph); boxFrom = 'pseudo';
          if (cs.boxSizing !== 'border-box') { boxW += bw.l + bw.r + pad.l + pad.r; boxH += bw.t + bw.b + pad.t + pad.b; }
        } else boxFrom = 'parent';
      }
      const where = label + (pseudo || '');
      // calques de fond
      const layers = splitTop(cs.backgroundImage);
      const sizes = splitTop(cs.backgroundSize);
      const origins = splitTop(cs.backgroundOrigin);
      layers.forEach((layer, i) => {
        const u = urlsOf(layer)[0];
        if (!u || !/^url\(/.test(layer)) return;
        const origin = origins[i % origins.length] || 'padding-box';
        let aw = boxW, ah = boxH;
        if (origin !== 'border-box') { aw -= bw.l + bw.r; ah -= bw.t + bw.b; }
        if (origin === 'content-box') { aw -= pad.l + pad.r; ah -= pad.t + pad.b; }
        records.push({ kind: 'bg', el: where, url: u, aw, ah, size: sizes[i % sizes.length] || 'auto', tscale, boxFrom });
      });
      // border-image
      const bis = urlsOf(cs.borderImageSource)[0];
      if (bis && cs.borderImageSource.trim().startsWith('url(')) {
        records.push({ kind: 'border', el: where, url: bis, slice: cs.borderImageSlice, width: cs.borderImageWidth,
          bw, boxW, boxH, tscale, boxFrom });
      }
    }
  }
  // tailles naturelles
  const uniq = [...new Set(records.map((r) => r.url))];
  const natural = {};
  await Promise.all(uniq.map((u) => new Promise((res) => {
    const im = new Image();
    im.onload = () => { natural[u] = { w: im.naturalWidth, h: im.naturalHeight }; res(); };
    im.onerror = () => { natural[u] = null; res(); };
    im.src = u;
  })));
  // dimension de scène (wide)
  let scene = null;
  const cands = [...document.querySelectorAll('[data-scene], .scene')];
  if (!cands.length) {
    for (const el of document.querySelectorAll('body *')) {
      if (getComputedStyle(el).containerType === 'size') cands.push(el);
    }
  }
  for (const el of cands) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && Math.abs(r.width / r.height - 1672 / 941) < 0.02 && (!scene || r.width > scene.w)) {
      scene = { w: r.width, h: r.height, sel: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className ? '.' + String(el.className).trim().split(/\s+/).join('.') : '') };
    }
  }
  return { records, natural, scene, layout: document.body.dataset.layout || null, dpr: devicePixelRatio };
}

/* --------------------------- calcul des échelles (Node) --------------------------- */
function nameOf(url) {
  const p = new URL(url, 'http://x/').pathname;
  return decodeURIComponent(p.split('/').pop()).replace(/\.[a-z0-9]+$/i, '');
}
const isVector = (url) => /\.svg(\?|#|$)/i.test(url) || /^data:image\/svg/i.test(url);

function bgRendered(size, aw, ah, nw, nh) {
  const s = size.trim();
  if (s === 'cover' || s === 'contain') {
    const k = (s === 'cover' ? Math.max : Math.min)(aw / nw, ah / nh);
    return [nw * k, nh * k];
  }
  const parts = s.split(/\s+/);
  const one = (v, area) => (v === 'auto' || v === undefined ? null : v.endsWith('%') ? parseFloat(v) / 100 * area : parseFloat(v));
  let w = one(parts[0], aw), h = one(parts[1] === undefined ? 'auto' : parts[1], ah);
  if (w == null && h == null) return [nw, nh];
  if (w == null) w = h * nw / nh;
  if (h == null) h = w * nh / nw;
  return [w, h];
}

function borderScale(r, nw, nh) {
  const sl = r.slice.replace('fill', '').trim().split(/\s+/).map((v, i) => {
    if (v.endsWith('%')) return parseFloat(v) / 100 * (i % 2 === 0 ? nh : nw);
    return parseFloat(v);
  });
  const [st, sr, sb, sL] = [sl[0], sl[1] ?? sl[0], sl[2] ?? sl[0], sl[3] ?? sl[1] ?? sl[0]];
  const wv = r.width.trim().split(/\s+/);
  const wl = [wv[0], wv[1] ?? wv[0], wv[2] ?? wv[0], wv[3] ?? wv[1] ?? wv[0]];
  const sides = ['t', 'r', 'b', 'l'], slices = [st, sr, sb, sL];
  const drawn = wl.map((v, i) => {
    if (v === 'auto') return slices[i];
    if (v.endsWith('px')) return parseFloat(v);
    if (v.endsWith('%')) return parseFloat(v) / 100 * (i % 2 === 0 ? r.boxH : r.boxW);
    return parseFloat(v) * r.bw[sides[i]]; // nombre : multiple de border-width
  });
  const parts = [];
  drawn.forEach((d, i) => { if (slices[i] > 0) parts.push(d / slices[i]); });
  // bouts d'un 3-slice : la dimension pleine du sprite est peinte telle quelle
  if (st === 0 && sb === 0 && (sL > 0 || sr > 0)) parts.push((r.boxH - drawn[0] - drawn[2]) / nh);
  if (sL === 0 && sr === 0 && (st > 0 || sb > 0)) parts.push((r.boxW - drawn[1] - drawn[3]) / nw);
  const midW = nw - sL - sr, midH = nh - st - sb;
  const middle = Math.max(midW > 2 ? (r.boxW - drawn[1] - drawn[3]) / midW : 0, midH > 2 ? (r.boxH - drawn[0] - drawn[2]) / midH : 0);
  return { scale: parts.length ? Math.max(...parts) : 0, middle };
}

function evaluate(page, ctx) {
  const rows = [];
  for (const r of page.records) {
    if (isVector(r.url)) continue;
    const nat = page.natural[r.url];
    if (!nat || !nat.w) { rows.push({ ...r, name: nameOf(r.url), error: 'image non chargée' }); continue; }
    let css, middle = null;
    if (r.kind === 'img') {
      const sx = r.w / nat.w, sy = r.h / nat.h;
      css = r.fit === 'contain' || r.fit === 'scale-down' ? Math.min(sx, sy) : Math.max(sx, sy);
      if (r.fit === 'none') css = 1;
    } else if (r.kind === 'bg') {
      const [w, h] = bgRendered(r.size, r.aw, r.ah, nat.w, nat.h);
      css = Math.max(w / nat.w, h / nat.h);
    } else {
      const b = borderScale(r, nat.w, nat.h);
      css = b.scale; middle = b.middle;
    }
    css *= r.tscale || 1;
    rows.push({ kind: r.kind, el: r.el, url: r.url, name: nameOf(r.url), natW: nat.w, natH: nat.h,
      css, eff: css * ctx.dpr, middle, boxFrom: r.boxFrom });
  }
  return rows;
}

function judge(rows, ctx) {
  const fails = [];
  for (const row of rows) {
    if (row.error) { fails.push({ ...row, why: row.error }); continue; }
    const rules = ALLOW[ctx.layout] || [];
    const rule = rules.find((x) => x.re.test(row.name));
    let allowed = 1.0 * EPS, src = 'plafond 1,0';
    if (rule) {
      const v = rule.ratio != null ? rule.ratio * ctx.k * ctx.dpr : rule.max;
      allowed = Math.max(1.0 * EPS, v * TOL);
      src = `autorisé ${v.toFixed(2)} (${rule.why}) +5 %`;
    }
    row.allowed = allowed;
    if (row.eff > allowed) fails.push({ ...row, why: `échelle ${row.eff.toFixed(2)} > ${src}` });
    if (/^player-/.test(row.name)) {
      const cap = ctx.layout === 'wide' ? ctx.k : 0.5;
      if (row.css > cap * 1.01) {
        fails.push({ ...row, why: `player-* : CSS ${row.css.toFixed(3)} × naturelle > ${ctx.layout === 'wide' ? `k = ${ctx.k.toFixed(3)}` : '1/2'} (amendement 1)` });
      }
    }
  }
  return fails;
}

async function main() {
  const opt = parseArgs(process.argv);
  if (!fs.existsSync(CHROME)) throw new Error(`Chromium headless introuvable : ${CHROME}`);
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const report = [];
  let failed = 0;
  try {
    for (const [want, list] of Object.entries(VIEWPORTS)) {
      if (opt.only && !opt.only.includes(want)) continue;
      for (const [w, h] of list) {
        for (const p of opt.paths) {
          const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DPR, serviceWorkers: 'block' });
          const page = await context.newPage();
          const url = opt.base + p;
          const tag = `${want} ${w}×${h} ${p}`;
          try {
            await page.goto(url, { waitUntil: 'load', timeout: 30000 });
            await page.evaluate(() => document.fonts && document.fonts.ready);
            for (const ex of opt.evals) await page.evaluate(ex);
            await page.waitForTimeout(400);
            const data = await page.evaluate(collectInPage);
            const layout = data.layout || expectedLayout(w, h);
            const cap = data.dpr >= 1.5 ? 1 : 2090 / SCENE_W;
            const kFormula = Math.min(w / SCENE_W, h / SCENE_H, cap);
            const k = data.scene ? data.scene.w / SCENE_W : kFormula;
            const ctx = { layout, k, dpr: data.dpr };
            const rows = evaluate(data, ctx);
            const fails = judge(rows, ctx);
            // PLAN 2.1 / 6.3 : scène plafonnée à 1672 px CSS à >= 1,5 dppx (colonne « k 1, cap »)
            if (layout === 'wide' && data.scene && data.dpr >= 1.5 && k > EPS) {
              fails.push({ name: '(scène)', kind: 'scene', el: data.scene.sel, why: `largeur ${data.scene.w.toFixed(0)} px CSS > 1672 à ${data.dpr} dppx (k = ${k.toFixed(3)})` });
            }
            failed += fails.length;
            const notes = [];
            if (data.layout && data.layout !== want) notes.push(`data-layout = ${data.layout} (attendu ${want})`);
            if (!data.layout) notes.push('body[data-layout] absent : disposition déduite du viewport');
            if (layout === 'wide') notes.push(data.scene ? `k = ${k.toFixed(3)} mesuré sur ${data.scene.sel}` : `k = ${k.toFixed(3)} (formule, aucune scène trouvée)`);
            const maxBy = {};
            for (const r of rows) if (!r.error && (!maxBy[r.name] || r.eff > maxBy[r.name].eff)) maxBy[r.name] = r;
            console.log(`\n== ${tag}  [${layout}]  ${rows.length} usages raster, ${Object.keys(maxBy).length} sprites${notes.length ? '  — ' + notes.join(' ; ') : ''}`);
            if (opt.verbose) {
              for (const r of Object.values(maxBy).sort((a, b) => b.eff - a.eff)) {
                console.log(`   ${r.eff.toFixed(2).padStart(5)}  ${r.name.padEnd(26)} ${r.kind.padEnd(6)} ${r.el}${r.middle ? `  (centre ×${r.middle.toFixed(2)})` : ''}${r.boxFrom === 'parent' ? '  (boîte du parent)' : ''}`);
              }
            }
            for (const f of fails) console.log(`   ÉCHEC  ${f.name.padEnd(26)} ${f.kind.padEnd(6)} ${f.el} : ${f.why}`);
            if (!fails.length) console.log('   OK');
            report.push({ viewport: [w, h], path: p, want, layout, k, dpr: data.dpr, scene: data.scene, notes,
              usages: rows.map(({ url, ...r }) => r), fails: fails.map(({ url, ...f }) => f) });
          } catch (e) {
            failed++;
            console.log(`\n== ${tag}\n   ÉCHEC  chargement : ${e.message.split('\n')[0]}`);
            report.push({ viewport: [w, h], path: p, want, error: e.message });
          } finally {
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify(report, null, 2));
  console.log(failed ? `\nscale-report : ${failed} échec(s)` : '\nscale-report : tout est dans les seuils');
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(`ÉCHEC : ${e.message}`); process.exit(1); });

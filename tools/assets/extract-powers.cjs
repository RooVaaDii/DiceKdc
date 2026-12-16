#!/usr/bin/env node
/* Icônes des pouvoirs : planche de Romain (1905 × 825, RGB, fond brun sombre) -> img/v2/pw-<id>.webp
 *
 *   NODE_PATH=/private/tmp/claude-503/s/766124109821/scratchpad/tools/node_modules \
 *   node tools/assets/extract-powers.cjs \
 *     [--sheet /Users/vadillo_r/Documents/Perso/Dev/KCDICE/assets/E76186D6-16C1-46E6-B8C8-1B58E85CC287.png] \
 *     [--out img/v2] [--debug <dossier>] [--dry]
 *
 * Étapes :
 *   1. fond local B(x,y) : moyenne floue (normalisée) des pixels jugés « fond » (le fond a une
 *      texture et un vignettage, une couleur unique ne suffit pas) ;
 *   2. d = distance couleur au fond local ; noyau = composantes connexes de d > T_HI dans la case de
 *      l'icône, hors bandeau de texte (nom imprimé), filets horizontaux et rubans de rangée ;
 *   3. alpha = rampe de d entre T_LO et T_HI au voisinage du noyau (bord doux EDGE px, intérieur
 *      opaque). Les zones sombres enfermées dans l'icône : retirées si leur couleur est celle du fond
 *      (jours entre les rayons, maillons, ailes), rendues opaques sinon (intérieur sombre d'un dessin) ;
 *      la lueur brune du fond autour des icônes (même teinte, plus claire) est escomptée ;
 *   4. dématage : F = (P − (1 − α)·B) / α sur les pixels semi-transparents (pas de liseré brun) ;
 *   5. toile carrée SIZE × SIZE, icône centrée, à l'échelle native ; réduite (jamais agrandie)
 *      seulement si elle dépasse SIZE − 2·PAD.
 * Met à jour les entrées pw-*.webp de img/v2/manifest.json (les autres entrées sont conservées).
 *
 * Fichier .cjs + require : le dépôt est "type": "module" et l'ESM ignore NODE_PATH.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_SHEET = '/Users/vadillo_r/Documents/Perso/Dev/KCDICE/assets/E76186D6-16C1-46E6-B8C8-1B58E85CC287.png';

const SIZE = 192; // côté de la toile livrée (px) ; = powerIconSize dans js/sprites.js
const PAD = 4;
const Q = 90;
const ALPHA_Q = 100;
const T_LO = 14; // d <= T_LO : fond
const T_HI = 42; // d >= T_HI : icône
const GLOW = 1.4; // lueur du fond : éclaircissement escompté le long de l'axe du fond (× |B|) …
const GLOW_PERP = 12; // … seulement si l'écart de teinte (perp) reste sous ce seuil
const EDGE = 2; // largeur (px) du bord doux, dans la silhouette
const SLIT = 1; // fentes de fond de largeur <= 2·SLIT px entre deux pièces : comblées
const CLOSE = 3; // rayon de fermeture de la silhouette (px) pour juger l'enfermement
const T_HOLE = 13; // zone enfermée = fond si d moyenne < T_HOLE …
const T_HOLE_PLAIN = 24; // … ET distance pleine moyenne < T_HOLE_PLAIN (sinon : aplat de l'icône)

// Options par case (réglées à l'œil sur cette planche, voir le compte rendu de l'extraction) :
//   solid / solidPoly : disques [cx, cy, r] / polygones forcés opaques (px de planche) ;
//   close : rayon de fermeture propre ; noHoles : aucune zone enfermée n'est du fond.
// Rangées : y0..y1 = bande de l'icône (entre le filet du haut et le nom imprimé, inclus),
// cases = [id, x0, x1 (inclusifs), options] dans l'ordre de la planche.
const ROWS = [
  { y0: 37, y1: 177, labelTop: 178, cells: [
    ['forgeron', 355, 550, { solidPoly: [[[466, 119], [497, 119], [497, 132], [487, 137], [478, 140], [466, 141]]] }], ['percepteur', 596, 762], ['mendiant', 811, 990], ['prieur', 1046, 1178],
    ['menestrel', 1240, 1430], ['fortune', 1440, 1650], ['ange', 1658, 1865]] },
  { y0: 230, y1: 373, labelTop: 373, cells: [
    ['alchimiste', 385, 540], ['porte', 605, 772], ['tricheur', 827, 1015], ['usurier', 1091, 1278],
    ['chevalier', 1357, 1562], ['voleur', 1622, 1808, { close: 10, noHoles: true }]] },
  { y0: 420, y1: 545, labelTop: 545, cells: [
    ['heraut', 380, 610], ['plombe', 736, 980, { solid: [[908, 487, 52]] }], ['fou', 1105, 1362], ['sorciere', 1524, 1756, { close: 10, noHoles: true }]] },
  { y0: 592, y1: 760, labelTop: 751, cells: [
    ['jumeau', 374, 618], ['seigneur', 736, 980], ['mage', 1077, 1376], ['dragon', 1455, 1830]] },
];
// Filets horizontaux (y inclus) : jamais dans une icône.
const RULES = [[29, 36], [222, 229], [412, 419], [584, 591], [789, 796]];

function args(argv) {
  const o = { sheet: DEFAULT_SHEET, out: 'img/v2', debug: null, dry: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry') o.dry = true;
    else if (a === '--sheet' || a === '--out' || a === '--debug') o[a.slice(2)] = argv[++i];
    else throw new Error(`argument inconnu : ${a}`);
  }
  o.out = path.resolve(ROOT, o.out);
  return o;
}

// Flou boîte séparable (rayon r), sur Float32Array w × h ; 3 passes ≈ gaussienne.
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let s = 0;
    for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = s;
      s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = s;
      s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}
const blur3 = (a, w, h, r) => boxBlur(boxBlur(boxBlur(a, w, h, r), w, h, r), w, h, r);

function dilate(mask, w, h, r) {
  let cur = mask;
  for (let k = 0; k < r; k++) {
    const nx = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (cur[i] || (x > 0 && cur[i - 1]) || (x < w - 1 && cur[i + 1]) || (y > 0 && cur[i - w]) || (y < h - 1 && cur[i + w])) nx[i] = 1;
    }
    cur = nx;
  }
  return cur;
}

function erode(mask, w, h, r) {
  const inv = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) inv[i] = mask[i] ? 0 : 1;
  const d = dilate(inv, w, h, r);
  for (let i = 0; i < w * h; i++) inv[i] = d[i] ? 0 : 1;
  return inv;
}

// Fermeture morphologique ; le dehors de la case compte comme fond (marge de r px).
function closing(mask, w, h, r) {
  const W2 = w + 2 * r, H2 = h + 2 * r;
  const m = new Uint8Array(W2 * H2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[(y + r) * W2 + x + r] = mask[y * w + x];
  const c = erode(dilate(m, W2, H2, r), W2, H2, r);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = c[(y + r) * W2 + x + r];
  return out;
}

// Composantes connexes (8-connexité) d'un masque ; renvoie { lab, comps:[{n, x0,y0,x1,y1, border, sum}] }.
function components(mask, w, h, val) {
  const lab = new Int32Array(w * h).fill(-1);
  const comps = [];
  const stack = new Int32Array(w * h);
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || lab[s] >= 0) continue;
    const id = comps.length;
    const c = { n: 0, x0: w, y0: h, x1: -1, y1: -1, border: false, sum: 0, edges: '' };
    let sp = 0;
    stack[sp++] = s; lab[s] = id;
    while (sp) {
      const i = stack[--sp];
      const x = i % w, y = (i / w) | 0;
      c.n++; c.sum += val ? val[i] : 0;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        c.border = true;
        const e = x === 0 ? 'l' : x === w - 1 ? 'r' : y === 0 ? 't' : 'b';
        if (!c.edges.includes(e)) c.edges += e;
      }
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (mask[j] && lab[j] < 0) { lab[j] = id; stack[sp++] = j; }
      }
    }
    comps.push(c);
  }
  return { lab, comps };
}

// Fond local B (normalisée : moyenne floue des pixels de poids 1), à deux échelles : r = 12 près du fond,
// r = 45 au cœur des grandes icônes où aucun pixel de fond n'est proche. Puis distance « fond » d.
function bgModel(ch, wgt, W, H, med) {
  const N = W * H;
  const scales = [12, 45].map((r) => {
    const wB = blur3(wgt, W, H, r);
    const full = Math.pow(2 * r + 1, 6);
    const b = ch.map((a) => { const m = new Float32Array(N); for (let i = 0; i < N; i++) m[i] = a[i] * wgt[i]; return blur3(m, W, H, r); });
    return { wB, full, b };
  });
  const bg = [0, 1, 2].map(() => new Float32Array(N));
  for (let i = 0; i < N; i++) {
    const [s, l] = scales;
    const fs_ = s.wB[i] / s.full, fl = l.wB[i] / l.full;
    const k = Math.min(1, fs_ / 0.15); // part de l'échelle fine
    for (let c = 0; c < 3; c++) {
      const vs = s.wB[i] > 1e-6 ? s.b[c][i] / s.wB[i] : med[c];
      const vl = fl > 1e-6 ? l.b[c][i] / l.wB[i] : med[c];
      bg[c][i] = k * vs + (1 - k) * vl;
    }
  }
  // Distance « fond » : P est décomposé sur l'axe de la couleur du fond B (P = t·B + perp). Le fond est
  // éclairé par endroits autour des icônes (lueur brune, même teinte, jusqu'à ≈ 2,5 × B) : cet
  // éclaircissement le long de l'axe est escompté jusqu'à GLOW × |B|. L'assombrissement (contours et
  // ombres propres aux icônes) et tout écart de teinte (perp >= GLOW_PERP) gardent la distance pleine.
  const dist = new Float32Array(N), plain = new Float32Array(N), perpA = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const b0 = bg[0][i], b1 = bg[1][i], b2 = bg[2][i];
    const bb = b0 * b0 + b1 * b1 + b2 * b2 || 1, nb = Math.sqrt(bb);
    const p0 = ch[0][i], p1 = ch[1][i], p2 = ch[2][i];
    const t = (p0 * b0 + p1 * b1 + p2 * b2) / bb;
    const perp = Math.hypot(p0 - t * b0, p1 - t * b1, p2 - t * b2);
    const along = (t - 1) * nb;
    plain[i] = Math.hypot(p0 - b0, p1 - b1, p2 - b2);
    perpA[i] = perp;
    dist[i] = along > 0 && perp < GLOW_PERP ? Math.hypot(perp, Math.max(0, along - GLOW * nb)) : plain[i];
  }
  return { bg, dist, plain, perp: perpA };
}

// Alpha d'une case. outside[i] = 1 : pixel de fond relié au bord de la case.
// Zones enfermées : du fond si leurs deux distances moyennes sont faibles (d escomptée < T_HOLE ET
// distance pleine < T_HOLE_PLAIN) ; un aplat brun d'icône (le pique de l'as) a la teinte de la lueur du
// fond mais une distance pleine bien plus forte.
function cellAlpha(row, id, cx0, cx1, { dist, plain, perp }, W, extra) {
  const x0 = cx0, y0 = row.y0, w = cx1 - cx0 + 1, h = row.y1 - row.y0 + 1;
  const D = new Float32Array(w * h), P = new Float32Array(w * h), Q = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gy = y0 + y;
    const onRule = RULES.some(([a, b]) => gy >= a && gy <= b);
    D[y * w + x] = onRule ? 0 : dist[gy * W + x0 + x];
    P[y * w + x] = onRule ? 0 : plain[gy * W + x0 + x];
    Q[y * w + x] = onRule ? 0 : perp[gy * W + x0 + x];
  }
  // 2. noyau : composantes fortes ne touchant pas le bord de la case
  const strong = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) strong[i] = D[i] >= T_HI ? 1 : 0;
  const { lab, comps } = components(strong, w, h);
  // gardées : pas collées à gauche/droite (voisin, ruban) ni en bas (nom imprimé) ; pas entièrement
  // dans le bandeau du nom ; pas un éclat de filet (petite composante collée sous un filet)
  const ruleBottom = Math.max(...RULES.map(([, b]) => b).filter((b) => b < y0 + 2));
  const keep = comps.map((c) => {
    if (/[lrb]/.test(c.edges)) return false;
    if (y0 + c.y0 >= row.labelTop) return false;
    if (c.n < 400 && y0 + c.y1 <= ruleBottom + 12) return false;
    return true;
  });
  const core = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (lab[i] >= 0 && keep[lab[i]]) core[i] = 1;
  const near = dilate(core, w, h, 3);

  // 3. alpha
  const A = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (core[i]) A[i] = 1;
    else if (near[i]) { const t = (D[i] - T_LO) / (T_HI - T_LO); A[i] = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }
  }
  // zones faibles (A < 0,5) : celles reliées au bord = fond ; enfermées = fond ou intérieur. Le lien
  // avec le bord passe hors de la fermeture (rayon CLOSE) de la silhouette : une face sombre ouverte par
  // une fente de 1–2 px (capuche du Voleur) compte comme enfermée et est jugée à la couleur.
  const solidM = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solidM[i] = A[i] >= 0.5 ? 1 : 0;
  const cr = extra.close || CLOSE;
  const closed = closing(solidM, w, h, cr);
  const open = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) open[i] = A[i] < 0.5 && !closed[i] ? 1 : 0;
  const op = components(open, w, h);
  const weak = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) weak[i] = A[i] < 0.5 && !(op.lab[i] >= 0 && op.comps[op.lab[i]].border) ? 1 : 0;
  // weak = pixels faibles NON reliés au bord : composantes enfermées
  const wk = components(weak, w, h, D);
  const wkP = components(weak, w, h, P);
  const wkQ = components(weak, w, h, Q); // (perp : statistique de réglage, PW_DEBUG)
  let filled = 0, holes = 0;
  const isHole = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const l = wk.lab[i];
    if (l < 0) continue;
    const c = wk.comps[l];
    const mean = c.sum / c.n, meanP = wkP.comps[l].sum / c.n, meanQ = wkQ.comps[l].sum / c.n;
    // PW_DEBUG=<id> : statistiques des zones enfermées
    if (process.env.PW_DEBUG === id && !c._dbg && c.n > 8) { c._dbg = 1; console.log(id, 'zone', x0 + c.x0, y0 + c.y0, 'n', c.n, 'd', mean.toFixed(1), 'plain', meanP.toFixed(1), 'perp', meanQ.toFixed(1)); }
    if (extra.noHoles || mean >= T_HOLE || meanP >= T_HOLE_PLAIN || c.n <= 2) { A[i] = 1; if (!c._f) { c._f = 1; filled++; } }
    else { isHole[i] = 1; if (!c._h) { c._h = 1; holes++; } }
  }
  // intérieur : opaque au-delà de EDGE px du fond (dehors ou jour) ; la rampe ne reste qu'au bord, sinon
  // les aplats sombres (enclume, capuche, bord du chapeau) seraient semi-transparents
  const bgR = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) bgR[i] = isHole[i] || (op.lab[i] >= 0 && op.comps[op.lab[i]].border) ? 1 : 0;
  // fentes de fond de 1–2 px entre deux pièces (joint corps/talon de l'enclume) : rendues opaques, elles
  // gardent leur brun sombre d'origine (un joint sombre) au lieu de laisser un fil transparent
  const er = erode(bgR, w, h, SLIT), opened = dilate(er, w, h, SLIT);
  const nearIcon = dilate(solidM, w, h, 1);
  let slits = 0;
  for (let i = 0; i < w * h; i++) {
    if (bgR[i] && !opened[i] && nearIcon[i]) { bgR[i] = 0; A[i] = 1; slits++; }
  }
  const band = dilate(bgR, w, h, EDGE);
  for (let i = 0; i < w * h; i++) if (!band[i]) A[i] = 1;
  // disques pleins imposés (solid : [cx, cy, r] en px de planche) : face d'ombre d'un volume qui se
  // fond dans le fond (le boulet du Plombé), indiscernable du fond à la couleur
  for (const [cx, cy, r] of extra.solid || []) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = Math.hypot(x0 + x - cx, y0 + y - cy);
      const a = k <= r - 1 ? 1 : k >= r + 1 ? 0 : (r + 1 - k) / 2;
      if (a > A[y * w + x]) A[y * w + x] = a;
    }
  }
  // polygones pleins imposés (solidPoly, px de planche) : même cas, face plane (talon de l'enclume)
  for (const poly of extra.solidPoly || []) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x0 + x + 0.5, Y = y0 + y + 0.5;
      let inside = false;
      for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
        const [xa, ya] = poly[a], [xb, yb] = poly[b];
        if ((ya > Y) !== (yb > Y) && X < ((xb - xa) * (Y - ya)) / (yb - ya) + xa) inside = !inside;
      }
      if (inside) A[y * w + x] = 1;
    }
  }
  const outside = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (op.lab[i] >= 0 && op.comps[op.lab[i]].border) outside[i] = 1;
  return { id, x0, y0, w, h, A, holes, filled, outside };
}

async function main() {
  const opt = args(process.argv);
  const { data, info } = await sharp(opt.sheet).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  if (W !== 1905 || H !== 825) throw new Error(`planche inattendue : ${W}×${H} (attendu 1905×825)`);
  const N = W * H;

  // 1. fond local, en deux passes : la passe 1 prend pour fond tout pixel proche du brun médian ; la
  // passe 2 n'utilise plus que le fond situé HORS des silhouettes trouvées en passe 1 (un aplat sombre
  // dans une icône, le pique de l'as par exemple, ne doit pas servir de fond).
  const ch = [0, 1, 2].map((c) => { const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = data[i * 3 + c]; return a; });
  const med = [29, 16, 11]; // fond médian mesuré sur la planche
  const fg0 = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (Math.hypot(ch[0][i] - med[0], ch[1][i] - med[1], ch[2][i] - med[2]) > 20) fg0[i] = 1;
  }
  const fgD = dilate(fg0, W, H, 6);
  const wgt1 = new Float32Array(N);
  for (let i = 0; i < N; i++) wgt1[i] = fgD[i] ? 0 : 1;

  let pass = null;
  for (let p = 1; p <= 2; p++) {
    const wgt = p === 1 ? wgt1 : pass.wgt2;
    const { bg, dist, plain, perp } = bgModel(ch, wgt, W, H, med);
    const cells = [];
    const wgt2 = Float32Array.from(wgt1);
    for (const row of ROWS) for (const [id, cx0, cx1, extra] of row.cells) {
      const c = cellAlpha(row, id, cx0, cx1, { dist, plain, perp }, W, extra || {});
      cells.push(c);
      // intérieur des silhouettes : exclu du fond de la passe 2
      for (let i = 0; i < c.w * c.h; i++) if (!c.outside[i]) wgt2[(c.y0 + ((i / c.w) | 0)) * W + c.x0 + (i % c.w)] = 0;
    }
    pass = { bg, dist, cells, wgt2 };
  }
  const { bg } = pass;

  const results = [];
  const debugTiles = [];
  for (const cell of pass.cells) {
    const { id, x0, y0, w, h, A, holes, filled } = cell;
      // bbox
      let bx0 = w, by0 = h, bx1 = -1, by1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A[y * w + x] > 0.02) {
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
      }
      if (bx1 < 0) throw new Error(`${id} : aucune icône trouvée`);
      const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
      // touche-t-elle la case ? (icône coupée)
      const cut = bx0 <= 1 || by0 <= 1 || bx1 >= w - 2 || by1 >= h - 2;

      // 4. dématage -> RGBA
      const rgba = Buffer.alloc(bw * bh * 4);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        const li = (by0 + y) * w + bx0 + x;
        const gi = (y0 + by0 + y) * W + x0 + bx0 + x;
        const a = A[li];
        const o = (y * bw + x) * 4;
        for (let c = 0; c < 3; c++) {
          const p = data[gi * 3 + c];
          let v = p;
          if (a > 0 && a < 1) v = (p - (1 - a) * bg[c][gi]) / a;
          rgba[o + c] = a > 0 ? Math.max(0, Math.min(255, Math.round(v))) : 0;
        }
        rgba[o + 3] = Math.round(a * 255);
      }

      // 5. toile carrée
      const inner = SIZE - 2 * PAD;
      const scale = Math.min(1, inner / bw, inner / bh);
      let img = sharp(rgba, { raw: { width: bw, height: bh, channels: 4 } });
      let iw = bw, ih = bh;
      if (scale < 1) {
        iw = Math.max(1, Math.round(bw * scale)); ih = Math.max(1, Math.round(bh * scale));
        // premultiplied resize : sharp gère l'alpha (pas de liseré)
        img = sharp(await img.resize(iw, ih, { kernel: 'lanczos3', fit: 'fill' }).png().toBuffer());
      } else img = sharp(await img.png().toBuffer());
      const left = Math.floor((SIZE - iw) / 2), top = Math.floor((SIZE - ih) / 2);
      const canvas = sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: await img.png().toBuffer(), left, top }]);
      const png = await canvas.png().toBuffer();
      const webp = await sharp(png).webp({ quality: Q, alphaQuality: ALPHA_Q, effort: 6, smartSubsample: true }).toBuffer();
      const meta = await sharp(webp).metadata();
      if (meta.width !== SIZE || meta.height !== SIZE || !meta.hasAlpha) throw new Error(`${id} : sortie ${meta.width}×${meta.height} alpha=${meta.hasAlpha}`);
      results.push({
        id, file: `pw-${id}.webp`, bytes: webp.length, buf: webp, png,
        srcBox: [x0 + bx0, y0 + by0, bw, bh], scale: +scale.toFixed(4), holes, filled, cut,
      });
      if (opt.debug) debugTiles.push({ id, png });
  }

  console.log('file'.padEnd(22), 'box on sheet'.padEnd(22), 'scale'.padEnd(7), 'holes', 'filled', ' bytes');
  for (const r of results) {
    console.log(r.file.padEnd(22), r.srcBox.join(',').padEnd(22), String(r.scale).padEnd(7),
      String(r.holes).padStart(5), String(r.filled).padStart(6), String(r.bytes).padStart(7), r.cut ? '  TOUCHE LA CASE' : '');
  }
  const total = results.reduce((s, r) => s + r.bytes, 0);
  console.log(`\n${results.length} icônes ${SIZE}×${SIZE}, ${(total / 1024).toFixed(1)} KB`);

  if (opt.debug) {
    fs.mkdirSync(opt.debug, { recursive: true });
    for (const t of debugTiles) fs.writeFileSync(path.join(opt.debug, `pw-${t.id}.png`), t.png);
  }
  if (opt.dry) { console.log('(--dry : rien écrit)'); return; }

  fs.mkdirSync(opt.out, { recursive: true });
  for (const r of results) fs.writeFileSync(path.join(opt.out, r.file), r.buf);

  // manifeste : remplace les entrées pw-*, garde le reste
  const manPath = path.join(opt.out, 'manifest.json');
  const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
  const sheetRel = path.relative(path.resolve(ROOT, '..', '..'), opt.sheet);
  const srcMeta = fs.statSync(opt.sheet).size;
  man.files = man.files.filter((f) => !/^pw-/.test(f.file)).concat(results.map((r) => ({
    file: r.file, w: SIZE, h: SIZE, bytes: r.bytes,
    src: `${path.basename(opt.sheet)}#${r.srcBox.join(',')}`, srcW: r.srcBox[2], srcH: r.srcBox[3], srcBytes: srcMeta,
    q: Q, action: r.scale < 1 ? `extracted, reduced ×${r.scale}` : 'extracted (native)', group: 'powers',
  })));
  void sheetRel;
  man.totalBytes = man.files.reduce((s, f) => s + f.bytes, 0);
  let json = JSON.stringify(man, null, 2) + '\n';
  man.totalBytes += Buffer.byteLength(json);
  json = JSON.stringify(man, null, 2) + '\n';
  if (man.totalBytes > man.budgetBytes) throw new Error(`img/v2 dépasse le budget (${man.totalBytes} > ${man.budgetBytes})`);
  fs.writeFileSync(manPath, json);
  console.log(`écrit : ${path.relative(ROOT, opt.out)}/pw-*.webp + manifest.json (img/v2 total ${(man.totalBytes / 1024).toFixed(1)} KB)`);
}

main().catch((e) => { console.error(`ÉCHEC : ${e.stack || e.message}`); process.exit(1); });

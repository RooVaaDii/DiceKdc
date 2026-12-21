// Labo « Effets de bannière », second tour : propositions bâties sur la sélection de Romain
// (docs/profil/SELECTION-EFFETS-1.md). Même bannière de base et même présentation que labo-effets.html ;
// les dessins et la mécanique des calques viennent de labo-effets.js (exports en fin de fichier).
//
// L'emplacement (autour, par-dessus, dans le fond) se choisit effet par effet, selon ce qui le sert.
// Interdits tenus : rien ne suit le contour, aucune boule, rien de rond qui tourne hors des anneaux de runes,
// pas d'animateMotion ni d'offset-path. Animations en CSS (opacité, transform) ; seuls les anneaux de runes
// gardent leur startOffset SMIL.
import { liveShine } from '../../js/ui/plate.js';
import { RULE } from '../../js/unlocks.js';
import {
  EFFECTS, banner, defsHtml, setSize, A, T, rng, between, f1, esc, rim, glint, ember, embers, sparks, coals, cracks,
  flake, shafts, frost, flakeD, bank, spots, strike, bolt, edgeBolts, glyph, rune, runeRing, risingGlyphs, W,
} from './labo-effets.js';

/** Hauteur en cours (tenue en phase avec labo-effets.js par setSize). */
let H = 80;
const ref = (id, i) => EFFECTS.find((e) => e.id === id).levels[i];
/** Groupe animé par une keyframe propre à cette page (le2-<name>) ; .le-a porte durée, retard et boucle. */
const A2 = (name, v, inner, org = false) => `<g class="le-a le2-${name}${org ? ' le-o' : ''}" style="${Object.entries(v).map(([k, x]) => `--${k}:${typeof x === 'number' ? `${f1(x)}${{ t: 's', b: 's', x: 'px', y: 'px', x0: 'px', x1: 'px' }[k] ?? ''}` : x}`).join(';')}">${inner}</g>`;

/* ------------------------------------------------------------------ */
/* Braises : deux déclinaisons autour du niveau IV                     */
/* ------------------------------------------------------------------ */

function braises(p) {
  const r = rng(47);
  const big = Array.from({ length: p.big }, (_, k) => {
    const life = between(r, 4.4, 5.6);
    return A('rise', { t: life, b: -k * (5 / p.big), x: (r() - 0.5) * 20, y: -(H + 14) }, T(20 + (k * 260) / p.big + r() * 20, H + 2, A('pulse', { t: 0.7, b: -r() }, ember(p.bigS, '#ffc04a'), true)));
  }).join('');
  let ash = '';
  for (let k = 0; k < p.ash; k++) {
    const life = between(r, 5, 7);
    ash += A('fall', { t: life, b: -r() * life, x: 14, y: H + 10 }, T(between(r, 10, 290), -4, `<path d="M-1.3 -.7L1 -1.1L1.4 .8L-.9 1.2Z" fill="#8a7a74" fill-opacity=".8"/>`));
  }
  const glow = (rx, ry) => `<ellipse cx="150" cy="${H + 4}" rx="${rx}" ry="${ry}" fill="url(#le-hearth-r)"/>`;
  return {
    field: `<g opacity="${p.heat}">${A('breathe', { t: 2.8, lo: 0.5 }, `<rect x="0" y="${f1(H * p.top)}" width="300" height="${f1(H * (1 - p.top))}" fill="url(#le-hearth)"/>`)}${A('breathe', { t: 4.1, b: -1.4, lo: 0.3 }, `<ellipse cx="80" cy="${H}" rx="110" ry="${f1(H * 0.6)}" fill="url(#le-hearth-r)"/>`)}${p.core ? A('breathe', { t: 1.9, b: -0.6, lo: 0.4 }, `<ellipse cx="220" cy="${H}" rx="120" ry="${f1(H * 0.45)}" fill="url(#le-hearth-r)"/><rect x="0" y="${f1(H - 6)}" width="300" height="6" fill="#ff9a3a" fill-opacity=".35"/>`) : ''}</g>`,
    around: `${A('breathe', { t: 3, lo: 0.5 }, glow(155, p.core ? 12 : 9))}${coals(r, H + 1.5)}${cracks(r)}${sparks(r, p.sparks, 10, 290, -0.5, [10, p.core ? 26 : 20])}
      ${embers(r, p.flank, { x0: -10, x1: 0, y0: H * 0.5, y1: H + 4, life: [2.6, 3.6], s: [0.6, 1], dy: [H * 0.6, H + 16], dx: 6 })}${embers(r, p.flank, { x0: 300, x1: 310, y0: H * 0.5, y1: H + 4, life: [2.6, 3.6], s: [0.6, 1], dy: [H * 0.6, H + 16], dx: 6 })}`,
    over: `${embers(r, p.n, { x0: 6, x1: 294, y0: H - 2, y1: H + 4, life: p.life, s: p.s, dy: [H * 0.8, H + 14], sway: p.sway })}${big}${ash}`,
  };
}

/* ------------------------------------------------------------------ */
/* Arcanes                                                             */
/* ------------------------------------------------------------------ */

/** Le III aimé, plus des sceaux de runes aux quatre coins qui s'allument tour à tour et plus de runes envolées. */
function arcanesPlus() {
  const r = rng(83);
  const corners = [[-7, -7], [307, -7], [307, H + 7], [-7, H + 7]].map(([x, y], k) => T(x, y, `<circle r="5.6" fill="#2a1046" fill-opacity=".45" stroke="#c9a2ff" stroke-width=".6"/>${A('glyph', { t: 4.8, b: k * 1.2 - 4.8 }, `<circle r="8" fill="url(#le-violet)"/>${glyph(rune(r), 7.2)}`, true)}`)).join('');
  return {
    around: `${A('breathe', { t: 4.2, lo: 0.4 }, rim(-2.5, '#b98aff', 6, 0.24))}${runeRing(-11.5, 6.4, 26, false, '#e6d4ff', 0.9)}${runeRing(-4.6, 4.2, 18, true, '#bfe3ff', 0.75)}${corners}
      ${risingGlyphs(r, 6, 20, 280, -14, -8, [8, 14], 4.6)}${risingGlyphs(r, 3, -16, -8, H * 0.3, H, [H * 0.4, H * 0.7], 4.6)}${risingGlyphs(r, 3, 308, 316, H * 0.3, H, [H * 0.4, H * 0.7], 4.6)}`,
  };
}
/** Le III « autre veine », dont chaque rune rayonne en s'allumant, et des colonnes de runes aux flancs. */
function couronnePlus() {
  const r = rng(127);
  const groups = Array.from({ length: 6 }, () => '');
  const lit = (ch) => `<ellipse rx="6" ry="6.5" fill="url(#le-violet)"/>${glyph(ch, 6.2)}`;
  for (let x = 10; x <= 290; x += 13) {
    const g = Math.min(5, Math.floor(Math.abs(x - 150) / 25));
    groups[g] += T(x, -6, lit(rune(r))) + T(x, H + 6, lit(rune(r)));
  }
  // flancs : s'allument avec les bouts des rangées haute et basse (en même temps à gauche et à droite)
  for (let y = 12; y <= H - 12; y += 13) groups[5] += T(-7, y, lit(rune(r))) + T(307, y, lit(rune(r)));
  return {
    around: `${A('breathe', { t: 4, lo: 0.35 }, rim(-1.5, '#b98aff', 5, 0.24))}${groups.map((g, k) => A('on', { t: 4, b: k * 0.22 - 4, lo: 0.2 }, g)).join('')}${risingGlyphs(r, 10, 10, 290, -8, -4, [8, 16], 4.6)}`,
  };
}

/* ------------------------------------------------------------------ */
/* Lueur dorée : l'arrière plus visible                                */
/* ------------------------------------------------------------------ */

/** Auréole de rayons posés sur le bord, derrière la bannière ; plus dense, plus longue et plus dorée qu'au premier tour. */
function aureole2(r, o) {
  const cx = W / 2;
  const cy = H / 2;
  const groups = [[], [], []];
  for (let k = 0; k < o.n; k++) {
    const a = (k / o.n) * Math.PI * 2 + (o.turn ?? 0.03);
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const t = Math.min(Math.abs(ux) > 1e-6 ? (cx + 0.5) / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? (cy + 0.5) / Math.abs(uy) : 1e9);
    const ex = cx + ux * t;
    const ey = cy + uy * t;
    const L = o.len * (k % 2 ? between(r, 0.5, 0.7) : between(r, 0.85, 1.05));
    const wd = k % 2 ? o.w * 0.65 : o.w;
    const bx = ex - ux * 3;
    const by = ey - uy * 3;
    groups[k % 3].push(`M${f1(bx - uy * wd)} ${f1(by + ux * wd)}L${f1(ex + ux * L)} ${f1(ey + uy * L)}L${f1(bx + uy * wd)} ${f1(by - ux * wd)}Z`);
  }
  return groups.map((g, k) => A('breathe', { t: o.t ?? 3.6, b: -k * 1.2 + (o.b ?? 0), lo: o.lo }, `<path d="${g.join('')}" fill="${o.col}" fill-opacity="${o.op}" stroke="#b07d22" stroke-opacity=".35" stroke-width=".4"/>`)).join('');
}
function lueur(p) {
  const r = rng(4);
  let motes = '';
  for (let k = 0; k < p.motes; k++) {
    const life = between(r, 5, 8);
    motes += A('rise', { t: life, b: -r() * life, x: (r() - 0.5) * 10, y: -between(r, H * 0.5, H * 0.9) }, T(between(r, 8, 292), between(r, H * 0.5, H), flake(between(r, 0.4, 0.75), '#fff2c0')));
  }
  const pts = [[2, 2], [298, 2], [298, H - 2], [2, H - 2], [150, -1.5], [150, H + 1.5], [76, -1], [224, H + 1]].slice(0, p.glints);
  return {
    back: `${A('breathe', { t: 4.8, lo: 0.55 }, rim(-2, '#e8b94a', p.halo, 0.45))}${aureole2(r, { n: p.n, len: p.len, w: 2.2, op: p.op, lo: p.lo, col: '#e7ad36' })}${p.second ? aureole2(r, { n: 48, len: p.len * 0.55, w: 1.6, op: 0.8, lo: 0.3, col: '#ffd98a', turn: 0.09, t: 2.8, b: -1.4 }) : ''}`,
    field: `${A('breathe', { t: 5, lo: 0.5 }, `<ellipse cx="78" cy="${f1(H * 0.55)}" rx="90" ry="${f1(H * 0.85)}" fill="url(#le-warm)" opacity="${p.warm}"/>`)}${p.inner ? A('breathe', { t: 5, b: -2.5, lo: 0.25 }, rim(4, '#ffe6a0', 3, 0.4)) : ''}`,
    around: `${A('breathe', { t: 4.8, lo: 0.4 }, rim(-1.5, '#ffd98a', 3.6, 0.34))}${pts.map(([x, y], k) => glint(x, y, 4.6, 4.4, -k * (4.4 / pts.length))).join('')}`,
    over: `${shafts(r, p.shafts, '#fff1c4', p.shaftOp)}${motes}${p.sweep ? A('sweep', { t: 7, x0: -60, x1: 360, hi: 0.9 }, `<path d="M-30 -6H-6L-40 ${H + 6}H-64Z" fill="#fff1c4" fill-opacity=".2"/>`) : ''}`,
  };
}

/* ------------------------------------------------------------------ */
/* Givre qui gagne tout le cadre, tient, puis fond                     */
/* ------------------------------------------------------------------ */
// Une boucle de T secondes. Chaque touffe de givre naît à son retard (de 0 à 0,22 T au plus, selon sa distance au point
// de départ), grandit en une seconde, puis reste. Le calque entier tient, puis fond d'un bloc (le2-thaw) ; les
// touffes s'éteignent juste après, avant de renaître au tour suivant. Rien ne se déplace le long du cadre :
// chaque touffe pousse sur place.

/** Touffe de givre qui part du bord vers l'intérieur (axe +y). */
function tuft(r, L) {
  let d = `M0 0L0 ${f1(L)}`;
  for (const [t, l] of [[0.3, 0.45], [0.55, 0.36], [0.78, 0.22]]) {
    const y = L * t;
    for (const sgn of [-1, 1]) {
      const a = (90 + sgn * (50 + r() * 10)) * (Math.PI / 180);
      d += `M0 ${f1(y)}l${f1(Math.cos(a) * L * l)} ${f1(Math.sin(a) * L * l)}`;
    }
  }
  if (r() > 0.55) d += flakeD(0, L + 1.6, 1.6);
  return `<ellipse cx="0" cy="${f1(L * 0.25)}" rx="${f1(L * 0.75)}" ry="${f1(L * 0.45)}" fill="#e6f5ff" fill-opacity=".16"/><path d="${d}" fill="none" stroke="#4f86b5" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f4fbff" stroke-width=".55" stroke-linecap="round"/>`;
}
/** Points de pousse sur tout le pourtour : [x, y, angle vers l'intérieur]. */
function seeds() {
  const out = [];
  for (let x = 8; x <= 292; x += 12.5) out.push([x, 1.2, 0], [x, H - 1.2, 180]);
  for (let y = 12; y <= H - 12; y += 12) out.push([1.2, y, -90], [W - 1.2, y, 90]);
  return out;
}
function givre(mode) {
  const r = rng(mode === 'coins' ? 41 : mode === 'point' ? 42 : 43);
  const T0 = 14;
  const spread = 0.2 * T0;
  const S = seeds();
  const dist = (x, y) => {
    if (mode === 'coins') return Math.min(...[[0, 0], [W, 0], [W, H], [0, H]].map(([cx, cy]) => Math.hypot(x - cx, y - cy)));
    if (mode === 'point') return Math.hypot(x - 0, y - H * 0.5); // part de derrière l'écu
    return 0;
  };
  const maxD = Math.max(...S.map(([x, y]) => dist(x, y)), 1);
  const delayOf = (x, y, k) => (mode === 'vagues' ? [0, 1.1, 2.2][k % 3] + r() * 0.5 : (dist(x, y) / maxD) * spread + r() * 0.2);
  const Lmax = H > 60 ? 13 : 9;
  let tufts = '';
  S.forEach(([x, y, a], k) => {
    const L = between(r, Lmax * 0.55, Lmax) * (mode === 'vagues' ? [0.7, 0.9, 1.1][k % 3] : 1);
    tufts += T(x, y, A2('frost', { t: T0, b: delayOf(x, y, k) }, tuft(r, L), true), `rotate(${a})`);
  });
  const cs = H > 60 ? 1.05 : 0.78;
  const corner = ['translate(0 0)', 'translate(300 0) scale(-1 1)', `translate(300 ${H}) scale(-1 -1)`, `translate(0 ${H}) scale(1 -1)`].map((tr, k) => {
    const [cx, cy] = [[0, 0], [W, 0], [W, H], [0, H]][k];
    return `<g transform="${tr}">${A2('frost', { t: T0, b: mode === 'vagues' ? 2.2 : (dist(cx, cy) / maxD) * spread }, frost(cs), true)}</g>`;
  }).join('');
  const crack = mode === 'vagues' ? A2('crack', { t: T0 }, rim(0.4, '#f4fbff', 2.4, 0.9)) : '';
  return {
    field: A2('haze', { t: T0 }, `<rect width="300" height="${H}" fill="url(#le-frost-h)"/>`),
    around: `${A2('thaw', { t: T0 }, `${A('breathe', { t: 5, lo: 0.4 }, rim(-0.8, '#bfe3ff', 2.6, 0.32))}${tufts}${corner}`)}${crack}`,
  };
}

/* ------------------------------------------------------------------ */
/* Brume de lande : un mouvement qui se voit                           */
/* ------------------------------------------------------------------ */

const fog = (cx, cy, rx, ry, op) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#le2-mist)" opacity="${op}"/>`;
const moon = () => A('breathe', { t: 7, lo: 0.35 }, `<path d="M220 -6H252L196 ${H + 6}H150Z" fill="#eef4ff" fill-opacity=".14"/><path d="M262 -6H278L232 ${H + 6}H206Z" fill="#eef4ff" fill-opacity=".1"/>`);
const foot = (t) => `${A('drift', { t, x0: -30, x1: 30 }, bank(70, H + 3, 95, 10))}${A('drift', { t: t * 1.3, x0: 26, x1: -26 }, bank(230, H + 4, 100, 10))}`;
/** Bancs qui traversent toute la plaque de gauche à droite, en trois plans (le plus proche, le plus vite). */
function brumeRoule() {
  const planes = [[H * 0.42, 85, H * 0.2, 0.5, 15], [H * 0.68, 105, H * 0.24, 0.65, 10.5], [H * 0.94, 125, H * 0.22, 0.85, 7]];
  let over = moon();
  for (const [y, rx, ry, op, t] of planes) for (const k of [0, 1]) over += A2('roll', { t, b: -k * (t / 2), x0: -185, x1: 185, hi: 1 }, fog(150, y, rx, ry, op));
  return { field: `<rect width="300" height="${H}" fill="url(#le-night)"/>`, over, around: foot(6) };
}
/** Volutes qui se lèvent du bas-gauche, enflent en roulant vers la droite et se dissipent. */
function brumeVolutes() {
  const r = rng(57);
  const puff = (s) => `${fog(0, 0, 16 * s, 10 * s, 0.9)}${fog(-10 * s, 3 * s, 11 * s, 8 * s, 0.8)}${fog(11 * s, 2 * s, 12 * s, 8 * s, 0.8)}`;
  let over = moon() + A('drift', { t: 9, x0: -40, x1: 40 }, fog(150, H * 0.95, 170, H * 0.2, 0.7));
  for (let k = 0; k < 10; k++) {
    const t = between(r, 6.5, 9);
    const v = { t, b: -k * 0.8, x: between(r, 150, 230), y: -between(r, H * 0.25, H * 0.55), hi: between(r, 0.75, 0.95) };
    over += T(between(r, -20, 90), between(r, H * 0.75, H * 1.05), A2('billow', v, puff(between(r, 1, 1.5)), true));
  }
  return { field: `<rect width="300" height="${H}" fill="url(#le-night)"/>`, over, around: foot(7) };
}
/** Vent de lande : de longues traînées qui filent vite, sur un brouillard de fond qui ondule. */
function brumeVent() {
  const r = rng(59);
  let over = moon() + A('drift', { t: 8, x0: -45, x1: 45 }, fog(150, H * 0.92, 175, H * 0.26, 0.8)) + A('drift', { t: 11, x0: 35, x1: -35 }, fog(120, H * 0.6, 150, H * 0.2, 0.45));
  for (let k = 0; k < 10; k++) {
    const t = between(r, 3.6, 6);
    over += A2('roll', { t, b: -r() * t, x0: -200, x1: 200, hi: 1 }, fog(150, between(r, H * 0.1, H * 0.95), between(r, 70, 120), between(r, 2.4, 4.6), between(r, 0.6, 0.95)));
  }
  return { field: `<rect width="300" height="${H}" fill="url(#le-night)"/>`, over, around: foot(5) };
}

/* ------------------------------------------------------------------ */
/* Éclairs : un intermédiaire entre le II et le IV                     */
/* ------------------------------------------------------------------ */

function eclairsMid() {
  const r = rng(19);
  const cross = bolt(strike(70, -4, 112, H + 4, r, 14, 2), 'strike', 4.6, -1, 1.3, 5);
  const r2 = rng(23);
  return {
    field: A('blink', { t: 4.6, b: -1 }, `<rect width="300" height="${H}" fill="#cfe6ff" fill-opacity=".3"/>`),
    over: cross,
    around: `${A('flash', { t: 3.1 }, rim(0.5, '#7fbaff', 9, 0.3))}${edgeBolts(r2, 9)}${bolt(strike(238, H + 15, 222, H - 0.5, r2, 8, 1), 'strike', 5.6, -4)}`,
  };
}

/* ------------------------------------------------------------------ */
/* Rangées                                                             */
/* ------------------------------------------------------------------ */
// Une proposition : { key, title, where ('autour' | 'dessus'), need, legend, L: { m, side?, blend?, draw } }.

const ROWS = [
  {
    id: 'braises',
    name: 'Braises',
    line: 'Ton niveau IV au milieu, avec une version moins forte et une version plus forte.',
    items: [
      { key: 'douces', title: 'Moins fortes', where: 'dessus', need: 'tr700', legend: 'Moitié moins d’escarbilles, plus petites, et un fond qui chauffe à peine.', L: { m: 22, draw: () => braises({ n: 8, s: [0.55, 0.85], life: [3.4, 4.8], sway: 4, big: 2, bigS: 1.3, ash: 0, sparks: 5, flank: 2, heat: 0.55, top: 0.5, core: false }) } },
      { key: 'ref', title: 'Ton niveau IV', where: 'dessus', need: 'c-won', legend: 'Tel que tu l’as gardé, pour comparer.', L: ref('braises', 3) },
      { key: 'ardentes', title: 'Plus fortes', where: 'dessus', need: 'c-heroic', legend: 'Plus d’escarbilles, plus grosses, sept braises qui palpitent, un fond rouge vif et des gerbes plus hautes.', L: { m: 26, draw: () => braises({ n: 22, s: [0.8, 1.4], life: [2.6, 3.8], sway: 8, big: 7, bigS: 1.9, ash: 9, sparks: 13, flank: 6, heat: 1, top: 0.12, core: true }) } },
    ],
  },
  {
    id: 'arcanes',
    name: 'Arcanes',
    line: 'Une échelle : l’arcane classique avec un anneau, puis ton niveau supérieur à deux anneaux, puis une marche de plus.',
    items: [
      { key: 'classique', title: 'Classique', where: 'autour', need: 'w10', legend: 'Un anneau de runes qui tourne autour du cadre.', L: ref('arcanes', 0) },
      { key: 'superieur', title: 'Supérieur (ton III)', where: 'autour', need: 'c-act', legend: 'Tel que tu l’as gardé : deux anneaux en sens contraire et des runes qui s’envolent.', L: ref('arcanes', 2) },
      { key: 'plus', title: 'Une marche de plus', where: 'autour', need: 'c-heroic', legend: 'Les deux mêmes anneaux, plus un sceau de runes à chaque coin qui s’allume tour à tour, et des runes qui s’envolent aussi des flancs.', L: { m: 22, draw: arcanesPlus } },
    ],
  },
  {
    id: 'couronne',
    name: 'Arcanes, autre veine',
    line: 'La couronne de runes que tu as gardée, et une évolution.',
    items: [
      { key: 'ref', title: 'Ton III', where: 'autour', need: 'c-won', legend: 'Tel que tu l’as gardé : les runes s’allument du centre vers les bouts.', L: ref('arcanes2', 2) },
      { key: 'plus', title: 'Couronne complète', where: 'autour', need: 'w50', legend: 'Chaque rune rayonne en s’allumant, des colonnes de runes aux flancs s’allument avec les bouts, et plus de runes s’envolent.', L: { m: 20, draw: couronnePlus } },
    ],
  },
  {
    id: 'lueur',
    name: 'Lueur dorée',
    line: 'Trois forces. L’auréole derrière la bannière est plus dorée, plus dense et plus longue qu’au premier tour, pour bien se voir sur le fond.',
    items: [
      { key: 'moins', title: 'Moins fort', where: 'dessus', need: 'tr800', legend: 'Une auréole courte, deux rais de lumière et quelques paillettes.', L: { m: 22, draw: () => lueur({ n: 48, len: 16, op: 0.7, lo: 0.45, halo: 4, second: false, warm: 0.7, inner: false, glints: 4, shafts: 2, shaftOp: 0.12, motes: 6, sweep: false }) } },
      { key: 'ref', title: 'Ton IV, arrière renforcé', where: 'dessus', need: 'tr1000', legend: 'Ton IV, avec une auréole plus longue, plus dense et plus dorée, et un halo d’or derrière le cadre.', L: { m: 30, draw: () => lueur({ n: 64, len: 25, op: 0.9, lo: 0.5, halo: 6, second: false, warm: 1, inner: false, glints: 6, shafts: 3, shaftOp: 0.16, motes: 10, sweep: false }) } },
      { key: 'plus', title: 'Plus fort', where: 'dessus', need: 'w50', legend: 'Une double auréole qui respire à contretemps, des rais plus francs, un reflet qui balaie la plaque et une pluie de paillettes.', L: { m: 36, draw: () => lueur({ n: 72, len: 32, op: 0.95, lo: 0.5, halo: 8, second: true, warm: 1, inner: true, glints: 8, shafts: 4, shaftOp: 0.2, motes: 16, sweep: true }) } },
    ],
  },
  {
    id: 'givre',
    name: 'Givre',
    line: 'Le givre naît, gagne tout le cadre peu à peu, tient un moment, puis fond et recommence. Une boucle dure 14 secondes.',
    items: [
      { key: 'ref', title: 'Ton II', where: 'dessus', need: 'b3', legend: 'Tel que tu l’as gardé : des cristaux qui poussent aux quatre coins.', L: ref('givre', 1) },
      { key: 'coins', title: 'Depuis les coins', where: 'dessus', need: 'x-crush', legend: 'Le givre part des quatre coins et se rejoint au milieu de chaque bord.', L: { m: 10, draw: () => givre('coins') } },
      { key: 'point', title: 'Depuis l’écu', where: 'dessus', need: 'b25', legend: 'Le givre part d’un seul point, derrière l’écu, et gagne le cadre jusqu’au bord droit.', L: { m: 10, draw: () => givre('point') } },
      { key: 'vagues', title: 'En trois vagues', where: 'dessus', need: 'c-won', legend: 'Trois vagues de cristaux, de plus en plus serrées, puis le cadre craque d’un éclat blanc avant de fondre.', L: { m: 10, draw: () => givre('vagues') } },
    ],
  },
  {
    id: 'brume',
    name: 'Brume de lande',
    line: 'Ton niveau IV, puis trois mouvements bien plus visibles. Le nom reste lisible : la brume s’atténue sur le texte.',
    items: [
      { key: 'ref', title: 'Ton IV', where: 'dessus', need: 'g100', legend: 'Tel que tu l’as gardé, pour comparer le mouvement.', L: ref('brume', 3) },
      { key: 'roule', title: 'Bancs qui traversent', where: 'dessus', need: 'b25', legend: 'Des bancs plus denses traversent toute la plaque de gauche à droite, sur trois plans : le plus proche va le plus vite.', L: { m: 20, blend: 'normal', draw: brumeRoule } },
      { key: 'volutes', title: 'Volutes', where: 'dessus', need: 'tr800', legend: 'Des volutes se lèvent du bas, enflent en roulant vers la droite et se dissipent.', L: { m: 20, blend: 'normal', draw: brumeVolutes } },
      { key: 'vent', title: 'Vent de lande', where: 'dessus', need: 'g100', legend: 'De longues traînées filent vite devant un brouillard de fond qui ondule : on sent le vent.', L: { m: 20, blend: 'normal', draw: brumeVent } },
    ],
  },
  {
    id: 'eclairs',
    name: 'Éclairs',
    line: 'Tes deux niveaux, le II et le IV, inchangés. Entre les deux, un intermédiaire qui ajoute l’orage autour du cadre.',
    items: [
      { key: 'ii', title: 'Niveau II', where: 'dessus', need: 'x-powers5', legend: 'Tel que tu l’as gardé : un éclair zèbre la plaque.', L: ref('eclairs', 1) },
      { key: 'mid', title: 'Intermédiaire', where: 'dessus', need: 'tr800', legend: 'L’éclair du II, plus neuf décharges sur le cadre et une foudre qui tombe du dehors.', L: { m: 16, draw: eclairsMid } },
      { key: 'iv', title: 'Niveau IV', where: 'dessus', need: 'x-turn3000', legend: 'Tel que tu l’as gardé, sans aucun changement.', L: ref('eclairs', 3) },
    ],
  },
];

const WHERE = { autour: 'autour', dessus: 'par-dessus' };
function rowHtml(R) {
  const side = Math.max(...R.items.map((it) => it.L.side ?? it.L.m));
  const top = Math.max(...R.items.map((it) => it.L.m));
  const k = side / (W + 2 * side);
  const pad = (extra) => f1((Math.max(0, extra) / W) * (1 - 2 * k) * 100);
  const stage = `--pi:${f1(k * 100)}%;--pt:${pad(top - 13)}%;--pb:${pad(top - 7.5)}%`;
  const cells = R.items.map((it) => {
    const rule = RULE[it.need];
    const key = `${R.id}:${it.key}`;
    return `<figure class="le-cell">
      <figcaption class="le-cap"><span class="le2-title">${esc(it.title)}</span><span class="le-where le-where-${it.where}">${WHERE[it.where]}</span></figcaption>
      <div class="le-stage" style="${stage}">${banner(it.L)}</div>
      <p class="le2-legend">${esc(it.legend)}</p>
      <p class="le-need">${esc(rule?.label ?? it.need)}${rule?.desc && rule.group !== 'trophees' ? ` <span>(${esc(rule.desc.replace(/\.$/, ''))})</span>` : ''}</p>
      ${pickHtml(key, `${R.name}, ${it.title}`)}
    </figure>`;
  }).join('');
  return `<section class="le-row" id="le2-${R.id}" data-fx="${R.id}" aria-labelledby="le2-h-${R.id}">
    <header class="le-row-h"><h2 id="le2-h-${R.id}">${esc(R.name)}</h2><p>${esc(R.line)}</p></header>
    <div class="le-levels">${cells}</div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Sélection : « J'aime » et une note sous chaque proposition          */
/* ------------------------------------------------------------------ */

const PICK_KEY = 'labo-effets-2.choix.v1';
let picks = {};
try { picks = JSON.parse(localStorage.getItem(PICK_KEY) ?? '{}') ?? {}; } catch { picks = {}; }
const savePicks = () => { try { localStorage.setItem(PICK_KEY, JSON.stringify(picks)); } catch { /* stockage refusé : la sélection vit le temps de la page */ } };
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.2 0 3.9 1.3 5.3 3.2 1.4-1.9 3.1-3.2 5.3-3.2 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';
function pickHtml(key, label) {
  const p = picks[key] ?? {};
  return `<div class="le-pick">
      <button type="button" class="le-like" data-pick="${key}" aria-pressed="${!!p.like}" aria-label="J’aime : ${esc(label)}">${HEART}<span>${p.like ? 'Je garde' : 'J’aime'}</span></button>
      <textarea class="le-note" data-note="${key}" rows="2" placeholder="Une note (facultatif)" aria-label="Note : ${esc(label)}">${esc(p.note ?? '')}</textarea>
    </div>`;
}
function pickText() {
  const lines = [];
  const loose = [];
  for (const R of ROWS) for (const it of R.items) {
    const p = picks[`${R.id}:${it.key}`];
    if (!p) continue;
    const line = `${R.name}, ${it.title} (${WHERE[it.where]})${p.note?.trim() ? ` : ${p.note.trim()}` : ''}`;
    if (p.like) lines.push(`- ${line}`);
    else if (p.note?.trim()) loose.push(`- ${line}`);
  }
  if (!lines.length && !loose.length) return '';
  return `Effets que j’aime (second tour) :\n${lines.join('\n') || '- (aucun)'}${loose.length ? `\n\nNotes sur les autres :\n${loose.join('\n')}` : ''}\n`;
}
function syncTally() {
  const n = Object.values(picks).filter((p) => p.like).length;
  const t = root.querySelector('#le2-tally');
  if (t) t.textContent = n ? `${n} effet${n > 1 ? 's' : ''} gardé${n > 1 ? 's' : ''}` : 'Aucun effet gardé pour l’instant';
  for (const b of root.querySelectorAll('.le-pickbar .le-btn')) b.disabled = !pickText();
}
function onPick(e) {
  const b = e.target.closest('[data-pick]');
  if (!b) return;
  const p = (picks[b.dataset.pick] ??= {});
  p.like = !p.like;
  b.setAttribute('aria-pressed', String(p.like));
  b.querySelector('span').textContent = p.like ? 'Je garde' : 'J’aime';
  b.closest('.le-cell')?.classList.toggle('is-liked', p.like);
  savePicks();
  syncTally();
}
function onNote(e) {
  const t = e.target.closest('[data-note]');
  if (!t) return;
  (picks[t.dataset.note] ??= {}).note = t.value;
  savePicks();
  syncTally();
}
async function copyPicks(btn) {
  const text = pickText();
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  btn.textContent = 'Copié : colle-le dans la conversation';
  setTimeout(() => (btn.textContent = 'Copier ma sélection'), 2600);
}
function downloadPicks() {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([pickText()], { type: 'text/plain;charset=utf-8' })), download: 'selection-effets-2.txt' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const state = { motion: true, size: 'big' };
let root;
let rowsEl;
const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
function syncSmil() {
  const off = !state.motion || reduce?.matches;
  for (const row of rowsEl.querySelectorAll('.le-row')) {
    const stop = off || row.classList.contains('le-off');
    for (const svg of row.querySelectorAll('svg.le-lay')) {
      if (!svg.querySelector('animate')) continue;
      if (stop) svg.pauseAnimations?.();
      else svg.unpauseAnimations?.();
    }
  }
}
let io;
function render() {
  setSize(state.size === 'slim');
  H = state.size === 'slim' ? 52 : 80;
  rowsEl.innerHTML = ROWS.map(rowHtml).join('');
  for (const b of rowsEl.querySelectorAll('.le-like[aria-pressed="true"]')) b.closest('.le-cell')?.classList.add('is-liked');
  io?.disconnect();
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((list) => {
      for (const e of list) e.target.classList.toggle('le-off', !e.isIntersecting);
      syncSmil();
    }, { rootMargin: '120px 0px' });
    for (const row of rowsEl.querySelectorAll('.le-row')) io.observe(row);
  }
  syncSmil();
}

/** Dégradés propres à cette page (les autres viennent de labo-effets.js). */
const DEFS2 = `<svg class="le-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <radialGradient id="le2-mist"><stop offset="0" stop-color="#f6f1e8" stop-opacity=".85"/><stop offset=".5" stop-color="#eee7da" stop-opacity=".45"/><stop offset="1" stop-color="#eee7da" stop-opacity="0"/></radialGradient>
</defs></svg>`;

export function mount(el) {
  root = el;
  rowsEl = el.querySelector('#le2-rows');
  el.insertAdjacentHTML('afterbegin', defsHtml() + DEFS2);
  liveShine(false);
  render();
  el.querySelector('#le2-motion').addEventListener('click', (e) => {
    state.motion = !state.motion;
    e.currentTarget.setAttribute('aria-pressed', String(state.motion));
    e.currentTarget.textContent = `Mouvement : ${state.motion ? 'oui' : 'non'}`;
    root.classList.toggle('le-still', !state.motion);
    syncSmil();
  });
  el.querySelector('.le-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-le-size]');
    if (!b || b.dataset.leSize === state.size) return;
    state.size = b.dataset.leSize;
    for (const x of el.querySelectorAll('[data-le-size]')) x.setAttribute('aria-pressed', String(x.dataset.leSize === state.size));
    render();
  });
  reduce?.addEventListener?.('change', syncSmil);
  rowsEl.addEventListener('click', onPick);
  rowsEl.addEventListener('input', onNote);
  el.insertAdjacentHTML('beforeend', `<div class="le-pickbar" role="region" aria-label="Ma sélection">
    <span id="le2-tally" class="le-tally" aria-live="polite"></span>
    <button class="le-btn le-btn-main" type="button" id="le2-copy">Copier ma sélection</button>
    <button class="le-btn" type="button" id="le2-dl">Télécharger</button></div>`);
  el.querySelector('#le2-copy').addEventListener('click', (e) => copyPicks(e.currentTarget));
  el.querySelector('#le2-dl').addEventListener('click', downloadPicks);
  syncTally();
}

/* ------------------------------------------------------------------ */
/* Pour labo-effets-3.js (troisième tour) : rien de plus que des exports */
/* ------------------------------------------------------------------ */
export { braises, lueur, aureole2, brumeVolutes, fog, moon, foot, A2 };
export { ROWS as ROWS2 };

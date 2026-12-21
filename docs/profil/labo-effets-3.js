// Labo « Effets de bannière », troisième tour : l'échelle finale des niveaux de chaque effet retenu
// (docs/profil/SELECTION-EFFETS-2.md). Une seule taille : 300 × 80, celle du profil, reprise au classement.
// Dessins et calques : labo-effets.js et labo-effets-2.js (exports en fin de fichier).
//
// Interdits tenus : rien ne suit le contour, aucune boule, rien de rond qui tourne hors des anneaux de runes,
// pas d'animateMotion ni d'offset-path. Animations CSS (opacité, transform) ; seuls les anneaux de runes
// gardent leur startOffset SMIL.
import { liveShine } from '../../js/ui/plate.js';
import { RULE } from '../../js/unlocks.js';
import {
  EFFECTS, banner, defsHtml, setSize, A, T, rng, between, f1, esc, rim, oct, glint, ember, embers, coals, cracks,
  flake, flakeD, glyph, rune, risingGlyphs, W,
} from './labo-effets.js';
import { braises, lueur, brumeVolutes, fog, moon, foot, A2 } from './labo-effets-2.js';

const H = 80;
const ref = (id, i) => EFFECTS.find((e) => e.id === id).levels[i];
/** Groupe animé par une keyframe propre à cette page (le3-<name>). */
const A3 = (name, v, inner, org = false) => `<g class="le-a le3-${name}${org ? ' le-o' : ''}" style="${Object.entries(v).map(([k, x]) => `--${k}:${typeof x === 'number' ? `${f1(x)}${{ t: 's', b: 's', x: 'px', y: 'px', x0: 'px', x1: 'px' }[k] ?? ''}` : x}`).join(';')}">${inner}</g>`;

/* ------------------------------------------------------------------ */
/* Braises : le vrai saut du niveau fort                               */
/* ------------------------------------------------------------------ */
// Moins d'éléments que de taille : un fond franchement embrasé, un cadre qui rougeoie, trois gerbes plus hautes
// que la bannière, des braises qui naissent sur le texte puis s'écartent, six grosses escarbilles au premier plan.
function ardentes() {
  const r = rng(77);
  // gerbes : à gauche de l'écu, entre la tête et le nom, et au flanc droit (jamais en travers du nom)
  let gerbes = '';
  for (const gx of [26, 104, 297]) {
    for (let k = 0; k < 4; k++) {
      const life = between(r, 1.4, 2);
      gerbes += A('rise', { t: life, b: -r() * life, x: (r() - 0.5) * 22, y: -between(r, H + 18, H + 32) }, T(gx + (r() - 0.5) * 6, H, `<path d="M0 0V-4.4" stroke="#ffb347" stroke-width="1.1" stroke-linecap="round"/><path d="M0 -1V-3.6" stroke="#fff4d6" stroke-width=".55" stroke-linecap="round"/>`));
    }
  }
  // braises qui naissent sur le nom et les médailles, puis s'écartent vers l'extérieur
  let spread = '';
  for (let k = 0; k < 8; k++) {
    const x = between(r, 150, 275);
    const life = between(r, 2.6, 3.6);
    spread += A('rise', { t: life, b: -r() * life, x: (x - 212) * 0.9 + (r() - 0.5) * 10, y: -between(r, H * 0.45, H * 0.7) }, T(x, between(r, H * 0.35, H * 0.75), ember(between(r, 1, 1.35), r() > 0.5 ? '#ffd27a' : '#ff9a2e')));
  }
  // grosses escarbilles au premier plan
  let big = '';
  for (let k = 0; k < 6; k++) {
    const life = between(r, 3.6, 5);
    big += A('rise', { t: life, b: -k * 0.8, y: -(H + 18) }, A('sway', { t: life * 0.4, b: -r() * 2, x: between(r, 5, 9) }, T(14 + k * 50 + r() * 20, H + 4, ember(between(r, 2.4, 3.2), k % 2 ? '#ffc04a' : '#ff8a2a'))));
  }
  return {
    field: `<rect width="300" height="${H}" fill="url(#le3-blaze)"/>
      ${A('breathe', { t: 2.2, lo: 0.45 }, `<ellipse cx="150" cy="${H}" rx="210" ry="${f1(H * 0.95)}" fill="url(#le-hearth-r)"/>`)}
      ${A('breathe', { t: 3.1, b: -1, lo: 0.35 }, `<ellipse cx="60" cy="${f1(H * 0.85)}" rx="110" ry="${f1(H * 0.8)}" fill="url(#le-hearth-r)"/>`)}
      ${A('drift', { t: 5, x0: -40, x1: 40 }, `<ellipse cx="190" cy="${f1(H * 0.9)}" rx="90" ry="${f1(H * 0.6)}" fill="url(#le-hearth-r)"/>`)}`,
    around: `${A('breathe', { t: 1.8, lo: 0.5 }, `${rim(-1.2, '#ff6a1a', 7, 0.5)}${rim(0.6, '#ffb347', 1.8, 0.9)}`)}${cracks(r)}${coals(r, H + 1.5)}
      ${A('breathe', { t: 2.6, lo: 0.55 }, `<ellipse cx="150" cy="${H + 5}" rx="165" ry="14" fill="url(#le-hearth-r)"/>`)}${gerbes}`,
    over: `${embers(r, 10, { x0: 6, x1: 294, y0: H - 2, y1: H + 4, life: [2.6, 3.6], s: [0.9, 1.4], dy: [H * 0.8, H + 14], sway: 7 })}${spread}${big}`,
  };
}

/* ------------------------------------------------------------------ */
/* Couronne de runes : allumage au hasard                              */
/* ------------------------------------------------------------------ */
function couronneHasard() {
  const r = rng(131);
  const lit = (x, y) => T(x, y, A3('flare', { t: between(r, 3.4, 8.2), b: -between(r, 0, 8), lo: 0.18 }, `<ellipse rx="6" ry="6.5" fill="url(#le-violet)"/>${glyph(rune(r), 6.2)}`));
  let g = '';
  for (let x = 10; x <= 290; x += 13) g += lit(x, -6) + lit(x, H + 6);
  for (let y = 12; y <= H - 12; y += 13) g += lit(-7, y) + lit(307, y);
  return { around: `${A('breathe', { t: 4, lo: 0.35 }, rim(-1.5, '#b98aff', 5, 0.24))}${g}${risingGlyphs(r, 8, 10, 290, -8, -4, [8, 16], 4.6)}` };
}

/* ------------------------------------------------------------------ */
/* Lueur dorée : un fond animé à chaque niveau                         */
/* ------------------------------------------------------------------ */
/** Animations du fond : lumière qui ondoie, reflet qui passe, poussière lumineuse (selon le niveau). */
function lightField(r, p) {
  let out = '';
  for (let k = 0; k < p.waves; k++) out += A('drift', { t: 8 + k * 3, b: -k * 2.5, x0: k % 2 ? 50 : -50, x1: k % 2 ? -50 : 50 }, `<ellipse cx="${100 + k * 90}" cy="${f1(H * 0.5)}" rx="110" ry="${f1(H * 0.75)}" fill="url(#le-warm)" opacity="${p.waveOp}"/>`);
  if (p.reflet) out += A('sweep', { t: 7.5, x0: -60, x1: 380, hi: 0.9 }, `<path d="M-40 0H-14L-44 ${H}H-70Z" fill="#fff1c4" fill-opacity=".2"/>`);
  for (let k = 0; k < p.dust; k++) {
    const life = between(r, 6, 9);
    out += A('rise', { t: life, b: -r() * life, x: (r() - 0.5) * 16, y: -between(r, H * 0.4, H * 0.8) }, T(between(r, 8, 292), between(r, H * 0.45, H), flake(between(r, 0.45, 0.7), '#fff2c0')));
  }
  return out;
}
function lueurN(base, p) {
  const d = base();
  d.field = `${d.field ?? ''}${lightField(rng(p.seed), p)}`;
  return d;
}
function lueurUn() {
  return {
    back: A('breathe', { t: 4.8, lo: 0.5 }, rim(-2, '#e8b94a', 4, 0.4)),
    around: `${A('breathe', { t: 4.8, lo: 0.35 }, rim(-0.6, '#ffe6a6', 1.4, 0.5))}${glint(4, 3, 3.4, 4.4, 0)}${glint(296, H - 3, 3.4, 4.4, -2.2)}`,
    field: lightField(rng(5), { waves: 1, waveOp: 0.8, reflet: false, dust: 0 }),
  };
}
const LUEUR2 = { n: 48, len: 16, op: 0.7, lo: 0.45, halo: 4, second: false, warm: 0.7, inner: false, glints: 4, shafts: 2, shaftOp: 0.12, motes: 6, sweep: false };
const LUEUR3 = { n: 64, len: 25, op: 0.9, lo: 0.5, halo: 6, second: false, warm: 1, inner: false, glints: 6, shafts: 3, shaftOp: 0.16, motes: 10, sweep: false };
const LUEUR4 = { n: 72, len: 32, op: 0.95, lo: 0.5, halo: 8, second: true, warm: 1, inner: true, glints: 8, shafts: 4, shaftOp: 0.2, motes: 16, sweep: true };

/* ------------------------------------------------------------------ */
/* Givre : une vraie vitre qui givre                                   */
/* ------------------------------------------------------------------ */
// Peu de germes, posés au hasard (position, forme, moment). Chacun pousse en trois temps : ses bras, puis les
// ramifications, puis les fines pointes ; les fougères voisines se rejoignent sur toute la vitre. Le givre tient,
// puis fond d'un bloc (le3-thaw), et la boucle reprend. Boucle de 18 s ; chaque temps reste sur place (rien ne glisse).
let clipN = 0;
function vitre(p) {
  const r = rng(p.seed);
  const T0 = 18;
  const germs = [];
  for (let tries = 0; germs.length < p.germs && tries < 800; tries++) {
    const x = between(r, 8, 292);
    const y = between(r, 6, H - 6);
    if (germs.every(([gx, gy]) => Math.hypot(gx - x, (gy - y) * 1.6) > p.space)) germs.push([x, y]);
  }
  const line = (d, k) => `${p.film && k === 0 ? `<path d="${d}" fill="none" stroke="#e6f5ff" stroke-opacity=".14" stroke-width="${p.film}" stroke-linecap="round"/>` : ''}<path d="${d}" fill="none" stroke="#4f86b5" stroke-opacity=".5" stroke-width="${f1(p.w * [1.5, 1.2, 1][k])}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f4fbff" stroke-width="${f1(p.w * [0.6, 0.48, 0.4][k])}" stroke-linecap="round"/>`;
  let out = '';
  for (const [x, y] of germs) {
    const depth = ['', '', ''];
    const branch = (bx, by, ang, L, dep) => {
      const a = (ang * Math.PI) / 180;
      const ex = bx + L * Math.cos(a);
      const ey = by + L * Math.sin(a);
      const bend = (r() - 0.5) * L * 0.14;
      depth[dep] += `M${f1(bx - x)} ${f1(by - y)}Q${f1((bx + ex) / 2 - Math.sin(a) * bend - x)} ${f1((by + ey) / 2 + Math.cos(a) * bend - y)} ${f1(ex - x)} ${f1(ey - y)}`;
      if (dep < 2) for (const t of [0.28, 0.5, 0.72, 0.88]) {
        if (r() > p.dens) continue;
        const px = bx + L * t * Math.cos(a);
        const py = by + L * t * Math.sin(a);
        for (const sgn of [-1, 1]) if (r() < 0.85) branch(px, py, ang + sgn * between(r, 48, 68), L * (1 - t) * between(r, 0.5, 0.75), dep + 1);
      }
    };
    const arms = Math.floor(between(r, p.arms[0], p.arms[1] + 1));
    const a0 = r() * 360;
    for (let k = 0; k < arms; k++) branch(x, y, a0 + (k * 360) / arms + (r() - 0.5) * 30, between(r, p.L[0], p.L[1]), 0);
    // le germe : un flocon, une plaque ou une aiguille, au hasard
    const kind = Math.floor(r() * 3);
    const s = between(r, 1.6, 2.6);
    const germ = kind === 0 ? flakeD(0, 0, s) : kind === 1 ? `M${f1(-s)} 0L${f1(-s / 2)} ${f1(-s * 0.87)}L${f1(s / 2)} ${f1(-s * 0.87)}L${f1(s)} 0L${f1(s / 2)} ${f1(s * 0.87)}L${f1(-s / 2)} ${f1(s * 0.87)}Z` : `M${f1(-s * 1.4)} 0L${f1(s * 1.4)} 0`;
    const d0 = between(r, 0, 1.3);
    out += T(x, y, depth.map((dd, k) => A3('frost', { t: T0, b: d0 + k * 0.85 }, `${k === 0 ? line(germ, 0) : ''}${line(dd, k)}`, true)).join(''));
  }
  const id = `le3-clip-${++clipN}`;
  return {
    field: A3('haze', { t: T0 }, `<rect width="300" height="${H}" fill="url(#le-frost-h)"/>`),
    over: `<defs><clipPath id="${id}"><path d="${oct(1.2)}"/></clipPath></defs><g clip-path="url(#${id})">${A3('thaw', { t: T0 }, out)}</g>`,
    around: A3('thaw', { t: T0 }, A('breathe', { t: 5, lo: 0.4 }, rim(-0.8, '#bfe3ff', 2.6, 0.32))),
  };
}

/* ------------------------------------------------------------------ */
/* Brume : les Volutes, une marche en dessous, une au-dessus           */
/* ------------------------------------------------------------------ */
function volutes(p) {
  const r = rng(p.seed);
  const puff = (s) => `${fog(0, 0, 16 * s, 10 * s, 0.9)}${fog(-10 * s, 3 * s, 11 * s, 8 * s, 0.8)}${fog(11 * s, 2 * s, 12 * s, 8 * s, 0.8)}`;
  let over = (p.moon ? moon() : '') + A('drift', { t: 9, x0: -40, x1: 40 }, fog(150, H * 0.95, 170, H * 0.2, p.ground));
  if (p.ground2) over += A('drift', { t: 6.5, x0: 50, x1: -50 }, fog(150, H * 0.72, 150, H * 0.18, p.ground2));
  for (let k = 0; k < p.n; k++) {
    const t = between(r, 6.5, 9);
    const v = { t, b: -k * (8 / p.n), x: between(r, 150, 230), y: -between(r, H * 0.25, H * 0.55), hi: between(r, ...p.hi) };
    over += T(between(r, -20, 90), between(r, H * 0.75, H * 1.05), A2('billow', v, puff(between(r, ...p.s)), true));
  }
  return { field: `<rect width="300" height="${H}" fill="url(#le-night)"/>`, over, around: foot(p.foot) };
}

/* ------------------------------------------------------------------ */
/* Rangées : l'échelle finale de chaque effet, du plus faible au plus fort */
/* ------------------------------------------------------------------ */

const ROWS = [
  {
    id: 'braises',
    name: 'Braises',
    line: 'Trois niveaux. Le dernier fait un vrai saut : fond embrasé, cadre qui rougeoie, gerbes plus hautes que la bannière.',
    items: [
      { key: 'douces', title: 'Niveau 1 · Moins fortes', where: 'dessus', need: 'tr700', legend: 'Celles que tu as gardées au second tour, sans changement.', L: { m: 22, draw: () => braises({ n: 8, s: [0.55, 0.85], life: [3.4, 4.8], sway: 4, big: 2, bigS: 1.3, ash: 0, sparks: 5, flank: 2, heat: 0.55, top: 0.5, core: false }) } },
      { key: 'iv', title: 'Niveau 2 · Le IV', where: 'dessus', need: 'c-won', legend: 'Le niveau IV du premier tour, sans changement.', L: ref('braises', 3) },
      { key: 'ardentes', title: 'Niveau 3 · Embrasé', where: 'dessus', need: 'c-heroic', legend: 'Tout le fond s’embrase et ondoie, le cadre rougeoie, trois gerbes montent plus haut que la bannière, des braises naissent sur le texte puis s’écartent, et six grosses escarbilles passent au premier plan.', L: { m: 36, draw: ardentes } },
    ],
  },
  {
    id: 'arcanes',
    name: 'Arcanes',
    line: 'Deux niveaux : l’anneau classique, puis les deux anneaux, qui sont le niveau maximal.',
    items: [
      { key: 'classique', title: 'Niveau 1 · Classique', where: 'autour', need: 'w10', legend: 'Un anneau de runes qui tourne autour du cadre, sans changement.', L: ref('arcanes', 0) },
      { key: 'superieur', title: 'Niveau 2 · Supérieur', where: 'autour', need: 'c-heroic', legend: 'Deux anneaux en sens contraire et des runes qui s’envolent, sans changement. C’est le niveau maximal.', L: ref('arcanes', 2) },
    ],
  },
  {
    id: 'couronne',
    name: 'Arcanes, autre veine',
    line: 'Deux niveaux : la couronne de runes, puis la couronne complète dont les runes s’allument au hasard.',
    items: [
      { key: 'iii', title: 'Niveau 1 · Couronne', where: 'autour', need: 'c-act', legend: 'Ton III du premier tour, sans changement : les runes s’allument du centre vers les bouts.', L: ref('arcanes2', 2) },
      { key: 'hasard', title: 'Niveau 2 · Couronne complète', where: 'autour', need: 'c-won', legend: 'Chaque rune a son propre rythme, tiré au hasard : elles s’allument sans ordre, sans motif qui se répète.', L: { m: 20, draw: couronneHasard } },
    ],
  },
  {
    id: 'lueur',
    name: 'Lueur dorée',
    line: 'Quatre niveaux. À chacun, le fond s’anime aussi : la lumière ondoie, puis un reflet passe, puis de la poussière d’or monte dans le fond.',
    items: [
      { key: 'un', title: 'Niveau 1', where: 'dessus', need: 'tr500', legend: 'Nouveau, plus faible que tout : un liseré d’or, un halo derrière le cadre, deux éclats, et une lumière qui ondoie dans le fond.', L: { m: 8, draw: lueurUn } },
      { key: 'deux', title: 'Niveau 2', where: 'dessus', need: 'tr800', legend: 'L’ancien « Moins fort », avec un fond qui ondoie et un reflet qui passe.', L: { m: 22, draw: () => lueurN(() => lueur(LUEUR2), { seed: 6, waves: 1, waveOp: 0.8, reflet: true, dust: 0 }) } },
      { key: 'trois', title: 'Niveau 3', where: 'dessus', need: 'tr1000', legend: 'Le IV à l’arrière renforcé, avec un fond qui ondoie, un reflet et de la poussière d’or.', L: { m: 30, draw: () => lueurN(() => lueur(LUEUR3), { seed: 7, waves: 1, waveOp: 0.9, reflet: true, dust: 6 }) } },
      { key: 'quatre', title: 'Niveau 4', where: 'dessus', need: 'w50', legend: 'Ton préféré, le « Plus fort », avec deux lumières qui ondoient à contretemps, un reflet et plus de poussière d’or dans le fond.', L: { m: 36, draw: () => lueurN(() => lueur(LUEUR4), { seed: 8, waves: 2, waveOp: 1, reflet: true, dust: 10 }) } },
    ],
  },
  {
    id: 'givre',
    name: 'Givre',
    line: 'Comme une vitre qui givre : peu de germes, posés au hasard, qui s’étendent en fougères jusqu’à se rejoindre sur tout le cadre. Le givre tient, puis fond. Une boucle dure 18 secondes.',
    items: [
      { key: 'fins', title: 'Cristaux fins', where: 'dessus', need: 'x-crush', legend: 'Sept germes, des fougères fines et très ramifiées.', L: { m: 10, draw: () => vitre({ seed: 3, germs: 7, space: 58, arms: [4, 6], L: [26, 40], dens: 0.85, w: 1, film: 0 }) } },
      { key: 'epais', title: 'Givre épais', where: 'dessus', need: 'c-won', legend: 'Quatre gros germes seulement, des bras plus longs et plus épais, voilés d’un givre blanc.', L: { m: 10, draw: () => vitre({ seed: 11, germs: 4, space: 85, arms: [5, 7], L: [38, 56], dens: 0.7, w: 1.5, film: 7 }) } },
    ],
  },
  {
    id: 'brume',
    name: 'Brume de lande',
    line: 'Les Volutes que tu as gardées, avec une marche en dessous et une au-dessus.',
    items: [
      { key: 'legeres', title: 'Niveau 1 · Volutes légères', where: 'dessus', need: 'b25', legend: 'Cinq volutes plus petites et plus pâles, sans rai de lune.', L: { m: 20, blend: 'normal', draw: () => volutes({ seed: 31, n: 5, s: [0.8, 1.1], hi: [0.55, 0.7], moon: false, ground: 0.5, ground2: 0, foot: 8 }) } },
      { key: 'volutes', title: 'Niveau 2 · Volutes', where: 'dessus', need: 'tr800', legend: 'Celles que tu as gardées, sans changement.', L: { m: 20, blend: 'normal', draw: brumeVolutes } },
      { key: 'denses', title: 'Niveau 3 · Volutes denses', where: 'dessus', need: 'g100', legend: 'Deux fois plus de volutes, plus grosses et plus blanches, sur un second banc qui roule en sens contraire.', L: { m: 20, blend: 'normal', draw: () => volutes({ seed: 33, n: 16, s: [1.2, 1.8], hi: [0.85, 1], moon: true, ground: 0.8, ground2: 0.55, foot: 6 }) } },
    ],
  },
  {
    id: 'eclairs',
    name: 'Éclairs',
    line: 'Deux niveaux, inchangés.',
    items: [
      { key: 'ii', title: 'Niveau 1 · Le II', where: 'dessus', need: 'x-powers5', legend: 'Un éclair zèbre la plaque, sans changement.', L: ref('eclairs', 1) },
      { key: 'iv', title: 'Niveau 2 · Le IV', where: 'dessus', need: 'x-turn3000', legend: 'Sans aucun changement.', L: ref('eclairs', 3) },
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
    return `<figure class="le-cell">
      <figcaption class="le-cap"><span class="le3-title">${esc(it.title)}</span><span class="le-where le-where-${it.where}">${WHERE[it.where]}</span></figcaption>
      <div class="le-stage" style="${stage}">${banner(it.L)}</div>
      <p class="le3-legend">${esc(it.legend)}</p>
      <p class="le-need">${esc(rule?.label ?? it.need)}${rule?.desc && rule.group !== 'trophees' ? ` <span>(${esc(rule.desc.replace(/\.$/, ''))})</span>` : ''}</p>
      ${pickHtml(`${R.id}:${it.key}`, `${R.name}, ${it.title}`)}
    </figure>`;
  }).join('');
  return `<section class="le-row" id="le3-${R.id}" data-fx="${R.id}" aria-labelledby="le3-h-${R.id}">
    <header class="le-row-h"><h2 id="le3-h-${R.id}">${esc(R.name)}</h2><p>${esc(R.line)}</p></header>
    <div class="le-levels">${cells}</div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Sélection : « J'aime » et une note sous chaque niveau               */
/* ------------------------------------------------------------------ */

const PICK_KEY = 'labo-effets-3.choix.v1';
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
  return `Effets que j’aime (troisième tour) :\n${lines.join('\n') || '- (aucun)'}${loose.length ? `\n\nNotes sur les autres :\n${loose.join('\n')}` : ''}\n`;
}
let root;
let rowsEl;
function syncTally() {
  const n = Object.values(picks).filter((p) => p.like).length;
  const t = root.querySelector('#le3-tally');
  if (t) t.textContent = n ? `${n} niveau${n > 1 ? 'x' : ''} gardé${n > 1 ? 's' : ''}` : 'Aucun niveau gardé pour l’instant';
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
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([pickText()], { type: 'text/plain;charset=utf-8' })), download: 'selection-effets-3.txt' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const state = { motion: true };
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
function render() {
  setSize(false); // une seule taille : 300 × 80
  rowsEl.innerHTML = ROWS.map(rowHtml).join('');
  for (const b of rowsEl.querySelectorAll('.le-like[aria-pressed="true"]')) b.closest('.le-cell')?.classList.add('is-liked');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => {
      for (const e of list) e.target.classList.toggle('le-off', !e.isIntersecting);
      syncSmil();
    }, { rootMargin: '120px 0px' });
    for (const row of rowsEl.querySelectorAll('.le-row')) io.observe(row);
  }
  syncSmil();
}

/** Dégradés propres à cette page (les autres viennent des deux premiers tours). */
const DEFS3 = `<svg class="le-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <radialGradient id="le2-mist"><stop offset="0" stop-color="#f6f1e8" stop-opacity=".85"/><stop offset=".5" stop-color="#eee7da" stop-opacity=".45"/><stop offset="1" stop-color="#eee7da" stop-opacity="0"/></radialGradient>
  <linearGradient id="le3-blaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a1a08" stop-opacity=".55"/><stop offset=".55" stop-color="#c8401c" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a2a" stop-opacity=".75"/></linearGradient>
</defs></svg>`;

export function mount(el) {
  root = el;
  rowsEl = el.querySelector('#le3-rows');
  el.insertAdjacentHTML('afterbegin', defsHtml() + DEFS3);
  liveShine(false);
  render();
  el.querySelector('#le3-motion').addEventListener('click', (e) => {
    state.motion = !state.motion;
    e.currentTarget.setAttribute('aria-pressed', String(state.motion));
    e.currentTarget.textContent = `Mouvement : ${state.motion ? 'oui' : 'non'}`;
    root.classList.toggle('le-still', !state.motion);
    syncSmil();
  });
  reduce?.addEventListener?.('change', syncSmil);
  rowsEl.addEventListener('click', onPick);
  rowsEl.addEventListener('input', onNote);
  el.insertAdjacentHTML('beforeend', `<div class="le-pickbar" role="region" aria-label="Ma sélection">
    <span id="le3-tally" class="le-tally" aria-live="polite"></span>
    <button class="le-btn le-btn-main" type="button" id="le3-copy">Copier ma sélection</button>
    <button class="le-btn" type="button" id="le3-dl">Télécharger</button></div>`);
  el.querySelector('#le3-copy').addEventListener('click', (e) => copyPicks(e.currentTarget));
  el.querySelector('#le3-dl').addEventListener('click', downloadPicks);
  syncTally();
}

/* ------------------------------------------------------------------ */
/* Pour labo-effets-final.js : rien de plus que des exports            */
/* ------------------------------------------------------------------ */
export { ROWS as ROWS3, vitre };

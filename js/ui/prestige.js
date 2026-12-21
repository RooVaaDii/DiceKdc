// Prestige : dessin des rangs (données : js/unlocks.js, PRESTIGE, prestigeOf). Report de docs/profil/labo-prestige.js
// (rangs, défs, carte) et du médaillon sans rang de docs/profil/labo-banniere.js (NOVICE, MED).
//
//   medallionSvg(rank, level, { h })   médaillon de la bannière, à gauche : l'habit du rang, le niveau en chiffre
//   prestigeCard(rankId, state, note)  carte de l'éditeur (obtenu, porté, ou fermé au cadenas)
//   PRESTIGE_ART                       { rankId: { orn(), med(n), tier, … } } et novice (sous le niveau 5)
//
// Six habits, du plus sobre au plus riche : écu, épées, rinceaux, lances, ailes, couronnes ; lin, fer, damas,
// vitrail, gloire, nuit. Animations en CSS (opacité, transform : css/plate.css, .prs-a) ; aucun dégradé animé.
// Les dégradés et motifs (préfixe prs-) sont posés une fois dans la page (sharedSvg, js/ui/arms.js).
import { LYS } from './art.js';
import { icon } from './icons.js';
import { sharedSvg } from './arms.js';
import { PRESTIGE } from '../unlocks.js';

const INK = '#3b1a12';
const f1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const between = (r, a, b) => a + r() * (b - a);

/* ------------------------------------------------------------------ */
/* Petites pièces SVG                                                  */
/* ------------------------------------------------------------------ */

const UNIT = { t: 's', b: 's', x: 'px', y: 'px', x0: 'px', x1: 'px', r: 'deg' };
const vars = (v) => Object.entries(v).map(([k, x]) => `--${k}:${typeof x === 'number' ? `${f1(x)}${UNIT[k] ?? ''}` : x}`).join(';');
/** Groupe animé autour de son origine locale : name est le mouvement (css/plate.css : .prs-<name>). */
const A = (name, v, inner) => `<g class="prs-a prs-${name}" style="${vars(v)}">${inner}</g>`;
const T = (x, y, inner, more = '') => `<g transform="translate(${f1(x)} ${f1(y)})${more ? ` ${more}` : ''}">${inner}</g>`;
const mirror = (inner) => `${inner}<g transform="scale(-1 1)">${inner}</g>`;

/** Rectangle aux coins coupés (comme la plaque), rentré de i. */
const octD = (w, h, i = 0, c = 6) => `M${f1(i + c)} ${f1(i)}H${f1(w - i - c)}L${f1(w - i)} ${f1(i + c)}V${f1(h - i - c)}L${f1(w - i - c)} ${f1(h - i)}H${f1(i + c)}L${f1(i)} ${f1(h - i - c)}V${f1(i + c)}Z`;
/** Écu (pointe en bas) centré sur l'origine : demi-largeur a, hauteur h. */
const shieldD = (a, h) => {
  const t = -h / 2;
  const b = h / 2;
  return `M${f1(-a)} ${f1(t)}H${f1(a)}V${f1(t + h * 0.5)}Q${f1(a)} ${f1(b - h * 0.14)} 0 ${f1(b)}Q${f1(-a)} ${f1(b - h * 0.14)} ${f1(-a)} ${f1(t + h * 0.5)}Z`;
};
const star4 = (s, fill, op = 1) => {
  const k = f1(s * 0.22);
  return `<path d="M0 ${f1(-s)}L${k} ${-k}L${f1(s)} 0L${k} ${k}L0 ${f1(s)}L${-k} ${k}L${f1(-s)} 0L${-k} ${-k}Z" fill="${fill}" fill-opacity="${op}"/>`;
};
/** Éclat qui s'allume sur place (grandit et s'éteint, sans tourner). */
const glint = (x, y, s, t, b, fill = '#fff1c4') => T(x, y, A('tw', { t, b }, `${star4(s * 2, fill, 0.25)}${star4(s, fill)}`));
const lys = (x, y, s, fill, stroke = INK, sw = 0.6) =>
  `<path d="${LYS}" transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${s / 100})" fill="${fill}" stroke="${stroke}" stroke-width="${f1(sw / (s / 100))}" paint-order="stroke"/>`;
/** Chiffre du médaillon, en Taverne Fraktur, cerné pour se lire sur tous les fonds. */
function num(n, size, fill, stroke, sw = 2) {
  const s = String(n).length > 1 ? size * 0.84 : size;
  return `<text x="0" y="0" dy=".35em" text-anchor="middle" font-family="'Taverne Fraktur', Georgia, serif" font-weight="700" font-size="${f1(s)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" paint-order="stroke">${n}</text>`;
}
/** Plume pointant vers +x depuis l'origine. */
const feather = (len, wid, fill) =>
  `<path d="M0 ${f1(-wid * 0.35)}Q${f1(len * 0.45)} ${f1(-wid)} ${f1(len)} ${f1(-wid * 0.15)}Q${f1(len * 0.55)} ${f1(wid * 0.75)} 0 ${f1(wid * 0.35)}Z" fill="${fill}" stroke="${INK}" stroke-width=".7" stroke-linejoin="round"/><path d="M1 0Q${f1(len * 0.5)} ${f1(-wid * 0.12)} ${f1(len * 0.92)} ${f1(-wid * 0.15)}" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".5"/>`;
/** Aile droite : n plumes en éventail, de a0 à a1 degrés (négatif : vers le haut), longueurs l0 → l1. */
function wing(n, a0, a1, l0, l1, wid, fill) {
  let out = '';
  for (let k = n - 1; k >= 0; k--) {
    const u = n > 1 ? k / (n - 1) : 0;
    out += `<g transform="rotate(${f1(a0 + (a1 - a0) * u)})">${feather(l0 + (l1 - l0) * u, wid, fill)}</g>`;
  }
  return out;
}
/** Couronne posée sur y = 0 (bandeau dessous, fleurons dessus) ; ducal : des lys aux pointes. */
function crown(w, h, ducal = false) {
  const x = w / 2;
  const band = `<path d="M${f1(-x)} 0V${f1(h * 0.42)}H${f1(x)}V0Z" fill="url(#prs-or)" stroke="${INK}" stroke-width=".8"/>`;
  const tips = `<path d="M${f1(-x)} 0L${f1(-x * 1.08)} ${f1(-h * 0.55)}L${f1(-x * 0.5)} ${f1(-h * 0.18)}L0 ${f1(-h * 0.7)}L${f1(x * 0.5)} ${f1(-h * 0.18)}L${f1(x * 1.08)} ${f1(-h * 0.55)}L${f1(x)} 0Z" fill="url(#prs-or)" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/>`;
  const gems = [[-x * 0.55, '#2c5fa8'], [0, '#c0203a'], [x * 0.55, '#2c7a4a']].map(([gx, c]) => `<rect x="${f1(gx - 1.6)}" y="${f1(h * 0.21 - 1.6)}" width="3.2" height="3.2" transform="rotate(45 ${f1(gx)} ${f1(h * 0.21)})" fill="${c}" stroke="${INK}" stroke-width=".4"/>`).join('');
  const heads = ducal
    ? [[-x * 1.08, -h * 0.55], [0, -h * 0.7], [x * 1.08, -h * 0.55]].map(([px, py]) => lys(px, py - h * 0.22, h * 0.6, 'url(#prs-or)', INK, 0.5)).join('')
    : [[-x * 1.08, -h * 0.55], [0, -h * 0.7], [x * 1.08, -h * 0.55]].map(([px, py]) => `<circle cx="${f1(px)}" cy="${f1(py)}" r="1.5" fill="#fff6dc" stroke="${INK}" stroke-width=".4"/>`).join('');
  return `${tips}${band}${gems}${heads}`;
}
const rivet = (x, y, r = 1.1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="#2b3137"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.45)}" fill="#fff" fill-opacity=".7"/>`;
const gem = (x, y, r, c) => `<rect x="${f1(x - r)}" y="${f1(y - r)}" width="${f1(r * 2)}" height="${f1(r * 2)}" transform="rotate(45 ${f1(x)} ${f1(y)})" fill="${c}" stroke="${INK}" stroke-width=".5"/><rect x="${f1(x - r * 0.35)}" y="${f1(y - r * 0.75)}" width="${f1(r * 0.5)}" height="${f1(r * 0.5)}" fill="#fff" fill-opacity=".6"/>`;

/* ------------------------------------------------------------------ */
/* Défs partagées (posées une fois dans la page ; aucune n'est animée)  */
/* ------------------------------------------------------------------ */

const lin = (id, stops, more = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${more}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rad = (id, stops, more = '') => `<radialGradient id="${id}" ${more}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const PRS_DEFS = `${lin('prs-cu', [[0, '#ecb27c'], [0.5, '#b8733a'], [1, '#74401d']])}
  ${lin('prs-st', [[0, '#fbfcfd'], [0.45, '#c3cbd1'], [1, '#6d7882']])}
  ${lin('prs-ve', [[0, '#fff1c2'], [0.45, '#e0b75a'], [1, '#8d6320']])}
  ${lin('prs-or', [[0, '#fff4c0'], [0.35, '#f0c552'], [0.72, '#c18a26'], [1, '#7a5212']])}
  ${lin('prs-orh', [[0, '#8d6320'], [0.55, '#f0c552'], [1, '#fff1c2']], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('prs-brz', [[0, '#5e3a12'], [0.6, '#a8741c'], [1, '#e0b75a']], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('prs-wood', [[0, '#8a5a2e'], [1, '#4a2a12']], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('prs-f-fe', [[0, '#4d5760'], [1, '#262c31']])}
  ${lin('prs-veil', [[0, '#0c0604', 0.62], [0.32, '#0c0604', 0.35], [0.5, '#0c0604', 0]], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('prs-veil-l', [[0, '#fff8ea', 0.6], [0.3, '#fff8ea', 0.3], [0.48, '#fff8ea', 0]], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('prs-sweep', [[0, '#fff6d8', 0], [0.5, '#fff6d8', 0.8], [1, '#fff6d8', 0]], 'x1="0" y1="0" x2="1" y2="0"')}
  ${rad('prs-az', [[0, '#4c8ad0'], [1, '#17355e']])}
  ${rad('prs-gu', [[0, '#d95a3c'], [1, '#6e180c']])}
  ${rad('prs-pu', [[0, '#7a3a90'], [1, '#2a1033']])}
  ${rad('prs-glow', [[0, '#ffeaa6', 0.95], [0.45, '#ffc94a', 0.4], [1, '#ffc94a', 0]])}
  ${rad('prs-f-gu', [[0, '#a8341f'], [0.6, '#6a1a0c'], [1, '#2e0804']], 'cx=".5" cy=".5" r=".75"')}
  ${rad('prs-f-nuit', [[0, '#40195a'], [0.6, '#1f0c2c'], [1, '#0c0512']], 'cx=".5" cy=".5" r=".8"')}
  <pattern id="prs-pt-hatch" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 5L5 0M4 6L6 4" stroke="#9c7f55" stroke-opacity=".5" stroke-width=".5"/></pattern>
  <pattern id="prs-pt-loz" width="16" height="11" patternUnits="userSpaceOnUse"><path d="M8 0L16 5.5L8 11L0 5.5Z" fill="none" stroke="#a3afb8" stroke-opacity=".32" stroke-width=".5"/><circle cx="8" cy="5.5" r=".7" fill="#a3afb8" fill-opacity=".4"/></pattern>
  <pattern id="prs-pt-damas" width="26" height="22" patternUnits="userSpaceOnUse"><path d="M0 0C6 5 7 7 13 11C19 15 20 17 26 22M26 0C20 5 19 7 13 11C7 15 6 17 0 22" fill="none" stroke="#5d8cc4" stroke-opacity=".5" stroke-width=".8"/>${[[13, 0], [13, 22], [0, 11], [26, 11]].map(([x, y]) => `<g transform="translate(${x} ${y})" fill="#7aa6d8" fill-opacity=".45"><ellipse rx="1.1" ry="2.8"/><ellipse rx="2.8" ry="1.1"/></g>`).join('')}</pattern>
  <pattern id="prs-pt-erm" width="10" height="12" patternUnits="userSpaceOnUse"><rect width="10" height="12" fill="#fbf7ee"/><path d="M5 4.2L3.7 8.6H6.3Z" fill="#1a0f0a"/><circle cx="5" cy="2.8" r=".7" fill="#1a0f0a"/><circle cx="3.8" cy="3.8" r=".6" fill="#1a0f0a"/><circle cx="6.2" cy="3.8" r=".6" fill="#1a0f0a"/></pattern>
  <clipPath id="prs-clip-card"><path d="${octD(330, 74, 0.5)}"/></clipPath>
  <clipPath id="prs-clip-sh20"><path d="${shieldD(17.5, 47)}"/></clipPath>`;
/** Défs du prestige à poser dans un SVG : une fois dans la page (le <use> les garde), en ligne hors navigateur. */
const defs = () => `<defs>${sharedSvg('prs-defs', () => PRS_DEFS)}</defs>`;

/* ------------------------------------------------------------------ */
/* Les six rangs                                                       */
/* ------------------------------------------------------------------ */
// Chaque rang : fond(w, h, cx, cy, card) dans une boîte w × h (cx, cy : centre du médaillon) ; orn() : ornements
// de part et d'autre (derrière le médaillon) ; med(n) : le médaillon et son chiffre ; border(w, h) : filets de la
// carte. Coordonnées du médaillon centrées sur l'origine, à l'échelle de la carte (330 × 74).
// top / bot : débord de l'ensemble au-dessus et au-dessous du centre ; mt : haut du médaillon seul (couronne comprise).

const ECUYER = {
  tier: 1, light: true,
  fond: (w, h, cx, cy, card) => `<rect width="${w}" height="${h}" fill="#dccaa5"/><rect width="${w}" height="${h}" fill="url(#prs-pt-hatch)"/>${card ? `<rect width="${w}" height="${h}" fill="url(#prs-veil-l)"/>` : ''}`,
  border: (w, h) => `<path d="${octD(w, h, 0.8)}" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="${octD(w, h, 3.6, 4)}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width=".6"/>`,
  orn: () => mirror(`<path d="M24 0H50" stroke="${INK}" stroke-opacity=".55" stroke-width="1"/><path d="M50 0L54 -3L58 0L54 3Z" fill="#b8733a" stroke="${INK}" stroke-width=".6"/>`),
  med: (n) => `<path d="${shieldD(18, 48)}" fill="url(#prs-cu)" stroke="${INK}" stroke-width="1.6"/><path d="${shieldD(15, 42)}" fill="none" stroke="#f6d3a8" stroke-opacity=".55" stroke-width=".7"/>${num(n, 26, '#fff1dc', '#5a2c12', 2.2)}`,
  top: 25, bot: 25, mt: 24,
};

/** Épée pointe en haut, garde à l'origine. */
const sword = (len) => `<path d="M-1.9 0V${f1(-len + 7)}L0 ${f1(-len)}L1.9 ${f1(-len + 7)}V0Z" fill="url(#prs-st)" stroke="${INK}" stroke-width=".7"/><path d="M0 -2V${f1(-len + 9)}" stroke="#6d7882" stroke-width=".6"/><rect x="-9" y="0" width="18" height="2.8" rx=".8" fill="#8a949c" stroke="${INK}" stroke-width=".7"/><rect x="-1.4" y="2.8" width="2.8" height="8" fill="#5a3418" stroke="${INK}" stroke-width=".6"/><path d="M0 10.6L2.4 13L0 15.4L-2.4 13Z" fill="#8a949c" stroke="${INK}" stroke-width=".6"/>`;
const CHEVALIER = {
  tier: 2, light: false,
  fond: (w, h, cx, cy, card) => `<rect width="${w}" height="${h}" fill="url(#prs-f-fe)"/><rect width="${w}" height="${h}" fill="url(#prs-pt-loz)"/>${card ? `<rect width="${w}" height="${h}" fill="url(#prs-veil)"/>` : ''}`,
  border: (w, h) => `<path d="${octD(w, h, 1.2)}" fill="none" stroke="#1b2024" stroke-width="2.6"/><path d="${octD(w, h, 3.2, 5)}" fill="none" stroke="#c3cbd1" stroke-opacity=".7" stroke-width="1"/>${[[9, 9], [w - 9, 9], [9, h - 9], [w - 9, h - 9]].map(([x, y]) => rivet(x, y, 1.5)).join('')}`,
  orn: () => `${T(0, 8, sword(62), 'rotate(40)')}${T(0, 8, sword(62), 'rotate(-40)')}`,
  med: (n) => `<path d="${shieldD(20, 52)}" fill="url(#prs-st)" stroke="${INK}" stroke-width="1.6"/><path d="${shieldD(16.5, 45)}" fill="none" stroke="#6d7882" stroke-width="1"/>${rivet(-13, -20)}${rivet(13, -20)}${rivet(-13, 6)}${rivet(13, 6)}${num(n, 25, '#2a1912', '#f4f6f7', 1.8)}`,
  top: 44, bot: 27, mt: 26,
};

/** Rinceau d'or vers la droite, depuis le bord de l'écu, fini par un lys. */
const scroll = () => {
  const d = 'M0 0C8 -10 18 -10 24 -3S34 9 42 4S52 -6 58 -2';
  const curls = 'M24 -3C22 2 16 2 16 -2S20 -6 22 -4M42 4C43 -1 48 -1 48 2S45 6 43 5';
  const leaves = [[12, -7, -30], [32, 5, 25], [50, -3, -20]].map(([x, y, a]) => `<path d="M0 0Q3 -2.6 7 0Q3 2.6 0 0Z" transform="translate(${x} ${y}) rotate(${a})" fill="url(#prs-ve)" stroke="${INK}" stroke-width=".4"/>`).join('');
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#prs-ve)" stroke-width="2" stroke-linecap="round"/><path d="${curls}" fill="none" stroke="#d9b25a" stroke-width="1.1" stroke-linecap="round"/>${leaves}${lys(66, -4, 15, 'url(#prs-ve)', INK, 0.6)}`;
};
const BANNERET = {
  tier: 3, light: false,
  fond: (w, h, cx, cy, card) => `<rect width="${w}" height="${h}" fill="#1d406c"/><rect width="${w}" height="${h}" fill="url(#prs-pt-damas)"/>${card ? `<rect width="${w}" height="${h}" fill="url(#prs-veil)"/>` : ''}`,
  border: (w, h) => `<path d="${octD(w, h, 0.8)}" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="${octD(w, h, 2.8, 5)}" fill="none" stroke="url(#prs-ve)" stroke-width="1.8"/>`,
  orn: () => mirror(T(20, 0, scroll())),
  med: (n) => `<path d="${shieldD(21, 54)}" fill="url(#prs-ve)" stroke="${INK}" stroke-width="1.5"/><path d="${shieldD(17.5, 47)}" fill="url(#prs-az)" stroke="#6e4b14" stroke-width=".8"/>${[-14, -7, 0, 7, 14].map((x) => `<circle cx="${x}" cy="-25.2" r=".9" fill="#fff4c0"/>`).join('')}${num(n, 26, 'url(#prs-or)', '#2a1806', 2)}<g clip-path="url(#prs-clip-sh20)">${A('sweep', { t: 7, b: -2, x0: -46, x1: 46 }, '<rect x="-7" y="-30" width="14" height="60" fill="url(#prs-sweep)" transform="skewX(-18)"/>')}</g>`,
  top: 27, bot: 27, mt: 27,
};

/** Lance (pied à l'origine, pointe en haut) et son oriflamme qui flotte vers +x. */
const lance = (len) => {
  const top = -len;
  const flag = `<path d="M0 0H24L17 5.5L24 11H0Z" fill="#b3311c" stroke="${INK}" stroke-width=".7" stroke-linejoin="round"/><path d="M0 4H19" stroke="#f0c552" stroke-width="1.6"/>`;
  return `<path d="M0 0V${f1(top + 6)}" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M0 0V${f1(top + 6)}" stroke="url(#prs-wood)" stroke-width="2"/><path d="M0 ${f1(top)}L2.6 ${f1(top + 6)}L0 ${f1(top + 8)}L-2.6 ${f1(top + 6)}Z" fill="url(#prs-st)" stroke="${INK}" stroke-width=".6"/>${T(0.8, top + 9, A('wave', { t: 2.8, r: 9 }, flag))}`;
};
/** Quadrilobe : union de cercles, contour d'encre dessous, or, puis émail. */
const quatre = (r, d, fill, extra = 0) => [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${f1(r + extra)}" fill="${fill}"/>`).join('');
const BARON = {
  tier: 4, light: false, busy: true,
  fond: (w, h, cx, cy, card) => {
    const r = rng(31);
    const cols = ['#9e2a17', '#2b5a91', '#c99a2e', '#3e6f47', '#7a3570', '#2b5a91', '#9e2a17'];
    let q = '';
    const qw = 22;
    const qh = 16;
    for (let j = -1; j <= Math.ceil((h * 2) / qh) + 1; j++) {
      for (let i = -1; i <= Math.ceil(w / qw) + 1; i++) {
        const x = i * qw + (j % 2 ? qw / 2 : 0);
        const y = (j * qh) / 2;
        q += `<path d="M${f1(x)} ${f1(y - qh / 2)}L${f1(x + qw / 2)} ${f1(y)}L${f1(x)} ${f1(y + qh / 2)}L${f1(x - qw / 2)} ${f1(y)}Z" fill="${cols[Math.floor(r() * cols.length)]}" fill-opacity="${f1(between(r, 0.55, 0.95))}"/>`;
      }
    }
    return `<rect width="${w}" height="${h}" fill="#1b100b"/><g stroke="#1b100b" stroke-width="1.4" stroke-linejoin="round">${q}</g>${A('pulse', { t: 4.6, lo: 0.35 }, `<ellipse cx="${cx}" cy="${cy}" rx="${f1(w * 0.42)}" ry="${f1(h * 0.9)}" fill="url(#prs-glow)" opacity=".75"/>`)}${card ? `<rect width="${w}" height="${h}" fill="url(#prs-veil)"/>` : ''}`;
  },
  border: (w, h) => `<path d="${octD(w, h, 0.9)}" fill="none" stroke="${INK}" stroke-width="1.8"/><path d="${octD(w, h, 2.9, 5)}" fill="none" stroke="url(#prs-or)" stroke-width="2.4"/><path d="${octD(w, h, 4.9, 5)}" fill="none" stroke="#1b100b" stroke-width="1"/>`,
  orn: () => `${A('pulse', { t: 4, lo: 0.4 }, '<ellipse rx="44" ry="32" fill="url(#prs-glow)"/>')}${mirror(T(11, 27, lance(78), 'rotate(24)'))}`,
  med: (n) => `${quatre(12.5, 11.5, INK, 1.6)}${quatre(12.5, 11.5, 'url(#prs-or)')}${quatre(9.8, 11.5, 'url(#prs-gu)')}${[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => `<circle cx="${f1(sx * 12)}" cy="${f1(sy * 12)}" r="1.3" fill="#fff4c0" stroke="${INK}" stroke-width=".4"/>`).join('')}${num(n, 25, 'url(#prs-or)', '#3d0a04', 2.2)}`,
  top: 50, bot: 30, mt: 25,
};

const COMTE = {
  tier: 5, light: false, busy: true,
  fond: (w, h, cx, cy, card) => {
    const R = Math.max(w, h) * 1.3;
    const ray = (a) => {
      const d = (2.4 * Math.PI) / 180;
      const p = (t) => `${f1(cx + R * Math.cos(t))} ${f1(cy + R * Math.sin(t))}`;
      return `M${f1(cx)} ${f1(cy)}L${p(a - d)}L${p(a + d)}Z`;
    };
    const set = (off) => Array.from({ length: 18 }, (_, k) => ray(((k * 20 + off) * Math.PI) / 180)).join('');
    const r = rng(53);
    const glints = Array.from({ length: card ? 6 : 4 }, (_, k) => glint(between(r, 0.08, 0.92) * w, between(r, 0.15, 0.85) * h, between(r, 1.2, 2), 3.8, -k * 0.65)).join('');
    return `<rect width="${w}" height="${h}" fill="url(#prs-f-gu)"/>${A('shim', { t: 3.6, b: 0 }, `<path d="${set(0)}" fill="#f3c955" fill-opacity=".3"/>`)}${A('shim', { t: 3.6, b: -1.8 }, `<path d="${set(10)}" fill="#f3c955" fill-opacity=".22"/>`)}${glints}${card ? `<rect width="${w}" height="${h}" fill="url(#prs-veil)"/>` : ''}`;
  },
  border: (w, h) => `<path d="${octD(w, h, 1)}" fill="none" stroke="${INK}" stroke-width="2"/><path d="${octD(w, h, 3.1, 5)}" fill="none" stroke="url(#prs-or)" stroke-width="3"/><path d="${octD(w, h, 6, 5)}" fill="none" stroke="#f0c552" stroke-opacity=".7" stroke-width=".8"/>${[[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]].map(([x, y]) => gem(x, y, 2, '#c0203a')).join('')}`,
  orn: () => `${A('pulse', { t: 3.4, lo: 0.45 }, '<ellipse rx="50" ry="36" fill="url(#prs-glow)"/>')}${mirror(T(18, -4, A('flap', { t: 4.8, r: -5 }, wing(7, -6, -62, 36, 50, 7, 'url(#prs-orh)'))))}`,
  med: (n) => `<path d="${shieldD(21, 54)}" fill="url(#prs-or)" stroke="${INK}" stroke-width="1.6"/><path d="${shieldD(17, 46)}" fill="url(#prs-gu)" stroke="#7a5212" stroke-width=".8"/>${gem(-13, -19, 1.8, '#c0203a')}${gem(13, -19, 1.8, '#c0203a')}${gem(0, 21, 1.8, '#c0203a')}${T(0, -27, crown(26, 14))}${num(n, 25, 'url(#prs-or)', '#3d0a04', 2.2)}`,
  top: 52, bot: 27, mt: 38,
};

const DUC = {
  tier: 5, light: false, busy: true, summit: true,
  fond: (w, h, cx, cy, card) => {
    const r = rng(97);
    let lines = '';
    let starsS = '';
    const zones = [[0.04, 0.3], [0.7, 0.96]];
    for (const [z0, z1] of zones) {
      for (let c = 0; c < 2; c++) {
        let px = between(r, z0, z1) * w;
        let py = between(r, 0.15, 0.85) * h;
        const pts = [[px, py]];
        for (let k = 0; k < 3; k++) {
          px = Math.min(w * z1, Math.max(w * z0, px + between(r, -22, 22)));
          py = Math.min(h * 0.9, Math.max(h * 0.1, py + between(r, -18, 18)));
          pts.push([px, py]);
        }
        lines += `<path d="M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}" fill="none" stroke="#f0c552" stroke-opacity=".4" stroke-width=".5"/>`;
        starsS += pts.map(([x, y]) => T(x, y, star4(between(r, 1.2, 2.1), '#f6d784'))).join('');
      }
    }
    const tw = Array.from({ length: card ? 7 : 5 }, (_, k) => glint(between(r, 0.03, 0.97) * w, between(r, 0.1, 0.9) * h, between(r, 1, 1.8), 4.2, -k * 0.6)).join('');
    const dust = Array.from({ length: card ? 16 : 10 }, () => {
      const t = between(r, 5, 8);
      return T(between(r, 0.02, 0.98) * w, h + 3, A('rise', { t, b: -r() * t, y: -(h + 8), hi: f1(between(r, 0.5, 0.95)) }, '<path d="M0 -1.4L1 0L0 1.4L-1 0Z" fill="#ffe08a"/>'));
    }).join('');
    const sweep = A('sweep', { t: 6.5, b: -1, x0: -70, x1: w + 70 }, `<rect x="-20" y="${f1(-h * 0.3)}" width="40" height="${f1(h * 1.6)}" fill="url(#prs-sweep)" opacity=".45" transform="skewX(-22)"/>`);
    return `<rect width="${w}" height="${h}" fill="url(#prs-f-nuit)"/>${lines}${starsS}${tw}${A('pulse', { t: 3.2, lo: 0.4 }, `<ellipse cx="${cx}" cy="${cy}" rx="${f1(w * 0.3)}" ry="${f1(h * 0.8)}" fill="url(#prs-glow)" opacity=".55"/>`)}${dust}${sweep}${card ? `<rect width="${w}" height="${h}" fill="url(#prs-veil)"/>` : ''}`;
  },
  border: (w, h) => `<path d="${octD(w, h, 1.1)}" fill="none" stroke="${INK}" stroke-width="2.2"/><path d="${octD(w, h, 3.4, 5)}" fill="none" stroke="url(#prs-or)" stroke-width="3.4"/><path d="${octD(w, h, 5.6, 5)}" fill="none" stroke="${INK}" stroke-width=".8"/><path d="${octD(w, h, 7, 5)}" fill="none" stroke="#f0c552" stroke-opacity=".8" stroke-width=".9"/>${[[11, 11], [w - 11, 11], [11, h - 11], [w - 11, h - 11]].map(([x, y]) => lys(x, y, 9, 'url(#prs-or)', INK, 0.5)).join('')}`,
  orn: () => `${A('pulse', { t: 3, lo: 0.5 }, '<ellipse rx="60" ry="42" fill="url(#prs-glow)"/>')}${mirror(`${T(20, -6, A('flap', { t: 5.4, r: -6 }, wing(8, -2, -64, 44, 58, 7.5, 'url(#prs-brz)')))}${T(20, -4, A('flap', { t: 5.4, b: -0.25, r: -4 }, wing(7, -10, -58, 32, 44, 7, 'url(#prs-orh)')))}${T(15, 18, A('flap', { t: 5.4, b: -0.4, r: 4 }, wing(3, 18, 46, 24, 32, 6, 'url(#prs-orh)')))}`)}`,
  med: (n) => `<path d="${shieldD(24, 60)}" fill="url(#prs-or)" stroke="${INK}" stroke-width="1.8"/><path d="${shieldD(20, 52)}" fill="url(#prs-pt-erm)" stroke="#7a5212" stroke-width=".9"/>${[[-17, -24, '#2c5fa8'], [0, -26, '#c0203a'], [17, -24, '#2c5fa8'], [-20, 2, '#c0203a'], [20, 2, '#c0203a'], [0, 27.5, '#2c5fa8']].map(([x, y, c]) => gem(x, y, 1.9, c)).join('')}<rect x="-15" y="-10" width="30" height="22" rx="4" fill="url(#prs-pu)" stroke="url(#prs-or)" stroke-width="1.6"/>${T(0, 1, num(n, 25, 'url(#prs-or)', '#1c0a22', 2))}${T(0, -30, crown(32, 17, true))}`,
  top: 62, bot: 46, mt: 51,
};

/** Sous le niveau 5 : un écu de parchemin nu, avec le niveau. */
const NOVICE = {
  tier: 0, light: true,
  orn: () => '',
  med: (n) => `<path d="${shieldD(17, 46)}" fill="#efe1c9" stroke="${INK}" stroke-width="1.6"/><path d="${shieldD(14, 40)}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width=".7"/>${num(n, 25, INK, '#fdf6ea', 1.6)}`,
  top: 24, bot: 24, mt: 23,
};

/** Dessin de chaque rang (id de PRESTIGE, js/unlocks.js), et du médaillon sans rang (novice). */
export const PRESTIGE_ART = { ecuyer: ECUYER, chevalier: CHEVALIER, banneret: BANNERET, baron: BARON, comte: COMTE, duc: DUC, novice: NOVICE };

/* ------------------------------------------------------------------ */
/* Médaillon de la bannière                                            */
/* ------------------------------------------------------------------ */

/** Place du médaillon (boîte 300 × h) : centre (x, y relatif au milieu), échelle du médaillon et des ornements. */
const MED = { x: 23, dy: 1, km: 0.55, ko: 0.36 };

/**
 * Médaillon de prestige, à gauche de la bannière (à la place de l'ancien écu) : l'habit du rang porté, le niveau en
 * chiffre. rank : objet de PRESTIGE (prestigeOf) ou null (Sans rang). Calque SVG de toute la bannière (300 × h).
 */
export function medallionSvg(rank, level, { h = 80 } = {}) {
  const id = rank && PRESTIGE_ART[rank.id] ? rank.id : 'novice';
  const R = PRESTIGE_ART[id];
  const n = Math.max(1, Math.floor(Number(level) || 1));
  const orn = R.orn();
  const body = `${orn ? `<g transform="scale(${MED.ko})">${orn}</g>` : ''}<g class="prs-med" transform="scale(${MED.km})">${R.med(n)}</g>`;
  return `<svg class="plate-lay plate-lay-med prs-${id}" data-rank="${id}" viewBox="0 0 300 ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${defs()}${T(MED.x, h / 2 + MED.dy, body)}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Carte de prestige (éditeur)                                         */
/* ------------------------------------------------------------------ */

const CW = 330;
const CH = 74;
/**
 * Carte d'un rang pour l'éditeur : l'habit en grand sur son fond, l'intitulé à gauche ; state 'open' (obtenu),
 * 'worn' (porté) ou 'locked' (cadenas, figée) ; note : ce qui manque (« 3 niveaux »), lu par les lecteurs d'écran.
 */
export function prestigeCard(rankId, state = 'open', note = '') {
  const R = PRESTIGE_ART[rankId];
  const P = PRESTIGE.find((x) => x.id === rankId);
  if (!R || !P || rankId === 'novice') return '';
  const cx = CW / 2;
  const cy = CH / 2;
  const ot = Math.max(3, R.top - CH / 2 + 3);
  const ob = Math.max(3, R.bot - CH / 2 + 3);
  const tail = state === 'locked' ? `<span class="prs-lock">${icon('lock')}</span>` : state === 'worn' ? '<span class="prs-worn">Porté</span>' : '';
  const say = state === 'locked' ? `verrouillé${note ? `, encore ${note}` : ''}` : state === 'worn' ? 'porté' : 'obtenu';
  const svg = `<svg class="prs-card-svg" viewBox="0 0 ${CW} ${CH}" aria-hidden="true" focusable="false">${defs()}<g clip-path="url(#prs-clip-card)">${R.fond(CW, CH, cx, cy, true)}</g>${R.border(CW, CH)}${T(cx, cy, `${R.orn()}${R.med(P.lvl)}`)}</svg>`;
  return `<div class="prs-card prs-${rankId}${R.light ? ' is-light' : ''}${state === 'locked' ? ' is-locked' : ''}${state === 'worn' ? ' is-worn' : ''}" style="--ot:${f1(ot)};--ob:${f1(ob)}" role="img" aria-label="Prestige ${esc(P.label)}, niveau ${P.lvl}, ${esc(say)}">
    ${svg}
    <span class="prs-card-t" aria-hidden="true"><b>${esc(P.label)}</b><small>Niveau ${P.lvl}</small></span>${tail}
  </div>`;
}

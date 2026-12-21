// Labo « Classement pleine hauteur et bannières de prestige » (préfixe lpr-).
//
// 1. Le classement avec la bannière du profil (300 × 80, plus de version fine) : maquettes de téléphone en iframe
//    (cette même page, ?ecran=…), avec les vraies règles du jeu (css/profile.css, media queries comprises), et
//    mesures prises dans l'iframe : hauteur d'une ligne, joueurs visibles.
// 2. Les rangs de prestige : six habits de niveau (5, 10, 20, 30, 40, 50), du plus sobre au plus riche, dans
//    l'esprit des « cartes de prestige » (médaillon central à chiffre, symétrie, fond qui s'enrichit, cadenas),
//    traduits en héraldique : écu, épées, rinceaux, lances, ailes, couronnes ; lin, fer, damas, vitrail, gloire, nuit.
// 3. Les mêmes sur la bannière du joueur, en deux mises en page, et dans le classement.
//
// Interdits tenus : aucune bordure d'accent sur un flanc ; rien ne suit le contour ; rien de rond qui tourne ;
// ni animateMotion ni offset-path. Animations en CSS (opacité, transform) ; aucun dégradé animé (le reflet est un
// calque qui se déplace). prefers-reduced-motion fige tout.
import { plateHtml, liveShine } from '../../js/ui/plate.js';
import { levelOf } from '../../js/unlocks.js';
import { LYS } from '../../js/ui/art.js';
import { icon } from '../../js/ui/icons.js';

const INK = '#3b1a12';
const f1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const between = (r, a, b) => a + r() * (b - a);
/** Les têtes du jeu sont en chemin relatif à la racine : la page est deux dossiers plus bas. */
const fixSrc = (html) => html.replaceAll('src="img/', 'src="../../img/');

/* ------------------------------------------------------------------ */
/* Petites pièces SVG                                                  */
/* ------------------------------------------------------------------ */

const UNIT = { t: 's', b: 's', x: 'px', y: 'px', x0: 'px', x1: 'px', r: 'deg' };
const vars = (v) => Object.entries(v).map(([k, x]) => `--${k}:${typeof x === 'number' ? `${f1(x)}${UNIT[k] ?? ''}` : x}`).join(';');
/** Groupe animé autour de son origine locale : name est la keyframe (lpr-<name>). */
const A = (name, v, inner) => `<g class="lpr-a lpr-${name}" style="${vars(v)}">${inner}</g>`;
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
  const band = `<path d="M${f1(-x)} 0V${f1(h * 0.42)}H${f1(x)}V0Z" fill="url(#lpr-or)" stroke="${INK}" stroke-width=".8"/>`;
  const tips = `<path d="M${f1(-x)} 0L${f1(-x * 1.08)} ${f1(-h * 0.55)}L${f1(-x * 0.5)} ${f1(-h * 0.18)}L0 ${f1(-h * 0.7)}L${f1(x * 0.5)} ${f1(-h * 0.18)}L${f1(x * 1.08)} ${f1(-h * 0.55)}L${f1(x)} 0Z" fill="url(#lpr-or)" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/>`;
  const gems = [[-x * 0.55, '#2c5fa8'], [0, '#c0203a'], [x * 0.55, '#2c7a4a']].map(([gx, c]) => `<rect x="${f1(gx - 1.6)}" y="${f1(h * 0.21 - 1.6)}" width="3.2" height="3.2" transform="rotate(45 ${f1(gx)} ${f1(h * 0.21)})" fill="${c}" stroke="${INK}" stroke-width=".4"/>`).join('');
  const heads = ducal
    ? [[-x * 1.08, -h * 0.55], [0, -h * 0.7], [x * 1.08, -h * 0.55]].map(([px, py]) => lys(px, py - h * 0.22, h * 0.6, 'url(#lpr-or)', INK, 0.5)).join('')
    : [[-x * 1.08, -h * 0.55], [0, -h * 0.7], [x * 1.08, -h * 0.55]].map(([px, py]) => `<circle cx="${f1(px)}" cy="${f1(py)}" r="1.5" fill="#fff6dc" stroke="${INK}" stroke-width=".4"/>`).join('');
  return `${tips}${band}${gems}${heads}`;
}
const rivet = (x, y, r = 1.1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="#2b3137"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.45)}" fill="#fff" fill-opacity=".7"/>`;
const gem = (x, y, r, c) => `<rect x="${f1(x - r)}" y="${f1(y - r)}" width="${f1(r * 2)}" height="${f1(r * 2)}" transform="rotate(45 ${f1(x)} ${f1(y)})" fill="${c}" stroke="${INK}" stroke-width=".5"/><rect x="${f1(x - r * 0.35)}" y="${f1(y - r * 0.75)}" width="${f1(r * 0.5)}" height="${f1(r * 0.5)}" fill="#fff" fill-opacity=".6"/>`;

/* ------------------------------------------------------------------ */
/* Défs partagées (posées une fois par document ; aucune n'est animée) */
/* ------------------------------------------------------------------ */

const lin = (id, stops, more = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${more}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rad = (id, stops, more = '') => `<radialGradient id="${id}" ${more}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const DEFS = `<svg class="lpr-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  ${lin('lpr-cu', [[0, '#ecb27c'], [0.5, '#b8733a'], [1, '#74401d']])}
  ${lin('lpr-st', [[0, '#fbfcfd'], [0.45, '#c3cbd1'], [1, '#6d7882']])}
  ${lin('lpr-ve', [[0, '#fff1c2'], [0.45, '#e0b75a'], [1, '#8d6320']])}
  ${lin('lpr-or', [[0, '#fff4c0'], [0.35, '#f0c552'], [0.72, '#c18a26'], [1, '#7a5212']])}
  ${lin('lpr-orh', [[0, '#8d6320'], [0.55, '#f0c552'], [1, '#fff1c2']], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('lpr-brz', [[0, '#5e3a12'], [0.6, '#a8741c'], [1, '#e0b75a']], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('lpr-wood', [[0, '#8a5a2e'], [1, '#4a2a12']], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('lpr-f-fe', [[0, '#4d5760'], [1, '#262c31']])}
  ${lin('lpr-veil', [[0, '#0c0604', 0.62], [0.32, '#0c0604', 0.35], [0.5, '#0c0604', 0]], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('lpr-veil-l', [[0, '#fff8ea', 0.6], [0.3, '#fff8ea', 0.3], [0.48, '#fff8ea', 0]], 'x1="0" y1="0" x2="1" y2="0"')}
  ${lin('lpr-sweep', [[0, '#fff6d8', 0], [0.5, '#fff6d8', 0.8], [1, '#fff6d8', 0]], 'x1="0" y1="0" x2="1" y2="0"')}
  ${rad('lpr-az', [[0, '#4c8ad0'], [1, '#17355e']])}
  ${rad('lpr-gu', [[0, '#d95a3c'], [1, '#6e180c']])}
  ${rad('lpr-pu', [[0, '#7a3a90'], [1, '#2a1033']])}
  ${rad('lpr-glow', [[0, '#ffeaa6', 0.95], [0.45, '#ffc94a', 0.4], [1, '#ffc94a', 0]])}
  ${rad('lpr-f-gu', [[0, '#a8341f'], [0.6, '#6a1a0c'], [1, '#2e0804']], 'cx=".5" cy=".5" r=".75"')}
  ${rad('lpr-f-nuit', [[0, '#40195a'], [0.6, '#1f0c2c'], [1, '#0c0512']], 'cx=".5" cy=".5" r=".8"')}
  <pattern id="lpr-pt-hatch" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M-1 1L1 -1M0 5L5 0M4 6L6 4" stroke="#9c7f55" stroke-opacity=".5" stroke-width=".5"/></pattern>
  <pattern id="lpr-pt-loz" width="16" height="11" patternUnits="userSpaceOnUse"><path d="M8 0L16 5.5L8 11L0 5.5Z" fill="none" stroke="#a3afb8" stroke-opacity=".32" stroke-width=".5"/><circle cx="8" cy="5.5" r=".7" fill="#a3afb8" fill-opacity=".4"/></pattern>
  <pattern id="lpr-pt-damas" width="26" height="22" patternUnits="userSpaceOnUse"><path d="M0 0C6 5 7 7 13 11C19 15 20 17 26 22M26 0C20 5 19 7 13 11C7 15 6 17 0 22" fill="none" stroke="#5d8cc4" stroke-opacity=".5" stroke-width=".8"/>${[[13, 0], [13, 22], [0, 11], [26, 11]].map(([x, y]) => `<g transform="translate(${x} ${y})" fill="#7aa6d8" fill-opacity=".45"><ellipse rx="1.1" ry="2.8"/><ellipse rx="2.8" ry="1.1"/></g>`).join('')}</pattern>
  <pattern id="lpr-pt-erm" width="10" height="12" patternUnits="userSpaceOnUse"><rect width="10" height="12" fill="#fbf7ee"/><path d="M5 4.2L3.7 8.6H6.3Z" fill="#1a0f0a"/><circle cx="5" cy="2.8" r=".7" fill="#1a0f0a"/><circle cx="3.8" cy="3.8" r=".6" fill="#1a0f0a"/><circle cx="6.2" cy="3.8" r=".6" fill="#1a0f0a"/></pattern>
  <clipPath id="lpr-clip-card"><path d="${octD(330, 74, 0.5)}"/></clipPath>
  <clipPath id="lpr-clip-sh20"><path d="${shieldD(17.5, 47)}"/></clipPath>
</defs></svg>`;

/* ------------------------------------------------------------------ */
/* Les six rangs                                                       */
/* ------------------------------------------------------------------ */
// Chaque rang : fond(w, h, cx, cy, card) dans une boîte w × h (cx, cy : centre du médaillon) ; orn() : ornements
// de part et d'autre (derrière le médaillon) ; med(n) : le médaillon et son chiffre ; border(w, h) : filets de la
// carte. Coordonnées du médaillon centrées sur l'origine, à l'échelle de la carte (330 × 74).
// top / bot : débord de l'ensemble au-dessus et au-dessous du centre ; mt : haut du médaillon seul (couronne comprise).

const TIERS = ['', 'Ordinaire', 'Ouvragé', 'Précieux', 'Glorieux', 'Légendaire'];

const ECUYER = {
  id: 'ecuyer', lvl: 5, name: 'Écuyer', tier: 1, light: true,
  what: 'Écu de cuivre et fond de lin. Un simple filet de part et d’autre. Rien ne bouge.',
  fond: (w, h, cx, cy, card) => `<rect width="${w}" height="${h}" fill="#dccaa5"/><rect width="${w}" height="${h}" fill="url(#lpr-pt-hatch)"/>${card ? `<rect width="${w}" height="${h}" fill="url(#lpr-veil-l)"/>` : ''}`,
  border: (w, h) => `<path d="${octD(w, h, 0.8)}" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="${octD(w, h, 3.6, 4)}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width=".6"/>`,
  orn: () => mirror(`<path d="M24 0H50" stroke="${INK}" stroke-opacity=".55" stroke-width="1"/><path d="M50 0L54 -3L58 0L54 3Z" fill="#b8733a" stroke="${INK}" stroke-width=".6"/>`),
  med: (n) => `<path d="${shieldD(18, 48)}" fill="url(#lpr-cu)" stroke="${INK}" stroke-width="1.6"/><path d="${shieldD(15, 42)}" fill="none" stroke="#f6d3a8" stroke-opacity=".55" stroke-width=".7"/>${num(n, 26, '#fff1dc', '#5a2c12', 2.2)}`,
  top: 25, bot: 25, mt: 24,
};

/** Épée pointe en haut, garde à l'origine. */
const sword = (len) => `<path d="M-1.9 0V${f1(-len + 7)}L0 ${f1(-len)}L1.9 ${f1(-len + 7)}V0Z" fill="url(#lpr-st)" stroke="${INK}" stroke-width=".7"/><path d="M0 -2V${f1(-len + 9)}" stroke="#6d7882" stroke-width=".6"/><rect x="-9" y="0" width="18" height="2.8" rx=".8" fill="#8a949c" stroke="${INK}" stroke-width=".7"/><rect x="-1.4" y="2.8" width="2.8" height="8" fill="#5a3418" stroke="${INK}" stroke-width=".6"/><path d="M0 10.6L2.4 13L0 15.4L-2.4 13Z" fill="#8a949c" stroke="${INK}" stroke-width=".6"/>`;
const CHEVALIER = {
  id: 'chevalier', lvl: 10, name: 'Chevalier', tier: 2, light: false,
  what: 'Écu d’acier riveté sur deux épées croisées, fond de fer gravé en losanges, rivets aux coins. Toujours statique.',
  fond: (w, h, cx, cy, card) => `<rect width="${w}" height="${h}" fill="url(#lpr-f-fe)"/><rect width="${w}" height="${h}" fill="url(#lpr-pt-loz)"/>${card ? `<rect width="${w}" height="${h}" fill="url(#lpr-veil)"/>` : ''}`,
  border: (w, h) => `<path d="${octD(w, h, 1.2)}" fill="none" stroke="#1b2024" stroke-width="2.6"/><path d="${octD(w, h, 3.2, 5)}" fill="none" stroke="#c3cbd1" stroke-opacity=".7" stroke-width="1"/>${[[9, 9], [w - 9, 9], [9, h - 9], [w - 9, h - 9]].map(([x, y]) => rivet(x, y, 1.5)).join('')}`,
  orn: () => `${T(0, 8, sword(62), 'rotate(40)')}${T(0, 8, sword(62), 'rotate(-40)')}`,
  med: (n) => `<path d="${shieldD(20, 52)}" fill="url(#lpr-st)" stroke="${INK}" stroke-width="1.6"/><path d="${shieldD(16.5, 45)}" fill="none" stroke="#6d7882" stroke-width="1"/>${rivet(-13, -20)}${rivet(13, -20)}${rivet(-13, 6)}${rivet(13, 6)}${num(n, 25, '#2a1912', '#f4f6f7', 1.8)}`,
  top: 44, bot: 27, mt: 26,
};

/** Rinceau d'or vers la droite, depuis le bord de l'écu, fini par un lys. */
const scroll = () => {
  const d = 'M0 0C8 -10 18 -10 24 -3S34 9 42 4S52 -6 58 -2';
  const curls = 'M24 -3C22 2 16 2 16 -2S20 -6 22 -4M42 4C43 -1 48 -1 48 2S45 6 43 5';
  const leaves = [[12, -7, -30], [32, 5, 25], [50, -3, -20]].map(([x, y, a]) => `<path d="M0 0Q3 -2.6 7 0Q3 2.6 0 0Z" transform="translate(${x} ${y}) rotate(${a})" fill="url(#lpr-ve)" stroke="${INK}" stroke-width=".4"/>`).join('');
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#lpr-ve)" stroke-width="2" stroke-linecap="round"/><path d="${curls}" fill="none" stroke="#d9b25a" stroke-width="1.1" stroke-linecap="round"/>${leaves}${lys(66, -4, 15, 'url(#lpr-ve)', INK, 0.6)}`;
};
const BANNERET = {
  id: 'banneret', lvl: 20, name: 'Banneret', tier: 3, light: false,
  what: 'Écu de vermeil émaillé d’azur, rinceaux d’or finis par des lys, fond de damas bleu bordé d’un filet d’or. Un seul mouvement : un reflet lent passe sur l’écu.',
  fond: (w, h, cx, cy, card) => `<rect width="${w}" height="${h}" fill="#1d406c"/><rect width="${w}" height="${h}" fill="url(#lpr-pt-damas)"/>${card ? `<rect width="${w}" height="${h}" fill="url(#lpr-veil)"/>` : ''}`,
  border: (w, h) => `<path d="${octD(w, h, 0.8)}" fill="none" stroke="${INK}" stroke-width="1.6"/><path d="${octD(w, h, 2.8, 5)}" fill="none" stroke="url(#lpr-ve)" stroke-width="1.8"/>`,
  orn: () => mirror(T(20, 0, scroll())),
  med: (n) => `<path d="${shieldD(21, 54)}" fill="url(#lpr-ve)" stroke="${INK}" stroke-width="1.5"/><path d="${shieldD(17.5, 47)}" fill="url(#lpr-az)" stroke="#6e4b14" stroke-width=".8"/>${[-14, -7, 0, 7, 14].map((x) => `<circle cx="${x}" cy="-25.2" r=".9" fill="#fff4c0"/>`).join('')}${num(n, 26, 'url(#lpr-or)', '#2a1806', 2)}<g clip-path="url(#lpr-clip-sh20)">${A('sweep', { t: 7, b: -2, x0: -46, x1: 46 }, '<rect x="-7" y="-30" width="14" height="60" fill="url(#lpr-sweep)" transform="skewX(-18)"/>')}</g>`,
  top: 27, bot: 27, mt: 27,
};

/** Lance (pied à l'origine, pointe en haut) et son oriflamme qui flotte vers +x. */
const lance = (len) => {
  const top = -len;
  const flag = `<path d="M0 0H24L17 5.5L24 11H0Z" fill="#b3311c" stroke="${INK}" stroke-width=".7" stroke-linejoin="round"/><path d="M0 4H19" stroke="#f0c552" stroke-width="1.6"/>`;
  return `<path d="M0 0V${f1(top + 6)}" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M0 0V${f1(top + 6)}" stroke="url(#lpr-wood)" stroke-width="2"/><path d="M0 ${f1(top)}L2.6 ${f1(top + 6)}L0 ${f1(top + 8)}L-2.6 ${f1(top + 6)}Z" fill="url(#lpr-st)" stroke="${INK}" stroke-width=".6"/>${T(0.8, top + 9, A('wave', { t: 2.8, r: 9 }, flag))}`;
};
/** Quadrilobe : union de cercles, contour d'encre dessous, or, puis émail. */
const quatre = (r, d, fill, extra = 0) => [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${f1(r + extra)}" fill="${fill}"/>`).join('');
const BARON = {
  id: 'baron', lvl: 30, name: 'Baron', tier: 4, light: false, busy: true,
  what: 'Quadrilobe d’or émaillé de gueules entre deux lances à oriflammes qui débordent du cadre. Fond de vitrail éclairé par-derrière. Mouvements discrets : les oriflammes flottent, la lumière du vitrail respire.',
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
    return `<rect width="${w}" height="${h}" fill="#1b100b"/><g stroke="#1b100b" stroke-width="1.4" stroke-linejoin="round">${q}</g>${A('pulse', { t: 4.6, lo: 0.35 }, `<ellipse cx="${cx}" cy="${cy}" rx="${f1(w * 0.42)}" ry="${f1(h * 0.9)}" fill="url(#lpr-glow)" opacity=".75"/>`)}${card ? `<rect width="${w}" height="${h}" fill="url(#lpr-veil)"/>` : ''}`;
  },
  border: (w, h) => `<path d="${octD(w, h, 0.9)}" fill="none" stroke="${INK}" stroke-width="1.8"/><path d="${octD(w, h, 2.9, 5)}" fill="none" stroke="url(#lpr-or)" stroke-width="2.4"/><path d="${octD(w, h, 4.9, 5)}" fill="none" stroke="#1b100b" stroke-width="1"/>`,
  orn: () => `${A('pulse', { t: 4, lo: 0.4 }, '<ellipse rx="44" ry="32" fill="url(#lpr-glow)"/>')}${mirror(T(11, 27, lance(78), 'rotate(24)'))}`,
  med: (n) => `${quatre(12.5, 11.5, INK, 1.6)}${quatre(12.5, 11.5, 'url(#lpr-or)')}${quatre(9.8, 11.5, 'url(#lpr-gu)')}${[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => `<circle cx="${f1(sx * 12)}" cy="${f1(sy * 12)}" r="1.3" fill="#fff4c0" stroke="${INK}" stroke-width=".4"/>`).join('')}${num(n, 25, 'url(#lpr-or)', '#3d0a04', 2.2)}`,
  top: 50, bot: 30, mt: 25,
};

const COMTE = {
  id: 'comte', lvl: 40, name: 'Comte', tier: 5, light: false, busy: true,
  what: 'Écu d’or et de gueules serti de rubis, couronné, entre deux ailes d’or déployées. Fond de gloire : des rayons d’or qui scintillent en alternance, des éclats qui s’allument. Les ailes se soulèvent lentement.',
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
    return `<rect width="${w}" height="${h}" fill="url(#lpr-f-gu)"/>${A('shim', { t: 3.6, b: 0 }, `<path d="${set(0)}" fill="#f3c955" fill-opacity=".3"/>`)}${A('shim', { t: 3.6, b: -1.8 }, `<path d="${set(10)}" fill="#f3c955" fill-opacity=".22"/>`)}${glints}${card ? `<rect width="${w}" height="${h}" fill="url(#lpr-veil)"/>` : ''}`;
  },
  border: (w, h) => `<path d="${octD(w, h, 1)}" fill="none" stroke="${INK}" stroke-width="2"/><path d="${octD(w, h, 3.1, 5)}" fill="none" stroke="url(#lpr-or)" stroke-width="3"/><path d="${octD(w, h, 6, 5)}" fill="none" stroke="#f0c552" stroke-opacity=".7" stroke-width=".8"/>${[[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]].map(([x, y]) => gem(x, y, 2, '#c0203a')).join('')}`,
  orn: () => `${A('pulse', { t: 3.4, lo: 0.45 }, '<ellipse rx="50" ry="36" fill="url(#lpr-glow)"/>')}${mirror(T(18, -4, A('flap', { t: 4.8, r: -5 }, wing(7, -6, -62, 36, 50, 7, 'url(#lpr-orh)'))))}`,
  med: (n) => `<path d="${shieldD(21, 54)}" fill="url(#lpr-or)" stroke="${INK}" stroke-width="1.6"/><path d="${shieldD(17, 46)}" fill="url(#lpr-gu)" stroke="#7a5212" stroke-width=".8"/>${gem(-13, -19, 1.8, '#c0203a')}${gem(13, -19, 1.8, '#c0203a')}${gem(0, 21, 1.8, '#c0203a')}${T(0, -27, crown(26, 14))}${num(n, 25, 'url(#lpr-or)', '#3d0a04', 2.2)}`,
  top: 52, bot: 27, mt: 38,
};

const DUC = {
  id: 'duc', lvl: 50, name: 'Duc', tier: 5, light: false, busy: true, summit: true,
  what: 'Le sommet. Écu d’hermine bordé d’or et de gemmes, cartouche pourpre, couronne ducale à lys, deux paires d’ailes et une queue de plumes qui débordent en haut et en bas. Fond de nuit aux constellations d’or : poussière d’or qui monte, étoiles qui s’allument, un éclat de lumière qui traverse toute la carte. Les ailes battent.',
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
    const sweep = A('sweep', { t: 6.5, b: -1, x0: -70, x1: w + 70 }, `<rect x="-20" y="${f1(-h * 0.3)}" width="40" height="${f1(h * 1.6)}" fill="url(#lpr-sweep)" opacity=".45" transform="skewX(-22)"/>`);
    return `<rect width="${w}" height="${h}" fill="url(#lpr-f-nuit)"/>${lines}${starsS}${tw}${A('pulse', { t: 3.2, lo: 0.4 }, `<ellipse cx="${cx}" cy="${cy}" rx="${f1(w * 0.3)}" ry="${f1(h * 0.8)}" fill="url(#lpr-glow)" opacity=".55"/>`)}${dust}${sweep}${card ? `<rect width="${w}" height="${h}" fill="url(#lpr-veil)"/>` : ''}`;
  },
  border: (w, h) => `<path d="${octD(w, h, 1.1)}" fill="none" stroke="${INK}" stroke-width="2.2"/><path d="${octD(w, h, 3.4, 5)}" fill="none" stroke="url(#lpr-or)" stroke-width="3.4"/><path d="${octD(w, h, 5.6, 5)}" fill="none" stroke="${INK}" stroke-width=".8"/><path d="${octD(w, h, 7, 5)}" fill="none" stroke="#f0c552" stroke-opacity=".8" stroke-width=".9"/>${[[11, 11], [w - 11, 11], [11, h - 11], [w - 11, h - 11]].map(([x, y]) => lys(x, y, 9, 'url(#lpr-or)', INK, 0.5)).join('')}`,
  orn: () => `${A('pulse', { t: 3, lo: 0.5 }, '<ellipse rx="60" ry="42" fill="url(#lpr-glow)"/>')}${mirror(`${T(20, -6, A('flap', { t: 5.4, r: -6 }, wing(8, -2, -64, 44, 58, 7.5, 'url(#lpr-brz)')))}${T(20, -4, A('flap', { t: 5.4, b: -0.25, r: -4 }, wing(7, -10, -58, 32, 44, 7, 'url(#lpr-orh)')))}${T(15, 18, A('flap', { t: 5.4, b: -0.4, r: 4 }, wing(3, 18, 46, 24, 32, 6, 'url(#lpr-orh)')))}`)}`,
  med: (n) => `<path d="${shieldD(24, 60)}" fill="url(#lpr-or)" stroke="${INK}" stroke-width="1.8"/><path d="${shieldD(20, 52)}" fill="url(#lpr-pt-erm)" stroke="#7a5212" stroke-width=".9"/>${[[-17, -24, '#2c5fa8'], [0, -26, '#c0203a'], [17, -24, '#2c5fa8'], [-20, 2, '#c0203a'], [20, 2, '#c0203a'], [0, 27.5, '#2c5fa8']].map(([x, y, c]) => gem(x, y, 1.9, c)).join('')}<rect x="-15" y="-10" width="30" height="22" rx="4" fill="url(#lpr-pu)" stroke="url(#lpr-or)" stroke-width="1.6"/>${T(0, 1, num(n, 25, 'url(#lpr-or)', '#1c0a22', 2))}${T(0, -30, crown(32, 17, true))}`,
  top: 62, bot: 46, mt: 51,
};

const RANKS = [ECUYER, CHEVALIER, BANNERET, BARON, COMTE, DUC];
/** Expérience totale pour atteindre un niveau (js/unlocks.js : levelOf, 300 + 100 × L par niveau). */
const xpFor = (L) => {
  let s = 0;
  for (let l = 1; l < L; l++) s += 300 + 100 * l;
  return s;
};
/** Parties pour y arriver, à 100 par partie et 150 par victoire, avec 40 % de victoires (160 par partie). */
const gamesFor = (L) => Math.round(xpFor(L) / 160 / 5) * 5;
const rankOfLevel = (L) => [...RANKS].reverse().find((R) => L >= R.lvl) ?? null;

/* ------------------------------------------------------------------ */
/* Carte de prestige (liste de choix)                                  */
/* ------------------------------------------------------------------ */

const CW = 330;
const CH = 74;
function cardSvg(R, n = R.lvl) {
  const cx = CW / 2;
  const cy = CH / 2;
  return `<svg class="lpr-card-svg" viewBox="0 0 ${CW} ${CH}" aria-hidden="true" focusable="false"><g clip-path="url(#lpr-clip-card)">${R.fond(CW, CH, cx, cy, true)}</g>${R.border(CW, CH)}${T(cx, cy, `${R.orn()}${R.med(n)}`)}</svg>`;
}
/** state : 'open' (obtenu), 'worn' (porté), 'locked' (cadenas). */
function cardHtml(R, state = 'open', extra = '') {
  const ot = Math.max(3, R.top - CH / 2 + 3);
  const ob = Math.max(3, R.bot - CH / 2 + 3);
  const tail = state === 'locked'
    ? `<span class="lpr-lock">${icon('lock')}</span>`
    : state === 'worn' ? '<span class="lpr-worn">Porté</span>' : '';
  const say = state === 'locked' ? `verrouillé, encore ${extra}` : state === 'worn' ? 'porté' : 'obtenu';
  return `<div class="lpr-card${R.light ? ' is-light' : ''}${state === 'locked' ? ' is-locked' : ''}${state === 'worn' ? ' is-worn' : ''}" style="--ot:${f1(ot)};--ob:${f1(ob)}" role="img" aria-label="Prestige ${esc(R.name)}, niveau ${R.lvl}, ${say}">
    ${cardSvg(R)}
    <span class="lpr-card-t" aria-hidden="true"><b>${esc(R.name)}</b><small>Niveau ${R.lvl}</small></span>${tail}
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Joueurs                                                             */
/* ------------------------------------------------------------------ */

/** Parties et victoires qui donnent ce niveau (levelOf du jeu, vérifié). */
function statsFor(L) {
  let games = Math.max(1, Math.ceil((xpFor(L) + 120) / 167.5));
  const at = (g) => levelOf({ games: g, wins: Math.round(g * 0.45) }).level;
  while (at(games) < L) games++;
  while (games > 1 && at(games) > L) games--;
  return { games, wins: Math.round(games * 0.45) };
}
const look = (o) => ({ v: 1, shape: 'classique', field: 'plein', t1: 'gueules', t2: 'or', charge: 'de', ct: 'or', frame: 'parchemin', decor: 'aucun', crown: 'aucun', fx: 'aucun', medals: [], ...o });
const PLAYERS = [
  ['Aldebert', 'roi', 1240, 52, { frame: 'royal', field: 'plein', t1: 'pourpre', crown: 'couronne', charge: 'couronne', medals: ['tr1000', 'c-heroic', 'x-turn3000'] }],
  ['Guenièvre', 'mage', 1105, 44, { frame: 'or', field: 'dore', t1: 'or', t2: 'gueules', charge: 'lys', crown: 'lauriers', medals: ['tr1000', 'w50', 'c-won'] }],
  ['Godefroy-Léon', 'chevalier', 980, 37, { frame: 'runique', field: 'etoiles', t1: 'azur', charge: 'epee', medals: ['tr800', 'c-won', 'x-crush'] }],
  ['Ysolde', 'druide', 905, 31, { frame: 'braise', field: 'damas', t1: 'gueules', charge: 'soleil', medals: ['tr800', 'x-hot', 'x-turn1500'] }],
  ['Perceval', 'archer', 820, 26, { frame: 'givre', field: 'losange', t1: 'azur', t2: 'argent', charge: 'cle', medals: ['tr700', 'b10', 'g50'] }],
  ['Mahaut', 'eveque', 760, 21, { frame: 'bronze', field: 'ecartele', t1: 'sinople', charge: 'tour', medals: ['tr700', 'g50', 'w25'] }],
  ['Enguerrand', 'viking', 690, 14, { frame: 'fer', field: 'chevron', t1: 'sable', charge: 'hache', medals: ['tr600', 'c-boss', 'x-streak3'] }],
  ['Clothilde', 'chaperon', 610, 11, { frame: 'cuir', field: 'fasce', t1: 'gueules', charge: 'coeur', medals: ['tr600', 'w10'] }],
  ['Tristan', 'troubadour', 540, 8, { frame: 'cuir', field: 'parti', t1: 'azur', charge: 'cor', medals: ['tr500', 'w1'] }],
  ['Bertille', 'cuisinier', 470, 6, { frame: 'chene', field: 'tranche', t1: 'tenne', charge: 'chope', medals: ['tr450', 'g10'] }],
  ['Hugues', 'moine', 410, 3, { frame: 'chene', field: 'coupe', t1: 'sinople', charge: 'etoile', medals: ['tr400'] }],
  ['Aude', 'pirate', 365, 2, { frame: 'parchemin', field: 'plein', t1: 'gueules', charge: 'de', medals: ['tr350'] }],
].map(([name, head, trophies, lvl, l]) => ({ name, head, trophies, ...statsFor(lvl), look: look(l) }));

/* ------------------------------------------------------------------ */
/* Bannière du joueur, avec ou sans prestige                           */
/* ------------------------------------------------------------------ */
// b1 « Cimier » : le médaillon chevauche le bord haut, au-dessus du nom, et le fond de prestige remplace le fond
//    du joueur : la bannière entière devient la carte de prestige.
// b2 « Sceau de niveau » : le médaillon remplace le ruban « Niv. », au-dessus des médailles ; il porte le niveau
//    exact, dans l'habit du dernier rang atteint ; le fond reste celui du joueur.

const CREST = {
  b1: { x: 173, y: -3, km: 0.6, ko: 0.48 },
  b2: { x: 240, y: -2, km: 0.48, ko: 0.4 },
};
const before = (html, tail) => `${html.slice(0, html.lastIndexOf('</div>'))}${tail}</div>`;
/**
 * @param P joueur ; o.mode : 'b1' | 'b2' | null ; o.rank : rang affiché sur la bannière (variante « sur la bannière »)
 */
function playerPlate(P, o = {}) {
  const L = levelOf(P).level;
  const R = o.mode ? rankOfLevel(L) : null;
  let lk = P.look;
  if (R && o.mode === 'b1') lk = { ...lk, field: 'plein', t1: R.light ? 'argent' : 'sable', t2: 'or' };
  let html = fixSrc(plateHtml(P, lk, { fx: false, cls: o.cls ?? '' }));
  if (R) {
    const c = CREST[o.mode];
    if (o.mode === 'b1') {
      html = html.replace('<i class="plate-light"></i>', `<svg class="lpr-pfond" viewBox="0 0 300 80" preserveAspectRatio="none">${R.fond(300, 80, c.x, 8, false)}</svg><i class="plate-light"></i>`);
      if (R.busy) html = html.replace('plate-in f-plein', 'plate-in f-plein is-busy');
    }
    const crest = `<svg class="lpr-crest" viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true">${T(c.x, c.y, `<g transform="scale(${c.ko})">${R.orn()}</g><g transform="scale(${c.km})">${R.med(o.mode === 'b2' ? L : R.lvl)}</g>`)}</svg>`;
    html = before(html, crest);
    // place au-dessus : ornements (échelle ko) ou médaillon et couronne (échelle km), le plus haut des deux
    const need = Math.ceil(-c.y + Math.max(R.top * c.ko, R.mt * c.km) + 2);
    html = html.replace(/--ot:([\d.]+)/, (m, v) => `--ot:${Math.max(+v, need)}`);
    html = html.replace('class="plate ', `class="plate lpr-pp lpr-pp-${o.mode} lpr-r-${R.id} `);
  }
  if (o.rank) html = before(html, `<span class="lpr-rank${o.rank <= 3 ? ` lpr-rank-${o.rank}` : ''}" aria-hidden="true">${o.rank}</span>`);
  return html;
}

/* ------------------------------------------------------------------ */
/* Écran de téléphone (iframe : ?ecran=today|v1|v2|b1|b2)              */
/* ------------------------------------------------------------------ */

const SCREENS = {
  today: 'Aujourd’hui : bannière fine',
  v1: 'Rang dans la marge',
  v2: 'Rang posé sur la bannière',
  b1: 'Prestige en cimier',
  b2: 'Prestige en sceau de niveau',
};
function rowHtml(P, i, mode) {
  const rank = i + 1;
  const plate = mode === 'today'
    ? fixSrc(plateHtml(P, P.look, { slim: true, fx: false, cls: 'rank-plate' }))
    : playerPlate(P, { cls: 'rank-plate', mode: mode === 'b1' || mode === 'b2' ? mode : null, rank: mode === 'v2' ? rank : 0 });
  const pos = mode === 'v2' ? '' : `<span class="tr-pos${mode === 'today' ? '' : ` lpr-pos${rank <= 3 ? ` lpr-pos-${rank}` : ''}`}">${rank}</span>`;
  return `<li class="troph-row is-plate"><div class="tr-slide">${pos}<button class="tr-plate" type="button" aria-label="${rank}${rank === 1 ? 'er' : 'e'} : ${esc(P.name)}, ${fmt(P.trophies)} trophées">${plate}</button></div></li>`;
}
function screenHtml(mode) {
  const tabs = ['Trophées', 'Parties', 'Habitués'].map((t, k) => `<button type="button" role="tab" aria-selected="${k === 0}">${t}</button>`).join('');
  return `<div class="lpr-scr">
    <div class="lpr-scr-pane"><div class="pane">
      <h2 class="pane-title">Classement</h2>
      <div class="seg rank-tabs" role="tablist">${tabs}</div>
      <div class="rank-body hist-body" data-tab="trophees"><ol class="rk-list troph-list lpr-list lpr-m-${mode}${mode === 'today' ? '' : ' lpr-tight'}">${PLAYERS.map((P, i) => rowHtml(P, i, mode)).join('')}</ol></div>
    </div></div>
    <nav class="lpr-scr-tabs" aria-label="Onglets du jeu">${['Jouer', 'Classement', 'Profil', 'Règles'].map((t, k) => `<span class="${k === 1 ? 'is-on' : ''}">${t}</span>`).join('')}</nav>
  </div>`;
}
/** Mesures dans l'écran : hauteur de la bannière, pas d'une ligne à l'autre, joueurs visibles. */
function measure() {
  const pane = document.querySelector('.lpr-scr-pane');
  const pr = pane.getBoundingClientRect();
  const rows = [...pane.querySelectorAll('.troph-row')];
  const plates = rows.map((r) => r.querySelector('.plate').getBoundingClientRect());
  const tops = rows.map((r) => r.getBoundingClientRect().top);
  const pitch = (tops[tops.length - 1] - tops[0]) / (rows.length - 1);
  return {
    plateH: f1(plates[0].height),
    plateW: f1(plates[0].width),
    rowH: f1(rows[0].getBoundingClientRect().height),
    pitch: f1(pitch),
    full: plates.filter((b) => b.bottom <= pr.bottom + 0.5).length,
    part: plates.filter((b) => b.top < pr.bottom).length,
    listTop: f1(tops[0] - pr.top),
    viewH: f1(pr.height),
  };
}
async function mountScreen(el, mode) {
  document.body.classList.add('lpr-scr-body');
  document.documentElement.classList.add('lpr-scr-html');
  el.className = 'lpr-scr-root';
  el.innerHTML = DEFS + screenHtml(mode);
  liveShine(false);
  window.lprReady = (async () => {
    await document.fonts?.ready;
    await Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((ok) => { im.onload = ok; im.onerror = ok; }))));
    return measure();
  })();
  window.lprMeasure = measure;
}

/* ------------------------------------------------------------------ */
/* Sélection : « J'aime » et une note sous chaque proposition          */
/* ------------------------------------------------------------------ */

const PICK_KEY = 'labo-prestige.choix.v1';
const ITEMS = [
  ['rk-v1', 'Classement', 'Rang dans la marge'],
  ['rk-v2', 'Classement', 'Rang posé sur la bannière'],
  ...RANKS.map((R) => [`pr-${R.id}`, 'Rangs de prestige', `${R.name} (niveau ${R.lvl})`]),
  ['pres-a', 'Présentation', 'Liste de choix avec cadenas'],
  ['pres-b1', 'Présentation', 'Sur la bannière, en cimier avec le fond de prestige'],
  ['pres-b2', 'Présentation', 'Sur la bannière, en sceau de niveau'],
  ['rk-b1', 'Classement avec prestige', 'En cimier'],
  ['rk-b2', 'Classement avec prestige', 'En sceau de niveau'],
];
const LABEL = Object.fromEntries(ITEMS.map(([k, g, t]) => [k, `${g}, ${t}`]));
let picks = {};
try { picks = JSON.parse(localStorage.getItem(PICK_KEY) ?? '{}') ?? {}; } catch { picks = {}; }
const savePicks = () => { try { localStorage.setItem(PICK_KEY, JSON.stringify(picks)); } catch { /* stockage refusé : la sélection vit le temps de la page */ } };
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.2 0 3.9 1.3 5.3 3.2 1.4-1.9 3.1-3.2 5.3-3.2 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';
function pickHtml(key) {
  const p = picks[key] ?? {};
  return `<div class="lpr-pick">
      <button type="button" class="lpr-like" data-pick="${key}" aria-pressed="${!!p.like}" aria-label="J’aime : ${esc(LABEL[key])}">${HEART}<span>${p.like ? 'Je garde' : 'J’aime'}</span></button>
      <textarea class="lpr-note" data-note="${key}" rows="2" placeholder="Une note (facultatif)" aria-label="Note : ${esc(LABEL[key])}">${esc(p.note ?? '')}</textarea>
    </div>`;
}
function pickText() {
  const lines = [];
  const loose = [];
  for (const [key] of ITEMS) {
    const p = picks[key];
    if (!p) continue;
    const line = `${LABEL[key]}${p.note?.trim() ? ` : ${p.note.trim()}` : ''}`;
    if (p.like) lines.push(`- ${line}`);
    else if (p.note?.trim()) loose.push(`- ${line}`);
  }
  if (!lines.length && !loose.length) return '';
  return `Prestige et classement, ce que j’aime :\n${lines.join('\n') || '- (aucun)'}${loose.length ? `\n\nNotes sur les autres :\n${loose.join('\n')}` : ''}\n`;
}
let root;
function syncTally() {
  const n = Object.values(picks).filter((p) => p.like).length;
  const t = root.querySelector('#lpr-tally');
  if (t) t.textContent = n ? `${n} proposition${n > 1 ? 's' : ''} gardée${n > 1 ? 's' : ''}` : 'Rien de gardé pour l’instant';
  for (const b of root.querySelectorAll('.lpr-pickbar .lpr-btn')) b.disabled = !pickText();
}
function onPick(e) {
  const b = e.target.closest('[data-pick]');
  if (!b) return;
  const p = (picks[b.dataset.pick] ??= {});
  p.like = !p.like;
  b.setAttribute('aria-pressed', String(p.like));
  b.querySelector('span').textContent = p.like ? 'Je garde' : 'J’aime';
  b.closest('.lpr-fig')?.classList.toggle('is-liked', p.like);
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
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([pickText()], { type: 'text/plain;charset=utf-8' })), download: 'selection-prestige.txt' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const SIZES = [[375, 740], [320, 640]];
const BEZEL = 10;
function phoneHtml(mode, [w, h]) {
  return `<div class="lpr-phone-box" data-w="${w + BEZEL * 2}" data-h="${h + BEZEL * 2}"><div class="lpr-phone" style="width:${w + BEZEL * 2}px;height:${h + BEZEL * 2}px">
      <iframe src="./labo-prestige.html?ecran=${mode}" width="${w}" height="${h}" title="${esc(SCREENS[mode])}, téléphone de ${w} × ${h}" data-mode="${mode}" data-size="${w}x${h}"></iframe>
    </div></div>`;
}
const tierSeal = (R) => `<span class="lpr-tier lpr-tier-${R.tier}"><i aria-hidden="true"></i>${TIERS[R.tier]}${R.summit ? ', le sommet' : ''}</span>`;

const RK_LEG = {
  today: 'La bannière fine du jeu actuel (300 × 52), pour comparer.',
  v1: 'Bannière du profil, 300 × 80. Le rang reste dans la marge, en Fraktur, sur une pastille d’or, d’argent ou de bronze pour le podium. Les médailles reculent : elles finissent à 90 % de la largeur au lieu de 95 %, le nom perd un peu de place (pseudo limité à 14 caractères).',
  v2: 'Bannière du profil, 300 × 80, sur toute la largeur. Le rang est un ruban posé sur le bord haut, à gauche, en écho au ruban « Niv. » de droite. La bannière gagne la largeur de la marge, donc un peu de hauteur. Mêmes médailles reculées.',
};

function pageHtml() {
  const rankPhones = SIZES.map((sz) => `<div class="lpr-phones">${['today', 'v1', 'v2'].map((m) => `<figure class="lpr-fig lpr-pfig${picks[`rk-${m}`]?.like ? ' is-liked' : ''}">
      <figcaption class="lpr-cap"><h3>${esc(SCREENS[m])}</h3><p class="lpr-size">${sz[0]} × ${sz[1]}</p></figcaption>
      ${phoneHtml(m, sz)}
      <p class="lpr-meas" data-meas="${m}:${sz[0]}x${sz[1]}">Mesure en cours…</p>
      <p class="lpr-leg">${RK_LEG[m]}</p>
      ${m !== 'today' && sz[0] === 375 ? pickHtml(`rk-${m}`) : ''}
    </figure>`).join('')}</div>`).join('');

  const gallery = RANKS.map((R, k) => `<figure class="lpr-fig lpr-rfig${picks[`pr-${R.id}`]?.like ? ' is-liked' : ''}">
      ${cardHtml(R, 'open')}
      <figcaption class="lpr-cap">
        <h3>${esc(R.name)}, niveau ${R.lvl}</h3>
        ${tierSeal(R)}
        <p class="lpr-cost">${fmt(xpFor(R.lvl))} points d’expérience, environ ${fmt(gamesFor(R.lvl))} parties${k ? `, soit ${fmt(gamesFor(R.lvl) - gamesFor(RANKS[k - 1].lvl))} de plus que ${esc(RANKS[k - 1].name)}` : ''}.</p>
        <p class="lpr-leg">${esc(R.what)}</p>
      </figcaption>
      ${pickHtml(`pr-${R.id}`)}
    </figure>`).join('');

  const LV = 27;
  const list = RANKS.map((R) => {
    const st = R.lvl > LV ? 'locked' : R === rankOfLevel(LV) ? 'worn' : 'open';
    return cardHtml(R, st, `${R.lvl - LV} niveaux`);
  }).join('');

  const SAMPLES = [
    { ...PLAYERS[7], name: 'Clothilde' },
    { ...PLAYERS[3], name: 'Ysolde', look: { ...PLAYERS[3].look } },
    { ...PLAYERS[0], name: 'Aldebert', look: { ...PLAYERS[0].look, frame: 'fer' } },
  ];
  const plates = (mode) => SAMPLES.map((P) => {
    const L = levelOf(P).level;
    return `<div class="lpr-pl"><p class="lpr-pl-cap">${esc(P.name)}, niveau ${L} : ${esc(rankOfLevel(L)?.name ?? '')}</p>${playerPlate(P, { mode, cls: 'lpr-tight-p' })}</div>`;
  }).join('');

  const rkPrestige = ['b1', 'b2'].map((m) => `<figure class="lpr-fig lpr-pfig${picks[`rk-${m}`]?.like ? ' is-liked' : ''}">
      <figcaption class="lpr-cap"><h3>${esc(SCREENS[m])}</h3><p class="lpr-size">375 × 740</p></figcaption>
      ${phoneHtml(m, SIZES[0])}
      <p class="lpr-meas" data-meas="${m}:375x740">Mesure en cours…</p>
      ${pickHtml(`rk-${m}`)}
    </figure>`).join('');

  return `${DEFS}
  <header class="lpr-head">
    <h1>Classement pleine hauteur et bannières de prestige</h1>
    <p>Deux sujets. D’abord le classement avec la bannière du profil, à sa vraie hauteur : plus de version fine. Ensuite des bannières de prestige, inspirées de ta capture et passées à l’héraldique : un médaillon à chiffre, des ornements symétriques, un fond qui s’enrichit à chaque rang, et un cadenas sur ceux qu’on n’a pas encore.</p>
  </header>

  <section class="lpr-sec" aria-labelledby="lpr-h1">
    <h2 id="lpr-h1">Le classement à la hauteur du profil</h2>
    <p class="lpr-intro">Douze joueurs, de vraies bannières du jeu. Chaque téléphone est un vrai écran de 375 × 740 ou de 320 × 640, avec les règles du jeu pour les petits écrans. On peut y faire défiler la liste. Les chiffres sous chaque écran sont mesurés dans l’écran même. Les bannières sont montrées sans effet animé.</p>
    ${rankPhones}
    <div class="lpr-sum" id="lpr-sum" aria-live="polite"></div>
  </section>

  <section class="lpr-sec" aria-labelledby="lpr-h2">
    <h2 id="lpr-h2">Six rangs de prestige</h2>
    <p class="lpr-intro"><strong>Ce qu’ils récompensent : le niveau du joueur.</strong> Le niveau monte à chaque partie, gagnée ou perdue, alors que les trophées ont déjà leurs paliers et leurs pièces : le prestige récompense la fidélité à la table. Le chiffre du médaillon est le niveau où l’habit se débloque. Chaque rang demande nettement plus que le précédent, et son dessin change de matière, de silhouette et de mouvement.</p>
    <div class="lpr-ranks">${gallery}</div>
  </section>

  <section class="lpr-sec" aria-labelledby="lpr-h3">
    <h2 id="lpr-h3">Présentation (a) : la liste de choix</h2>
    <p class="lpr-intro">Comme sur ta capture : une colonne de cartes, l’intitulé à gauche, le cadenas sur celles qu’on n’a pas. Exemple d’un joueur de niveau ${LV} : trois rangs obtenus, celui qu’il porte est marqué, les trois suivants sont fermés mais se voient en entier (sans mouvement).</p>
    <figure class="lpr-fig lpr-listfig${picks['pres-a']?.like ? ' is-liked' : ''}">
      <div class="lpr-sheet" role="group" aria-label="Choisir mon prestige">
        <div class="lpr-sheet-h"><h3>Prestige</h3><p>Ton niveau : ${LV}</p></div>
        <div class="lpr-sheet-list">${list}</div>
      </div>
      ${pickHtml('pres-a')}
    </figure>
  </section>

  <section class="lpr-sec" aria-labelledby="lpr-h4">
    <h2 id="lpr-h4">Présentation (b) : sur la bannière du joueur</h2>
    <p class="lpr-intro">Deux places pour le médaillon, qui ne touchent ni l’écu, ni la tête, ni le nom, ni les médailles. Trois joueurs : Chevalier, Baron et Duc. Les médailles sont reculées du bord droit, comme dans le classement proposé.</p>
    <div class="lpr-two">
      <figure class="lpr-fig${picks['pres-b1']?.like ? ' is-liked' : ''}">
        <figcaption class="lpr-cap"><h3>En cimier, avec le fond de prestige</h3>
        <p class="lpr-leg">Le médaillon chevauche le bord haut, au-dessus du nom, et le fond de prestige remplace le fond du joueur : la bannière entière devient la carte de prestige. Le nom descend un peu pour laisser la place. À vérifier : les cadres Or et Royal ont déjà un cimier au même endroit, il faudrait le leur retirer quand un prestige est porté (on le voit sur les deux premiers du classement plus bas).</p></figcaption>
        <div class="lpr-plates">${plates('b1')}</div>
        ${pickHtml('pres-b1')}
      </figure>
      <figure class="lpr-fig${picks['pres-b2']?.like ? ' is-liked' : ''}">
        <figcaption class="lpr-cap"><h3>En sceau de niveau</h3>
        <p class="lpr-leg">Le médaillon prend la place du ruban « Niv. », au-dessus des médailles. Il porte le niveau exact du joueur, dans l’habit du dernier rang atteint. Le fond reste celui que le joueur a choisi : le prestige s’ajoute sans rien remplacer.</p></figcaption>
        <div class="lpr-plates">${plates('b2')}</div>
        ${pickHtml('pres-b2')}
      </figure>
    </div>
  </section>

  <section class="lpr-sec" aria-labelledby="lpr-h5">
    <h2 id="lpr-h5">Dans le classement</h2>
    <p class="lpr-intro">Les deux mises en page dans le classement proposé (rang dans la marge), à la nouvelle hauteur. Les joueurs sous le niveau 5 n’ont pas de prestige : leur bannière ne change pas.</p>
    <div class="lpr-phones lpr-phones-2">${rkPrestige}</div>
  </section>

  <div class="lpr-pickbar" role="region" aria-label="Ma sélection">
    <span id="lpr-tally" class="lpr-tally" aria-live="polite"></span>
    <button class="lpr-btn lpr-btn-main" type="button" id="lpr-copy">Copier ma sélection</button>
    <button class="lpr-btn" type="button" id="lpr-dl">Télécharger</button>
  </div>`;
}

/** Téléphones : mis à l'échelle de leur colonne (l'écran intérieur garde sa vraie taille). */
function fitPhones() {
  for (const box of root.querySelectorAll('.lpr-phone-box')) {
    const w = +box.dataset.w;
    const h = +box.dataset.h;
    const k = Math.min(1, box.parentElement.clientWidth / w);
    box.style.width = `${f1(w * k)}px`;
    box.style.height = `${f1(h * k)}px`;
    box.firstElementChild.style.transform = `scale(${k})`;
  }
}

const MEAS = {};
window.lprMeasures = MEAS;
function measText(m) {
  return `Bannière : ${m.plateH} px de haut. D’une ligne à l’autre : ${m.pitch} px. Joueurs visibles en entier : ${m.full} (${m.part} entamés).`;
}
function summary() {
  const keys = ['today', 'v1', 'v2'];
  const cells = (sz) => keys.map((k) => MEAS[`${k}:${sz}`]);
  if (!SIZES.every(([w, h]) => cells(`${w}x${h}`).every(Boolean))) return;
  const rows = SIZES.map(([w, h]) => {
    const c = cells(`${w}x${h}`);
    return `<tr><th scope="row">${w} × ${h}</th>${c.map((m) => `<td>${m.plateH} px, ${m.full} joueurs</td>`).join('')}</tr>`;
  }).join('');
  root.querySelector('#lpr-sum').innerHTML = `<table class="lpr-table"><caption>Hauteur de la bannière et joueurs visibles en entier, au premier écran</caption>
    <thead><tr><th scope="col">Écran</th>${keys.map((k) => `<th scope="col">${esc(SCREENS[k])}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}
async function readFrame(fr) {
  const key = `${fr.dataset.mode}:${fr.dataset.size}`;
  const out = root.querySelector(`[data-meas="${key}"]`);
  try {
    const win = fr.contentWindow;
    for (let i = 0; i < 100 && !win.lprReady; i++) await new Promise((ok) => setTimeout(ok, 50));
    const m = await Promise.race([win.lprReady, new Promise((ok) => setTimeout(() => ok(win.lprMeasure?.()), 4000))]);
    if (!m) throw new Error('pas de mesure');
    MEAS[key] = m;
    if (out) out.textContent = measText(m);
    summary();
  } catch {
    if (out) out.textContent = 'Mesure impossible dans cet écran.';
  }
}

export function mount(el) {
  const mode = new URLSearchParams(location.search).get('ecran');
  if (mode && SCREENS[mode]) return mountScreen(el, mode);
  root = el;
  el.innerHTML = pageHtml();
  const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  liveShine(!reduce?.matches);
  reduce?.addEventListener?.('change', () => liveShine(!reduce.matches));
  fitPhones();
  if ('ResizeObserver' in window) new ResizeObserver(fitPhones).observe(el);
  for (const fr of el.querySelectorAll('iframe')) {
    if (fr.contentDocument?.readyState === 'complete' && fr.contentWindow?.lprReady) readFrame(fr);
    else fr.addEventListener('load', () => readFrame(fr), { once: true });
  }
  el.addEventListener('click', onPick);
  el.addEventListener('input', onNote);
  el.querySelector('#lpr-copy').addEventListener('click', (e) => copyPicks(e.currentTarget));
  el.querySelector('#lpr-dl').addEventListener('click', downloadPicks);
  syncTally();
}

/* ------------------------------------------------------------------ */
/* Pièces reprises par labo-banniere.js                                */
/* ------------------------------------------------------------------ */
export { DEFS, RANKS, TIERS, PLAYERS, cardHtml, rankOfLevel, statsFor, xpFor, gamesFor, shieldD, num, T, f1, esc, fmt, fixSrc };

// Labo « La nouvelle bannière » (préfixe lb-). Tout dans une page, d'après docs/profil/SELECTION-BANNIERE.md, puis
// SELECTION-BANNIERE-2.md (Givre et Or retouchés, plus d'ornements, fond Rayonnant qui tourne, numéros de rang sur
// les cadres ; seul reste montré ce qui est à valider) :
//   1. la bannière réorganisée : plus d'écu ni de décor ; à gauche, le médaillon de prestige (il porte le niveau,
//      le ruban « Niv. » disparaît) ; le meuble de l'ancien écu, en haut au milieu du cadre, à la place du lys ;
//   2. les effets validés, posés dessus (module ./labo-effets-retenus.js, chargé à part : s'il manque, le reste vit) ;
//   3. l'éditeur « Ma bannière » réorganisé (téléphone et bureau), aperçu collé en haut ;
//   4. le classement retouché : plus près des bords, 300 × 68, 2 médailles plus grandes, numéro de rang par-dessus
//      le cadre ; mesuré dans de vrais écrans (iframes : cette page avec ?ecran=m2).
//
// La bannière part du vrai plateHtml (js/ui/plate.js), retravaillé par post-traitement :
//   - l'écu (.plate-arms) est retiré, le ruban « Niv. » masqué ;
//   - le cadre (SVG partagé ou en ligne) est relu, son emblème du haut (lys, ou flocon, flamme, gemme selon le cadre)
//     est retiré élément par élément (DROP), et le meuble est posé sur un support propre à chaque cadre (SUPPORT) ;
//   - le meuble est le dessin exact du jeu, repris de armsSvg (js/ui/arms.js), à sa couleur ct.
// Interdits tenus : aucune bordure de flanc ; rien ne suit le contour ; rien de rond qui tourne ; ni animateMotion
// ni offset-path ; prefers-reduced-motion fige tout ; la page défile normalement (body en overflow visible).
import { plateHtml, liveShine } from '../../js/ui/plate.js';
import { armsSvg, medalSlotSvg, partSwatch, sharedSvg, TINCTURES } from '../../js/ui/arms.js';
import { RICH } from '../../js/ui/fields.js';
import { LYS } from '../../js/ui/art.js';
import { icon } from '../../js/ui/icons.js';
import { HEADS, headHtml } from '../../js/heads.js';
import { PARTS, RULES, RULE, levelOf, ownsHead, headNeed } from '../../js/unlocks.js';
import { DEFS as LPR_DEFS, RANKS, PLAYERS, cardHtml, rankOfLevel, statsFor, shieldD, num, T, f1, esc, fmt, fixSrc } from './labo-prestige.js';

const INK = '#3b1a12';
const SVGNS = 'http://www.w3.org/2000/svg';

/* ------------------------------------------------------------------ */
/* Médaillon de prestige (à gauche, à la place de l'écu)               */
/* ------------------------------------------------------------------ */

/** Sous le niveau 5 : un écu de parchemin nu, avec le niveau. */
const NOVICE = {
  id: 'novice', lvl: 1, name: 'Sans rang', tier: 0,
  orn: () => '',
  med: (n) => `<path d="${shieldD(17, 46)}" fill="#efe1c9" stroke="${INK}" stroke-width="1.6"/><path d="${shieldD(14, 40)}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width=".7"/>${num(n, 25, INK, '#fdf6ea', 1.6)}`,
  top: 24, bot: 24, mt: 23,
};
/** Place du médaillon : centre (x, y relatif au milieu), échelle du médaillon et des ornements. */
const MED = { x: 23, dy: 1, km: 0.55, ko: 0.36 };


/* ================================================================== */
/* Rareté : table commune (sceaux du catalogue, médailles)             */
/* ================================================================== */

/** Rang d'un palier, d'après sa difficulté réelle (même table que labo-fonds.js). Sans palier : Ordinaire. */
const RULE_TIER = {
  tr350: 2, tr400: 3, tr450: 3, tr500: 3, tr600: 4, tr700: 4, tr800: 4, tr1000: 5,
  g5: 2, g10: 2, g25: 3, g50: 4, g100: 5, w1: 2, w10: 3, w25: 4, w50: 5,
  b1: 2, b10: 3, b25: 4, b3: 3,
  'c-fight': 3, 'c-boss': 4, 'c-act': 4, 'c-won': 5, 'c-heroic': 5,
  'x-turn1000': 3, 'x-turn1500': 4, 'x-turn3000': 5, 'x-hot': 3, 'x-clean': 3, 'x-streak3': 4, 'x-table5': 3,
  'x-crush': 4, 'x-powers5': 3, 'x-tdb5': 2, 'x-fion5': 2,
};
const tierOf = (need) => (need ? RULE_TIER[need] ?? 3 : 1);

/* ------------------------------------------------------------------ */
/* Médailles par rareté : copie locale de medalSvg (js/ui/arms.js)      */
/* ------------------------------------------------------------------ */
/*
 * À REPORTER DANS LE JEU (js/ui/arms.js : medalSvg / medalBody / TIERS / MEDAL).
 * Dans le jeu, MEDAL[id] = [icône, n] : n (0 à 4) est le cran de la médaille DANS SA SÉRIE (350 trophées = 0,
 * 1 000 trophées = 4 ; 1 victoire = 0, 50 victoires = 3), pas sa rareté. TIERS[n] donne la matière : bronze,
 * argent bleuté, or, or au champ de rubis (rouge), platine au champ bleu diamant. D'où le mélange : la plus rare
 * d'une série est rouge (50 victoires, Écrasant) ou bleu argenté (100 parties, 1 000 trophées), et une médaille
 * Précieux (premier combat de campagne) est en bronze. La forme suivait la rubrique (rosette, pièce, blason,
 * hexagone, médaillon), pas la rareté.
 * Ici : la rareté du palier (RULE_TIER, échelle du BRIEF) décide de TOUT : matière, forme, ornements, éclat.
 * Seule l'icône (M_ICN, M_ICON_OF[id][0]) reste celle du jeu. Rien n'est animé.
 */
const RARITY = [null,
  // I Ordinaire : bronze, rond simple, rien
  { name: 'Ordinaire', mat: 'Bronze', shape: 'rond', seal: '#b8682f', sealInk: '#fff4e6',
    rim: ['#f0ad7a', '#ad5d29', '#5c2608'], face: ['#efb07c', '#c27a3f', '#7a3a14'], ink: '#2a0f03', emb: '#ffd2a8', ribbon: null, glint: 0, crown: false },
  // II Ouvragé : fer, bord perlé
  { name: 'Ouvragé', mat: 'Fer', shape: 'perle', seal: '#5e646c', sealInk: '#f3f5f7',
    rim: ['#c9ced6', '#6c727b', '#23272d'], face: ['#6f757e', '#4b5058', '#24272c'], ink: '#f4f6f8', emb: '#15181c', ribbon: null, glint: 0, crown: false },
  // III Précieux : argent, lobé, ruban d'azur
  { name: 'Précieux', mat: 'Argent', shape: 'lobe', seal: '#c9ccd1', sealInk: '#23272d',
    rim: ['#ffffff', '#cfd2d6', '#6f747c'], face: ['#ffffff', '#d8dadd', '#8b9097'], ink: '#1f232a', emb: '#ffffff', ribbon: ['#2e5c8e', '#173554', '#e8eef5'], glint: 0, crown: false },
  // IV Glorieux : or, étoilé à pointes, ruban de gueules, éclat
  { name: 'Glorieux', mat: 'Or', shape: 'etoile', seal: '#c9952e', sealInk: '#2a1600',
    rim: ['#fff7c2', '#f0bf32', '#9c6200'], face: ['#fff0a6', '#ebb52c', '#9a6008'], ink: '#2f1a00', emb: '#fff8d6', ribbon: ['#a8341f', '#5e170b', '#ffd860'], glint: 1, crown: false },
  // V Légendaire : or émaillé de pourpre, grande étoile, couronne, ruban pourpre, deux éclats
  { name: 'Légendaire', mat: 'Or émaillé', shape: 'gloire', seal: '#6d3568', sealInk: '#ffe9a8',
    rim: ['#fff7c2', '#f0bf32', '#9c6200'], face: ['#8a4c93', '#6d3568', '#2c0d31'], ink: '#ffe08a', emb: '#1c0620', ribbon: ['#6d3568', '#33103a', '#ffd860'], glint: 2, crown: true },
];
const mStar = (n, R, r, cx = 50, cy = 50, rot = -90) =>
  `M${Array.from({ length: n * 2 }, (_, k) => {
    const a = ((rot + (k * 180) / n) * Math.PI) / 180;
    const d = k % 2 ? r : R;
    return `${f1(cx + d * Math.cos(a))} ${f1(cy + d * Math.sin(a))}`;
  }).join('L')}Z`;
const M_ICN = {
  coupe: '<path d="M7 3h10v5.5a5 5 0 0 1-10 0z"/><path d="M7 5H3.8v1.6a3.4 3.4 0 0 0 3.6 3.3M17 5h3.2v1.6a3.4 3.4 0 0 1-3.6 3.3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10.8 13.2h2.4v3.6h-2.4zM7.5 17.5h9v3h-9z"/>',
  de: '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><g fill="#fff7e0"><circle cx="8" cy="8" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="16" cy="16" r="1.7"/><circle cx="16" cy="8" r="1.7"/><circle cx="8" cy="16" r="1.7"/></g>',
  epees: '<path d="M4 3l2.5.5L17 14l-2.6 2.6L3.5 6.5z M20 3l-2.5.5L7 14l2.6 2.6L20.5 6.5z"/><path d="M4.5 15.5l4 4M19.5 15.5l-4 4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="3.6" cy="20.4" r="1.6"/><circle cx="20.4" cy="20.4" r="1.6"/>',
  bot: '<path d="M11 2.5h2v3h-2z"/><circle cx="12" cy="2.6" r="1.6"/><rect x="4" y="6" width="16" height="12" rx="3"/><rect x="2" y="9.5" width="2" height="5" rx="1"/><rect x="20" y="9.5" width="2" height="5" rx="1"/><g fill="#fff7e0"><circle cx="9" cy="11" r="2"/><circle cx="15" cy="11" r="2"/><rect x="8" y="14.4" width="8" height="1.6" rx=".8"/></g><path d="M8 19h8l-1 2.5H9z"/>',
  trois: '<rect x="8.5" y="2" width="7" height="6" rx="1.6"/><rect x="2" y="13" width="7" height="6" rx="1.6"/><rect x="15" y="13" width="7" height="6" rx="1.6"/><path d="M12 9v3M5.5 12l3-2M18.5 12l-3-2" stroke="currentColor" stroke-width="1.6"/><path d="M10 21.5l2-2.5 2 2.5z"/>',
  hache: '<path d="M10.6 2h2.4v20h-2.4z"/><path d="M13 3.5c6 0 8.5 3.5 8.5 7.5s-2.5 7.5-8.5 7.5z"/><path d="M10.6 6L5 8.5l5.6 2.5z"/>',
  dragon: '<path d="M3 15c2-6 7-9 12-9l2-3 1 3.5c2 .5 3.5 2 3.5 4l-3 .5 1.5 2.5-4-.5c-1 2.5-3.5 4-6 4-2 0-4-.5-7-2z"/><circle cx="16.5" cy="9" r="1.1" fill="#fff7e0"/><path d="M5 20l2-3 2 3 2-3 2 3" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  parchemin: '<path d="M6 3h11a3 3 0 0 1 3 3v1h-3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-1h3V6a3 3 0 0 1 1-3z"/><path d="M8 8h6M8 11h6M8 14h4" stroke="#fff7e0" stroke-width="1.3"/>',
  chateau: '<path d="M2 21V9h3v2h2V9h3v3h4V9h3v2h2V9h3v12h-7v-4a2 2 0 0 0-4 0v4z"/><path d="M11 9V4l4 1.5-4 1.5" fill="none" stroke="currentColor" stroke-width="1.4"/>',
  heaume: '<path d="M12 4c4.5 0 7 3 7 7v8H5v-8c0-4 2.5-7 7-7z"/><path d="M7 12h10M7 14.5h10" stroke="#fff7e0" stroke-width="1.2"/><path d="M5 10C2 8 1 5 1.5 3 4 4 5 6 6 8M19 10c3-2 4-5 3.5-7C20 4 19 6 18 8"/>',
  bourse: '<path d="M8 6h8l-1.5 2.5C19 10.5 21 14 21 17c0 3-3 4.5-9 4.5S3 20 3 17c0-3 2-6.5 6.5-8.5z"/><path d="M9 3.5h6l-1 2.5h-4z"/><path d="M12 11v7M10 12.5h3a1.5 1.5 0 0 1 0 3h-2a1.5 1.5 0 0 0 0 3h3" fill="none" stroke="#fff7e0" stroke-width="1.3"/>',
  flamme: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-5 3-6 0 2 1 3 2 3.5C10 8 11 5 12 2z"/><path d="M12 13c.5 2 2.5 2.5 2.5 5a2.5 2.5 0 0 1-5 0c0-1.5 1-2.5 2.5-5z" fill="#fff7e0"/>',
  ecu: '<path d="M4 3h16v8c0 6-4 9-8 11-4-2-8-5-8-11z"/><path d="M8 11.5l3 3 5-6" fill="none" stroke="#fff7e0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  etoiles: `<path d="${mStar(5, 6, 2.6, 12, 7)}"/><path d="${mStar(5, 5, 2.1, 5.5, 17)}"/><path d="${mStar(5, 5, 2.1, 18.5, 17)}"/>`,
  table: '<ellipse cx="12" cy="13" rx="7" ry="4.5"/><g><circle cx="12" cy="5" r="2"/><circle cx="3" cy="10" r="2"/><circle cx="21" cy="10" r="2"/><circle cx="5.5" cy="19.5" r="2"/><circle cx="18.5" cy="19.5" r="2"/></g>',
  marteau: '<path d="M4 4.5l7-2.5 3 3-2 2 1.5 1.5-2 2L10 9 8 11z"/><path d="M11.5 10.5l9 9-2 2-9-9z"/>',
  fiole: '<path d="M9.5 2h5v2h-1v4.5c3.5 1.2 6 4.3 6 7.8A6 6 0 0 1 13.5 22h-3A6 6 0 0 1 4.5 16.3c0-3.5 2.5-6.6 6-7.8V4h-1z"/><path d="M6.6 15h10.8a4.5 4.5 0 0 1-4 5h-2.8a4.5 4.5 0 0 1-4-5z" fill="#fff7e0" opacity=".85"/>',
  cor: '<path d="M2.5 8c0 7.5 4 11.5 10.5 11.5 4.5 0 7-2.5 8.5-6l1.5.5-.5-7-5 3.5 1.5.6c-1 2.5-3 4-5.5 4-4 0-6.5-3-6.5-7z"/><rect x="1" y="5.5" width="5" height="3" rx="1"/>',
  cloche: '<path d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6C17 5 18 8 18 12c0 3 1 4.5 2.5 5.5v1.5h-17v-1.5C5 16.5 6 15 6 12c0-4 1-7 4.4-7.9A1.6 1.6 0 0 1 12 2.5z"/><circle cx="12" cy="21" r="2"/>',
  couronne: '<path d="M3 18L2 7l5 4 5-7 5 7 5-4-1 11z"/><path d="M3 19.5h18v2.5H3z"/>',
  lys: `<path d="${LYS}" transform="scale(.24)"/>`,
};
const M_ICON_OF = {
  tr350: ['coupe', 0], tr400: ['coupe', 0], tr450: ['coupe', 1], tr500: ['coupe', 1], tr600: ['coupe', 2], tr700: ['coupe', 2], tr800: ['coupe', 3], tr1000: ['couronne', 4],
  g5: ['de', 0], g10: ['de', 1], g25: ['de', 2], g50: ['de', 3], g100: ['de', 4],
  w1: ['epees', 0], w10: ['epees', 1], w25: ['epees', 2], w50: ['couronne', 3],
  b1: ['bot', 0], b10: ['bot', 1], b25: ['bot', 2], b3: ['trois', 3],
  'c-fight': ['hache', 0], 'c-boss': ['dragon', 1], 'c-act': ['parchemin', 2], 'c-won': ['chateau', 3], 'c-heroic': ['heaume', 4],
  'x-turn1000': ['bourse', 1], 'x-turn1500': ['bourse', 2], 'x-turn3000': ['bourse', 4], 'x-hot': ['flamme', 2], 'x-clean': ['ecu', 1],
  'x-streak3': ['etoiles', 2], 'x-table5': ['table', 1], 'x-crush': ['marteau', 3], 'x-powers5': ['fiole', 2], 'x-tdb5': ['cor', 1], 'x-fion5': ['cloche', 1],
};
const M_C = [30, 33];
/** Contour de chaque forme (boîte 60 × 70, centre M_C). */
function mShape(shape) {
  const [cx, cy] = M_C;
  const polar = (n, rf) => `M${Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 - Math.PI / 2;
    const r = rf(k, a);
    return `${f1(cx + r * Math.cos(a))} ${f1(cy + r * Math.sin(a))}`;
  }).join('L')}Z`;
  if (shape === 'rond' || shape === 'perle') return polar(72, () => 24);
  if (shape === 'lobe') return polar(96, (k, a) => 23 + 2.6 * Math.cos(8 * (a + Math.PI / 2)));
  if (shape === 'etoile') return polar(32, (k) => (k % 2 ? 22 : 26.5));
  return polar(32, (k) => (k % 2 ? 21.5 : 27.5));
}
const mCircle = (r) => `M${M_C[0] - r} ${M_C[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const mSpark = (x, y, s) => `M${x} ${f1(y - s)}Q${f1(x + s * 0.14)} ${f1(y - s * 0.14)} ${f1(x + s)} ${y}Q${f1(x + s * 0.14)} ${f1(y + s * 0.14)} ${x} ${f1(y + s)}Q${f1(x - s * 0.14)} ${f1(y + s * 0.14)} ${f1(x - s)} ${y}Q${f1(x - s * 0.14)} ${f1(y - s * 0.14)} ${x} ${f1(y - s)}Z`;
let mUid = 0;
/** Luminance relative (WCAG) d'une couleur hex. */
function hexLum(h) {
  const c = [0, 1, 2].map((i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
/** Corps de la médaille d'un palier, à la matière, à la forme et aux ornements de sa rareté. */
function lbMedalBody(ruleId) {
  const t = RARITY[tierOf(ruleId)];
  const g = `lbm${++mUid}`;
  const [cx, cy] = M_C;
  const ic = (M_ICON_OF[ruleId] ?? ['lys'])[0];
  // détails clairs des icônes (points du dé, lignes du parchemin) : sombres quand l'icône est claire
  const light = hexLum(t.ink) > 0.5;
  const icn = (M_ICN[ic] ?? M_ICN.lys).replaceAll('#fff7e0', light ? t.face[2] : '#fff7e0');
  const icon = (fill, dx, dy, op) => `<g transform="translate(${f1(cx - 13.2 + dx)} ${f1(cy - 13.2 + dy)}) scale(1.1)" fill="${fill}" color="${fill}" opacity="${op}">${icn}</g>`;
  const out = mShape(t.shape);
  const ribbon = t.ribbon
    ? `<path d="M19 48L13 68L20.5 63.5L25 70L29.5 53ZM41 48L47 68L39.5 63.5L35 70L30.5 53Z" fill="${t.ribbon[0]}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
       <path d="M20.8 52L16.6 65M39.2 52L43.4 65" stroke="${t.ribbon[2]}" stroke-width="1.5"/>`
    : '';
  const beads = t.shape === 'perle'
    ? Array.from({ length: 22 }, (_, k) => {
      const a = (k / 22) * Math.PI * 2;
      return `<circle cx="${f1(cx + 21.6 * Math.cos(a))}" cy="${f1(cy + 21.6 * Math.sin(a))}" r="1.35" fill="${t.rim[0]}" stroke="${t.rim[2]}" stroke-width=".5"/>`;
    }).join('')
    : '';
  const crown = t.crown
    ? `<path d="M19.5 10.5L18 2.5L23.5 6L30 .6L36.5 6L42 2.5L40.5 10.5Z" fill="url(#${g}m)" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><circle cx="30" cy="4.6" r="1.6" fill="#b3261a" stroke="${INK}" stroke-width=".5"/>`
    : '';
  const glints = [t.glint >= 1 ? mSpark(cx - 9, cy - 10, 3.6) : '', t.glint >= 2 ? mSpark(cx + 11, cy + 9, 2.6) : ''].join('');
  return `<defs><linearGradient id="${g}m" x1="0" y1="0" x2=".55" y2="1"><stop offset="0" stop-color="${t.rim[0]}"/><stop offset=".45" stop-color="${t.rim[1]}"/><stop offset="1" stop-color="${t.rim[2]}"/></linearGradient>
    <radialGradient id="${g}d" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${t.face[0]}"/><stop offset=".55" stop-color="${t.face[1]}"/><stop offset="1" stop-color="${t.face[2]}"/></radialGradient></defs>
  ${ribbon}
  <path d="${out}" fill="url(#${g}m)" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>${beads}
  <path d="${mCircle(17.5)}" fill="url(#${g}d)" stroke="${INK}" stroke-opacity=".75" stroke-width="1.2"/>
  ${icon(t.emb, 0.6, 0.7, 0.55)}${icon(t.ink, 0, 0, 1)}
  ${glints ? `<path d="${glints}" fill="#fff"/>` : ''}${crown}`;
}
/** Médaille d'un palier (boîte 60 × 70), à la rareté du palier. Remplace medalSvg du jeu dans le labo. */
function lbMedalSvg(ruleId, cls = '') {
  const rule = RULE[ruleId];
  if (!rule) return '';
  const t = tierOf(ruleId);
  return `<svg class="medal lbm lbm-r${t}${cls ? ` ${cls}` : ''}" data-rule="${ruleId}" data-rarity="${t}" data-shape="${RARITY[t].shape}" viewBox="0 0 60 70" aria-hidden="true" focusable="false">${sharedSvg(`lbm:${ruleId}`, () => lbMedalBody(ruleId))}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Fonds retirés (SELECTION-CATALOGUE-1.md)                            */
/* ------------------------------------------------------------------ */
const REMOVED_FIELDS = new Set(['chevron', 'bordure', 'onde', 'croix', 'firmament']);
const FIELDS = PARTS.field.filter((f) => !REMOVED_FIELDS.has(f.id));

/* ------------------------------------------------------------------ */
/* Fourrures (hermine, vair) sur la bannière et en vignette             */
/* ------------------------------------------------------------------ */
/*
 * À REPORTER DANS LE JEU. Deux bugs :
 *  1. Bannière (js/ui/plate.js) : le fond est peint en CSS avec --a / --b = TINCTURES[t1] / TINCTURES[t2]. Or
 *     TINCTURES.hermine = '#f4ecdc' (la couleur de l'argent) et TINCTURES.vair = '#2e5c8e' (celle de l'azur) : les
 *     motifs de fourrure (paint() de js/ui/arms.js) ne servaient qu'à l'écu, retiré de la bannière. Hermine et
 *     vair s'affichent donc exactement comme argent et azur. Correction : un calque SVG de fourrure dans
 *     .plate-in (motifs lb-fur-*), découpé selon la partition du fond (furRegionB), comme ci-dessous.
 *  2. Vignette (js/ui/arms.js : partSwatch('tincture')) : un écu de 72 × 86 px dans une pastille de 44 px
 *     (.sw-tinct, grid, place-items: center). La piste de la grille s'élargit à la taille de l'écu et part du
 *     bord gauche : on ne voit que le coin haut gauche de l'écu (cerne d'encre et liseré), presque pas le motif.
 *     Correction : peindre le motif seul dans la pastille (tinctSwatch ci-dessous), ou place-content: center.
 */
const FURS = new Set(['hermine', 'vair']);
const FUR_DEFS = `<pattern id="lb-fur-hermine" width="14" height="16.8" patternUnits="userSpaceOnUse"><g transform="scale(.7)"><rect width="20" height="24" fill="#f4ecdc"/>
    ${['', 'translate(-10 12)', 'translate(10 12)'].map((tr) => `<g fill="${INK}"${tr ? ` transform="${tr}"` : ''}><path d="M10 7L12.5 17L10 15.5L7.5 17Z"/><circle cx="10" cy="5" r="1.6"/><circle cx="7" cy="7" r="1.4"/><circle cx="13" cy="7" r="1.4"/></g>`).join('')}</g></pattern>
  <pattern id="lb-fur-vair" width="12" height="12" patternUnits="userSpaceOnUse"><g transform="scale(.6)"><rect width="20" height="20" fill="#f4ecdc"/>
    <path d="M0 0H20V3L16 6V10H4V6L0 3Z M-10 10H10V13L6 16V20H-6V16L-10 13Z M10 10H30V13L26 16V20H14V16L10 13Z" fill="#2e5c8e"/></g></pattern>`;
/** Zone de la seconde couleur de chaque partition (géométrie des fonds CSS de css/profile.css), dans .plate-in (W × H). */
function furRegionB(field, W, H) {
  const R = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
  let d = '';
  switch (field) {
    case 'parti': return R(W / 2, 0, W / 2, H);
    case 'coupe': return R(0, H / 2, W, H / 2);
    case 'fasce': for (let k = 0; k < 4; k++) d += R(0, H * (0.125 + 0.25 * k), W, H * 0.125); return d;
    case 'pale': for (let x = 15; x < W; x += 30) d += R(x, 0, 15, H); return d;
    case 'cercle': return `M45 ${f1(H / 2)}a33 33 0 1 0 66 0a33 33 0 1 0 -66 0Z`;
    case 'echiquete': for (let y = 0; y < H; y += 18) for (let x = 0; x < W; x += 18) d += R(x + 9, y, 9, 9) + R(x, y + 9, 9, 9); return d;
    case 'ecartele': return R(W / 2, H / 2, W / 2, H / 2) + R(0, 0, W / 2, H / 2);
    case 'losange': for (let y = 0; y < H + 18; y += 18) for (let x = 0; x < W + 18; x += 18) d += `M${x + 9} ${y}L${x + 18} ${y + 9}L${x + 9} ${y + 18}L${x} ${y + 9}Z`; return d;
    case 'tranche': {
      // linear-gradient(112deg, a 50%, b 50%) : demi-plan au-delà du centre, dans la direction (sin 112°, -cos 112°)
      const [dx, dy] = [Math.sin((112 * Math.PI) / 180), -Math.cos((112 * Math.PI) / 180)];
      const side = ([x, y]) => (x - W / 2) * dx + (y - H / 2) * dy;
      const poly = [[0, 0], [W, 0], [W, H], [0, H]];
      const out = [];
      for (let k = 0; k < 4; k++) {
        const p = poly[k];
        const q = poly[(k + 1) % 4];
        if (side(p) >= 0) out.push(p);
        if ((side(p) >= 0) !== (side(q) >= 0)) {
          const u = side(p) / (side(p) - side(q));
          out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
        }
      }
      return `M${out.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`;
    }
    case 'gironne':
      for (let k = 0; k < 8; k++) {
        const a0 = ((-90 + 45 * k) * Math.PI) / 180;
        const a1 = a0 + (22.5 * Math.PI) / 180;
        d += `M78 ${f1(H / 2)}L${f1(78 + 500 * Math.cos(a0))} ${f1(H / 2 + 500 * Math.sin(a0))}L${f1(78 + 500 * Math.cos(a1))} ${f1(H / 2 + 500 * Math.sin(a1))}Z`;
      }
      return d;
    default: return '';
  }
}
/** Calque de fourrure de la bannière (null si aucune fourrure, ou fond riche : il garde la couleur unie). */
function furLayer(look, html, h) {
  const fa = FURS.has(look.t1);
  const fb = FURS.has(look.t2);
  if ((!fa && !fb) || RICH.has(look.field)) return '';
  const bw = parseFloat(html.match(/--bw:([\d.]+)cqw/)?.[1] ?? '1.5');
  const W = 300 - 6 * bw;
  const H = h - 6 * bw;
  const bz = furRegionB(look.field, W, H);
  let s = fa ? `<rect width="${f1(W)}" height="${f1(H)}" fill="url(#lb-fur-${look.t1})"/>` : '';
  if (bz && fb) s += `<path d="${bz}" fill="url(#lb-fur-${look.t2})" opacity=".6"/>`;
  else if (bz && fa) s += `<path d="${bz}" style="fill:var(--mix)"/>`;
  return s ? `<svg class="lb-fur" viewBox="0 0 ${f1(W)} ${f1(H)}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${s}</svg>` : '';
}
/** Pastille d'un émail : le motif seul pour les fourrures (corrige le recadrage de partSwatch). */
function tinctSwatch(id, look) {
  if (!FURS.has(id)) return partSwatch('tincture', id, look);
  return `<span class="sw-tinct lb-tinct-fur" style="--c:${TINCTURES[id]}"><svg class="lb-furdot" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><rect width="28" height="28" fill="url(#lb-fur-${id})"/></svg></span>`;
}

/* ------------------------------------------------------------------ */
/* Ciels de nuit : Ciel étoilé et Constellations, une même famille      */
/* (copie locale de skyField, js/ui/fields.js)                          */
/* ------------------------------------------------------------------ */
/*
 * À REPORTER DANS LE JEU (js/ui/fields.js : SKIES, skyField, richLayers pour etoiles et constellations).
 * Un seul ciel, deux degrés. Même dégradé de nuit, même poussière (même graine : le Ciel étoilé en est le début),
 * mêmes étoiles (nightStar), même scintillement (opacité seulement, figé en mouvement réduit).
 *  - Ciel étoilé (niveau 0, le moins rare) : poussière fine, 14 étoiles, 4 qui scintillent doucement.
 *  - Constellations (niveau 1, le plus rare) : le même ciel, deux fois plus de poussière, une voie lactée discrète,
 *    cinq figures (Cassiopée, Grande Ourse, Orion, Cygne, Lyre) reliées par des traits fins, un éclat doré sur les
 *    étoiles principales, et un scintillement plus présent (plus d'étoiles, plus ample, plus vif).
 * Les étoiles filantes du jeu (rf-shoot) sont retirées des deux.
 */
const SKY = {
  top: '#03051a', topK: 0.8, bot: '#010104', botK: 0.9, // dégradé : la teinte du fond, plongée dans la nuit
  stars: ['#ffffff', '#d6e4ff'], gold: '#ffd98a', line: '#e3ecff',
  dust: [0.55, 1.1], // poussière, par niveau (× surface / 70)
  zField: [1.3, 2.1], zMain: 2.6,
};
const CST_FIGS = [
  { pts: [[0.2, 0.24], [0.235, 0.1], [0.27, 0.26], [0.305, 0.12], [0.34, 0.27]], e: [[0, 1], [1, 2], [2, 3], [3, 4]], tw: [1, 3] },
  { pts: [[0.4, 0.62], [0.47, 0.6], [0.475, 0.82], [0.405, 0.86], [0.53, 0.52], [0.585, 0.47], [0.64, 0.36]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 5], [5, 6]], tw: [6] },
  { pts: [[0.7, 0.14], [0.785, 0.12], [0.722, 0.46], [0.745, 0.43], [0.768, 0.4], [0.69, 0.82], [0.8, 0.78]], e: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]], tw: [0, 6] },
  { pts: [[0.915, 0.1], [0.895, 0.4], [0.875, 0.7], [0.83, 0.32], [0.96, 0.46]], e: [[0, 1], [1, 2], [3, 1], [1, 4]], tw: [0] },
  { pts: [[0.55, 0.1], [0.565, 0.24], [0.6, 0.2], [0.585, 0.33]], e: [[0, 1], [0, 2], [1, 3], [2, 3]], tw: [0] },
];
let cstUid = 0;
const hexMix = (h, c, k) => {
  if (!/^#[0-9a-f]{6}$/i.test(h)) return c;
  const A = [0, 1, 2].map((i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16));
  const B = [0, 1, 2].map((i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16));
  return `#${A.map((v, i) => Math.round(v * (1 - k) + B[i] * k).toString(16).padStart(2, '0')).join('')}`;
};
function cstRng(seed) {
  let x = seed >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}
/** Une étoile de la famille : halo, rayons fins, cœur blanc ; halo doré pour les étoiles principales des figures. */
const nightStar = (x, y, z, col, gold = false) => `<g class="lb-sky-s" data-z="${f1(z)}" data-c="${col}" transform="translate(${f1(x)} ${f1(y)})">${gold ? `<circle r="${f1(z * 1.25)}" fill="${SKY.gold}" fill-opacity=".3"/>` : ''}<circle r="${f1(z * 0.75)}" fill="${col}" fill-opacity=".22"/><path d="${mSpark(0, 0, z)}" fill="${col}"/><circle r="${f1(z * 0.22)}" fill="#fff"/></g>`;
const twinkle = (live, delay, star) => `<g class="lb-sky-tw ${live ? 'lb-sky-live' : 'lb-sky-soft'}" style="animation-delay:${f1(delay)}s">${star}</g>`;
/** Ciel de nuit (boîte W × H) au niveau lv (0 Ciel étoilé, 1 Constellations) : { base, tw, stats }. */
function nightSky(lv, a, b, W, H, { mini = false } = {}) {
  const id = `lbc${++cstUid}`;
  const top = hexMix(a, SKY.top, SKY.topK);
  const bot = hexMix(a, SKY.bot, SKY.botK);
  const k = Math.min(W / 300, H / 80) || 1;
  const r = cstRng(7);
  let dust = '';
  const n = Math.round(((W * H) / 70) * SKY.dust[lv] * (mini ? 0.3 : 1));
  for (let i = 0; i < n; i++) {
    const q = r();
    dust += `<circle cx="${f1(r() * W)}" cy="${f1(r() * H)}" r="${f1((0.18 + q * q * 0.45) * Math.max(0.8, k))}" fill="#fff" fill-opacity="${f1(0.22 + r() * 0.45)}"/>`;
  }
  // les 14 étoiles du Ciel étoilé, les mêmes aux deux niveaux (graine à part)
  const rs = cstRng(31);
  let stars = '';
  let tw = '';
  let nStars = 0;
  let nTw = 0;
  for (let i = 0; i < 14; i++) {
    const [x, y, q, c] = [rs() * W, rs() * H, rs(), rs()];
    const z = (SKY.zField[0] + q * (SKY.zField[1] - SKY.zField[0])) * Math.max(0.9, k);
    const st = nightStar(x, y, z, SKY.stars[c < 0.3 ? 1 : 0]);
    nStars++;
    if (i % 4 === 1 && !mini) { tw += twinkle(lv > 0, -i * 1.1, st); nTw++; } else stars += st;
  }
  let lines = '';
  let milky = '';
  if (lv > 0) {
    milky = `<ellipse cx="${f1(W * 0.55)}" cy="${f1(H * 0.5)}" rx="${f1(W * 0.62)}" ry="${f1(H * 0.2)}" transform="rotate(-14 ${f1(W / 2)} ${f1(H / 2)})" fill="url(#${id}m)"/>
      <ellipse cx="${f1(W * 0.5)}" cy="${f1(H * 0.52)}" rx="${f1(W * 0.34)}" ry="${f1(H * 0.07)}" transform="rotate(-14 ${f1(W / 2)} ${f1(H / 2)})" fill="url(#${id}m)" opacity=".8"/>`;
    CST_FIGS.forEach((F, fi) => {
      const P = F.pts.map(([x, y]) => [x * W, y * H]);
      lines += F.e.map(([i, j]) => `M${f1(P[i][0])} ${f1(P[i][1])}L${f1(P[j][0])} ${f1(P[j][1])}`).join('');
      P.forEach(([x, y], pi) => {
        const main = pi === 0 || F.tw.includes(pi);
        const z = (main ? SKY.zMain : SKY.zField[1]) * Math.max(0.9, k * 1.1);
        const st = nightStar(x, y, z, SKY.stars[(fi + pi) % 5 === 2 ? 1 : 0], main);
        nStars++;
        if (F.tw.includes(pi) && !mini) { tw += twinkle(true, -(fi * 1.3 + pi * 0.7), st); nTw++; } else stars += st;
      });
    });
  }
  const stats = { lv, top, bot, dust: n, stars: nStars, tw: nTw, lines: (lines.match(/M/g) ?? []).length, milky: lv > 0 };
  const base = `<defs><linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>
      <radialGradient id="${id}m" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${hexMix(b, '#ffffff', 0.6)}" stop-opacity=".16"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient></defs>
    <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}n)"/>${milky}
    ${dust}${lines ? `<path d="${lines}" fill="none" stroke="${SKY.line}" stroke-opacity=".62" stroke-width="${f1(0.55 * Math.max(1, k))}" stroke-linecap="round"/>` : ''}${stars}${mini ? tw : ''}`;
  return { base, tw, stats };
}
const SKY_LV = { etoiles: 0, constellations: 1 };
/** Vignette de fond (éditeur) : les deux ciels redessinés dans l'écu de partSwatch ; les autres, tels quels. */
function fieldSwatch(id, look) {
  const sw = partSwatch('field', id, look);
  if (!(id in SKY_LV)) return sw;
  const sky = nightSky(SKY_LV[id], TINCTURES[look.t1] ?? TINCTURES.gueules, TINCTURES[look.t2] ?? TINCTURES.or, 100, 120, { mini: true });
  return sw.replace(/(<g clip-path="url\(#ar\d+c\)">)[\s\S]*?(<rect x="-4" y="-4" width="108")/, (m0, a, b) => `${a}${sky.base}${b}`);
}

/* ------------------------------------------------------------------ */
/* Meubles redessinés (docs/profil/labo-meubles.js, s'il existe)        */
/* ------------------------------------------------------------------ */
/** MEUBLES = { id: [[d, rôle], …] } au format de CHARGES (js/ui/arms.js) ; chargé une fois, sinon dessins du jeu. */
const NEW_MEUBLES = { map: null, render: null, tried: false };
/** Seuls ces trois meubles sont remplacés (SELECTION-CATALOGUE-1.md). */
const REDRAWN = new Set(['de', 'croissant', 'cor']);
async function loadMeubles() {
  if (NEW_MEUBLES.tried) return;
  NEW_MEUBLES.tried = true;
  try {
    const m = await import('./labo-meubles.js');
    if (m.MEUBLES && typeof m.MEUBLES === 'object') NEW_MEUBLES.map = m.MEUBLES;
    if (typeof m.meubleInnerOf === 'function') NEW_MEUBLES.render = m.meubleInnerOf;
    MEUBLE.clear();
  } catch { /* fichier absent : dessins du jeu */ }
}
/** Rendu d'un meuble au format CHARGES (copie de chargeSvg, js/ui/arms.js), boîte de 100, sans placement. */
function chargeInner(parts, color) {
  const light = ['or', 'argent', 'hermine'].some((k) => TINCTURES[k] === color);
  const cut = light ? 'rgba(59,26,18,.85)' : 'rgba(252,246,236,.9)';
  const k = light ? 0.28 : 0.36;
  const dark = /^#[0-9a-f]{6}$/i.test(color) ? hexMix(color, INK, k) : color;
  const st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" paint-order="stroke"`;
  const outline = parts.filter(([, role]) => !role || role === 'shade').map(([d]) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="6.4" stroke-linejoin="round"/>`).join('');
  const body = parts.map(([d, role]) => {
    if (role === 'cut') return `<path d="${d}" fill="${cut}" stroke="${INK}" stroke-width="1.4"/>`;
    if (role === 'line') return `<path d="${d}" fill="none" stroke="${INK}" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>`;
    if (role === 'hi') return `<path d="${d}" fill="${d.includes('Z') ? '#fff' : 'none'}" fill-opacity=".38" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round"/>`;
    if (role === 'shade') return `<path d="${d}" fill="${dark}"/>`;
    if (role === 'strap') return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${dark}" stroke-width="3.6" stroke-linecap="round"/>`;
    if (role === 'gem') return `<path d="${d}" fill="#b3261a" ${st}/><path d="${d}" fill="#fff" fill-opacity=".25" transform="translate(-.8 -.8)"/>`;
    if (role === 'pearl') return `<path d="${d}" fill="#fbf4e4" ${st}/>`;
    return `<path d="${d}" fill="${color}" fill-rule="evenodd"/>`;
  }).join('');
  return `<g opacity=".3" transform="translate(2 3)">${outline}</g>${outline}${body}`;
}

/* ------------------------------------------------------------------ */
/* Meuble (dessin du jeu) et cadres sans lys                           */
/* ------------------------------------------------------------------ */

const MEUBLE = new Map();
/** Le meuble tel que le jeu le dessine sur l'écu (boîte de 100), à sa couleur. */
function meubleInner(charge, ct) {
  const key = `${charge}:${ct}`;
  if (MEUBLE.has(key)) return MEUBLE.get(key);
  let inner = '';
  const fresh = REDRAWN.has(charge) ? NEW_MEUBLES.map?.[charge] : null;
  if (Array.isArray(fresh) && fresh.length) inner = NEW_MEUBLES.render ? NEW_MEUBLES.render(fresh, ct) : chargeInner(fresh, TINCTURES[ct] ?? TINCTURES.or);
  else if (charge && charge !== 'aucun') {
    const div = document.createElement('div');
    div.innerHTML = armsSvg({ shape: 'classique', field: 'plein', t1: ct === 'argent' ? 'sable' : 'argent', t2: 'or', ct, charge, crown: 'aucun' }, { still: true });
    const g = div.querySelector('g[opacity=".3"][transform="translate(2 3)"]')?.parentElement;
    inner = g ? g.innerHTML : '';
  }
  MEUBLE.set(key, inner);
  return inner;
}
const meuble = (charge, ct, x, y, s) => {
  const inner = meubleInner(charge, ct);
  return inner ? `<g transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${f1(s / 100)})">${inner}</g>` : '';
};

/** Ce qu'on retire de chaque cadre, en plus de tout lys : l'emblème du haut et, souvent, son ancien support. */
const DROP = {
  parchemin: ['path[d="M140 0.9H160"]'],
  chene: ['path[d="M140 -1.5H160V6H140Z"]', 'circle[cx="144"][cy="2.3"]', 'circle[cx="143.7"][cy="2"]', 'circle[cx="156"][cy="2.3"]', 'circle[cx="155.7"][cy="2"]'],
  cuir: ['circle[cx="150"][cy="1"]'],
  fer: ['path[d^="M140 3.4Q145 2"]'],
  bronze: ['circle[cx="150"][cy="0"]'],
  givre: ['g[transform="translate(150 -1)"]'],
  or: [],
  braise: ['path[d="M141 -1H159L156 5H144Z"]', 'path.pl-flame'],
  runique: ['path[d="M150 -10L157 0L150 10L143 0Z"]', 'path[d="M150 -10L150 10M143 0H157"]'],
  royal: [],
};
const st = `stroke="${INK}" stroke-width=".9" stroke-linejoin="round"`;
const riv = (x, y) => `<circle cx="${x}" cy="${y}" r=".9" fill="${INK}" fill-opacity=".55"/><circle cx="${f1(x - 0.3)}" cy="${f1(y - 0.3)}" r=".4" fill="#fff" fill-opacity=".6"/>`;
/**
 * Support du meuble, en haut au milieu, par cadre (boîte 300 × 80) : [dessin, y du meuble, taille du meuble].
 * Fer et Royal gardent leur propre support (cimier de fer, écusson d'or émaillé de gueules) : seul l'emblème change.
 */
const SUPPORT = {
  parchemin: [`<circle cx="150" cy="1" r="8.6" fill="#f6ecdc" stroke="#94502c" stroke-width="1.3"/><circle cx="150" cy="1" r="7" fill="none" stroke="#94502c" stroke-opacity=".45" stroke-width=".5"/>`, 1, 11],
  chene: [`<path d="M141 -5.4H159L161.4 -3V6.4L159 8.8H141L138.6 6.4V-3Z" fill="url(#pl-iron)" ${st}/>${riv(140.9, -2.9)}${riv(159.1, -2.9)}${riv(140.9, 6.3)}${riv(159.1, 6.3)}`, 1.7, 10.5],
  cuir: [`<circle cx="150" cy="1" r="8.6" fill="url(#pl-gold)" ${st}/><circle cx="150" cy="1" r="6.9" fill="#4e160c"/>`, 1, 10.5],
  fer: ['', -2.4, 9.5],
  bronze: [`<circle cx="150" cy="0" r="9.2" fill="url(#pl-bronze)" ${st}/><circle cx="150" cy="0" r="7.2" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".6"/>`, 0, 11],
  givre: [`${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M150 -10.6L151.6 -8.2H148.4Z" transform="rotate(${a} 150 -1)" fill="url(#pl-ice)" stroke="${INK}" stroke-width=".5"/>`).join('')}<circle cx="150" cy="-1" r="8.4" fill="url(#pl-ice)" ${st}/><circle cx="150" cy="-1" r="6.8" fill="none" stroke="#5d8fb8" stroke-width=".6"/>`, -1, 10.5],
  or: [`<circle cx="150" cy="0" r="9.4" fill="url(#lb-or-mat)" ${st}/><circle cx="150" cy="0" r="7.4" fill="#2e5c8e"/><circle cx="150" cy="0" r="7.4" fill="none" stroke="#fffbe2" stroke-opacity=".55" stroke-width=".5"/>`, 0, 10.5],
  braise: [`<path d="M140.6 -6.4H159.4V1.6C159.4 7.2 155.2 9.8 150 11.6C144.8 9.8 140.6 7.2 140.6 1.6Z" fill="url(#pl-ember)" ${st}/><path d="M142.4 -4.6H157.6V1.6C157.6 6 154 8.2 150 9.7C146 8.2 142.4 6 142.4 1.6Z" fill="none" stroke="#ff8a2a" stroke-opacity=".75" stroke-width=".7"/>`, 1.2, 10.5],
  runique: [`<path d="M150 -12.4L162 0L150 12.4L138 0Z" fill="url(#pl-stone)" ${st}/><path d="M150 -10.2L159.8 0L150 10.2L140.2 0Z" fill="none" stroke="#b98aff" stroke-opacity=".8" stroke-width=".7"/>`, 0, 10.5],
  royal: ['', 5.4, 10.5],
};
/**
 * Givre nettoyé, dessin d'origine gardé (éclats, volutes d'angle, gemme). Les éclats passent SOUS la bande du cadre :
 * leurs racines sont cachées par la bande, qui fait un raccord net (avant : posés dessus, racines dans le pan coupé,
 * traits de fermeture visibles).
 *  - Coin : une seule couronne d'éclats (un seul contour, plus de sous-formes qui se recoupent), symétrique sur la
 *    diagonale : un éclat sur la diagonale, deux de chaque côté. Arêtes claires au milieu de chaque éclat.
 *  - Pics des bords : placés en miroir exact (40 et 75 / 221 et 256 au lieu de 225 et 260), même hauteur en haut et
 *    en bas (5,5), base sous la bande.
 */
const ICE_TIPS = [[6.5, -8.5], [-1.8, -8.2], [-6.6, -6.6], [-8.2, -1.8], [-8.5, 6.5]];
const ICE_PTS = [[10, 2], [6.5, -8.5], [4.4, -1], [-1.8, -8.2], [0.6, -0.8], [-6.6, -6.6], [-0.8, 0.6], [-8.2, -1.8], [-1, 4.4], [-8.5, 6.5], [2, 10]];
const iceCorner = () => {
  const d = `M${ICE_PTS.map(([x, y]) => `${x} ${y}`).join('L')}Z`;
  const ridges = ICE_TIPS.map(([x, y]) => {
    const k = ICE_PTS.findIndex(([a, b]) => a === x && b === y);
    const [p, q] = [ICE_PTS[k - 1], ICE_PTS[k + 1]];
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return `M${f1(m[0])} ${f1(m[1])}L${f1(m[0] + (x - m[0]) * 0.82)} ${f1(m[1] + (y - m[1]) * 0.82)}`;
  }).join('');
  return `<path d="${d}" fill="url(#pl-ice)" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/><path d="${ridges}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width=".45" stroke-linecap="round"/>`;
};
const ICE_EDGE = [40, 75, 221, 256];
const iceSpike = (x, top) => {
  const sg = top ? 1 : -1;
  const y0 = top ? 0 : 80;
  return `<path d="M${x} ${f1(y0 + sg * 1.5)}L${x + 2} ${f1(y0 - sg * 5.5)}L${x + 4} ${f1(y0 + sg * 1.5)}Z" fill="url(#pl-ice)" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/><path d="M${x + 2} ${f1(y0 + sg * 1)}L${x + 2} ${f1(y0 - sg * 4.4)}" stroke="#fff" stroke-opacity=".7" stroke-width=".4" stroke-linecap="round"/>`;
};
const CORNER_T = ['', 'translate(300 0) scale(-1 1)', 'translate(0 80) scale(1 -1)', 'translate(300 80) scale(-1 -1)'];
/** Or mat, plus pâle et plus jaune que l'or riche de Royal (même construction que les matières de plate.js). */
const LB_DEFS = `<svg class="lb-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="lb-or-mat" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="18" y2="100"><stop offset="0" stop-color="#fffbe2"/><stop offset=".22" stop-color="#f3e19a"/><stop offset=".5" stop-color="#d2b25a"/><stop offset=".78" stop-color="#f1e2a8"/><stop offset="1" stop-color="#9a7f34"/></linearGradient>
  ${FUR_DEFS}
</defs></svg>`;
/**
 * Retouches propres à deux cadres (SELECTION-BANNIERE-2.md) :
 *  - Givre : nettoyé sans rien retirer (voir iceCorner et iceSpike).
 *  - Or : éloigné de Royal. Or mat pâle au lieu de l'or riche, filet d'azur au lieu de gueules, ni rubans, ni
 *    lauriers, ni volutes de cimier, ni perles ; le meuble sur une rondelle émaillée d'azur (Royal : écusson de
 *    gueules couronné).
 */
function retouch(frame, svg) {
  if (frame === 'givre') {
    // éclats d'origine (trois sous-formes qui se recoupent) et pics des bords décalés : redessinés sous la bande
    for (const e of svg.querySelectorAll('path[d^="M2 2L-7 -5"]')) e.remove();
    for (const x of [40, 75, 225, 260]) for (const e of svg.querySelectorAll(`path[d^="M${x} 0L"], path[d^="M${x} 80L"]`)) e.remove();
    // gemme d'angle : centrée sur la bande (avant : à cheval sur le pan coupé, à moitié hors du cadre)
    for (const g of svg.querySelectorAll(':scope > g')) {
      if (!CORNER_T.includes(g.getAttribute('transform') ?? 'x')) continue;
      const gemEl = g.querySelector('circle[fill="url(#pl-vgem)"]');
      const hi = gemEl?.nextElementSibling;
      if (gemEl) { gemEl.setAttribute('cx', '5.2'); gemEl.setAttribute('cy', '5.2'); }
      if (hi?.tagName === 'circle') { hi.setAttribute('cx', '4.5'); hi.setAttribute('cy', '4.5'); }
    }
    const under = document.createElementNS(SVGNS, 'g');
    under.setAttribute('class', 'lb-ice-under');
    under.innerHTML = CORNER_T.map((t) => `<g transform="${t}">${iceCorner()}</g>`).join('') + ICE_EDGE.map((x) => iceSpike(x, true) + iceSpike(x, false)).join('');
    svg.insertBefore(under, svg.firstChild);
    return '';
  }
  if (frame === 'or') {
    const drop = ['g[transform="translate(0 0)"]', 'path[d^="M138 2Q"]', 'path[d^="M162 2Q"]', 'path[d="M0 0C2 -2.6 5 -2.6 7 0C5 2.6 2 2.6 0 0Z"]', 'path[d^="M139 4.4C"]', 'g[stroke="#5a3a10"]', 'path[d^="M140 -9H160V2"]', 'path[d^="M142.6 -6.4H157.4"]', 'path[d="M144 -5H156"]'];
    for (const sel of drop) for (const e of svg.querySelectorAll(sel)) e.remove();
    for (const e of svg.querySelectorAll('[stroke="#7e2313"]')) e.setAttribute('stroke', '#2e5c8e');
    for (const e of svg.querySelectorAll('[fill="url(#pl-gold)"]')) e.setAttribute('fill', 'url(#lb-or-mat)');
    for (const e of svg.querySelectorAll('[stroke="url(#pl-gold)"]')) e.setAttribute('stroke', 'url(#lb-or-mat)');
  }
  return '';
}
const FRAME_SVG = new Map();
/** Le cadre tel que plateHtml le dessine (partagé ou en ligne), sans son emblème du haut. */
function frameNoLys(frame, inner) {
  if (FRAME_SVG.has(frame)) return FRAME_SVG.get(frame);
  const m = inner.match(/^\s*<use href="#(sh-[a-z]+)"\s*\/?>(?:<\/use>)?\s*$/);
  const src = m ? document.getElementById(m[1])?.innerHTML ?? '' : inner;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.innerHTML = src;
  for (const e of svg.querySelectorAll(`path[d="${LYS}"]`)) e.remove();
  for (const sel of DROP[frame] ?? []) for (const e of svg.querySelectorAll(sel)) e.remove();
  const extra = retouch(frame, svg);
  const out = svg.innerHTML + extra;
  FRAME_SVG.set(frame, out);
  return out;
}

/* ------------------------------------------------------------------ */
/* La bannière                                                         */
/* ------------------------------------------------------------------ */

/** Fond Rayonnant : 24 rayons de 6° tous les 15° (comme .f-rayons du jeu), centrés au même point, qui tournent. */
function raysSvg(h) {
  const R = 420;
  const d = Array.from({ length: 24 }, (_, k) => {
    const a0 = (k * 15 * Math.PI) / 180;
    const a1 = ((k * 15 + 6) * Math.PI) / 180;
    return `M0 0L${f1(R * Math.cos(a0))} ${f1(R * Math.sin(a0))}L${f1(R * Math.cos(a1))} ${f1(R * Math.sin(a1))}Z`;
  }).join('');
  return `<svg class="lb-rays" viewBox="0 0 300 ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g transform="translate(78 ${f1(h / 2)})"><g class="lb-spin"><path d="${d}" style="fill:var(--mix)"/></g></g></svg>`;
}
/** Haut de chaque cadre au-dessus du bord (emblème ou support du meuble compris), en unités de la boîte de 80. */
const FRAME_TOP = { parchemin: 7.6, chene: 5.4, cuir: 7.6, fer: 13, bronze: 9.2, givre: 11.6, or: 9.4, braise: 6.4, runique: 12.4, royal: 21 };
/** Bas de chaque cadre sous le bord (js/ui/plate.js : ROOM_BOT, mesuré dans le jeu). */
const FRAME_BOT = { parchemin: 7.5, chene: 5, cuir: 5, fer: 5, bronze: 5, givre: 9.5, or: 7, braise: 10.5, runique: 3, royal: 8 };
/**
 * Bannière basse (h < 80) : le cadre est dessiné à 80 puis tassé, le personnage rétrécit d'autant (css : .lb-hx).
 * La place réservée au-dessus et au-dessous est recalculée au plus juste : tête ou haut du cadre, bas du cadre.
 */
function roomFor(html, frame, look, h) {
  const k = h / 80;
  const bw = +(html.match(/--bw:([\d.]+)cqw/)?.[1] ?? 1.5) * 3;
  const orn = look.crown && look.crown !== 'aucun' ? 3 : 0;
  const ot = Math.max(90 * k + bw - h + orn, FRAME_TOP[frame] * k) + 1;
  const ob = (FRAME_BOT[frame] ?? 5) * k;
  return html.replace(/--ot:[\d.]+;--ob:[\d.]+/, `--ot:${f1(ot)};--ob:${f1(ob)}`).replace('style="--a:', `style="--lbh:${h};--a:`);
}

/**
 * @param P  joueur { name, head, trophies, games, wins }
 * @param lk apparence (look du jeu)
 * @param o  { h: 80 ou moins (68 au classement), medals: 3 | 2, rank: id du rang porté (défaut : le plus haut atteint), fx: [id, key],
 *            rankN : numéro de classement, posé par-dessus le cadre à cheval sur le bord gauche, cls }
 */
function bannerHtml(P, lk, o = {}) {
  const h = o.h ?? 80;
  const n = o.medals ?? 3;
  const L = levelOf(P).level;
  const R = (o.rank && RANKS.find((x) => x.id === o.rank && L >= x.lvl)) || rankOfLevel(L) || NOVICE;
  const frame = SUPPORT[lk.frame] ? lk.frame : 'parchemin';
  // plus d'ornement de tête (Lauriers, Couronne, Ailes, Gloire) : SELECTION-BANNIERE-2.md
  // fonds retirés (SELECTION-CATALOGUE-1.md) : rendus en Plein
  const field = REMOVED_FIELDS.has(lk.field) ? 'plein' : lk.field;
  const look = { ...lk, frame, field, crown: 'aucun', decor: 'aucun', fx: 'aucun', medals: (lk.medals ?? []).slice(0, n) };
  let html = fixSrc(plateHtml(P, look, { fx: false, cls: `lb-plate lb-m${n}${h !== 80 ? ' lb-hx' : ''}${o.cls ? ` ${o.cls}` : ''}` }));
  if (h !== 80) html = roomFor(html, frame, look, h);
  // l'écu
  html = html.replace(/<span class="plate-arms"[^>]*>[\s\S]*?<\/svg><\/span>/, '');
  // fond Rayonnant : les rayons tournent lentement, découpés dans le champ
  if (look.field === 'rayons') html = html.replace(/<span class="plate-in f-rayons[^"]*" aria-hidden="true">/, (m0) => `${m0}${raysSvg(h)}`);
  // Ciel étoilé et Constellations : le ciel du jeu (fond, calques, étoiles filantes) remplacé par nightSky
  if (look.field in SKY_LV) {
    const sky = nightSky(SKY_LV[look.field], TINCTURES[look.t1] ?? TINCTURES.gueules, TINCTURES[look.t2] ?? TINCTURES.or, 300, 80);
    const st = sky.stats;
    html = html.replace(new RegExp(`(<span class="plate-in f-${look.field}[^"]*" aria-hidden="true">)[\\s\\S]*?(<i class="plate-light">)`), (m0, a, b) =>
      `${a}<svg class="plate-rich lb-sky lb-sky-${st.lv}" data-top="${st.top}" data-bot="${st.bot}" data-dust="${st.dust}" data-stars="${st.stars}" data-tw="${st.tw}" data-lines="${st.lines}" data-milky="${st.milky}" viewBox="0 0 300 80" preserveAspectRatio="xMidYMid slice">${sky.base}</svg><svg class="plate-rich lb-sky-twl" viewBox="0 0 300 80" preserveAspectRatio="xMidYMid slice">${sky.tw}</svg>${b}`);
  }
  // fourrures : motif d'hermine ou de vair, selon la partition
  const fur = furLayer(look, html, h);
  if (fur) html = html.replace(/<span class="plate-in [^"]*" aria-hidden="true">/, (m0) => `${m0}${fur}`);
  // médailles à la rareté de leur palier
  html = html.replace(/<ul class="plate-medals">[\s\S]*?<\/ul>/, () => `<ul class="plate-medals">${[0, 1, 2].map((i) => `<li style="--i:${i}">${look.medals[i] ? lbMedalSvg(look.medals[i], 'plate-medal') : medalSlotSvg('plate-medal')}</li>`).join('')}</ul>`);
  // le cadre, sans son emblème
  html = html.replace(/(<svg class="plate-frame"[^>]*>)([\s\S]*?)(<\/svg>)/, (all, a, inner, c) => `${a}${frameNoLys(frame, inner)}${c}`);
  // médaillon (sous la tête) et meuble (sur le cadre)
  const k = h / 80;
  const [sup, my, ms] = SUPPORT[frame];
  const med = `<svg class="lb-lay lb-lay-med" viewBox="0 0 300 ${h}" preserveAspectRatio="none" aria-hidden="true">${T(MED.x, h / 2 + MED.dy, `<g transform="scale(${MED.ko})">${R.orn()}</g><g class="lb-medal" transform="scale(${MED.km})">${R.med(L)}</g>`)}</svg>`;
  const top = `<svg class="lb-lay lb-lay-top" viewBox="0 0 300 ${h}" preserveAspectRatio="none" aria-hidden="true"><g transform="translate(0 0) scale(1 ${f1(k)})">${sup}</g><g class="lb-meuble">${meuble(look.charge, look.ct, 150, my * k, ms)}</g></svg>`;
  const badge = o.rankN ? `<span class="lb-rkn${o.rankN <= 3 ? ` lb-rkn-${o.rankN}` : ''}" aria-hidden="true">${o.rankN}</span>` : '';
  html = `${html.slice(0, html.lastIndexOf('</div>'))}${med}${top}${badge}</div>`;
  html = html.replace(`aria-label="Bannière de ${esc(P.name)}, niveau ${L}"`, `aria-label="Bannière de ${esc(P.name)}, niveau ${L}, ${esc(R.name)}"`);
  if (o.fx && EFX.mod) {
    try { html = EFX.mod.injectEffect(html, o.fx[0], o.fx[1], { h }); } catch (e) { console.warn('effet', o.fx, e); }
  }
  return html;
}

/* ------------------------------------------------------------------ */
/* Effets validés (module de l'autre agent, chargé à part)             */
/* ------------------------------------------------------------------ */

const EFX = { mod: null, list: [], err: null };
/** Niveaux d'un effet, quelle que soit la forme exacte du catalogue. */
const levelsOf = (E) => E.levels ?? E.variants ?? E.items ?? [];
const keyOf = (lv, i) => String(lv.key ?? lv.id ?? i);
const titleOf = (lv, i) => lv.title ?? lv.label ?? lv.name ?? `Niveau ${i + 1}`;
const needOf = (E, lv) => lv.need ?? E.need ?? null;
async function loadEffects() {
  try {
    const mod = await import('./labo-effets-retenus.js');
    if (typeof mod.injectEffect !== 'function' || !mod.RETENUS) throw new Error('module incomplet');
    await mod.ensureEffects?.();
    EFX.mod = mod;
    EFX.list = Array.isArray(mod.RETENUS) ? mod.RETENUS : Object.entries(mod.RETENUS).map(([id, E]) => ({ id, ...E }));
  } catch (e) {
    EFX.err = e;
  }
}

/* ------------------------------------------------------------------ */
/* Écran de téléphone : le classement (iframe, ?ecran=m2)              */
/* ------------------------------------------------------------------ */

/** Hauteur retenue pour le classement (boîte de 300 de large) ; ?h= pour mesurer d'autres valeurs. */
const RANK_H = Math.min(80, Math.max(60, +new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('h') || 68));
const SCREENS = {
  m2: 'Numéro par-dessus le cadre, 2 médailles',
};
/** Ligne du classement : le numéro est posé sur la bannière ; la place de l'ancienne colonne est gardée (marges inchangées). */
function rowHtml(P, i) {
  const rank = i + 1;
  const plate = bannerHtml(P, P.look, { h: RANK_H, medals: 2, rankN: rank, cls: 'rank-plate' });
  return `<li class="troph-row is-plate"><div class="tr-slide"><span class="tr-pos lb-pos-gap" aria-hidden="true"></span><button class="tr-plate" type="button" aria-label="${rank}${rank === 1 ? 'er' : 'e'} : ${esc(P.name)}, ${fmt(P.trophies)} trophées">${plate}</button></div></li>`;
}
function screenHtml(mode) {
  const tabs = ['Trophées', 'Parties', 'Habitués'].map((t, k) => `<button type="button" role="tab" aria-selected="${k === 0}">${t}</button>`).join('');
  return `<div class="lb-scr">
    <div class="lb-scr-pane"><div class="pane">
      <h2 class="pane-title">Classement</h2>
      <div class="seg rank-tabs" role="tablist">${tabs}</div>
      <div class="rank-body hist-body" data-tab="trophees"><ol class="rk-list troph-list lb-rk lb-rk-${mode}">${PLAYERS.map((P, i) => rowHtml(P, i)).join('')}</ol></div>
    </div></div>
    <nav class="lb-scr-tabs" aria-label="Onglets du jeu">${['Jouer', 'Classement', 'Profil', 'Règles'].map((t, k) => `<span class="${k === 1 ? 'is-on' : ''}">${t}</span>`).join('')}</nav>
  </div>`;
}
/** Mesures dans l'écran : marges latérales, bannière, pas d'une ligne à l'autre, joueurs visibles, médailles. */
function measure() {
  const pane = document.querySelector('.lb-scr-pane');
  const pr = pane.getBoundingClientRect();
  const rows = [...pane.querySelectorAll('.troph-row')];
  const plates = rows.map((r) => r.querySelector('.plate').getBoundingClientRect());
  const tops = rows.map((r) => r.getBoundingClientRect().top);
  const medal = pane.querySelector('.plate-medal')?.getBoundingClientRect();
  const W = document.documentElement.clientWidth;
  return {
    left: f1(plates[0].left),
    right: f1(W - plates[0].right),
    plateW: f1(plates[0].width),
    plateH: f1(plates[0].height),
    pitch: f1((tops[tops.length - 1] - tops[0]) / (rows.length - 1)),
    full: plates.filter((b) => b.bottom <= pr.bottom + 0.5).length,
    part: plates.filter((b) => b.top < pr.bottom).length,
    medalW: medal ? f1(medal.width) : 0,
    medalH: medal ? f1(medal.height) : 0,
  };
}
async function mountScreen(el, mode) {
  await loadMeubles();
  document.body.classList.add('lb-scr-body');
  document.documentElement.classList.add('lb-scr-html');
  el.className = 'lb-scr-root';
  primeFrames();
  el.innerHTML = LPR_DEFS + LB_DEFS + screenHtml(mode);
  liveShine(false);
  window.lbMeasure = measure;
  window.lbReady = (async () => {
    await document.fonts?.ready;
    await Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((ok) => { im.onload = ok; im.onerror = ok; }))));
    return measure();
  })();
}

/** Dessine une fois chaque cadre, pour que leurs SVG partagés existent (vignettes de l'éditeur). */
function primeFrames() {
  for (const { id } of PARTS.frame) {
    const html = plateHtml({ name: 'x', head: 'chevalier', trophies: 0 }, { frame: id, field: 'plein', t1: 'gueules', t2: 'or', charge: 'aucun', ct: 'or', crown: 'aucun', decor: 'aucun', fx: 'aucun', medals: [] }, { fx: false });
    const m = html.match(/<svg class="plate-frame"[^>]*>([\s\S]*?)<\/svg>/);
    if (m) frameNoLys(id, m[1]);
  }
}

/* ------------------------------------------------------------------ */
/* Sélection : « J'aime » et une note sous chaque proposition          */
/* ------------------------------------------------------------------ */

const PICK_KEY = 'labo-banniere.choix.v2';
const ITEMS = new Map();
let picks = {};
try { picks = JSON.parse(localStorage.getItem(PICK_KEY) ?? '{}') ?? {}; } catch { picks = {}; }
const savePicks = () => { try { localStorage.setItem(PICK_KEY, JSON.stringify(picks)); } catch { /* stockage refusé */ } };
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.2 0 3.9 1.3 5.3 3.2 1.4-1.9 3.1-3.2 5.3-3.2 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';
function pickHtml(key, label) {
  ITEMS.set(key, label);
  const p = picks[key] ?? {};
  return `<div class="lb-pick">
      <button type="button" class="lb-like" data-pick="${key}" aria-pressed="${!!p.like}" aria-label="J’aime : ${esc(label)}">${HEART}<span>${p.like ? 'Je garde' : 'J’aime'}</span></button>
      <textarea class="lb-note" data-note="${key}" rows="2" placeholder="Une note (facultatif)" aria-label="Note : ${esc(label)}">${esc(p.note ?? '')}</textarea>
    </div>`;
}
const liked = (key) => (picks[key]?.like ? ' is-liked' : '');
function pickText() {
  const lines = [];
  const loose = [];
  for (const [key, label] of ITEMS) {
    const p = picks[key];
    if (!p) continue;
    const line = `${label}${p.note?.trim() ? ` : ${p.note.trim()}` : ''}`;
    if (p.like) lines.push(`- ${line}`);
    else if (p.note?.trim()) loose.push(`- ${line}`);
  }
  if (!lines.length && !loose.length) return '';
  return `Nouvelle bannière, ce que j’aime :\n${lines.join('\n') || '- (aucun)'}${loose.length ? `\n\nNotes sur les autres :\n${loose.join('\n')}` : ''}\n`;
}
let root;
function syncTally() {
  const n = Object.values(picks).filter((p) => p.like).length;
  const t = root.querySelector('#lb-tally');
  if (t) t.textContent = n ? `${n} proposition${n > 1 ? 's' : ''} gardée${n > 1 ? 's' : ''}` : 'Rien de gardé pour l’instant';
  for (const b of root.querySelectorAll('.lb-pickbar .lb-btn')) b.disabled = !pickText();
}
function onPick(e) {
  const b = e.target.closest('[data-pick]');
  if (!b) return;
  const p = (picks[b.dataset.pick] ??= {});
  p.like = !p.like;
  b.setAttribute('aria-pressed', String(p.like));
  b.querySelector('span').textContent = p.like ? 'Je garde' : 'J’aime';
  b.closest('.lb-fig')?.classList.toggle('is-liked', p.like);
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
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([pickText()], { type: 'text/plain;charset=utf-8' })), download: 'selection-banniere-3.txt' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ------------------------------------------------------------------ */
/* Éditeur « Ma bannière »                                             */
/* ------------------------------------------------------------------ */

const ED_TABS = [
  ['perso', 'Personnage'], ['cadre', 'Cadre'], ['fond', 'Fond'], ['couleurs', 'Couleurs'],
  ['meuble', 'Meuble'], ['prestige', 'Prestige'], ['effet', 'Effet'], ['medailles', 'Médailles'],
];
const ED_UNLOCKED = new Set(['tr350', 'tr400', 'tr450', 'tr500', 'tr600', 'tr700', 'tr800', 'g5', 'g10', 'g25', 'g50', 'w1', 'w10', 'w25', 'b1', 'b10', 'c-fight', 'c-boss', 'c-act', 'x-turn1000', 'x-turn1500', 'x-hot', 'x-streak3', 'x-clean']);
const ED_PLAYER = { name: 'Ysolde', head: 'druide', trophies: 905, ...statsFor(34) };
const ED = {
  look: { v: 1, shape: 'classique', field: 'damas', t1: 'gueules', t2: 'or', charge: 'soleil', ct: 'or', frame: 'braise', decor: 'aucun', crown: 'aucun', fx: 'aucun', medals: ['tr800', 'x-hot', 'x-turn1500'] },
  head: 'druide',
  rank: null,
  fx: null,
  tabs: { phone: 'perso', desk: 'perso' },
};
const owns = (need) => !need || ED_UNLOCKED.has(need);
const lockTag = (need) => `<i class="sw-lock">${icon('lock')}</i><small class="lb-need">${esc(RULE[need]?.label ?? need)}</small>`;
const FRAME_INK = { parchemin: '#efe1c9', chene: '#8a5530', cuir: '#7a2a1c', fer: '#cfd2d9', bronze: '#d08a4a', givre: '#dcf1ff', or: '#e8b94a', braise: '#3d302b', runique: '#463b5e', royal: '#e8b94a' };
/** Vignette d'un cadre : le cadre sans lys et son support, sur la couleur du joueur. */
function frameThumb(id) {
  const [sup, my, ms] = SUPPORT[id];
  return `<svg class="lb-fthumb" viewBox="-6 -14 312 104" aria-hidden="true"><rect x="0" y="0" width="300" height="80" fill="${TINCTURES[ED.look.t1]}"/>${FRAME_SVG.get(id) ?? ''}${sup}${meuble(ED.look.charge, ED.look.ct, 150, my, ms)}</svg>`;
}
function edButton(kind, v, inner, { on = false, need = null, label = '', cls = '' } = {}) {
  const open = owns(need) || on;
  return `<button type="button" class="sw${cls ? ` ${cls}` : ''}${open ? '' : ' is-locked'}" data-ed="${kind}" data-v="${esc(v)}" aria-pressed="${on}" ${open ? '' : 'disabled'} aria-label="${esc(label)}${open ? '' : ` : verrouillé, ${esc(RULE[need]?.label ?? '')}`}">${inner}${open ? '' : lockTag(need)}</button>`;
}
function edPanel(tab) {
  const lk = ED.look;
  const L = levelOf(ED_PLAYER).level;
  if (tab === 'perso') {
    return `<div class="pro-grid lb-grid-heads">${HEADS.map((hd) => edButton('head', hd.id, `${fixSrc(headHtml(hd.id))}<span>${esc(hd.label)}</span>`, { on: ED.head === hd.id, need: ownsHead(hd.id, ED_UNLOCKED) ? null : headNeed(hd.id), label: hd.label })).join('')}</div>`;
  }
  if (tab === 'cadre') {
    return `<div class="pro-grid pro-grid-frame">${PARTS.frame.map((f) => edButton('frame', f.id, `${frameThumb(f.id)}<span>${esc(f.label)}</span>`, { on: lk.frame === f.id, need: f.need, label: f.label })).join('')}</div>`;
  }
  if (tab === 'fond') {
    return `<p class="lb-hint">Le fond Rayonnant tourne lentement : il remplace l’ornement Gloire.</p><div class="pro-grid">${FIELDS.map((f) => edButton('field', f.id, `${fieldSwatch(f.id, lk)}<span>${esc(f.label)}</span>`, { on: lk.field === f.id, need: f.need, label: `Fond ${f.label}` })).join('')}</div>
`;
  }
  if (tab === 'couleurs') {
    const row = (k, title) => `<h4 class="lb-sub">${title}</h4><div class="pro-grid pro-grid-tincture">${PARTS.tincture.map((t) => edButton(k, t.id, `${tinctSwatch(t.id, lk)}<span>${esc(t.label)}</span>`, { on: lk[k] === t.id, need: t.need, label: `${title} : ${t.label}` })).join('')}</div>`;
    return `${row('t1', 'Couleur du fond')}${row('t2', 'Seconde couleur')}`;
  }
  if (tab === 'meuble') {
    return `<div class="pro-grid">${PARTS.charge.map((c) => edButton('charge', c.id, `<svg class="lb-mthumb" viewBox="0 0 100 100" aria-hidden="true">${meubleInner(c.id, lk.ct)}</svg><span>${esc(c.label)}</span>`, { on: lk.charge === c.id, need: c.need, label: `Meuble ${c.label}` })).join('')}</div>
      <h4 class="lb-sub">Couleur du meuble</h4><div class="pro-grid pro-grid-tincture">${PARTS.tincture.map((t) => edButton('ct', t.id, `${tinctSwatch(t.id, lk)}<span>${esc(t.label)}</span>`, { on: lk.ct === t.id, need: t.need, label: `Couleur du meuble : ${t.label}` })).join('')}</div>`;
  }
  if (tab === 'prestige') {
    const worn = (ED.rank && RANKS.find((R) => R.id === ED.rank && L >= R.lvl)) || rankOfLevel(L);
    return `<p class="lb-hint">Ton niveau : ${L}. Le médaillon porte toujours ton niveau ; tu choisis l’habit parmi les rangs atteints.</p>
      <div class="lb-cards">${RANKS.map((R) => {
        const open = L >= R.lvl;
        const state = !open ? 'locked' : R === worn ? 'worn' : 'open';
        return `<button type="button" class="lb-cardbtn" data-ed="rank" data-v="${R.id}" aria-pressed="${R === worn}" ${open ? '' : 'disabled'} aria-label="Prestige ${esc(R.name)}, niveau ${R.lvl}${open ? '' : ', verrouillé'}">${cardHtml(R, state, `${R.lvl - L} niveaux`)}</button>`;
      }).join('')}</div>`;
  }
  if (tab === 'effet') {
    if (!EFX.mod) return `<p class="lb-hint">${EFX.err ? 'Effets en cours de préparation.' : 'Chargement des effets…'}</p>`;
    const none = edButton('fx', '', '<span class="lb-fxname">Aucun effet</span>', { on: !ED.fx, label: 'Aucun effet' });
    return `<div class="pro-grid lb-fxlist">${none}${EFX.list.map((E) => levelsOf(E).map((lv, i) => {
      const key = keyOf(lv, i);
      const need = needOf(E, lv);
      const on = ED.fx?.[0] === E.id && ED.fx?.[1] === key;
      const label = `${E.label ?? E.name ?? E.id}, ${titleOf(lv, i)}`;
      return edButton('fx', `${E.id}|${key}`, `<span class="lb-fxname">${esc(label)}</span>${need && owns(need) ? `<small class="lb-fxneed">${esc(RULE[need]?.label ?? need)}</small>` : ''}${need ? '' : '<small class="lb-fxneed">Palier à fixer</small>'}`, { on, need: need && RULE[need] ? need : null, label });
    }).join('')).join('')}</div>`;
  }
  if (tab === 'medailles') {
    const mine = RULES.filter((r) => ED_UNLOCKED.has(r.id));
    return `<p class="lb-hint">Jusqu’à 3 sur ta bannière. Au classement, seules les 2 premières s’affichent.</p>
      <div class="pro-grid pro-grid-medals">${mine.map((r) => {
        const at = lk.medals.indexOf(r.id);
        return edButton('medal', r.id, `${lbMedalSvg(r.id, 'sw-m')}<span>${esc(r.label)}</span>${at >= 0 ? `<b class="lb-medn">${at + 1}</b>` : ''}`, { on: at >= 0, label: `Médaille ${r.label}` });
      }).join('')}</div>`;
  }
  return '';
}
function edPreview() {
  const P = { ...ED_PLAYER, head: ED.head };
  return bannerHtml(P, ED.look, { h: 80, medals: 3, rank: ED.rank, fx: ED.fx, cls: 'lb-edplate' });
}
function editorHtml(which) {
  const tab = ED.tabs[which];
  const nav = `<div class="lb-ed-nav"><div class="seg lb-ed-seg" role="tablist" aria-label="Rubriques">${ED_TABS.map(([k, t]) => `<button type="button" role="tab" data-edtab="${k}" data-which="${which}" aria-selected="${k === tab}">${t}</button>`).join('')}</div></div>`;
  const title = ED_TABS.find(([k]) => k === tab)[1];
  return `<div class="lb-ed-prev"><div class="lb-ed-plate">${edPreview()}</div></div>
    <div class="lb-ed-body">${nav}<section class="lb-ed-panel" aria-label="${esc(title)}"><h3>${esc(title)}</h3>${edPanel(tab)}</section></div>`;
}
function renderEditors() {
  for (const box of root.querySelectorAll('[data-editor]')) {
    const sc = box.querySelector('.lb-ed-scroll');
    const y = sc?.scrollTop ?? 0;
    const navX = box.querySelector('.lb-ed-nav')?.scrollLeft ?? 0;
    box.querySelector('.lb-ed-in').innerHTML = editorHtml(box.dataset.editor);
    if (sc) sc.scrollTop = y;
    const nav = box.querySelector('.lb-ed-nav');
    if (nav) nav.scrollLeft = navX;
    if (sc) stickUnder(box);
  }
}
/** Téléphone : la barre des rubriques se colle juste sous l'aperçu (lui-même collé) ; sa hauteur est suivie. */
const PREV_RO = new WeakMap();
function stickUnder(box) {
  const prev = box.querySelector('.lb-ed-prev');
  // hauteur fractionnaire, en px de mise en page (la fenêtre de téléphone peut être réduite par un scale)
  const set = () => {
    const k = box.getBoundingClientRect().width / box.offsetWidth || 1;
    box.style.setProperty('--edprev', `${(prev.getBoundingClientRect().height / k).toFixed(3)}px`);
  };
  set();
  PREV_RO.get(box)?.disconnect();
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(set);
    ro.observe(prev);
    PREV_RO.set(box, ro);
  }
}
function onEditor(e) {
  const tb = e.target.closest('[data-edtab]');
  if (tb) {
    ED.tabs[tb.dataset.which] = tb.dataset.edtab;
    renderEditors();
    return;
  }
  const b = e.target.closest('[data-ed]');
  if (!b || b.disabled) return;
  const { ed: kind, v } = b.dataset;
  if (kind === 'head') ED.head = v;
  else if (kind === 'rank') ED.rank = v;
  else if (kind === 'fx') ED.fx = v ? v.split('|') : null;
  else if (kind === 'medal') {
    const m = ED.look.medals.filter((x) => x !== v);
    ED.look = { ...ED.look, medals: m.length === ED.look.medals.length ? [...m, v].slice(-3) : m };
  } else ED.look = { ...ED.look, [kind]: v };
  renderEditors();
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const SIZES = [[375, 740], [320, 640]];
const BEZEL = 10;
function phoneHtml(mode, [w, h]) {
  return `<div class="lb-phone-box" data-w="${w + BEZEL * 2}" data-h="${h + BEZEL * 2}"><div class="lb-phone" style="width:${w + BEZEL * 2}px;height:${h + BEZEL * 2}px">
      <iframe src="./labo-banniere.html?ecran=${mode}" width="${w}" height="${h}" title="Classement, ${esc(SCREENS[mode])}, téléphone de ${w} × ${h}" data-mode="${mode}" data-size="${w}x${h}"></iframe>
    </div></div>`;
}
const look = (o) => ({ v: 1, shape: 'classique', field: 'plein', t1: 'gueules', t2: 'or', charge: 'de', ct: 'or', frame: 'parchemin', decor: 'aucun', crown: 'aucun', fx: 'aucun', medals: ['tr700', 'w25', 'c-boss'], ...o });
const player = (name, head, lvl, trophies = 800) => ({ name, head, trophies, ...statsFor(lvl) });

/** Les deux cadres à revoir, Royal pour comparer à l'Or, et le fond Rayonnant qui tourne. */
const FRAME_SAMPLES = [
  ['givre', 'cle', 'azur', 'losange', 'argent', 'Perceval', 'archer', 27, 'Cadre Givre', 'Coins nettoyés : un cristal net à chaque angle, plus d’éclats qui piquent hors du cadre ni de volutes.', 'cad-givre'],
  ['or', 'lys', 'or', 'dore', 'gueules', 'Guenièvre', 'mage', 44, 'Cadre Or', 'Or mat et pâle, filet d’azur, plus de rubans, de lauriers ni de perles ; le meuble sur une rondelle émaillée d’azur.', 'cad-or'],
  ['royal', 'couronne', 'or', 'plein', 'pourpre', 'Aldebert', 'roi', 52, 'Royal, pour comparer', 'Déjà validé, inchangé : or riche, rubans de gueules, écusson émaillé.', null],
  ['bronze', 'soleil', 'or', 'rayons', 'gueules', 'Mahaut', 'eveque', 22, 'Fond Rayonnant', 'Les rayons tournent lentement (un tour en deux minutes et demie), sans sortir du fond. Figés en mouvement réduit.', 'fond-rayons'],
].map(([frame, charge, ct, field, t1, name, head, lvl, title, line, pk]) => ({ P: player(name, head, lvl, 300 + lvl * 18), lk: look({ frame, charge, ct, field, t1, t2: t1 === 'or' ? 'gueules' : 'or' }), title, line, pk }));
const FX_SAMPLE = { P: player('Perceval', 'archer', 26, 820), lk: look({ frame: 'fer', field: 'plein', t1: 'sable', charge: 'cle', ct: 'argent', medals: ['tr700', 'b10', 'g50'] }) };

/** Effets validés par Romain (SELECTION-BANNIERE-3.md) : toujours montrés, sans bouton de sélection. */
const FX_VALIDES = { lueur: null, givre: ['fougeres'] };
const fxValide = (id, key) => id in FX_VALIDES && (FX_VALIDES[id] === null || FX_VALIDES[id].includes(key));
function effectsHtml() {
  if (!EFX.mod) return `<p class="lb-wait">${EFX.err ? `Effets en cours de préparation (le module des effets retenus n’est pas encore prêt : ${esc(EFX.err.message ?? EFX.err)}). Le reste de la page est utilisable.` : 'Chargement des effets…'}</p>`;
  return EFX.list.map((E) => {
    const lvls = levelsOf(E);
    const name = E.label ?? E.name ?? E.id;
    return `<div class="lb-fxrow"><h3>${esc(name)}</h3>
      <div class="lb-fxcells lb-fxcells-${Math.min(4, lvls.length)}">${lvls.map((lv, i) => {
        const key = keyOf(lv, i);
        const need = needOf(E, lv);
        const pk = `fx-${E.id}-${key}`;
        return `<figure class="lb-fig${liked(pk)}"><figcaption class="lb-cap"><h4>${esc(titleOf(lv, i))}</h4>${need ? `<p class="lb-size">${esc(RULE[need]?.label ?? need)}</p>` : ''}</figcaption>
          <div class="lb-ban">${bannerHtml(FX_SAMPLE.P, FX_SAMPLE.lk, { fx: [E.id, key] })}</div>
          ${lv.note || lv.line ? `<p class="lb-leg">${esc(lv.note ?? lv.line)}</p>` : ''}
          ${fxValide(E.id, key) ? '<p class="lb-ok">Validé</p>' : pickHtml(pk, `Effet ${name}, ${titleOf(lv, i)}`)}</figure>`;
      }).join('')}</div></div>`;
  }).join('');
}

function pageHtml() {
  const frames = FRAME_SAMPLES.map(({ P, lk, title, line, pk }) => `<figure class="lb-fig lb-bfig${pk ? liked(pk) : ''}"><figcaption class="lb-cap"><h4>${esc(title)}</h4><p class="lb-size">${esc(line)}</p></figcaption>
      <div class="lb-ban">${bannerHtml(P, lk)}</div>${pk ? pickHtml(pk, title) : ''}</figure>`).join('');
  const rkPhones = `<div class="lb-phones">${SIZES.map((sz) => `<figure class="lb-fig${sz[0] === 375 ? liked('rk-m2') : ''}">
      <figcaption class="lb-cap"><h4>${sz[0]} × ${sz[1]}</h4></figcaption>
      ${phoneHtml('m2', sz)}
      <p class="lb-meas" data-meas="m2:${sz[0]}x${sz[1]}">Mesure en cours…</p>
      ${sz[0] === 375 ? pickHtml('rk-m2', 'Classement, numéros par-dessus les cadres') : ''}
    </figure>`).join('')}</div>`;

  return `${LPR_DEFS}${LB_DEFS}
  <header class="lb-head">
    <h1>La nouvelle bannière : ce qui reste à valider</h1>
    <p>Les cadres Givre et Or retouchés, le fond Rayonnant, les effets, l’éditeur sans ornements et le classement avec les numéros sur les cadres. Ce que tu as déjà validé n’est plus remontré.</p>
  </header>

  <section class="lb-sec" aria-labelledby="lb-h1">
    <h2 id="lb-h1">Givre, Or et le fond Rayonnant</h2>
    <div class="lb-bans">${frames}</div>
  </section>

  <section class="lb-sec" aria-labelledby="lb-h2">
    <h2 id="lb-h2">Les effets, sur la nouvelle bannière</h2>
    <p class="lb-intro">Une rangée par effet, un niveau par case.</p>
    <div id="lb-fx">${effectsHtml()}</div>
  </section>

  <section class="lb-sec" aria-labelledby="lb-h3">
    <h2 id="lb-h3">L’éditeur « Ma bannière »</h2>
    <p class="lb-intro">Plus d’ornements : la rubrique devient « Fond ». Gloire et le fond Rayonnant faisaient double emploi, il ne reste que le fond Rayonnant, qui tourne lentement. Lauriers, Couronne et Ailes disparaissent (couronne et ailes restent sur les médaillons de Comte et de Duc). Au téléphone, la barre des rubriques reste collée sous l’aperçu.</p>
    <div class="lb-eds">
      <figure class="lb-fig"><figcaption class="lb-cap"><h4>Téléphone</h4><p class="lb-size">375 × 740</p></figcaption>
        <div class="lb-phone-box lb-edphone" data-w="${375 + BEZEL * 2}" data-h="${740 + BEZEL * 2}"><div class="lb-phone" style="width:${375 + BEZEL * 2}px;height:${740 + BEZEL * 2}px">
          <div class="lb-edwin" data-editor="phone"><div class="lb-ed-head"><h3>Ma bannière</h3></div><div class="lb-ed-scroll"><div class="lb-ed-in"></div></div></div>
        </div></div>
      </figure>
      <figure class="lb-fig lb-eddesk-fig"><figcaption class="lb-cap"><h4>Bureau</h4><p class="lb-size">Fenêtre de 920 px</p></figcaption>
        <div class="lb-eddesk" data-editor="desk"><div class="lb-ed-head"><h3>Ma bannière</h3></div><div class="lb-ed-in"></div></div>
      </figure>
    </div>
    ${pickHtml('ed', 'Éditeur « Ma bannière », sans ornements')}
  </section>

  <section class="lb-sec" aria-labelledby="lb-h4">
    <h2 id="lb-h4">Le classement : les numéros par-dessus les cadres</h2>
    <p class="lb-intro">Le numéro est posé sur la bannière, à cheval sur le bord gauche du cadre, à côté du médaillon de prestige sans le toucher. Le reste ne change pas : 300 × 68, 2 médailles plus grandes, mêmes marges. Chiffres mesurés dans chaque écran.</p>
    ${rkPhones}
    <div class="lb-sum" id="lb-sum" aria-live="polite"></div>
  </section>

  <div class="lb-pickbar" role="region" aria-label="Ma sélection">
    <span id="lb-tally" class="lb-tally" aria-live="polite"></span>
    <button class="lb-btn lb-btn-main" type="button" id="lb-copy">Copier ma sélection</button>
    <button class="lb-btn" type="button" id="lb-dl">Télécharger</button>
  </div>`;
}

function fitPhones() {
  for (const box of root.querySelectorAll('.lb-phone-box')) {
    const w = +box.dataset.w;
    const h = +box.dataset.h;
    const k = Math.min(1, box.parentElement.clientWidth / w);
    box.style.width = `${f1(w * k)}px`;
    box.style.height = `${f1(h * k)}px`;
    box.firstElementChild.style.transform = `scale(${k})`;
  }
}

const MEAS = {};
window.lbMeasures = MEAS;
const measText = (m) => `Marges : ${m.left} px à gauche, ${m.right} px à droite. Bannière : ${m.plateW} × ${m.plateH} px. D’une ligne à l’autre : ${m.pitch} px. Joueurs visibles en entier : ${m.full} (${m.part} entamés). Médaille : ${m.medalW} × ${m.medalH} px.`;
function summary() {
  const keys = ['m2'];
  // Aujourd'hui : chiffres relevés une fois (la bannière fine, écartée, n'est plus montrée).
  const TODAY = { 375: '<td>48 / 27,5 px</td><td>52 px</td><td>78 px</td><td>6</td><td>16,8 px</td>', 320: '<td>48 / 22,9 px</td><td>43 px</td><td>65,4 px</td><td>6</td><td>13,9 px</td>' };
  if (!SIZES.every(([w, h]) => keys.every((k) => MEAS[`${k}:${w}x${h}`]))) return;
  const rows = SIZES.map(([w, h]) => `<tr><th scope="row">${w} × ${h}</th>${TODAY[w] || '<td colspan="5"></td>'}${keys.map((k) => {
    const m = MEAS[`${k}:${w}x${h}`];
    return `<td>${m.left} / ${m.right} px</td><td>${m.plateH} px</td><td>${m.pitch} px</td><td>${m.full}</td><td>${m.medalW} px</td>`;
  }).join('')}</tr>`).join('');
  const sub = ['today', ...keys].map(() => '<th scope="col">Marges g. / d.</th><th scope="col">Bannière</th><th scope="col">Ligne</th><th scope="col">Visibles</th><th scope="col">Médaille</th>').join('');
  root.querySelector('#lb-sum').innerHTML = `<div class="lb-tablewrap"><table class="lb-table"><caption>Avant et après, au premier écran</caption>
    <thead><tr><td></td><th scope="colgroup" colspan="5">Aujourd’hui (relevé)</th>${keys.map((k) => `<th scope="colgroup" colspan="5">Retouché, numéros sur les cadres</th>`).join('')}</tr><tr><th scope="col">Écran</th>${sub}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
async function readFrame(fr) {
  const key = `${fr.dataset.mode}:${fr.dataset.size}`;
  const out = root.querySelector(`[data-meas="${key}"]`);
  try {
    const win = fr.contentWindow;
    for (let i = 0; i < 100 && !win.lbReady; i++) await new Promise((ok) => setTimeout(ok, 50));
    const m = await Promise.race([win.lbReady, new Promise((ok) => setTimeout(() => ok(win.lbMeasure?.()), 4000))]);
    if (!m) throw new Error('pas de mesure');
    MEAS[key] = m;
    if (out) out.textContent = measText(m);
    summary();
  } catch {
    if (out) out.textContent = 'Mesure impossible dans cet écran.';
  }
}

export async function mount(el) {
  const mode = new URLSearchParams(location.search).get('ecran');
  if (mode && SCREENS[mode]) return mountScreen(el, mode);
  root = el;
  await loadEffects();
  await loadMeubles();
  primeFrames();
  el.innerHTML = pageHtml();
  renderEditors();
  const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const motion = () => {
    const on = !reduce?.matches;
    liveShine(on);
    if (EFX.mod?.setMotion) EFX.mod.setMotion(el, on);
  };
  motion();
  reduce?.addEventListener?.('change', motion);
  fitPhones();
  if ('ResizeObserver' in window) new ResizeObserver(fitPhones).observe(el);
  for (const fr of el.querySelectorAll('iframe')) fr.addEventListener('load', () => readFrame(fr), { once: true });
  el.addEventListener('click', (e) => {
    onPick(e);
    if (e.target.closest('[data-editor]')) onEditor(e);
  });
  el.addEventListener('input', onNote);
  el.querySelector('#lb-copy').addEventListener('click', (e) => copyPicks(e.currentTarget));
  el.querySelector('#lb-dl').addEventListener('click', downloadPicks);
  syncTally();
}

export { bannerHtml };
export { LB_DEFS, EFX, loadEffects, primeFrames, meubleInner, ED, editorHtml, stickUnder, NOVICE };
export { RULE_TIER, tierOf, RARITY, M_ICON_OF, lbMedalSvg, hexLum, REMOVED_FIELDS, FIELDS, tinctSwatch, fieldSwatch, loadMeubles, NEW_MEUBLES };

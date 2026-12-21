// Labo, partie « Cadres et effets » : la gamme actuelle (rendue par le vrai plateHtml), puis une nouvelle gamme
// de cadres et d'effets répartie sur les cinq rangs du brief (docs/profil/BRIEF.md), des combinaisons par rang
// et l'échelle complète en vignette de classement.
//
//   mount(el)  dessine la partie dans el (charge labo-cadres.css)
//   CATALOG    [{ kind: 'frame'|'fx', id, label, tier, need, status, note }] pour la partie Obtention
//
// Les propositions réutilisent la bannière du jeu telle quelle (écu, tête, nom, trophées, médailles, niveau) :
// seuls le cadre, son calque animé et l'effet sont remplacés par ceux du labo.
//   - Cadre : un dessin statique posé une fois par hauteur (300 × 80 ou 300 × 52) dans les <defs> de la partie,
//     repris par <use> ; ce qui bouge vit dans un calque à part (.lc-live), animé en CSS (opacité, transform).
//   - Reflet lent : un calque découpé à la forme de la bande (masque), où une bande claire glisse d'un bloc.
//   - Effets : un calque SVG qui déborde du cadre de M unités (même principe que js/ui/fx.js). Aucun élément
//     ne suit le contour. Seul le cercle de runes garde une animation SMIL (startOffset), comme aujourd'hui.
import { plateHtml } from '../../js/ui/plate.js';
import { HEADS } from '../../js/heads.js';
import { PARTS, RULE } from '../../js/unlocks.js';
import { LYS } from '../../js/ui/art.js';

const INK = '#3b1a12';
const W = 300;
/** Hauteur de la boîte du cadre en cours de dessin : 80 (grand) ou 52 (fin, classement). */
let H = 80;
const f1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Rangs                                                               */
/* ------------------------------------------------------------------ */

const TIERS = [
  null,
  { name: 'Ordinaire', roman: 'I', budget: 'Libre. Une matière simple et plate, sans ornement qui dépasse, rien ne bouge.' },
  { name: 'Ouvragé', roman: 'II', budget: 'Premiers paliers. Gravures, rivets, coins, couture, boucle. Toujours immobile.' },
  { name: 'Précieux', roman: 'III', budget: 'Matière précieuse et sertie, un seul reflet lent. Les premiers effets, discrets.' },
  { name: 'Glorieux', roman: 'IV', budget: 'Des pièces débordent du cadre : cimier, pinacles, pointes. Une animation discrète.' },
  { name: 'Légendaire', roman: 'V', budget: 'Matière vivante, animation complète, silhouette qu’on reconnaît même en vignette.' },
];

/* ------------------------------------------------------------------ */
/* Catalogue (lu par la partie Obtention)                              */
/* ------------------------------------------------------------------ */

export const CATALOG = [
  // cadres
  { kind: 'frame', id: 'parchemin', label: 'Parchemin', tier: 1, need: null, status: 'retravaille', note: 'Le lys qui dépassait part : un double filet de rouille, tout plat, pour que le cadre de départ ait l’air d’un départ.' },
  { kind: 'frame', id: 'chene', label: 'Bois brut', tier: 1, need: null, status: 'retravaille', note: 'Ses coins de fer passent au Chêne ferré ; il reste une bande de bois veinée, assemblée d’onglet.' },
  { kind: 'frame', id: 'corde', label: 'Corde tressée', tier: 1, need: null, status: 'nouveau', note: 'Une corde torsadée sans ornement : un troisième choix gratuit, d’une autre matière.' },
  { kind: 'frame', id: 'cuir', label: 'Cuir clouté', tier: 2, need: 'w1', status: 'retravaille', note: 'Garde ses coins de laiton et ses clous ; gagne une double couture et une boucle, perd le médaillon du haut.' },
  { kind: 'frame', id: 'ferre', label: 'Chêne ferré', tier: 2, need: 'g5', status: 'nouveau', note: 'Le bois de départ renforcé d’équerres et de pattes de fer rivetées : on voit qu’il a été gagné.' },
  { kind: 'frame', id: 'fer', label: 'Fer battu', tier: 2, need: 'b1', status: 'retravaille', note: 'Descend au rang Ouvragé : plus de cimier ni de pointes, une bande martelée et rivetée, des coins en losange.' },
  { kind: 'frame', id: 'os', label: 'Os gravé', tier: 2, need: 'g10', status: 'nouveau', note: 'Ivoire gravé d’une tresse, croix celtiques aux coins : net et clair, encore sans brillance.' },
  { kind: 'frame', id: 'bronze', label: 'Bronze serti', tier: 3, need: 'g25', status: 'retravaille', note: 'Rosaces aux coins, rang de perles, quatre cabochons sertis et un reflet lent qui passe.' },
  { kind: 'frame', id: 'filigrane', label: 'Filigrane d’argent', tier: 3, need: 'w10', status: 'nouveau', note: 'Argent ajouré de rinceaux, rang de perles, saphirs aux coins ; un reflet lent.' },
  { kind: 'frame', id: 'email', label: 'Émail champlevé', tier: 3, need: 'tr450', status: 'nouveau', note: 'Cuivre doré creusé de cellules d’émail bleu, turquoise et rouge, médaillons aux coins ; un reflet lent.' },
  { kind: 'frame', id: 'givre', label: 'Givre', tier: 3, need: null, status: 'retire', note: 'Retiré : son givre devient l’effet « Givre des coins », qui se pose sur n’importe quel cadre.' },
  { kind: 'frame', id: 'or', label: 'Or ciselé', tier: 4, need: 'x-turn1500', status: 'retravaille', note: 'Le même or, mais il déborde : écu en cimier, lauriers, rubans aux flancs, gemme en pointe ; reflet et éclats.' },
  { kind: 'frame', id: 'vitrail', label: 'Vitrail', tier: 4, need: 'c-boss', status: 'nouveau', note: 'Verres colorés sertis de plomb, rose gothique en cimier et pinacles aux coins ; la lumière traverse les verres.' },
  { kind: 'frame', id: 'braise', label: 'Fer de forge', tier: 4, need: 'x-streak3', status: 'retravaille', note: 'L’ancien Fer de braise sans sa flamme : fer noirci aux fêlures qui rougeoient, couronne de pointes, pointes aux coins.' },
  { kind: 'frame', id: 'royal', label: 'Royal', tier: 5, need: 'tr1000', status: 'retravaille', note: 'Grande couronne, bande d’hermine, lys aux flancs : il se reconnaît de loin. Gemmes qui scintillent, reflet.' },
  { kind: 'frame', id: 'runique', label: 'Pierre runique', tier: 5, need: 'c-won', status: 'retravaille', note: 'Blocs de pierre aux coins, trilithe en cimier ; les runes gravées s’allument par vagues, de gauche à droite.' },
  { kind: 'frame', id: 'dragon', label: 'Écailles de dragon', tier: 5, need: 'c-heroic', status: 'nouveau', note: 'Écailles de jade cerclées d’or, tête cornue en cimier, ailes qui battent, griffes aux coins, regard qui brûle.' },
  // effets
  { kind: 'fx', id: 'halo', label: 'Halo d’or', tier: 3, need: null, status: 'retire', note: 'Retiré : ses deux comètes et les étoiles qui les suivent font le tour du cadre.' },
  { kind: 'fx', id: 'flammes', label: 'Flammes', tier: 4, need: null, status: 'retire', note: 'Retiré : ses langues de feu courent le long du cadre. Le feu revient par les Braises montantes et le Fer de forge.' },
  { kind: 'fx', id: 'lueur', label: 'Lueur intérieure', tier: 3, need: 'tr400', status: 'nouveau', note: 'Une lumière dorée qui respire depuis le bord intérieur du cadre. Rien ne tourne.' },
  { kind: 'fx', id: 'poussiere', label: 'Poussière d’or', tier: 3, need: 'c-fight', status: 'nouveau', note: 'De fines paillettes d’or tombent du haut du cadre et s’éteignent en route.' },
  { kind: 'fx', id: 'braises', label: 'Braises montantes', tier: 4, need: 'tr700', status: 'retravaille', note: 'Les escarbilles ne font plus le tour : elles montent du bas seulement, et le bord inférieur rougeoie.' },
  { kind: 'fx', id: 'givre', label: 'Givre des coins', tier: 4, need: 'x-crush', status: 'nouveau', note: 'Des cristaux de givre poussent dans les quatre coins, l’un après l’autre, puis fondent.' },
  { kind: 'fx', id: 'sceaux', label: 'Sceaux allumés', tier: 4, need: 'tr600', status: 'nouveau', note: 'Cinq sceaux de cire posés sur le cadre s’allument tour à tour, de gauche à droite.' },
  { kind: 'fx', id: 'brume', label: 'Brume de lande', tier: 4, need: 'b25', status: 'nouveau', note: 'Des bancs de brume glissent lentement au pied et aux flancs du cadre.' },
  { kind: 'fx', id: 'eclairs', label: 'Éclairs', tier: 5, need: 'x-turn3000', status: 'retravaille', note: 'On garde les décharges qui claquent sur le cadre, avec des fourches ; les boules qui tournaient partent, deux foudres tombent du dehors.' },
  { kind: 'fx', id: 'arcane', label: 'Cercle de runes', tier: 5, need: 'w50', status: 'retravaille', note: 'On garde le cercle de runes qui tourne, doublé d’un second en sens inverse ; des sceaux magiques aux coins, plus aucune traînée.' },
  { kind: 'fx', id: 'ailes', label: 'Ailes de gloire', tier: 5, need: 'g100', status: 'nouveau', note: 'Deux grandes ailes d’or battent lentement aux flancs : la bannière se reconnaît de loin.' },
];
const CAT = Object.fromEntries(CATALOG.map((c) => [`${c.kind}:${c.id}`, c]));

/** Rang actuel des pièces d'aujourd'hui, d'après leur palier (échelle du brief). */
const NOW_TIER = {
  frame: { parchemin: 1, chene: 1, cuir: 2, bronze: 3, givre: 3, braise: 3, fer: 4, or: 4, runique: 5, royal: 5 },
  fx: { halo: 3, flammes: 4, braises: 5, arcane: 5, eclairs: 5 },
};

/* ------------------------------------------------------------------ */
/* Matières (une fois dans la page, ids lc-)                           */
/* ------------------------------------------------------------------ */

const MATS = {
  wood: ['#b9804e', '#8a5530', '#5e3519', '#7f4d2a', '#3f220f'],
  oak: ['#d2a46c', '#a8763f', '#7a4e24', '#9a6a38', '#5a3a18'],
  leather: ['#a3442c', '#7a2a1c', '#4e160c', '#6e2416', '#3a0f08'],
  brass: ['#fbe39a', '#d6a84a', '#9b6f22', '#e2bd62', '#6e4c12'],
  irondull: ['#c7cad1', '#9a9ea7', '#6a6e77', '#8a8e97', '#4a4d54'],
  iron: ['#ffffff', '#cfd2d9', '#8c909a', '#e6e7eb', '#5f636c'],
  bone: ['#f7efdc', '#e2d4b4', '#bba985', '#ebdfc4', '#9c8a66'],
  bronze: ['#ffd8ab', '#d08a4a', '#8a4f20', '#e8a868', '#5e3210'],
  silver: ['#ffffff', '#e6e8ec', '#a9adb5', '#f3f4f6', '#7b7f88'],
  gilt: ['#fff0b8', '#e0b04a', '#a8741c', '#eccb70', '#7a5010'],
  gold: ['#fff3c0', '#e8b94a', '#b98222', '#f3d27a', '#8f6012'],
  ember: ['#62524b', '#3d302b', '#211715', '#3a2d29', '#140e0c'],
  stone: ['#8a7f93', '#625874', '#3f3653', '#584d6c', '#28223b'],
  jade: ['#cfe8b0', '#6fa86a', '#2f6b3e', '#5f9a5a', '#1d4428'],
};
const GEMS = {
  ruby: ['#ff9a86', '#c0392b', '#5e100c'],
  sapph: ['#d6e6ff', '#3a6fc4', '#13285e'],
  amet: ['#f2dcff', '#9b5ee0', '#3a1666'],
  fire: ['#fff3c0', '#ff9a2e', '#c8401c'],
  pearl: ['#ffffff', '#efe6d6', '#a8987a'],
};
const lin = (id, c) =>
  `<linearGradient id="lc-m-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="18" y2="100">${c.map((x, i) => `<stop offset="${[0, 0.22, 0.5, 0.78, 1][i]}" stop-color="${x}"/>`).join('')}</linearGradient>`;
const rad = (id, c) => `<radialGradient id="lc-g-${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`;
const PAINTS = `${Object.entries(MATS).map(([k, c]) => lin(k, c)).join('')}${Object.entries(GEMS).map(([k, c]) => rad(k, c)).join('')}
  <linearGradient id="lc-ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8432a"/><stop offset="1" stop-color="#7e2313"/></linearGradient>
  <pattern id="lc-p-rope" patternUnits="userSpaceOnUse" width="2.8" height="2.8" patternTransform="rotate(48)"><rect width="2.8" height="2.8" fill="#c9a46a"/><rect width="1.1" height="2.8" fill="#8a6634"/><rect x="1.1" width=".4" height="2.8" fill="#ecd6a6"/></pattern>
  <pattern id="lc-p-scale" patternUnits="userSpaceOnUse" width="4" height="3.2"><rect width="4" height="3.2" fill="#1f4a2c"/><path d="M0 0a2 2 0 0 0 4 0M-2 1.6a2 2 0 0 0 4 0M2 1.6a2 2 0 0 0 4 0" fill="#4f8f52" stroke="#12301b" stroke-width=".3"/><path d="M.7 .9a1.4 1.4 0 0 0 2.6 0M-1.3 2.5a1.4 1.4 0 0 0 2.6 0M2.7 2.5a1.4 1.4 0 0 0 2.6 0" fill="none" stroke="#c6e39a" stroke-opacity=".45" stroke-width=".25"/></pattern>`;

/* ------------------------------------------------------------------ */
/* Géométrie et petites pièces                                         */
/* ------------------------------------------------------------------ */

/** Sommets du rectangle aux coins coupés, rentré de i (boîte 300 × H). */
function pts(i, c = 7) {
  const k = Math.max(1, c - i * 0.4142);
  return [[i + k, i], [W - i - k, i], [W - i, i + k], [W - i, H - i - k], [W - i - k, H - i], [i + k, H - i], [i, H - i - k], [i, i + k]];
}
const oct = (i, c = 7) => `M${pts(i, c).map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`;
const paint = (m) => (m.startsWith('#') ? m : `url(#lc-m-${m})`);
const st = `stroke="${INK}" stroke-width=".9" stroke-linejoin="round"`;

/** Bande du cadre : matière, cernes d'encre ; en relief (filet de lumière, ombre intérieure) sauf flat. */
function band(mat, w, { flat = false } = {}) {
  return `<path d="${oct(0)}${oct(w)}" fill-rule="evenodd" fill="${paint(mat)}"/>${
    flat ? '' : `<path d="${oct(0.7)}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width=".55"/><path d="${oct(w - 0.6)}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".7"/>`
  }<path d="${oct(0)}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/><path d="${oct(w)}" fill="none" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/><path d="${oct(w + 0.9)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.6"/>`;
}
/** Le même motif dans les quatre coins (dessiné pour le coin haut-gauche). */
const corners = (g) => ['', 'translate(300 0) scale(-1 1)', `translate(0 ${H}) scale(1 -1)`, `translate(300 ${H}) scale(-1 -1)`].map((t) => `<g transform="${t}">${g}</g>`).join('');
/** Un dessin le long des quatre bandes : draw(x0, x1, y) pour une bande horizontale, tourné pour les côtés. */
const edges = (draw, w, inset = 16, gap = null) =>
  `${gap ? draw(inset, gap[0], w / 2) + draw(gap[1], W - inset, w / 2) : draw(inset, W - inset, w / 2)}${draw(inset, W - inset, H - w / 2)}` +
  (H - 2 * inset > 6 ? `<g transform="matrix(0 1 1 0 0 0)">${draw(inset, H - inset, w / 2)}</g><g transform="matrix(0 1 -1 0 300 0)">${draw(inset, H - inset, w / 2)}</g>` : '');
const rivet = (x, y, r = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${INK}" fill-opacity=".6"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.45)}" fill="#fff" fill-opacity=".55"/>`;
const stud = (x, y, r = 1) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="url(#lc-m-brass)" stroke="${INK}" stroke-width=".45"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.4)}" fill="#fff" fill-opacity=".7"/>`;
const gem = (x, y, r, g = 'ruby') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#lc-g-${g})" stroke="${INK}" stroke-width=".6"/><circle cx="${f1(x - r * 0.35)}" cy="${f1(y - r * 0.35)}" r="${f1(r * 0.32)}" fill="#fff" fill-opacity=".7"/>`;
const lys = (x, y, s, fill, stroke = 'none', sw = 0) =>
  `<path d="${LYS}" transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${s / 100})" fill="${fill}" stroke="${stroke}" stroke-width="${sw ? f1(sw / (s / 100)) : 0}" paint-order="stroke"/>`;
/** Points répartis sur le contour rentré de i (gapTop : intervalle de x laissé libre en haut). */
function along(i, sp, gapTop = null) {
  const P = pts(i);
  const out = [];
  for (let n = 0; n < 8; n++) {
    const [x0, y0] = P[n];
    const [x1, y1] = P[(n + 1) % 8];
    const m = Math.max(1, Math.floor(Math.hypot(x1 - x0, y1 - y0) / sp));
    for (let j = 0; j < m; j++) {
      const x = x0 + ((x1 - x0) * (j + 0.5)) / m;
      const y = y0 + ((y1 - y0) * (j + 0.5)) / m;
      if (gapTop && y < i + 0.1 && x > gapTop[0] && x < gapTop[1]) continue;
      out.push([x, y]);
    }
  }
  return out;
}
const beads = (i, gap, r, sp, fill = 'url(#lc-m-gold)', edge = '#5a3a10') =>
  `<g fill="${fill}" stroke="${edge}" stroke-width=".22">${along(i, sp, gap).map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`).join('')}</g>`;
/** Rinceau gravé (filigrane) le long d'une bande horizontale. */
function vine(x0, x1, y, dark = '#6b4510', light = '#fff6d0', amp = 1.3, step = 9) {
  let d = `M${f1(x0)} ${f1(y)}`;
  let curls = '';
  for (let x = x0, k = 0; x < x1 - step / 2; x += step, k++) {
    const s = k % 2 ? 1 : -1;
    d += `Q${f1(x + step / 2)} ${f1(y + s * amp * 2)} ${f1(x + step)} ${f1(y)}`;
    const cx = x + step / 2;
    const cy = y + s * amp * 1.05;
    curls += `M${f1(cx)} ${f1(cy)}c-1.4 ${f1(-s * 0.2)} -1.6 ${f1(-s * 1.4)} -.5 ${f1(-s * 1.5)}c.6 0 .7 ${f1(s * 0.6)} .2 ${f1(s * 0.8)}`;
  }
  return `<path d="${d}${curls}" fill="none" stroke="${dark}" stroke-opacity=".75" stroke-width=".42" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${light}" stroke-opacity=".45" stroke-width=".3" transform="translate(.25 .3)"/>`;
}
/** Onde régulière (tresse gravée) : s0 = 1 ou -1 pour deux brins en opposition. */
function wave(x0, x1, y, amp, per, s0) {
  let d = `M${f1(x0)} ${f1(y)}`;
  for (let x = x0, s = s0; x + per / 2 <= x1 + 0.01; x += per / 2, s = -s) d += `Q${f1(x + per / 4)} ${f1(y + s * amp * 2)} ${f1(x + per / 2)} ${f1(y)}`;
  return d;
}
/** Fil d'or cerné d'encre (volutes). */
const wire = (d, w = 1.7, mat = 'gold') =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f1(w + 1)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#lc-m-${mat})" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fffbe6" stroke-opacity=".55" stroke-width="${f1(w * 0.28)}" stroke-linecap="round" transform="translate(-.2 -.3)"/>`;
/** Coin orné : feuille d'acanthe sur la diagonale, deux rinceaux, une gemme. */
function cornerOrn(w, g = 'ruby', s = 1, mat = 'gold') {
  const arm = `M${f1(w + 1)} ${f1(w + 2.5)}C${f1(w + 6 * s)} ${f1(w - 0.5)} ${f1(w + 13 * s)} ${f1(w - 0.8)} ${f1(w + 18 * s)} ${f1(w + 1.6 * s)}C${f1(w + 21 * s)} ${f1(w + 3.6 * s)} ${f1(w + 19 * s)} ${f1(w + 7 * s)} ${f1(w + 16 * s)} ${f1(w + 6 * s)}C${f1(w + 14 * s)} ${f1(w + 5.2 * s)} ${f1(w + 15 * s)} ${f1(w + 3 * s)} ${f1(w + 16.6 * s)} ${f1(w + 3.6 * s)}`;
  const leaf = `M${f1(w * 0.5)} ${f1(w * 0.5)}C${f1(w + 4 * s)} ${f1(w - s)} ${f1(w + 7 * s)} ${f1(w + 3 * s)} ${f1(w + 8 * s)} ${f1(w + 8 * s)}C${f1(w + 3 * s)} ${f1(w + 7 * s)} ${f1(w - s)} ${f1(w + 4 * s)} ${f1(w * 0.5)} ${f1(w * 0.5)}Z`;
  return `${wire(arm, 1.7, mat)}<g transform="matrix(0 1 1 0 0 0)">${wire(arm, 1.7, mat)}</g><path d="${leaf}" fill="url(#lc-m-${mat})" ${st}/>${gem(w * 0.55 + 1.2, w * 0.55 + 1.2, 2.2 * s, g)}`;
}
/** Rameau de lauriers (de x0 vers x1, au-dessus de y). */
function laurel(x0, x1, y) {
  const dir = x1 > x0 ? 1 : -1;
  const leaves = Array.from({ length: 5 }, (_, k) => {
    const x = x0 + ((x1 - x0) * (k + 0.5)) / 5;
    const yy = y - Math.sin(((k + 0.5) / 5) * Math.PI) * 4;
    return `<path d="M0 0C2 -2.6 5 -2.6 7 0C5 2.6 2 2.6 0 0Z" transform="translate(${f1(x)} ${f1(yy)}) rotate(${dir > 0 ? -150 + k * 6 : -30 - k * 6})" fill="url(#lc-m-gold)" ${st}/>`;
  });
  return `<path d="M${x0} ${y}Q${f1((x0 + x1) / 2)} ${y - 7} ${x1} ${y - 2}" fill="none" stroke="#7a5010" stroke-width="1"/>${leaves.join('')}`;
}
/** Volutes en C de part et d'autre du cimier. */
function crestScrolls(y, sp) {
  const c = `M${150 - sp} ${y + 3}C${150 - sp - 6} ${y + 3} ${150 - sp - 10} ${y - 1} ${150 - sp - 9} ${y - 5}C${150 - sp - 8} ${y - 8} ${150 - sp - 4} ${y - 8} ${150 - sp - 3.6} ${y - 5.4}C${150 - sp - 3.2} ${y - 3.6} ${150 - sp - 5.4} ${y - 3} ${150 - sp - 5.6} ${y - 4.6}`;
  return `${wire(c, 1.5)}<g transform="translate(300 0) scale(-1 1)">${wire(c, 1.5)}</g>`;
}
/** Rubans de gueules aux deux flancs, à mi-hauteur. */
function ribbons() {
  const l = `<g transform="translate(0 ${H / 2 - 40})"><path d="M5 30L-4 32V48L5 50Z" fill="#5e170b" ${st}/><path d="M-4 32H-15L-10.5 40L-15 48H-4Z" fill="url(#lc-ribbon)" ${st}/><path d="M-14 33.6H-4.6M-14 46.4H-4.6" stroke="#f4d57a" stroke-width=".55"/></g>`;
  return `${l}<g transform="translate(300 0) scale(-1 1)">${l}</g>`;
}
const star4 = (s, fill = '#fffbe6') =>
  `<path d="M0 ${-s}Q${f1(s * 0.15)} ${f1(-s * 0.15)} ${s} 0Q${f1(s * 0.15)} ${f1(s * 0.15)} 0 ${s}Q${f1(-s * 0.15)} ${f1(s * 0.15)} ${-s} 0Q${f1(-s * 0.15)} ${f1(-s * 0.15)} 0 ${-s}Z" fill="${fill}"/>`;
/** Éclats posés (pas de déplacement) : [x, y, taille, retard]. */
const twinkles = (list, t = 4.4) =>
  list.map(([x, y, s, b]) => `<g transform="translate(${f1(x)} ${f1(y)})"><g class="lc-a lc-tw lc-org" style="--t:${t}s;--b:${b}s">${star4(s)}</g></g>`).join('');
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

/* ------------------------------------------------------------------ */
/* Cadres proposés                                                     */
/* ------------------------------------------------------------------ */

/** Cellules de verre du Vitrail : [d, couleur] (le dessin et le calque de lumière les partagent). */
function glassCells(w) {
  const cols = ['#24508f', '#b3282d', '#24508f', '#e0a93a', '#24508f', '#2f7a4a'];
  const out = [];
  let k = 0;
  for (let x = 13; x + 8 <= 287; x += 8, k++) {
    if (!(x + 8 > 129 && x < 171)) out.push([`M${f1(x + 0.7)} 1.1H${f1(x + 7.3)}V${f1(w - 1.1)}H${f1(x + 0.7)}Z`, cols[k % 6]]);
    out.push([`M${f1(x + 0.7)} ${f1(H - w + 1.1)}H${f1(x + 7.3)}V${f1(H - 1.1)}H${f1(x + 0.7)}Z`, cols[(k + 3) % 6]]);
  }
  k = 0;
  for (let y = 13; y + 8 <= H - 13; y += 8, k++) {
    out.push([`M1.1 ${f1(y + 0.7)}H${f1(w - 1.1)}V${f1(y + 7.3)}H1.1Z`, cols[(k + 1) % 6]]);
    out.push([`M${f1(W - w + 1.1)} ${f1(y + 0.7)}H${f1(W - 1.1)}V${f1(y + 7.3)}H${f1(W - w + 1.1)}Z`, cols[(k + 4) % 6]]);
  }
  for (const [x, y] of [[5.6, 5.6], [W - 5.6, 5.6], [5.6, H - 5.6], [W - 5.6, H - 5.6]]) out.push([`M${f1(x - 2.6)} ${f1(y)}a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0Z`, '#b3282d']);
  // rose du cimier : huit pétales
  const R = 6.6;
  const roseCols = ['#24508f', '#b3282d', '#e0a93a', '#2f7a4a'];
  for (let j = 0; j < 8; j++) {
    const a0 = (j * Math.PI) / 4;
    const a1 = ((j + 1) * Math.PI) / 4;
    out.push([`M150 -3L${f1(150 + R * Math.cos(a0))} ${f1(-3 + R * Math.sin(a0))}A${R} ${R} 0 0 1 ${f1(150 + R * Math.cos(a1))} ${f1(-3 + R * Math.sin(a1))}Z`, roseCols[j % 4]]);
  }
  return out;
}
/** Fêlures du Fer de forge (mêmes tracés pour le fer et pour la lueur). */
function forgeCracks(w) {
  const r = rng(H * 7 + 3);
  let d = '';
  const crack = (x0, y0, len, horiz) => {
    let s = horiz ? `M${f1(x0)} ${f1(y0)}` : `M${f1(y0)} ${f1(x0)}`;
    for (let t = 3; t <= len; t += 3) {
      const off = Math.min(w - 1.3, Math.max(1.3, w / 2 + (r() - 0.5) * 2.8));
      s += horiz ? `L${f1(x0 + t)} ${f1(off + (y0 > H / 2 ? H - w : 0))}` : `L${f1(off)} ${f1(x0 + t)}`;
    }
    return s;
  };
  for (let k = 0; k < 5; k++) {
    const x = 20 + k * 54 + r() * 18;
    if (Math.abs(x - 150) > 22) d += crack(x, w / 2, 14 + r() * 14, true);
    d += crack(20 + k * 54 + r() * 18, H - w / 2, 14 + r() * 14, true);
  }
  if (H >= 70) {
    d += crack(H / 2 - 12, w / 2, 20, false);
    d += crack(H / 2 - 8, w / 2, 18, false).replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, a, b) => `${f1(W - Number(a))} ${b}`);
  }
  return d;
}
/** Runes du cadre runique : [x, y de base, glyphe]. */
function runeSpots(w) {
  const y = w / 2 + 1.9;
  const at = [];
  for (let k = 0; k < 7; k++) {
    const x = 34 + k * 14.6;
    at.push([x, y], [W - x, y], [x, H - w / 2 + 1.9], [W - x, H - w / 2 + 1.9]);
  }
  if (H >= 70) for (const yy of [H / 2 - 6.5, H / 2 + 6.5]) at.push([w / 2, yy + 1.9], [W - w / 2, yy + 1.9]);
  return at.map(([x, yy], k) => [x, yy, RUNES[(k * 7) % RUNES.length]]);
}

/**
 * Cadres : w (épaisseur), lvl (classe du ruban de niveau), top / bot (place réservée au-dessus et au-dessous,
 * unités), crest (cimier au milieu du haut : le texte descend), shine (reflet lent sur la bande),
 * body() (dessin statique), live() (ce qui bouge, calque à part).
 */
const FRAMES = {
  parchemin: {
    w: 1.6, lvl: 'lvl-red', top: 14, bot: 3,
    body: () => `${band('#94502c', 1.6, { flat: true })}<path d="${oct(3.6)}" fill="none" stroke="#94502c" stroke-opacity=".75" stroke-width=".5"/>`,
  },
  chene: {
    w: 4.2, lvl: 'lvl-red', top: 14, bot: 3,
    body: () => {
      const m = f1(4.2 + (7 - 4.2 * 0.4142) / 2);
      return `${band('wood', 4.2)}<path d="${oct(1.5)}" fill="none" stroke="#2a1508" stroke-opacity=".35" stroke-width=".35" stroke-dasharray="14 3 6 4"/><path d="${oct(2.9)}" fill="none" stroke="#2a1508" stroke-opacity=".3" stroke-width=".35" stroke-dasharray="9 5 18 3"/>
        ${corners(`<path d="M3.5 3.5L${m} ${m}" stroke="#2a1508" stroke-opacity=".6" stroke-width=".55"/>`)}`;
    },
  },
  corde: {
    w: 3.4, lvl: 'lvl-red', top: 14, bot: 3,
    body: () => `<path d="${oct(0)}${oct(3.4)}" fill-rule="evenodd" fill="url(#lc-p-rope)"/><path d="${oct(0.6)}" fill="none" stroke="#3a2410" stroke-opacity=".3" stroke-width="1"/><path d="${oct(2.8)}" fill="none" stroke="#3a2410" stroke-opacity=".3" stroke-width="1"/>
      <path d="${oct(0)}" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/><path d="${oct(3.4)}" fill="none" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/><path d="${oct(4.3)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.6"/>`,
  },
  cuir: {
    w: 4.8, lvl: 'lvl-red', top: 14, bot: 7,
    body: () => {
      let studs = '';
      for (let x = 36; x <= 264; x += 19) studs += stud(x, 2.4, 1.05) + (Math.abs(x - 150) > 14 ? stud(x, H - 2.4, 1.05) : '');
      for (const y of H >= 70 ? [H / 2 - 16, H / 2, H / 2 + 16] : [H / 2]) studs += stud(2.4, y, 1.05) + stud(W - 2.4, y, 1.05);
      const cap = `<path d="M0 7L7 0H19L0 19Z" fill="url(#lc-m-brass)" ${st}/><path d="M2.6 8.4L8.4 2.6H15.6L2.6 15.6Z" fill="none" stroke="#6e4c12" stroke-width=".5"/>${stud(6.6, 6.6, 1.5)}`;
      const y = f1(H - 4.6);
      const buckle = `<rect x="141.5" y="${y}" width="17" height="9.2" rx="1.4" fill="none" stroke="${INK}" stroke-width="2.6"/><rect x="141.5" y="${y}" width="17" height="9.2" rx="1.4" fill="none" stroke="url(#lc-m-brass)" stroke-width="1.4"/>
        <path d="M150 ${y}V${f1(H + 2.4)}" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><path d="M150 ${y}V${f1(H + 2.4)}" stroke="#e2bd62" stroke-width=".8" stroke-linecap="round"/>`;
      return `${band('leather', 4.8)}<g fill="none" stroke="#f1d9b0" stroke-opacity=".8" stroke-width=".45" stroke-dasharray="1.8 1.3"><path d="${oct(1.25)}"/><path d="${oct(3.55)}"/></g>${studs}${corners(cap)}${buckle}`;
    },
  },
  ferre: {
    w: 5, lvl: 'lvl-red', top: 14, bot: 3,
    body: () => {
      const L = Math.min(26, H / 2 - 5);
      const strap = (x, y0) => `<path d="M${x - 3} ${f1(y0)}H${x + 3}V${f1(y0 + 6.6)}H${x - 3}Z" fill="url(#lc-m-irondull)" ${st}/>${rivet(x, y0 + 3.3, 1)}`;
      return `${band('oak', 5)}<path d="${oct(1.7)}" fill="none" stroke="#3a2410" stroke-opacity=".3" stroke-width=".35" stroke-dasharray="16 3 7 4"/><path d="${oct(3.3)}" fill="none" stroke="#3a2410" stroke-opacity=".28" stroke-width=".35" stroke-dasharray="10 4 20 3"/>
        ${corners(`<path d="M0 7L7 0H26V5.6H9.4L5.6 9.4V${L}H0Z" fill="url(#lc-m-irondull)" ${st}/>${rivet(18, 2.8, 1.05)}${rivet(2.8, L - 7, 1.05)}${rivet(5.4, 5.4, 1)}`)}
        ${[88, 212].map((x) => strap(x, -0.8) + strap(x, H - 5.8)).join('')}${H >= 70 ? `<path d="M-0.8 ${H / 2 - 3}H5.8V${H / 2 + 3}H-0.8Z M294.2 ${H / 2 - 3}H300.8V${H / 2 + 3}H294.2Z" fill="url(#lc-m-irondull)" ${st}/>${rivet(2.5, H / 2, 1)}${rivet(297.5, H / 2, 1)}` : ''}`;
    },
  },
  fer: {
    w: 4.6, lvl: 'lc-lvl-iron', top: 14, bot: 3,
    body: () => {
      const r = rng(41);
      let dents = '';
      for (let k = 0; k < 44; k++) {
        const x = 16 + r() * 268;
        const y = k % 2 ? 1.3 + r() * 2 : H - 1.3 - r() * 2;
        dents += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx=".95" ry=".45" fill="#000" fill-opacity=".16"/><ellipse cx="${f1(x - 0.3)}" cy="${f1(y - 0.35)}" rx=".6" ry=".22" fill="#fff" fill-opacity=".22"/>`;
      }
      let rv = '';
      for (let x = 22; x <= 278; x += 16) rv += rivet(x, 2.3, 0.85) + rivet(x, H - 2.3, 0.85);
      for (let y = 18; y <= H - 18; y += 11) rv += rivet(2.3, y, 0.85) + rivet(W - 2.3, y, 0.85);
      return `${band('irondull', 4.6)}${dents}${rv}${corners(`<path d="M7.5 1L14 7.5L7.5 14L1 7.5Z" fill="url(#lc-m-iron)" ${st}/>${rivet(7.5, 7.5, 1.2)}`)}`;
    },
  },
  os: {
    w: 5.2, lvl: 'lvl-red', top: 14, bot: 3,
    body: () => {
      const plait = (x0, x1, y) => {
        const dots = [];
        for (let x = x0 + 2; x + 2 <= x1; x += 4) dots.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r=".38"/>`);
        return `<path d="${wave(x0, x1, y, 0.9, 8, 1)}${wave(x0, x1, y, 0.9, 8, -1)}" fill="none" stroke="#6d5a3a" stroke-opacity=".85" stroke-width=".5"/><g fill="#6d5a3a" fill-opacity=".55">${dots.join('')}</g>`;
      };
      const roundel = `<circle cx="6.4" cy="6.4" r="4.6" fill="url(#lc-m-bone)" ${st}/><circle cx="6.4" cy="6.4" r="2.8" fill="none" stroke="#6d5a3a" stroke-width=".5"/><path d="M6.4 3.2V9.6M3.2 6.4H9.6" stroke="#6d5a3a" stroke-width=".5"/>`;
      return `${band('bone', 5.2)}${edges(plait, 5.2, 15)}${corners(roundel)}`;
    },
  },
  bronze: {
    w: 5, lvl: 'lvl-gold', shine: true, top: 14, bot: 5,
    body: () => {
      const rose = `<g transform="translate(5.6 5.6)">${Array.from({ length: 8 }, (_, k) => `<ellipse cx="0" cy="-3.2" rx="1.6" ry="2.8" transform="rotate(${k * 45})" fill="url(#lc-m-bronze)" ${st}/>`).join('')}<circle r="2" fill="url(#lc-m-gold)" ${st}/></g>`;
      const cab = (x, y, g) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="3.3" fill="url(#lc-m-gold)" ${st}/>${gem(x, y, 2.2, g)}`;
      return `${band('bronze', 5)}<path d="${oct(6.2)}" fill="none" stroke="#d08a4a" stroke-width=".6"/>${beads(7, null, 0.55, 3.1, 'url(#lc-m-bronze)', '#5e3210')}${corners(rose)}
        ${cab(150, 2.5, 'ruby')}${cab(150, H - 2.5, 'ruby')}${cab(2.5, H / 2, 'sapph')}${cab(297.5, H / 2, 'sapph')}`;
    },
  },
  filigrane: {
    w: 5, lvl: 'lc-lvl-silver', shine: true, top: 14, bot: 5,
    body: () => `${band('silver', 5)}${edges((a, b, y) => vine(a, b, y, '#4f5662', '#ffffff'), 5, 17)}${beads(6.4, null, 0.62, 3.2, 'url(#lc-g-pearl)', '#7b7f88')}${corners(cornerOrn(5, 'sapph', 0.95, 'silver'))}${gem(150, 2.5, 1.7, 'sapph')}${gem(150, H - 2.5, 1.7, 'sapph')}`,
  },
  email: {
    w: 6.4, lvl: 'lvl-gold', shine: true, top: 14, bot: 4,
    body: () => {
      const cols = ['#1d3f8f', '#2a8c9a', '#1d3f8f', '#a8261c'];
      const cells = (x0, x1, y) => {
        let out = '';
        for (let x = x0, k = 0; x + 9 <= x1 + 0.01; x += 9, k++)
          out += `<rect x="${f1(x + 0.55)}" y="${f1(y - 1.8)}" width="7.9" height="3.6" rx=".6" fill="${cols[k % 4]}" stroke="#5a3a10" stroke-width=".3"/><path d="M${f1(x + 1.4)} ${f1(y - 1.2)}H${f1(x + 7.6)}" stroke="#fff" stroke-opacity=".28" stroke-width=".4"/><circle cx="${f1(x + 4.5)}" cy="${f1(y)}" r=".7" fill="#f3d27a" stroke="#7a5010" stroke-width=".2"/>`;
        return out;
      };
      const medal = `<circle cx="6.6" cy="6.6" r="6.2" fill="url(#lc-m-gilt)" ${st}/><circle cx="6.6" cy="6.6" r="4.6" fill="#a8261c" stroke="#5a3a10" stroke-width=".3"/><circle cx="6.6" cy="6.6" r="3.2" fill="#1d3f8f" stroke="#5a3a10" stroke-width=".3"/><g transform="translate(6.6 6.6)">${star4(2.4, '#f3d27a')}</g>`;
      return `${band('gilt', 6.4)}${edges(cells, 6.4, 18)}${corners(medal)}`;
    },
  },
  or: {
    w: 5, lvl: 'lvl-gold', shine: true, crest: true, top: 18, bot: 9,
    body: () => `${ribbons()}${band('gold', 5)}${edges((a, b, y) => vine(a, b, y), 5, 18, [126, 174])}<path d="${oct(6.4)}" fill="none" stroke="#7e2313" stroke-width=".9"/>${beads(7.6, [128, 172], 0.55, 3.1)}
      ${corners(cornerOrn(5))}${laurel(138, 112, 2)}${laurel(162, 188, 2)}${crestScrolls(1.4, 11)}
      <path d="M140 -9H160V2C160 9 155 12.5 150 14.5C145 12.5 140 9 140 2Z" fill="url(#lc-m-gold)" ${st}/>
      <path d="M142.6 -6.4H157.4V2C157.4 7.4 153.6 10 150 11.6C146.4 10 142.6 7.4 142.6 2Z" fill="#7e2313"/>${lys(150, 1.6, 10.5, '#f4d57a', INK, 0.5)}
      <g transform="translate(0 ${H - 100})">${wire('M136 99C140 104 145 104 147 100M164 99C160 104 155 104 153 100', 1.2)}<path d="M150 93.5L156.5 100L150 106.5L143.5 100Z" fill="url(#lc-m-gold)" ${st}/>${gem(150, 100, 2.4)}</g>`,
    live: () => twinkles([[150, -9.4, 3.4, 0], [4.4, 4.4, 2.8, -1.5], [295.6, H - 4.4, 2.8, -2.9], [150, H, 3, -3.6]]),
  },
  vitrail: {
    w: 6.4, lvl: 'lvl-violet', top: 23, bot: 4,
    body: () => {
      const cells = glassCells(6.4).map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join('');
      const pin = `<path d="M.8 4V-2L4.4 -9.5L8 -2V4Z" fill="#2a292e" ${st}/><circle cx="4.4" cy="-10.2" r=".95" fill="#e0a93a" stroke="${INK}" stroke-width=".4"/>`;
      return `<path d="${oct(0)}${oct(6.4)}" fill-rule="evenodd" fill="#2a292e"/>
        <path d="M131 3V-2C131 -8 139 -13 150 -17C161 -13 169 -8 169 -2V3Z" fill="#2a292e" ${st}/>
        <g stroke="#17161a" stroke-width=".7" stroke-linejoin="round">${cells}</g>
        <path d="${oct(1.8)}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".8"/>
        <circle cx="150" cy="-3" r="6.6" fill="none" stroke="#2a292e" stroke-width="1.3"/><circle cx="150" cy="-3" r="1.8" fill="#e0a93a" stroke="#17161a" stroke-width=".6"/>
        <path d="M150 -17V-22.5M147.4 -20H152.6" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M150 -17V-22.5M147.4 -20H152.6" stroke="#6a6973" stroke-width="1" stroke-linecap="round"/>
        ${pin}<g transform="translate(300 0) scale(-1 1)">${pin}</g>
        <path d="${oct(0)}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/><path d="${oct(6.4)}" fill="none" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/><path d="${oct(7.3)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.6"/>`;
    },
    // la lumière passe : deux moitiés des verres s'éclairent en alternance (calque d'une seule couleur, opacité)
    live: () => `<use href="#lc-vga-${H}" class="lc-a lc-glass" style="--t:6s;--b:0s" fill="#fff6d2"/><use href="#lc-vgb-${H}" class="lc-a lc-glass" style="--t:6s;--b:-3s" fill="#fff6d2"/>`,
  },
  braise: {
    w: 5.4, lvl: 'lvl-red', top: 19, bot: 10,
    body: () => {
      const d = forgeCracks(5.4);
      return `${band('ember', 5.4)}<path d="${d}" fill="none" stroke="#0e0706" stroke-width="1.3" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#7a2a10" stroke-width=".7" stroke-linejoin="round"/>
        ${corners(`<path d="M2 2L-8 -8L-1 4ZM2 2L-8 -8L4 -1Z" fill="url(#lc-m-ember)" ${st}/>`)}
        <path d="M135 3L133.5 -5L140 -1L150 -14L160 -1L166.5 -5L165 3Z" fill="url(#lc-m-ember)" ${st}/><path d="M150 -6.5L153 -2L150 2.5L147 -2Z" fill="url(#lc-g-fire)" ${st}/>
        <path d="M144.5 ${H}L150 ${H + 7}L155.5 ${H}Z" fill="url(#lc-m-ember)" ${st}/>`;
    },
    live: () => {
      const d = forgeCracks(5.4);
      return `<g class="lc-a lc-pulse" style="--t:2.6s"><path d="${d}" fill="none" stroke="#ff7a1e" stroke-width="1" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffe0a0" stroke-width=".35" stroke-linejoin="round"/><circle cx="150" cy="-2" r="4.6" fill="#ff8a2a" fill-opacity=".4"/></g>`;
    },
  },
  royal: {
    w: 8.6, lvl: 'lvl-gold', shine: true, crest: true, top: 29, bot: 9,
    body: () => {
      const erm = along(7, 7.4, [132, 168]).map(([x, y]) => `<path d="M0 -1.4L.6 .2L1.3 1.4L0 .9L-1.3 1.4L-.6 .2Z" transform="translate(${f1(x)} ${f1(y)})"/>`).join('');
      const side = (x, rot) => `<g transform="translate(${x} ${H / 2}) rotate(${rot})">${lys(0, -4, 12, 'url(#lc-m-gold)', INK, 0.7)}</g>`;
      return `${side(-1, -90)}${side(301, 90)}${band('gold', 5.4)}${edges((a, b, y) => vine(a, b, y), 5.4, 20, [118, 182])}
        <path d="${oct(5.4)}${oct(8.6)}" fill-rule="evenodd" fill="#f8f2e4"/><g fill="#1d120e">${erm}</g><path d="${oct(8.6)}" fill="none" stroke="${INK}" stroke-width=".8"/><path d="${oct(9.3)}" fill="none" stroke="url(#lc-m-gold)" stroke-width=".7"/>
        ${corners(cornerOrn(5.4, 'ruby', 1.3))}${[60, 96, 204, 240].map((x) => gem(x, 2.7, 1.4) + gem(x, H - 2.7, 1.4)).join('')}
        ${laurel(136, 104, 3)}${laurel(164, 196, 3)}${crestScrolls(2, 13)}
        <path d="M139.5 -.5H160.5V5C160.5 11.5 155.5 15 150 17C144.5 15 139.5 11.5 139.5 5Z" fill="url(#lc-m-gold)" ${st}/>
        <path d="M142 2H158V5C158 10 154.5 12.8 150 14.3C145.5 12.8 142 10 142 5Z" fill="#7e2313"/>${lys(150, 7.4, 9.5, '#f4d57a', INK, 0.5)}
        <path d="M136.5 -3.5L133 -20L142 -12L150 -25.5L158 -12L167 -20L163.5 -3.5Z" fill="url(#lc-m-gold)" ${st}/><path d="M136 -4.5H164V-.5H136Z" fill="url(#lc-m-gold)" ${st}/>
        ${gem(150, -2.5, 1.5)}${gem(143, -2.5, 1.05, 'sapph')}${gem(157, -2.5, 1.05, 'sapph')}${gem(150, -12.5, 1.9)}
        <circle cx="133" cy="-20.9" r="1.5" fill="url(#lc-g-pearl)" ${st}/><circle cx="150" cy="-26.5" r="1.7" fill="url(#lc-g-pearl)" ${st}/><circle cx="167" cy="-20.9" r="1.5" fill="url(#lc-g-pearl)" ${st}/>
        <g transform="translate(0 ${H - 100})">${wire('M134 99.5C139 105.5 145 105 147.5 100.5M166 99.5C161 105.5 155 105 152.5 100.5', 1.3)}<path d="M150 92.5L157.5 100L150 107.5L142.5 100Z" fill="url(#lc-m-gold)" ${st}/>${gem(150, 100, 2.8)}</g>`;
    },
    live: () => `<circle cx="150" cy="-12.5" r="5.4" fill="#ff8a7a" fill-opacity=".45" class="lc-a lc-pulse" style="--t:1.9s"/>${twinkles([[150, -26.5, 3.6, 0], [5, 5, 3, -1.2], [295, 5, 3, -2.3], [150, H, 3.2, -3.1], [5, H - 5, 2.6, -0.6]], 3.8)}`,
  },
  runique: {
    w: 7, lvl: 'lvl-violet', top: 23, bot: 6,
    body: () => {
      const r = rng(H + 5);
      let chisel = '';
      for (let k = 0; k < 34; k++) {
        const x = 12 + r() * 276;
        const y = k % 2 ? 1.2 + r() * 4.6 : H - 1.2 - r() * 4.6;
        chisel += `M${f1(x)} ${f1(y)}l${f1(0.8 + r() * 1.4)} ${f1((r() - 0.5) * 1.2)}`;
      }
      const carved = runeSpots(7).map(([x, y, g]) => `<text x="${f1(x)}" y="${f1(y)}">${g}</text>`).join('');
      const block = `<path d="M-3.5 -3L11.5 -4.2L12.8 9.6L9.2 13L-4 11.2Z" fill="url(#lc-m-stone)" ${st}/><circle cx="4.6" cy="4.4" r="2.6" fill="none" stroke="#1c1626" stroke-opacity=".6" stroke-width=".6"/><path d="M4.6 2.2V6.6" stroke="#1c1626" stroke-opacity=".6" stroke-width=".6"/>`;
      return `${band('stone', 7)}<path d="${chisel}" stroke="#1c1626" stroke-opacity=".35" stroke-width=".4" stroke-linecap="round"/>
        <g fill="#1c1626" fill-opacity=".72" font-family="serif" font-size="5.4" text-anchor="middle">${carved}</g>
        ${corners(block)}
        <path d="M136.5 4V-11.5H142.5V4Z M157.5 4V-11.5H163.5V4Z" fill="url(#lc-m-stone)" ${st}/><path d="M133 -11H167L166 -17H134Z" fill="url(#lc-m-stone)" ${st}/>
        <text x="150" y="-12" fill="#1c1626" fill-opacity=".72" font-family="serif" font-size="5.4" text-anchor="middle">ᛟ</text>`;
    },
    // les runes s'allument par vagues, de gauche à droite (quatre bandes verticales)
    live: () => {
      const groups = [[], [], [], []];
      for (const [x, y, g] of runeSpots(7)) groups[Math.min(3, Math.floor(x / 75))].push(`<text x="${f1(x)}" y="${f1(y)}">${g}</text>`);
      groups[1].push('<text x="150" y="-12">ᛟ</text>');
      groups[2].push('<text x="150" y="-12">ᛟ</text>');
      return groups.map((g, k) => `<g class="lc-a lc-rune" style="--t:4.4s;--b:${f1(k * 0.55)}s" fill="#f4ecff" stroke="#a874ff" stroke-opacity=".75" stroke-width="1.1" paint-order="stroke" stroke-linejoin="round" font-family="serif" font-size="5.4" text-anchor="middle">${g.join('')}</g>`).join('');
    },
  },
  dragon: {
    w: 6.4, lvl: 'lc-lvl-jade', shine: true, top: 25, bot: 9,
    body: () => {
      let spines = '';
      for (const [a, b] of [[22, 122], [178, 278]]) for (let x = a; x + 5 <= b; x += 10) spines += `M${x} 0L${x + 2.5} -3.4L${x + 5} 0Z`;
      const claw = `<circle cx="7" cy="7" r="4.2" fill="url(#lc-m-jade)" ${st}/><path d="M7.5 3.5C4.5 .5 1.5 -2.5 -2.5 -4.5C-.5 -1.5 1.5 1.5 3.5 5.5Z M3.5 7.5C.5 4.5 -2.5 1.5 -4.5 -2.5C-1.5 -.5 1.5 1.5 5.5 3.5Z M5.5 5.5C2.5 2.5 -1.5 -1.5 -6 -6.5C-2 -4.5 2 -1 7.5 6Z" fill="url(#lc-m-gold)" ${st}/>`;
      const horn = 'M144 -6C139 -9 135.5 -15 136.5 -22.5C138.5 -16.5 142 -13 147 -11Z';
      const frill = 'M141.6 -3L134.6 -1.4L141 1.6Z';
      return `<path d="${spines}" fill="url(#lc-m-gold)" stroke="${INK}" stroke-width=".55" stroke-linejoin="round"/>
        <path d="${oct(0)}${oct(6.4)}" fill-rule="evenodd" fill="url(#lc-p-scale)"/>
        <path d="${oct(0.8)}" fill="none" stroke="url(#lc-m-gold)" stroke-width="1.2"/><path d="${oct(5.7)}" fill="none" stroke="url(#lc-m-gold)" stroke-width="1"/>
        <path d="${oct(0)}" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/><path d="${oct(6.4)}" fill="none" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/><path d="${oct(7.3)}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.6"/>
        <g transform="translate(0 ${H}) scale(1 -1)">${claw}</g><g transform="translate(300 ${H}) scale(-1 -1)">${claw}</g>
        <path d="${horn}" fill="url(#lc-m-gold)" ${st}/><path d="${horn}" transform="translate(300 0) scale(-1 1)" fill="url(#lc-m-gold)" ${st}/>
        <path d="${frill}" fill="url(#lc-m-gold)" ${st}/><path d="${frill}" transform="translate(300 0) scale(-1 1)" fill="url(#lc-m-gold)" ${st}/>
        <path d="M141.5 3C140 -3 143 -9.5 150 -10.5C157 -9.5 160 -3 158.5 3L155 6.5H145Z" fill="url(#lc-m-jade)" ${st}/>
        <path d="M146 -8.4L150 -9.6L154 -8.4M147 1.4H153" fill="none" stroke="#1d4428" stroke-width=".5"/>
        <path d="M143.5 -5.6Q146.5 -7.6 149 -5M156.5 -5.6Q153.5 -7.6 151 -5" fill="none" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/>
        <path d="M144.5 -4.2L148.6 -3.4L145.6 -2Z M155.5 -4.2L151.4 -3.4L154.4 -2Z" fill="#2a0f08"/>
        <circle cx="148" cy="3.6" r=".6" fill="${INK}"/><circle cx="152" cy="3.6" r=".6" fill="${INK}"/>`;
    },
    live: () => {
      const wing = `<rect x="-24" y="-24" width="48" height="48" fill="none"/><path d="M0 0C-3 -7 -9 -12 -17 -14C-15.5 -10.5 -16 -8.5 -18.5 -6.5C-15.5 -6 -14.5 -4.5 -14.8 -2.2C-11.5 -3 -9.5 -2 -8.5 .5C-6 -1 -3 -1 0 0Z" fill="url(#lc-m-jade)" ${st}/><path d="M0 0L-17 -14M0 0L-18.5 -6.5M0 0L-14.8 -2.2" fill="none" stroke="#e8b94a" stroke-width=".6"/>`;
      const flap = `<g class="lc-a lc-flap lc-org" style="--t:2.4s;--r0:6deg;--r1:-7deg">${wing}</g>`;
      return `<g transform="translate(10 1)">${flap}</g><g transform="translate(290 1) scale(-1 1)">${flap}</g>
        <g class="lc-a lc-pulse" style="--t:1.7s"><circle cx="146.4" cy="-3.2" r="2.6" fill="#ffb02e" fill-opacity=".38"/><circle cx="153.6" cy="-3.2" r="2.6" fill="#ffb02e" fill-opacity=".38"/><path d="M144.5 -4.2L148.6 -3.4L145.6 -2Z M155.5 -4.2L151.4 -3.4L154.4 -2Z" fill="#ffd23a"/></g>`;
    },
  },
};

/* ------------------------------------------------------------------ */
/* Effets proposés (calque qui déborde du cadre de M unités)           */
/* ------------------------------------------------------------------ */

/** Points posés au hasard sur le contour rentré de i : [x, y, normale x, normale y]. */
function spots(n, i, r) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = (k + r() * 0.8) / n;
    let u = t * 2 * (W + H);
    if (u < W) out.push([u, i, 0, -1]);
    else if ((u -= W) < H) out.push([W - i, u, 1, 0]);
    else if ((u -= H) < W) out.push([W - u, H - i, 0, 1]);
    else out.push([i, H - (u - W), -1, 0]);
  }
  return out;
}
/** Décharge le long d'un bord (côté où il reste de la place), avec une fourche qui part vers l'extérieur. */
function discharge(x, y, nx, ny, r) {
  let ux = -ny;
  let uy = nx;
  const n = 8;
  const ahead = ux > 0 ? W - x : ux < 0 ? x : uy > 0 ? H - y : y;
  const back = (ux ? W : H) - ahead;
  if (back > ahead) {
    ux = -ux;
    uy = -uy;
  }
  const step = Math.min(4 + r() * 3, (Math.max(ahead, back) - 4) / n);
  let d = `M${f1(x)} ${f1(y)}`;
  let fork = '';
  for (let i = 1; i <= n; i++) {
    const o = i === n ? 0 : (r() - 0.3) * 9;
    const px = x + ux * step * i + nx * o;
    const py = y + uy * step * i + ny * o;
    d += `L${f1(px)} ${f1(py)}`;
    if (i === 3) {
      let fx = px;
      let fy = py;
      fork = `M${f1(px)} ${f1(py)}`;
      for (let j = 0; j < 3; j++) {
        const out = 2.5 + r() * 3;
        fx += ux * step * 0.7 + nx * out;
        fy += uy * step * 0.7 + ny * out;
        fork += `L${f1(fx + (r() - 0.5) * 2)} ${f1(fy + (r() - 0.5) * 2)}`;
      }
    }
  }
  return d + fork;
}
/** Foudre qui tombe du dehors sur le cadre, de (x0, y0) à (x1, y1), avec une fourche. */
function strike(x0, y0, x1, y1, r) {
  let d = `M${f1(x0)} ${f1(y0)}`;
  let fork = '';
  const n = 7;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t + (i < n ? (r() - 0.5) * 8 : 0);
    const y = y0 + (y1 - y0) * t;
    d += `L${f1(x)} ${f1(y)}`;
    if (i === 3) fork = `M${f1(x)} ${f1(y)}L${f1(x + 5 + r() * 3)} ${f1(y + (y1 - y0) / 7)}L${f1(x + 8 + r() * 4)} ${f1(y + (y1 - y0) / 4)}`;
  }
  return d + fork;
}
const bolt = (d, cls, t, b, keep = false) =>
  `<g class="lc-a ${cls}${keep ? ' lc-keep' : ''}" style="--t:${t}s;--b:${b}s"><path d="${d}" fill="none" stroke="#8fc2ff" stroke-width="4.6" stroke-opacity=".3" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f2f8ff" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"/></g>`;
/** Cristal de givre pour le coin haut-gauche (coin à l'origine) ; s : échelle. */
function frost(s) {
  const dend = (x, y, deg, L) => {
    const a = (deg * Math.PI) / 180;
    const ex = x + L * Math.cos(a);
    const ey = y + L * Math.sin(a);
    let d = `M${f1(x)} ${f1(y)}L${f1(ex)} ${f1(ey)}`;
    for (const [t, l] of [[0.3, 0.3], [0.55, 0.24], [0.78, 0.15]]) {
      const bx = x + L * t * Math.cos(a);
      const by = y + L * t * Math.sin(a);
      for (const sgn of [-1, 1]) {
        const b = a + sgn * 0.96;
        d += `M${f1(bx)} ${f1(by)}l${f1(L * l * Math.cos(b))} ${f1(L * l * Math.sin(b))}`;
      }
    }
    return d;
  };
  const flake = (x, y, r) => [0, 60, 120].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return `M${f1(x - r * Math.cos(a))} ${f1(y - r * Math.sin(a))}L${f1(x + r * Math.cos(a))} ${f1(y + r * Math.sin(a))}`;
  }).join('');
  const d = dend(2, 2.6, 2, 30 * s) + dend(2.6, 2, 88, 20 * s) + dend(2.4, 2.4, 42, 17 * s) + flake(17 * s, 9 * s, 2.6 * s) + flake(8 * s, 16 * s, 2 * s);
  return `<path d="M0 0H${f1(20 * s)}Q${f1(7 * s)} ${f1(6 * s)} 0 ${f1(17 * s)}Z" fill="#e6f5ff" fill-opacity=".3"/><path d="${d}" fill="none" stroke="#4f86b5" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f4fbff" stroke-width=".6" stroke-linecap="round"/>`;
}
/** Bord de sceau de cire (bosselé). */
function waxBlob(r) {
  const n = 14;
  return `M${Array.from({ length: n * 2 }, (_, k) => {
    const a = (k * Math.PI) / n;
    const rr = r * (k % 2 ? 0.9 : 1.04);
    return `${f1(rr * Math.cos(a))} ${f1(rr * Math.sin(a))}`;
  }).join('L')}Z`;
}
/** Anneau de runes qui tourne autour du cadre (contour rentré de i, parcouru deux fois : la boucle est sans couture). */
let ringN = 0;
function runeRing(i, size, dur, rev, fill, op) {
  const P = pts(i);
  const seq = [...P, ...P, P[0]];
  let L = 0;
  for (let k = 0; k < 8; k++) L += Math.hypot(P[(k + 1) % 8][0] - P[k][0], P[(k + 1) % 8][1] - P[k][1]);
  const n = Math.round(L / (size * 1.5));
  const r = rng(n * 13 + size * 10);
  const txt = Array.from({ length: n }, () => RUNES[Math.floor(r() * RUNES.length)]).join('');
  const id = `lc-rr-${++ringN}`;
  return `<path id="${id}" d="M${seq.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}" fill="none"/><text class="lc-a lc-breathe" style="--t:${f1(dur / 4)}s;--lo:.5" font-family="serif" font-size="${size}" fill="${fill}" fill-opacity="${op}" stroke="#2a1046" stroke-opacity=".8" stroke-width="1.1" paint-order="stroke" stroke-linejoin="round"><textPath href="#${id}" textLength="${f1(L)}" lengthAdjust="spacing">${txt}<animate attributeName="startOffset" values="${rev ? `${f1(L)};0` : `0;${f1(L)}`}" dur="${dur}s" repeatCount="indefinite"/></textPath></text>`;
}
/** Sceau magique (cercle et hexagramme) centré à l'origine. */
const sigil = (r) => {
  const tri = (rot) => `M${[0, 1, 2].map((k) => {
    const a = ((rot + k * 120 - 90) * Math.PI) / 180;
    return `${f1(r * 0.86 * Math.cos(a))} ${f1(r * 0.86 * Math.sin(a))}`;
  }).join('L')}Z`;
  return `<circle r="${r}" fill="#2a1046" fill-opacity=".35" stroke="#c9a2ff" stroke-width=".6"/><path d="${tri(0)}${tri(60)}" fill="none" stroke="#e6d4ff" stroke-width=".5"/><circle r="${f1(r * 0.22)}" fill="#f4ecff"/>`;
};

/**
 * Effets : tier, m (débord du calque, unités), bot (place réservée sous la bannière), wide (déborde fort sur les
 * flancs : la scène s'élargit), host (cadre sur lequel on le montre), draw(w) (w : épaisseur du cadre porteur).
 */
const FX = {
  lueur: {
    m: 8, bot: 5, host: 'bronze',
    draw: (w) => `<g class="lc-a lc-breathe" style="--t:4.8s;--lo:.3" fill="none" stroke-linejoin="round">
      <path d="${oct(-2.4)}" stroke="#ffcf6a" stroke-width="5" stroke-opacity=".14"/><path d="${oct(-0.6)}" stroke="#ffd98a" stroke-width="2.2" stroke-opacity=".3"/>
      <path d="${oct(w + 1.5)}" stroke="#ffe6a0" stroke-width="3" stroke-opacity=".3"/><path d="${oct(w + 0.5)}" stroke="#fff4cf" stroke-width=".8" stroke-opacity=".85"/></g>`,
  },
  poussiere: {
    m: 6, bot: 0, host: 'email',
    draw: () => {
      const r = rng(11);
      let out = '';
      for (let k = 0; k < 16; k++) {
        const x = 10 + r() * 280;
        const y = -1 + r() * 4;
        const dur = 4 + r() * 3.5;
        const s = 0.45 + r() * 0.6;
        out += `<g class="lc-a lc-fall" style="--t:${f1(dur)}s;--b:${f1(-r() * dur)}s;--x:${f1((r() - 0.5) * 8)}px;--y:${f1(16 + r() * H * 0.55)}px"><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s * 2.4)}" fill="#ffd36b" fill-opacity=".22"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s)}" fill="#ffeab0"/></g>`;
      }
      return out;
    },
  },
  braises: {
    m: 8, bot: 6, host: 'braise',
    draw: () => {
      const r = rng(9);
      let out = `<g class="lc-a lc-breathe" style="--t:2.6s;--lo:.45" stroke-linecap="round"><path d="M10 ${H}H290" stroke="#ff5a1a" stroke-width="7" stroke-opacity=".16"/><path d="M14 ${f1(H - 0.5)}H286" stroke="#ffa04a" stroke-width="2.2" stroke-opacity=".45"/></g>`;
      for (let k = 0; k < 14; k++) {
        const x = 12 + r() * 276;
        const y = H + 1 + r() * 2;
        const life = 2.2 + r() * 2;
        const s = 0.7 + r() * 0.8;
        const col = r() > 0.55 ? '#ffd27a' : '#ff8a2a';
        out += `<g class="lc-a lc-rise" style="--t:${f1(life)}s;--b:${f1(-r() * life)}s;--x:${f1((r() - 0.5) * 12)}px;--y:${-f1(16 + r() * H * 0.4)}px"><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s * 2.6)}" fill="${col}" fill-opacity=".2"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s)}" fill="${col}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(s * 0.45)}" fill="#fff6d8"/></g>`;
      }
      return out;
    },
  },
  givre: {
    m: 10, bot: 4, host: 'filigrane',
    draw: () => {
      const s = H >= 70 ? 1 : 0.75;
      const T = ['', 'translate(300 0) scale(-1 1)', `translate(300 ${H}) scale(-1 -1)`, `translate(0 ${H}) scale(1 -1)`];
      return `<path d="${oct(-0.5)}" fill="none" stroke="#bfe3ff" stroke-width="3" stroke-opacity=".3" class="lc-a lc-breathe" style="--t:5s;--lo:.4"/>` +
        T.map((t, k) => `<g transform="${t}"><g class="lc-a lc-frost lc-org" style="--t:8s;--b:${-f1(8 - k * 2)}s">${frost(s)}</g></g>`).join('');
    },
  },
  sceaux: {
    m: 10, bot: 7, host: 'or',
    draw: () => {
      const r = H >= 70 ? 4.6 : 3.8;
      const at = [[-0.5, H / 2], [60, H], [150, H + 0.5], [240, H], [300.5, H / 2]];
      return at.map(([x, y], k) => `<g transform="translate(${f1(x)} ${f1(y)})"><path d="${waxBlob(r)}" fill="#8e1f14" stroke="${INK}" stroke-width=".6"/><circle r="${f1(r * 0.62)}" fill="none" stroke="#c4503a" stroke-width=".6"/>${star4(r * 0.42, '#d9a441')}
        <g class="lc-a lc-seal" style="--t:6s;--b:${f1(k * 1.1)}s"><circle r="${f1(r * 2.3)}" fill="#ffcf6a" fill-opacity=".16"/><circle r="${f1(r * 1.4)}" fill="#ffd98a" fill-opacity=".3"/>${star4(r * 0.6, '#fff3c8')}</g></g>`).join('');
    },
  },
  brume: {
    m: 14, bot: 8, host: 'vitrail',
    draw: () => {
      const bank = (cx, cy, rx, ry, t, x0, x1) => `<g class="lc-a lc-drift" style="--t:${t}s;--x0:${x0}px;--x1:${x1}px" fill="#f3ede2">${[[1, 1.2, 0.07], [0.75, 0.95, 0.1], [0.5, 0.7, 0.14]].map(([a, b, o]) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx * a)}" ry="${f1(ry * b)}" fill-opacity="${o}"/>`).join('')}</g>`;
      return bank(80, H + 1, 78, 6.5, 13, -12, 14) + bank(225, H + 2, 84, 7, 17, 12, -12) + bank(-2, H * 0.55, 10, H * 0.32, 9, -3, 4) + bank(302, H * 0.45, 10, H * 0.3, 11, 3, -4);
    },
  },
  eclairs: {
    m: 14, bot: 10, host: 'dragon',
    draw: () => {
      const r = rng(17);
      let out = `<path d="${oct(0.5)}" fill="none" stroke="#7fbaff" stroke-width="9" stroke-opacity=".3" stroke-linejoin="round" class="lc-a lc-flash" style="--t:3.1s"/>`;
      spots(10, 0, r).forEach(([x, y, nx, ny], k) => (out += bolt(discharge(x, y, nx, ny, r), 'lc-bolt', f1(2.2 + r() * 2.2), f1(-r() * 3), k < 3)));
      out += bolt(strike(76, -13, 96, 0.5, r), 'lc-strike', 5.6, -1.2);
      out += bolt(strike(238, H + 13, 222, H - 0.5, r), 'lc-strike', 5.6, -4);
      return out;
    },
  },
  arcane: {
    m: 18, bot: 16, host: 'runique',
    // Seulement les deux anneaux de runes : plus de sceaux ronds qui tournent aux coins (Romain : rien de rond qui tourne).
    draw: () => runeRing(-10.5, 6.2, 22, false, '#e6d4ff', 0.9) + runeRing(-4.6, 4.2, 16, true, '#bfe3ff', 0.75),
  },
  ailes: {
    m: 36, bot: 8, wide: true, host: 'royal',
    draw: () => {
      const s = H >= 70 ? 1 : 0.78;
      const feather = (L, a, w) => `<g transform="rotate(${a})"><path d="M0 0C${f1(-L * 0.3)} ${-w} ${f1(-L * 0.78)} ${f1(-w * 0.9)} ${-L} 0C${f1(-L * 0.78)} ${f1(w * 0.7)} ${f1(-L * 0.3)} ${f1(w * 0.8)} 0 0Z" fill="url(#lc-m-gold)" stroke="${INK}" stroke-width=".55"/><path d="M-2 0H${f1(-L * 0.9)}" stroke="#8f6012" stroke-width=".35"/></g>`;
      const wing = `<rect x="-40" y="-40" width="80" height="80" fill="none"/>${[[20, 64, 2.6], [26, 50, 2.9], [31, 36, 3.1], [33, 22, 3.2], [30, 8, 3], [24, -6, 2.6]].map(([L, a, w]) => feather(L, a, w)).join('')}
        <path d="M3 3C-3 -6 -10 -12 -19 -14C-16 -9 -16 -5 -18 -1C-11 0 -4 2 3 6Z" fill="#fbf4e4" stroke="${INK}" stroke-width=".6"/><path d="M-4 -4C-8 -6 -11 -8 -14 -11M-5 0C-9 -1 -12 -2 -15 -4" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width=".5"/>`;
      const flap = `<g class="lc-a lc-flap lc-org" style="--t:3.2s;--r0:9deg;--r1:-7deg">${wing}</g>`;
      return `<g transform="translate(1 ${f1(H * 0.52)}) scale(${s})">${flap}</g><g transform="translate(299 ${f1(H * 0.52)}) scale(${-s} ${s})">${flap}</g>`;
    },
  },
};

/* ------------------------------------------------------------------ */
/* Bannière : celle du jeu, avec le cadre et l'effet du labo           */
/* ------------------------------------------------------------------ */

const state = { head: 'chevalier', name: 'Aldebert', motion: true, size: 'both' };
const BASE_LOOK = { v: 1, shape: 'classique', field: 'plein', t1: 'azur', t2: 'or', charge: 'de', ct: 'or', frame: 'parchemin', decor: 'aucun', crown: 'aucun', fx: 'aucun', medals: ['w1', 'c-boss', 'tr1000'] };
const player = () => ({ name: state.name.trim() || 'Aldebert', head: state.head, trophies: 1240, games: 140, wins: 64 });
/** Les têtes du jeu sont en chemin relatif à la racine : la page du labo est deux dossiers plus bas. */
const fixSrc = (html) => html.replaceAll('src="img/', 'src="../../img/');

const maskCache = new Map();
function shineHtml(id, w) {
  const key = `${id}:${H}`;
  if (!maskCache.has(key)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${H}" preserveAspectRatio="none"><path d="${oct(0)}${oct(w)}" fill-rule="evenodd"/></svg>`;
    maskCache.set(key, `url('data:image/svg+xml,${encodeURIComponent(svg)}')`);
  }
  const m = maskCache.get(key);
  return `<span class="lc-shine" style="-webkit-mask-image:${m};mask-image:${m}" aria-hidden="true"><i></i></span>`;
}
function fxLayer(id, w) {
  const X = FX[id];
  const M = X.m;
  return `<svg class="plate-fx lc-fx lc-fx-${id}" viewBox="${-M} ${-M} ${W + 2 * M} ${H + 2 * M}" preserveAspectRatio="none" style="--fxm:${M}" aria-hidden="true">${X.draw(w)}</svg>`;
}
/** Bannière proposée : cadre frameId, effet fxId (ou null) ; size 'big' | 'slim' ; mini : vignette d'éditeur. */
function plate(frameId, fxId, size, mini = false) {
  const slim = size === 'slim';
  H = slim ? 52 : 80;
  const F = FRAMES[frameId];
  const X = fxId ? FX[fxId] : null;
  const look = { ...BASE_LOOK, medals: mini ? [] : BASE_LOOK.medals };
  let html = plateHtml(player(), look, { slim, mini, fx: false, cls: `lc-plate${mini ? ' plate-mini lc-mini' : ''}${F.crest ? ' lc-crest' : ''}` });
  const top = Math.max(F.top, 16);
  const bot = Math.max(F.bot, X?.bot ?? 0);
  H = slim ? 52 : 80; // plateHtml a sa propre hauteur ; la nôtre est remise par sûreté
  const frame = `<svg class="plate-frame" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true"><use href="#lc-fb-${frameId}-${H}"/></svg>`;
  const extra = `${F.shine ? shineHtml(frameId, F.w) : ''}${F.live ? `<svg class="lc-live" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true">${F.live()}</svg>` : ''}${X ? fxLayer(fxId, F.w) : ''}`;
  html = html
    .replace('fr-parchemin lvl-red', `lc-fr-${frameId} ${F.lvl}`)
    .replace(/--bw:[^;]+;--ot:[^;]+;--ob:[^;"]+/, `--bw:${f1(F.w / 3)}cqw;--ot:${top};--ob:${bot}`)
    .replace(/<svg class="plate-frame"[^>]*>[\s\S]*?<\/svg>/, frame)
    .replace(/<\/div>\s*$/, `${extra}</div>`);
  return fixSrc(html);
}
/** Bannière d'aujourd'hui, rendue par le jeu. */
const nowPlate = (look, size) => fixSrc(plateHtml(player(), { ...BASE_LOOK, ...look }, { slim: size === 'slim' }));

/** Dessins statiques des cadres, une fois par hauteur, et les deux moitiés des verres du Vitrail. */
function defsHtml() {
  let g = '';
  for (const h of [80, 52]) {
    H = h;
    for (const [id, F] of Object.entries(FRAMES)) g += `<g id="lc-fb-${id}-${h}">${F.body()}</g>`;
    const cells = glassCells(6.4);
    g += `<g id="lc-vga-${h}">${cells.filter((_, k) => k % 2 === 0).map(([d]) => `<path d="${d}"/>`).join('')}</g>`;
    g += `<g id="lc-vgb-${h}">${cells.filter((_, k) => k % 2 === 1).map(([d]) => `<path d="${d}"/>`).join('')}</g>`;
  }
  return `<svg class="lc-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${PAINTS}${g}</defs></svg>`;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const STATUS = { garde: 'Gardé', retravaille: 'Retravaillé', nouveau: 'Nouveau', retire: 'Retiré' };
const needLabel = (need) => (need ? RULE[need]?.label ?? need : 'Libre');
const nowNeed = (kind, id) => {
  const p = PARTS[kind]?.find((x) => x.id === id);
  return p ? needLabel(p.need) : null;
};
const seal = (t) => `<span class="lc-seal lc-seal-${t}" title="Rang ${TIERS[t].name}">${TIERS[t].roman}</span>`;
const sizes = (draw) => `<div class="lc-v lc-v-big">${draw('big')}</div><div class="lc-v lc-v-slim">${draw('slim')}</div>`;
const tierHead = (t, extra = '') => `<header class="lc-tier-h">${seal(t)}<h4>${TIERS[t].name}</h4>${extra}<p>${TIERS[t].budget}</p></header>`;

function propCard(c) {
  const isFx = c.kind === 'fx';
  const X = isFx ? FX[c.id] : null;
  const was = nowNeed(c.kind, c.id);
  const draw = (size) => (isFx ? plate(X.host, c.id, size) : plate(c.id, null, size));
  const mini = isFx
    ? `<div class="lc-thumbrow"><div class="lc-thumb${X.wide ? ' lc-thumb-wide' : ''}">${plate(X.host, c.id, 'big', true)}</div><small>Vignette d’éditeur</small></div>`
    : '';
  return `<article class="lc-card">
    <div class="lc-stage${X?.wide ? ' lc-wide' : ''}">${sizes(draw)}${mini}</div>
    <div class="lc-meta">
      <h5 class="lc-name">${esc(c.label)}<span class="lc-st lc-st-${c.status}">${STATUS[c.status]}</span></h5>
      <p class="lc-need">Débloqué par : <b>${esc(needLabel(c.need))}</b>${was ? `<br>Aujourd’hui : ${esc(was)}` : ''}${isFx ? `<br>Montré sur : ${esc(CAT[`frame:${X.host}`].label)}` : ''}</p>
      <p class="lc-note">${esc(c.note)}</p>
    </div>
  </article>`;
}
function nowCard(kind, part) {
  const draw = (size) => nowPlate(kind === 'frame' ? { frame: part.id } : { fx: part.id }, size);
  return `<article class="lc-card">
    <div class="lc-stage${kind === 'fx' ? ' lc-wide' : ''}">${sizes(draw)}</div>
    <div class="lc-meta"><h5 class="lc-name">${esc(part.label)}</h5><p class="lc-need">Aujourd’hui : <b>${esc(needLabel(part.need))}</b></p></div>
  </article>`;
}

function constatHtml() {
  const group = (kind) => {
    const parts = PARTS[kind].filter((p) => p.id !== 'aucun');
    return [1, 2, 3, 4, 5].map((t) => {
      const list = parts.filter((p) => NOW_TIER[kind][p.id] === t);
      if (!list.length) return '';
      return `<section class="lc-tier">${tierHead(t)}<div class="lc-grid">${list.map((p) => nowCard(kind, p)).join('')}</div></section>`;
    }).join('');
  };
  return `<h3 id="lc-now">Aujourd’hui : dix cadres</h3>
    <p class="lc-lead">Rendus par le jeu tel qu’il est en ligne, et rangés selon leur palier actuel. Bronze, Givre, Or et Royal partagent la même bande à reflet et les mêmes coins à rinceaux ; Or et Royal ne diffèrent presque que par la couronne. Côté effets, Halo, Arcanes et Éclairs font tous tourner deux boules lumineuses autour du cadre, et Flammes y fait courir ses langues de feu.</p>
    <h4 class="lc-sub">Cadres</h4>${group('frame')}
    <p class="lc-lead">Les cinq effets d’aujourd’hui ne sont plus montrés ici : tous font tourner des boules ou des flammes autour du cadre, et c’est justement ce qui part.</p>`;
}
function gone(kind) {
  const list = CATALOG.filter((c) => c.kind === kind && c.status === 'retire');
  return list.length ? `<div class="lc-gone"><h4>Retirés</h4><ul>${list.map((c) => `<li><b>${esc(c.label)}</b> : ${esc(c.note.replace(/^Retiré : /, ''))}</li>`).join('')}</ul></div>` : '';
}
function framesHtml() {
  const live = CATALOG.filter((c) => c.kind === 'frame' && c.status !== 'retire');
  return `<h3 id="lc-frames">Les cadres proposés : ${live.length}, sur cinq rangs</h3>
    <p class="lc-lead">Chaque rang change de matière et gagne une chose que le rang d’en dessous n’a pas : des ornements au rang II, une matière sertie et un reflet au III, des pièces qui débordent au IV, une silhouette animée au V.</p>
    ${[1, 2, 3, 4, 5].map((t) => `<section class="lc-tier">${tierHead(t)}<div class="lc-grid">${live.filter((c) => c.tier === t).map(propCard).join('')}</div></section>`).join('')}
    ${gone('frame')}`;
}
function effectsHtml() {
  const live = CATALOG.filter((c) => c.kind === 'fx' && c.status !== 'retire');
  return `<h3 id="lc-fx">Les effets proposés : ${live.length}, à partir du rang III</h3>
    <p class="lc-lead">Plus rien ne fait le tour du cadre. Les effets restent là où ils naissent : la lueur au bord, la poussière en haut, les braises en bas, le givre dans les coins. Les éclairs et le cercle de runes sont gardés et retravaillés.</p>
    ${[3, 4, 5].map((t) => `<section class="lc-tier">${tierHead(t)}<div class="lc-grid">${live.filter((c) => c.tier === t).map(propCard).join('')}</div></section>`).join('')}
    ${gone('fx')}`;
}
const COMBOS = [
  [1, ['parchemin', null], ['corde', null]],
  [2, ['cuir', null], ['os', null]],
  [3, ['bronze', 'lueur'], ['email', 'poussiere']],
  [4, ['braise', 'braises'], ['vitrail', 'givre']],
  [5, ['runique', 'arcane'], ['dragon', 'eclairs']],
];
const LADDER = [['parchemin', null], ['fer', null], ['filigrane', 'lueur'], ['or', 'sceaux'], ['royal', 'ailes']];
function combosHtml() {
  const side = (title, [fr, fx]) => {
    const cf = CAT[`frame:${fr}`];
    const cx = fx ? CAT[`fx:${fx}`] : null;
    return `<article class="lc-card"><div class="lc-stage${cx && FX[fx].wide ? ' lc-wide' : ''}">${sizes((size) => plate(fr, fx, size))}</div>
      <div class="lc-meta"><h5 class="lc-name">${title}</h5><p class="lc-need"><b>${esc(cf.label)}</b> (${esc(needLabel(cf.need))})${cx ? `<br>+ <b>${esc(cx.label)}</b> (${esc(needLabel(cx.need))})` : '<br>Sans effet à ce rang'}</p></div></article>`;
  };
  return `<h3 id="lc-combos">Cadre et effet, rang par rang</h3>
    <p class="lc-lead">D’abord l’échelle entière en bannière fine, à la taille du classement : chaque marche doit se voir d’un coup d’œil. Puis, pour chaque rang, la combinaison la plus facile à obtenir face à la plus dure.</p>
    <div class="lc-ladder">${LADDER.map(([fr, fx], k) => `<div class="lc-rung"><p class="lc-rung-l">${seal(k + 1)}<span>${TIERS[k + 1].name}</span><small>${esc(CAT[`frame:${fr}`].label)}${fx ? ` et ${esc(CAT[`fx:${fx}`].label)}` : ''}</small></p><div class="lc-stage${fx && FX[fx].wide ? ' lc-wide' : ''}">${plate(fr, fx, 'slim')}</div></div>`).join('')}</div>
    ${COMBOS.map(([t, a, b]) => `<section class="lc-tier">${tierHead(t)}<div class="lc-duo">${side('Le plus facile du rang', a)}${side('Le plus dur du rang', b)}</div></section>`).join('')}`;
}

let root = null;
let body = null;
function applyMotion() {
  if (!root) return;
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('lc-still', !state.motion);
  // SMIL (cercle de runes proposé, effets d'aujourd'hui) : figé avec le reste
  for (const svg of root.querySelectorAll('svg.lc-fx-arcane, svg[data-fx]')) {
    if (!state.motion || reduce) {
      svg.pauseAnimations?.();
      if (reduce) svg.setCurrentTime?.(1.5);
    } else svg.unpauseAnimations?.();
  }
}
function render() {
  ringN = 0;
  body.innerHTML = `${constatHtml()}${framesHtml()}${effectsHtml()}${combosHtml()}`;
  applyMotion();
}
function setSize(size) {
  state.size = size;
  root.classList.toggle('lc-size-big', size === 'big');
  root.classList.toggle('lc-size-slim', size === 'slim');
  for (const b of root.querySelectorAll('[data-lc-size]')) b.setAttribute('aria-pressed', String(b.dataset.lcSize === size));
}

export function mount(el) {
  if (!document.querySelector('link[data-lc-css]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = new URL('./labo-cadres.css', import.meta.url).href;
    l.dataset.lcCss = '';
    document.head.append(l);
  }
  const heads = HEADS.map((h) => `<option value="${h.id}"${h.id === state.head ? ' selected' : ''}>${esc(h.label)}</option>`).join('');
  el.innerHTML = `<div class="lc" id="lc-root">${defsHtml()}
    <h2>Cadres et effets</h2>
    <p class="lc-lead">Aujourd’hui, dix cadres et cinq effets, dont beaucoup se ressemblent d’un rang à l’autre. Voici la gamme en ligne, puis une nouvelle gamme de ${CATALOG.filter((c) => c.kind === 'frame' && c.status !== 'retire').length} cadres et ${CATALOG.filter((c) => c.kind === 'fx' && c.status !== 'retire').length} effets répartis sur cinq rangs, et ce que donnent cadre et effet ensemble.</p>
    <div class="lc-bar" role="group" aria-label="Réglages de l’aperçu">
      <label class="lc-field" for="lc-head"><span>Tête</span><select id="lc-head">${heads}</select></label>
      <label class="lc-field" for="lc-name"><span>Nom affiché</span><input id="lc-name" type="text" maxlength="14" autocomplete="off" spellcheck="false" value="${esc(state.name)}"></label>
      <button class="lc-toggle" type="button" id="lc-motion" aria-pressed="true">Mouvement : oui</button>
      <div class="lc-seg" role="group" aria-label="Taille des bannières">
        <button type="button" data-lc-size="both" aria-pressed="true">Grand et fin</button><button type="button" data-lc-size="big" aria-pressed="false">Grand</button><button type="button" data-lc-size="slim" aria-pressed="false">Fin</button>
      </div>
    </div>
    <nav class="lc-toc" aria-label="Dans cette partie"><a href="#lc-now">Aujourd’hui</a><a href="#lc-frames">Cadres proposés</a><a href="#lc-fx">Effets proposés</a><a href="#lc-combos">Combinaisons</a></nav>
    <div id="lc-body"></div></div>`;
  root = el.querySelector('#lc-root');
  body = el.querySelector('#lc-body');
  render();
  let t = 0;
  root.querySelector('#lc-head').addEventListener('change', (e) => {
    state.head = e.target.value;
    render();
  });
  root.querySelector('#lc-name').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      state.name = e.target.value;
      render();
    }, 250);
  });
  root.querySelector('#lc-motion').addEventListener('click', (e) => {
    state.motion = !state.motion;
    e.currentTarget.setAttribute('aria-pressed', String(state.motion));
    e.currentTarget.textContent = `Mouvement : ${state.motion ? 'oui' : 'non'}`;
    applyMotion();
  });
  root.querySelector('.lc-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lc-size]');
    if (b) setSize(b.dataset.lcSize);
  });
}

/* ------------------------------------------------------------------ */
/* Pour les autres parties du labo (classement, profil, éditeur)       */
/* ------------------------------------------------------------------ */

/** Effets proposés : aucun ne fait tourner quoi que ce soit autour du cadre. */
export const FX_LIST = CATALOG.filter((c) => c.kind === 'fx' && c.status !== 'retire');
/** Calque d'un effet proposé, à poser dans une bannière du jeu (300 × 80, ou 300 × 52 en fin). */
export function fxOverlay(id, slim = false) {
  if (!FX[id]) return '';
  H = slim ? 52 : 80;
  return fxLayer(id, FRAMES.parchemin.w);
}
/** Vignette d'éditeur d'un effet proposé. */
export const fxThumb = (id) => plate('parchemin', id, 'big', true);

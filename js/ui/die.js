// Dé dessiné en CSS : une boîte, une grille 3 × 3, des pastilles. Ni image, ni SVG.
//
//   dieHtml(value, { color, mark, size, cls, attrs, tag, key })
//     value  1–6 ; 0 ou null : face vierge
//     color  index de COLOR_NAMES (0 noir, 1 gris, 2 blanc, 3 violet, 4 jaune, 5 vert) : dé teinté
//            ou matière ('obsidian', 'marble', 'amber' : dés à pouvoir de l'app, dice-styles.js dieLook)
//            (dé à pouvoir, couleur d'un vrai dé) ; absent / null : dé ivoire
//     mark   id de pouvoir : son emblème en filigrane sur toute la face (les points restent par-dessus) ;
//            vrai : petit anneau dans le coin haut droit
//     size   taille CSS (« 56px », « 12vmin »…) posée en --die ; sinon héritée du parent (css : --die)
//     cls    classes en plus (« is-selected », « is-bad »…)
//     attrs  attributs en plus, chaîne brute (data-act, aria-*…), à échapper par l'appelant
//     tag    'span' (défaut) ou 'button' (alors type="button")
//     key    data-key pour morph.js (garder le même nœud d'un rendu à l'autre)
//
//   setFace(el, value)   change la face d'un dé déjà affiché (animation des faces pendant un lancer)
//   showFace(el, value)  ne change que les pastilles dessinées (data-v garde la vraie face)
//   PIPS                 cases occupées (0–8, lecture de gauche à droite, haut en bas) par face
//   DIE_COLORS           couleurs des dés (mêmes indices que COLOR_NAMES), aussi en CSS (--die-0…5)
//
// Le CSS est dans css/app.css (.die) : rayon 18 % de la taille, ivoire #f4efe6, pastilles presque noires,
// une ombre douce. Les classes c-0…c-5 teintent le dé et passent les pastilles en contraste.

import { powerIcon } from './power-icons.js';

/** Cases de la grille 3 × 3 occupées par les pastilles de chaque face. */
export const PIPS = {
  0: [],
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** Couleurs des dés (COLOR_NAMES) : aplats, identité des joueurs et des dés à pouvoir. */
export const DIE_COLORS = ['#2b2328', '#9d9ba1', '#fbfaf6', '#7d4fc0', '#f2c41b', '#35a56e'];

/** Matières des dés à pouvoir (dés de l'app) : classes .m-obsidian, .m-marble, .m-amber (css/app.css). */
export const MATERIALS = ['obsidian', 'marble', 'amber'];
/** Classe d'aspect : indice de couleur -> « c-N », matière -> « m-… », sinon rien (ivoire). */
export function lookClass(look) {
  if (Number.isInteger(look) && look >= 0 && look < DIE_COLORS.length) return ` c-${look}`;
  return MATERIALS.includes(look) ? ` m-${look}` : '';
}

const pipsHtml = (v) => (PIPS[v] ?? []).map((k) => `<i style="grid-area:${1 + ((k / 3) | 0)}/${1 + (k % 3)}"></i>`).join('');

export function dieHtml(value, { color = null, mark = null, size = null, cls = '', attrs = '', tag = 'span', key = null } = {}) {
  const v = Number(value) || 0;
  const tint = lookClass(color);
  const style = size ? ` style="--die:${size}"` : '';
  const k = key == null ? '' : ` data-key="${key}"`;
  const t = tag === 'button' ? 'button' : 'span';
  const type = t === 'button' ? ' type="button"' : '';
  const logo = typeof mark === 'string' && mark ? ` data-mark="${mark}"` : '';
  const ring = mark && !logo ? ' has-mark' : '';
  // dé à pouvoir : l'emblème en grand sur toute la face, en filigrane (incrusté), les points par-dessus
  const inlay = logo ? `<span class="die-logo" aria-hidden="true">${powerIcon(mark)}</span>` : '';
  return `<${t}${type} class="die${tint}${ring}${logo ? ' has-logo' : ''}${cls ? ` ${cls}` : ''}" data-v="${v}"${logo}${k}${style}${attrs ? ` ${attrs}` : ''}>${inlay}<span class="pips" aria-hidden="true">${pipsHtml(v)}</span></${t}>`;
}

/** Dessine une face sans toucher data-v (faces qui défilent pendant un lancer). */
export function showFace(el, value) {
  const pips = el?.querySelector('.pips');
  if (pips) pips.innerHTML = pipsHtml(Number(value) || 0);
}

/** Change la face d'un dé affiché (sans recréer le nœud). */
export function setFace(el, value) {
  const v = Number(value) || 0;
  const pips = el?.querySelector('.pips');
  if (!pips) return;
  el.dataset.v = String(v);
  pips.innerHTML = pipsHtml(v);
}

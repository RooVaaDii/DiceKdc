// Icônes : quelques tracés SVG en ligne (grille 24, trait 1,75, couleur du texte). Rien d'autre.
// Touches de taverne : chope (Table), couronne (Classement), grimoire roulé (Règles), bannière (premier joueur).
//
//   icon(name, cls = '')  -> '<svg class="icon …">…</svg>' (aria-hidden ; mettre le libellé sur le bouton)
//   ICONS                 noms disponibles
//
// Ajouter une icône : un tracé de plus dans PATHS, mêmes conventions (24 × 24, traits, pas de remplissage).

// Icônes : silhouettes pleines façon gravure gothique (grille 24, couleur du texte) pour les icônes de
// l'app (onglets, menu, retour…), traits épais pour les pictos utilitaires (plus, coche, chevron…).
//
//   icon(name, cls = '')  -> '<svg class="icon …">…</svg>' (aria-hidden ; mettre le libellé sur le bouton)
//   ICONS                 noms disponibles
//   shapes                petits constructeurs de tracés (cercle, rectangle, losange…), partagés avec power-icons.js
//
// Ajouter une icône : FILLED (liste de tracés, evenodd creuse les jours ; les pleins qui se chevauchent
// vont dans des tracés séparés) ou STROKED (traits, pas de remplissage).

const f = (n) => Math.round(n * 100) / 100;
const circ = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
const ell = (cx, cy, rx, ry) => `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`;
const rect = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
const lozenge = (cx, cy, rx, ry) => poly([[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]]);
const turn = (cx, cy, a) => {
  const t = (a * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return ([x, y]) => [cx + x * c - y * s, cy + x * s + y * c];
};
/** Rectangle w × h centré en (cx, cy), tourné de a degrés. */
const rrect = (cx, cy, w, h, a) => poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(turn(cx, cy, a)));
/** Lame à deux pointes (longueur l, largeur w), tournée de a degrés. */
const blade = (cx, cy, l, w, a) => poly([[-l / 2, 0], [-l / 2 + w, -w / 2], [l / 2 - w, -w / 2], [l / 2, 0], [l / 2 - w, w / 2], [-l / 2 + w, w / 2]].map(turn(cx, cy, a)));
/** Étoile à n branches (rayons r1 / r2). */
function star(cx, cy, r1, r2, n = 4, rot = -90) {
  const pts = [];
  for (let k = 0; k < n * 2; k++) {
    const a = ((rot + (k * 180) / n) * Math.PI) / 180;
    const r = k % 2 ? r2 : r1;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return poly(pts);
}
export const shapes = { f, circ, ell, rect, poly, lozenge, rrect, blade, star };

const bar = (y) => poly([[2.5, y], [4.6, y - 1.35], [19.4, y - 1.35], [21.5, y], [19.4, y + 1.35], [4.6, y + 1.35]]);
const bust = (cx, cy, k) => [circ(cx, cy - 4.6 * k, 3.5 * k), `M${f(cx - 7.6 * k)} ${f(cy + 7.4 * k)}c${f(0.4 * k)}-${f(4.6 * k)} ${f(3.4 * k)}-${f(7.2 * k)} ${f(7.6 * k)}-${f(7.2 * k)}s${f(7.2 * k)} ${f(2.6 * k)} ${f(7.6 * k)} ${f(7.2 * k)}z`];

const FILLED = {
  menu: [[bar(6)], [bar(12)], [bar(18)]],
  close: [[blade(12, 12, 21, 3.2, 45)], [blade(12, 12, 21, 3.2, -45)]],
  undo: [['M9.5 2.5 2.5 9l7 6.5v-4.2h4.8a3.7 3.7 0 0 1 0 7.4H11v3.3h3.3a7 7 0 0 0 0-14H9.5z']],
  dice: [['M6.2 3h11.6A3.2 3.2 0 0 1 21 6.2v11.6a3.2 3.2 0 0 1-3.2 3.2H6.2A3.2 3.2 0 0 1 3 17.8V6.2A3.2 3.2 0 0 1 6.2 3z' + circ(7.9, 7.9, 1.65) + circ(12, 12, 1.65) + circ(16.1, 16.1, 1.65)]],
  table: [
    ['M4.6 9h10.8v10.6c0 1.1-.9 1.9-1.9 1.9H6.5c-1 0-1.9-.8-1.9-1.9z' + rect(7.2, 11.4, 1.3, 7.8) + rect(11.5, 11.4, 1.3, 7.8)],
    ['M4.4 8.2C3.5 6 4.8 3.9 7 4c.6-1.3 1.8-2 3.2-1.8 1.1-.8 3-.6 3.8.7 1.9-.1 3 1.8 1.8 5.3z'],
    ['M15.4 10.4h2.4a2.7 2.7 0 0 1 2.7 2.7v3.2a2.7 2.7 0 0 1-2.7 2.7h-2.4v-2.2h2.4a.6.6 0 0 0 .6-.6v-3a.6.6 0 0 0-.6-.6h-2.4z'],
  ],
  crown: [
    ['M2.8 8.6l4.9 3.8L12 5l4.3 7.4 4.9-3.8-1.9 9.4H4.7z' + lozenge(12, 13.6, 1.4, 1.9) + circ(7.6, 14.6, 0.95) + circ(16.4, 14.6, 0.95)],
    [rect(4.7, 19.2, 14.6, 2.3)],
    [circ(2.8, 7, 1.5), circ(12, 3.1, 1.6), circ(21.2, 7, 1.5)],
  ],
  book: [
    [rect(5.6, 5.6, 12.8, 12.8) + rect(8, 9.2, 8, 1.3) + rect(8, 12, 8, 1.3) + rect(8, 14.8, 5.4, 1.3)],
    ['M4.4 2.6h14.2a2.4 2.4 0 0 1 0 4.8H4.4a2.4 2.4 0 0 1 0-4.8z' + circ(4.4, 5, 0.95)],
    ['M5.4 16.6h14.2a2.4 2.4 0 0 1 0 4.8H5.4a2.4 2.4 0 0 1 0-4.8z' + circ(19.6, 19, 0.95)],
  ],
  star: [
    [rect(4.6, 4, 2, 18.5)],
    [lozenge(5.6, 2.6, 1.7, 2.1)],
    ['M6.6 4.6h14l-3.4 4.7 3.4 4.7h-14z' + lozenge(11.6, 9.3, 1.7, 2.3)],
  ],
  trophy: [
    ['M5.6 2.8h12.8v3.6c0 3.9-2.7 6.9-6.4 7.5-3.7-.6-6.4-3.6-6.4-7.5z' + lozenge(12, 7.2, 1.5, 2.2)],
    ['M5.6 4.2H2.4v1.9c0 2.6 1.6 4.7 4.2 5.3l.6-1.9c-1.6-.5-2.6-1.8-2.6-3.4v-.1h1z'],
    ['M18.4 4.2h3.2v1.9c0 2.6-1.6 4.7-4.2 5.3l-.6-1.9c1.6-.5 2.6-1.8 2.6-3.4v-.1h-1z'],
    [rect(10.9, 13.4, 2.2, 3.8), lozenge(12, 15.2, 2, 1.1)],
    ['M6.8 21.4c0-2.4 2.3-4.2 5.2-4.2s5.2 1.8 5.2 4.2z'],
  ],
  bot: [
    [circ(12, 12, 6.6) + circ(12, 12, 2.6)],
    Array.from({ length: 8 }, (_, k) => rrect(12 + 7.4 * Math.cos((k * Math.PI) / 4), 12 + 7.4 * Math.sin((k * Math.PI) / 4), 3.4, 3.6, k * 45 + 90)),
  ],
  user: [bust(12, 12, 1)],
  people: [bust(8.6, 12.6, 0.86), [circ(16.6, 6.6, 2.9), 'M12.6 12.4c1.2-1.4 2.6-2.1 4.4-2.1 3.2 0 5.6 2 5.9 5.6h-6.4c-.9-1.5-2.2-2.7-3.9-3.5z']],
};

const STROKED = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 12v7h12v-7"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
};

/** Ancien nom -> nom actuel (appels hérités : core.ico('scroll'), 'swords'…). */
const ALIAS = { swords: 'table', scroll: 'crown', chart: 'crown', banner: 'star' };

export const ICONS = [...Object.keys(FILLED), ...Object.keys(STROKED)];

export function icon(name, cls = '') {
  const key = FILLED[name] || STROKED[name] ? name : ALIAS[name];
  const c = `icon${cls ? ` ${cls}` : ''}`;
  const a = 'aria-hidden="true" focusable="false"';
  if (FILLED[key]) return `<svg class="${c}" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" ${a}>${FILLED[key].map((p) => `<path d="${p.join('')}"/>`).join('')}</svg>`;
  if (STROKED[key]) return `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="square" stroke-linejoin="miter" ${a}>${STROKED[key]}</svg>`;
  return '';
}

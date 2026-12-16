// Icônes : quelques tracés SVG en ligne (grille 24, trait 1,75, couleur du texte). Rien d'autre.
// Touches de taverne : chope (Table), couronne (Classement), grimoire roulé (Règles), bannière (premier joueur).
//
//   icon(name, cls = '')  -> '<svg class="icon …">…</svg>' (aria-hidden ; mettre le libellé sur le bouton)
//   ICONS                 noms disponibles
//
// Ajouter une icône : un tracé de plus dans PATHS, mêmes conventions (24 × 24, traits, pas de remplissage).

const PATHS = {
  menu: '<path d="M8 7h12M4 12h16M8 17h12"/><path d="M4.5 7h.01M4.5 17h.01" stroke-width="2.6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M16 6h3v1.5A3.5 3.5 0 0 1 15.6 11M8 6H5v1.5A3.5 3.5 0 0 0 8.4 11"/><path d="M12 13v4M8.5 20h7M9.5 17h5v3h-5z"/>',
  crown: '<path d="M5 17.5L3.5 8.5l4.8 3.6L12 5.5l3.7 6.6 4.8-3.6-1.5 9z"/><path d="M5 20.5h14"/><circle cx="12" cy="14.2" r=".9" fill="currentColor"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r=".9" fill="currentColor"/><circle cx="15" cy="15" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/>',
  book: '<path d="M6.5 6.5V17a2.5 2.5 0 0 0 2.5 2.5h9"/><path d="M4 4.5h11a2 2 0 0 1 2 2v13"/><path d="M4 4.5a2 2 0 0 0-2 2V8h4.5V6.5a2 2 0 0 0-2-2"/><path d="M20.5 17v.5a2 2 0 0 1-2 2H9.5a2.5 2.5 0 0 0 2.5-2.5h8.5z"/><path d="M10 9h4M10 12.5h4"/>',
  table: '<path d="M5.5 8.5h9V18a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V8.5z"/><path d="M14.5 10.5h2a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2h-2"/><path d="M5 8.5c-.6-2.2.8-4 3-4 .6-1 1.6-1.5 2.6-1.5 1.4 0 2.5.8 2.9 2 1.5.1 2.3 1.4 1.5 3.5"/><path d="M8.5 11.5v5M11.5 11.5v5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4.5M9.5 13h.01M14.5 13h.01M9.5 16.5h5"/><circle cx="12" cy="4" r=".8" fill="currentColor"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M6 12v7h12v-7"/>',
  star: '<path d="M6.5 21V3.5"/><path d="M6.5 4.5h12l-3 4 3 4h-12"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
  people: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="16.5" cy="8" r="2.5"/><path d="M16 13.5c2.5 0 4.2 1.4 4.6 4"/>',
};

/** Ancien nom -> nom actuel (appels hérités : core.ico('scroll'), 'swords'…). */
const ALIAS = { swords: 'table', scroll: 'crown', chart: 'crown', banner: 'star' };

export const ICONS = Object.keys(PATHS);

export function icon(name, cls = '') {
  const p = PATHS[name] ?? PATHS[ALIAS[name]];
  if (!p) return '';
  return `<svg class="icon${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
}

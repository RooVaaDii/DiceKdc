// Icônes : quelques tracés SVG en ligne (grille 24, trait 2,1 à bouts ronds, couleur du texte). Rien d'autre.
// Touches de taverne : chope (Table), couronne (Classement), grimoire roulé (Règles), bannière (premier joueur),
// bourse (Encaisser), flèches (Relancer).
//
//   icon(name, cls = '')  -> '<svg class="icon …">…</svg>' (aria-hidden ; mettre le libellé sur le bouton)
//   ICONS                 noms disponibles
//
// Ajouter une icône : un tracé de plus dans PATHS, mêmes conventions (24 × 24, traits, pas de remplissage).

const PATHS = {
  menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  undo: '<path d="M9.5 14.5L4.5 9.5l5-5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>',
  back: '<path d="M19.5 12H5M11 5.5L4.5 12l6.5 6.5"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="8.3" cy="8.3" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.7" cy="15.7" r="1.5" fill="currentColor" stroke="none"/>',
  table: '<path d="M5.5 9h10v9.5a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z"/><path d="M15.5 11h1.8a2.2 2.2 0 0 1 2.2 2.2v1.6a2.2 2.2 0 0 1-2.2 2.2h-1.8"/><path d="M4.8 9.2C3.8 6.8 5.6 4.6 8 5c.7-1.3 2.1-2 3.6-1.6 1 .3 1.7 1 2 1.8 1.8-.3 3 1.6 1.9 4"/><path d="M9 12.5v5M12 12.5v5"/>',
  crown: '<path d="M4.5 18l-1.5-10 5 4 4-7 4 7 5-4-1.5 10z"/><path d="M4.5 21h15"/>',
  book: '<path d="M7 4h11.5v13.5a3 3 0 0 1-3 3H7"/><path d="M7 4a2.5 2.5 0 0 0-2.5 2.5V8H7"/><path d="M7 4v13.5a3 3 0 0 0 3 3"/><path d="M10.5 8.5h5M10.5 12h5M10.5 15.5h3"/>',
  trophy: '<path d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M16.5 6h3v1.5a3.5 3.5 0 0 1-3.6 3.5M7.5 6h-3v1.5A3.5 3.5 0 0 0 8.1 11"/><path d="M12 14v3.5M8 20.5h8M9.5 17.5h5"/>',
  star: '<path d="M6 21V3.5"/><path d="M6 4.5h13l-3.5 4.5 3.5 4.5H6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c.9-3.9 3.8-6 7.5-6s6.6 2.1 7.5 6"/>',
  bot: '<rect x="4.5" y="8" width="15" height="11.5" rx="3.5"/><path d="M12 8V5"/><circle cx="12" cy="4" r="1.2" fill="currentColor" stroke="none"/><circle cx="9.2" cy="13.2" r="1.3" fill="currentColor" stroke="none"/><circle cx="14.8" cy="13.2" r="1.3" fill="currentColor" stroke="none"/><path d="M9.5 16.6h5"/>',
  check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5"/>',
  share: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M6 11.5v8h12v-8"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
  people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.2 2.9-5 6-5s5.4 1.8 6 5"/><circle cx="17" cy="8" r="2.6"/><path d="M16.5 13.5c2.6 0 4.3 1.5 4.8 4.2"/>',
  purse: '<path d="M8.5 6.5h7l1.7-2.5H6.8z"/><path d="M8.5 6.5C5 9.5 3.5 12.8 3.5 15.5A4.5 4.5 0 0 0 8 20h8a4.5 4.5 0 0 0 4.5-4.5c0-2.7-1.5-6-5-9"/><path d="M9 9.5c1.8 1 4.2 1 6 0"/>',
  reroll: '<path d="M19.5 10.5A7.7 7.7 0 0 0 6 7.2L4.5 9"/><path d="M4.5 4v5h5"/><path d="M4.5 13.5A7.7 7.7 0 0 0 18 16.8l1.5-1.8"/><path d="M19.5 20v-5h-5"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2.5"/>',
  edit: '<path d="M4.5 19.5l1-4.5L15.8 4.7a2.1 2.1 0 0 1 3 3L8.5 18z"/><path d="M13.5 7l3 3"/>',
  // poignée de déplacement (ordre des joueurs, js/ui/setup.js) : deux colonnes de trois points
  grip: '<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></g>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8l1.6 2.4 2.8-.8.4 2.9 2.7 1.1-1.3 2.6 1.3 2.6-2.7 1.1-.4 2.9-2.8-.8L12 21.2l-1.6-2.4-2.8.8-.4-2.9-2.7-1.1L5.8 13 4.5 10.4l2.7-1.1.4-2.9 2.8.8z"/>',
  // campagne (js/ui/camp/kit.js) : moins, pièces, fiole, XP, cicatrice, lit, cœur, bouclier
  minus: '<path d="M5 12h14"/>',
  coin: '<path d="M10.5 4.5A6.5 6.5 0 0 1 19.5 13.5"/><circle cx="10" cy="14" r="6.5"/><circle cx="10" cy="14" r="3"/>',
  potion: '<path d="M9 3.5h6M10 3.5v5.34A6 6 0 1 0 14 8.84V3.5"/><path d="M6.5 15h11"/>',
  xp: '<path d="M12 3.5l2.2 6.3 6.3 2.2-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.2z"/>',
  scar: '<path d="M5 19L19 5"/><path d="M8 12.5l3.5 3.5M11 9.5l3.5 3.5M14 6.5l3.5 3.5"/>',
  bed: '<path d="M3.5 7v13M3.5 16.5h17V20"/><path d="M3.5 13h17v3.5"/><path d="M20.5 13v-1.5a3 3 0 0 0-3-3H11v4.5"/><circle cx="7" cy="10.5" r="1.8"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  shield: '<path d="M12 3.5l7 2.6v5.4c0 4.6-3 8-7 9.5-4-1.5-7-4.9-7-9.5V6.1z"/>',
  // intentions de l'ennemi (kit.js : INTENT_ICON) : coup, saignée, charge, garde, renforts, soin, brise, rage, vol
  sword: '<path d="M9 18l11-11 .5-3.5L17 4 6 15"/><path d="M10 19l-5-5M7.5 16.5L4 20"/><circle cx="4" cy="20" r="1.6" fill="currentColor" stroke="none"/>',
  drop: '<path d="M12 3.5c3.6 4.6 6 7.8 6 10.8a6 6 0 0 1-12 0c0-3 2.4-6.2 6-10.8z"/><path d="M9.2 14.3a2.8 2.8 0 0 0 2.8 2.8"/>',
  hourglass: '<path d="M6 3.5h12M6 20.5h12"/><path d="M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5"/><path d="M9.5 19.5h5L12 16z" fill="currentColor" stroke="none"/>',
  guard: '<path d="M5.5 9.5a3.5 3.5 0 0 1 7 0V11h-7z"/><path d="M3.5 20.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M18.5 20.5V7"/><path d="M18.5 3.5L17 7h3z"/>',
  heal: '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
  shatter: '<path d="M12 3.5l7 2.6v5.4c0 4.6-3 8-7 9.5-4-1.5-7-4.9-7-9.5V6.1z"/><path d="M12 3.5l-1.5 5 3 3-2 4 .5 5"/>',
  skull: '<path d="M12 3.5a7.5 7.5 0 0 0-7.5 7.5c0 2.6 1.3 4.4 3 5.5v4h9v-4c1.7-1.1 3-2.9 3-5.5A7.5 7.5 0 0 0 12 3.5z"/><circle cx="9" cy="11.5" r="1.9" fill="currentColor" stroke="none"/><circle cx="15" cy="11.5" r="1.9" fill="currentColor" stroke="none"/><path d="M10.5 20.5v-2.5M13.5 20.5v-2.5"/>',
  steal: '<circle cx="9.5" cy="14.5" r="6"/><circle cx="9.5" cy="14.5" r="2.6"/><path d="M16 8l4-4M15 4h5v5"/>',
};

/** Ancien nom -> nom actuel (appels hérités : core.ico('scroll'), 'swords'…). */
const ALIAS = { swords: 'table', scroll: 'crown', chart: 'crown', banner: 'star' };

export const ICONS = Object.keys(PATHS);

export function icon(name, cls = '') {
  const p = PATHS[name] ?? PATHS[ALIAS[name]];
  if (!p) return '';
  return `<svg class="icon${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
}

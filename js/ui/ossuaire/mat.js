// L'Ossuaire, le tapis de combat : le plateau du jeu principal (js/ui/game.js, css/game.css §Plateau), décliné
// pour chaque biome. Même objet que l'hôte : le cartouche crème cerné d'encre de frameHtml('cartouche') (js/ui/art.js),
// le tapis de cuir à l'intérieur, une fleur de lys d'encre dans chaque bosse, un ornement dans chaque angle du cuir,
// et la devise gravée dans le cuir avant le lancer (comme .mat-motto, « Tentez le sort »).
//
// Les Catacombes gardent exactement le tapis de l'hôte (cuir rouille, lys aux angles) ; plus on descend, plus le cuir
// change de teinte et d'ornement (pioche, goutte, plume, rose, cloche, tour, rosace, crâne).
//
//   matHtml(biomeId, { motto?, cls?, inner })  le plateau ; `inner` est posé dans .oss-mat-in (l'équivalent de .tray-in)
//                                               motto (texte) : devise gravée en fond, derrière `inner` (facultatif ;
//                                               sinon le combat pose mattoHtml() dans sa zone de dés, au choix)
//   mattoHtml(biomeId, text?)                   la devise gravée (texte du biome, ou `text`)
//   mountMat(root)                              dessine le cadre (drawFrames de l'hôte) ; drawFrames(root) suffit aussi
//   MAT_TONES[biomeId]                          { leather, edge, ink, motto, rim } : couleurs du tapis
//   MAT_MOTTOS[biomeId]                         devises, en deux lignes [haut, bas]
//   matTone(biomeId)                            MAT_TONES du biome, ou celui des Catacombes
//
// Couleurs portées par des variables CSS sur .oss-mat (css/ossuaire-mat.css) : --oss-mat-leather (cuir),
// --oss-mat-edge (ornements d'angle, cuir foncé), --oss-mat-ink (texte clair posé sur le cuir), --oss-mat-motto
// (creux de la devise), --oss-mat-rim (crème du cartouche).
// Aucun z-index ni contexte d'empilement sur .oss-mat et .oss-mat-in : les surimpressions du combat (z 3, 4) doivent
// pouvoir passer devant le calque 3D (#dice-layer, z 1).

import { LYS, lys, frameHtml, drawFrames } from '../art.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Teintes du tapis par biome. leather : cuir ; edge : ornements d'angle (même cuir, plus sombre, comme RUST_DEEP de
 * l'hôte) ; ink : texte clair sur le cuir ; motto : creux de la devise ; rim : crème du cartouche (l'os jaunit en
 * profondeur). Catacombes = valeurs exactes de l'hôte (js/ui/art.js, css/game.css).
 */
export const MAT_TONES = {
  catacombes: { leather: '#a8341f', edge: '#7e2313', ink: '#fdf6ea', motto: 'rgba(70, 16, 6, 0.55)', rim: '#fcf6ec' },
  carrieres: { leather: '#7a7f70', edge: '#555a4d', ink: '#fbf8ef', motto: 'rgba(38, 40, 32, 0.55)', rim: '#fbf7ee' },
  egouts: { leather: '#5f6a34', edge: '#41491f', ink: '#f7f3e2', motto: 'rgba(30, 34, 10, 0.58)', rim: '#f6efdc' },
  scriptorium: { leather: '#30546e', edge: '#1f3a4f', ink: '#f3efe4', motto: 'rgba(10, 24, 36, 0.58)', rim: '#f6efdf' },
  jardins: { leather: '#8a3e4c', edge: '#622633', ink: '#fbf1ea', motto: 'rgba(50, 10, 20, 0.56)', rim: '#f8efe2' },
  clocher: { leather: '#5d4070', edge: '#3f2a4e', ink: '#f6effa', motto: 'rgba(30, 14, 40, 0.58)', rim: '#f1e8d6' },
  forteresse: { leather: '#94753f', edge: '#6b5228', ink: '#fffaf0', motto: 'rgba(56, 38, 12, 0.55)', rim: '#f4ead4' },
  cathedrale: { leather: '#1f5d59', edge: '#123f3c', ink: '#eef6f2', motto: 'rgba(4, 28, 26, 0.6)', rim: '#eee4cf' },
  puits: { leather: '#3a2f2a', edge: '#221a16', ink: '#efe5d2', motto: 'rgba(8, 4, 2, 0.62)', rim: '#e6d9bf' },
};

const DEFAULT_BIOME = 'catacombes';
export const matTone = (biomeId) => MAT_TONES[biomeId] ?? MAT_TONES[DEFAULT_BIOME];

/** Devises gravées, deux lignes courtes (la plus longue tient à 320 px). Catacombes : celle de l'hôte. */
export const MAT_MOTTOS = {
  catacombes: ['Tentez', 'le sort'],
  carrieres: ['Pierre', 'qui roule'],
  egouts: ['Tout', 's’écoule'],
  scriptorium: ['Alea', 'jacta est'],
  jardins: ['Rien ne', 'repose seul'],
  clocher: ['Le glas', 'sonne'],
  forteresse: ['Tenez', 'le rempart'],
  cathedrale: ['Priez', 'et lancez'],
  puits: ['Jusqu’au', 'fond'],
};

/* ---------- Ornements d'angle (viewBox 100 × 100, couleur : currentColor ; creux : couleur du cuir) ---------- */

const HOLE = 'style="fill:var(--oss-mat-leather)"';
const CORNERS = {
  // celui de l'hôte : la fleur de lys (dessinée par le cadre lui-même, voir cornerMode)
  catacombes: `<path d="${LYS}"/>`,
  // pioche de carrier : fer en croissant, manche en biais
  carrieres:
    '<path d="M8 34C26 14 50 8 76 12L80 20C58 18 36 24 18 40Z"/><path d="M60 22L70 16L92 90L82 96Z"/><path d="M74 6L90 4L88 20L80 22Z"/>',
  // goutte et ronds dans l'eau
  egouts:
    '<path d="M50 4C62 26 76 40 76 58A26 26 0 0 1 24 58C24 40 38 26 50 4Z"/><path d="M6 90Q50 76 94 90L94 97Q50 83 6 97Z"/><path d="M38 52A12 12 0 0 0 44 70" fill="none" stroke-width="5" stroke-linecap="round" style="stroke:var(--oss-mat-leather)"/>',
  // plume de copiste
  scriptorium:
    '<path d="M90 6C60 10 36 32 26 64L18 94L30 72C46 70 64 58 74 40C64 42 56 42 50 40C66 34 80 24 90 6Z"/><path d="M28 70L56 34" fill="none" stroke-width="3" stroke-linecap="round" style="stroke:var(--oss-mat-leather)"/>',
  // rose héraldique : cinq pétales, cœur en creux
  jardins:
    '<circle cx="50" cy="24" r="19"/><circle cx="74.7" cy="42" r="19"/><circle cx="65.3" cy="71" r="19"/><circle cx="34.7" cy="71" r="19"/><circle cx="25.3" cy="42" r="19"/><circle cx="50" cy="50" r="13" ' +
    HOLE +
    '/><circle cx="50" cy="50" r="7"/>',
  // cloche et battant
  clocher:
    '<path d="M50 6A7 7 0 0 1 57 13V18C72 22 80 36 80 54V72L90 82H10L20 72V54C20 36 28 22 43 18V13A7 7 0 0 1 50 6Z"/><path d="M40 86H60A10 10 0 0 1 40 86Z"/>',
  // tour crénelée, porte en creux
  forteresse:
    '<path d="M20 96V42H14V8H28V18H41V8H59V18H72V8H86V42H80V96Z"/><path d="M41 96V74A9 9 0 0 1 59 74V96Z" ' + HOLE + '/><path d="M46 34H54V48H46Z" ' + HOLE + '/>',
  // rosace : quadrilobe, œil en creux
  cathedrale:
    '<circle cx="50" cy="28" r="21"/><circle cx="72" cy="50" r="21"/><circle cx="50" cy="72" r="21"/><circle cx="28" cy="50" r="21"/><circle cx="50" cy="50" r="12" ' +
    HOLE +
    '/><circle cx="50" cy="50" r="5"/>',
  // crâne : orbites et nez en creux
  puits:
    '<path d="M50 6C27 6 12 22 12 44C12 57 18 66 27 71V86C27 91 30 94 35 94H65C70 94 73 91 73 86V71C82 66 88 57 88 44C88 22 73 6 50 6Z"/><circle cx="35" cy="46" r="10" ' +
    HOLE +
    '/><circle cx="65" cy="46" r="10" ' +
    HOLE +
    '/><path d="M50 58L43 70H57Z" ' +
    HOLE +
    '/><path d="M40 82V94M50 82V94M60 82V94" fill="none" stroke-width="4" style="stroke:var(--oss-mat-leather)"/>',
};

/** Les Catacombes gardent les lys d'angle du cadre de l'hôte ; les autres biomes les remplacent par leur ornement. */
const cornerMode = (id) => (id === DEFAULT_BIOME ? 'host' : 'own');

const cornerSvg = (id, pos) =>
  `<svg class="oss-mat-corner is-${pos}" viewBox="0 0 100 100" aria-hidden="true" focusable="false" fill="currentColor">${CORNERS[id]}</svg>`;

/** Devise gravée dans le cuir (creux sombre, arête claire dessous), comme .mat-motto de l'hôte. */
export function mattoHtml(biomeId, text) {
  const id = MAT_TONES[biomeId] ? biomeId : DEFAULT_BIOME;
  let lines = MAT_MOTTOS[id];
  if (typeof text === 'string' && text.trim()) {
    const t = text.trim();
    const parts = t.includes('\n') ? t.split('\n') : splitMotto(t);
    lines = parts.slice(0, 2);
  }
  return `<p class="oss-mat-motto" aria-hidden="true"><span class="oss-mm-rule"></span>${lys('oss-mm-lys')}<span class="oss-mm-rule"></span><b>${lines.map(esc).join('<br>')}</b></p>`;
}

/** Coupe une devise en deux lignes à peu près égales, à un espace. */
function splitMotto(t) {
  const words = t.split(/\s+/);
  if (words.length < 2) return [t];
  let best = 1;
  let gap = Infinity;
  for (let k = 1; k < words.length; k++) {
    const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length);
    if (d < gap) [gap, best] = [d, k];
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/** Le plateau du biome : cadre du jeu principal, cuir teinté, ornements, `inner` dans .oss-mat-in. */
export function matHtml(biomeId, { motto, cls = '', inner = '' } = {}) {
  const id = MAT_TONES[biomeId] ? biomeId : DEFAULT_BIOME;
  const t = MAT_TONES[id];
  const mode = cornerMode(id);
  const style = `--oss-mat-leather:${t.leather};--oss-mat-edge:${t.edge};--oss-mat-ink:${t.ink};--oss-mat-motto:${t.motto};--oss-mat-rim:${t.rim}`;
  const corners = mode === 'own' ? `<span class="oss-mat-corners" aria-hidden="true">${['tl', 'tr', 'bl', 'br'].map((p) => cornerSvg(id, p)).join('')}</span>` : '';
  const bg = typeof motto === 'string' && motto.trim() ? `<div class="oss-mat-bg" aria-hidden="true">${mattoHtml(id, motto)}</div>` : '';
  return `<div class="oss-mat${cls ? ` ${esc(cls)}` : ''}" data-oss-mat data-biome="${id}" data-corner="${mode}" style="${style}">
    ${frameHtml('cartouche', 'tray-frame oss-mat-frame')}
    <span class="oss-mat-glow" aria-hidden="true"></span>${corners}${bg}
    <div class="oss-mat-in">${inner}</div>
  </div>`;
}

/* ---------- Montage ---------- */

/**
 * Dessine le cadre du tapis (drawFrames de l'hôte, qui le redessine quand sa taille change) ; à appeler dans `after`.
 * Appeler drawFrames(root) directement revient au même : les ornements d'angle se calent seuls en CSS
 * (requête de conteneur sur .oss-mat-corners, même calcul que cartouche() de js/ui/art.js).
 */
export function mountMat(root = document) {
  if (root?.querySelectorAll) drawFrames(root);
}

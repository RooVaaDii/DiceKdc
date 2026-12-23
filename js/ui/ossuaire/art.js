// L'Ossuaire : tous les dessins du mode, en SVG en ligne (aucune image à charger, aucune dépendance).
//
//   enemySigil(enemyId, opts)    sceau de l'ennemi (48 × 48) : disque d'os cerné d'encre, meuble à l'encre au centre,
//                                filet à la couleur du biome ; élite : double liseré rouille ; boss : bord festonné
//                                d'or et couronne. Pastille en bas à droite : signe de l'ennemi ou de son passif.
//                                opts = { size, boss, elite } (boss/elite absents : pris du registre ENEMIES)
//   biomeEmblem(biomeId, opts)   ogive teintée du biome, meuble en os, bandeau d'encre marqué du palier (1 à 4 points)
//   biomeTint(biomeId)           couleur d'accent du biome (hex), d'après les teintes du prototype, plus franches
//   nodeIcon(kind, opts)         charge gravée d'un type de salle (aplats ajourés et traits, couleur du texte, grille 24) :
//                                combat, elite, boss, shop, forge, event, treasure, rest, cursed, sanctuary, gamble, passeur
//   relicIcon(relicId, opts)     l'objet de la relique (trait, couleur du texte, grille 24) ; repli par famille d'effet
//   runeIcon(runeId, opts)       pierre gravée de son signe (trait, couleur du texte, grille 24)
//   traitMark(traitId, opts)     petite marque colorée du trait (grille 16), lisible à 14 px sur un dé
//   heritageCrest(heritageId, o) écu de l'héritage (48 × 48), émail et meuble propres
//   BANNER_URL                   img/modes/ossuaire.webp (bannière du mode dans l'écran Jouer)
//   enemyPortrait, heritagePortrait, npcPortrait, rankBanner, portraitUrl : portraits peints (img/ossuaire/**),
//                                médaillon selon le rang, repli sur les dessins ci-dessus (voir la fin du fichier) ;
//                                opts.sticker : en autocollant (figure détourée, bordure blanche) ; stickerCls
//                                (classe .oss-sticker) pour cerner de même toute autre image
//   biomeArt(biomeId, opts)      décor peint du biome (img/ossuaire/biomes, opts.size 'sm' 480 px | 'lg' 1280 px)
//   sceneArt(sceneId, opts)      vignette peinte d'un lieu (img/ossuaire/scenes) : event-<eventId>, chapelle, sanctuaire,
//                                fin-victoire, fin-defaite ; eventScene(eventId) = sceneArt(`event-${eventId}`)
//   biomeArtUrl, sceneArtUrl, SCENE_IDS : URL et liste des lieux (repli : champ teinté et son dessin, même boîte)
//
// Les dessins rendent une chaîne '<svg class="oss-art oss-art-<sorte> …" viewBox=… width height
// aria-hidden="true" focusable="false">…</svg>' ; taille par opts.size (défaut 32), classe en plus par opts.cls.
// Déterministe : même id, mêmes options → même chaîne. Aucun identifiant (<defs>, clipPath) : un même dessin peut
// paraître cent fois dans la page sans collision, et morph peut le comparer tel quel.
// Deux familles de couleurs : les médaillons (sceaux, ogives, écus, marques de trait) portent leurs propres couleurs
// (encre, os, rouille, or), lisibles sur le papier comme sur la suie ; les icônes au trait (nœuds, reliques, runes)
// prennent la couleur du texte (currentColor), comme js/ui/icons.js et js/ui/camp-art.js.

import { ENEMIES, BIOMES, RELICS, EVENTS } from '../../ossuaire/content/index.js';
import { held, soft } from '../images.js';
import { FLOU } from './flou.js';

export const BANNER_URL = new URL('../../../img/modes/ossuaire.webp', import.meta.url).href;

/* ------------------------------------------------------------------ */
/* Couleurs (jetons de css/app.css et de css/ossuaire-kit.css)          */
/* ------------------------------------------------------------------ */

const INK = '#3b1a12'; // --ink
const BONE = '#eadfc6'; // --oss-os
const RUST = '#a8341f'; // --accent
const RUST_DEEP = '#7e2313'; // --accent-deep
const GOLD = '#b07d22'; // --gold
const GOLD_L = '#d9a73a'; // or clair (émail « or » de js/ui/arms.js)
const SUIE = '#2a1d18'; // --oss-suie
const CENDRE = '#8c7f72'; // --oss-cendre
const VENIN = '#4f6b5e'; // --oss-venin
const GIVRE = '#5b7a8c'; // --oss-givre
const SANG = '#a3261a'; // --bad
const LUNE = '#d3dadb';

/** Teintes de biome : celles du prototype (content/biomes.js), relevées pour servir d'accent sur crème et sur suie. */
const TINTS = {
  catacombes: '#8a6c4a',
  carrieres: '#7d8884',
  egouts: '#66733f',
  scriptorium: '#3f6080',
  jardins: '#94606a',
  clocher: '#6c5180',
  forteresse: '#a08a5c',
  cathedrale: '#2f6e68',
  puits: '#5a4a44',
};
const TINT_DEFAULT = '#6b5a48';

/* ------------------------------------------------------------------ */
/* Petits outils                                                        */
/* ------------------------------------------------------------------ */

const f = (n) => Math.round(n * 100) / 100;
const p = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const ps = (d, fill, stroke, w) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
const s = (d, color, w) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const c = (cx, cy, r, fill) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}"/>`;
const cs = (cx, cy, r, stroke, w, fill = 'none') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const e = (cx, cy, rx, ry, fill, rot = 0) =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${rot ? ` transform="rotate(${rot} ${f(cx)} ${f(cy)})"` : ''}/>`;
const es = (cx, cy, rx, ry, stroke, w, rot = 0) =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${stroke}" stroke-width="${w}"${rot ? ` transform="rotate(${rot} ${f(cx)} ${f(cy)})"` : ''}/>`;
const rect = (x, y, w, h, fill, rx = 0) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${f(rx)}"` : ''} fill="${fill}"/>`;
/** Le dessin et son reflet dans un miroir vertical (grille 24 : x → 24 − x). */
const sym = (d) => `${d}<g transform="matrix(-1 0 0 1 24 0)">${d}</g>`;
/** Pose un dessin de grille 24 centré en (cx, cy), à l'échelle k. */
const place = (body, cx, cy, k) => `<g transform="translate(${f(cx - 12 * k)} ${f(cy - 12 * k)}) scale(${f(k)})">${body}</g>`;

/** Hachage stable d'une chaîne (repli déterministe des ids inconnus). */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const cleanCls = (x) => String(x ?? '').replace(/[^\w\s-]/g, '').trim();

function svg(kind, viewBox, body, opts = {}) {
  const size = Number(opts.size) > 0 ? Number(opts.size) : 32;
  const extra = cleanCls(opts.cls);
  return `<svg class="oss-art oss-art-${kind}${extra ? ` ${extra}` : ''}" viewBox="${viewBox}" width="${f(size)}" height="${f(size)}" aria-hidden="true" focusable="false">${body}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Meubles : silhouettes pleines, grille 24 (I = encre, F = champ)      */
/* Pas de détail sous 1 unité : un sceau de 32 px les montre à ~16 px. */
/* ------------------------------------------------------------------ */

/** Os horizontal centré en (cx, cy), tourné de a degrés : fût et deux nœuds à chaque bout. */
function bone(cx, cy, len, a, fill) {
  const x0 = cx - len / 2;
  const x1 = cx + len / 2;
  return `<g transform="rotate(${a} ${f(cx)} ${f(cy)})">${rect(x0 + 1, cy - 1.4, len - 2, 2.8, fill)}${c(x0 + 0.9, cy - 1.6, 1.95, fill)}${c(x0 + 0.9, cy + 1.6, 1.95, fill)}${c(x1 - 0.9, cy - 1.6, 1.95, fill)}${c(x1 - 0.9, cy + 1.6, 1.95, fill)}</g>`;
}
/** Le même os, élargi, à la couleur du champ : sépare deux os croisés. */
function boneHalo(cx, cy, len, a, fill) {
  const x0 = cx - len / 2;
  const x1 = cx + len / 2;
  const k = 1.1;
  return `<g transform="rotate(${a} ${f(cx)} ${f(cy)})">${rect(x0 + 1, cy - 1.4 - k, len - 2, 2.8 + 2 * k, fill)}${c(x0 + 0.9, cy - 1.6, 1.95 + k, fill)}${c(x0 + 0.9, cy + 1.6, 1.95 + k, fill)}${c(x1 - 0.9, cy - 1.6, 1.95 + k, fill)}${c(x1 - 0.9, cy + 1.6, 1.95 + k, fill)}</g>`;
}

const SKULL_DOME = 'M12 2.8C7.2 2.8 4 6.3 4 10.6c0 2.6 1.1 4.5 3 5.6v2.6h10v-2.6c1.9-1.1 3-3 3-5.6 0-4.3-3.2-7.8-8-7.8z';
const BELL = 'M12 4.8c-3.9 0-6.3 3-6.3 7.2v4L3.5 19v1.3h17V19l-2.2-3v-4c0-4.2-2.4-7.2-6.3-7.2z';

/** Spirale d'ammonite (deux tours), en points calculés une fois. */
const SPIRAL = (() => {
  const pts = [];
  for (let k = 0; k <= 72; k++) {
    const t = (k / 72) * 4 * Math.PI;
    const r = 1 + 7.3 * (t / (4 * Math.PI));
    pts.push(`${f(12 + r * Math.cos(t))} ${f(12 + r * Math.sin(t))}`);
  }
  return `M${pts.join('L')}`;
})();

const MOTIFS = {
  skull: (I, F) =>
    p(SKULL_DOME, I) + e(8.9, 11, 2.2, 2.4, F) + e(15.1, 11, 2.2, 2.4, F) + p('M12 13.4l-1.2 2.3h2.4z', F) +
    p('M8 18.8h8v2.4a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z', I) + rect(10.2, 18.2, 0.8, 4, F) + rect(13, 18.2, 0.8, 4, F),
  // goule : orbites obliques, mâchoire décrochée, deux crocs
  ghoul: (I, F) =>
    p(SKULL_DOME, I) + sym(p('M6.6 9.6l4.4 1.6-.5 2.6H7.2z', F)) + p('M12 13.6l-1.1 2.1h2.2z', F) +
    p('M8 20h8v1.6a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z', I) + p('M8.8 18.6l1 2.6 1-2.6zM13.2 18.6l1 2.6 1-2.6z', I),
  bones: (I, F) => bone(12, 12, 18, 45, I) + boneHalo(12, 12, 18, -45, F) + bone(12, 12, 18, -45, I),
  rat: (I, F) =>
    e(13.6, 14.4, 6.6, 4.6, I) + p('M8.5 11.2L2.5 15.6 8.5 18z', I) + c(9.6, 10.4, 2.2, I) + c(9.6, 10.4, 1, F) +
    c(5.9, 14.6, 0.75, F) + s('M19.8 16.2c2.6.8 3.4 3 2 4.6-1.3 1.5-4 1.6-6.6.8', I, 1.6) + p('M10 18.2h2v2.4h-2zM15.6 18.2h2v2.4h-2z', I),
  shovel: (I) => s('M18.7 5.3L10.6 13.4', I, 2.4) + s('M16.4 3.2l4.4 4.4', I, 2.6) + p('M11.6 10.6l2.8 2.8-4.7 4.7c-1.4 1.4-3.8 1.7-4.9.6s-.8-3.5.6-4.9z', I),
  wisp: (I, F) =>
    p('M12 2.5c1 3 4.5 4.8 5.5 8.5 1.2 4.5-1.6 9.5-5.5 9.5s-6.8-3.4-6-7.5c.4-2.2 1.8-3.2 2.4-5 .8 1.4 1.2 2.6 1 3.8C11 9.5 12.5 6.5 12 2.5z', I) +
    p('M12 12.6c1.5 1.7 2.4 3.1 2.4 4.4a2.4 2.4 0 0 1-4.8 0c0-1.3.9-2.7 2.4-4.4z', F),
  tower: (I, F) =>
    p('M5 3.5h3V6h2.2V3.5h3.6V6H16V3.5h3v6l-1.6 1.6V21H6.6V11.1L5 9.5z', I) + p('M10 21v-3.8a2 2 0 0 1 4 0V21z', F) + rect(11.3, 11, 1.4, 3.4, F),
  censer: (I, F) =>
    s('M12 3L7.8 9.8M12 3l4.2 6.8', I, 1.2) + c(12, 2.6, 1.3, I) + p('M7 10.6a5 4.4 0 0 1 10 0z', I) +
    p('M5.5 11.8h13c0 4-2.9 6.6-6.5 6.6s-6.5-2.6-6.5-6.6z', I) + p('M9.6 19.2h4.8l1 2.6H8.6z', I) + c(10, 9.4, 0.6, F) + c(12, 8.5, 0.6, F) + c(14, 9.4, 0.6, F),
  pick: (I) => p('M2.5 9C6.5 3 17.5 3 21.5 9 18 7.4 15 6.9 12 6.9S6 7.4 2.5 9z', I) + s('M12 6v15.5', I, 2.6),
  ammonite: (I, F) => c(12, 12, 9.6, I) + s(SPIRAL, F, 1.3),
  bat: (I, F) =>
    sym(p('M12 8.5c.6-1 1.4-1.5 1.8-2.6.4 1 .3 1.8 0 2.7 2.4-.3 5-1.7 7.7-4.1-.4 3.2-.2 6.2 1 9.5-1.6-.8-3.2-.8-4.5 0-.4-1.3-1.6-1.8-3-1-.4 1.1-1.2 2.6-3 4.3z', I)) +
    c(10.8, 10, 0.6, F) + c(13.2, 10, 0.6, F),
  flag: (I) => s('M5.5 3v18.5', I, 2.2) + p('M6.5 3.5h13l-3.2 4.2 3.2 4.3h-13z', I) + s('M3 21.5h5.5', I, 2.2),
  block: (I, F) => rect(4, 3, 16, 18, I) + s('M4 9h16M4 15h16M11 3v6M9 15v6M15 15v6', F, 1.1) + rect(7.6, 11.2, 2.6, 1.6, F) + rect(13.8, 11.2, 2.6, 1.6, F),
  mask: (I, F) =>
    p('M12 2.5c4.5 0 7 3.5 7 8.5 0 5.5-3.2 10.5-7 10.5S5 16.5 5 11c0-5 2.5-8.5 7-8.5z', I) +
    s('M8.2 10.6c.9.8 2 .8 2.9 0M12.9 10.6c.9.8 2 .8 2.9 0M12 12.2v3', F, 1.1) + s('M10.3 17.6h3.4', F, 1.1),
  bell: (I, F) => cs(12, 3.3, 1.5, I, 1.3) + p(BELL, I) + c(12, 21.6, 1.7, I) + s('M5.9 16.2h12.2', F, 1) + s('M9 9.6c-.6 1-.9 2.2-.9 3.6', F, 1.1),
  handbell: (I, F) =>
    c(12, 2.6, 1.6, I) + rect(10.9, 2.6, 2.2, 4, I) + p('M12 6.2c-3.4 0-5.5 2.8-5.5 6.2v3.8L4.5 18.6v1.2h15v-1.2l-2-2.4v-3.8c0-3.4-2.1-6.2-5.5-6.2z', I) +
    c(12, 21.3, 1.6, I) + s('M9.3 10.2c-.5.8-.8 1.8-.8 3', F, 1.1),
  bells: (I, F) => place(MOTIFS.bell(I, F), 17, 9.5, 0.56) + place(MOTIFS.bell(I, F), 7, 14, 0.56),
  leech: (I, F) => s('M3 15.5c2.5-4.5 5-4.5 7 0s4.5 4.5 7 0c1.2-2.2 2.6-3 4-2.4', I, 3.8) + c(21, 13.1, 0.8, F),
  hound: (I, F) =>
    p('M19.5 3.5l-1.8 4c1.2 1.3 1.8 3 1.6 5L20.5 21h-9.8l.4-4.6-2.8.4c-1.7.1-3.4-.7-4.6-2.4L2.5 12l3.9-1.8C7.6 7.6 9.6 6 12.3 5.8l2.1-3.3 1.4 3.6z', I) +
    c(10.6, 9.6, 0.95, F) + s('M11.2 16.8l8.4-1.2', F, 1.1),
  tear: (I, F) =>
    p('M2.5 10c2.5-3.5 6-5.3 9.5-5.3S19 6.5 21.5 10c-2.5 3.5-6 5.3-9.5 5.3S5 13.5 2.5 10z', I) + c(12, 10, 3.3, F) + c(12, 10, 1.6, I) +
    p('M12 16.6c1.3 1.7 2 2.8 2 3.8a2 2 0 0 1-4 0c0-1 .7-2.1 2-3.8z', I),
  waves: (I) => s('M3 7c1.8-2 4.2-2 6 0s4.2 2 6 0 4.2-2 6 0M3 12.5c1.8-2 4.2-2 6 0s4.2 2 6 0 4.2-2 6 0M3 18c1.8-2 4.2-2 6 0s4.2 2 6 0 4.2-2 6 0', I, 2.6),
  chain: (I) => es(7.2, 16.8, 4.4, 2.6, I, 2.4, -45) + es(12, 12, 4.4, 2.6, I, 2.4, 45) + es(16.8, 7.2, 4.4, 2.6, I, 2.4, -45),
  mushroom: (I, F) =>
    p('M3 12c0-5 4-8.5 9-8.5s9 3.5 9 8.5z', I) + p('M9.5 12.8h5l.8 7.7c0 1-1.5 1.5-3.3 1.5s-3.3-.5-3.3-1.5z', I) +
    c(8, 8.4, 1.4, F) + c(13.8, 6.4, 1.2, F) + c(16.8, 9.6, 1.1, F),
  quill: (I, F) =>
    p('M20.5 2.5c-6.2 1-10.4 5-12.4 11l-1.4 3.6 1.2.5 1.6-3.6c6.3-.9 10-5 11-11.5z', I) + s('M7.4 15.8L4 21.5', I, 1.6) + s('M18.8 4.4C14.4 7 11.4 10.4 9.2 14.2', F, 0.9),
  book: (I, F) => p('M5.5 3.5h11.5a2 2 0 0 1 2 2V21H7.5a2 2 0 0 1-2-2z', I) + s('M7.6 18.4H19', F, 1.3) + s('M8.8 6.2h7.4v8.4H8.8z', F, 1) + rect(18, 9, 3, 2.6, I),
  scales: (I) =>
    c(12, 3.4, 1.5, I) + s('M12 4v16M8 21h8M4 7h16', I, 2) + s('M4 7L1.8 13M4 7l2.2 6M20 7l-2.2 6M20 7l2.2 6', I, 1) +
    p('M1.2 13h5.6a2.8 2.8 0 0 1-5.6 0zM17.2 13h5.6a2.8 2.8 0 0 1-5.6 0z', I),
  shears: (I, F) => sym(p('M8.4 16.2L18.6 3.2l1.2 1-8.9 13.6z', I) + cs(6.9, 18.7, 2.5, I, 2)) + c(11.9, 12.2, 0.9, F),
  cross: (I) => p('M10.2 2.5h3.6v5.2H19v3.6h-5.2v10.2h-3.6V11.3H5V7.7h5.2z', I),
  gisant: (I, F) =>
    rect(3, 15, 18, 5.8, I) + c(6, 12.3, 2.1, I) + p('M8.6 10.6h10.4a1.6 1.6 0 0 1 0 3.2H8.6z', I) + s('M12 16.8v2.6M10.7 18h2.6', F, 1),
  briar: (I) =>
    s('M5 21.5c1-6 7-6 8-11s5-6 6-7', I, 2.2) + p('M7.4 15.4l-2.6-.6 1.6 2.1zM10.8 13.4l.2-2.8 1.5 1.9zM14.3 9.2l-2.2-1.2 2.4-.5zM16.5 7.4l.8-2.6.8 2.3z', I) + e(19.6, 3.4, 1.9, 2.3, I, 30),
  twins: (I) => sym(c(7.8, 5.6, 2.4, I) + p('M4.8 20.6V11.6c0-1.9 1.3-3.2 3-3.2s3 1.3 3 3.2v9z', I)) + rect(3.2, 20.4, 17.6, 2, I),
  ivy: (I, F) =>
    p('M12 16c-5 0-8.5-3-8.5-6.5 0-2 1.3-3 2.8-2.6C6.5 4.8 8.6 3 12 3s5.5 1.8 5.7 3.9c1.5-.4 2.8.6 2.8 2.6 0 3.5-3.5 6.5-8.5 6.5z', I) +
    s('M12 15V6M12 11.2L8.2 8.4M12 11.2l3.8-2.8', F, 1) + s('M12 15.5v6', I, 2),
  wings: (I) =>
    sym(p('M12.8 9.5c2.4-3.4 5.8-5 9.2-4.5-.8 1-1.2 2-1.2 3 .9.2 1.4.8 1.5 1.6-.9 0-1.6.4-2 1 .7.4 1 1 1 1.8-.9-.2-1.8 0-2.5.5.3.6.3 1.3 0 2-1.6-.7-3.4-.7-5 .2z', I)) +
    es(12, 3.6, 3, 1.2, I, 1.2) + c(12, 7.6, 1.8, I) + p('M10.6 10h2.8l1.8 11.5H8.8z', I),
  wing: (I, F) =>
    p('M21 4C14.5 4 8 7 4.5 12.5c-1.4 2.2-2 4.6-1.6 7.2 1.5-1.9 3.4-3 5.5-3.3-1 1.6-1.3 3.3-1 5.1 2-2.2 4.4-3.5 7-3.8-.5 1.4-.5 2.8 0 4.3C18 18 20.6 12 21 4z', I) +
    s('M8.2 15.4c3-1 6-3.5 8.5-7M11.6 17.6c2.4-1.5 4.5-3.8 6-7', F, 1),
  rose: (I, F) => {
    let d = '';
    for (let k = 0; k < 5; k++) {
      const a = ((k * 72 - 90) * Math.PI) / 180;
      d += c(12 + 3.4 * Math.cos(a), 8.6 + 3.4 * Math.sin(a), 3.1, I);
    }
    return d + c(12, 8.6, 2, F) + c(12, 8.6, 0.9, I) + s('M12 13.5V22', I, 1.9) + p('M12 18c-2.8-.2-4.4-1.6-4.8-3.6 2.6-.2 4.2 1 4.8 3.6z', I) + p('M12 16.2l2.2-.9-1.2 2z', I);
  },
  noose: (I, F) => s('M12 1.5v7', I, 2.4) + rect(9.8, 7.8, 4.4, 4.4, I, 0.6) + s('M9.8 9.3h4.4M9.8 10.8h4.4', F, 0.8) + es(12, 16.6, 4.2, 4.9, I, 2.6),
  raven: (I, F) =>
    p('M2.5 8.6l4.2-.9C7.8 5.2 9.8 4 12 4.3c2.4.3 4 2.3 4.2 4.6L21.5 15l-4.6-.6-.9 2.3c-1.2 1.6-3.2 2.4-5.4 2.1L9.4 22H8.2l.9-3.4C6.8 17.3 5.8 14.6 6.5 11.6L6.6 9.5z', I) +
    c(10, 7.4, 0.9, F) + s('M9 12.2c2.2 1.6 4.8 2.2 7.6 1.8', F, 1),
  coffin: (I, F) => p('M8.8 1.8h6.4l3.2 5.2-2.2 15.2H7.8L5.6 7z', I) + s('M12 6v9M9.4 9h5.2', F, 1.5),
  hood: (I, F) =>
    p('M12 2.5c-3 0-5.2 2.5-5.2 5.6v1.6C5.2 12.8 4.2 16.6 3.6 21.5h16.8c-.6-4.9-1.6-8.7-3.2-11.8V8.1c0-3.1-2.2-5.6-5.2-5.6z', I) +
    e(12, 8.8, 2.5, 3.1, F) + c(11, 8.6, 0.6, I) + c(13, 8.6, 0.6, I) + s('M12 14v7.5', F, 0.9),
  crossbow: (I) => rect(11, 7, 2, 14.5, I, 0.6) + s('M3.5 10C7 6.2 17 6.2 20.5 10', I, 2.4) + s('M3.5 10L12 13.5 20.5 10', I, 0.9) + p('M12 1.8l-1.8 3.4h3.6z', I) + rect(11.4, 4.8, 1.2, 3, I),
  shield: (I, F) => p('M4.5 4h15v7c0 5-3.4 8.6-7.5 10-4.1-1.4-7.5-5-7.5-10z', I) + s('M7.4 12.6L12 8.6l4.6 4', F, 1.5) + s('M7.4 16.4L12 12.4l4.6 4', F, 1.5),
  salt: (I, F) =>
    p('M12 2l3 4.2V18l-3 3.5L9 18V6.2z', I) + p('M6 7.6l2 2.6v8.6l-2 2.2-2-2.2v-8.6z', I) + p('M18 7.6l2 2.6v8.6l-2 2.2-2-2.2v-8.6z', I) +
    s('M12 2.6v18.4M6 8.2v12.4M18 8.2v12.4', F, 0.8),
  note: (I) => e(8.6, 17.6, 3.7, 2.7, I, -20) + s('M11.8 16.8V3.2', I, 2.1) + p('M11.8 3.2c1 2.6 5.2 3.6 5.2 7.2 0 1-.3 2-.8 2.8.2-3-2.3-4.7-4.4-5.3z', I),
  fish: (I, F) =>
    p('M2.5 12c3-3.5 7-5 11-5 3 0 5 1 6.5 2.5L22.5 6v12l-2.5-3.5C18.5 16 16.5 17 13.5 17c-4 0-8-1.5-11-5z', I) + c(6.6, 11, 1, F) + s('M9.6 8.8c-.8 1.8-.8 4.4 0 6.4', F, 1),
  vitrail: (I, F) => p('M12 1.5l9.5 10.5-9.5 10.5L2.5 12z', I) + s('M12 1.5v21M2.5 12h19M7.2 6.8l9.6 10.4M16.8 6.8l-9.6 10.4', F, 1),
  mitre: (I, F) => p('M12 2.2c3.6 2.6 6 5.6 6 9.6V20H6v-8.2c0-4 2.4-7 6-9.6z', I) + s('M6 15h12', F, 1.3) + s('M12 6v6M9.8 8.2h4.4', F, 1.3) + s('M8.2 20v2.4M15.8 20v2.4', I, 1.8),
  tentacle: (I, F) =>
    p('M3 15.2h18c0 3.5-3.5 6.2-9 6.2s-9-2.7-9-6.2z', I) + p('M10 15c-1-4 0-8 3-10 2-1.3 4.5-.5 5 1.5.4 1.6-.6 3-2 3-1.2 0-1.8-1-1.4-2-1.6.8-2.4 3-2 7.5z', I) +
    c(11.6, 11.6, 0.55, F) + c(12.2, 9, 0.55, F) + c(13.6, 6.8, 0.55, F),
  organ: (I, F) => {
    let d = rect(2, 19, 20, 2.8, I, 0.5);
    [[3, 9], [6.7, 6], [10.5, 3], [14.3, 6], [18, 9]].forEach(([x, y]) => {
      d += rect(x, y, 3, 19.5 - y, I, 0.4) + rect(x + 0.8, 15.2, 1.4, 1.7, F);
    });
    return d;
  },
  rings: (I) => c(12, 12, 2.6, I) + cs(12, 12, 6.2, I, 2) + cs(12, 12, 9.8, I, 2),
  hand: (I) =>
    s('M8.5 12V5.6M11.5 11V3.6M14.5 11V4.6M17.5 12V6.6M7.6 14.2L4.8 11.2', I, 2.5) + p('M7 11h12v4.5c0 3-2 5.5-5.5 5.5h-1C9 21 7 18.5 7 15.5z', I),
  winch: (I) =>
    cs(12, 8.5, 6, I, 2.2) + s('M12 2.5v12M6 8.5h12M7.8 4.3l8.4 8.4M16.2 4.3l-8.4 8.4', I, 1.3) + c(12, 8.5, 1.7, I) + s('M18 8.5V18', I, 1.3) + p('M15.5 18h5l-.7 3.5h-3.6z', I),
  eye: (I, F) => p('M1.5 12C4.5 7 8 4.8 12 4.8S19.5 7 22.5 12c-3 5-6.5 7.2-10.5 7.2S4.5 17 1.5 12z', I) + c(12, 12, 4.6, F) + e(12, 12, 1.3, 3.8, I),
  die: (I, F) => rect(3.5, 3.5, 17, 17, I, 3.6) + c(8, 8, 1.7, F) + c(16, 8, 1.7, F) + c(12, 12, 1.7, F) + c(8, 16, 1.7, F) + c(16, 16, 1.7, F),
  // biomes et écus
  rosace: (I, F) => {
    let d = c(12, 12, 10, I);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      d += c(12 + 6.2 * Math.cos(a), 12 + 6.2 * Math.sin(a), 2.2, F);
    }
    return d + c(12, 12, 2.4, F) + c(12, 12, 1.1, I) + s('M3.2 17.8c1.8-1.4 3.6-1.4 5.4 0s3.6 1.4 5.4 0 3.6-1.4 5.4 0', F, 1.2);
  },
  well: (I, F) =>
    p('M3.5 8v10.5c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3V8c0 1.6-3.8 2.9-8.5 2.9S3.5 9.6 3.5 8z', I) + e(12, 8, 8.5, 2.9, I) + e(12, 8, 6.2, 1.7, F) +
    s('M3.6 14.6c2.6 1.3 14.2 1.3 16.8 0M8 11v3.6M16 11v3.6M12 15.6v5', F, 0.9) + s('M12 2v6', I, 1.2) + s('M7 2.4h10', I, 1.6),
  flask: (I, F) =>
    rect(9, 1.8, 6, 1.7, I, 0.5) + p('M10 3h4v4.7c3.3 1 5.5 4 5.5 7.5 0 4.2-3.4 6.8-7.5 6.8s-7.5-2.6-7.5-6.8c0-3.5 2.2-6.5 5.5-7.5z', I) +
    s('M6.4 14.4c3.7 1.2 7.5 1.2 11.2 0', F, 1.1) + c(10.4, 17.4, 0.9, F) + c(13.6, 18.4, 0.7, F),
  coins: (I, F) =>
    rect(3.5, 18.6, 13, 3, I, 1.5) + rect(4.5, 15.1, 13, 3, I, 1.5) + rect(3, 11.6, 13, 3, I, 1.5) + c(16.8, 6.6, 4.6, I) + cs(16.8, 6.6, 2.9, F, 0.9) +
    s('M7 19.4v1.4M8.5 15.9v1.4M6.5 12.4v1.4', F, 0.8),
  anvil: (I) => p('M2.5 6.5h14.5a2 2 0 0 1 2 2V11h-3c-1 0-2.2 1.2-2.2 2.8V16h3v4.5H6V16h3v-2.2c0-1.8-3.2-2.8-6.5-7.3z', I) + rect(17.5, 7.6, 4, 1.9, I),
  flail: (I) =>
    s('M4 21l5.5-6', I, 3) + s('M9.5 15C12 10 15 6 20 4M9.5 15c3-3.5 7-5.6 11.5-5.4M9.5 15c2.8-1.5 6.5-1.8 10 .4', I, 1.3) +
    c(20, 4, 1.4, I) + c(21, 9.6, 1.4, I) + c(19.5, 15.4, 1.4, I) + c(14.6, 7.8, 1, I) + c(15.6, 11.3, 1, I) + c(14.8, 14.2, 1, I),
};
const MOTIF_KEYS = Object.keys(MOTIFS).sort();

/* ------------------------------------------------------------------ */
/* Pastilles (signe en bas à droite du sceau), grille 12                */
/* ------------------------------------------------------------------ */

const BADGES = {
  crown: ps('M2 9.2L1.3 3.5l2.8 2L6 2l1.9 3.5 2.8-2L10 9.2z', GOLD_L, INK, 0.8),
  coin: cs(6, 6, 3.8, INK, 0.8, GOLD_L) + cs(6, 6, 2, INK, 0.6),
  flame: ps('M6 1.5c1.8 2 3.4 3.9 3.4 5.8a3.4 3.4 0 0 1-6.8 0C2.6 5.4 4.2 3.5 6 1.5z', RUST, INK, 0.8),
  wave: s('M1.6 4.6c1.5-1.4 2.9-1.4 4.4 0s2.9 1.4 4.4 0M1.6 8.2c1.5-1.4 2.9-1.4 4.4 0s2.9 1.4 4.4 0', GIVRE, 1.5),
  rose: cs(6, 6, 3.6, INK, 0.8, RUST) + s('M6 6.2a1.3 1.3 0 1 1 1.3-1.3', BONE, 0.7),
  shield: ps('M2.4 2.2h7.2v3.6c0 2.7-1.6 4.5-3.6 5.2-2-.7-3.6-2.5-3.6-5.2z', CENDRE, INK, 0.8),
  thorn: ps('M6 1.2l1.3 3.5 3.5 1.3-3.5 1.3L6 10.8 4.7 7.3 1.2 6l3.5-1.3z', RUST, INK, 0.7),
  leaf: ps('M2 10C2 5 5 2 10 2c0 5-3 8-8 8z', VENIN, INK, 0.8) + s('M2.8 9.2L7.6 4.4', BONE, 0.7),
  wing: ps('M10.5 2.5C6.5 2.5 3 4.6 1.5 8.5c1-.8 2-1 3-.9-.4.9-.4 1.8 0 2.7 1-1.1 2.2-1.7 3.5-1.8C9.8 7.6 10.5 5.2 10.5 2.5z', GIVRE, INK, 0.7),
  eye: ps('M1.2 6C2.8 3.6 4.3 2.8 6 2.8S9.2 3.6 10.8 6C9.2 8.4 7.7 9.2 6 9.2S2.8 8.4 1.2 6z', BONE, INK, 0.8) + c(6, 6, 1.6, RUST_DEEP),
  drop: ps('M6 1.6c2 2.5 3.2 4.3 3.2 5.8a3.2 3.2 0 0 1-6.4 0c0-1.5 1.2-3.3 3.2-5.8z', VENIN, INK, 0.8),
};
const PASSIVE_BADGE = { armored: 'shield', thorns: 'thorn', regen: 'leaf', evasive: 'wing', hexer: 'eye' };

/* ------------------------------------------------------------------ */
/* Sceaux des ennemis                                                   */
/* ------------------------------------------------------------------ */

/**
 * Meuble de chaque ennemi (m), pastille propre (b, sinon celle du passif), champ inversé (inv : champ de suie,
 * meuble en os ; les créatures du Puits et les bêtes « noires »).
 */
const SIGILS = {
  // Catacombes
  rat_charnier: { m: 'rat' },
  squelette: { m: 'bones' },
  goule: { m: 'ghoul' },
  fossoyeur: { m: 'shovel' },
  feu_follet: { m: 'wisp' },
  gardien_ossuaire: { m: 'tower' },
  pretre_cendre: { m: 'censer' },
  roi_os: { m: 'skull' },
  // Carrières de craie
  tailleur_craie: { m: 'pick' },
  mineur_aveugle: { m: 'pick', inv: true },
  fossile: { m: 'ammonite' },
  pipistrelles: { m: 'bat' },
  contremaitre: { m: 'flag' },
  colosse_craie: { m: 'block' },
  dame_craie: { m: 'mask' },
  // Égouts de la Lèpre
  roi_rats: { m: 'rat', b: 'crown' },
  lepreux: { m: 'handbell', b: 'drop' },
  sangsue: { m: 'leech' },
  chien_noir: { m: 'hound', inv: true },
  pleureuse: { m: 'tear' },
  mere_boues: { m: 'waves', b: 'drop' },
  grand_vidangeur: { m: 'chain' },
  lepre_mere: { m: 'mushroom' },
  // Scriptorium noyé
  copiste_noye: { m: 'quill', b: 'wave' },
  enlumineur: { m: 'quill', b: 'coin' },
  reliure: { m: 'book' },
  archiviste: { m: 'scales' },
  censeur: { m: 'shears' },
  abbe_eaux: { m: 'cross' },
  // Jardin des gisants
  gisant: { m: 'gisant' },
  ronces: { m: 'briar' },
  jardinier: { m: 'shears', b: 'rose' },
  jumeaux: { m: 'twins' },
  veuve_lierre: { m: 'ivy' },
  ange_tombes: { m: 'wings' },
  gisante_roses: { m: 'rose' },
  // Clocher des Pendus
  pendu: { m: 'noose' },
  sonneur: { m: 'bell' },
  corbeaux: { m: 'raven' },
  gargouille: { m: 'wing' },
  heretique: { m: 'cross', b: 'flame' },
  bourdon: { m: 'bell', inv: true },
  carillonneur: { m: 'bells' },
  pere_pendus: { m: 'coffin' },
  // Forteresse de Sel
  statue_sel: { m: 'hood' },
  arbaletrier: { m: 'crossbow' },
  garde_saumure: { m: 'shield' },
  connetable: { m: 'tower' },
  saunier: { m: 'tear' },
  reine_sel: { m: 'salt' },
  // Cathédrale engloutie
  choriste_noye: { m: 'note', b: 'wave' },
  brochet_nef: { m: 'fish' },
  vitrail_vivant: { m: 'vitrail' },
  diacre_algues: { m: 'cross', b: 'wave' },
  eveque_noye: { m: 'mitre' },
  chose_benitier: { m: 'tentacle' },
  organiste: { m: 'organ' },
  // Le Puits
  ombre_fond: { m: 'hood', inv: true },
  echo_puits: { m: 'rings', inv: true },
  mains_den_bas: { m: 'hand', inv: true },
  remonteur: { m: 'winch', inv: true },
  sentinelle_fond: { m: 'shield', inv: true },
  mere_eaux_mortes: { m: 'waves', inv: true },
  celui_den_bas: { m: 'eye', inv: true },
  // Tripot (hors biome)
  tenancier: { m: 'die', b: 'coin' },
};

/** Biome d'origine de chaque ennemi : le premier biome (ordre du registre) qui le cite. */
const BIOME_OF = (() => {
  const out = {};
  for (const b of Object.values(BIOMES)) {
    const en = b.enemies ?? {};
    const ids = [...(en.normal ?? []), ...(en.elite ?? []), ...(en.boss ? [].concat(en.boss) : [])];
    for (const id of ids) if (!out[id]) out[id] = b.id;
  }
  return out;
})();

/** Festons du bord d'un sceau de boss : n lobes entre les rayons r1 (creux) et r2 (bosse). */
function scallop(cx, cy, r1, r2, n) {
  let d = '';
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * 2 * Math.PI - Math.PI / 2;
    const am = a0 + Math.PI / n;
    const a1 = a0 + (2 * Math.PI) / n;
    const P0 = [cx + r1 * Math.cos(a0), cy + r1 * Math.sin(a0)];
    const Q = [cx + r2 * 1.06 * Math.cos(am), cy + r2 * 1.06 * Math.sin(am)];
    const P1 = [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1)];
    d += `${k ? '' : `M${f(P0[0])} ${f(P0[1])}`}Q${f(Q[0])} ${f(Q[1])} ${f(P1[0])} ${f(P1[1])}`;
  }
  return `${d}Z`;
}

export function enemySigil(enemyId, opts = {}) {
  const id = String(enemyId ?? '');
  const def = ENEMIES[id];
  const boss = opts.boss ?? def?.tier === 'boss';
  const elite = !boss && (opts.elite ?? def?.tier === 'elite');
  const spec = SIGILS[id] ?? { m: MOTIF_KEYS[hash(id) % MOTIF_KEYS.length] };
  const tint = BIOME_OF[id] ? biomeTint(BIOME_OF[id]) : GOLD;
  const field = spec.inv ? SUIE : BONE;
  const ink = spec.inv ? BONE : INK;
  const motif = MOTIFS[spec.m] ?? MOTIFS.skull;
  const passive = typeof def?.passive === 'string' ? def.passive : def?.passive?.kind;
  const badge = boss ? null : BADGES[spec.b ?? PASSIVE_BADGE[passive]];

  let body;
  if (boss) {
    body =
      ps(scallop(24, 26.5, 19.6, 21.2, 18), GOLD_L, INK, 1.8) +
      cs(24, 26.5, 17.2, INK, 1.6, field) +
      cs(24, 26.5, 15, tint, 1.4) +
      place(motif(ink, field), 24, 27, 0.9) +
      ps('M13.5 12.5L12 2.5l5.6 4.4L24 1l6.4 5.9L36 2.5l-1.5 10z', GOLD_L, INK, 1.6) +
      c(18, 9.6, 1.3, RUST) + c(24, 8.6, 1.5, RUST) + c(30, 9.6, 1.3, RUST);
  } else if (elite) {
    body =
      cs(24, 24, 22, INK, 2, RUST) +
      cs(24, 24, 18.2, INK, 1.6, field) +
      cs(24, 24, 16, tint, 1.4) +
      place(motif(ink, field), 24, 24, 0.95);
  } else {
    body = cs(24, 24, 21.6, INK, 2.4, field) + cs(24, 24, 18.6, tint, 1.6) + place(motif(ink, field), 24, 24, 1.05);
  }
  if (badge) body += cs(38.2, 38.2, 6.6, INK, 1.4, BONE) + `<g transform="translate(${f(38.2 - 6 * 0.9)} ${f(38.2 - 6 * 0.9)}) scale(0.9)">${badge}</g>`;
  const variant = boss ? 'boss' : elite ? 'elite' : 'normal';
  return svg('sigil', '0 0 48 48', body, { ...opts, cls: `oss-sigil-${variant}${opts.cls ? ` ${opts.cls}` : ''}` });
}

/* ------------------------------------------------------------------ */
/* Biomes                                                               */
/* ------------------------------------------------------------------ */

const BIOME_MOTIF = {
  catacombes: 'skull',
  carrieres: 'pick',
  egouts: 'rat',
  scriptorium: 'book',
  jardins: 'rose',
  clocher: 'bell',
  forteresse: 'tower',
  cathedrale: 'rosace',
  puits: 'well',
};

export function biomeTint(biomeId) {
  return TINTS[biomeId] ?? (BIOMES[biomeId]?.tint || TINT_DEFAULT);
}

export function biomeEmblem(biomeId, opts = {}) {
  const id = String(biomeId ?? '');
  const tint = biomeTint(id);
  const tier = Math.max(1, Math.min(4, Number(BIOMES[id]?.tier) || 1));
  const motif = MOTIFS[BIOME_MOTIF[id]] ?? MOTIFS.skull;
  let pips = '';
  for (let k = 0; k < tier; k++) pips += c(24 + (k - (tier - 1) / 2) * 5, 41.6, 1.4, BONE);
  const body =
    ps('M7 45V21C7 11 14.5 4.5 24 2.5 33.5 4.5 41 11 41 21v24z', tint, INK, 2.4) +
    s('M10.6 37.5V21.4c0-8 6-13.4 13.4-15.4 7.4 2 13.4 7.4 13.4 15.4v16.1', BONE, 0.9) +
    place(motif(BONE, tint), 24, 23, 0.95) +
    ps('M7 38h34v7H7z', INK, INK, 2.4) +
    pips;
  return svg('biome', '0 0 48 48', body, opts);
}

/* ------------------------------------------------------------------ */
/* Héritages : écu, émail et meuble                                     */
/* ------------------------------------------------------------------ */

const CRESTS = {
  fossoyeur: { m: 'shovel', field: BONE, ink: INK },
  apothicaire: { m: 'flask', field: VENIN, ink: BONE },
  parieur: { m: 'die', field: RUST, ink: BONE },
  usurier: { m: 'coins', field: GOLD_L, ink: INK },
  forgeron: { m: 'anvil', field: SUIE, ink: BONE },
  flagellant: { m: 'flail', field: BONE, ink: RUST_DEEP },
};

export function heritageCrest(heritageId, opts = {}) {
  const id = String(heritageId ?? '');
  const k = CRESTS[id] ?? { m: MOTIF_KEYS[hash(id) % MOTIF_KEYS.length], field: BONE, ink: INK };
  const body =
    ps('M6 4.5h36V22c0 11.5-8 18.5-18 22.5C14 40.5 6 33.5 6 22z', k.field, INK, 2.4) +
    s('M9.8 8.3h28.4V22c0 9.3-6.4 15.2-14.2 18.6C16.2 37.2 9.8 31.3 9.8 22z', k.ink, 0.9) +
    place(MOTIFS[k.m](k.ink, k.field), 24, 21.5, 0.92);
  return svg('crest', '0 0 48 48', body, opts);
}

/* ------------------------------------------------------------------ */
/* Icônes au trait : grille 24, trait 2,1, couleur du texte             */
/* ------------------------------------------------------------------ */

const FC = 'fill="currentColor" stroke="none"';
const dot = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${FC}/>`;
const line = (kind, body, opts) =>
  svg(kind, '0 0 24 24', `<g fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${body}</g>`, opts);

const HOURGLASS = `<path d="M6 3.5h12M6 20.5h12"/><path d="M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5"/><path d="M9.5 19.5h5L12 16z" ${FC}/>`;
const PURSE = `<path d="M9 7.5h6"/><path d="M9.5 7.5L7.5 4h9l-2 3.5"/><path d="M9.5 7.5C6.2 10 4.5 13 4.5 15.8a4.7 4.7 0 0 0 4.7 4.7h5.6a4.7 4.7 0 0 0 4.7-4.7c0-2.8-1.7-5.8-5-8.3"/>`;
const EYE = '<path d="M3 12c2.5-4 5.6-6 9-6s6.5 2 9 6c-2.5 4-5.6 6-9 6s-6.5-2-9-6z"/>';
const SMALL_FLAME = (cx, cy) => `<path d="M${cx} ${cy}c1.3 1.5 2 2.6 2 3.6a2 2 0 0 1-4 0c0-1 .7-2.1 2-3.6z" ${FC}/>`;

/*
 * Icônes des salles : des charges gravées, comme un bois d'imprimeur ou un meuble d'armoiries. Aplats d'encre
 * (currentColor) ajourés en evenodd (orbites, fente du heaume, porte, serrure), traits de 2,1 pour les fûts et les
 * fils. Même grille et même couleur que js/ui/icons.js ; les jours font 0,9 au moins, lisibles à 22 px.
 */
const EO = `fill-rule="evenodd" ${FC}`;
/** Épée posée en barre : lame pleine de la garde (8, 16) à la pointe (20,3 ; 3,7), garde, fusée, pommeau. */
const SWORD = `<path d="M7.65 14.65L17.15 5.15L20.3 3.7L18.85 6.85L9.35 16.35z" ${FC}/><path d="M5.9 13.9l4.2 4.2M7.6 16.4l-2.3 2.3"/>${dot(4.6, 19.4, 1.7)}`;
/** Petite flamme de cierge, pleine, centrée en x (pied en y + 4,3). */
const TAPER = (x, y) => `<path d="M${x} ${y}c1 1.2 1.5 2 1.5 2.8a1.5 1.5 0 0 1-3 0c0-.8.5-1.6 1.5-2.8z" ${FC}/>`;

const NODE_ICONS = {
  // combat : deux épées en sautoir
  combat: `${SWORD}<g transform="matrix(-1 0 0 1 24 0)">${SWORD}</g>`,
  // élite : heaume cornu, fente de vue et ventail ajourés
  elite: `<path d="M6 21V11.5a6 6 0 0 1 12 0V21zM7.9 12.2h8.2v1.9H7.9zM11.05 15.6h1.9v3.6h-1.9z" ${EO}/><path d="M6.4 10.4C4.3 9.4 3.4 7 3.9 4.2M17.6 10.4c2.1-1 3-3.4 2.5-6.2"/>`,
  // gardien : crâne plein couronné, orbites et nez ajourés
  boss: `<path d="M5.6 8.8L4.6 3.4l3.7 2.6L12 2.4l3.7 3.6 3.7-2.6-1 5.4z" ${FC}/><path d="M12 10.2c-3.9 0-6.5 2.4-6.5 5.5 0 2 .9 3.4 2.3 4.2v1.6h8.4v-1.6c1.4-.8 2.3-2.2 2.3-4.2 0-3.1-2.6-5.5-6.5-5.5zM7.9 15.3a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0zM12.7 15.3a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0zM12 17.3l-.9 1.6h1.8z" ${EO}/>`,
  // marchand : la balance, fléau, cordons et plateaux
  shop: `<path d="M12 4.6V20M8 20.5h8M4 7.5h16"/>${dot(12, 3.5, 1.5)}<path d="M4 7.5L2 13M4 7.5L6 13M20 7.5L18 13M20 7.5L22 13" stroke-width="1.3"/><path d="M1.5 13h5a2.5 2.5 0 0 1-5 0zM17.5 13h5a2.5 2.5 0 0 1-5 0z" ${FC}/>`,
  // forge : enclume pleine, marteau levé
  forge: `<path d="M3 11.5h13.5a3 3 0 0 1 3 3v.5h-3.3c-.9 0-1.7.8-1.7 2V18h2.5v3H7v-3h2.5v-1c0-1.5-3.3-2.2-6.5-5.5z" ${FC}/><path d="M13.4 1.9l4.6 4.6-1.6 1.6-4.6-4.6z" ${FC}/><path d="M14.6 5.3l-4.4 4.4"/>`,
  // autel : table de pierre à panneau, croix, deux cierges allumés
  event: `<path d="M12 3v8.5M9.3 5.8h5.4"/><path d="M5 9.5h2v4H5zM17 9.5h2v4h-2z" ${FC}/>${TAPER(6, 4.4)}${TAPER(18, 4.4)}<path d="M3 13.5h18v2.2H3zM5 15.7h14v5H5zM7.2 17.2h9.6v2H7.2z" ${EO}/>`,
  // coffre : couvercle bombé cerclé, caisse, serrure ajourée
  treasure: `<path d="M3.5 10.5v-1a5 5 0 0 1 5-5h7a5 5 0 0 1 5 5v1zM7.2 6h1.4v4.5H7.2zM15.4 6h1.4v4.5h-1.4z" ${EO}/><path d="M3.5 12h17v7a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19zM10.4 13.4h3.2v3.8h-3.2z" ${EO}/>`,
  // repos : chandelle sur son bougeoir
  rest: `<path d="M9.5 9.5h5v9h-5z" ${FC}/><path d="M7.5 18.5h9M5.5 20.5h13"/><path d="M12 2.2c1.6 1.9 2.4 3.2 2.4 4.3a2.4 2.4 0 0 1-4.8 0c0-1.1.8-2.4 2.4-4.3z" ${FC}/>`,
  // coffre maudit : coffre au trait, tête de mort sur la face, fumées
  cursed: `<path d="M3.5 12v-1a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4v1z"/><path d="M3.5 12h17v7a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z"/><path d="M12 13.7c-1.8 0-3 1.1-3 2.5 0 .9.4 1.5 1.1 1.9V19h3.8v-.9c.7-.4 1.1-1 1.1-1.9 0-1.4-1.2-2.5-3-2.5zM10 16.2a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0zM12.4 16.2a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0z" ${EO}/><path d="M9 1.8c-1.2 1.2 1 2 0 3.4M15 1.8c1.2 1.2-1 2 0 3.4" stroke-width="1.5"/>`,
  // sanctuaire : chapelle pleine, croix au faîte, porte et oculus ajourés
  sanctuary: `<path d="M12 1.8v4M10.2 3.6h3.6"/><path d="M4.5 21v-9.2L12 7l7.5 4.8V21zM10 21v-3.6a2 2 0 0 1 4 0V21zM10.7 12.6a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0z" ${EO}/>`,
  // tripot : cornet de cuir cerclé, deux dés qui roulent
  gamble: `<path d="M3.5 7.5h8l-1.3 13H4.8zM4.6 11h6.2v1H4.6zM5 16h5v1H5z" ${EO}/><path d="M2.8 7.5h9.4"/><g transform="rotate(18 17 15.5)"><path d="M13.6 12.1h6.8v6.8h-6.8zM14.35 13.7a.85.85 0 1 0 1.7 0a.85.85 0 1 0-1.7 0zM16.15 15.5a.85.85 0 1 0 1.7 0a.85.85 0 1 0-1.7 0zM17.95 17.3a.85.85 0 1 0 1.7 0a.85.85 0 1 0-1.7 0z" ${EO}/></g><g transform="rotate(-20 18 5.5)"><path d="M15.7 3.2h4.6v4.6h-4.6zM16.4 4.6a.7.7 0 1 0 1.4 0a.7.7 0 1 0-1.4 0zM18.2 6.4a.7.7 0 1 0 1.4 0a.7.7 0 1 0-1.4 0z" ${EO}/></g>`,
  // le Passeur : barque, lanterne pendue à sa potence, gaffe, eau noire
  passeur: `<path d="M2.5 14.5h19l-3.2 4.5H5.7z" ${FC}/><path d="M6.5 14.5v-10h3v2.2M17.8 3.2l-2.6 11.3"/><path d="M8.2 6.7h2.6v3.8H8.2zM8.9 7.6h1.2v2H8.9z" ${EO}/><path d="M3 21.6c1.5-.9 3-.9 4.5 0s3 .9 4.5 0 3-.9 4.5 0 3 .9 4.5 0" stroke-width="1.5"/>`,
};

export function nodeIcon(kind, opts = {}) {
  const k = NODE_ICONS[kind] ? kind : 'event';
  return line('node', NODE_ICONS[k], { ...opts, cls: `oss-node-${k}${opts.cls ? ` ${opts.cls}` : ''}` });
}

/** Reliques : l'objet lui-même, en une silhouette au trait. */
const RELIC_ICONS = {
  crane_fele: `<path d="M12 3.5c-4.4 0-7.5 3-7.5 7 0 2.4 1.1 4.2 2.8 5.2v4.8h9.4v-4.8c1.7-1 2.8-2.8 2.8-5.2 0-4-3.1-7-7.5-7z"/>${dot(9.2, 11.2, 1.6)}${dot(14.8, 11.2, 1.6)}<path d="M10.6 20.5v-2.2M13.4 20.5v-2.2"/><path d="M13 3.6l-1.4 2.6 1.6 1.4-.8 1.8" stroke-width="1.4"/>`,
  chope: '<path d="M5.5 7v11.5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V7"/><path d="M5.5 7h3.3l1.2 1.8L11.2 7h4.3"/><path d="M15.5 9.5h1.7a2.3 2.3 0 0 1 2.3 2.3v2.4a2.3 2.3 0 0 1-2.3 2.3h-1.7"/><path d="M5.5 11.5h10"/>',
  main_cinq: '<path d="M8 13V5.8a1.3 1.3 0 0 1 2.6 0V11M10.6 10.5V4.5a1.3 1.3 0 0 1 2.6 0V11M13.2 10.5V5.5a1.3 1.3 0 0 1 2.6 0V12M15.8 11.5V8a1.3 1.3 0 0 1 2.6 0v6.5c0 3.6-2.4 6-5.8 6h-1.1c-2.2 0-3.6-.9-4.8-2.4L4 14.2c-.7-.9.3-2.1 1.3-1.5L8 14.5"/>',
  lanterne: `<path d="M10 5.5a2 2 0 0 1 4 0"/><path d="M7.5 8.5L9 5.5h6l1.5 3z"/><path d="M8 8.5h8v12H8zM6.5 20.5h11"/>${SMALL_FLAME(12, 11)}`,
  dent_rat: '<path d="M8.5 3.5h7v3.5c0 5.6-1.4 10.4-3.5 13.5C9.9 17.4 8.5 12.6 8.5 7z"/><path d="M8.5 7h7"/>',
  sablier: HOURGLASS,
  corde: '<ellipse cx="11" cy="8.5" rx="6.5" ry="3.5"/><ellipse cx="11" cy="8.5" rx="2.6" ry="1.2"/><path d="M4.5 8.5v3.5c0 1.9 2.9 3.5 6.5 3.5s6.5-1.6 6.5-3.5V8.5"/><path d="M17.5 12.5c1.5.8 2 2.2 1.4 3.6l-1.4 4.4"/>',
  osselets: `<path d="M8.5 8h7M9 8L7.5 4.5h9L15 8"/><path d="M9 8c-3 2-4.5 4.5-4.5 7a5.5 5.5 0 0 0 5.5 5.5h4a5.5 5.5 0 0 0 5.5-5.5c0-2.5-1.5-5-4.5-7"/><path d="M9.5 15.5h5"/>${dot(9, 14.5, 1.1)}${dot(9, 16.5, 1.1)}${dot(15, 14.5, 1.1)}${dot(15, 16.5, 1.1)}`,
  ecu: `<path d="M5 4.5h14v3l-1.6 1.2L19 10c0 5.3-3 9-7 10.5-4-1.5-7-5.2-7-10.5z"/>${dot(12, 12, 1.7)}`,
  bourse: `${PURSE}${dot(12, 15.2, 1.4)}${dot(20.6, 21, 1.2)}`,
  linceul: '<path d="M6 3.5h12l1.5 17h-15z"/><path d="M9.6 3.5l-1 17M14.4 3.5l1 17"/>',
  gants: '<path d="M4 20.5V13a3 3 0 0 1 6 0v7.5z"/><path d="M4 15.5c-1.4-.3-2-1.6-1.4-2.8"/><path d="M13.5 16.5V9a3 3 0 0 1 6 0v7.5z"/><path d="M19.5 11.5c1.4-.3 2-1.6 1.4-2.8"/><path d="M4 18h6M13.5 14h6"/>',
  compas: '<circle cx="12" cy="4.8" r="1.6"/><path d="M11.2 6.4L6 20.5M12.8 6.4l5.2 14.1"/><path d="M7.8 15.5a9 9 0 0 0 8.4 0"/>',
  clou: '<path d="M6.5 4h11"/><path d="M10.4 4h3.2L12 20.5z"/>',
  escarcelle: '<path d="M3 5.5h18"/><path d="M4.5 9.5h15v8a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z"/><path d="M4.5 9.5c0-2.5 3.4-4 7.5-4s7.5 1.5 7.5 4L12 14z"/>',
  herbier: '<path d="M12 21V5"/><path d="M12 9c-2.8 0-4.5-1.5-5-4 2.8 0 4.5 1.5 5 4zM12 13c2.8 0 4.5-1.5 5-4-2.8 0-4.5 1.5-5 4zM12 17c-2.8 0-4.5-1.5-5-4 2.8 0 4.5 1.5 5 4z"/>',
  fiole_venin: `<path d="M9.5 3.5h5M10.5 3.5v4.2C7.6 8.8 6 11.2 6 14a6 6 0 0 0 12 0c0-2.8-1.6-5.2-4.5-6.3V3.5"/><path d="M7.4 14.6h9.2a4.6 4.6 0 0 1-9.2 0z" ${FC}/>`,
  meche: `<path d="M4 20.5c3-1 4.5-3.5 5.5-6.5s3-5.5 6-6.5"/><path d="M18 2.5v1.6M18 7.9v1.6M14.5 6h1.6M19.9 6h1.6"/>${dot(18, 6, 1.4)}`,
  pain_noir: '<path d="M3.5 15c0-4.5 3.8-8 8.5-8s8.5 3.5 8.5 8v1.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M8.5 9.5l-1.5 3M12.5 8.5l-1.5 3.5M16.5 9.5L15 13"/>',
  rondache: `<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/>${dot(12, 6, 1)}${dot(18, 12, 1)}${dot(12, 18, 1)}${dot(6, 12, 1)}`,
  chapelet: `${Array.from({ length: 10 }, (_, k) => {
    const a = ((k * 36 + 108) * Math.PI) / 180;
    return dot(f(12 + 5.6 * Math.cos(a)), f(8.6 + 5.6 * Math.sin(a)), 1.25);
  }).join('')}<path d="M12 15.4v6M9.8 17.8h4.4"/>`,
  braise_atre: '<path d="M12 3.5c2.6 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1.4-4 4-7z"/><path d="M3.5 20.5c1-2.5 3-3.5 5-2.8 1.2-1.6 4.8-1.6 6 0 2-.7 4 .3 5 2.8z"/>',
  clochette: `<path d="M12 4v3.5"/><path d="M6.5 17.5c0-6 2-10 5.5-10s5.5 4 5.5 10"/><path d="M4.5 17.5h15"/>${dot(12, 20.2, 1.5)}${dot(12, 3.2, 1.5)}`,
  registre: '<path d="M5.5 3.5h11a2 2 0 0 1 2 2v15h-11a2 2 0 0 1-2-2z"/><path d="M5.5 18.5a2 2 0 0 1 2-2h11"/><path d="M9 7.5h6M9 10.5h6M9 13.5h4"/>',
  cotte: '<path d="M8 3.5l-4.5 3 1.5 4 2-.8v10.8h10V9.7l2 .8 1.5-4-4.5-3c-.5 1.5-2 2.5-4 2.5s-3.5-1-4-2.5z"/><path d="M7 13h4M7 16.5h10"/><circle cx="14.2" cy="12.6" r="1.3"/>',
  tambour: '<ellipse cx="12" cy="7.5" rx="7.5" ry="3"/><path d="M4.5 7.5v9c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-9"/><path d="M5.5 11.5l3.2 6.6 3.3-7 3.3 7 3.2-6.6"/>',
  balance: `${dot(12, 3.5, 1.3)}<path d="M12 4.5v16M8 20.5h8M4.5 7h15"/><path d="M4.5 7L2 13M4.5 7L7 13M19.5 7L17 13M19.5 7L22 13"/><path d="M1.5 13h6a3 3 0 0 1-6 0zM16.5 13h6a3 3 0 0 1-6 0z"/>`,
  grimoire_ronge: '<path d="M5.5 3.5h11a2 2 0 0 1 2 2v6.5a2 2 0 0 0 0 4v4.5h-11a2 2 0 0 1-2-2z"/><path d="M5.5 18.5a2 2 0 0 1 2-2h8"/><path d="M9 7.5h5"/>',
  tison: '<path d="M5.5 21l6.5-9"/><path d="M12 12c-2.5-1.5-3-4-1.5-6.5.5 1.2 1.3 1.8 2.2 2 0-2 .8-3.6 2.4-5 .3 2.3 1.6 3.6 2.4 5.2 1 2.2.2 4.4-2 5.4-1.2.5-2.4.3-3.5-1.1z"/>',
  saignee: `<path d="M4 20l7.5-7.5"/><path d="M11.5 12.5c1-3.5 4-6.5 8.5-8.5-2 4.5-5 7.5-8.5 8.5z"/><path d="M6.5 4.5c1.4 1.8 2.1 3 2.1 4a2.1 2.1 0 0 1-4.2 0c0-1 .7-2.2 2.1-4z" ${FC}/>`,
  soufflet: `<path d="M5 4.5h14c0 6-3 10.5-7 12.5-4-2-7-6.5-7-12.5z"/><path d="M12 17v4M7 4.5L5.5 2M17 4.5L18.5 2"/>${dot(12, 9.5, 1.5)}`,
  mortier: `<path d="M4 11.5h16c0 4.5-3.5 8-8 8s-8-3.5-8-8z"/><path d="M8.5 20.5h7"/><path d="M13 11.5l5.2-7.6"/>${dot(18.8, 3.2, 1.6)}`,
  chandelier: `<path d="M12 21v-9M8.5 21h7M6.5 10v1a5.5 5.5 0 0 0 11 0v-1"/><path d="M5 6.5h3V10H5zM16 6.5h3V10h-3z"/>${dot(6.5, 4.2, 1.2)}${dot(17.5, 4.2, 1.2)}`,
  stigmate: `<circle cx="12" cy="12" r="3.4"/>${dot(12, 12, 1.4)}<path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>`,
  sceau_marchand: '<path d="M10 3.5h4v5h-4z"/><path d="M7 8.5h10l1.5 4h-13z"/><ellipse cx="12" cy="18.5" rx="6" ry="2"/>',
  suaire: `<path d="M5.5 3.5h13v17h-13z"/>${dot(10, 10, 1.1)}${dot(14, 10, 1.1)}<path d="M10.5 14.5c1 .7 2 .7 3 0"/>`,
  oeil_borgne: `${EYE}<path d="M4 4.5l16 15"/><ellipse cx="12" cy="12" rx="3.6" ry="3" ${FC}/>`,
  couronne_pendu: '<path d="M5 12L4 5l4 3 4-4.5L16 8l4-3-1 7z"/><path d="M5 14.5h14"/><path d="M12 14.5v2"/><ellipse cx="12" cy="19.2" rx="2.4" ry="2.1"/>',
  masque_bouffon: `<path d="M4 18.5c1-5 0-9-1.5-11.5 3.5.5 6.5 3 7.5 6.5L12 6.5l2 7c1-3.5 4-6 7.5-6.5-1.5 2.5-2.5 6.5-1.5 11.5z"/><path d="M4 18.5h16"/>${dot(2.5, 5.4, 1.4)}${dot(12, 4.4, 1.4)}${dot(21.5, 5.4, 1.4)}`,
  glas: `<path d="M8 3.5h8M12 3.5V5"/><path d="M5.5 17.5V12a6.5 6.5 0 0 1 13 0v5.5l1.5 1.5H4z"/>${dot(12, 21.2, 1.5)}`,
  calice_noir: `<path d="M6.5 4h11v2.5a5.5 5.5 0 0 1-11 0z" fill="currentColor"/><path d="M12 12v8.5M8 20.5h8M10.5 16.5h3"/>`,
  crane_jumeau: `<path d="M12 9.5C11.5 6.5 9.8 4.5 7.5 4.5 4.9 4.5 3 6.6 3 9.5c0 2 .9 3.4 2.2 4.2v3.8h13.6v-3.8c1.3-.8 2.2-2.2 2.2-4.2 0-2.9-1.9-5-4.5-5-2.3 0-4 2-4.5 5z"/>${dot(6.3, 10.6, 1.25)}${dot(9.4, 10.6, 1.15)}${dot(14.6, 10.6, 1.15)}${dot(17.7, 10.6, 1.25)}<path d="M8.5 20.5v-3M12 20.5v-3M15.5 20.5v-3"/>`,
  fournaise: `<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.6c0 5.6-7.5 10.2-7.5 10.2z"/>${SMALL_FLAME(12, 10.4)}`,
  ostensoir: `<circle cx="12" cy="8.5" r="3.2"/>${dot(12, 8.5, 1.1)}<path d="M12 2v1.4M12 13.6V20.5M5.5 8.5h1.4M17.1 8.5h1.4M7.4 3.9l1 1M15.6 12.1l1 1M16.6 3.9l-1 1M8.4 12.1l-1 1"/><path d="M8.5 20.5h7M10.5 16.8h3"/>`,
  couronne_or: '<path d="M4.5 14.5L3.5 6l4.5 3.5L12 4l4 5.5L20.5 6l-1 8.5z"/><path d="M7.5 14.5v3.5M12 14.5v5.5M16.5 14.5v2.5"/>',
};

/** Repli par famille d'effet (relique absente du dessin) : selon le premier crochet du registre. */
const RELIC_FAMILY = [
  ['onCombatStart', 'fiole_venin'],
  ['onHotDice', 'braise_atre'],
  ['onBust', 'crane_fele'],
  ['onTurnStart', 'ecu'],
  ['onCombatWon', 'bourse'],
  ['onCombo', 'osselets'],
  ['onBank', 'escarcelle'],
];

export function relicIcon(relicId, opts = {}) {
  const id = String(relicId ?? '');
  let key = RELIC_ICONS[id] ? id : null;
  if (!key) {
    const def = RELICS[id];
    key = (def && RELIC_FAMILY.find(([hook]) => typeof def[hook] === 'function')?.[1]) || 'osselets';
  }
  return line('relic', RELIC_ICONS[key], opts);
}

/** Runes : une pierre levée, son signe gravé. */
const RUNE_STONE = '<path d="M8 3H16.5A2.5 2.5 0 0 1 19 5.5V18.5A2.5 2.5 0 0 1 16.5 21H7.5A2.5 2.5 0 0 1 5 18.5V6z"/>';
const RUNE_SIGNS = {
  rune_fer: '<path d="M12 7v11M12 12.2L8.6 7.6M12 12.2l3.4-4.6"/>',
  rune_sel: '<path d="M8.6 7.5l6.8 10M15.4 7.5l-6.8 10"/>',
  rune_taille: '<path d="M12 7v11M8.6 14.6L12 18l3.4-3.4"/>',
  rune_cuivre: `<circle cx="12" cy="12.5" r="3.6"/>${dot(12, 12.5, 1.2)}`,
  rune_verre: '<path d="M12 7l4 5.5-4 5.5-4-5.5z"/>',
  rune_revenant: '<path d="M12 6.8l3.2 3.4-3.2 3.4-3.2-3.4zM8.8 18l3.2-4.4 3.2 4.4"/>',
  rune_braise: '<path d="M15 7l-6 5.5 6 5.5"/>',
  rune_cigue: `<path d="M12 18V9.5"/><path d="M12 13c-1.9-.2-3.2-1.4-3.4-3.3 1.9.2 3.2 1.4 3.4 3.3zM12 13c1.9-.2 3.2-1.4 3.4-3.3-1.9.2-3.2 1.4-3.4 3.3z"/>${dot(12, 7.6, 1.2)}`,
  rune_sang: '<path d="M12 7c2 2.6 3 4.4 3 6a3 3 0 0 1-6 0c0-1.6 1-3.4 3-6z"/>',
  rune_givre: '<path d="M12 7v11M8 9.6l8 5.8M16 9.6l-8 5.8"/>',
  rune_cendre: '<path d="M9 7v11M15 7v11M9 10.5l6 4"/>',
  rune_echo: '<path d="M8.5 7.5v10l7-10v10z"/>',
};

export function runeIcon(runeId, opts = {}) {
  const sign = RUNE_SIGNS[runeId] ?? dot(12, 12, 1.6);
  return line('rune', RUNE_STONE + sign, opts);
}

/* ------------------------------------------------------------------ */
/* Marques de trait : grille 16, couleurs propres, cerne d'encre        */
/* (reprennent le sens des styles du prototype : braise, verre teinté, */
/* or, garance, pierre, double liseré, croissant, givre, bile, entaille)*/
/* ------------------------------------------------------------------ */

const TRAIT_MARKS = {
  ardent:
    ps('M8 1.2c2.7 2.8 4.8 5.2 4.8 8a4.8 4.8 0 0 1-9.6 0c0-1.9 1-3.4 2.3-4.6.2 1.3.7 2.2 1.6 2.7C7.1 5.4 7.4 3.4 8 1.2z', RUST, INK, 1.1) +
    p('M8 8.8c1.1 1.2 1.8 2.2 1.8 3a1.8 1.8 0 0 1-3.6 0c0-.8.7-1.8 1.8-3z', GOLD_L),
  vitrail:
    p('M8 1.4V8H1.4z', GIVRE) + p('M8 1.4V8h6.6z', RUST) + p('M14.6 8H8v6.6z', GOLD_L) + p('M1.4 8H8v6.6z', VENIN) +
    ps('M8 1.4L14.6 8 8 14.6 1.4 8z', 'none', INK, 1.2) + s('M8 1.4v13.2M1.4 8h13.2', INK, 1),
  dore: cs(8, 8, 6.2, INK, 1.1, GOLD_L) + cs(8, 8, 3.6, GOLD, 1.3) + c(8, 8, 1.1, GOLD),
  sanglant:
    ps('M8 1.2c3 3.7 4.8 6.4 4.8 8.6a4.8 4.8 0 0 1-9.6 0c0-2.2 1.8-4.9 4.8-8.6z', SANG, INK, 1.1) + s('M5.9 10.2c0 1.2.6 2.1 1.5 2.4', BONE, 1),
  pierre: ps('M4.4 2.2h6.4l3.6 4.2-1.6 6.6-5.2 1.6-5.2-3.6.6-5.8z', CENDRE, INK, 1.1) + s('M7.6 3.2l1 3-2 2.2 1.4 3', INK, 0.9),
  echo: cs(8, 8, 6.3, INK, 1.5, BONE) + cs(8, 8, 3.5, RUST, 1.5) + c(8, 8, 1.1, INK),
  lunaire: ps('M10.2 2.2A6.2 6.2 0 1 0 10.2 13.8 7 7 0 0 1 10.2 2.2z', LUNE, INK, 1.1),
  givre: s('M8 1.6v12.8M2.5 4.8l11 6.4M13.5 4.8l-11 6.4', INK, 3) + s('M8 1.6v12.8M2.5 4.8l11 6.4M13.5 4.8l-11 6.4', GIVRE, 1.5) + c(8, 8, 1.4, BONE),
  venin: ps('M3.6 1.6h8.8c-.4 4.6-1.9 8-4.4 10.6C5.5 9.6 4 6.2 3.6 1.6z', BONE, INK, 1.1) + s('M8 3.4v5', VENIN, 1.2) + ps('M8 11.6c.9 1 1.3 1.6 1.3 2.1a1.3 1.3 0 0 1-2.6 0c0-.5.4-1.1 1.3-2.1z', VENIN, INK, 0.7),
  ecorche:
    ps('M2.2 9.8Q5.2 5.4 10.4 2.4 8 7.6 2.2 9.8z', SANG, INK, 0.9) + ps('M4.6 13.4Q8 8 13.6 5.4 10.8 10.6 4.6 13.4z', SANG, INK, 0.9),
};

export function traitMark(traitId, opts = {}) {
  const body = TRAIT_MARKS[traitId] ?? ps('M8 2l6 6-6 6-6-6z', BONE, INK, 1.1);
  return svg('trait', '0 0 16 16', body, opts);
}

/* ------------------------------------------------------------------ */
/* Portraits peints (img/ossuaire/**, WebP 384 × 384, fond transparent) */
/* ------------------------------------------------------------------ */
//
//   enemyPortrait(id, opts)      portrait d'un ennemi posé sur un médaillon qui dit son rang :
//                                normal  médaillon d'os cerné d'encre, filet du biome ;
//                                élite   double liseré rouille, fond ocre, petit ruban (l'affixe, ou « Élite ») ;
//                                boss    bord festonné d'or, couronne au-dessus, halo sombre, un peu plus grand.
//   heritagePortrait(id, opts)   portrait d'un héritage sur son écu (émail de heritageCrest)
//   npcPortrait(id, opts)        portrait d'un personnage (le Passeur) sur un médaillon d'os
//   rankBanner(html, rank)       nom sur une banderole rouille ourlée d'or (boss) ; sinon le nom tel quel
//   portraitUrl(kind, id)        URL du fichier (kind : enemy | heritage | npc)
//
//   opts = { size, rank, ribbon, unknown, lazy, alt, cls, sticker }
//     size     largeur de base en px (défaut : héritée de --oss-pt, 64 px) ; un boss la prend × 1,15
//     sticker  autocollant : la figure détourée seule, sans médaillon, couronne ni ruban, cernée d'une bordure blanche
//              qui suit sa silhouette (classe .is-sticker : drop-shadow blancs empilés, puis une ombre portée sombre,
//              css/ossuaire-kit.css). La boîte est carrée (size), l'image la remplit. Le repli (sceau SVG) est cerné
//              de même. Pour tout autre élément (img, svg) : la classe .oss-sticker, ou stickerCls.
//     rank     'normal' | 'elite' | 'boss' (défaut : tier du registre ENEMIES)
//     ribbon   élite : texte du ruban (l'affixe) ; false : pas de ruban ; absent : « Élite »
//     unknown  silhouette (brightness 0, opacité réduite) et « ? » : ennemi pas encore rencontré, héritage verrouillé
//     lazy     loading="lazy" (défaut : vrai ; faux là où l'image fait l'écran). Sans effet si l'image est déjà prête
//     alt      texte de remplacement (défaut : vide, le nom est affiché à côté)
//
// Repli : les images sont hors précache (sw.js les garde dès qu'elles ont été chargées, ici ou par js/ui/images.js). Si l'une échoue (hors ligne,
// fichier absent), un écouteur `error` en capture sur le document remplace tout le portrait par le dessin SVG
// (enemySigil, heritageCrest, médaillon du Passeur) et retient l'URL : les rendus suivants donnent directement le
// repli, si bien que morph ne fait pas revenir l'image cassée. Aucun gestionnaire en ligne.

const PORTRAIT_URLS = {
  enemy: (id) => new URL(`../../../img/ossuaire/monstres/${id}.webp`, import.meta.url).href,
  heritage: (id) => new URL(`../../../img/ossuaire/heritages/${id}.webp`, import.meta.url).href,
  npc: (id) => new URL(`../../../img/ossuaire/personnages/${id}.webp`, import.meta.url).href,
};
/** URL du portrait peint ; l'id est réduit aux caractères d'un nom de fichier. */
export function portraitUrl(kind, id) {
  const make = PORTRAIT_URLS[kind];
  if (!Object.hasOwn(PORTRAIT_URLS, kind)) return '';
  return make(String(id ?? '').replace(/[^\w-]/g, ''));
}

/** Portraits qui ont échoué dans cette page (URL) : rendus directement en repli. */
const FAILED = new Set();

/**
 * Chargement d'une peinture. Déjà prête (js/ui/images.js) : elle se dessine avec l'écran. Sinon : à la demande (lazy)
 * ou tout de suite, avant ce qui se prépare en fond, et elle entre en fondu (soft) si elle se fait attendre. `sync` : décodée avec l'écran dès qu'elle
 * est là, pour une petite image ; un grand décor le serait trop lentement.
 */
function loadAttrs(url, lazy, sync) {
  const ready = held(url);
  return `decoding="${ready || sync ? 'sync' : 'async'}"${ready ? '' : `${lazy ? ' loading="lazy"' : ''} fetchpriority="high"`} ${soft}`;
}
const escAttr = (x) => String(x ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** Fond du médaillon d'un ennemi selon son rang (grille 48, boss 48 × 56). */
function rankBack(rank, tint) {
  if (rank === 'boss') {
    return svg('ptback', '0 0 48 56',
      ps(scallop(24, 32, 21, 22.4, 18), GOLD_L, INK, 1.8) +
      cs(24, 32, 18.4, INK, 1.6, '#e3d2a8') +
      cs(24, 32, 16.2, tint, 1.3), { cls: 'oss-pt-back' });
  }
  if (rank === 'elite') {
    return svg('ptback', '0 0 48 48',
      cs(24, 24, 22.6, INK, 1.8, RUST) +
      cs(24, 24, 19.2, INK, 1.4, '#dcc28c') +
      cs(24, 24, 17.2, tint, 1.2), { cls: 'oss-pt-back' });
  }
  return svg('ptback', '0 0 48 48', cs(24, 24, 22, INK, 2.4, BONE) + cs(24, 24, 19, tint, 1.4), { cls: 'oss-pt-back' });
}
/** Couronne du boss, devant le portrait (fleurons rouille), grille 48 × 56 : le haut du festonné. */
const BOSS_CROWN = svg('ptcrown', '0 0 48 56',
  ps('M14.6 13.4L13 3.2l5.6 4.4L24 1.4l5.4 6.2L35 3.2l-1.6 10.2z', GOLD_L, INK, 1.6) +
  s('M15.2 10.6h17.6', INK, 1) +
  c(18.6, 7.6, 1.25, RUST) + c(24, 6.4, 1.45, RUST) + c(29.4, 7.6, 1.25, RUST), { cls: 'oss-pt-crown' });

const RANKS = new Set(['normal', 'elite', 'boss']);

/** Enveloppe commune : fond, image (ou silhouette), devant, ruban. */
function portrait(kind, id, o, parts) {
  const url = portraitUrl(kind, id);
  const size = Number(o.size) > 0 ? Math.round(Number(o.size)) : null;
  const lazy = o.lazy !== false;
  const cls = cleanCls(o.cls);
  const sticker = !!o.sticker;
  const state = JSON.stringify({ k: kind, id, o: { size, rank: o.rank ?? null, ribbon: o.ribbon ?? null, unknown: !!o.unknown, lazy, alt: o.alt ?? '', cls, sticker } });
  const head = `<span class="oss-pt oss-pt-${kind} is-${sticker ? 'sticker' : parts.variant}${o.unknown ? ' is-unknown' : ''}${cls ? ` ${cls}` : ''}`;
  const style = size ? ` style="--oss-pt:${size}px"` : '';
  if (!url || FAILED.has(url)) return `${head} is-fallback"${style}>${parts.fallback()}${sticker ? '' : parts.after ?? ''}</span>`;
  const px = size ?? 64;
  const img = `<img class="oss-pt-img" data-oss-portrait="${kind}" data-id="${escAttr(id)}" src="${escAttr(url)}" alt="${escAttr(o.alt ?? '')}" width="${px}" height="${px}" ${loadAttrs(url, lazy, true)} draggable="false">`;
  const q = o.unknown ? '<span class="oss-pt-q">?</span>' : '';
  if (sticker) return `${head}" data-oss-pt="${escAttr(state)}"${style}>${img}${q}</span>`;
  return `${head}" data-oss-pt="${escAttr(state)}"${style}>${parts.back}${img}${parts.front ?? ''}${q}${parts.after ?? ''}</span>`;
}

/** Classe de l'autocollant (bordure blanche qui suit la silhouette, ombre portée) pour une image ou un dessin. */
export const stickerCls = 'oss-sticker';

function ribbonHtml(rank, ribbon) {
  if (rank !== 'elite' || ribbon === false) return '';
  const text = typeof ribbon === 'string' && ribbon.trim() ? ribbon.trim() : 'Élite';
  return `<span class="oss-pt-rib">${escAttr(text)}</span>`;
}

export function enemyPortrait(enemyId, opts = {}) {
  const id = String(enemyId ?? '');
  const def = ENEMIES[id];
  const rank = RANKS.has(opts.rank) ? opts.rank : def?.tier === 'boss' ? 'boss' : def?.tier === 'elite' ? 'elite' : 'normal';
  const tint = BIOME_OF[id] ? biomeTint(BIOME_OF[id]) : GOLD;
  const after = ribbonHtml(rank, opts.ribbon);
  return portrait('enemy', id, { ...opts, rank }, {
    variant: rank,
    back: rankBack(rank, tint),
    front: rank === 'boss' ? BOSS_CROWN : '',
    after,
    fallback: () => (opts.unknown
      ? `<span class="oss-pt-q is-alone">?</span>`
      : enemySigil(id, { boss: rank === 'boss', elite: rank === 'elite', cls: 'oss-pt-fb' })),
  });
}

export function heritagePortrait(heritageId, opts = {}) {
  const id = String(heritageId ?? '');
  const k = CRESTS[id] ?? { field: BONE, ink: INK };
  const back = svg('ptback', '0 0 48 48',
    ps('M6 4.5h36V22c0 11.5-8 18.5-18 22.5C14 40.5 6 33.5 6 22z', k.field, INK, 2.4) +
    s('M9.8 8.3h28.4V22c0 9.3-6.4 15.2-14.2 18.6C16.2 37.2 9.8 31.3 9.8 22z', k.ink, 0.9), { cls: 'oss-pt-back' });
  return portrait('heritage', id, opts, {
    variant: 'crest',
    back,
    fallback: () => heritageCrest(id, { cls: 'oss-pt-fb' }),
  });
}

export function npcPortrait(npcId, opts = {}) {
  const id = String(npcId ?? '');
  const back = svg('ptback', '0 0 48 48', cs(24, 24, 22, INK, 2.4, BONE) + cs(24, 24, 19, GIVRE, 1.4), { cls: 'oss-pt-back' });
  return portrait('npc', id, opts, {
    variant: 'normal',
    back,
    fallback: () => `${back}<span class="oss-pt-fbico" style="color:${INK}">${nodeIcon(id, { cls: 'oss-pt-fb' })}</span>`,
  });
}

/** Nom d'un ennemi selon son rang : sur une banderole pour un boss. `html` est déjà échappé. */
export function rankBanner(html, rank) {
  return rank === 'boss' ? `<span class="oss-pt-banner">${html}</span>` : html;
}

/* ------------------------------------------------------------------ */
/* Décors et lieux peints (img/ossuaire/biomes, img/ossuaire/scenes)    */
/* ------------------------------------------------------------------ */
// biomeArt(biomeId, opts) / sceneArt(sceneId, opts) rendent
//   <span class="oss-pic oss-pic-biome|scene is-sm|lg …" data-oss-pic="…"><img class="oss-pic-img" …></span>
// La boîte se dimensionne en CSS (ossuaire-kit.css, .oss-pic : l'image la couvre, object-fit) ; le contexte lui donne
// sa forme (bandeau, vignette, médaillon). Images hors précache : préparées par l'écran d'avant (ahead.js), sinon chargées
// à la demande sur un fond d'attente flou (flou.js). Repli (hors ligne, fichier absent) : le même écouteur `error` en capture que les portraits
// remplace la boîte par un champ teinté portant le dessin SVG du lieu (emblème du biome, icône de la salle),
// avec la classe is-fallback ; l'URL est retenue, les rendus suivants donnent le repli directement.
//   opts = { size: 'sm'|'lg' (biome seulement, défaut 'lg'), cls, alt (défaut ''), lazy (défaut vrai), pos (object-position) }

const ART_DIR = {
  biome: (id, size) => new URL(`../../../img/ossuaire/biomes/${id}${size === 'sm' ? '-sm' : ''}.webp`, import.meta.url).href,
  scene: (id) => new URL(`../../../img/ossuaire/scenes/${id}.webp`, import.meta.url).href,
};
const fileId = (id) => String(id ?? '').replace(/[^\w-]/g, '');
/** Taille des fichiers (attributs width/height : la boîte garde son rapport avant le chargement). */
const PIC_SIZE = { lg: [1280, 853], sm: [480, 320], scene: [484, 360] };

/** Les lieux peints : un par évènement d'autel, puis la chapelle, le sanctuaire et les deux fins. */
export const SCENE_IDS = Object.freeze([...Object.keys(EVENTS).map((id) => `event-${id}`), 'chapelle', 'sanctuaire', 'fin-victoire', 'fin-defaite']);

export function biomeArtUrl(biomeId, size = 'lg') {
  return ART_DIR.biome(fileId(biomeId), size === 'sm' ? 'sm' : 'lg');
}
export function sceneArtUrl(sceneId) {
  return ART_DIR.scene(fileId(sceneId));
}

/** Dessin de repli d'un lieu : l'icône de sa salle (couleur du texte). */
function sceneGlyph(id) {
  const kind = id.startsWith('event-') ? 'event' : id === 'sanctuaire' ? 'sanctuary' : id === 'chapelle' ? 'rest' : id === 'fin-victoire' ? 'boss' : id === 'fin-defaite' ? 'combat' : 'event';
  return nodeIcon(kind, { size: 40, cls: 'oss-pic-fbico' });
}

function picture(kind, id, o, url, dims, fallback, tint) {
  const cls = cleanCls(o.cls);
  const size = kind === 'biome' ? (o.size === 'sm' ? 'sm' : 'lg') : 'scene';
  const lazy = o.lazy !== false;
  const pos = typeof o.pos === 'string' && /^[\d.% a-z-]+$/i.test(o.pos) ? o.pos : '';
  const head = `<span class="oss-pic oss-pic-${kind} is-${size}${cls ? ` ${cls}` : ''}`;
  const vars = `--oss-tint:${tint}${pos ? `;--oss-pic-pos:${pos}` : ''}`;
  if (FAILED.has(url)) return `${head} is-fallback" style="${vars}"><span class="oss-pic-fb" aria-hidden="true">${fallback()}</span></span>`;
  // fond d'attente : la même image, minuscule et floue, cadrée pareil
  const wait = Object.hasOwn(FLOU, id) ? `;background-image:url(data:image/png;base64,${FLOU[id]});background-size:cover;background-position:var(--oss-pic-pos,50% 50%)` : '';
  const style = ` style="${vars}${wait}"`;
  const state = JSON.stringify({ k: kind, id, o: { size: o.size ?? null, cls, alt: o.alt ?? '', lazy, pos } });
  const img = `<img class="oss-pic-img" data-oss-picimg="${kind}" src="${escAttr(url)}" alt="${escAttr(o.alt ?? '')}" width="${dims[0]}" height="${dims[1]}" ${loadAttrs(url, lazy, size !== 'lg')} draggable="false">`;
  return `${head}" data-oss-pic="${escAttr(state)}"${style}>${img}</span>`;
}

/** Décor peint d'un biome. */
export function biomeArt(biomeId, opts = {}) {
  const id = fileId(biomeId);
  const size = opts.size === 'sm' ? 'sm' : 'lg';
  return picture('biome', id, opts, biomeArtUrl(id, size), PIC_SIZE[size], () => biomeEmblem(id, { size: 44, cls: 'oss-pic-fbemb' }), biomeTint(id));
}

/** Vignette peinte d'un lieu (SCENE_IDS). */
export function sceneArt(sceneId, opts = {}) {
  const id = fileId(sceneId);
  return picture('scene', id, opts, sceneArtUrl(id), PIC_SIZE.scene, () => sceneGlyph(id), CENDRE);
}

/** Vignette d'un évènement d'autel. */
export const eventScene = (eventId, opts = {}) => sceneArt(`event-${fileId(eventId)}`, opts);

/** Repli : une image de portrait qui échoue laisse place au dessin SVG (délégation en capture, une seule fois). */
function onPortraitError(ev) {
  const img = ev.target;
  if (img && img.tagName === 'IMG' && img.hasAttribute('data-oss-picimg')) return onPictureError(img);
  if (!img || img.tagName !== 'IMG' || !img.hasAttribute('data-oss-portrait')) return;
  const box = img.closest('[data-oss-pt]');
  const src = img.getAttribute('src');
  if (src) FAILED.add(src);
  if (!box) return;
  let st = null;
  try {
    st = JSON.parse(box.getAttribute('data-oss-pt'));
  } catch {
    st = null;
  }
  const make = { enemy: enemyPortrait, heritage: heritagePortrait, npc: npcPortrait }[st?.k];
  if (!make) {
    img.remove();
    return;
  }
  const t = document.createElement('template');
  t.innerHTML = make(st.id, st.o);
  const next = t.content.firstElementChild;
  if (next) box.replaceWith(next);
}
/** Repli d'un décor ou d'un lieu : la boîte est refaite en repli (champ teinté, dessin SVG). */
function onPictureError(img) {
  const src = img.getAttribute('src');
  if (src) FAILED.add(src);
  const box = img.closest('[data-oss-pic]');
  let st = null;
  try {
    st = box ? JSON.parse(box.getAttribute('data-oss-pic')) : null;
  } catch {
    st = null;
  }
  const make = { biome: biomeArt, scene: sceneArt }[st?.k];
  if (!make) {
    img.remove();
    return;
  }
  const t = document.createElement('template');
  t.innerHTML = make(st.id, st.o);
  const next = t.content.firstElementChild;
  if (next) box.replaceWith(next);
}
if (typeof document !== 'undefined' && !globalThis.__ossPortraitErr) {
  globalThis.__ossPortraitErr = true;
  document.addEventListener('error', onPortraitError, true);
}

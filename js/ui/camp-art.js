// Campagne : illustrations façon enluminure (médaillon doré, fond losangé, silhouettes à l'encre rehaussées)
// et petites icônes (classes, lieux, reliques, cœur, bouclier, sceau). Tout en SVG, sans image à charger.
import { soft } from './images.js';

let uid = 0;

const INK = '#16110d';
const HI = '#e9dcbc'; // rehauts (parchemin)
const RED = '#c0392b';
const GOLD = '#e0b04a';
const STEEL = '#8d96a0';

/** Les créatures : du SVG dans un carré 120 × 120, centre vers (60, 62). */
const BEASTS = {
  loups: `
    <path d="M30 98c2-16 8-26 16-32l-6-12 8 4 2-10 6 9c8-2 16 2 20 8l10 4c3 2 2 5-1 6l-9 1c-2 6-6 10-12 12 4 6 6 13 6 20z" fill="#2a2320" opacity=".85"/>
    <path d="M44 100c0-18 6-30 16-36l-4-16 10 9 4-14 6 14c10 0 18 6 22 14l12 6c3 2 2 6-2 7l-12 1c-3 8-9 12-16 13 4 6 6 14 6 22z" fill="${INK}"/>
    <path d="M74 60l4 1M88 70c-4 1-8 1-12-1M64 74c4 4 8 6 14 6M58 84l6-4M60 92l6-5M66 98l5-6" stroke="${HI}" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>
    <circle cx="80" cy="62" r="2.2" fill="${RED}"/>
    <path d="M98 79l3 4 2-4" fill="${HI}"/>`,
  brigands: `
    <path d="M60 18c-18 0-28 16-28 34 0 8 2 14 4 18l-10 30h68l-10-30c2-4 4-10 4-18 0-18-10-34-28-34z" fill="${INK}"/>
    <path d="M60 28c-12 0-18 12-18 24 0 12 8 20 18 20s18-8 18-20c0-12-6-24-18-24z" fill="#050403"/>
    <path d="M44 48h32v8H44z" fill="#3a2a1e"/>
    <circle cx="53" cy="52" r="2" fill="${HI}"/><circle cx="67" cy="52" r="2" fill="${HI}"/>
    <path d="M36 40c6-14 16-20 24-20M84 40c-4-10-10-16-18-19" stroke="${HI}" stroke-width="1.3" fill="none" opacity=".6"/>
    <path d="M88 96l8-44 4 2-6 42z" fill="${STEEL}"/><path d="M92 54l10 2-1 4-10-2z" fill="${GOLD}"/>
    <path d="M30 96l10-22M80 96l-6-20" stroke="${HI}" stroke-width="1.2" opacity=".5"/>`,
  sanglier: `
    <path d="M100 72c0-18-14-34-34-36l-4-10-6 10c-6-6-14-8-20-4l6 8c-10 6-16 16-18 28l-8 4c-2 2-2 6 2 8l10 2c4 8 12 14 22 16l-2 12h40c4-10 12-22 12-38z" fill="${INK}"/>
    <path d="M30 78c-6-2-8-8-6-14 2 4 6 6 10 6" fill="none" stroke="${HI}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M36 82c-4 0-6-4-4-8" fill="none" stroke="${HI}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="46" cy="60" r="2.2" fill="${RED}"/>
    <path d="M62 30l4 6 4-7 3 7 4-6 3 7 5-5 2 7 5-4" fill="none" stroke="${HI}" stroke-width="1.4"/>
    <path d="M60 70c6 2 12 2 18-2M64 82c8 2 14 0 20-6M70 94c6-2 12-6 16-12" stroke="${HI}" stroke-width="1.2" fill="none" opacity=".7"/>`,
  chevalier_noir: `
    <path d="M58 10c-6 6-6 14-4 20l8-2c-2-6 0-12 4-16z" fill="${RED}"/>
    <path d="M36 30h48v46c0 8-10 16-24 18-14-2-24-10-24-18z" fill="${INK}"/>
    <path d="M36 30h48v6H36z" fill="#3b3f44"/>
    <path d="M42 50h36v4H42zM58 54h4v16h-4z" fill="#050505"/>
    <path d="M44 51h14M62 51h14" stroke="${RED}" stroke-width="1.2" opacity=".9"/>
    <g fill="${HI}" opacity=".7"><circle cx="46" cy="64" r="1"/><circle cx="50" cy="68" r="1"/><circle cx="46" cy="72" r="1"/><circle cx="74" cy="64" r="1"/><circle cx="70" cy="68" r="1"/><circle cx="74" cy="72" r="1"/></g>
    <path d="M40 34v38M80 34v38" stroke="${HI}" stroke-width="1.2" opacity=".45"/>
    <path d="M26 96c4-12 16-18 34-18s30 6 34 18z" fill="${INK}"/><path d="M40 92c6-6 12-8 20-8s14 2 20 8" stroke="${HI}" stroke-width="1.2" fill="none" opacity=".5"/>`,
  seigneur_brigand: `
    <path d="M26 40c10-10 22-14 34-14s24 4 34 14l-6 4H32z" fill="#3a1d14"/>
    <path d="M86 32c8-8 14-16 16-26-6 6-14 10-22 14z" fill="${RED}"/>
    <path d="M40 44h40c2 8 2 18-2 28-4 10-10 14-18 14s-14-4-18-14c-4-10-4-20-2-28z" fill="${INK}"/>
    <path d="M38 46l44 12" stroke="#000" stroke-width="3"/>
    <path d="M66 50c0 3 2 6 6 6s6-3 6-6z" fill="#000"/>
    <circle cx="51" cy="56" r="2.4" fill="${HI}"/><circle cx="51" cy="56" r="1" fill="${RED}"/>
    <path d="M44 72c4 18 10 26 16 26s12-8 16-26c-6 4-10 6-16 6s-10-2-16-6z" fill="#2a1a12"/>
    <path d="M50 78l4 14M60 80v16M70 78l-4 14" stroke="${HI}" stroke-width="1" opacity=".5"/>
    <path d="M30 40h60" stroke="${GOLD}" stroke-width="2.4"/><circle cx="60" cy="40" r="3" fill="${GOLD}"/>`,
  goules: `
    <path d="M60 22c-16 0-24 12-24 26 0 10 4 18 10 22l-2 8h32l-2-8c6-4 10-12 10-22 0-14-8-26-24-26z" fill="${INK}"/>
    <path d="M47 44c3-3 8-3 11 1-3 4-8 4-11-1zM62 45c3-4 8-4 11-1-3 5-8 5-11 1z" fill="#050403"/>
    <circle cx="52" cy="45" r="1.6" fill="#b6e36a"/><circle cx="68" cy="45" r="1.6" fill="#b6e36a"/>
    <path d="M50 62l3 4 3-4 3 4 3-4 3 4 3-4 2 4" fill="none" stroke="${HI}" stroke-width="1.4"/>
    <path d="M44 34c4-4 10-6 16-6M58 54l2 4" stroke="${HI}" stroke-width="1.1" fill="none" opacity=".6"/>
    <path d="M18 100l10-20 6 2-2-10 6 4 2-8 6 6v26zM102 100l-10-20-6 2 2-10-6 4-2-8-6 6v26z" fill="${INK}"/>
    <path d="M24 84l-4-6M30 78l-2-8M36 76l0-8M96 84l4-6M90 78l2-8M84 76v-8" stroke="${HI}" stroke-width="1.6" stroke-linecap="round"/>`,
  feux_follets: `
    <path d="M14 100c8-10 16-14 22-30 2 10 4 20 2 30zM90 100c2-12 6-22 12-28 2 8 0 20-4 28zM50 100c4-8 6-16 6-24 4 8 6 16 4 24z" fill="${INK}"/>
    <g><path d="M60 26c10 12 18 22 18 34a18 18 0 0 1-36 0c0-10 8-18 12-26 2 6 4 8 6 10 0-6 0-12 0-18z" fill="#7fe0d0" opacity=".85"/><path d="M60 46c6 6 8 10 8 16a8 8 0 0 1-16 0c0-4 4-8 8-16z" fill="#e9fff8"/><circle cx="56" cy="62" r="1.6" fill="${INK}"/><circle cx="64" cy="62" r="1.6" fill="${INK}"/></g>
    <g opacity=".75"><path d="M30 46c6 8 10 14 10 20a10 10 0 0 1-20 0c0-6 4-10 10-20z" fill="#7fe0d0"/><circle cx="27" cy="66" r="1.2" fill="${INK}"/><circle cx="33" cy="66" r="1.2" fill="${INK}"/></g>
    <g opacity=".7"><path d="M90 40c6 8 10 14 10 20a10 10 0 0 1-20 0c0-6 4-10 10-20z" fill="#7fe0d0"/><circle cx="87" cy="60" r="1.2" fill="${INK}"/><circle cx="93" cy="60" r="1.2" fill="${INK}"/></g>`,
  troll: `
    <path d="M88 20l10-4 6 10-6 4 4 60h-6l-4-60-6-2z" fill="#4a3424"/>
    <path d="M60 24c-22 0-32 16-32 34 0 10 4 18 8 24l-4 18h56l-4-18c4-6 8-14 8-24 0-18-10-34-32-34z" fill="${INK}"/>
    <path d="M42 46c4-4 10-4 14 0M64 46c4-4 10-4 14 0" stroke="${HI}" stroke-width="1.6" fill="none"/>
    <circle cx="49" cy="50" r="2" fill="#ffd24a"/><circle cx="71" cy="50" r="2" fill="#ffd24a"/>
    <path d="M54 52c-2 6-4 10 0 14 4 2 8 2 12 0 4-4 2-8 0-14" fill="#2c2420"/>
    <path d="M46 76l4-10 4 8M74 76l-4-10-4 8" fill="${HI}"/>
    <path d="M44 74c10 6 22 6 32 0" stroke="${HI}" stroke-width="1.3" fill="none"/>
    <path d="M32 40c4-6 10-10 16-12M30 66l6 2M90 66l-6 2" stroke="${HI}" stroke-width="1.1" opacity=".5"/>`,
  sorciere: `
    <path d="M60 4c-4 10-8 22-10 34l-22 4c-4 1-4 5 0 6l64-2c4-1 4-5 0-6l-20-4c-2-10-4-20-2-30-4 2-8 0-10-2z" fill="${INK}"/>
    <path d="M52 34h20v4H52z" fill="#5b2a6e"/><rect x="58" y="33" width="6" height="6" fill="${GOLD}"/>
    <path d="M44 50c0 0-2 8-2 12 0 4 2 8-12 18 8 2 14 0 18-2 2 8 8 14 16 14 12 0 18-12 18-26 0-8-2-14-4-16z" fill="${INK}"/>
    <path d="M32 80c6-2 10-6 12-10" stroke="${HI}" stroke-width="1.2" fill="none"/>
    <circle cx="56" cy="58" r="2" fill="#b6e36a"/>
    <path d="M78 50c6 10 6 30 2 46M84 50c8 12 8 34 4 48M72 52c2 14 0 30-4 44" stroke="${INK}" stroke-width="3" fill="none"/>
    <path d="M78 50c6 10 6 30 2 46" stroke="${HI}" stroke-width=".9" fill="none" opacity=".5"/>
    <path d="M96 30c4-2 8 0 10 2l4-2-2 4c2 2 0 6-4 6l-10-2z" fill="${INK}"/><circle cx="101" cy="31" r=".9" fill="${HI}"/>`,
  gargouilles: `
    <path d="M60 46L20 22l10 24-14 6 18 10zM60 46l40-24-10 24 14 6-18 10z" fill="#3c3a38"/>
    <path d="M30 30l12 14M90 30L78 44M24 50l14 4M96 50l-14 4" stroke="${HI}" stroke-width="1" opacity=".5"/>
    <path d="M44 34l4-14 6 12M76 34l-4-14-6 12" fill="${INK}"/>
    <path d="M60 30c-14 0-20 10-20 22 0 8 4 14 8 18l-4 30h32l-4-30c4-4 8-10 8-18 0-12-6-22-20-22z" fill="${INK}"/>
    <circle cx="53" cy="48" r="2.2" fill="#ff8a3d"/><circle cx="67" cy="48" r="2.2" fill="#ff8a3d"/>
    <path d="M52 62l2 4 2-4 2 4 2-4 2 4 2-4 2 4 2-4" stroke="${HI}" stroke-width="1.2" fill="none"/>
    <path d="M44 100l-6-10M76 100l6-10" stroke="${HI}" stroke-width="1.4"/>`,
  cultistes: `
    <path d="M38 30c-10 6-14 20-12 32l-8 38h40l-6-38c2-12-4-26-14-32z" fill="#3a1614"/>
    <path d="M82 30c-10 6-14 20-12 32l-6 38h40l-8-38c2-12-4-26-14-32z" fill="#3a1614"/>
    <path d="M60 14c-14 8-20 26-16 42l-10 44h52l-10-44c4-16-2-34-16-42z" fill="${INK}"/>
    <path d="M60 30c-6 4-8 12-8 18 0 6 4 10 8 10s8-4 8-10c0-6-2-14-8-18z" fill="#000"/>
    <circle cx="57" cy="47" r="1.4" fill="#ffb347"/><circle cx="63" cy="47" r="1.4" fill="#ffb347"/>
    <path d="M60 64c4 6 6 10 6 14a6 6 0 0 1-12 0c0-4 2-8 6-14z" fill="#ff8a3d"/><path d="M60 72c2 2 3 4 3 6a3 3 0 0 1-6 0c0-2 1-4 3-6z" fill="#ffe39a"/>
    <path d="M48 64c-2 14-4 26-8 36M72 64c2 14 4 26 8 36" stroke="${HI}" stroke-width="1" opacity=".5"/>`,
  liche: `
    <path d="M44 30l4-14 6 8 6-12 6 12 6-8 4 14z" fill="${GOLD}"/><circle cx="60" cy="16" r="2" fill="${RED}"/>
    <path d="M60 30c-14 0-22 10-22 24 0 8 4 14 10 18v8h24v-8c6-4 10-10 10-18 0-14-8-24-22-24z" fill="${HI}"/>
    <path d="M46 50c2-4 8-4 10 0-2 6-8 6-10 0zM64 50c2-4 8-4 10 0-2 6-8 6-10 0z" fill="${INK}"/>
    <circle cx="51" cy="51" r="1.6" fill="#8ff0ff"/><circle cx="69" cy="51" r="1.6" fill="#8ff0ff"/>
    <path d="M58 58l2 6 2-6z" fill="${INK}"/>
    <path d="M50 72v8M55 72v8M60 72v8M65 72v8M70 72v8" stroke="${INK}" stroke-width="1.4"/>
    <path d="M24 100c2-14 8-22 20-26l16 6 16-6c12 4 18 12 20 26z" fill="${INK}"/>
    <path d="M20 66c8 6 14 10 24 10M100 66c-8 6-14 10-24 10" stroke="#5b2a6e" stroke-width="5" fill="none"/>
    <path d="M100 20v80" stroke="#6b5434" stroke-width="3"/><circle cx="100" cy="18" r="5" fill="#8ff0ff" opacity=".85"/>`,
  dragon: `
    <path d="M100 94c-6-18-8-30-6-42l8-14-12 6c-4-8-12-12-22-12l-6-14-4 12-8-8 2 12c-10 4-18 12-22 22l-14 4c-4 2-4 6 0 8l8 2-8 4c-2 2 0 6 4 6l16-2c4 6 12 10 20 10 2 12 0 26-4 38z" fill="#7a1a12"/>
    <path d="M100 94c-6-18-8-30-6-42l8-14-12 6c-4-8-12-12-22-12l-6-14-4 12-8-8 2 12c-10 4-18 12-22 22l-14 4c-4 2-4 6 0 8l8 2-8 4c-2 2 0 6 4 6l16-2c4 6 12 10 20 10 2 12 0 26-4 38z" fill="none" stroke="${INK}" stroke-width="2.2"/>
    <path d="M22 66l4 4 3-4 3 4 3-4 3 4M24 74l3-3 3 3 3-3" stroke="${HI}" stroke-width="1.3" fill="none"/>
    <circle cx="52" cy="54" r="2.6" fill="#ffd24a"/><path d="M50 54h4" stroke="${INK}" stroke-width="1"/>
    <path d="M60 64c8 2 16 0 22-6M66 76c8 0 14-4 18-10M74 86c6-2 10-8 12-14" stroke="${GOLD}" stroke-width="1.2" fill="none" opacity=".8"/>
    <path d="M86 46l8-4M80 40l6-8M90 60l8-2" stroke="${HI}" stroke-width="1" opacity=".5"/>
    <path d="M14 72c-6 0-10 2-12 6 6 0 8 2 12 2" fill="#ff8a3d"/><path d="M14 74c-4 0-6 1-8 3 4 0 5 1 8 1" fill="#ffe39a"/>`,
  spectres: `
    <path d="M60 18c-18 0-28 14-28 32v40l8-8 6 10 7-10 7 10 7-10 6 10 8-8V50c0-18-10-32-27-32z" fill="#cfe3e8" opacity=".82"/>
    <path d="M48 48c3-4 8-4 10 0-2 6-8 6-10 0zM62 48c2-4 7-4 10 0-2 6-8 6-10 0z" fill="${INK}"/>
    <path d="M52 66c4 4 12 4 16 0-4 8-12 8-16 0z" fill="${INK}"/>
    <path d="M24 40c-6 10-6 26-2 40l6-4M96 40c6 10 6 26 2 40l-6-4" stroke="#cfe3e8" stroke-width="2" fill="none" opacity=".5"/>`,
  roi_mort: `
    <path d="M44 24l4-12 6 7 6-11 6 11 6-7 4 12z" fill="${GOLD}"/><circle cx="60" cy="10" r="2" fill="${RED}"/>
    <ellipse cx="60" cy="40" rx="12" ry="4" fill="#8ff0ff" opacity=".7"/>
    <path d="M48 40c4 4 20 4 24 0l2 8H46z" fill="#8ff0ff" opacity=".45"/>
    <path d="M30 100l4-40c4-10 14-14 26-14s22 4 26 14l4 40z" fill="${INK}"/>
    <path d="M36 60h48M40 72h40M38 84h44" stroke="${STEEL}" stroke-width="1.2" opacity=".6"/>
    <path d="M60 46v54" stroke="${GOLD}" stroke-width="1.4" opacity=".7"/>
    <path d="M94 30l4 62h-4l-4-62z" fill="${STEEL}"/><path d="M86 92h16v4H86z" fill="${GOLD}"/>`,
};

/** Illustrations (img/camp/ ; acte I : tools/art/camp-tiles.py, actes II à IV : tools/art/camp-flat.py) :
 *  vignette carrée et carte avec le nom. */
const PAINTED = new Set(['loups', 'brigands', 'sanglier', 'chevalier_noir', 'seigneur_brigand',
  'goules', 'feux_follets', 'troll', 'sorciere', 'gargouilles', 'cultistes', 'liche', 'dragon', 'spectres', 'roi_mort']);
/** Classes : les têtes de capybara des joueurs (img/heads/). */
const CLASS_HEAD = { chevalier: 'chevalier', pretre: 'eveque', mage: 'mage', voleur: 'ombre', barde: 'troubadour' };
/** Largeur et hauteur du fichier : la place est gardée avant son arrivée. */
const img = (src, cls, w, h = w) => `<img class="${cls}" src="${src}" alt="" width="${w}" height="${h}" decoding="sync" fetchpriority="high" ${soft} draggable="false">`;

/** Images de la suite d'un acte (data.js, ACTS), à préparer pendant la route (js/app.js) : combats, élite, boss. */
export const actArt = (act) => [...act.fights, act.elite, act.boss].filter((id) => PAINTED.has(id)).flatMap((id) => [`img/camp/${id}.webp`, `img/camp/${id}-card.webp`]);

/** Quadrilobe rouge des coins (cx, cy : centre). */
const quatre = (x, y) =>
  `<g transform="translate(${x} ${y})" stroke="#1a120b" stroke-width="1.2"><circle cx="-3.6" cy="0" r="3.8" fill="#b8392e"/><circle cx="3.6" cy="0" r="3.8" fill="#b8392e"/><circle cx="0" cy="-3.6" r="3.8" fill="#b8392e"/><circle cx="0" cy="3.6" r="3.8" fill="#b8392e"/><circle r="2" fill="#e8b84a"/></g>`;

/** Cadre carré d'enluminure (encre, bande bleue, filets d'or, quadrilobes) autour d'un dessin 120 × 120. */
function framed(inner, cls) {
  const k = ++uid;
  return `<svg class="${cls}" viewBox="0 0 120 120" role="img" aria-hidden="true">
    <defs>
      <radialGradient id="gf${k}" cx="45%" cy="40%" r="75%"><stop offset="0" stop-color="#f1c867"/><stop offset=".7" stop-color="#d9a441"/><stop offset="1" stop-color="#b98428"/></radialGradient>
      <clipPath id="cl${k}"><rect x="12" y="12" width="96" height="96"/></clipPath>
    </defs>
    <rect x="1" y="1" width="118" height="118" rx="7" fill="#1a120b"/>
    <rect x="3.5" y="3.5" width="113" height="113" rx="5" fill="#2f4f86"/>
    <rect x="7" y="7" width="106" height="106" fill="none" stroke="#e8b84a" stroke-width="1.4"/>
    <rect x="11" y="11" width="98" height="98" fill="#1a120b"/>
    <g clip-path="url(#cl${k})"><rect x="12" y="12" width="96" height="96" fill="url(#gf${k})"/>
      <g transform="translate(12 12) scale(.8)">${inner}</g></g>
    ${quatre(9, 9)}${quatre(111, 9)}${quatre(9, 111)}${quatre(111, 111)}
  </svg>`;
}

/** Portrait d'un ennemi, vignette carrée encadrée. */
export function enemyArt(id, cls = '') {
  const c = `enemy-art${cls ? ` ${cls}` : ''}`;
  if (PAINTED.has(id)) return img(`img/camp/${id}.webp`, `${c} painted`, 288);
  return framed(BEASTS[id] ?? BEASTS.loups, c);
}

/** Carte d'un ennemi avec son nom (grands écrans) ; la vignette s'il n'a pas de carte peinte. */
export function enemyCard(id, cls = '') {
  if (PAINTED.has(id)) return img(`img/camp/${id}-card.webp`, `enemy-card painted${cls ? ` ${cls}` : ''}`, 360, 438);
  return enemyArt(id, cls);
}

/** Portrait d'une classe (cartes de choix, compagnie). */
export function classArt(id, cls = '') {
  const c = `class-art${cls ? ` ${cls}` : ''}`;
  if (CLASS_HEAD[id]) return img(`img/heads/${CLASS_HEAD[id]}.webp`, `${c} capy`, 256);
  return framed(`<g transform="translate(20 18) scale(3.4)" fill="#1a120b">${(CLASS_ICONS[id] ?? '').replaceAll('fill="currentColor"', '')}</g>`, c);
}

/* ------------------------------------------------------------------ */
/* Petites icônes : la langue de js/ui/icons.js (grille 24, trait 2,1   */
/* à bouts et angles ronds, couleur du texte, zone utile 3,5 à 20,5).   */
/* Les seuls aplats sont des points pleins (pommeaux, orbites, flamme), */
/* comme les points du dé de l'app. Entre deux traits parallèles, un    */
/* jour de 1,9 en général (lisible à 18 px), 0,9 au plus serré, hors   */
/* pointes effilées (embouchure du cor, col du sablier).                */
/* ------------------------------------------------------------------ */

const ico = (d, cls = '') =>
  `<svg class="ico camp-ico${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const F = 'fill="currentColor"';
/** Point plein (sans trait). */
const dot = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${F} stroke="none"/>`;

/** Sablier à sable tombé (relique « sablier » ; même dessin que l'intention « charge » de icons.js). */
const HOURGLASS = `<path d="M6 3.5h12M6 20.5h12"/><path d="M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5"/><path d="M9.5 19.5h5L12 16z" ${F} stroke="none"/>`;

/** Classes : heaume, croix latine, dague, chapeau pointu, luth. */
const CLASS_ICONS = {
  // heaume : cloche à fond plat, fente et ventail en croix
  chevalier: `<path d="M5.5 20.5V10a6.5 6.5 0 0 1 13 0v10.5z"/><path d="M8.5 12h7M12 12v5"/>`,
  // croix latine évidée (bras de 4)
  pretre: `<path d="M10 3.5h4v5h4.5v4H14v8h-4v-8H5.5v-4H10z"/>`,
  // dague en biais : lame évidée, garde, fusée, pommeau
  voleur: `<path d="M10.75 16.25l8-8 1-4-4 1-8 8"/><path d="M6.25 11.75l6 6M9.25 14.75l-3.5 3.5"/>${dot(4.75, 19.25, 1.6)}`,
  // chapeau de mage : cône à pointe tombante, bandeau, large bord
  mage: `<path d="M3.5 19.5h17"/><path d="M6.5 19.5l5-15 5 2.5-3 1.5 4 11"/><path d="M7.8 15.5h8.25"/>`,
  // luth : caisse en poire, rosace, manche, chevillier
  barde: `<ellipse cx="9.3" cy="14.7" rx="6.3" ry="5" transform="rotate(-45 9.3 14.7)"/>${dot(9.3, 14.7, 1.4)}<path d="M13.75 10.25l4.5-4.5M17 4.5l2.5 2.5"/>`,
};
export const classIcon = (id) => ico(CLASS_ICONS[id] ?? CLASS_ICONS.chevalier, `cls-${id}`);

/**
 * Lieux de la carte (cartouches de camp-orn.js, 15 à 26 px) : une progression lisible d'un coup d'œil,
 * combat (deux épées croisées) → élite (crâne casqué) → boss (crâne couronné) ; et la chope, le « ? », le coffre.
 */
const SKULL_EYES = `${dot(9.2, 14, 1.7)}${dot(14.8, 14, 1.7)}`;
const PLACE_ICONS = {
  // deux épées croisées : celle du dessus entière, celle du dessous passe derrière (pointe en haut, garde en bas)
  fight: `<path d="M15 18L4 7l-.5-3.5L7 4l11 11"/><path d="M14 19l5-5M16.5 16.5L20 20"/><path d="M14.3 6.8L17 4l3.5-.5L20 7l-2.8 2.8"/><path d="M10 19l-5-5M7.5 16.5L4 20"/>${dot(20, 20, 1.6)}${dot(4, 20, 1.6)}`,
  // crâne casqué : calotte et nervure, orbites pleines, mâchoire à deux dents
  elite: `<path d="M4.5 11.5a7.5 7.5 0 0 1 15 0z"/><path d="M12 4v7.5"/><path d="M5.5 11.5c-.4.8-.7 1.7-.7 2.7 0 1.8.9 3.3 2.2 4.1v2.2h10v-2.2c1.3-.8 2.2-2.3 2.2-4.1 0-1-.3-1.9-.7-2.7"/>${dot(9, 15, 1.5)}${dot(15, 15, 1.5)}<path d="M10.3 20.5v-2M13.7 20.5v-2"/>`,
  // crâne couronné : couronne à trois pointes posée sur le crâne
  boss: `<path d="M6.5 9.5L5 4l3.8 2.8L12 3.5l3.2 3.3L19 4l-1.5 5.5z"/><path d="M6.5 9.5C5.4 10.7 4.8 12.1 4.8 13.7c0 2 1 3.6 2.2 4.4v2.4h10v-2.4c1.2-.8 2.2-2.4 2.2-4.4 0-1.6-.6-3-1.7-4.2"/>${SKULL_EYES}<path d="M10.3 20.5v-2.2M13.7 20.5v-2.2"/>`,
  // chope cerclée, mousse qui déborde, anse
  tavern: `<path d="M5.5 8.5h10v10a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z"/><path d="M15.5 11h1.5a2.5 2.5 0 0 1 2.5 2.5v1.5a2.5 2.5 0 0 1-2.5 2.5h-1.5"/><path d="M5 8.5c-.6-1.9.7-3.6 2.6-3.4.6-1.3 2-1.9 3.4-1.6 1 .3 1.8 1 2.1 1.9 1.8-.2 3 1.4 2.4 3.1"/><path d="M5.5 12.5h10M5.5 16.5h10"/>`,
  // rencontre : un point d'interrogation (le cartouche lui sert de cadre)
  event: `<path d="M8.8 8.6a3.4 3.4 0 1 1 4.9 3.1c-1 .5-1.7 1.4-1.7 2.6v1"/>${dot(12, 19.3, 1.5)}`,
  // coffre : couvercle bombé, caisse, moraillon
  treasure: `<path d="M4 11V9.5a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5V11"/><path d="M4 11h16v7.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M10.5 11v2.5a1.5 1.5 0 0 0 3 0V11"/>`,
};
export const placeIcon = (p) => ico(PLACE_ICONS[p] ?? PLACE_ICONS.fight, `pl-${p}`);

/** Reliques (listes de choix, médaille, coffre) : l'objet lui-même, en une silhouette. */
const RELIC_ICONS = {
  // cor de chasse : tube qui s'évase, embouchure à gauche, pavillon à droite
  cor: `<path d="M3.5 10Q10 24 19.5 12"/><path d="M5.5 9.5Q11 18 16 8.5"/><path d="M15.3 7.8l4.9 4.9M3.5 10l2-.5"/>`,
  // fer à cheval, ouverture en haut
  fer: `<path d="M5 5h4v6.5a3 3 0 0 0 6 0V5h4v6.5a7 7 0 0 1-14 0z"/>`,
  // gonfanon pendu à sa traverse, queue fendue, losange au centre
  banniere: `<path d="M4.5 4.5h15"/><path d="M7 4.5V19l5-3.5 5 3.5V4.5"/><path d="M12 7.5l2 2.8-2 2.8-2-2.8z" ${F} stroke="none"/>`,
  // calice : coupe, tige à nœud, pied
  calice: `<path d="M6.5 4h11v2.5a5.5 5.5 0 0 1-11 0z"/><path d="M12 12v8.5M8 20.5h8M10.5 16.5h3"/>`,
  // bourse de cuir : col froncé, lien, panse
  bourse: `<path d="M9 7.5h6"/><path d="M9.5 7.5L7.5 4h9l-2 3.5"/><path d="M9.5 7.5C6.2 10 4.5 13 4.5 15.8a4.7 4.7 0 0 0 4.7 4.7h5.6a4.7 4.7 0 0 0 4.7-4.7c0-2.8-1.7-5.8-5-8.3"/>`,
  // croc de dragon : racine large, pointe recourbée
  dent: `<path d="M6 3.5h12c-.5 7.5-3.5 13.5-9 17 .5-4.5-.5-9.5-3-17z"/>`,
  sablier: HOURGLASS,
  // enclume : bigorne à gauche, table, taille, pied
  enclume: `<path d="M3.5 5.5h15a2 2 0 0 1 2 2V10h-3c-1 0-2.25 1.3-2.25 3v2.5h3.25v4h-11v-4h3.25V13c0-2-3.5-3-7.25-7.5z"/>`,
  // graal : coupe plus petite, rayons au-dessus
  graal: `<path d="M7.5 8.5h9v1a4.5 4.5 0 0 1-9 0z"/><path d="M12 14v6.5M8.5 20.5h7"/><path d="M12 3.5V5M7.5 4l.8 1.1M16.5 4l-.8 1.1"/>`,
  // couronne brisée : couronne fendue, bandeau
  couronne: `<path d="M5 17L3.5 7.5 8 11l4-6.5 4 6.5 4.5-3.5L19 17z"/><path d="M5 20.5h14"/><path d="M12.5 17l-1.2-2.6 1.7-1.9-.9-2.5"/>`,
  // lanterne : anneau, chapeau, cage, flamme pleine
  lanterne: `<path d="M10 5.5a2 2 0 0 1 4 0"/><path d="M7.5 8.5L9 5.5h6l1.5 3z"/><path d="M8 8.5h8v12H8zM6.5 20.5h11"/><path d="M12 11c1.3 1.6 1.9 2.7 1.9 3.8a1.9 1.9 0 0 1-3.8 0c0-1.1.6-2.2 1.9-3.8z" ${F} stroke="none"/>`,
};
export const relicIcon = (id) => `<span class="relic-ico">${ico(RELIC_ICONS[id] ?? RELIC_ICONS.cor)}</span>`;

/** Cœur et bouclier pleins (compteurs de l'ancienne interface) : les tracés de icons.js, remplis. */
export const heartIcon = () => ico(`<path ${F} d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>`, 'heart');
export const shieldIcon = () => ico(`<path ${F} d="M12 3.5l7 2.6v5.4c0 4.6-3 8-7 9.5-4-1.5-7-4.9-7-9.5V6.1z"/>`, 'shield');
/**
 * Sceau de cire (32 à 72 px), rosace à douze lobes centrée sur l'anneau. Mêmes trois enfants qu'avant (disque,
 * anneau, étoile) : css/camp-rewards.css les recolore dans .ck-rw. Couleurs en jetons : disque rouille (--accent), anneau et étoile rouille sombre
 * (--accent-deep, par la couleur du svg).
 */
export const sealIcon = () =>
  `<svg class="ico seal-ico" viewBox="0 0 24 24" style="color:var(--accent-deep)" aria-hidden="true" focusable="false"><path d="M12 1.5L14.33 3.31L17.25 2.91L18.36 5.64L21.09 6.75L20.69 9.67L22.5 12L20.69 14.33L21.09 17.25L18.36 18.36L17.25 21.09L14.33 20.69L12 22.5L9.67 20.69L6.75 21.09L5.64 18.36L2.91 17.25L3.31 14.33L1.5 12L3.31 9.67L2.91 6.75L5.64 5.64L6.75 2.91L9.67 3.31z" style="fill:var(--accent)"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M12 8.5l1 2.3 2.5.2-1.9 1.6.6 2.4L12 13.7 9.8 15l.6-2.4-1.9-1.6 2.5-.2z" fill="currentColor"/></svg>`;

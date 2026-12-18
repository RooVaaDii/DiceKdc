// Campagne : illustrations façon enluminure (médaillon doré, fond losangé, silhouettes à l'encre rehaussées)
// et petites icônes (classes, lieux, reliques, cœur, bouclier, sceau). Tout en SVG, sans image à charger.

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
const img = (src, cls) => `<img class="${cls}" src="${src}" alt="" decoding="async" draggable="false">`;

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
  if (PAINTED.has(id)) return img(`img/camp/${id}.webp`, `${c} painted`);
  return framed(BEASTS[id] ?? BEASTS.loups, c);
}

/** Carte d'un ennemi avec son nom (grands écrans) ; la vignette s'il n'a pas de carte peinte. */
export function enemyCard(id, cls = '') {
  if (PAINTED.has(id)) return img(`img/camp/${id}-card.webp`, `enemy-card painted${cls ? ` ${cls}` : ''}`);
  return enemyArt(id, cls);
}

/** Portrait d'une classe (cartes de choix, compagnie). */
export function classArt(id, cls = '') {
  const c = `class-art${cls ? ` ${cls}` : ''}`;
  if (CLASS_HEAD[id]) return img(`img/heads/${CLASS_HEAD[id]}.webp`, `${c} capy`);
  return framed(`<g transform="translate(20 18) scale(3.4)" fill="#1a120b">${(CLASS_ICONS[id] ?? '').replaceAll('fill="currentColor"', '')}</g>`, c);
}

/* ------------------------------------------------------------------ */
/* Petites icônes (grille 24, couleur du texte)                        */
/* ------------------------------------------------------------------ */

const ico = (d, cls = '') => `<svg class="ico camp-ico${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const F = 'fill="currentColor"';

const CLASS_ICONS = {
  chevalier: `<path ${F} d="M12 2l7 3v6c0 5-3 9-7 11-4-2-7-6-7-11V5z" opacity=".35"/><path ${F} d="M11 5h2v10h3v2h-3v4h-2v-4H8v-2h3z"/>`,
  pretre: `<path ${F} d="M10.5 3h3v5h5v3h-5v10h-3V11h-5V8h5z"/><path d="M4 4l2 2M20 4l-2 2M3 12h1M20 12h1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>`,
  voleur: `<path ${F} d="M18.5 3.5l2 2-9 9-2-2zM9 13l2 2-3 3 1 1-2 2-4-4 2-2 1 1z"/>`,
  mage: `<path ${F} d="M12 2l1.8 4.6L18.5 8l-4.7 1.4L12 14l-1.8-4.6L5.5 8l4.7-1.4z"/><path d="M12 14v8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
  barde: `<path ${F} d="M15 3l3 3-1.5 1.5-.8-.8-4.4 4.4a4.5 4.5 0 1 1-2.4-2.4l4.4-4.4-.8-.8z"/><circle cx="7.5" cy="16.5" r="1.4" fill="#000" opacity=".4"/>`,
};
export const classIcon = (id) => ico(CLASS_ICONS[id] ?? CLASS_ICONS.chevalier, `cls-${id}`);

const PLACE_ICONS = {
  fight: `<path ${F} d="M4 3l9 9-1.5 1.5L2.5 4.5zM20 3l-9 9 1.5 1.5 9-9zM5 15l4 4-2 2-1-1-2 2-1-1 2-2-1-1zM19 15l-4 4 2 2 1-1 2 2 1-1-2-2 1-1z"/>`,
  elite: `<path ${F} d="M12 2c-5 0-8 3.5-8 8 0 3 1.5 5 3 6v3h10v-3c1.5-1 3-3 3-6 0-4.5-3-8-8-8zm-3 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm6 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM9 20h6v2H9z"/>`,
  boss: `<path ${F} d="M3 7l4.5 3.5L12 4l4.5 6.5L21 7l-2 11H5zM5 19h14v2H5z"/>`,
  tavern: `<path ${F} d="M5 6h10v14H5zM15 9h2.5a2.5 2.5 0 0 1 2.5 2.5v3a2.5 2.5 0 0 1-2.5 2.5H15v-2h2.5a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-.5-.5H15z"/><path ${F} d="M5 4c1-1.5 3-1.5 4 0 1-1.5 3-1.5 4 0 .8-.6 1.6-.6 2 0v2H5z" opacity=".6"/>`,
  event: `<path ${F} d="M6 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6V3zm4 4a2.6 2.6 0 0 0-2.6 2.4h2a.6.6 0 0 1 1.2 0c0 .9-1.6 1-1.6 3h2c0-1 1.6-1.4 1.6-3A2.6 2.6 0 0 0 10 7zm-1 8v2h2v-2z"/>`,
  treasure: `<path ${F} d="M3 10a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v1H3zM3 12h18v8H3zm8 2v3h2v-3z"/>`,
};
export const placeIcon = (p) => ico(PLACE_ICONS[p] ?? PLACE_ICONS.fight, `pl-${p}`);

const RELIC_ICONS = {
  cor: `<path ${F} d="M3 14c6 0 10-4 13-9l2 1-1 3c2 2 3 5 3 8h-3c0-2-1-4-2-5-3 3-7 4-12 4z"/>`,
  fer: `<path ${F} d="M6 3h3v8a3 3 0 0 0 6 0V3h3v8a6 6 0 0 1-12 0z"/><circle cx="7.5" cy="6" r=".8" fill="#000" opacity=".5"/><circle cx="16.5" cy="6" r=".8" fill="#000" opacity=".5"/>`,
  banniere: `<path ${F} d="M5 2h2v20H5zM7 3h12l-3 4 3 4H7z"/>`,
  calice: `<path ${F} d="M6 3h12c0 5-2 8-5 9v5h3v3H8v-3h3v-5c-3-1-5-4-5-9z"/>`,
  bourse: `<path ${F} d="M9 3h6l-2 3c4 1 7 5 7 9 0 4-3 6-8 6s-8-2-8-6c0-4 3-8 7-9z"/>`,
  dent: `<path ${F} d="M7 3c4 0 9 2 10 6 1 5-3 10-7 12 1-4 0-8-2-11-1-2-2-4-1-7z"/>`,
  sablier: `<path ${F} d="M6 2h12v2c0 4-3 6-4.5 8C15 14 18 16 18 20v2H6v-2c0-4 3-6 4.5-8C9 10 6 8 6 4z"/>`,
  enclume: `<path ${F} d="M3 7h13c2 0 4 1 5 3h-6c0 2-1 3-3 4v3h4v3H6v-3h4v-3c-3-1-5-3-7-7z"/>`,
  graal: `<path ${F} d="M5 3h14c0 6-3 9-6 10v4h4v3H7v-3h4v-4C8 12 5 9 5 3zm7 2l1 2 2 .3-1.5 1.4.4 2.2-1.9-1-1.9 1 .4-2.2L9 7.3l2-.3z"/>`,
  couronne: `<path ${F} d="M3 8l4 3 5-6 5 6 4-3-2 10H5zm2 11h14v2H5z"/><path d="M10 13l4-3" stroke="#000" stroke-width="1" opacity=".4"/>`,
  lanterne: `<path ${F} d="M10 2h4v2h2v2l2 3v9l-2 3H8l-2-3V9l2-3V4h2z"/><path d="M12 10c1.5 2 2 3 2 4a2 2 0 0 1-4 0c0-1 .5-2 2-4z" fill="#ffd24a"/>`,
};
export const relicIcon = (id) => `<span class="relic-ico">${ico(RELIC_ICONS[id] ?? RELIC_ICONS.cor)}</span>`;

export const heartIcon = () => ico(`<path ${F} d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/>`, 'heart');
export const shieldIcon = () => ico(`<path ${F} d="M12 2l8 3v6c0 5.5-3.5 9.5-8 11-4.5-1.5-8-5.5-8-11V5z"/>`, 'shield');
export const sealIcon = () =>
  `<svg class="ico seal-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2 1.6 2.5-.5 1 2.4 2.4 1-.5 2.5 1.6 2-1.6 2 .5 2.5-2.4 1-1 2.4-2.5-.5-2 1.6-2-1.6-2.5.5-1-2.4-2.4-1 .5-2.5L1.5 12l1.6-2-.5-2.5 2.4-1 1-2.4 2.5.5z" fill="#9b1c1c"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#5e0e0e" stroke-width="1.2"/><path d="M12 8.5l1 2.3 2.5.2-1.9 1.6.6 2.4L12 13.7 9.8 15l.6-2.4-1.9-1.6 2.5-.2z" fill="#5e0e0e"/></svg>`;

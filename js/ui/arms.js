// Armoiries dessinées (SVG en ligne) d'après un look (js/unlocks.js), pour les vignettes de l'éditeur et des
// récompenses (la bannière, elle, n'a plus d'écu : js/ui/plate.js) :
//
//   partSwatch(kind, id, look)            vignette d'une pièce : fond (écu fixe), émail (pastille), meuble
//   meubleInner(charge, ct)               le meuble seul, boîte 100 × 100 (posé en haut du cadre de la bannière)
//   furLayer(look, h, w) / furRegionB     calque de fourrure (hermine, vair) du fond de la bannière
//   medalSvg(ruleId, cls)                 médaille d'un palier, à la rareté du palier (tierOf, js/unlocks.js)
//   armsSvg(look, o)                      écu (100 × 120) des vignettes de fond
//
// Le fond de l'écu est dessiné dans une boîte 100 × H puis découpé par le contour ; un reflet et un cerne d'encre
// lui donnent du relief. Couleurs accordées à la DA (encre #3b1a12, crème, rouille).
import { LYS } from './art.js';
import { RULE, tierOf } from '../unlocks.js';
import { RICH, richField } from './fields.js';

const INK = '#3b1a12';

export const TINCTURES = {
  or: '#d9a73a',
  argent: '#f4ecdc',
  gueules: '#a8341f',
  azur: '#2e5c8e',
  sinople: '#3e7549',
  sable: '#2a1912',
  pourpre: '#6d3568',
  tenne: '#c4682a',
  hermine: '#f4ecdc',
  vair: '#2e5c8e',
};
const LIGHT = new Set(['or', 'argent', 'hermine']);

let uid = 0;
const r1 = (n) => Math.round(n * 10) / 10;

/* ------------------------------------------------------------------ */
/* Dessins partagés                                                    */
/* ------------------------------------------------------------------ */

/**
 * Un dessin répété à l'identique (médaille d'un palier, cadre, écu et fond d'une vignette) est posé une seule fois
 * dans la page, dans un <defs> caché, puis repris par <use> : l'onglet Exploits en montrait des centaines de copies.
 * Restent dessinés sur place : ce qui porte une classe (une règle CSS pourrait dépendre de l'endroit où il est posé,
 * ce qu'un <use> ne suit pas) ou une animation SMIL ; et tout, hors navigateur (tests).
 * Identifiants faits de lettres seules : js/core.js (plateKey) gomme les chiffres des identifiants pour comparer
 * deux bannières, deux dessins différents ne doivent pas s'y confondre.
 */
const SHARED = new Map(); // clé → identifiant, ou null (dessin à poser sur place)
let shareDefs = null;
let shareN = 0;
const letters = (n) => {
  let s = '';
  do {
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26);
  } while (n);
  return s;
};
export function sharedSvg(key, draw) {
  if (typeof document === 'undefined' || !document.body) return draw();
  if (shareDefs && !shareDefs.isConnected) {
    SHARED.clear();
    shareDefs = null;
  }
  let id = SHARED.get(key);
  if (id === undefined) {
    const svg = draw();
    if (/\sclass=|<animate|<set\s/.test(svg)) {
      SHARED.set(key, null);
      return svg;
    }
    if (!shareDefs) {
      document.body.insertAdjacentHTML('beforeend', '<svg class="svg-shared" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs></defs></svg>');
      shareDefs = document.body.lastElementChild.firstElementChild;
    }
    id = `sh-${letters(shareN++)}`;
    shareDefs.insertAdjacentHTML('beforeend', `<g id="${id}">${svg}</g>`);
    SHARED.set(key, id);
  }
  return id ? `<use href="#${id}"/>` : draw();
}
/** Retire les dessins partagés que plus rien n'utilise (après un rendu : la page ne garde que ce qu'elle montre). */
export function pruneShared() {
  if (!shareDefs?.isConnected) return;
  const used = new Set([...document.getElementsByTagName('use')].map((u) => u.getAttribute('href')));
  for (const g of [...shareDefs.children]) {
    if (used.has(`#${g.id}`)) continue;
    for (const [k, v] of SHARED) if (v === g.id) SHARED.delete(k);
    g.remove();
  }
}

/* ------------------------------------------------------------------ */
/* Contours                                                            */
/* ------------------------------------------------------------------ */

/** Un seul contour, interne aux vignettes de fond (la forme de l'écu n'est plus un choix du joueur). */
const SHIELD = 'M4 4H96V54C96 86 75 105 50 117C25 105 4 86 4 54Z';

/* ------------------------------------------------------------------ */
/* Meubles (boîte 100 × 100)                                           */
/* ------------------------------------------------------------------ */

const star = (n, R, r, cx = 50, cy = 50, rot = -90) =>
  `M${Array.from({ length: n * 2 }, (_, k) => {
    const a = ((rot + (k * 180) / n) * Math.PI) / 180;
    const d = k % 2 ? r : R;
    return `${r1(cx + d * Math.cos(a))} ${r1(cy + d * Math.sin(a))}`;
  }).join('L')}Z`;

/** Facettes d'une étoile : triangles centre → pointe, un sur deux dans l'ombre (relief taillé). */
const facets = (n, R, r, cx, cy) => {
  const pts = Array.from({ length: n * 2 }, (_, k) => {
    const a = ((-90 + (k * 180) / n) * Math.PI) / 180;
    const d = k % 2 ? r : R;
    return [r1(cx + d * Math.cos(a)), r1(cy + d * Math.sin(a))];
  });
  return pts
    .map((p, k) => (k % 2 ? '' : `M${cx} ${cy}L${p[0]} ${p[1]}L${pts[(k + 1) % pts.length].join(' ')}Z`))
    .join('');
};
const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const ell = (x, y, rx, ry, rot) => {
  const a = (rot * Math.PI) / 180;
  const ux = r1(rx * Math.cos(a));
  const uy = r1(rx * Math.sin(a));
  return `M${r1(x - ux)} ${r1(y - uy)}A${rx} ${ry} ${rot} 1 0 ${r1(x + ux)} ${r1(y + uy)}A${rx} ${ry} ${rot} 1 0 ${r1(x - ux)} ${r1(y - uy)}Z`;
};

/**
 * Meubles (boîte 100 × 100) : liste de [d, rôle]. Dé, Croissant et Cor redessinés (docs/profil/labo-meubles.js :
 * cube isométrique vrai, croissant de deux cercles exacts, huchet effilé), tracés figés ici.
 * Rôles : base (émail du meuble, cerné d'encre), shade (émail assombri), hi (reflet), line (trait d'encre),
 * cut (ajouré), gem (pierre rouge), pearl (perle).
 */
const CHARGES = {
  aucun: [],
  lys: [
    ['M50 4C39 17 37 31 43 47H57C63 31 61 17 50 4Z'],
    ['M50 4C61 17 63 31 57 47H50Z', 'shade'],
    ['M43 54C36 37 20 31 11 41C5 49 9 62 20 62C15 55 18 47 26 47C34 47 40 53 42 60Z'],
    ['M57 54C64 37 80 31 89 41C95 49 91 62 80 62C85 55 82 47 74 47C66 47 60 53 58 60Z'],
    ['M30 56H70Q73 56 73 59V64Q73 67 70 67H30Q27 67 27 64V59Q27 56 30 56Z'],
    ['M46 67H54L52.5 86L50 93L47.5 86Z'],
    ['M40 67C37 74 31 79 22 79C28 86 39 84 45 71Z'],
    ['M60 67C63 74 69 79 78 79C72 86 61 84 55 71Z'],
    ['M50 13V42M34 61.5H66', 'line'],
    ['M46 14C43 22 42 30 44 38', 'hi'],
  ],
  etoile: [[star(5, 47, 19, 50, 53)], [facets(5, 47, 19, 50, 53), 'shade'], [`M50 6L46 34`, 'hi']],
  de: [
    ['M50 8.43L86 29.22L50 50L14 29.22Z'],
    ['M14 29.22L50 50L50 91.57L14 70.78Z'],
    ['M50 50L86 29.22L86 70.78L50 91.57Z', 'shade'],
    ['M14 29.22L50 50L86 29.22M50 50L50 91.57', 'line'],
    ['M44.24 32.54C47.42 34.38 52.58 34.38 55.76 32.54C58.94 30.7 58.94 27.73 55.76 25.89C52.58 24.05 47.42 24.05 44.24 25.89C41.06 27.73 41.06 30.7 44.24 32.54ZM26.96 47.09C26.96 49.62 25.19 50.64 23 49.38C20.81 48.11 19.04 45.04 19.04 42.52C19.04 39.99 20.81 38.97 23 40.23C25.19 41.49 26.96 44.56 26.96 47.09ZM44.96 78.27C44.96 80.79 43.19 81.82 41 80.55C38.81 79.29 37.04 76.22 37.04 73.69C37.04 71.17 38.81 70.15 41 71.41C43.19 72.67 44.96 75.74 44.96 78.27ZM73.04 47.09C73.04 49.62 74.81 50.64 77 49.38C79.19 48.11 80.96 45.04 80.96 42.52C80.96 39.99 79.19 38.97 77 40.23C74.81 41.49 73.04 44.56 73.04 47.09ZM64.04 62.68C64.04 65.2 65.81 66.23 68 64.96C70.19 63.7 71.96 60.63 71.96 58.11C71.96 55.58 70.19 54.56 68 55.82C65.81 57.08 64.04 60.15 64.04 62.68ZM55.04 78.27C55.04 80.79 56.81 81.82 59 80.55C61.19 79.29 62.96 76.22 62.96 73.69C62.96 71.17 61.19 70.15 59 71.41C56.81 72.67 55.04 75.74 55.04 78.27Z', 'cut'],
    ['M23.45 28.96L42.17 18.15', 'hi'],
  ],

  coeur: [
    ['M50 90C20 68 5 50 5 32C5 17 16 7 30 7C40 7 47 13 50 21C53 13 60 7 70 7C84 7 95 17 95 32C95 50 80 68 50 90Z'],
    ['M95 32C95 50 80 68 50 90L50 80C72 63 86 48 88 32C88 22 82 14 74 12C86 12 95 20 95 32Z', 'shade'],
    ['M18 22C14 28 14 36 18 42C20 34 24 28 32 24C28 20 22 19 18 22Z', 'hi'],
  ],
  chope: [
    ['M66 40H76Q89 40 89 53V64Q89 77 76 77H66V68H74Q80 68 80 62V55Q80 49 74 49H66Z'],
    ['M23 32H67V84Q67 93 58 93H32Q23 93 23 84Z'],
    ['M57 32H67V84Q67 93 58 93H57Z', 'shade'],
    ['M21 22H69Q73 32 67 32H23Q17 32 21 22Z'],
    ['M20 22Q14 10 28 12Q32 2 45 6Q54 -1 62 8Q76 6 72 22Z', 'pearl'],
    ['M23 46H67M23 79H67M34 50V75M45 50V75', 'line'],
    ['M28 36V76', 'hi'],
  ],
  cle: [
    [`${circ(27, 50, 20)}${circ(27, 50, 8)}`],
    ['M45 44H94V54H45Z'],
    ['M74 54H83V71H74ZM60 54H68V65H60Z'],
    ['M43 40H51V58H43Z', 'shade'],
    ['M47 49H92', 'line'],
    ['M14 40C18 34 24 32 30 32', 'hi'],
  ],
  hache: [
    ['M46 4H55V96H46Z', 'shade'],
    ['M55 14Q91 8 95 40Q91 72 55 66Z'],
    ['M55 14Q91 8 95 40Q91 72 55 66Q78 58 80 40Q78 22 55 14Z', 'shade'],
    ['M46 26L27 34L46 42Z'],
    ['M44 20H57M44 70H57M44 74H57', 'line'],
    ['M89 22Q96 40 89 58', 'hi'],
  ],
  epee: [
    ['M50 1L57.5 13V63H42.5V13Z'],
    ['M50 1L57.5 13V63H50Z', 'shade'],
    ['M21 61Q36 57 50 59Q64 57 79 61V69Q64 66 50 68Q36 66 21 69Z'],
    [`${circ(20, 65, 5)}${circ(80, 65, 5)}`],
    ['M45 69H55V87H45Z', 'shade'],
    [circ(50, 92, 6.5)],
    ['M50 13V57M45 73L55 77M45 79L55 83', 'line'],
    ['M46 15V56', 'hi'],
  ],
  croissant: [
    ['M16.6 16.27A42 42 0 1 0 83.4 16.27A35 35 0 1 1 16.6 16.27Z'],
    ['M50 83.73A42 42 0 0 0 83.4 16.27A35 35 0 0 1 50 61.73Z', 'shade'],
    ['M13.64 38.55A36.5 36.5 0 0 0 31.75 73.34', 'hi'],
  ],

  cor: [
    ['M16.32 55.55C32.32 1.55 54.01 6.42 72.01 60.42', 'strap'],
    ['M18.89 53.94L13.8 57.12A40 40 0 0 0 77.19 65.08L66.78 55.71A30 30 0 0 1 18.89 53.94Z'],
    ['M16.32 55.55L13.8 57.12A40 40 0 0 0 77.19 65.08L72.01 60.42A35 35 0 0 1 16.32 55.55Z', 'shade'],
    ['M76.88 65.48Q83.32 58.92 89.55 57.38C91.18 55.57 88.84 50.81 84.32 46.75C79.81 42.68 74.83 40.85 73.2 42.66Q72.32 49.01 66.47 56.1Z'],
    ['M83.72 47.41C87.17 50.52 89.18 53.9 88.22 54.97C87.26 56.03 83.69 54.38 80.24 51.28C76.79 48.17 74.78 44.79 75.74 43.73C76.7 42.66 80.27 44.31 83.72 47.41Z', 'shade'],
    ['M14.04 57.56L12.33 53.32L10.74 50.78L9.05 51.84Q7.19 48.87 10.75 46.64Q14.32 44.42 16.17 47.39L14.47 48.45L16.06 50.99L19.13 54.38Z'],
    ['M13.79 60.19L11.04 55.78L18.85 50.9L21.6 55.31ZM76.66 68.11L80.14 64.25L67.36 52.73L63.88 56.59Z', 'shade'],
    ['M20.59 58.33A32.2 32.2 0 0 0 63.5 62.95', 'hi'],
  ],

  couronne: [
    ['M14 74L8 30L30 50L50 18L70 50L92 30L86 74Z'],
    ['M50 18L70 50L92 30L86 74H50Z', 'shade'],
    ['M11 74H89V90H11Z'],
    ['M50 74H89V90H50Z', 'shade'],
    [`${circ(8, 28, 6)}${circ(50, 15, 6.5)}${circ(92, 28, 6)}`, 'pearl'],
    [`${circ(30, 82, 4.5)}${circ(70, 82, 4.5)}`, 'gem'],
    ['M44 82L50 76L56 82L50 88Z', 'gem'],
    ['M16 72L12 40', 'hi'],
  ],
  tour: [
    ['M16 14H30V24H42V14H58V24H70V14H84V38H76V94H24V38H16Z'],
    ['M64 38H76V94H64ZM70 14H84V38H70Z', 'shade'],
    ['M24 52H76M24 66H76M24 80H76M38 38V52M58 52V66M38 66V80M60 80V94M16 38H84', 'line'],
    ['M42 94V77A8 8 0 0 1 58 77V94Z', 'cut'],
    ['M46 58V48A4 4 0 0 1 54 48V58Z', 'cut'],
    ['M28 42V90', 'hi'],
  ],
  soleil: [
    [star(16, 48, 30)],
    [facets(16, 48, 30, 50, 50), 'shade'],
    [circ(50, 50, 23)],
    ['M40 44Q42 41 44 44M56 44Q58 41 60 44M41 57Q50 64 59 57', 'line'],
    ['M34 40Q38 32 46 30', 'hi'],
  ],
  capybara: [
    ['M28 72L26 88H36L38 74ZM58 74L58 88H68L68 72Z', 'shade'],
    ['M12 62Q10 44 30 40Q44 30 60 32L64 24Q68 20 72 25L73 31Q86 33 92 45Q96 53 89 57L81 58Q77 70 64 74Q40 80 22 74Q12 70 12 62Z'],
    ['M18 70Q40 80 64 74Q77 70 81 58L89 57Q82 66 66 70Q42 76 18 70Z', 'shade'],
    [`${circ(75, 41, 3.2)}${circ(89, 50, 2)}`, 'cut'],
    ['M64 30Q66 26 70 27M82 57Q85 60 89 57', 'line'],
    ['M26 46Q40 38 56 38', 'hi'],
  ],
};

/** Assombrit une couleur #rrggbb vers l'encre. */
function shade(hex, k = 0.32) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const c = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(c(hex, i) * (1 - k) + c(INK, i) * k).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Le meuble dans sa boîte de 100, à l'émail ct (id de TINCTURES) : ombre portée, cerne d'encre commun, pièces.
 * '' pour « aucun » ou un meuble inconnu.
 */
export function meubleInner(charge, ct) {
  const parts = CHARGES[charge] ?? [];
  if (!parts.length) return '';
  const color = TINCTURES[ct] ?? TINCTURES.or;
  const light = LIGHT.has(Object.keys(TINCTURES).find((k) => TINCTURES[k] === color) ?? '');
  const cut = light ? 'rgba(59,26,18,.85)' : 'rgba(252,246,236,.9)';
  const dark = shade(color, light ? 0.28 : 0.36);
  const st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" paint-order="stroke"`;
  // cerne d'encre commun, posé une fois sous le meuble, puis les pièces
  const outline = parts
    .filter(([, role]) => !role || role === 'shade')
    .map(([d]) => `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="6.4" stroke-linejoin="round"/>`)
    .join('');
  const body = parts
    .map(([d, role]) => {
      if (role === 'cut') return `<path d="${d}" fill="${cut}" stroke="${INK}" stroke-width="1.4"/>`;
      if (role === 'line') return `<path d="${d}" fill="none" stroke="${INK}" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>`;
      if (role === 'hi') return `<path d="${d}" fill="${d.includes('Z') ? '#fff' : 'none'}" fill-opacity=".38" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round"/>`;
      if (role === 'shade') return `<path d="${d}" fill="${dark}"/>`;
      if (role === 'strap') return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${dark}" stroke-width="3.6" stroke-linecap="round"/>`;
      if (role === 'gem') return `<path d="${d}" fill="#b3261a" ${st}/><path d="${d}" fill="#fff" fill-opacity=".25" transform="translate(-.8 -.8)"/>`;
      if (role === 'pearl') return `<path d="${d}" fill="#fbf4e4" ${st}/>`;
      return `<path d="${d}" fill="${color}" fill-rule="evenodd"/>`;
    })
    .join('');
  return `<g opacity=".3" transform="translate(2 3)">${outline}</g>${outline}${body}`;
}
function chargeSvg(id, ct, { x = 50, y = 56, size = 46 } = {}) {
  const inner = meubleInner(id, ct);
  return inner ? `<g transform="translate(${r1(x - size / 2)} ${r1(y - size / 2)}) scale(${size / 100})">${inner}</g>` : '';
}

/* ------------------------------------------------------------------ */
/* Émaux et fonds                                                      */
/* ------------------------------------------------------------------ */

function paint(t, id, defs) {
  if (t === 'hermine') {
    defs.push(`<pattern id="${id}h" width="20" height="24" patternUnits="userSpaceOnUse"><rect width="20" height="24" fill="${TINCTURES.argent}"/>
      <g fill="${INK}"><path d="M10 7L12.5 17L10 15.5L7.5 17Z"/><circle cx="10" cy="5" r="1.6"/><circle cx="7" cy="7" r="1.4"/><circle cx="13" cy="7" r="1.4"/></g>
      <g fill="${INK}" transform="translate(-10 12)"><path d="M10 7L12.5 17L10 15.5L7.5 17Z"/><circle cx="10" cy="5" r="1.6"/><circle cx="7" cy="7" r="1.4"/><circle cx="13" cy="7" r="1.4"/></g>
      <g fill="${INK}" transform="translate(10 12)"><path d="M10 7L12.5 17L10 15.5L7.5 17Z"/><circle cx="10" cy="5" r="1.6"/><circle cx="7" cy="7" r="1.4"/><circle cx="13" cy="7" r="1.4"/></g></pattern>`);
    return `url(#${id}h)`;
  }
  if (t === 'vair') {
    defs.push(`<pattern id="${id}v" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${TINCTURES.argent}"/>
      <path d="M0 0H20V3L16 6V10H4V6L0 3Z M-10 10H10V13L6 16V20H-6V16L-10 13Z M10 10H30V13L26 16V20H14V16L10 13Z" fill="${TINCTURES.azur}"/></pattern>`);
    return `url(#${id}v)`;
  }
  return TINCTURES[t] ?? TINCTURES.argent;
}

/** Fond dans la boîte 100 × H : partition, rayures, motifs ; a = émail 1, b = émail 2. */
function fieldSvg(field, a, b, H) {
  const W = 100;
  const cx = 50;
  const cy = H * 0.46;
  const rect = (x, y, w, h, f) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${f}"/>`;
  const bg = rect(-2, -2, W + 4, H + 4, a);
  const fan = (n, step) => {
    let out = bg;
    const R = 200;
    for (let k = 0; k < n; k += 2) {
      const a0 = (k * Math.PI) / step;
      const a1 = ((k + 1) * Math.PI) / step;
      out += `<path d="M${cx} ${r1(cy)}L${r1(cx + R * Math.cos(a0))} ${r1(cy + R * Math.sin(a0))}L${r1(cx + R * Math.cos(a1))} ${r1(cy + R * Math.sin(a1))}Z" fill="${b}"/>`;
    }
    return out;
  };
  switch (field) {
    case 'parti':
      return bg + rect(W / 2, -2, W / 2 + 2, H + 4, b);
    case 'coupe':
      return bg + rect(-2, cy, W + 4, H, b);
    case 'fasce': {
      const n = 8;
      const h = (H + 4) / n;
      return bg + Array.from({ length: n / 2 }, (_, k) => rect(-2, -2 + (2 * k + 1) * h, W + 4, h, b)).join('');
    }
    case 'pale': {
      const n = 7;
      const w = (W + 4) / n;
      return bg + Array.from({ length: 3 }, (_, k) => rect(-2 + (2 * k + 1) * w, -2, w, H + 4, b)).join('');
    }
    case 'cercle':
      return `${bg}<circle cx="${cx}" cy="${r1(cy + 4)}" r="${r1(Math.min(W, H) * 0.36)}" fill="${b}" stroke="${INK}" stroke-width="2.4"/>`;
    case 'echiquete': {
      const s = 100 / 6;
      let out = bg;
      for (let y = 0; y * s < H + 2; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) out += rect(x * s, y * s, s, s, b);
      return out;
    }
    case 'tranche':
      return `${bg}<path d="M-2 -2L${W + 2} ${H + 2}H-2Z" fill="${b}"/>`;
    case 'ecartele':
      return bg + rect(W / 2, -2, W / 2 + 2, cy + 2, b) + rect(-2, cy, W / 2 + 2, H, b);
    case 'losange': {
      const w = 100 / 4;
      const h = 26;
      let out = bg;
      for (let y = 0; y * h < H + h; y++)
        for (let x = 0; x <= 4; x++) {
          const px = x * w + (y % 2 ? w / 2 : 0);
          const py = y * h;
          out += `<path d="M${r1(px)} ${r1(py - h / 2)}L${r1(px + w / 2)} ${r1(py)}L${r1(px)} ${r1(py + h / 2)}L${r1(px - w / 2)} ${r1(py)}Z" fill="${b}"/>`;
        }
      return out;
    }
    case 'gironne':
      return fan(8, 4);
    case 'rayons':
      return fan(24, 12);
    default:
      return bg;
  }
}

/* ------------------------------------------------------------------ */
/* Écu (vignettes de fond)                                             */
/* ------------------------------------------------------------------ */

/**
 * Écu fixe (100 × 120), au contour classique.
 * @param look armoiries (js/unlocks.js : lookOf) ; o.cls : classe ; o.place : [x, y, w, h] dans un SVG parent ;
 *        o.mini / o.still : fond riche fixe (vignettes) ; o.share : écu répété à l'identique, dessiné une fois
 */
export function armsSvg(look, o = {}) {
  const place = o.place ? ` x="${o.place[0]}" y="${o.place[1]}" width="${o.place[2]}" height="${o.place[3]}"` : '';
  const mode = o.mini ? 'mini' : o.still ? 'still' : 'live';
  const key = `arms:${mode}:${look.field}:${look.t1}:${look.t2}:${look.ct}:${look.charge}`;
  const body = o.share && mode !== 'live' ? sharedSvg(key, () => armsBody(look, mode)) : armsBody(look, mode);
  return `<svg class="arms arms-shield${o.cls ? ` ${o.cls}` : ''}"${place} viewBox="-6 -6 112 130" aria-hidden="true" focusable="false">${body}</svg>`;
}
function armsBody(look, mode) {
  const id = `ar${++uid}`;
  const H = 120;
  const outline = SHIELD;
  const defs = [];
  const a = paint(look.t1, `${id}a`, defs);
  const b = paint(look.t2, `${id}b`, defs);
  // fond riche fixe (vignette) : le même sous tous les écus d'une page qui le portent, dessiné une fois
  const rich = () => richField(look.field, TINCTURES[look.t1] ?? TINCTURES.gueules, TINCTURES[look.t2] ?? TINCTURES.or, 100, H, mode);
  const field = RICH.has(look.field) ? (mode === 'live' ? rich() : sharedSvg(`arms-field:${mode}:${look.field}:${look.t1}:${look.t2}`, rich)) : fieldSvg(look.field, a, b, H);
  const cy = look.field === 'cercle' ? H * 0.46 + 4 : 54;
  const size = look.field === 'cercle' ? H * 0.52 : 60;
  const charge = chargeSvg(look.charge, look.ct, { y: cy, size });
  // liseré de métal : argent si le meuble est d'argent, or sinon
  const rim = look.ct === 'argent' ? ['#ffffff', '#d4d6dc', '#9ea2ac', '#e8e9ec', '#6c707a'] : ['#fff2b8', '#e3b246', '#a8741c', '#f2d27a', '#7a5010'];
  return `<defs>${defs.join('')}<clipPath id="${id}c"><path d="${outline}"/></clipPath>
    <linearGradient id="${id}g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1208" stop-opacity=".3"/></linearGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2=".3" y2="1">${rim.map((c, i) => `<stop offset="${[0, 0.35, 0.5, 0.65, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
    <pattern id="${id}p" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 5H10M5 0V10" stroke="#000" stroke-opacity=".07" stroke-width=".8"/><circle cx="5" cy="5" r="1" fill="#fff" fill-opacity=".12"/></pattern></defs>
  <path d="${outline}" fill="${INK}" transform="translate(2.4 3.6)" opacity=".3"/>
  <g clip-path="url(#${id}c)">${field}<rect x="-4" y="-4" width="108" height="${H + 8}" fill="url(#${id}p)"/>
    <path d="${outline}" fill="none" stroke="#1a0b06" stroke-opacity=".32" stroke-width="12"/>${charge}<rect x="-4" y="-4" width="108" height="${H + 8}" fill="url(#${id}g)"/></g>
  <path d="${outline}" fill="none" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
  <path d="${outline}" fill="none" stroke="url(#${id}r)" stroke-width="5.6" stroke-linejoin="round"/>
  <path d="${outline}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linejoin="round" transform="translate(-.6 -.8)"/>
  <path d="${outline}" fill="none" stroke="${INK}" stroke-opacity=".8" stroke-width="1.3" stroke-linejoin="round" transform="translate(50 ${H / 2}) scale(.95) translate(-50 ${-H / 2})"/>`;
}

/* ------------------------------------------------------------------ */
/* Fourrures (hermine, vair) : bannière et pastille                    */
/* ------------------------------------------------------------------ */
/*
 * Le fond de la bannière est peint en CSS (--a, --b) : hermine et vair y valaient argent et azur. Le motif est posé
 * en calque SVG dans le fond (furLayer), découpé selon la partition (furRegionB). Pastille : le motif seul, cadré
 * dans la pastille (avant : un écu de 72 × 86 px dont on ne voyait que le coin).
 * Les motifs (pl-fur-hermine, pl-fur-vair) sont posés une fois dans la page (sharedSvg), repris par chaque calque.
 */
const FURS = new Set(['hermine', 'vair']);
const FUR_DEFS = `<pattern id="pl-fur-hermine" width="14" height="16.8" patternUnits="userSpaceOnUse"><g transform="scale(.7)"><rect width="20" height="24" fill="#f4ecdc"/>
    ${['', 'translate(-10 12)', 'translate(10 12)'].map((tr) => `<g fill="${INK}"${tr ? ` transform="${tr}"` : ''}><path d="M10 7L12.5 17L10 15.5L7.5 17Z"/><circle cx="10" cy="5" r="1.6"/><circle cx="7" cy="7" r="1.4"/><circle cx="13" cy="7" r="1.4"/></g>`).join('')}</g></pattern>
  <pattern id="pl-fur-vair" width="12" height="12" patternUnits="userSpaceOnUse"><g transform="scale(.6)"><rect width="20" height="20" fill="#f4ecdc"/>
    <path d="M0 0H20V3L16 6V10H4V6L0 3Z M-10 10H10V13L6 16V20H-6V16L-10 13Z M10 10H30V13L26 16V20H14V16L10 13Z" fill="#2e5c8e"/></g></pattern>`;
/** Motifs de fourrure, à poser dans un <defs> : partagés dans la page (un <use> les garde), en ligne hors navigateur. */
const furDefs = () => `<defs>${sharedSvg('pl-fur', () => FUR_DEFS)}</defs>`;
/** Zone de la seconde couleur de chaque partition (géométrie des fonds CSS de css/plate.css), dans le fond (W × H). */
export function furRegionB(field, W, H) {
  const R = (x, y, w, h) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}Z`;
  let d = '';
  switch (field) {
    case 'parti': return R(W / 2, 0, W / 2, H);
    case 'coupe': return R(0, H / 2, W, H / 2);
    case 'fasce': for (let k = 0; k < 4; k++) d += R(0, H * (0.125 + 0.25 * k), W, H * 0.125); return d;
    case 'pale': for (let x = 15; x < W; x += 30) d += R(x, 0, 15, H); return d;
    case 'cercle': return `M45 ${r1(H / 2)}a33 33 0 1 0 66 0a33 33 0 1 0 -66 0Z`;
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
      return `M${out.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`;
    }
    case 'gironne':
      for (let k = 0; k < 8; k++) {
        const a0 = ((-90 + 45 * k) * Math.PI) / 180;
        const a1 = a0 + (22.5 * Math.PI) / 180;
        d += `M78 ${r1(H / 2)}L${r1(78 + 500 * Math.cos(a0))} ${r1(H / 2 + 500 * Math.sin(a0))}L${r1(78 + 500 * Math.cos(a1))} ${r1(H / 2 + 500 * Math.sin(a1))}Z`;
      }
      return d;
    default: return '';
  }
}
/**
 * Calque de fourrure du fond de la bannière (300 × h, cadre d'épaisseur w unités) : '' sans fourrure, ou sur un
 * fond riche (il garde la couleur unie).
 */
export function furLayer(look, h = 80, w = 4.5) {
  const fa = FURS.has(look.t1);
  const fb = FURS.has(look.t2);
  if ((!fa && !fb) || RICH.has(look.field)) return '';
  const W = 300 - 2 * w;
  const H = h - 2 * w;
  const bz = furRegionB(look.field, W, H);
  let s = fa ? `<rect width="${r1(W)}" height="${r1(H)}" fill="url(#pl-fur-${look.t1})"/>` : '';
  if (bz && fb) s += `<path d="${bz}" fill="url(#pl-fur-${look.t2})" opacity=".6"/>`;
  else if (bz && fa) s += `<path d="${bz}" style="fill:var(--mix)"/>`;
  return s ? `<svg class="plate-fur" viewBox="0 0 ${r1(W)} ${r1(H)}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${furDefs()}${s}</svg>` : '';
}

/* ------------------------------------------------------------------ */
/* Vignettes de l'éditeur                                              */
/* ------------------------------------------------------------------ */

/**
 * Vignette d'une pièce, dessinée avec le reste du look : fond (écu fixe ; ciels de nuit en version légère), émail
 * (pastille ; le motif seul pour les fourrures), meuble (le meuble seul). Cadres et effets : partPreview (plate.js).
 */
export function partSwatch(kind, id, look) {
  if (kind === 'tincture') {
    if (FURS.has(id))
      return `<span class="sw-tinct sw-tinct-fur" style="--c:${TINCTURES[id]}"><svg class="sw-furdot" viewBox="0 0 28 28" aria-hidden="true" focusable="false">${furDefs()}<rect width="28" height="28" fill="url(#pl-fur-${id})"/></svg></span>`;
    return `<span class="sw-tinct" style="--c:${TINCTURES[id] ?? TINCTURES.argent}"></span>`;
  }
  if (kind === 'charge')
    return `<svg class="sw-arms sw-meuble" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${sharedSvg(`meuble:${id}:${look?.ct}`, () => meubleInner(id, look?.ct))}</svg>`;
  if (kind === 'field') return armsSvg({ ...look, field: id, charge: 'aucun' }, { cls: 'sw-arms', still: true, mini: true });
  return '';
}

/* ------------------------------------------------------------------ */
/* Médailles                                                           */
/* ------------------------------------------------------------------ */
/*
 * La rareté du palier (tierOf, js/unlocks.js) décide de tout : matière, forme, ornements, éclat. Seule l'icône
 * dépend de la rubrique du palier (M_ICON_OF). Rien n'est animé.
 *   I Ordinaire : bronze, rond simple ; II Ouvragé : fer, bord perlé ; III Précieux : argent, lobé, ruban d'azur ;
 *   IV Glorieux : or, étoilé à pointes, ruban de gueules, un éclat ; V Légendaire : or émaillé de pourpre, grande
 *   étoile, couronne, ruban pourpre, deux éclats.
 */
const RARITY = [null,
  { name: 'Ordinaire', shape: 'rond', rim: ['#f0ad7a', '#ad5d29', '#5c2608'], face: ['#efb07c', '#c27a3f', '#7a3a14'], ink: '#2a0f03', emb: '#ffd2a8', ribbon: null, glint: 0, crown: false },
  { name: 'Ouvragé', shape: 'perle', rim: ['#c9ced6', '#6c727b', '#23272d'], face: ['#6f757e', '#4b5058', '#24272c'], ink: '#f4f6f8', emb: '#15181c', ribbon: null, glint: 0, crown: false },
  { name: 'Précieux', shape: 'lobe', rim: ['#ffffff', '#cfd2d6', '#6f747c'], face: ['#ffffff', '#d8dadd', '#8b9097'], ink: '#1f232a', emb: '#ffffff', ribbon: ['#2e5c8e', '#173554', '#e8eef5'], glint: 0, crown: false },
  { name: 'Glorieux', shape: 'etoile', rim: ['#fff7c2', '#f0bf32', '#9c6200'], face: ['#fff0a6', '#ebb52c', '#9a6008'], ink: '#2f1a00', emb: '#fff8d6', ribbon: ['#a8341f', '#5e170b', '#ffd860'], glint: 1, crown: false },
  { name: 'Légendaire', shape: 'gloire', rim: ['#fff7c2', '#f0bf32', '#9c6200'], face: ['#8a4c93', '#6d3568', '#2c0d31'], ink: '#ffe08a', emb: '#1c0620', ribbon: ['#6d3568', '#33103a', '#ffd860'], glint: 2, crown: true },
];
/* Icônes des médailles (boîte 24 × 24, couleur courante) */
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
  etoiles: `<path d="${star(5, 6, 2.6, 12, 7)}"/><path d="${star(5, 5, 2.1, 5.5, 17)}"/><path d="${star(5, 5, 2.1, 18.5, 17)}"/>`,
  table: '<ellipse cx="12" cy="13" rx="7" ry="4.5"/><g><circle cx="12" cy="5" r="2"/><circle cx="3" cy="10" r="2"/><circle cx="21" cy="10" r="2"/><circle cx="5.5" cy="19.5" r="2"/><circle cx="18.5" cy="19.5" r="2"/></g>',
  marteau: '<path d="M4 4.5l7-2.5 3 3-2 2 1.5 1.5-2 2L10 9 8 11z"/><path d="M11.5 10.5l9 9-2 2-9-9z"/>',
  fiole: '<path d="M9.5 2h5v2h-1v4.5c3.5 1.2 6 4.3 6 7.8A6 6 0 0 1 13.5 22h-3A6 6 0 0 1 4.5 16.3c0-3.5 2.5-6.6 6-7.8V4h-1z"/><path d="M6.6 15h10.8a4.5 4.5 0 0 1-4 5h-2.8a4.5 4.5 0 0 1-4-5z" fill="#fff7e0" opacity=".85"/>',
  cor: '<path d="M2.5 8c0 7.5 4 11.5 10.5 11.5 4.5 0 7-2.5 8.5-6l1.5.5-.5-7-5 3.5 1.5.6c-1 2.5-3 4-5.5 4-4 0-6.5-3-6.5-7z"/><rect x="1" y="5.5" width="5" height="3" rx="1"/>',
  cloche: '<path d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6C17 5 18 8 18 12c0 3 1 4.5 2.5 5.5v1.5h-17v-1.5C5 16.5 6 15 6 12c0-4 1-7 4.4-7.9A1.6 1.6 0 0 1 12 2.5z"/><circle cx="12" cy="21" r="2"/>',
  couronne: '<path d="M3 18L2 7l5 4 5-7 5 7 5-4-1 11z"/><path d="M3 19.5h18v2.5H3z"/>',
  lys: `<path d="${LYS}" transform="scale(.24)"/>`,
};
/** Icône de chaque palier (celle de sa série pour les nouveaux paliers). */
const M_ICON_OF = {
  tr350: 'coupe', tr400: 'coupe', tr450: 'coupe', tr500: 'coupe', tr550: 'coupe', tr600: 'coupe', tr700: 'coupe', tr800: 'coupe', tr1000: 'couronne',
  g5: 'de', g10: 'de', g25: 'de', g50: 'de', g100: 'de', g200: 'de',
  w1: 'epees', w5: 'epees', w10: 'epees', w25: 'epees', w50: 'couronne', w100: 'epees',
  b1: 'bot', b5: 'bot', b10: 'bot', b25: 'bot', b3: 'trois',
  'c-fight': 'hache', 'c-boss': 'dragon', 'c-act': 'parchemin', 'c-won': 'chateau', 'c-heroic': 'heaume',
  'x-turn1000': 'bourse', 'x-turn1500': 'bourse', 'x-turn2000': 'bourse', 'x-turn3000': 'bourse',
  'x-hot': 'flamme', 'x-hot3': 'flamme', 'x-clean': 'ecu', 'x-clean3': 'ecu', 'x-streak3': 'etoiles', 'x-streak5': 'etoiles',
  'x-table5': 'table', 'x-crush': 'marteau', 'x-powers1': 'fiole', 'x-powers5': 'fiole',
  'x-tdb5': 'cor', 'x-tdb20': 'cor', 'x-fion5': 'cloche', 'x-fion20': 'cloche',
};
const M_C = [30, 33];
/** Contour de chaque forme (boîte 60 × 70, centre M_C). */
function mShape(shape) {
  const [cx, cy] = M_C;
  const polar = (n, rf) => `M${Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 - Math.PI / 2;
    const r = rf(k, a);
    return `${r1(cx + r * Math.cos(a))} ${r1(cy + r * Math.sin(a))}`;
  }).join('L')}Z`;
  if (shape === 'rond' || shape === 'perle') return polar(72, () => 24);
  if (shape === 'lobe') return polar(96, (k, a) => 23 + 2.6 * Math.cos(8 * (a + Math.PI / 2)));
  if (shape === 'etoile') return polar(32, (k) => (k % 2 ? 22 : 26.5));
  return polar(32, (k) => (k % 2 ? 21.5 : 27.5));
}
const mCircle = (r) => `M${M_C[0] - r} ${M_C[1]}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const mSpark = (x, y, s) => `M${x} ${r1(y - s)}Q${r1(x + s * 0.14)} ${r1(y - s * 0.14)} ${r1(x + s)} ${y}Q${r1(x + s * 0.14)} ${r1(y + s * 0.14)} ${x} ${r1(y + s)}Q${r1(x - s * 0.14)} ${r1(y + s * 0.14)} ${r1(x - s)} ${y}Q${r1(x - s * 0.14)} ${r1(y - s * 0.14)} ${x} ${r1(y - s)}Z`;
/** Luminance relative (WCAG) d'une couleur hex. */
function hexLum(h) {
  const c = [0, 1, 2].map((i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
/** Rareté d'un palier, de 1 à 5 (tierOf, js/unlocks.js). */
const rarityOf = (ruleId) => Math.min(5, Math.max(1, Math.round(tierOf(ruleId)) || 3));
/** Corps de la médaille d'un palier, à la matière, à la forme et aux ornements de sa rareté. */
function medalBody(ruleId, tier) {
  const t = RARITY[tier];
  const g = `md${++uid}`;
  const [cx, cy] = M_C;
  const ic = M_ICON_OF[ruleId] ?? 'lys';
  // détails clairs des icônes (points du dé, lignes du parchemin) : sombres quand l'icône est claire
  const light = hexLum(t.ink) > 0.5;
  const icn = (M_ICN[ic] ?? M_ICN.lys).replaceAll('#fff7e0', light ? t.face[2] : '#fff7e0');
  const icon = (fill, dx, dy, op) => `<g transform="translate(${r1(cx - 13.2 + dx)} ${r1(cy - 13.2 + dy)}) scale(1.1)" fill="${fill}" color="${fill}" opacity="${op}">${icn}</g>`;
  const out = mShape(t.shape);
  const ribbon = t.ribbon
    ? `<path d="M19 48L13 68L20.5 63.5L25 70L29.5 53ZM41 48L47 68L39.5 63.5L35 70L30.5 53Z" fill="${t.ribbon[0]}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
       <path d="M20.8 52L16.6 65M39.2 52L43.4 65" stroke="${t.ribbon[2]}" stroke-width="1.5"/>`
    : '';
  const beads = t.shape === 'perle'
    ? Array.from({ length: 22 }, (_, k) => {
      const a = (k / 22) * Math.PI * 2;
      return `<circle cx="${r1(cx + 21.6 * Math.cos(a))}" cy="${r1(cy + 21.6 * Math.sin(a))}" r="1.35" fill="${t.rim[0]}" stroke="${t.rim[2]}" stroke-width=".5"/>`;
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

/** Médaille d'un palier (boîte 60 × 70), à la rareté du palier, dessinée une fois par page (sharedSvg). */
export function medalSvg(ruleId, cls = '') {
  const rule = RULE[ruleId];
  if (!rule) return '';
  const t = rarityOf(ruleId);
  return `<svg class="medal medal-${rule.group} medal-r${t}${cls ? ` ${cls}` : ''}" data-rule="${ruleId}" data-rarity="${t}" viewBox="0 0 60 70" aria-hidden="true" focusable="false">${sharedSvg(`medal:${ruleId}:${t}`, () => medalBody(ruleId, t))}</svg>`;
}

/** Emplacement de médaille vide (gris, cadenas). */
export function medalSlotSvg(cls = '') {
  return `<svg class="medal medal-slot${cls ? ` ${cls}` : ''}" viewBox="0 0 60 70" aria-hidden="true" focusable="false">${sharedSvg(
    'medal-slot',
    () => `<path d="M7 5H53V30C53 51 42 61 30 67C18 61 7 51 7 30Z" fill="#b9b0a4" fill-opacity=".55" stroke="${INK}" stroke-opacity=".35" stroke-width="2" stroke-linejoin="round"/>
  <g transform="translate(20 22)" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width="2.4"><rect x="1" y="9" width="18" height="14" rx="3" fill="${INK}" fill-opacity=".35" stroke="none"/><path d="M4.5 9V6a5.5 5.5 0 0 1 11 0v3"/></g>`
  )}</svg>`;
}

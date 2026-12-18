// Armoiries dessinées (SVG en ligne) d'après un look (js/unlocks.js) :
//
//   armsSvg(look, { crown, cls, place })  écu (100 × 120), timbré de son ornement si crown
//   partSwatch(kind, id, look)            vignette d'une pièce pour l'éditeur (forme, fond, émail, meuble…)
//   medalSvg(ruleId, cls)                 médaille d'un palier (ruban de la rubrique, disque, marque)
//
// Le fond est dessiné dans une boîte 100 × H puis découpé par le contour ; un reflet et un cerne d'encre
// lui donnent du relief. Couleurs accordées à la DA (encre #3b1a12, crème, rouille).
import { LYS } from './art.js';
import { RULE } from '../unlocks.js';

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
/* Contours                                                            */
/* ------------------------------------------------------------------ */

const SHAPES = {
  classique: 'M4 4H96V54C96 86 75 105 50 117C25 105 4 86 4 54Z',
  francais: 'M4 4H96V86Q96 100 82 100H64Q55 100 50 117Q45 100 36 100H18Q4 100 4 86Z',
  rond: 'M50 12A48 48 0 1 1 49.9 12Z',
  ogive: 'M50 2C78 12 96 34 96 62C96 90 75 109 50 118C25 109 4 90 4 62C4 34 22 12 50 2Z',
  losange: 'M50 2L97 60L50 118L3 60Z',
  echancre: 'M4 8Q34 1 62 5Q66 17 80 15L96 9V56C96 88 75 106 50 117C25 106 4 88 4 56Z',
};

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
 * Meubles (boîte 100 × 100) : liste de [d, rôle].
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
    ['M50 8L88 25L50 42L12 25Z'],
    ['M12 25L50 42V92L12 74Z'],
    ['M88 25L50 42V92L88 74Z', 'shade'],
    [`${ell(50, 25, 7, 3.6, 0)}${ell(22, 41, 4, 5.6, 24)}${ell(40, 73, 4, 5.6, 24)}${ell(59, 51, 4, 5.6, -24)}${ell(68.5, 63, 4, 5.6, -24)}${ell(78, 75, 4, 5.6, -24)}`, 'cut'],
    ['M18 28L48 14', 'hi'],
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
    ['M12.3 44.7A40 40 0 1 0 87.7 44.7A38 38 0 0 1 12.3 44.7Z'],
    ['M80 66A40 40 0 0 1 20 66A40 38 0 0 0 80 66Z', 'shade'],
    ['M18 56Q26 74 46 78', 'hi'],
  ],
  cor: [
    ['M8 26H30V42H8Z', 'shade'],
    ['M14 40Q14 82 54 82Q80 82 88 58L97 62L95 30L72 42L80 48Q72 66 54 66Q30 66 28 40Z'],
    ['M80 48L72 42L95 30L97 62L88 58Q91 52 80 48Z', 'shade'],
    ['M18 38Q26 10 54 16Q78 22 78 46', 'strap'],
    ['M24 56L36 48M44 70L48 80M66 64L72 76', 'line'],
    ['M20 44Q22 64 40 74', 'hi'],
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

function chargeSvg(id, color, { x = 50, y = 56, size = 46 } = {}) {
  const parts = CHARGES[id] ?? [];
  if (!parts.length) return '';
  const s = size / 100;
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
  return `<g transform="translate(${r1(x - size / 2)} ${r1(y - size / 2)}) scale(${s})"><g opacity=".3" transform="translate(2 3)">${outline}</g>${outline}${body}</g>`;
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
    case 'chevron':
      return `${bg}<path d="M-2 ${r1(H * 0.78)}L50 ${r1(H * 0.3)}L102 ${r1(H * 0.78)}V${r1(H * 0.98)}L50 ${r1(H * 0.5)}L-2 ${r1(H * 0.98)}Z" fill="${b}" stroke="${INK}" stroke-width="1.6"/>`;
    case 'gironne': {
      let out = bg;
      const R = 200;
      for (let k = 0; k < 8; k += 2) {
        const a0 = (k * Math.PI) / 4;
        const a1 = ((k + 1) * Math.PI) / 4;
        out += `<path d="M${cx} ${r1(cy)}L${r1(cx + R * Math.cos(a0))} ${r1(cy + R * Math.sin(a0))}L${r1(cx + R * Math.cos(a1))} ${r1(cy + R * Math.sin(a1))}Z" fill="${b}"/>`;
      }
      return out;
    }
    case 'bordure':
      // la bordure suit le contour : l'émail 1 dans le contour réduit (voir armsSvg)
      return rect(-2, -2, W + 4, H + 4, b);
    case 'onde': {
      let out = bg;
      const h = H / 7;
      for (let k = 0; k < 3; k++) {
        const y = h * (2 * k + 1.4);
        let d = `M-4 ${r1(y)}`;
        for (let x = -4; x < 104; x += 16) d += `Q${x + 4} ${r1(y - 5)} ${x + 8} ${r1(y)}T${x + 16} ${r1(y)}`;
        d += `V${r1(y + h)}`;
        for (let x = 104; x > -4; x -= 16) d += `Q${x - 4} ${r1(y + h + 5)} ${x - 8} ${r1(y + h)}T${x - 16} ${r1(y + h)}`;
        out += `<path d="${d}Z" fill="${b}"/>`;
      }
      return out;
    }
    case 'croix': {
      const t = 22;
      return bg + rect(-2, cy - t / 2, W + 4, t, b) + rect(cx - t / 2, -2, t, H + 4, b);
    }
    case 'rayons': {
      let out = bg;
      const R = 200;
      for (let k = 0; k < 24; k += 2) {
        const a0 = (k * Math.PI) / 12;
        const a1 = ((k + 1) * Math.PI) / 12;
        out += `<path d="M${cx} ${r1(cy)}L${r1(cx + R * Math.cos(a0))} ${r1(cy + R * Math.sin(a0))}L${r1(cx + R * Math.cos(a1))} ${r1(cy + R * Math.sin(a1))}Z" fill="${b}"/>`;
      }
      return out;
    }
    default:
      return bg;
  }
}

/* ------------------------------------------------------------------ */
/* Cimiers (au-dessus de l'écu, ou autour)                             */
/* ------------------------------------------------------------------ */

function crownSvg(id, behind) {
  const gold = TINCTURES.or;
  const s = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  if (id === 'couronne' && !behind)
    return `<g transform="translate(22 -34) scale(.56)">${CHARGES.couronne
      .slice(0, 3)
      .map(([d]) => `<path d="${d}" fill="${gold}" ${s}/>`)
      .join('')}<path d="M30 85m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M50 85m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M70 85m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0" fill="${TINCTURES.gueules}"/></g>`;
  if (id === 'rayons' && behind)
    return `<g transform="translate(50 58)">${Array.from({ length: 16 }, (_, k) => `<path d="M-5 0L0 -86L5 0Z" fill="${gold}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" transform="rotate(${k * 22.5})"/>`).join('')}</g>`;
  if (id === 'lauriers' && behind) {
    const leaf = (x, y, a) => `<path d="M0 0C6 -6 14 -6 18 0C14 6 6 6 0 0Z" transform="translate(${x} ${y}) rotate(${a})" fill="${TINCTURES.sinople}" ${s}/>`;
    const side = (k) => Array.from({ length: 7 }, (_, i) => leaf(-8 + i * 1.5, 104 - i * 15, -60 - i * 6 + k * 40)).join('');
    return `<g>${side(0)}</g><g transform="translate(100 0) scale(-1 1)">${side(0)}</g>`;
  }
  if (id === 'ailes' && behind) {
    const wing = `<path d="M8 30C-10 20 -26 24 -34 6C-26 10 -20 8 -16 4C-26 0 -30 -8 -30 -16C-22 -8 -12 -6 -6 -8C-14 -14 -16 -22 -12 -30C-4 -18 6 -12 14 -10Z" fill="${TINCTURES.argent}" ${s}/>`;
    return `<g transform="translate(6 34)">${wing}</g><g transform="translate(94 34) scale(-1 1)">${wing}</g>`;
  }
  return '';
}

/* ------------------------------------------------------------------ */
/* Armoiries                                                           */
/* ------------------------------------------------------------------ */

/**
 * @param look armoiries (js/unlocks.js : lookOf)
 * @param o.kind 'shield' (écu) ou 'banner' (bannière suspendue) ; o.crown : dessiner le cimier ; o.cls : classe
 */
export function armsSvg(look, o = {}) {
  const id = `ar${++uid}`;
  const H = 120;
  const outline = SHAPES[look.shape] ?? SHAPES.classique;
  const defs = [];
  const a = paint(look.t1, `${id}a`, defs);
  const b = paint(look.t2, `${id}b`, defs);
  const ct = TINCTURES[look.ct] ?? TINCTURES.or;
  let field = fieldSvg(look.field, a, b, H);
  if (look.field === 'bordure') field += `<path d="${outline}" fill="${a}" stroke="${INK}" stroke-width="1.6" transform="translate(50 ${H / 2}) scale(.78) translate(-50 ${-H / 2})"/>`;
  const cy = look.field === 'cercle' ? H * 0.46 + 4 : look.shape === 'rond' ? 60 : 54;
  const size = look.field === 'cercle' ? H * 0.52 : look.field === 'bordure' ? 50 : look.shape === 'losange' ? 46 : 60;
  const charge = chargeSvg(look.charge, ct, { y: cy, size });
  // liseré de métal : argent si le meuble est d'argent, or sinon
  const rim = look.ct === 'argent' ? ['#ffffff', '#d4d6dc', '#9ea2ac', '#e8e9ec', '#6c707a'] : ['#fff2b8', '#e3b246', '#a8741c', '#f2d27a', '#7a5010'];
  const crown = o.crown ? look.crown ?? 'aucun' : 'aucun';
  const { vb } = shieldBox(crown);
  const place = o.place ? ` x="${o.place[0]}" y="${o.place[1]}" width="${o.place[2]}" height="${o.place[3]}"` : '';
  return `<svg class="arms arms-shield${o.cls ? ` ${o.cls}` : ''}"${place} viewBox="${vb}" aria-hidden="true" focusable="false">
  <defs>${defs.join('')}<clipPath id="${id}c"><path d="${outline}"/></clipPath>
    <linearGradient id="${id}g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1208" stop-opacity=".3"/></linearGradient>
    <linearGradient id="${id}r" x1="0" y1="0" x2=".3" y2="1">${rim.map((c, i) => `<stop offset="${[0, 0.35, 0.5, 0.65, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>
    <pattern id="${id}p" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 5H10M5 0V10" stroke="#000" stroke-opacity=".07" stroke-width=".8"/><circle cx="5" cy="5" r="1" fill="#fff" fill-opacity=".12"/></pattern></defs>
  ${crownSvg(crown, true)}
  <path d="${outline}" fill="${INK}" transform="translate(2.4 3.6)" opacity=".3"/>
  <g clip-path="url(#${id}c)">${field}<rect x="-4" y="-4" width="108" height="${H + 8}" fill="url(#${id}p)"/>
    <path d="${outline}" fill="none" stroke="#1a0b06" stroke-opacity=".32" stroke-width="12"/>${charge}<rect x="-4" y="-4" width="108" height="${H + 8}" fill="url(#${id}g)"/></g>
  <path d="${outline}" fill="none" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
  <path d="${outline}" fill="none" stroke="url(#${id}r)" stroke-width="5.6" stroke-linejoin="round"/>
  <path d="${outline}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linejoin="round" transform="translate(-.6 -.8)"/>
  <path d="${outline}" fill="none" stroke="${INK}" stroke-opacity=".8" stroke-width="1.3" stroke-linejoin="round" transform="translate(50 ${H / 2}) scale(.95) translate(-50 ${-H / 2})"/>
  ${crownSvg(crown, false)}
</svg>`;
}

/** Fanion des armoiries (boîte 100 × 230) : étoffe au fond et au meuble, galon d'or, plis, pointe en queue d'aronde. */
export function pennantSvg(look) {
  const id = `pn${++uid}`;
  const H = 200;
  const cut = 'M6 10H94V200L50 172L6 200Z';
  const defs = [];
  const a = paint(look.t1, `${id}a`, defs);
  const b = paint(look.t2, `${id}b`, defs);
  const ct = TINCTURES[look.ct] ?? TINCTURES.or;
  const charge = chargeSvg(look.charge, ct, { y: look.field === 'cercle' ? H * 0.46 + 4 : 82, size: 62 });
  return `<svg class="arms arms-pennant" viewBox="-4 -6 108 216" aria-hidden="true" focusable="false">
  <defs>${defs.join('')}<clipPath id="${id}c"><path d="${cut}"/></clipPath>
    <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".22" stop-color="#fff" stop-opacity=".14"/>
      <stop offset=".45" stop-color="#000" stop-opacity=".12"/><stop offset=".7" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
  <path d="${cut}" fill="${INK}" opacity=".3" transform="translate(3 4)"/>
  <g clip-path="url(#${id}c)">${fieldSvg(look.field, a, b, H)}${charge}<rect x="0" y="0" width="100" height="${H}" fill="url(#${id}f)"/></g>
  <path d="M13 10V188L50 164L87 188V10" fill="none" stroke="${TINCTURES.or}" stroke-width="3"/><path d="M13 10V188L50 164L87 188V10" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".8" transform="translate(1.4 0)"/>
  <path d="${cut}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
  <rect x="-2" y="2" width="104" height="10" rx="5" fill="${TINCTURES.or}" stroke="${INK}" stroke-width="3"/><path d="M4 5.5H96" stroke="#fff" stroke-opacity=".6" stroke-width="1.6"/>
</svg>`;
}

/** Ornement seul (derrière ou devant), dans la boîte de l'écu : pour timbrer une tête. */
export function ornamentSvg(crown, behind, cls = '') {
  const inner = crownSvg(crown ?? 'aucun', behind);
  return inner ? `<svg class="${cls}" viewBox="${shieldBox(crown).vb}" aria-hidden="true" focusable="false">${inner}</svg>` : '';
}

function shieldBox(crown) {
  const top = crown === 'couronne' ? 40 : crown === 'rayons' ? 30 : crown === 'ailes' ? 10 : 6;
  const side = crown === 'ailes' ? 40 : crown === 'rayons' ? 32 : crown === 'lauriers' ? 16 : 6;
  return { vb: `${-side} ${-top} ${100 + side * 2} ${124 + top}`, w: 100 + side * 2, h: 124 + top };
}

/* ------------------------------------------------------------------ */
/* Vignettes de l'éditeur                                              */
/* ------------------------------------------------------------------ */

/** Vignette d'une pièce, dessinée avec le reste du look (l'effet animé a sa propre vignette en CSS). */
export function partSwatch(kind, id, look) {
  if (kind === 'tincture') return `<span class="sw-tinct" style="--c:${TINCTURES[id]}">${id === 'hermine' || id === 'vair' ? armsSvg({ ...look, field: 'plein', t1: id, charge: 'aucun' }, { cls: 'sw-arms' }) : ''}</span>`;
  if (kind === 'fx') return `<span class="sw-fx fx-${id}"></span>`;
  const next = { ...look, [kind]: id };
  if (kind === 'crown') return armsSvg({ ...next, charge: 'aucun' }, { crown: true, cls: 'sw-arms' });
  if (kind === 'field') return armsSvg({ ...next, charge: 'aucun', shape: 'classique' }, { cls: 'sw-arms' });
  return armsSvg(next, { cls: 'sw-arms' });
}

/* ------------------------------------------------------------------ */
/* Médailles                                                           */
/* ------------------------------------------------------------------ */

/* Icônes des médailles (boîte 24 × 24, couleur courante) */
const ICN = {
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

/** Rubrique → forme ; palier → métal (bronze, argent, or, rubis, diamant) ; icône propre. */
const MEDAL = {
  tr350: ['coupe', 0], tr400: ['coupe', 0], tr450: ['coupe', 1], tr500: ['coupe', 1], tr600: ['coupe', 2], tr700: ['coupe', 2], tr800: ['coupe', 3], tr1000: ['couronne', 4],
  g5: ['de', 0], g10: ['de', 1], g25: ['de', 2], g50: ['de', 3], g100: ['de', 4],
  w1: ['epees', 0], w10: ['epees', 1], w25: ['epees', 2], w50: ['couronne', 3],
  b1: ['bot', 0], b10: ['bot', 1], b25: ['bot', 2], b3: ['trois', 3],
  'c-fight': ['hache', 0], 'c-boss': ['dragon', 1], 'c-act': ['parchemin', 2], 'c-won': ['chateau', 3], 'c-heroic': ['heaume', 4],
  'x-turn1000': ['bourse', 1], 'x-turn1500': ['bourse', 2], 'x-turn3000': ['bourse', 4], 'x-hot': ['flamme', 2], 'x-clean': ['ecu', 1],
  'x-streak3': ['etoiles', 2], 'x-table5': ['table', 1], 'x-crush': ['marteau', 3], 'x-powers5': ['fiole', 2], 'x-tdb5': ['cor', 1], 'x-fion5': ['cloche', 1],
};
// métal : [clair, moyen, sombre, couleur de l'icône]
const METALS = [
  ['#f3c08a', '#c07a3a', '#7a4419', '#3b1a12'],
  ['#ffffff', '#c9ccd3', '#7d818c', '#2b2f3a'],
  ['#fff1b0', '#e2ae3a', '#8f6012', '#3b1a12'],
  ['#ff9a86', '#c0392b', '#6e1410', '#fff1d6'],
  ['#f2fbff', '#9fd4f0', '#3f7fa8', '#14324a'],
];
const BADGES = {
  // rosette dentelée et ses rubans
  trophees: (g) => {
    const lobes = Array.from({ length: 20 }, (_, k) => {
      const a = (k / 20) * Math.PI * 2;
      return `${k ? 'L' : 'M'}${r1(30 + 23 * Math.cos(a))} ${r1(28 + 23 * Math.sin(a))}L${r1(30 + 19.5 * Math.cos(a + Math.PI / 20))} ${r1(28 + 19.5 * Math.sin(a + Math.PI / 20))}`;
    }).join('');
    return `<path d="M17 42L11 66L19 61L24 68L28 46ZM43 42L49 66L41 61L36 68L32 46Z" fill="#a8341f" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="${lobes}Z" fill="url(#${g}m)" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="30" cy="28" r="15.5" fill="url(#${g}d)" stroke="${INK}" stroke-opacity=".6" stroke-width="1.2"/>`;
  },
  // pièce au listel perlé
  parties: (g) => `<circle cx="30" cy="35" r="25" fill="url(#${g}m)" stroke="${INK}" stroke-width="2"/>
      <circle cx="30" cy="35" r="20" fill="url(#${g}d)" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2"/>
      <circle cx="30" cy="35" r="22.5" fill="none" stroke="${INK}" stroke-opacity=".4" stroke-width="1.6" stroke-dasharray="1.2 2.6"/>`,
  // blason
  campagne: (g) => `<path d="M7 5H53V30C53 51 42 61 30 67C18 61 7 51 7 30Z" fill="url(#${g}m)" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M12 10H48V30C48 47 39 55 30 60C21 55 12 47 12 30Z" fill="url(#${g}d)" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2"/>`,
  // hexagone d'acier riveté
  bots: (g) => `<path d="M30 6L55 20.5V49.5L30 64L5 49.5V20.5Z" fill="url(#${g}m)" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M30 11.5L50 23V47L30 58.5L10 47V23Z" fill="url(#${g}d)" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2"/>
      <g fill="${INK}" opacity=".55"><circle cx="30" cy="8.6" r="1.1"/><circle cx="52.4" cy="22" r="1.1"/><circle cx="52.4" cy="48" r="1.1"/><circle cx="30" cy="61.4" r="1.1"/><circle cx="7.6" cy="48" r="1.1"/><circle cx="7.6" cy="22" r="1.1"/></g>`,
  // losange
  exploits: (g) => `<path d="M30 3L57 35L30 67L3 35Z" fill="url(#${g}m)" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M30 10L51 35L30 60L9 35Z" fill="url(#${g}d)" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2"/>`,
};
const ICON_AT = { trophees: [30, 25], parties: [30, 31], campagne: [30, 30], bots: [30, 32], exploits: [30, 33] };

function medalMark(rule) {
  const n = rule.goal;
  if (rule.group === 'trophees') return n >= 1000 ? '1000' : `${n}`;
  if (rule.group === 'parties' || (rule.group === 'bots' && rule.metric === 'botWins')) return `${n}`;
  if (rule.metric === 'bestTurn') return n >= 1000 ? `${n / 1000}k`.replace('.', ',') : `${n}`;
  return '';
}

/** Médaille d'un palier (boîte 60 × 70). locked : emplacement vide, gris, cadenassé. */
export function medalSvg(ruleId, cls = '') {
  const rule = RULE[ruleId];
  if (!rule) return '';
  const g = `md${++uid}`;
  const [ic, tier] = MEDAL[ruleId] ?? ['lys', 2];
  const [hi, mid, lo, ink] = METALS[tier];
  const mark = medalMark(rule);
  const [cx, cy] = ICON_AT[rule.group] ?? [30, 32];
  const iy = mark ? cy - 4 : cy;
  return `<svg class="medal medal-${rule.group}${cls ? ` ${cls}` : ''}" viewBox="0 0 60 70" aria-hidden="true" focusable="false">
  <defs><linearGradient id="${g}m" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${mid}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
    <radialGradient id="${g}d" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="${hi}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient></defs>
  ${(BADGES[rule.group] ?? BADGES.exploits)(g)}
  <g transform="translate(${cx - 9.5} ${iy - 9.5}) scale(.79)" fill="${ink}" color="${ink}">${ICN[ic]}</g>
  ${mark ? `<text x="${cx}" y="${iy + 17.5}" text-anchor="middle" font-family="Alegreya, Georgia, serif" font-weight="800" font-size="${mark.length > 3 ? 8 : 9.5}" fill="${ink}">${mark}</text>` : ''}
  <path d="M16 20A17 17 0 0 1 32 11" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>
</svg>`;
}

/** Emplacement de médaille vide (gris, cadenas). */
export function medalSlotSvg(cls = '') {
  return `<svg class="medal medal-slot${cls ? ` ${cls}` : ''}" viewBox="0 0 60 70" aria-hidden="true" focusable="false">
  <path d="M7 5H53V30C53 51 42 61 30 67C18 61 7 51 7 30Z" fill="#b9b0a4" fill-opacity=".55" stroke="${INK}" stroke-opacity=".35" stroke-width="2" stroke-linejoin="round"/>
  <g transform="translate(20 22)" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width="2.4"><rect x="1" y="9" width="18" height="14" rx="3" fill="${INK}" fill-opacity=".35" stroke="none"/><path d="M4.5 9V6a5.5 5.5 0 0 1 11 0v3"/></g>
</svg>`;
}

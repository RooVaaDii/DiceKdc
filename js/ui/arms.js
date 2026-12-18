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

/** Chaque meuble : liste de [d, rôle] ; rôle 'cut' = ajouré (couleur sombre), sinon couleur du meuble. */
const CHARGES = {
  aucun: [],
  lys: [[LYS]],
  etoile: [[star(5, 46, 19, 50, 54)]],
  de: [['M18 14H82Q90 14 90 22V78Q90 86 82 86H18Q10 86 10 78V22Q10 14 18 14Z'], ['M30 34m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M70 34m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M50 50m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M30 66m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M70 66m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0', 'cut']],
  coeur: [['M50 90C20 68 5 50 5 32C5 17 16 7 30 7C40 7 47 13 50 21C53 13 60 7 70 7C84 7 95 17 95 32C95 50 80 68 50 90Z']],
  chope: [
    ['M22 30H66V84Q66 93 57 93H31Q22 93 22 84Z'],
    ['M66 40H75Q87 40 87 52V64Q87 76 75 76H66V67H73Q78 67 78 62V54Q78 49 73 49H66Z'],
    ['M18 32Q16 20 28 20Q32 9 44 12Q52 5 60 13Q73 11 71 25Q72 32 66 32Z'],
    ['M33 44V82M44 44V82M55 44V82', 'line'],
  ],
  cle: [['M28 14A18 18 0 1 1 27.9 14ZM28 24A8 8 0 1 0 28.1 24Z M42 28H92V37H86V50H77V37H70V46H61V37H42Z']],
  hache: [['M46 8H54V94H46Z'], ['M54 16Q88 14 92 40Q88 64 54 60Z'], ['M46 26L30 33L46 40Z']],
  epee: [['M50 3L56 14V62H44V14Z'], ['M24 62H76V70H24Z'], ['M46 70H54V87H46Z'], ['M50 87m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0']],
  croissant: [['M12.3 44.7A40 40 0 1 0 87.7 44.7A38 38 0 0 1 12.3 44.7Z']],
  cor: [
    ['M14 38Q14 78 54 78Q78 78 86 58L95 62L94 34L72 44L80 49Q74 64 54 64Q30 64 28 38Z'],
    ['M10 30H32V40H10Z'],
    ['M21 38Q30 14 54 20Q74 26 76 46', 'line'],
  ],
  couronne: [
    ['M14 76L9 32L30 52L50 22L70 52L91 32L86 76Z'],
    ['M14 78H86V92H14Z'],
    ['M9 32m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M50 22m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M91 32m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0'],
    ['M30 85m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M50 85m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M70 85m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'cut'],
  ],
  tour: [
    ['M18 18H31V27H43V18H57V27H69V18H82V40H75V94H25V40H18Z'],
    ['M41 94V76A9 9 0 0 1 59 76V94ZM46 50H54V62H46Z', 'cut'],
  ],
  soleil: [[star(16, 47, 30)], ['M50 50m-22 0a22 22 0 1 0 44 0a22 22 0 1 0-44 0']],
  capybara: [
    ['M10 60Q8 42 22 34Q30 24 46 22Q50 12 58 14Q62 10 66 16Q82 20 90 38Q96 44 94 54Q92 66 80 68L78 82Q64 90 46 86Q24 82 16 72Q10 68 10 60Z'],
    ['M64 40m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M86 48m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M56 14Q58 22 62 24', 'cut'],
  ],
};

function chargeSvg(id, color, { x = 50, y = 56, size = 46 } = {}) {
  const parts = CHARGES[id] ?? [];
  if (!parts.length) return '';
  const s = size / 100;
  const cut = LIGHT.has(Object.keys(TINCTURES).find((k) => TINCTURES[k] === color) ?? '') ? 'rgba(59,26,18,.82)' : 'rgba(252,246,236,.85)';
  const body = parts
    .map(([d, role]) => {
      if (role === 'cut') return `<path d="${d}" fill="${cut}"/>`;
      if (role === 'line') return `<path d="${d}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>`;
      return `<path d="${d}" fill="${color}" fill-rule="evenodd" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke"/>`;
    })
    .join('');
  return `<g transform="translate(${r1(x - size / 2)} ${r1(y - size / 2)}) scale(${s})">${body}</g>`;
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
  const crown = o.crown ? look.crown ?? 'aucun' : 'aucun';
  const { vb } = shieldBox(crown);
  const place = o.place ? ` x="${o.place[0]}" y="${o.place[1]}" width="${o.place[2]}" height="${o.place[3]}"` : '';
  return `<svg class="arms arms-shield${o.cls ? ` ${o.cls}` : ''}"${place} viewBox="${vb}" aria-hidden="true" focusable="false">
  <defs>${defs.join('')}<clipPath id="${id}c"><path d="${outline}"/></clipPath>
    <linearGradient id="${id}g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1208" stop-opacity=".28"/></linearGradient></defs>
  ${crownSvg(crown, true)}
  <path d="${outline}" fill="${INK}" transform="translate(2.4 3.2)" opacity=".28"/>
  <g clip-path="url(#${id}c)">${field}${charge}<rect x="-4" y="-4" width="108" height="${H + 8}" fill="url(#${id}g)"/></g>
  <path d="${outline}" fill="none" stroke="#fffaf0" stroke-opacity=".55" stroke-width="1.6" transform="translate(50 ${H / 2}) scale(.93) translate(-50 ${-H / 2})" vector-effect="non-scaling-stroke"/>
  <path d="${outline}" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  ${crownSvg(crown, false)}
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

const MEDAL_COLORS = {
  trophees: ['#d9a73a', '#a8341f'],
  parties: ['#2e5c8e', '#f4ecdc'],
  bots: ['#3e7549', '#d9a73a'],
  campagne: ['#6d3568', '#d9a73a'],
  exploits: ['#a8341f', '#d9a73a'],
};

function medalMark(rule) {
  const n = rule.goal;
  if (rule.group === 'trophees') return n >= 1000 ? `${n / 1000}k` : `${n}`;
  if (rule.group === 'parties') return rule.metric === 'wins' ? (n === 1 ? '1re' : `${n}`) : `${n}`;
  if (rule.group === 'bots') return rule.metric === 'botsBeaten' ? '1v3' : `${n}`;
  return '';
}

export function medalSvg(ruleId, cls = '') {
  const rule = RULE[ruleId];
  if (!rule) return '';
  const [rib, rib2] = MEDAL_COLORS[rule.group] ?? MEDAL_COLORS.exploits;
  const mark = medalMark(rule);
  const sym =
    rule.group === 'campagne'
      ? `<g transform="translate(17 28) scale(.26)">${CHARGES.tour.map(([d, role]) => `<path d="${d}" fill="${role === 'cut' ? '#d9a73a' : INK}"/>`).join('')}</g>`
      : rule.group === 'exploits'
        ? `<path d="${star(5, 11, 4.6, 30, 41)}" fill="${INK}"/>`
        : '';
  return `<svg class="medal${cls ? ` ${cls}` : ''}" viewBox="0 0 60 70" aria-hidden="true" focusable="false">
  <path d="M14 0H28L34 24H20Z" fill="${rib}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M46 0H32L26 24H40Z" fill="${rib2}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="30" cy="41" r="19" fill="#d9a73a" stroke="${INK}" stroke-width="2.6"/>
  <circle cx="30" cy="41" r="13.5" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width="1.4"/>
  <path d="M19 33A14 14 0 0 1 36 28" fill="none" stroke="#fff6dd" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
  ${mark ? `<text x="30" y="${mark.length > 3 ? 44.5 : 46}" text-anchor="middle" font-family="Alegreya, Georgia, serif" font-weight="800" font-size="${mark.length > 3 ? 10 : mark.length > 2 ? 12 : 15}" fill="${INK}">${mark}</text>` : sym}
</svg>`;
}

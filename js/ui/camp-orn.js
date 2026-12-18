// Ornements de l'aventure (La Compagnie des Dés), dans la langue de l'app : aplats, encre, rouille, fraktur.
// Aucune couleur en dur : chaque tracé porte une classe, peinte par css/camp-route.css avec les jetons de l'app.
//
//   placeBadge(place, cls)         cartouche carré d'un lieu (pictogramme de camp-art.js)
//   mapHtml(g, core, { nodeAct })  carte de l'acte, de bas en haut : départ en bas, boss en haut ; sentiers, lieux,
//                                  fanion de la compagnie, décor de l'acte
//   chestSvg()                     coffre en aplats, couvercle qui s'ouvre
//   actLandscape(actId)            paysage d'ouverture d'un acte
//   ribbon(text, …)                titre entre deux filets (hérité : écrans des lots A et D)
//   rays / sparkles                vides, gardés tant que js/ui/camp/rewards.js (lot D) les appelle
import * as D from '../campaign/data.js';
import { placeIcon } from './camp-art.js';
import { DECORS } from './plate.js';

const f1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);


/* ------------------------------------------------------------------ */
/* Lieux                                                               */
/* ------------------------------------------------------------------ */

/** Cartouche d'un lieu : plaque carrée à coins creusés, pictogramme couleur du texte. */
export function placeBadge(place, cls = '') {
  return `<span class="card ck-place p-${place}${cls ? ` ${cls}` : ''}" aria-hidden="true">${placeIcon(place)}</span>`;
}

/** Nom d'un lieu et ce qu'on y trouve (l'élite et le boss sont nommés). */
export function placeName(act, place) {
  if (place === 'boss') return D.ENEMIES[act.boss].name;
  if (place === 'elite') return D.ENEMIES[act.elite].name;
  return D.PLACES[place].name;
}

/* ------------------------------------------------------------------ */
/* Carte de l'acte                                                     */
/* ------------------------------------------------------------------ */

/** Décor estompé de chaque acte sur la carte (js/ui/plate.js : DECORS). */
const ACT_DECOR = { foret: ['foret', 'chateau'], marais: ['lune', 'moulin'], pic: ['montagnes', 'dragon'], crypte: ['cathedrale', 'lune'] };
export const MW = 340;
const ROW = 92;
const TOP = 64;
const FOOT = 64;

/** Position (boîte 340 × h) du lieu j sur n à l'étape k (steps étapes) : deux colonnes qui serpentent, de bas en haut. */
function spot(k, j, n, steps) {
  const wob = Math.sin(k * 1.25) * 22;
  const x = n === 1 ? 170 + wob : (j === 0 ? 92 : 248) + wob * 0.6;
  return [f1(x), TOP + (steps - 1 - k) * ROW];
}

const curve = ([x0, y0], [x1, y1]) => `M${x0} ${y0}C${x0} ${f1(y0 - ROW * 0.5)} ${x1} ${f1(y1 + ROW * 0.5)} ${x1} ${y1}`;

/**
 * Carte de l'acte en cours. Sentiers possibles en pointillé ; chemin pris en trait plein (le dernier tronçon porte
 * .is-last) ; sentiers vers les lieux de l'étape en cours : .is-next .to-<j>. Lieux de l'étape : boutons
 * (`nodeAct`, data-k) ; lieux à venir : boutons qui disent leur nom (camp-place-info) ; lieux passés : inertes.
 */
export function mapHtml(g, core, { nodeAct = 'camp-place-node' } = {}) {
  const c = g.campaign;
  const act = D.ACTS[c.act] ?? D.ACTS[0];
  const route = act.route;
  const steps = route.length;
  const h = TOP + (steps - 1) * ROW + FOOT;
  const at = (k, j) => spot(k, j, route[k].length, steps);
  const chosen = route.map((opts, k) => {
    const p = c.path.find((x) => x.act === c.act && x.step === k);
    return p ? Math.max(0, opts.indexOf(p.place)) : null;
  });
  const reached = chosen.reduce((a, v, k) => (v != null ? k : a), -1); // dernière étape atteinte
  const S = [170, h - 10]; // départ, en bas
  let roads = '';
  let taken = '';
  const road = (d, { from, k2, j2 }) => {
    const isTaken = chosen[k2] === j2 && (from == null || chosen[k2 - 1] === from);
    if (isTaken) {
      taken += `<path d="${d}" class="map-taken${k2 === reached ? ' is-last' : ''}"/>`;
      return;
    }
    const next = k2 === c.step && (from == null ? c.step === 0 : chosen[k2 - 1] === from);
    roads += `<path d="${d}" class="map-road${next ? ` is-next to-${j2}` : ''}"/>`;
  };
  // départ : du bas de la carte aux lieux de la première étape
  route[0].forEach((_, j) => road(curve(S, at(0, j)), { from: null, k2: 0, j2: j }));
  for (let k = 0; k < steps - 1; k++) route[k].forEach((_, j) => route[k + 1].forEach((__, j2) => road(curve(at(k, j), at(k + 1, j2)), { from: j, k2: k + 1, j2 })));
  const [d1, d2] = ACT_DECOR[act.id] ?? ['foret', 'chateau'];
  const decor = (id, x, y, w, flip) => (DECORS[id] ? `<svg class="map-decor" x="${x}" y="${y}" width="${w}" height="${f1(w / 2)}" viewBox="0 0 160 80"><g ${flip ? 'transform="translate(160 0) scale(-1 1)"' : ''}>${DECORS[id]}</g></svg>` : '');
  const svg = `<svg class="map-svg" viewBox="0 0 ${MW} ${h}" preserveAspectRatio="none" aria-hidden="true">
    ${decor(d1, 150, 6, 200, false)}${decor(d2, -14, f1(h * 0.42), 170, true)}${decor(d1, 160, f1(h - 150), 190, false)}
    <g class="map-roads">${roads}</g><g class="map-taken-g">${taken}</g>
  </svg>`;
  const pos = ([x, y]) => `left:${f1((x / MW) * 100)}%;top:${f1((y / h) * 100)}%`;
  const single = route[c.step]?.length === 1;
  let nodes = '';
  route.forEach((opts, k) => {
    opts.forEach((place, j) => {
      const p = at(k, j);
      const name = placeName(act, place);
      const named = place === 'boss' || place === 'elite';
      if (k === c.step) {
        const tag = `<span class="mn-tag"><b>${esc(D.PLACES[place].name)}</b>${named ? `<span>${esc(name)}</span>` : ''}</span>`;
        nodes += single
          ? `<span class="map-node is-now p-${place}" style="${pos(p)}">${placeBadge(place)}${tag}</span>`
          : `<button class="map-node is-now p-${place}" type="button" data-act="${nodeAct}" data-k="${j}" style="${pos(p)}" aria-label="${esc(D.PLACES[place].name)}${named ? ` : ${esc(name)}` : ''}">${placeBadge(place)}${tag}</button>`;
      } else if (k > c.step) {
        nodes += `<button class="map-node is-later p-${place}" type="button" data-act="camp-place-info" data-place="${place}" style="${pos(p)}" aria-label="Plus loin : ${esc(name)}">${placeBadge(place)}${place === 'boss' ? `<span class="mn-tag mn-boss"><b>${esc(name)}</b></span>` : ''}</button>`;
      } else {
        nodes += `<span class="map-node ${chosen[k] === j ? 'is-done' : 'is-skipped'} p-${place}" style="${pos(p)}">${placeBadge(place)}</span>`;
      }
    });
  });
  // fanion de la compagnie : sur le dernier lieu atteint, ou au départ
  const flag = reached >= 0 ? at(reached, chosen[reached]) : S;
  const banner = `<span class="map-flag" style="${pos(flag)}" data-x="${flag[0]}" data-y="${flag[1]}" aria-hidden="true"><svg viewBox="0 0 30 44"><path class="mf-pole" d="M4 2V44"/><path class="mf-cloth" d="M5 4H27L22 11L27 18H5Z"/><circle class="mf-knob" cx="4" cy="2.5" r="2.2"/></svg></span>`;
  return `<div class="adv-map" style="aspect-ratio:${MW} / ${h}" data-w="${MW}" data-h="${h}">${svg}${nodes}${banner}</div>`;
}

/* ------------------------------------------------------------------ */
/* Coffre                                                              */
/* ------------------------------------------------------------------ */

/** Coffre en aplats : caisse rouille, ferrures d'encre, couvercle qui s'ouvre. */
export const chestSvg = () => `<svg class="adv-chest" viewBox="0 0 120 96" aria-hidden="true">
  <g class="ch-lid"><path class="ch-lid-p" d="M14 40L20 12Q60 2 100 12L106 40Z"/><path class="ch-band" d="M38 38L41 9M82 38L79 9"/></g>
  <path class="ch-body" d="M14 42H106V92H14Z"/>
  <path class="ch-band" d="M38 42V92M82 42V92"/>
  <path class="ch-lock" d="M52 52H68V68L60 74L52 68Z"/><circle class="ch-hole" cx="60" cy="60" r="2.4"/>
</svg>`;

/* ------------------------------------------------------------------ */
/* Ouverture d'un acte : paysage                                        */
/* ------------------------------------------------------------------ */

/** Sapin en aplat : trois étages, pied en bas (b), hauteur h. */
const fir = (x, b, h) => {
  const w = h * 0.36;
  return `M${f1(x)} ${f1(b - h)}L${f1(x + w * 0.55)} ${f1(b - h * 0.6)}H${f1(x + w * 0.3)}L${f1(x + w * 0.8)} ${f1(b - h * 0.28)}H${f1(x + w * 0.45)}L${f1(x + w)} ${f1(b)}H${f1(x - w)}L${f1(x - w * 0.45)} ${f1(b - h * 0.28)}H${f1(x - w * 0.8)}L${f1(x - w * 0.3)} ${f1(b - h * 0.6)}H${f1(x - w * 0.55)}Z`;
};
const firs = (list) => list.map(([x, b, h]) => fir(x, b, h)).join('');

/** Paysage de l'acte en trois plans d'encre sous un soleil rouille (décor de l'acte au centre). */
export function actLandscape(actId) {
  const [d1, d2] = ACT_DECOR[actId] ?? ['foret', 'chateau'];
  const focal = d2 === 'lune' ? d1 : d2;
  const sun = actId === 'crypte' || actId === 'marais' ? 'al-moon' : 'al-sun';
  return `<svg class="act-land" viewBox="0 0 360 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle class="${sun}" cx="128" cy="74" r="44"/>
    <g class="al-cloud"><rect x="236" y="38" width="74" height="9" rx="4.5"/><rect x="256" y="29" width="38" height="9" rx="4.5"/><rect x="30" y="52" width="46" height="7" rx="3.5"/></g>
    <path class="al-far" d="M0 150Q60 118 120 132T240 120Q300 110 360 128V190H0Z"/>
    ${DECORS[focal] ? `<svg class="al-focal" x="78" y="20" width="230" height="115" viewBox="0 0 160 80">${DECORS[focal]}</svg>` : ''}
    <path class="al-mid" d="M0 190V150Q70 120 150 138Q230 156 300 128Q332 116 360 124V190Z"/>
    <path class="al-firs" d="${firs([[18, 170, 88], [44, 166, 66], [68, 172, 46], [300, 166, 74], [330, 172, 96], [352, 170, 60]])}"/>
    <path class="al-near" d="M0 190V176Q90 150 180 166T360 160V190Z"/>
  </svg>`;
}

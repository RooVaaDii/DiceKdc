// Ornements de l'aventure (La Compagnie des Dés), dans la langue de l'app : aplats, encre, rouille, fraktur.
//
//   ribbon(text, { tone, size })   titre en fraktur entre deux filets (rouille, ou encre pour tone ink / cream)
//   mapHtml(g, core)               carte de l'acte : sentiers, pastilles des lieux, fanion de la compagnie, décor de l'acte
//   chestSvg()                     coffre en aplats, couvercle qui s'ouvre
//   signSvg(name)                  nom de l'auberge en titre
//   medal(place, cls)              pastille d'un lieu (rouille pour les combats, encre pour le boss)
//   rays / sparkles / scrollTop / scrollBottom : retirés (vides), gardés pour les appels existants
import * as D from '../campaign/data.js';
import { placeIcon } from './camp-art.js';
import { DECORS } from './plate.js';

const f1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const INK = '#3b1a12';
let uid = 0;

/** Titre en fraktur entre deux filets. */
export function ribbon(text, { tone = 'red', size = 1, cls = '' } = {}) {
  return `<h2 class="adv-rb t-${tone}${cls ? ` ${cls}` : ''}" style="--s:${size}"><span>${esc(text)}</span></h2>`;
}

export const rays = () => '';
export const sparkles = () => '';

/* ------------------------------------------------------------------ */
/* Médaillons des lieux                                                */
/* ------------------------------------------------------------------ */

/** Matière du médaillon d'un lieu : cire rouge (combats), or (élite, trésor), fer couronné (boss), bois (taverne). */
const MEDAL = { fight: 'wax', elite: 'gold', boss: 'iron', tavern: 'wood', event: 'parch', treasure: 'gold' };

export function medal(place, cls = '') {
  return `<span class="adv-medal m-${MEDAL[place] ?? 'wax'} p-${place}${cls ? ` ${cls}` : ''}" aria-hidden="true">${place === 'boss' ? '<i class="am-crown"></i>' : ''}${placeIcon(place)}</span>`;
}

/* ------------------------------------------------------------------ */
/* Carte de l'acte                                                     */
/* ------------------------------------------------------------------ */

/** Décor estompé de chaque acte sur la carte (js/ui/plate.js : DECORS). */
const ACT_DECOR = { foret: ['foret', 'chateau'], marais: ['lune', 'moulin'], pic: ['montagnes', 'dragon'], crypte: ['cathedrale', 'lune'] };
const MW = 340;
const ROW = 92;
const TOP = 58;

/** Position (boîte 340 × h) du nœud j sur n à l'étape k : deux colonnes qui serpentent. */
function spot(k, j, n) {
  const wob = Math.sin(k * 1.25) * 22;
  const x = n === 1 ? 170 + wob : (j === 0 ? 92 : 248) + wob * 0.6;
  return [f1(x), TOP + k * ROW];
}

/** Rose des vents. */
const compass = (x, y, r) => `<g class="map-compass" transform="translate(${x} ${y})">
  <circle r="${r}" fill="none" stroke="${INK}" stroke-opacity=".35"/><circle r="${f1(r * 0.72)}" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-dasharray="2 3"/>
  ${[0, 90, 180, 270].map((a) => `<path transform="rotate(${a})" d="M0 ${-r - 4}L${f1(r * 0.18)} 0L0 ${f1(r * 0.18)}L${f1(-r * 0.18)} 0Z" fill="${a ? INK : '#a8341f'}" fill-opacity="${a ? 0.45 : 0.85}"/>`).join('')}
  ${[45, 135, 225, 315].map((a) => `<path transform="rotate(${a})" d="M0 ${f1(-r * 0.7)}L${f1(r * 0.1)} 0L${f1(-r * 0.1)} 0Z" fill="${INK}" fill-opacity=".3"/>`).join('')}
  <text y="${-r - 7}" text-anchor="middle" font-size="9" fill="${INK}" fill-opacity=".6">N</text></g>`;

export function mapHtml(g, core) {
  const c = g.campaign;
  const act = D.ACTS[c.act] ?? D.ACTS[0];
  const route = act.route;
  const h = TOP + (route.length - 1) * ROW + 70;
  const chosen = route.map((opts, k) => {
    const p = c.path.find((x) => x.act === c.act && x.step === k);
    return p ? Math.max(0, opts.indexOf(p.place)) : null;
  });
  // sentiers : toutes les liaisons possibles en pointillé, le chemin pris en trait plein
  let roads = '';
  let taken = '';
  for (let k = 0; k < route.length - 1; k++) {
    route[k].forEach((_, j) => {
      route[k + 1].forEach((__, j2) => {
        const [x0, y0] = spot(k, j, route[k].length);
        const [x1, y1] = spot(k + 1, j2, route[k + 1].length);
        const d = `M${x0} ${y0}C${x0} ${f1(y0 + ROW * 0.5)} ${x1} ${f1(y1 - ROW * 0.5)} ${x1} ${y1}`;
        const on = chosen[k] === j && (chosen[k + 1] === j2 || (k + 1 === c.step && chosen[k + 1] == null));
        if (chosen[k] === j && chosen[k + 1] === j2) taken += `<path d="${d}" class="map-taken"/>`;
        else roads += `<path d="${d}" class="map-road${on ? ' is-next' : ''}"/>`;
      });
    });
  }
  // départ : du haut de la carte au premier nœud
  const [sx, sy] = spot(0, 0, route[0].length);
  const start = `<path d="M${sx} 0V${sy}" class="${chosen[0] != null ? 'map-taken' : 'map-road is-next'}"/>`;
  const [d1, d2] = ACT_DECOR[act.id] ?? ['foret', 'chateau'];
  const decor = (id, x, y, w, flip) => (DECORS[id] ? `<svg class="map-decor" x="${x}" y="${y}" width="${w}" height="${f1(w / 2)}" viewBox="0 0 160 80"><g ${flip ? 'transform="translate(160 0) scale(-1 1)"' : ''}>${DECORS[id]}</g></svg>` : '');
  const svg = `<svg class="map-svg" viewBox="0 0 ${MW} ${h}" preserveAspectRatio="none" aria-hidden="true">
    ${decor(d1, 150, 2, 200, false)}${decor(d2, -14, f1(h * 0.42), 170, true)}${decor(d1, 160, f1(h - 120), 190, false)}
    ${compass(34, 46, 16)}
    <g class="map-roads">${roads}${start}</g><g class="map-taken-g">${taken}</g>
  </svg>`;
  // nœuds
  let nodes = '';
  let flag = null;
  route.forEach((opts, k) => {
    opts.forEach((place, j) => {
      const [x, y] = spot(k, j, opts.length);
      const pos = `left:${f1((x / MW) * 100)}%;top:${f1((y / h) * 100)}%`;
      const done = chosen[k] != null;
      const now = k === c.step;
      const name = place === 'boss' ? D.ENEMIES[act.boss].name : place === 'elite' ? D.ENEMIES[act.elite].name : D.PLACES[place].hint;
      if (now) {
        nodes += `<button class="map-node is-now p-${place}" type="button" data-act="camp-place" data-k="${j}" style="${pos};--j:${j}" aria-label="${esc(D.PLACES[place].name)} : ${esc(name)}">
          ${medal(place)}<span class="mn-tag"><b>${D.PLACES[place].name}</b><small>${esc(name)}</small></span></button>`;
      } else {
        const st = done ? (chosen[k] === j ? 'is-done' : 'is-skipped') : 'is-later';
        nodes += `<span class="map-node ${st} p-${place}" style="${pos}">${medal(place)}${place === 'boss' ? `<span class="mn-tag mn-boss"><b>${esc(D.ENEMIES[act.boss].name)}</b></span>` : ''}</span>`;
        if (done && chosen[k] === j) flag = [x, y];
      }
    });
  });
  // bannière de la compagnie : sur le dernier lieu atteint (ou au départ)
  const [fx, fy] = flag ?? [sx, 12];
  const banner = `<span class="map-flag" style="left:${f1((fx / MW) * 100)}%;top:${f1((fy / h) * 100)}%" aria-hidden="true"><svg viewBox="0 0 30 44"><path d="M4 2V44" stroke="${INK}" stroke-width="2.2"/><path d="M5 4H27L22 11L27 18H5Z" fill="#a8341f" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="4" cy="2.5" r="2.2" fill="#e8b94a" stroke="${INK}"/></svg></span>`;
  return `<div class="adv-map" style="aspect-ratio:${MW} / ${h}" aria-label="La route de l'acte">${svg}${nodes}${banner}</div>`;
}

/* ------------------------------------------------------------------ */
/* Parchemin, coffre, enseigne                                         */
/* ------------------------------------------------------------------ */

export const scrollTop = () => '';
export const scrollBottom = () => '';

/** Coffre en aplats : caisse rouille, ferrures d'encre, couvercle qui s'ouvre. */
export const chestSvg = () => `<svg class="adv-chest" viewBox="0 0 120 96" aria-hidden="true">
  <g class="ch-lid"><path d="M14 40L20 12Q60 2 100 12L106 40Z" fill="#7e2313"/><path d="M38 38L41 9M82 38L79 9" stroke="${INK}" stroke-width="4"/></g>
  <path d="M14 42H106V92H14Z" fill="#a8341f"/>
  <path d="M38 42V92M82 42V92" stroke="${INK}" stroke-width="4"/>
  <path d="M52 52H68V68L60 74L52 68Z" fill="${INK}"/><circle cx="60" cy="60" r="2.4" fill="#fdf6ea"/>
</svg>`;

/** Nom de l'auberge, en titre. */
export const signSvg = (name) => `<h2 class="adv-sign">${esc(name)}</h2>`;

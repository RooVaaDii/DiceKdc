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

/* ------------------------------------------------------------------ */
/* Ouverture d'un acte : paysage, route en losanges                     */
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

const DIAMOND_ICON = {
  done: '<path d="M-6 0l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  now: '<path d="M-7-7l14 14M7-7L-7 7M-8-4l4-4M8-4l-4-4M-8 4l4 4M8 4l-4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  lock: '<rect x="-5.5" y="-1.5" width="11" height="8.5" rx="1.5" fill="currentColor"/><path d="M-3.4-1.5v-2.6a3.4 3.4 0 0 1 6.8 0v2.6" fill="none" stroke="currentColor" stroke-width="2"/>',
  boss: '<path d="M0-8c-5 0-8 3.2-8 7.4 0 3 1.5 5 3.3 6.2V8h9.4V5.6C6.5 4.4 8 2.4 8-.6 8-4.8 5-8 0-8Z" fill="currentColor"/><circle cx="-3" cy="-.5" r="2" class="al-hole"/><circle cx="3" cy="-.5" r="2" class="al-hole"/>',
};

/** Route de l'acte : un losange par étape, fait (coche), en cours (épées), à venir (cadenas), boss au bout. */
export function actRoute(c) {
  const act = D.ACTS[c.act] ?? D.ACTS[0];
  const n = act.route.length;
  const W = 360;
  const pts = Array.from({ length: n }, (_, k) => {
    const x = 30 + (k * (W - 60)) / Math.max(1, n - 1);
    const y = 96 - (k / Math.max(1, n - 1)) * 52 + (k % 2 ? -8 : 8);
    return [f1(x), f1(y)];
  });
  let path = `M${pts[0][0]} ${pts[0][1]}`;
  for (let k = 1; k < n; k++) {
    const [x0, y0] = pts[k - 1];
    const [x1, y1] = pts[k];
    const mx = f1((x0 + x1) / 2);
    path += `C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
  }
  const marks = pts
    .map(([x, y], k) => {
      const st = k < c.step ? 'done' : k === c.step ? 'now' : 'lock';
      const ico = k === n - 1 && st === 'lock' ? 'boss' : st;
      const s = st === 'now' ? 17 : 13;
      return `<g class="ar-node is-${st}" transform="translate(${x} ${y})" style="--k:${k}"><rect class="ar-halo" x="${-s - 5}" y="${-s - 5}" width="${2 * s + 10}" height="${2 * s + 10}" rx="4" transform="rotate(45)"/><rect class="ar-dia" x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" rx="3" transform="rotate(45)"/><g class="ar-ico" transform="scale(${st === 'now' ? 1.05 : 0.85})">${DIAMOND_ICON[ico]}</g></g>`;
    })
    .join('');
  return `<svg class="act-route" viewBox="0 0 ${W} 150" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Étape ${Math.min(c.step + 1, n)} sur ${n}">
    <path class="ar-hill1" d="M0 150V96Q50 70 110 92T230 80Q290 66 360 86V150Z"/>
    <path class="ar-firs" d="${firs([[16, 120, 52], [36, 126, 40], [96, 132, 34], [214, 128, 40], [236, 134, 30], [318, 116, 48], [342, 124, 58]])}"/>
    <path class="ar-hill2" d="M0 150V128Q80 112 170 124T360 118V150Z"/>
    <path class="ar-path" d="${path}"/>
    ${marks}
  </svg>`;
}

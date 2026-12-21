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

const f1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);


/* ------------------------------------------------------------------ */
/* Décors de la carte (boîte 160 × 80, silhouettes)                    */
/* ------------------------------------------------------------------ */

// Venus de la bannière (js/ui/plate.js, où il n'y a plus de décor) : les sept décors des actes (ACT_DECOR).
// Trois plans : s1 lointain, s2 milieu, s3 proche (silhouettes à la couleur du texte, plus ou moins estompées),
// et des touches de couleur qui vivent : fenêtres qui vacillent, lune, vitrail, phare, aurore, dômes dorés.
const crenels = (x, y, w, n) => Array.from({ length: n }, (_, k) => `M${f1(x + (k * w) / n)} ${y}h${f1(w / n / 2)}v-4h-${f1(w / n / 2)}Z`).join('');
const tower = (x, y, w, h) => `M${x} ${y + h}V${y}H${x + w}V${y + h}Z${crenels(x, y, w, 3)}`;
const spire = (x, y, w, h, tip) => `M${x} ${y + h}V${y}L${x + w / 2} ${y - tip}L${x + w} ${y}V${y + h}Z`;
const flagAt = (x, y, k = 0) => `<path d="M${x} ${y}v-14h1.4v14Z"/><path class="dc-flag" style="--d:${k * 0.3}s" d="M${x + 1.4} ${y - 14}l9 2.4-9 3.6Z"/>`;
const win = (x, y, w = 2.2, h = 3.4, k = 0) => `<rect class="dc-win" style="--d:${f1(k * 0.7)}s" x="${x}" y="${y}" width="${w}" height="${h}" rx=".8"/>`;
const FAR = 'M0 80V60Q18 50 40 56T86 52Q114 44 160 54V80Z';
const HILLS = 'M0 80Q30 64 64 70T128 66Q146 62 160 68V80Z';
const CASTLE = `${tower(62, 34, 18, 34)}${tower(80, 24, 22, 44)}${tower(102, 36, 16, 32)}${tower(52, 46, 10, 22)}${tower(118, 44, 10, 24)}M84 68v-10a7 7 0 0 1 14 0v10Z`;
const CASTLE_FLAGS = `${flagAt(90, 24)}${flagAt(68, 34, 1)}${flagAt(108, 36, 2)}`;
const CASTLE_WIN = `${win(85, 32, 2.2, 3.4, 0)}${win(94.6, 32, 2.2, 3.4, 1)}${win(89.8, 42, 2.2, 3.4, 2)}${win(69.6, 42, 2.2, 3.4, 3)}${win(108.6, 44, 2.2, 3.4, 4)}`;
const cloud = (x, y, s = 1) => `<path d="M${x} ${y}a${8 * s} ${5 * s} 0 0 1 ${16 * s} 0a${6 * s} ${4 * s} 0 0 1 ${10 * s} 2H${f1(x - 2 * s)}a${4 * s} ${3 * s} 0 0 1 ${2 * s} -2Z"/>`;
const pine = (x, b, h) => `M${x} ${f1(b - h)}L${f1(x + h * 0.22)} ${f1(b - h * 0.62)}H${f1(x + h * 0.12)}L${f1(x + h * 0.32)} ${f1(b - h * 0.28)}H${f1(x + h * 0.2)}L${f1(x + h * 0.4)} ${b}H${f1(x - h * 0.4)}L${f1(x - h * 0.2)} ${f1(b - h * 0.28)}H${f1(x - h * 0.32)}L${f1(x - h * 0.12)} ${f1(b - h * 0.62)}H${f1(x - h * 0.22)}Z`;
const starDots = (pts) => pts.map(([x, y, r], k) => `<circle class="dc-star" style="--d:${f1(k * 0.37)}s" cx="${x}" cy="${y}" r="${r}"/>`).join('');

const DECORS = {
  chateau: `<g class="s1"><path d="${FAR}"/><g class="dc-cloud">${cloud(14, 24)}${cloud(126, 14, 0.8)}</g></g>
    <g class="s2"><path d="${CASTLE}"/>${CASTLE_FLAGS}</g>${CASTLE_WIN}<path class="s3" d="${HILLS}"/>`,
  moulin: `<path class="s1" d="${FAR}"/>
    <g class="s2"><path d="M86 72L94 34H116L124 72Z"/><path d="M91 34L105 21L119 34Z"/><path d="M26 72V58H40V72ZM24 58L33 50L42 58Z"/><path d="M44 72V63H52V72ZM43 63L48 58L53 63Z"/></g>
    ${win(103, 44, 4, 5, 0)}${win(31, 62, 3, 3.4, 2)}
    <g class="s2 dc-blades"><path d="M105 36L101 2H109ZM105 36L139 32V40ZM105 36L109 70H101ZM105 36L71 40V32Z"/><path d="M102 8H108M102 14H108M102 20H108M131 33V39M125 33V39M119 33V39" stroke="currentColor" stroke-width=".6" opacity=".6"/></g>
    <circle class="s3" cx="105" cy="36" r="3"/>
    <g class="s2 dc-birds"><path d="M16 22q2.4-2.6 4.8 0q2.4-2.6 4.8 0M34 14q1.8-2 3.6 0q1.8-2 3.6 0M52 26q1.6-1.8 3.2 0q1.6-1.8 3.2 0" fill="none" stroke="currentColor" stroke-width="1.1"/></g>
    <path class="s3" d="M0 80V72Q40 66 80 72T160 70V80Z"/>`,
  lune: `<circle cx="112" cy="30" r="36" fill="url(#co-moonglow)"/>${starDots([[18, 12, 0.8], [40, 24, 0.6], [62, 8, 0.9], [76, 22, 0.5], [144, 10, 0.7], [150, 40, 0.6], [28, 40, 0.5]])}
    <g class="dc-moon"><circle cx="112" cy="30" r="20"/><circle cx="104" cy="24" r="3.4" fill="#000" opacity=".07"/><circle cx="118" cy="36" r="4.6" fill="#000" opacity=".06"/><circle cx="116" cy="22" r="2" fill="#000" opacity=".06"/></g>
    <path class="dc-sil s1" d="${FAR}"/><g class="dc-sil"><path d="${CASTLE}"/>${CASTLE_FLAGS}</g>${CASTLE_WIN}<path class="dc-sil" d="${HILLS}"/>`,
  dragon: `<path class="s1" d="M0 80V54L22 36L38 52L60 30L84 56L104 40L126 58L148 44L160 52V80Z"/>
    <g class="s2"><path d="${tower(18, 40, 16, 32)}"/><path d="M16 40H36L26 28Z"/></g>${win(24, 48, 3, 4, 1)}
    <g class="dc-drake s3"><path d="M70 40C84 30 100 34 108 40C116 46 128 44 136 38C132 48 120 54 108 50C100 48 92 50 84 56L76 50Z"/>
      <path class="dc-wing" d="M90 40C92 22 104 10 122 4C114 14 114 22 120 28C110 26 102 32 98 42Z"/><path d="M136 38L148 33L143 43Z"/><path d="M70 40L62 44L72 47Z"/>
      <path class="dc-fire" d="M62 44C54 40 46 44 38 42C44 46 50 48 56 47C50 50 44 54 36 54C46 56 56 52 62 46Z"/></g>
    ${[0, 1, 2, 3, 4].map((k) => `<circle class="dc-ember" style="--d:${k * 0.5}s;--x:${(k % 2 ? 1 : -1) * (2 + k)}px" cx="${24 + k * 2}" cy="38" r="${0.8 + (k % 3) * 0.3}"/>`).join('')}
    <path class="s3" d="${HILLS}"/>`,
  foret: `<g class="s1">${[8, 22, 36, 52, 68, 84, 100, 116, 132, 148].map((x, k) => `<path d="${pine(x, 70, 26 + (k % 3) * 6)}"/>`).join('')}</g>
    <g class="s2">${[16, 44, 76, 108, 140].map((x, k) => `<path d="${pine(x, 78, 38 + (k % 2) * 8)}"/>`).join('')}</g>
    ${[[30, 50], [58, 40], [86, 58], [112, 44], [128, 62], [70, 66], [146, 54], [40, 64]].map(([x, y], k) => `<circle class="dc-fly" style="--d:${f1(k * 0.55)}s;--x:${(k % 2 ? 1 : -1) * 5}px;--y:${-3 - (k % 3) * 2}px" cx="${x}" cy="${y}" r="1.1"/>`).join('')}
    <path class="s3" d="M0 80V74Q40 70 80 74T160 72V80Z"/>`,
  cathedrale: `<path class="s1" d="${FAR}"/>
    <g class="s2"><path d="${spire(56, 28, 16, 44, 22)}${spire(108, 28, 16, 44, 22)}M72 72V36L90 22L108 36V72Z${spire(40, 48, 16, 24, 8)}${spire(124, 48, 16, 24, 8)}"/><path d="M90 22V8M86 12H94" stroke="currentColor" stroke-width="1.4"/></g>
    <g class="dc-rose"><circle cx="90" cy="44" r="9" fill="#2a1208" opacity=".5"/>${Array.from({ length: 8 }, (_, k) => `<path d="M90 44L${f1(90 + 8 * Math.cos((k * Math.PI) / 4))} ${f1(44 + 8 * Math.sin((k * Math.PI) / 4))}A8 8 0 0 1 ${f1(90 + 8 * Math.cos(((k + 1) * Math.PI) / 4))} ${f1(44 + 8 * Math.sin(((k + 1) * Math.PI) / 4))}Z" fill="${['#c0392b', '#2e5c8e', '#e3b246', '#3e7549'][k % 4]}" stroke="#2a1208" stroke-width=".6"/>`).join('')}<circle cx="90" cy="44" r="2.4" fill="#ffe7a3" stroke="#2a1208" stroke-width=".6"/></g>
    ${win(61, 44, 3, 8, 0)}${win(67, 44, 3, 8, 1)}${win(111, 44, 3, 8, 2)}${win(117, 44, 3, 8, 3)}${win(87.5, 62, 5, 8, 1)}
    <path class="s3" d="${HILLS}"/>`,
  montagnes: `<path class="dc-aurora" d="M-10 30C20 10 50 34 80 18S130 6 170 22V34C130 20 110 34 80 30S20 24 -10 42Z" fill="url(#co-aurora)"/>
    ${starDots([[20, 8, 0.6], [48, 14, 0.7], [100, 6, 0.6], [140, 12, 0.8], [70, 4, 0.5]])}
    <path class="s1" d="M0 80V56L24 32L44 50L70 22L96 52L118 30L144 50L160 40V80Z"/>
    <path d="M70 22L62 32L68 30L72 34L76 30L80 32ZM118 30L112 37L117 36L121 38L124 36Z" fill="#fff" opacity=".45"/>
    <path class="s2" d="M0 80V64L18 52L36 66L58 48L84 68L110 54L134 68L160 58V80Z"/><path class="s3" d="M0 80V74Q40 70 80 74T160 72V80Z"/>`,
};
/** Dégradés des décors (lune, aurore), posés une fois dans la page au premier usage. */
const DECOR_DEFS = `<svg class="co-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <radialGradient id="co-moonglow"><stop offset="0" stop-color="#ffe7a3" stop-opacity=".55"/><stop offset=".55" stop-color="#ffe7a3" stop-opacity=".12"/><stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/></radialGradient>
  <linearGradient id="co-aurora" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5dffb0" stop-opacity="0"/><stop offset=".3" stop-color="#5dffb0" stop-opacity=".55"/><stop offset=".65" stop-color="#b07cff" stop-opacity=".5"/><stop offset="1" stop-color="#b07cff" stop-opacity="0"/></linearGradient>
</defs></svg>`;
function ensureDecorDefs() {
  if (typeof document === 'undefined' || !document.body || document.querySelector('.co-defs')) return;
  document.body.insertAdjacentHTML('beforeend', DECOR_DEFS);
}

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

/** Décor estompé de chaque acte sur la carte (DECORS, ci-dessus). */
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
  ensureDecorDefs();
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
  ensureDecorDefs();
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

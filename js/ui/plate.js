// Bannière de joueur : plaque horizontale à cadre (parchemin, chêne, fer, or, runique, royal), fond aux couleurs
// et à la partition des armoiries, écu, tête ornée (couronne, lauriers, gloire, ailes), nom, trophées, niveau et
// expérience, médailles épinglées, décor (château, moulin, lune, dragon) et effet animé autour de la tête.
// Tout est dimensionné en cqw : la même plaque sert en grand (profil) et en vignette (éditeur, révélation).
import { TINCTURES, armsSvg, ornamentSvg, medalSvg, partSwatch } from './arms.js';
import { headHtml } from '../heads.js';
import { fxHtml } from './fx.js';
import { levelOf, MEDALS_MAX } from '../unlocks.js';
import { icon } from './icons.js';

const LIGHT = new Set(['or', 'argent', 'hermine']);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');

/* ------------------------------------------------------------------ */
/* Décors (boîte 160 × 80, silhouettes en couleur courante)            */
/* ------------------------------------------------------------------ */

const crenels = (x, y, w, n) => Array.from({ length: n }, (_, k) => `M${x + (k * w) / n} ${y}h${w / n / 2}v-4h-${w / n / 2}Z`).join('');
const tower = (x, y, w, h) => `M${x} ${y + h}V${y}H${x + w}V${y + h}Z${crenels(x, y, w, 3)}`;
const flag = (x, y) => `M${x} ${y}v-14h1.6v14ZM${x + 1.6} ${y - 14}l9 3-9 3Z`;
const CASTLE = `${tower(62, 34, 18, 34)}${tower(80, 26, 22, 42)}${tower(102, 36, 16, 32)}${flag(90, 26)}${flag(68, 34)}M84 68v-10a7 7 0 0 1 14 0v10Z`;
const HILLS = 'M0 80Q30 62 64 68T128 62Q146 60 160 66V80Z';

const DECORS = {
  chateau: `<path d="${HILLS}"/><path d="${CASTLE}"/><path d="M14 30a8 5 0 0 1 16 0a6 4 0 0 1 10 2H12a4 3 0 0 1 2-2Z" opacity=".55"/>`,
  moulin: `<path d="${HILLS}"/><path d="M92 70L98 34H114L120 70Z"/><path d="M98 34L106 24L114 34Z"/>
    <g class="dc-blades" style="transform-origin:106px 36px"><path d="M106 36L104 4H109ZM106 36L138 34V39ZM106 36L108 68H103ZM106 36L74 38V33Z"/></g>
    <circle cx="106" cy="36" r="3"/>`,
  lune: `<circle class="dc-moon" cx="112" cy="34" r="26"/><path d="${HILLS}"/><path d="${CASTLE}" class="dc-sil"/>`,
  dragon: `<path d="${HILLS}"/><g class="dc-drake"><path d="M70 40C82 30 96 34 104 40C112 46 124 44 132 38C128 48 116 54 104 50C96 48 88 50 80 56L74 50Z"/>
    <path d="M88 40C90 22 100 10 116 4C110 14 110 22 116 28C106 26 98 32 96 42Z"/><path d="M132 38L142 34L138 42Z"/><path d="M70 40L62 44L72 46Z"/></g>
    <path d="${tower(24, 44, 16, 24)}"/>`,
};

/* ------------------------------------------------------------------ */
/* Ornements du cadre                                                  */
/* ------------------------------------------------------------------ */

const LYS = 'M12 2C9 6 9 10 12 13C15 10 15 6 12 2ZM12 13C8 11 4 12 3 15C6 15 9 15 12 17C15 15 18 15 21 15C20 12 16 11 12 13ZM9 18H15V20H9Z';
const TOPS = {
  fer: `<svg class="plate-top" viewBox="0 0 48 30"><path d="M24 2L34 14L24 26L14 14Z" fill="url(#pl-iron)" stroke="#3b1a12" stroke-width="1.6"/><path d="${LYS}" transform="translate(17.5 7.5) scale(.55)" fill="#3b1a12"/></svg>`,
  or: `<svg class="plate-top" viewBox="0 0 80 40"><path d="M4 26C16 26 22 18 30 14C24 22 26 26 34 28M76 26C64 26 58 18 50 14C56 22 54 26 46 28" fill="none" stroke="#a8741c" stroke-width="3" stroke-linecap="round"/>
    <path d="M28 6H52V20C52 30 46 35 40 38C34 35 28 30 28 20Z" fill="url(#pl-gold)" stroke="#5a3510" stroke-width="2"/><path d="${LYS}" transform="translate(33 10) scale(.6)" fill="#7e2313"/></svg>`,
  royal: `<svg class="plate-top" viewBox="0 0 100 46"><g fill="#d9a73a" stroke="#5a3510" stroke-width="1.4">${[0, 1, 2, 3].map((k) => `<path d="M${30 - k * 7} ${30 - k * 3}c-6-1-10 1-12 4c5 1 9 0 12-4Z" /><path d="M${70 + k * 7} ${30 - k * 3}c6-1 10 1 12 4c-5 1-9 0-12-4Z"/>`).join('')}</g>
    <path d="M36 8H64V24C64 35 57 41 50 44C43 41 36 35 36 24Z" fill="url(#pl-gold)" stroke="#5a3510" stroke-width="2"/><path d="M40 12H60V24C60 31 55 35 50 38C45 35 40 31 40 24Z" fill="#7e2313"/><path d="${LYS}" transform="translate(42.5 14) scale(.62)" fill="#f4d57a"/>
    <path d="M38 8L42 0L46 6L50 -2L54 6L58 0L62 8Z" fill="url(#pl-gold)" stroke="#5a3510" stroke-width="1.6"/></svg>`,
  runique: `<svg class="plate-top" viewBox="0 0 48 30"><path d="M24 2L36 14L24 28L12 14Z" fill="#2b2238" stroke="#b67cf0" stroke-width="2"/><path d="M24 8V22M19 11L29 17M29 11L19 17" stroke="#e3c8ff" stroke-width="2" stroke-linecap="round"/></svg>`,
};
const RIBBONS = `<svg class="plate-rib plate-rib-l" viewBox="0 0 30 60"><path d="M30 6L6 0L12 26L0 52L30 44Z" fill="#a8341f" stroke="#5a1a0e" stroke-width="2" stroke-linejoin="round"/><path d="M30 6L12 26" stroke="#5a1a0e" stroke-width="1.4" opacity=".6"/></svg>
  <svg class="plate-rib plate-rib-r" viewBox="0 0 30 60"><path d="M0 6L24 0L18 26L30 52L0 44Z" fill="#a8341f" stroke="#5a1a0e" stroke-width="2" stroke-linejoin="round"/><path d="M0 6L18 26" stroke="#5a1a0e" stroke-width="1.4" opacity=".6"/></svg>`;
/** Couronne de lauriers autour de la tête (boîte 100 × 100), deux branches qui se rejoignent dessous. */
function laurelSvg() {
  const leaves = Array.from({ length: 8 }, (_, i) => {
    const a = ((104 + i * 17) * Math.PI) / 180;
    const x = 50 + 46 * Math.cos(a);
    const y = 60 + 46 * Math.sin(a);
    return `<path d="M0 0C5 -5 12 -5 16 0C12 5 5 5 0 0Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(104 + i * 17 + 90 + 28).toFixed(0)})"/>`;
  }).join('');
  const branch = `<path d="M53 106A46 46 0 0 1 10 34" fill="none" stroke="#7a5a12" stroke-width="2.4"/><g fill="#d9a73a" stroke="#5a3510" stroke-width="1.4">${leaves}</g>`;
  return `<svg class="plate-orn plate-orn-b plate-laurel" viewBox="0 0 100 110" aria-hidden="true">${branch}<g transform="translate(100 0) scale(-1 1)">${branch}</g></svg>`;
}

const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

const DEFS = `<svg class="plate-defs" width="0" height="0" aria-hidden="true"><defs>
  <linearGradient id="pl-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#d9a73a"/><stop offset=".6" stop-color="#f6dc84"/><stop offset="1" stop-color="#a8741c"/></linearGradient>
  <linearGradient id="pl-iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f6"/><stop offset=".5" stop-color="#a9abb2"/><stop offset="1" stop-color="#6f717a"/></linearGradient></defs></svg>`;

// dégradés partagés (or, fer) : posés une fois dans la page
if (typeof document !== 'undefined' && !document.querySelector('.plate-defs')) document.body?.insertAdjacentHTML('beforeend', DEFS);

/**
 * @param p   { name, head, trophies, games, wins, unlocks } (profil ou équivalent)
 * @param look armoiries (js/unlocks.js : lookOf)
 * @param o   { cls, edit (tête et nom cliquables), fx (false : sans effet animé), mini (vignette sans texte long) }
 */
export function plateHtml(p, look, o = {}) {
  const frame = look.frame ?? 'parchemin';
  const base = TINCTURES[look.t1] ?? TINCTURES.gueules;
  const alt = TINCTURES[look.t2] ?? TINCTURES.or;
  const light = LIGHT.has(look.t1);
  const { level, xp, need } = levelOf(p);
  const medals = (look.medals ?? []).slice(0, MEDALS_MAX);
  const slots = Array.from({ length: MEDALS_MAX }, (_, i) =>
    medals[i] ? `<li style="--i:${i}">${medalSvg(medals[i], 'plate-medal')}</li>` : `<li class="plate-slot" style="--i:${i}">${icon('lock')}</li>`
  ).join('');
  const head = `${look.crown === 'lauriers' ? laurelSvg() : ornamentSvg(look.crown, true, 'plate-orn plate-orn-b')}${headHtml(p.head, 'plate-face')}${ornamentSvg(look.crown, false, 'plate-orn plate-orn-f')}`;
  const name = `<b class="plate-name">${esc(p.name)}</b>`;
  const decor = DECORS[look.decor] ? `<svg class="plate-decor dc-${look.decor}" viewBox="0 0 160 80" aria-hidden="true">${DECORS[look.decor]}</svg>` : '';
  const runes = frame === 'runique' ? `<span class="plate-runes" aria-hidden="true">${RUNES}${RUNES}</span>` : '';
  const sparks = frame === 'royal' ? `<span class="plate-sparks" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>` : '';
  return `<div class="plate fr-${frame}${light ? ' is-light' : ''}${o.cls ? ` ${o.cls}` : ''}" style="--a:${base};--b:${alt}" role="img" aria-label="Bannière de ${esc(p.name)}, niveau ${level}">
    ${frame === 'royal' ? RIBBONS : ''}
    <span class="plate-frame" aria-hidden="true">${runes}</span>
    <span class="plate-in f-${look.field}" aria-hidden="true">${decor}</span>
    ${o.fx === false ? '' : fxHtml(look.fx, 'plate-fx')}
    ${TOPS[frame] ?? ''}${sparks}
    <span class="plate-shield">${armsSvg(look, { cls: 'plate-arms' })}</span>
    ${o.edit ? `<button class="plate-head" type="button" data-act="pro-head" aria-label="Changer de tête">${head}<i class="plate-pen">${icon('edit')}</i></button>` : `<span class="plate-head">${head}</span>`}
    <span class="plate-main">
      ${o.edit ? `<button class="plate-rename" type="button" data-act="pro-rename" aria-label="Renommer">${name}${icon('edit', 'plate-pen-ico')}</button>` : name}
      <span class="plate-row"><span class="plate-troph">${icon('trophy')}<b class="num" data-count="${p.trophies ?? 0}">${fmt(p.trophies ?? 0)}</b></span><ul class="plate-medals">${slots}</ul></span>
      <span class="plate-xp"><i style="--at:${xp / need}"></i><small class="num">${fmt(xp)} / ${fmt(need)} XP</small></span>
    </span>
    <span class="plate-lvl">Niv. <b class="num">${level}</b></span>
  </div>`;
}

/** Vignette d'une pièce : les cadres et les décors se montrent sur une petite plaque, le reste sur l'écu. */
export function partPreview(kind, id, look, p = { name: '', head: null, trophies: 0 }) {
  if (kind === 'frame' || kind === 'decor')
    return plateHtml(p, { ...look, [kind]: id, medals: [] }, { mini: true, fx: false, cls: 'plate-mini sw-plate' });
  return partSwatch(kind, id, look);
}

// Notification des pouvoirs : un cartouche posé au bord haut du tapis.
// Médaillon à l'icône du pouvoir (anneau de la matière de son dé : obsidienne, marbre, ambre, os ;
// une petite gemme pour la rareté), le nom du pouvoir sur la banderole (gothique), l'effet dessous
// sur un velours, sur une à trois lignes, le joueur en sujet (« Mahaut relance son dé… »).
// Jamais de points de suspension : le nom rétrécit s'il le faut, l'effet passe à la ligne.
//
// showPowerNotes(events) : events = powerEventsOf(ev, game) (power-events.js). Jamais bloquant
// (pointer-events: none), annoncé poliment (aria-live), 3,2 s (légendaire 4 s), plus court en
// mouvement réduit. Trois au plus à l'écran, empilés ; les suivants attendent leur tour.
//
// Partage de la scène avec fx.js : une note et une animation (panneau de gain, combinaison, rien ne
// marque) ne sont jamais à l'écran ensemble. Les notes d'un coup passent d'abord (abrégées à 1,8 s),
// l'animation du même coup ensuite (runAfterNotes). Des notes qui arrivent pendant une animation
// plus ancienne la coupent : la nouvelle information passe devant.

import * as A from './art.js';
import * as S from './sprites.js';
import { flash } from './dice-view.js';

const MAX_SHOWN = 3;
const MAX_WAITING = 6;
/** Durée d'une note quand une animation attend derrière elle (ms, légendaire à part). */
const QUICK = 1800;
const QUICK_LEGEND = 2200;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const RARITY_LABEL = { commun: 'commun', peu: 'peu commun', rare: 'rare', legend: 'légendaire' };
const MATERIALS = ['obsidian', 'marble', 'amber', 'bone'];

let box = null;
const shown = [];
const waiting = [];
let fading = 0; // notes en train de s'effacer (260 ms)
let lastBatch = '';
let lastAt = 0;

/* ---- partage de la scène avec fx.js ---- */
let pendingFx = null; // animation qui attend la fin des notes
let fxOn = false; // une animation de fx.js est à l'écran
let stopFx = () => {};

/** fx.js : comment couper l'animation en cours (appelé une fois, au chargement de fx.js). */
export function linkFx(stop) {
  stopFx = typeof stop === 'function' ? stop : () => {};
}
/** fx.js : une animation commence. */
export function fxStarted() {
  fxOn = true;
}
/** fx.js : l'animation est finie (ou coupée). */
export function fxEnded() {
  fxOn = false;
}
/** fx.js : oublie l'animation en attente (retour en arrière, changement d'écran). */
export function cancelPendingFx() {
  pendingFx = null;
}
/** Notes à l'écran ou en attente. */
export const notesBusy = () => shown.length > 0 || waiting.length > 0 || fading > 0;

/**
 * fx.js : joue fn tout de suite s'il n'y a aucune note, sinon dès que les notes sont parties (elles
 * sont alors abrégées). Une seule animation attend : la plus récente.
 */
export function runAfterNotes(fn) {
  if (!notesBusy()) {
    pendingFx = null;
    fn();
    return;
  }
  pendingFx = fn;
  hurry();
}

function hurry() {
  const now = Date.now();
  for (const rec of shown) {
    const end = rec.start + quickMs(rec.rarity);
    if (end < rec.end) {
      clearTimeout(rec.timer);
      rec.end = end;
      rec.timer = setTimeout(() => dismiss(rec), Math.max(0, end - now));
    }
  }
}

const quickMs = (rarity) => (rarity === 'legend' ? QUICK_LEGEND : QUICK) * (reduced() ? 0.75 : 1);
const fullMs = (rarity) => (rarity === 'legend' ? 4000 : 3200) * (reduced() ? 0.75 : 1);

function container() {
  box = document.getElementById('power-note');
  if (!box) {
    box = document.createElement('div');
    box.id = 'power-note';
    document.body.appendChild(box);
  }
  box.setAttribute('aria-live', 'polite');
  box.setAttribute('role', 'status');
  return box;
}

/**
 * Ancre : en haut de la zone des dés (sinon du tapis, du calque des dés, de la scène), centrée sur le
 * tapis et aussi large que lui (au moins 320 px si l'écran le permet) ; à défaut, haut de l'écran.
 */
function anchor() {
  const q = (s) => document.querySelector(s);
  const usable = (el) => {
    const r = el?.getBoundingClientRect();
    return r && r.width > 40 && r.height > 40 && r.bottom > 0 && r.top < innerHeight ? r : null;
  };
  const zone = usable(q('#app [data-dice-zone]') || q('[data-dice-zone]'));
  const mat = usable(q('#app .mat') || q('#dice-layer') || q('#stage')) || zone;
  const b = container();
  const vw = document.documentElement.clientWidth || innerWidth;
  const minW = Math.min(320, vw - 16);
  const maxW = Math.min(vw - 16, 520);
  if (mat) {
    const top = (zone || mat).top;
    const w = Math.max(minW, Math.min(mat.width, maxW));
    const x = Math.min(Math.max(mat.left + mat.width / 2, 8 + w / 2), vw - 8 - w / 2);
    b.style.setProperty('--pn-top', `${Math.max(8, top + 6)}px`);
    b.style.setProperty('--pn-x', `${x}px`);
    b.style.setProperty('--pn-w', `${w}px`);
    b.dataset.anchored = 'mat';
  } else {
    b.style.removeProperty('--pn-top');
    b.style.removeProperty('--pn-x');
    b.style.setProperty('--pn-w', `${maxW}px`);
    b.dataset.anchored = 'screen';
  }
}

/** Icône du pouvoir : img/v2/pw-<id>.webp (sprites.js, agent C) ; à défaut le glyphe SVG d'art.js. */
function iconHtml(id) {
  const url = typeof S.powerIcon === 'function' ? S.powerIcon(id) : null;
  if (!url) return A.powerIcon(id, 'pn-ico');
  // netteté : jamais au-dessus de la moitié de la taille native
  // powerIconSize : un nombre, { w, h }, une table par pouvoir ou une fonction (id) → l'un des deux
  let sz = typeof S.powerIconSize === 'function' ? S.powerIconSize(id) : S.powerIconSize;
  if (sz && typeof sz === 'object' && sz[id] != null) sz = sz[id];
  const nat = typeof sz === 'number' ? sz : Math.min(sz?.w ?? Infinity, sz?.h ?? Infinity);
  const cap = Number.isFinite(nat) && nat > 0 ? ` style="max-width:${(nat / 2).toFixed(1)}px;max-height:${(nat / 2).toFixed(1)}px"` : '';
  return `<img class="pn-ico pn-img" src="${esc(url)}" alt="" draggable="false"${cap}>`;
}

function noteHtml(e) {
  return `<span class="pn-medal" aria-hidden="true">${iconHtml(e.id)}<i class="pn-gem"></i></span>
    <span class="pn-body">
      <span class="pn-title"><span class="pn-name">${esc(e.title)}</span><span class="sr-only">, pouvoir ${esc(RARITY_LABEL[e.rarity] ?? '')}</span></span>
      <span class="pn-text"><span class="pn-who">${esc(e.player)}</span> ${esc(e.text)}</span>
    </span>`;
}

/**
 * Ajuste une note sans rien couper : le nom du pouvoir rétrécit jusqu'à tenir sur sa banderole,
 * l'effet rétrécit s'il dépasse trois lignes (puis passe à la ligne même au milieu d'un mot).
 */
function fit(el) {
  const name = el.querySelector('.pn-name');
  const title = el.querySelector('.pn-title');
  const text = el.querySelector('.pn-text');
  if (!name || !title || !text) return;
  name.style.fontSize = '';
  text.style.fontSize = '';
  text.classList.remove('pn-break');
  // nom : rétrécit par paliers de 4 % jusqu'à 70 % de son corps (1,18 em, notify.css)
  for (let k = 0.96; k >= 0.7 && name.scrollWidth > name.clientWidth + 0.5; k -= 0.04) name.style.fontSize = `${(1.18 * k).toFixed(3)}em`;
  // effet : au plus 3 lignes
  const lines = () => {
    const lh = parseFloat(getComputedStyle(text).lineHeight) || 18;
    const cs = getComputedStyle(text);
    const inner = text.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    return Math.round(inner / lh);
  };
  // corps de l'effet : 0,94 em (notify.css), jusqu'à 70 % de celui-ci
  for (let k = 0.96; k >= 0.7 && lines() > 3; k -= 0.04) text.style.fontSize = `${(0.94 * k).toFixed(3)}em`;
  if (text.scrollWidth > text.clientWidth + 0.5) text.classList.add('pn-break');
}

/** La pile de notes ne sort jamais par le bas de l'écran : elle remonte d'autant (jamais au-dessus de 8 px). */
function keepInView(b) {
  const r = b.getBoundingClientRect();
  const over = r.bottom - (innerHeight - 8);
  if (over > 0.5) b.style.setProperty('--pn-top', `${Math.max(8, r.top - over)}px`);
}

let fontsHooked = false;
function refitWhenFontsReady() {
  if (fontsHooked || !document.fonts?.load) return;
  fontsHooked = true;
  Promise.all([document.fonts.load('600 16px "Grenze Gotisch"'), document.fonts.load('italic 400 16px "EB Garamond"')])
    .then(() => {
      shown.forEach((r) => fit(r.el));
      if (box) keepInView(box);
    })
    .catch(() => {});
}

function show(e) {
  const b = container();
  anchor();
  const el = document.createElement('div');
  const mat = MATERIALS.includes(e.style) ? e.style : 'bone';
  el.className = `pnote r-${e.rarity ?? 'commun'} m-${mat}`;
  el.dataset.power = e.id;
  el.innerHTML = noteHtml(e);
  b.appendChild(el);
  fit(el);
  keepInView(b);
  refitWhenFontsReady();
  const ms = pendingFx ? quickMs(e.rarity) : fullMs(e.rarity);
  const now = Date.now();
  const rec = { el, timer: 0, start: now, end: now + ms, rarity: e.rarity };
  shown.push(rec);
  if (Number.isInteger(e.c)) {
    try {
      flash(e.c);
    } catch {
      /* pas de dés */
    }
  }
  rec.timer = setTimeout(() => dismiss(rec), ms);
}

function dismiss(rec) {
  const i = shown.indexOf(rec);
  if (i < 0) return;
  shown.splice(i, 1);
  if (reduced()) {
    rec.el.remove();
    next();
    return;
  }
  fading++;
  rec.el.classList.add('out');
  setTimeout(() => {
    fading = Math.max(0, fading - 1);
    rec.el.remove();
    next();
  }, 260);
}

function next() {
  while (shown.length < MAX_SHOWN && waiting.length) show(waiting.shift());
  // plus aucune note (ni à l'écran, ni en train de s'effacer) : l'animation en attente peut jouer
  if (!notesBusy() && pendingFx) {
    const fn = pendingFx;
    pendingFx = null;
    fn();
  }
}

/** Affiche les notes de pouvoirs d'un coup (file d'attente, jamais bloquant). */
export function showPowerNotes(events) {
  if (!Array.isArray(events) || !events.length || typeof document === 'undefined') return;
  // un même coup annoncé deux fois de suite (écho d'une table) ne s'affiche qu'une fois
  const sig = JSON.stringify(events.map((e) => [e.id, e.seat, e.text]));
  if (sig === lastBatch && Date.now() - lastAt < 600) return;
  lastBatch = sig;
  lastAt = Date.now();
  let added = 0;
  for (const e of events) {
    if (!e || !e.id) continue;
    waiting.push(e);
    added++;
  }
  if (!added) return;
  while (waiting.length > MAX_WAITING) waiting.shift();
  // une animation plus ancienne à l'écran : elle s'efface, la note passe devant
  if (fxOn) stopFx();
  next();
}

/** Retire toutes les notes (changement d'écran, nouvelle partie). L'animation en attente est oubliée. */
export function clearPowerNotes() {
  waiting.length = 0;
  pendingFx = null;
  fading = 0;
  for (const rec of shown.splice(0)) {
    clearTimeout(rec.timer);
    rec.el.remove();
  }
  box?.querySelectorAll('.pnote').forEach((n) => n.remove());
}

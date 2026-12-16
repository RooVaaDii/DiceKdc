// Notification des pouvoirs : un phylactère de parchemin posé au bord haut du tapis.
// Médaillon à l'emblème du pouvoir (anneau de la couleur de sa rareté), le nom du pouvoir sur la
// banderole, et l'effet en une ligne dessous, le joueur en sujet (« Mahaut relance son dé… »).
//
// showPowerNotes(events) : events = powerEventsOf(ev, game) (power-events.js). Jamais bloquant
// (pointer-events: none), annoncé poliment (aria-live), 3,2 s (légendaire 4 s), plus court en
// mouvement réduit. Trois au plus à l'écran, empilés ; les suivants attendent leur tour.

import { powerIcon } from './art.js';
import { flash } from './dice-view.js';

const MAX_SHOWN = 3;
const MAX_WAITING = 6;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const RARITY_LABEL = { commun: 'commun', peu: 'peu commun', rare: 'rare', legend: 'légendaire' };

let box = null;
const shown = [];
const waiting = [];
let lastBatch = '';
let lastAt = 0;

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

/** Ancre : bord haut de la zone de jeu (ou du tapis) ; à défaut, haut de l'écran. */
function anchor() {
  const el = document.querySelector('#app [data-dice-zone]') || document.querySelector('[data-dice-zone]') || document.querySelector('#app .mat');
  const r = el?.getBoundingClientRect();
  const b = container();
  if (r && r.width > 40 && r.height > 40 && r.bottom > 0 && r.top < innerHeight) {
    b.style.setProperty('--pn-top', `${Math.max(8, r.top + 6)}px`);
    b.style.setProperty('--pn-x', `${r.left + r.width / 2}px`);
    b.style.setProperty('--pn-w', `${Math.max(240, Math.min(r.width + 40, innerWidth - 16))}px`);
    b.dataset.anchored = 'mat';
  } else {
    b.style.removeProperty('--pn-top');
    b.style.removeProperty('--pn-x');
    b.style.removeProperty('--pn-w');
    b.dataset.anchored = 'screen';
  }
}

function noteHtml(e) {
  return `<span class="pn-medal" aria-hidden="true">${powerIcon(e.id, 'pn-ico')}</span>
    <span class="pn-body">
      <span class="pn-title"><span class="pn-name">${esc(e.title)}</span><span class="sr-only">, pouvoir ${esc(RARITY_LABEL[e.rarity] ?? '')}</span></span>
      <span class="pn-text"><span class="pn-who">${esc(e.player)}</span> ${esc(e.text)}</span>
    </span>`;
}

function show(e) {
  const b = container();
  anchor();
  const el = document.createElement('div');
  el.className = `pnote r-${e.rarity ?? 'commun'}`;
  el.dataset.power = e.id;
  el.innerHTML = noteHtml(e);
  b.appendChild(el);
  const ms = (e.rarity === 'legend' ? 4000 : 3200) * (reduced() ? 0.75 : 1);
  const rec = { el, timer: 0 };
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
  const done = () => {
    rec.el.remove();
    next();
  };
  if (reduced()) done();
  else {
    rec.el.classList.add('out');
    setTimeout(done, 260);
  }
}

function next() {
  while (shown.length < MAX_SHOWN && waiting.length) show(waiting.shift());
}

/** Affiche les notes de pouvoirs d'un coup (file d'attente, jamais bloquant). */
export function showPowerNotes(events) {
  if (!Array.isArray(events) || !events.length || typeof document === 'undefined') return;
  // un même coup annoncé deux fois de suite (écho d'une table) ne s'affiche qu'une fois
  const sig = JSON.stringify(events.map((e) => [e.id, e.seat, e.text]));
  if (sig === lastBatch && Date.now() - lastAt < 600) return;
  lastBatch = sig;
  lastAt = Date.now();
  for (const e of events) {
    if (!e || !e.id) continue;
    waiting.push(e);
  }
  while (waiting.length > MAX_WAITING) waiting.shift();
  next();
}

/** Retire toutes les notes (changement d'écran, nouvelle partie). */
export function clearPowerNotes() {
  waiting.length = 0;
  for (const rec of shown.splice(0)) {
    clearTimeout(rec.timer);
    rec.el.remove();
  }
}

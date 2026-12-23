// L'Ossuaire : ce qui bouge pendant un tour de combat, et les deux grandes annonces.
//
// Les gains (combat.js les enchaîne, combat-story.js les compte) : rien ne s'arrête pour eux, rien ne se superpose au
// compteur. Une étiquette part de sa source, se pose à l'endroit donné, puis ses pastilles entrent dans leur bloc.
//   fxLamp(rect, q)                         la source s'allume : un anneau de lumière, forme fixe
//   fxGain({ name, note, parts, from, at, ms })   parts : [{ q, text, to }] ; from : rect de la source ; at : { x, y,
//                                           left?, right? }, milieu de l'étiquette et bords à ne pas passer ; to : rect du chiffre visé. Entre dans son bloc à
//                                           GAIN_LAND de `ms`.
//   fxJoin({ items, to, ms })               POINTS et MULT glissent dans DÉGÂTS ; items : [{ q, text, rect }]
//   fxStrike({ q, text, from, to, ms })     un chiffre part frapper une barre
//   fxFall({ items, ms })                   ce qu'un Farkle fait perdre tombe du compteur
//   fxStop()                                retire tout ce qui vole
// q = la grandeur, donc la couleur : points, mult, damage, foe, shield, poison, force, curse, hp, guard, gold, grace.
//
// Les annonces (une à la fois, à la file, chacune rend une Promise résolue à sa fin) :
//   fxFarkle({ lost, saved })               ruban déchiré « Rien ne marque » ; lost : { points, mult } ; saved : une rune
//                                           peut encore sauver le tour
//   fxBanner({ title, sub, tone })          grande bannière ; tone : 'phase' | 'victory' | 'defeat' | 'info'
//   fxBusy() → boolean   fxSkip()   fxClear()   FX_PACE (durées de référence en ms, modifiables)
//
// Rien ne bloque (pointer-events: none) ; un toucher n'importe où (ou Échap) abrège l'annonce en cours. Aucune animation
// ne porte l'état : combat.js change les chiffres à l'heure dite, que le mouvement ait eu lieu ou non.
// Calque : position fixe sur <body>, z-index 45 (au-dessus de #dice-layer 1 et #die-ghosts 40, sous #sheet 50).
// Mouvement réduit : fondus courts, aucune translation. Styles : css/ossuaire-fx.css (préfixe .oss-fx).

import { LYS } from '../art.js';

/** Durées de référence (ms) : temps de lecture, entrée comprise ; `out` : sortie ; `hurry` : facteur après un toucher. */
export const FX_PACE = { farkle: 1400, banner: 1650, out: 220, hurry: 0.35 };

/** Part de la durée d'un gain au bout de laquelle ses pastilles entrent dans leur bloc. */
export const GAIN_LAND = 0.86;

const INK = '#3b1a12';
const CREAM = '#fcf6ec';
const RUST = '#a8341f';
const GOLD = '#e3a43b';
const TAN = '#e8d2ae';
const TAN_D = '#b99a74';
const SANG = '#a3261a';
const VENIN = '#4f6b5e';
const GIVRE = '#5b7a8c';
const SUIE = '#2a1d18';
const OS = '#eadfc6';
const CENDRE = '#8c7f72';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = (n) => Number.isFinite(Number(n)) ? Number(n) : 0;
/** 1 234 ; 1,5 (espaces insécables fines, virgule décimale). */
function fmt(n) {
  const r = Math.round(Math.abs(num(n)) * 100) / 100;
  const [i, d] = String(r).split('.');
  return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}${d ? `,${d}` : ''}`;
}
let uid = 0;

/* ------------------------------------------------------------------ */
/* Dessins                                                              */
/* ------------------------------------------------------------------ */

const lysAt = (x, y, s, c) => `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="0 0 100 100"><path d="${LYS}" fill="${c}"/></svg>`;

/** Ruban à pans repliés de l'annonce de partie (js/ui/intro.js), aux couleurs données. viewBox 360 × 112. */
const ribbonArt = ({ band = CREAM, tails = TAN, fold = TAN_D, torn = false } = {}) => `<svg class="oss-fx-rib-art" viewBox="0 0 360 112" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <path d="M50 40L6 44L24 72L8 104L62 104L50 90Z" fill="${tails}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M310 40L354 44L336 72L352 104L298 104L310 90Z" fill="${tails}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M50 90L62 104L62 88Z M310 90L298 104L298 88Z" fill="${fold}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  ${
    torn
      ? // déchiré en deux : les deux moitiés s'écartent, bords en dents de scie
        `<g class="oss-fx-half is-l"><path d="M46 24Q113 10 178 8L170 26L184 40L168 56L182 72L172 86Q113 72 46 92Z" fill="${band}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/></g>
  <g class="oss-fx-half is-r"><path d="M182 8Q248 10 314 24V92Q248 72 178 86L188 72L174 56L190 40L176 26Z" fill="${band}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/></g>`
      : `<path d="M46 24Q180 -4 314 24V92Q180 64 46 92Z" fill="${band}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>`
  }
</svg>`;

/** Texte cintré comme le ruban (une ligne), centré sur la bande ; resserré s'il déborde (fitText). */
function ribbonText(text, cls, fill = INK) {
  const id = `oss-fx-arc${++uid}`;
  return `<svg class="oss-fx-rib-t ${cls}" viewBox="0 0 360 112" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <defs><path id="${id}" d="M52 78Q180 34 308 78"/></defs>
  <text fill="${fill}" data-max="236"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(text)}</textPath></text>
</svg>`;
}

/** Resserre un texte SVG trop long pour son ruban (comme fitTitle de bank-fx.js). */
function fitText(root) {
  for (const tx of root.querySelectorAll('text[data-max]')) {
    const tp = tx.querySelector('textPath');
    if (!tp || !tx.getComputedTextLength) continue;
    try {
      const max = Number(tx.dataset.max);
      const len = tx.getComputedTextLength();
      if (len > max) {
        tp.setAttribute('textLength', String(max));
        tp.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
    } catch {}
  }
}

/** Petits meubles pleins des pastilles (viewBox 24) : ce que le chiffre compte, quand il ne vise pas un bloc du compteur. */
const drop = (fill) => `<path d="M12 2.5C15 7.5 18.5 10.5 18.5 14.5A6.5 6.5 0 0 1 5.5 14.5C5.5 10.5 9 7.5 12 2.5Z" fill="${fill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 14A3 3 0 0 0 11.5 17.5" fill="none" stroke="${OS}" stroke-width="1.5" stroke-linecap="round"/>`;
const shield = (fill) => `<path d="M4 4.5C9 5.5 12 3.5 12 3.5S15 5.5 20 4.5V12C20 17 16.5 20 12 21.5C7.5 20 4 17 4 12Z" fill="${fill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6.5V18.5" stroke="${INK}" stroke-width="1.5"/>`;
const GLYPH = {
  poison: drop(VENIN),
  shield: shield(GIVRE),
  guard: shield(OS),
  gold: `<circle cx="12" cy="12" r="9" fill="${GOLD}" stroke="${INK}" stroke-width="1.8"/><path d="M12 7V17M8.5 12H15.5" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  grace: `<ellipse cx="12" cy="7" rx="7" ry="2.6" fill="none" stroke="${GOLD}" stroke-width="2.2"/><path d="M8 21V14A4 4 0 0 1 16 14V21Z" fill="${OS}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
};
const glyph = (k) => (GLYPH[k] ? `<svg class="oss-fx-gly" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${GLYPH[k]}</svg>` : '');

/* ------------------------------------------------------------------ */
/* File d'annonces                                                      */
/* ------------------------------------------------------------------ */

let cur = null; // { el, done, timer, resolve }
const queue = []; // { make, resolve }
let hurry = false;
let hurryTimer = 0;
let listening = false;

export const fxBusy = () => !!cur || queue.length > 0;

const pace = (ms) => Math.max(140, Math.round(ms * (hurry ? FX_PACE.hurry : 1)));

function listen() {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  // un toucher n'importe où abrège ; l'évènement continue son chemin (rien n'est bloqué)
  document.addEventListener('pointerdown', () => fxBusy() && fxSkip(), { capture: true, passive: true });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && fxBusy() && fxSkip(), { capture: true });
}

/** Met une annonce à la file. make() → { el, ms, place? } ; place(el) la pose une fois dans le document. */
function play(make) {
  if (typeof document === 'undefined') return Promise.resolve();
  listen();
  return new Promise((resolve) => {
    queue.push({ make, resolve });
    if (!cur) next();
  });
}

function next() {
  clearTimeout(hurryTimer);
  const job = queue.shift();
  if (!job) {
    cur = null;
    // la séquence est finie : le prochain coup reprend au rythme normal
    hurryTimer = setTimeout(() => (hurry = false), 400);
    return;
  }
  let spec = null;
  try {
    spec = job.make();
  } catch (err) {
    console.warn('[ossuaire fx]', err);
  }
  if (!spec?.el) {
    job.resolve();
    next();
    return;
  }
  const { el, ms } = spec;
  el.classList.add('oss-fx');
  if (reduced()) el.classList.add('is-reduced');
  if (hurry) el.classList.add('is-hurry');
  el.style.setProperty('--oss-fx-ms', `${pace(ms)}ms`);
  document.body.append(el);
  try {
    spec.place?.(el);
    fitText(el);
  } catch {}
  const me = { el, resolve: job.resolve, timer: 0, out: false };
  cur = me;
  me.timer = setTimeout(() => leave(me), pace(ms));
}

/** Sortie de l'annonce : fondu, retrait, résolution, puis la suivante. */
function leave(me, fast = false) {
  if (me.out) return;
  me.out = true;
  clearTimeout(me.timer);
  me.el.classList.add('is-out');
  const ms = fast ? 110 : reduced() ? 140 : FX_PACE.out;
  me.el.style.setProperty('--oss-fx-out', `${ms}ms`);
  me.timer = setTimeout(() => {
    me.el.remove();
    me.resolve();
    if (cur === me) next();
  }, ms);
}

/** Abrège tout : l'annonce en cours sort tout de suite, la suite de la séquence passe en accéléré. */
export function fxSkip() {
  hurry = true;
  clearTimeout(hurryTimer);
  if (cur) leave(cur, true);
}

/** Efface tout sur-le-champ (changement d'écran) ; toutes les Promises en attente sont résolues. */
export function fxClear() {
  fxStop();
  const pending = queue.splice(0);
  if (cur) {
    clearTimeout(cur.timer);
    cur.el.remove();
    const r = cur.resolve;
    cur = null;
    r();
  }
  pending.forEach((j) => j.resolve());
  if (typeof document !== 'undefined') document.querySelectorAll('body > .oss-fx').forEach((n) => n.remove());
  hurry = false;
  clearTimeout(hurryTimer);
}

/* ------------------------------------------------------------------ */
/* Placement                                                            */
/* ------------------------------------------------------------------ */

function rectOf(anchor) {
  try {
    if (!anchor) {
      const m = document.querySelector('#app [data-oss-mat]') ?? document.querySelector('#app [data-toast-anchor]');
      return m && m.getClientRects().length ? m.getBoundingClientRect() : null;
    }
    if (typeof anchor === 'string') {
      const el = document.querySelector(anchor);
      return el && el.getClientRects().length ? el.getBoundingClientRect() : null;
    }
    if (anchor.getBoundingClientRect) return anchor.isConnected && anchor.getClientRects().length ? anchor.getBoundingClientRect() : null;
    if (Number.isFinite(anchor.x) && Number.isFinite(anchor.y)) {
      const w = num(anchor.width);
      const h = num(anchor.height);
      return { left: anchor.x, top: anchor.y, width: w, height: h, right: anchor.x + w, bottom: anchor.y + h };
    }
  } catch {}
  return null;
}

/**
 * Pose `el` (position fixe) centré sur un point de l'ancre : fy = 0 haut, 0,5 milieu, 1 bas ; dy en px.
 * L'élément reste dans l'écran (marges de 8 px et zones sûres).
 */
function placer(anchor, { fy = 0.5, dy = 0, vy = 0.42 } = {}) {
  return (el) => {
    const r = rectOf(anchor);
    const W = innerWidth;
    const H = innerHeight;
    const cx = r ? r.left + r.width / 2 : W / 2;
    const cy = r ? r.top + r.height * fy + dy : H * vy + dy;
    const b = el.getBoundingClientRect();
    const m = 8;
    const left = Math.max(m, Math.min(W - b.width - m, cx - b.width / 2));
    const top = Math.max(m, Math.min(H - b.height - m, cy - b.height / 2));
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  };
}

function node(cls, html, label) {
  const el = document.createElement('div');
  el.className = cls;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  if (label) el.setAttribute('aria-label', label);
  el.innerHTML = html;
  return el;
}

/* ------------------------------------------------------------------ */
/* Gains : de la source au compteur                                     */
/* ------------------------------------------------------------------ */

const OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const IN = 'cubic-bezier(0.5, 0, 0.85, 0.4)';
const flying = new Set();

/** Pose un nœud mobile, retiré au bout de `ms` (minuterie : l'onglet caché ne le laisse pas traîner). */
function put(cls, html, ms) {
  const el = document.createElement('div');
  el.className = `oss-fx-m ${cls}`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = html;
  document.body.append(el);
  flying.add(el);
  setTimeout(() => {
    flying.delete(el);
    el.remove();
  }, ms);
  return el;
}

export function fxStop() {
  for (const el of flying) el.remove();
  flying.clear();
}

const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
/** Des PV rendus se distinguent des PV perdus. */
const pill = (p) => `<b class="oss-fx-pill is-${(p.q === 'hp' || p.q === 'foe') && p.n > 0 ? 'up' : esc(p.q)}">${glyph(p.q)}${esc(p.text)}</b>`;

/** Centre `el` sur (x, y), entier dans l'écran, et entre les bords donnés s'il y tient. */
function center(el, x, y, { left: lo = 0, right: hi = innerWidth } = {}) {
  const b = el.getBoundingClientRect();
  const m = 6;
  const fits = b.width <= hi - lo;
  const left = Math.round(Math.max(m, fits ? lo : m, Math.min(innerWidth - b.width - m, fits ? hi - b.width : Infinity, x - b.width / 2)));
  const top = Math.round(Math.max(m, Math.min(innerHeight - b.height - m, y - b.height / 2)));
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  return { x: left + b.width / 2, y: top + b.height / 2 };
}

export function fxLamp(rect, q = 'points', ms = 520) {
  if (!rect?.width) return;
  const el = put(`oss-fx-lamp is-${q}`, '', ms);
  const g = 3;
  Object.assign(el.style, { left: `${rect.left - g}px`, top: `${rect.top - g}px`, width: `${rect.width + 2 * g}px`, height: `${rect.height + 2 * g}px` });
  el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0.75, offset: 0.6 }, { opacity: 0 }], { duration: ms, fill: 'both' });
}

export function fxGain({ name = '', note = '', parts = [], from, at, ms = 480 } = {}) {
  if (!at) return;
  const el = put('oss-fx-gain', `<span class="oss-fx-gain-l"><span>${esc(name)}</span>${note ? `<i>${esc(note)}</i>` : ''}</span>${parts.map(pill).join('')}`, ms + 40);
  const c = center(el, at.x, at.y, at);
  const still = reduced();
  const s = from && !still ? mid(from) : c;
  el.animate(
    [
      { transform: still ? 'none' : `translate(${s.x - c.x}px, ${s.y - c.y}px) scale(0.7)`, opacity: 0, easing: OUT },
      { transform: 'none', opacity: 1, offset: 0.3 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: ms, fill: 'both' }
  );
  const land = parts.length ? 0.68 : 0.84;
  el.firstElementChild.animate([{ opacity: 1 }, { opacity: 1, offset: land }, { opacity: 0 }], { duration: ms, fill: 'both' });
  [...el.querySelectorAll('.oss-fx-pill')].forEach((b, i) => {
    const to = parts[i].to;
    const rest = { x: c.x + b.offsetLeft + b.offsetWidth / 2 - el.offsetWidth / 2, y: c.y + b.offsetTop + b.offsetHeight / 2 - el.offsetHeight / 2 };
    const t = to?.width && !still ? mid(to) : null;
    const end = t ? `translate(${t.x - rest.x}px, ${t.y - rest.y}px) scale(0.8)` : 'none';
    b.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.64, easing: IN }, { transform: end, opacity: 1, offset: 0.9 }, { transform: end, opacity: 0 }], { duration: ms, fill: 'both' });
  });
}

/** Un chiffre du compteur, à sa place, prêt à partir. */
function ghost(it, ms, cls) {
  const el = put(cls, pill(it), ms + 40);
  return [el, center(el, mid(it.rect).x, mid(it.rect).y)];
}

export function fxJoin({ items = [], to, ms = 420 } = {}) {
  if (!to?.width || reduced()) return;
  const t = mid(to);
  for (const it of items) {
    if (!it.rect?.width) continue;
    const [el, c] = ghost(it, ms, 'oss-fx-ghost');
    el.animate(
      [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.3, easing: IN }, { transform: `translate(${t.x - c.x}px, ${t.y - c.y}px) scale(0.9)`, opacity: 1, offset: 0.75 }, { transform: `translate(${t.x - c.x}px, ${t.y - c.y}px) scale(0.6)`, opacity: 0 }],
      { duration: ms, fill: 'both' }
    );
  }
}

/** Le chiffre vole jusqu'à la barre (à la moitié de `ms`), y reste le temps d'être lu, et s'efface. */
export function fxStrike({ q = 'damage', text = '', from, to, ms = 620 } = {}) {
  if (!to?.width) return;
  const el = put('oss-fx-strike', pill({ q, text }), ms + 40);
  const c = center(el, mid(to).x, mid(to).y);
  const still = reduced() || !from?.width;
  const s = still ? c : mid(from);
  el.animate(
    [
      { transform: `translate(${s.x - c.x}px, ${s.y - c.y}px) scale(0.85)`, opacity: still ? 0 : 1, easing: IN },
      { transform: 'none', opacity: 1, offset: still ? 0.2 : 0.42 },
      { transform: 'none', opacity: 1, offset: 0.8 },
      { transform: 'none', opacity: 0 },
    ],
    { duration: ms, fill: 'both' }
  );
}

export function fxFall({ items = [], ms = 520 } = {}) {
  items.forEach((it, i) => {
    if (!it.rect?.width) return;
    const [el] = ghost(it, ms, 'oss-fx-ghost is-lost');
    const end = reduced() ? 'none' : `translate(${i % 2 ? 14 : -14}px, 84px) rotate(${i % 2 ? 9 : -9}deg)`;
    el.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.15, easing: IN }, { transform: end, opacity: 0 }], { duration: ms, fill: 'both' });
  });
}

/* ------------------------------------------------------------------ */
/* Grandes annonces                                                     */
/* ------------------------------------------------------------------ */

/** « Rien ne marque » : le ruban se déchire, les points et le mult du tour sont perdus. */
export function fxFarkle({ lost, saved = false } = {}) {
  return play(() => {
    const p = typeof lost === 'object' && lost ? num(lost.points) : num(lost);
    const m = typeof lost === 'object' && lost ? num(lost.mult) : 0;
    const parts = [p ? `${fmt(p)} points` : '', m > 1 ? `le mult ×${fmt(m)}` : ''].filter(Boolean);
    const sub = saved ? 'Une rune peut encore sauver le tour' : parts.length ? `${parts.join(' et ')} : perdus` : 'Le tour ne rapporte rien';
    const el = node(
      'oss-fx-farkle',
      `<div class="oss-fx-rib is-torn">${ribbonArt({ band: '#d9ccb6', tails: CENDRE, fold: '#6d6156', torn: true })}${ribbonText('Rien ne marque', 'is-farkle', SUIE)}</div>
      <p class="oss-fx-plaque is-lost">${esc(sub)}</p>`,
      `Rien ne marque. ${sub}`
    );
    return { el, ms: Math.max(1200, FX_PACE.farkle), place: placer(null, { fy: 0.45 }) };
  });
}

const TONES = {
  phase: { banner: SANG, lys: '#f3c6a6', band: CREAM, tails: TAN, fold: TAN_D, ink: INK },
  victory: { banner: GOLD, lys: CREAM, band: CREAM, tails: TAN, fold: TAN_D, ink: INK },
  defeat: { banner: '#4a3f39', lys: OS, band: '#d9ccb6', tails: CENDRE, fold: '#6d6156', ink: SUIE },
  info: { banner: RUST, lys: CREAM, band: CREAM, tails: TAN, fold: TAN_D, ink: INK },
};

/** Grande bannière (seconde phase, victoire, défaite) : la bannière à lys sur sa barre, son ruban, une ligne. */
export function fxBanner({ title = '', sub = '', tone = 'info' } = {}) {
  return play(() => {
    const T = TONES[tone] ?? TONES.info;
    const el = node(
      `oss-fx-banner tone-${esc(TONES[tone] ? tone : 'info')}`,
      `<span class="oss-fx-scrim" aria-hidden="true"></span>
      <div class="oss-fx-ban-col">
        <svg class="oss-fx-herald" viewBox="0 0 200 150" aria-hidden="true" focusable="false">
          <g class="oss-fx-flag">
            <path d="M58 20L100 2L142 20" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
            <circle cx="100" cy="3" r="5" fill="${GOLD}" stroke="${INK}" stroke-width="2.2"/>
            <path d="M60 22H140V138L100 118L60 138Z" fill="${T.banner}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
            <path d="M67 29H133V128L100 111L67 128Z" fill="none" stroke="${T.lys}" stroke-opacity=".5" stroke-width="1.3" stroke-linejoin="round"/>
            ${lysAt(100, 66, 42, T.lys)}
            <path d="M42 21H158" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
            <path d="M44 21H156" stroke="${GOLD}" stroke-width="2.4" stroke-linecap="round"/>
            <circle cx="38" cy="21" r="6" fill="${GOLD}" stroke="${INK}" stroke-width="2.2"/>
            <circle cx="162" cy="21" r="6" fill="${GOLD}" stroke="${INK}" stroke-width="2.2"/>
          </g>
        </svg>
        <div class="oss-fx-rib is-banner">${ribbonArt(T)}${ribbonText(title, 'is-banner', T.ink)}</div>
        ${sub ? `<p class="oss-fx-ban-sub">${esc(sub)}</p>` : ''}
      </div>`,
      `${title}${sub ? `. ${sub}` : ''}`
    );
    return { el, ms: Math.max(1400, FX_PACE.banner) };
  });
}

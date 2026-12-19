// L'Ossuaire, les annonces du combat, dans la langue graphique de l'hôte : ruban à pans repliés et bannière sur sa
// barre (js/ui/intro.js), médaillon posé sur le tapis (js/ui/bank-fx.js), fanion suspendu et fleur de lys
// (pennant(), lys() de js/ui/art.js), cartel à queue d'aronde (frameHtml('banner')), et le rythme coup par coup de
// js/ui/camp/fight-fx.js : une annonce à la fois, chacune attendue.
//
// Chaque fonction rend une Promise résolue à la fin de l'annonce (ou plus tôt si elle est abrégée) ; les appels
// faits pendant une annonce se mettent à la file : rien ne se superpose. Aucune annonce ne bloque (pointer-events:
// none) ; un toucher n'importe où (ou Échap) abrège celle en cours et accélère la suite de la séquence.
// Calque : position fixe sur <body>, z-index 45 (au-dessus de #dice-layer 1 et #die-ghosts 40, sous #sheet 50).
// Mouvement réduit : fondus courts, aucune translation.
//
//   fxCombo({ name, points, mult, anchor })          ruban de la combinaison, « +N points » « +M mult »
//   fxStep({ label, value, kind, anchor, icon? })    cartel d'une étape de calcul (relique, trait, mult…)
//                                                    kind : 'points' | 'mult' | 'xmult' | 'relic' | 'trait'
//                                                    value : nombre (mis en forme selon kind) ou texte tel quel
//                                                    icon : HTML facultatif (relicIcon(), traitMark()…)
//   fxDamage({ amount, crit?, anchor, absorbed? })   sceau de cire frappé sur l'ennemi
//   fxBank({ points, mult, total })                  médaillon « Points × Mult = Dégâts »
//   fxFarkle({ lost })                               ruban déchiré « Rien ne marque » ; lost : nombre de points,
//                                                    ou { points, mult }
//   fxEnemy({ intent, amount, name?, anchor? })      fanion de l'ennemi : son coup ; intent : objet du moteur
//                                                    ({ kind, value, hits, curse }) ou texte
//   fxStatus({ kind, amount, anchor, label?, text? }) jeton d'état : poison, regen, shield, guard, thorns, armored,
//                                                    evasive, hexer, vampiric, heal, grace (autre : sceau neutre)
//   fxBanner({ title, sub, tone })                   grande bannière ; tone : 'phase' | 'victory' | 'defeat' | 'info'
//   fxBusy() → boolean   fxSkip()   fxClear()   FX_PACE (durées de référence en ms, modifiables)
//
// anchor : un élément, un sélecteur, un DOMRect ou { x, y } ; par défaut le tapis ([data-oss-mat], sinon
// [data-toast-anchor]), sinon le milieu de l'écran.
// Styles : css/ossuaire-fx.css (préfixe .oss-fx).

import { LYS, frameHtml, drawFrames } from '../art.js';

/** Durées de référence (ms) : temps de lecture, entrée comprise ; `out` : sortie ; `hurry` : facteur après un toucher. */
export const FX_PACE = {
  combo: 1000,
  step: 780,
  damage: 950,
  bank: 1600,
  farkle: 1600,
  enemy: 1200,
  status: 950,
  banner: 1650,
  out: 220,
  hurry: 0.35,
};

const INK = '#3b1a12';
const CREAM = '#fcf6ec';
const RUST = '#a8341f';
const RUST_DEEP = '#7e2313';
const GOLD = '#e3a43b';
const GOLD_D = '#b87422';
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
const signed = (n) => `${num(n) < 0 ? '−' : '+'}${fmt(n)}`;
let uid = 0;

/* ------------------------------------------------------------------ */
/* Dessins                                                              */
/* ------------------------------------------------------------------ */

const lysAt = (x, y, s, c) => `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="0 0 100 100"><path d="${LYS}" fill="${c}"/></svg>`;
const lysSvg = (cls, c) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${LYS}" fill="${c}"/></svg>`;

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

/** Bord festonné d'un sceau de cire (16 lobes), centré sur 50,50. */
function sealPath(r = 44, bump = 3.6, lobes = 16) {
  let d = '';
  for (let k = 0; k <= lobes; k++) {
    const a = (k / lobes) * Math.PI * 2 - Math.PI / 2;
    const am = ((k - 0.5) / lobes) * Math.PI * 2 - Math.PI / 2;
    const x = (50 + Math.cos(a) * r).toFixed(1);
    const y = (50 + Math.sin(a) * r).toFixed(1);
    if (!k) d += `M${x} ${y}`;
    else d += `Q${(50 + Math.cos(am) * (r + bump * 2)).toFixed(1)} ${(50 + Math.sin(am) * (r + bump * 2)).toFixed(1)} ${x} ${y}`;
  }
  return `${d}Z`;
}
const SEAL = sealPath();

/** Petits meubles héraldiques pleins (viewBox 24), pour les cartels et les jetons. */
const GLYPH = {
  // dé : trois points
  points: `<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="${OS}" stroke="${INK}" stroke-width="1.8"/><circle cx="8.3" cy="8.3" r="1.7" fill="${INK}"/><circle cx="12" cy="12" r="1.7" fill="${INK}"/><circle cx="15.7" cy="15.7" r="1.7" fill="${INK}"/>`,
  // losange d'or frappé d'un +
  mult: `<path d="M12 2L22 12L12 22L2 12Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 7.5V16.5M7.5 12H16.5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
  // sceau rouille frappé d'un ×
  xmult: `<circle cx="12" cy="12" r="9.5" fill="${RUST}" stroke="${INK}" stroke-width="1.8"/><path d="M8.3 8.3L15.7 15.7M15.7 8.3L8.3 15.7" stroke="${CREAM}" stroke-width="2.4" stroke-linecap="round"/>`,
  // reliquaire : coffret à toit, croix
  relic: `<path d="M4 11L12 4L20 11V20H4Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 9.5V17M9 12.5H15" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  // ciseau de graveur sur un dé
  trait: `<rect x="3" y="7" width="13" height="13" rx="3" fill="${OS}" stroke="${INK}" stroke-width="1.8"/><path d="M13 11L20.5 3.5L22 5L14.5 12.5Z" fill="${CENDRE}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="9.5" cy="13.5" r="1.8" fill="${INK}"/>`,
  // goutte de venin
  poison: `<path d="M12 2.5C15 7.5 18.5 10.5 18.5 14.5A6.5 6.5 0 0 1 5.5 14.5C5.5 10.5 9 7.5 12 2.5Z" fill="${VENIN}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 14A3 3 0 0 0 11.5 17.5" fill="none" stroke="${OS}" stroke-width="1.5" stroke-linecap="round"/>`,
  // feuille qui repousse
  regen: `<path d="M5 19C5 10 10 4.5 20 4C20 14 14.5 19 5 19Z" fill="${'#4f7a45'}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 19L14 10" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`,
  // écu de givre
  shield: `<path d="M4 4.5C9 5.5 12 3.5 12 3.5S15 5.5 20 4.5V12C20 17 16.5 20 12 21.5C7.5 20 4 17 4 12Z" fill="${GIVRE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6.5V18.5" stroke="${OS}" stroke-width="1.5"/>`,
  // écu crème (Garde du joueur)
  guard: `<path d="M4 4.5C9 5.5 12 3.5 12 3.5S15 5.5 20 4.5V12C20 17 16.5 20 12 21.5C7.5 20 4 17 4 12Z" fill="${OS}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.5 11.5H16.5M12 7V17" stroke="${RUST}" stroke-width="2"/>`,
  // ronce : tige et épines
  thorns: `<path d="M3 20C8 15 10 9 21 4" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M8.5 14.5L6 10.5L10.5 12.5Z M13 10L12 5.5L15.5 8.5Z M12.5 11.5L17 12.5L13.5 14.5Z M7 17.5L11 19.5L6.5 20.5Z" fill="${RUST_DEEP}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`,
  // cuirasse : plastron
  armored: `<path d="M6 4H18L20 8L18 11V20H6V11L4 8Z" fill="${CENDRE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6V18M8.5 13H15.5" stroke="${INK}" stroke-width="1.4"/>`,
  // esquive : volute de vent
  evasive: `<path d="M3 9H14A3 3 0 1 0 11 6M3 13H18A3 3 0 1 1 15 16M3 17H10" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
  // maléfice : œil dans un triangle
  hexer: `<path d="M12 3L21.5 19.5H2.5Z" fill="${'#5d4070'}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.5 14.5Q12 10 16.5 14.5Q12 19 7.5 14.5Z" fill="${OS}"/><circle cx="12" cy="14.5" r="1.6" fill="${INK}"/>`,
  // vampire : goutte de sang
  vampiric: `<path d="M12 2.5C15 7.5 18.5 10.5 18.5 14.5A6.5 6.5 0 0 1 5.5 14.5C5.5 10.5 9 7.5 12 2.5Z" fill="${SANG}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.5 14A3 3 0 0 0 11.5 17.5" fill="none" stroke="${CREAM}" stroke-width="1.5" stroke-linecap="round"/>`,
  // soin : croix pattée
  heal: `<path d="M9 3H15L14 9L21 8V16L14 15L15 21H9L10 15L3 16V8L10 9Z" fill="${'#4f7a45'}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`,
  // grâce : auréole
  grace: `<ellipse cx="12" cy="7" rx="7" ry="2.6" fill="none" stroke="${GOLD_D}" stroke-width="2.2"/><path d="M8 21V14A4 4 0 0 1 16 14V21Z" fill="${OS}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
  // repli : sceau neutre
  seal: `<circle cx="12" cy="12" r="9.5" fill="${CENDRE}" stroke="${INK}" stroke-width="1.8"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="${OS}" stroke-width="1.4"/>`,
  // épée
  sword: `<path d="M12 2L14 5V15H10V5Z" fill="${OS}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.5 15H17.5V17H6.5Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/><path d="M11 17H13V21H11Z" fill="${INK}"/><circle cx="12" cy="22" r="1.4" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>`,
  // deux épées croisées
  swords: `<g transform="rotate(-35 12 12)"><path d="M12 2L13.6 4.5V14H10.4V4.5Z" fill="${OS}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M8 14H16V15.8H8Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.2"/><path d="M11.1 15.8H12.9V20H11.1Z" fill="${INK}"/></g><g transform="rotate(35 12 12)"><path d="M12 2L13.6 4.5V14H10.4V4.5Z" fill="${OS}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M8 14H16V15.8H8Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.2"/><path d="M11.1 15.8H12.9V20H11.1Z" fill="${INK}"/></g>`,
  // rage : flamme
  enrage: `<path d="M12 2.5C13 7 17.5 8.5 17.5 14A5.5 5.5 0 0 1 6.5 14C6.5 11 8 9.5 9 8C9.5 10 10.5 11 11.5 11C11 8 11 5 12 2.5Z" fill="${RUST}" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 13C13.5 14.5 14 15.5 14 16.5A2 2 0 0 1 10 16.5C10 15.3 11 14.3 12 13Z" fill="${GOLD}"/>`,
};
const glyph = (k, cls = 'oss-fx-gly') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${GLYPH[k] ?? GLYPH.seal}</svg>`;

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
/* Annonces                                                             */
/* ------------------------------------------------------------------ */

/** Une combinaison mise de côté : ruban à son nom, puis « +N points » et « +M mult » sur une plaque. */
export function fxCombo({ name = '', points = 0, mult = 0, anchor } = {}) {
  return play(() => {
    const p = num(points);
    const m = num(mult);
    const gains = [
      p ? `<span class="oss-fx-g is-pts"><b>${signed(p)}</b> points</span>` : '',
      m ? `<span class="oss-fx-g is-mult"><b>${signed(m)}</b> mult</span>` : '',
    ].filter(Boolean);
    const el = node(
      'oss-fx-combo',
      `<div class="oss-fx-rib">${ribbonArt()}${ribbonText(name || 'Combinaison', 'is-combo')}</div>
      ${gains.length ? `<p class="oss-fx-plaque">${gains.join(lysSvg('oss-fx-sep', RUST))}</p>` : ''}`,
      `${name} : ${p ? `${signed(p)} points` : ''}${p && m ? ', ' : ''}${m ? `${signed(m)} mult` : ''}`
    );
    return { el, ms: Math.max(900, FX_PACE.combo), place: placer(anchor, { fy: anchor ? 0.5 : 0.4 }) };
  });
}

const STEP_LABEL = { points: 'points', mult: 'mult', xmult: 'mult' };

/** Une étape du calcul à l'encaissement : cartel à queue d'aronde, meuble du genre, nom, effet. */
export function fxStep({ label = '', value, kind = 'relic', anchor, icon } = {}) {
  return play(() => {
    let val = '';
    if (typeof value === 'number' && Number.isFinite(value)) {
      if (kind === 'xmult') val = `×${fmt(value)} mult`;
      else val = `${signed(value)} ${STEP_LABEL[kind] ?? ''}`.trim();
    } else if (value != null) val = String(value);
    const tone = /×|x\d/i.test(val) ? 'xmult' : /mult/.test(val) ? 'mult' : /point|pts/.test(val) ? 'points' : kind;
    const art = typeof icon === 'string' && icon.trim() ? `<span class="oss-fx-ico">${icon}</span>` : glyph(GLYPH[kind] ? kind : 'relic', 'oss-fx-gly oss-fx-ico');
    const el = node(
      `oss-fx-step is-${esc(kind)} tone-${esc(tone)}`,
      `${frameHtml('banner', 'oss-fx-step-frame')}
      ${art}
      <span class="oss-fx-step-t"><span class="oss-fx-step-l">${esc(label)}</span><b class="oss-fx-step-v">${esc(val)}</b></span>`,
      `${label} : ${val}`
    );
    return {
      el,
      ms: Math.max(700, FX_PACE.step),
      place: (n) => {
        placer(anchor, { fy: anchor ? 0.5 : 0.3 })(n);
        drawFrames(n);
      },
    };
  });
}

/** Les dégâts infligés : sceau de cire frappé sur l'ennemi (critique : plus grand, liseré d'or). */
export function fxDamage({ amount = 0, crit = false, anchor, absorbed = 0 } = {}) {
  return play(() => {
    const a = num(amount);
    const ab = num(absorbed);
    const el = node(
      `oss-fx-dmg${crit ? ' is-crit' : ''}`,
      `<svg class="oss-fx-seal" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        ${crit ? `<path d="${sealPath(43, 3.4, 20)}" fill="${GOLD}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" transform="rotate(9 50 50)"/>` : ''}
        <g${crit ? ' transform="translate(50 50) scale(.86) translate(-50 -50)"' : ''}>
          <path d="${SEAL}" fill="${SANG}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
          <circle cx="50" cy="50" r="33" fill="none" stroke="${RUST_DEEP}" stroke-width="3"/>
          <circle cx="50" cy="50" r="29" fill="none" stroke="#e6826c" stroke-opacity=".55" stroke-width="1.2"/>
          ${lysAt(50, 22, 12, '#f3c6a6')}
        </g>
      </svg>
      <b class="oss-fx-dmg-n">${a > 0 ? '−' : ''}${fmt(a)}</b>
      ${crit ? '<span class="oss-fx-dmg-c">Coup terrible</span>' : ''}
      ${ab > 0 ? `<span class="oss-fx-dmg-ab">${fmt(ab)} absorbés par le bouclier</span>` : ''}`,
      `${fmt(a)} dégâts${crit ? ', coup terrible' : ''}${ab > 0 ? `, ${fmt(ab)} absorbés` : ''}`
    );
    return { el, ms: Math.max(800, FX_PACE.damage), place: placer(anchor, { fy: 0.5 }) };
  });
}

/** Le médaillon d'encaissement : « Points × Mult », puis les dégâts frappés au centre. */
export function fxBank({ points = 0, mult = 1, total } = {}) {
  return play(() => {
    const p = num(points);
    const m = num(mult);
    const t = total == null ? Math.round(p * m) : num(total);
    const el = node(
      'oss-fx-bank',
      `<p class="oss-fx-eq">
        <span class="oss-fx-eq-p"><b>${fmt(p)}</b><i>points</i></span>
        <span class="oss-fx-eq-x" aria-hidden="true">×</span>
        <span class="oss-fx-eq-m"><b>${fmt(m)}</b><i>mult</i></span>
      </p>
      <div class="oss-fx-medal">
        <svg class="oss-fx-medal-art" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
          <circle cx="60" cy="60" r="56" fill="${CREAM}" stroke="${INK}" stroke-width="2.6"/>
          <circle cx="60" cy="60" r="49" fill="${RUST}" stroke="${INK}" stroke-width="2"/>
          <circle cx="60" cy="60" r="44" fill="none" stroke="${CREAM}" stroke-opacity=".55" stroke-width="1.2"/>
          ${lysAt(60, 4, 18, INK)}
          ${lysAt(60, 116, 14, INK)}
        </svg>
        <b class="oss-fx-medal-n">${fmt(t)}</b>
        <span class="oss-fx-medal-k">dégâts</span>
      </div>`,
      `${fmt(p)} points × ${fmt(m)} mult = ${fmt(t)} dégâts`
    );
    return { el, ms: Math.max(1200, FX_PACE.bank), place: placer(null, { fy: 0.5 }) };
  });
}

/** « Rien ne marque » : le ruban se déchire, les points et le mult du tour sont perdus. */
export function fxFarkle({ lost } = {}) {
  return play(() => {
    const p = typeof lost === 'object' && lost ? num(lost.points) : num(lost);
    const m = typeof lost === 'object' && lost ? num(lost.mult) : 0;
    const parts = [p ? `${fmt(p)} points` : '', m > 1 ? `le mult ×${fmt(m)}` : ''].filter(Boolean);
    const sub = parts.length ? `${parts.join(' et ')} du tour, perdus` : 'Le tour ne rapporte rien';
    const el = node(
      'oss-fx-farkle',
      `<div class="oss-fx-rib is-torn">${ribbonArt({ band: '#d9ccb6', tails: CENDRE, fold: '#6d6156', torn: true })}${ribbonText('Rien ne marque', 'is-farkle', SUIE)}</div>
      <p class="oss-fx-plaque is-lost">${esc(sub)}</p>`,
      `Rien ne marque. ${sub}`
    );
    return { el, ms: Math.max(1200, FX_PACE.farkle), place: placer(null, { fy: 0.45 }) };
  });
}

const INTENT = {
  attack: { g: 'sword', verb: 'frappe', unit: 'PV', sign: -1 },
  multiAttack: { g: 'swords', verb: 'frappe', unit: 'PV', sign: -1 },
  guard: { g: 'shield', verb: 'se met en garde', unit: 'bouclier', sign: 1 },
  heal: { g: 'heal', verb: 'se soigne', unit: 'PV', sign: 1 },
  enrage: { g: 'enrage', verb: 'enrage', unit: 'force', sign: 1 },
  curse: { g: 'hexer', verb: 'vous maudit', unit: '', sign: 0 },
};

function intentText(intent) {
  if (typeof intent === 'string') return intent;
  const v = fmt(intent?.value);
  switch (intent?.kind) {
    case 'attack': return `Attaque ${v}`;
    case 'multiAttack': return `${intent.hits ?? 1} × ${v}`;
    case 'guard': return `Garde ${v}`;
    case 'heal': return `Soin ${v}`;
    case 'enrage': return `Rage +${v}`;
    case 'curse': return 'Malédiction';
    default: return '';
  }
}

/** Le coup de l'ennemi : un fanion sang tombe sur sa barre, son meuble, ce qu'il fait et ce qu'il en coûte. */
export function fxEnemy({ intent, amount, name = '', anchor } = {}) {
  return play(() => {
    const kind = typeof intent === 'object' && intent ? intent.kind : 'attack';
    const I = INTENT[kind] ?? INTENT.attack;
    const hits = kind === 'multiAttack' && intent?.hits > 1 ? ` ${intent.hits} fois` : '';
    const title = `${name || 'L’ennemi'} ${I.verb}${hits}`;
    const a = amount == null ? null : num(amount);
    const cost = a == null || !I.unit ? '' : `${I.sign < 0 ? '−' : '+'}${fmt(Math.abs(a))} ${I.unit}`;
    const sub = typeof intent === 'string' ? esc(intent) : esc(intentText(intent));
    const el = node(
      `oss-fx-enemy is-${esc(kind)}`,
      `<svg class="oss-fx-pennant" viewBox="0 0 72 100" aria-hidden="true" focusable="false">
        <path d="M36 0V12.5" stroke="${INK}" stroke-width="2"/>
        <path d="M12 21.5H60V70L36 86L12 70Z" fill="${kind === 'guard' || kind === 'heal' ? SUIE : SANG}" stroke="${INK}" stroke-width="2"/>
        <path d="M17 26H55V67.5L36 80L17 67.5Z" fill="none" stroke="#f3c6a6" stroke-opacity=".5" stroke-width="1.2"/>
        <path d="M8 19.5H64" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="6.5" cy="19.5" r="3.4" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/><circle cx="65.5" cy="19.5" r="3.4" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/>
        <circle cx="36" cy="15.6" r="3.3" fill="none" stroke="${INK}" stroke-width="2"/>
        <svg x="20" y="32" width="32" height="32" viewBox="0 0 24 24">${GLYPH[I.g]}</svg>
      </svg>
      <div class="oss-fx-plaque is-enemy"><b class="oss-fx-en-t">${esc(title)}</b>${sub ? `<span class="oss-fx-en-s">${sub}</span>` : ''}${cost ? `<b class="oss-fx-en-c">${esc(cost)}</b>` : ''}</div>`,
      `${title}${cost ? ` : ${cost}` : ''}`
    );
    return { el, ms: Math.max(900, FX_PACE.enemy), place: placer(anchor, { fy: anchor ? 0.5 : 0.28 }) };
  });
}

const STATUS = {
  poison: { label: 'Le poison ronge', unit: 'PV', sign: -1 },
  regen: { label: 'Régénération', unit: 'PV', sign: 1 },
  shield: { label: 'Bouclier', unit: '', sign: 1 },
  guard: { label: 'Garde', unit: '', sign: 1 },
  thorns: { label: 'Épines', unit: 'PV', sign: -1 },
  armored: { label: 'Cuirasse', unit: '', sign: 0 },
  evasive: { label: 'Esquive', unit: '', sign: 0 },
  hexer: { label: 'Maléfice', unit: '', sign: 0 },
  vampiric: { label: 'Vampire', unit: 'PV', sign: 1 },
  heal: { label: 'Soin', unit: 'PV', sign: 1 },
  grace: { label: 'Grâce', unit: '', sign: 0 },
};

/** Un effet d'état : jeton héraldique, nom de l'effet et ce qu'il fait, qui s'élève de l'ancre. */
export function fxStatus({ kind = '', amount, anchor, label, text } = {}) {
  return play(() => {
    const S = STATUS[kind] ?? { label: kind || 'Effet', unit: '', sign: 0 };
    const a = amount == null ? null : num(amount);
    let line = text ?? '';
    if (!line && a != null) line = S.sign ? `${S.sign < 0 ? '−' : '+'}${fmt(Math.abs(a))}${S.unit ? ` ${S.unit}` : ''}` : fmt(a);
    const name = label ?? S.label;
    const el = node(
      `oss-fx-status is-${esc(kind || 'seal')}`,
      `<span class="oss-fx-token">${glyph(GLYPH[kind] ? kind : 'seal')}</span>
      <span class="oss-fx-st-t"><b>${esc(name)}</b>${line ? `<i>${esc(line)}</i>` : ''}</span>`,
      `${name}${line ? ` : ${line}` : ''}`
    );
    return { el, ms: Math.max(800, FX_PACE.status), place: placer(anchor, { fy: anchor ? 0.5 : 0.25 }) };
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

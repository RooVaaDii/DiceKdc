// Animations de jeu : combinaisons mises de côté, encaissement (panneaux de gain peints, 5 paliers),
// rien ne marque, tirage d'un pouvoir rare. Calque #fx : ne bloque jamais les touches, se retire seul.
// Jamais en même temps qu'une note de pouvoir (notify.js) : l'animation attend que les notes du coup
// soient parties (runAfterNotes), et une note plus récente coupe une animation plus ancienne.
import * as A from './art.js';
import { dieHtml } from './dice2d.js';
import { stylesFor } from './dice-styles.js';
import { GAINS, spriteUrl, SPRITES } from './sprites.js';
import { fmtPoints, NBSP } from './power-events.js';
import { runAfterNotes, linkFx, fxStarted, fxEnded, cancelPendingFx } from './notify.js';

const $ = (id) => document.getElementById(id);
const fmt = fmtPoints;
/** Textes reçus d'app.js (core.fmt donne U+202F, absente des polices) : un seul séparateur, U+00A0. */
const nb = (s) => String(s ?? '').replace(/\u202f/g, NBSP);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rnd = (a, b) => a + Math.random() * (b - a);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let timer = 0;

/** Efface l'animation à l'écran (sans toucher à celle qui attend la fin des notes). */
function stop() {
  clearTimeout(timer);
  const fx = $('fx');
  if (fx) {
    fx.innerHTML = '';
    fx.className = '';
  }
  fxEnded();
}
linkFx(stop);

/** Efface tout : l'animation à l'écran et celle qui attendait (retour en arrière, changement d'écran). */
export function clearFx() {
  cancelPendingFx();
  stop();
}

/** Élément qui tremble : la scène (#stage) si elle existe, sinon #app. */
const shaker = () => $('stage') || $('app');

function play(html, cls, ms, shake = 0) {
  runAfterNotes(() => playNow(html, cls, ms, shake));
}

function playNow(html, cls, ms, shake) {
  stop();
  const fx = $('fx');
  if (!fx) return;
  const dur = reduced() ? Math.min(ms, 1400) : ms;
  fx.style.setProperty('--ms', `${dur}ms`);
  fx.className = `show ${cls}`;
  fx.innerHTML = html;
  fxStarted();
  fitTexts(fx);
  const el = shaker();
  if (shake && el && !reduced()) {
    el.classList.remove('shake-1', 'shake-2', 'shake-3');
    void el.offsetWidth; // relance l'animation
    el.classList.add(`shake-${shake}`);
    setTimeout(() => el.classList.remove(`shake-${shake}`), 1200);
  }
  timer = setTimeout(stop, dur);
}

/**
 * Rien ne déborde : chaque texte sur une ligne (banderole, chiffre du cartouche) rétrécit par paliers
 * jusqu'à tenir dans sa boîte. Les chiffres du cartouche et les banderoles ne passent jamais à la ligne.
 */
function shrinkToFit(el, min = 0.6) {
  el.style.fontSize = '';
  const base = parseFloat(getComputedStyle(el).fontSize) || 16;
  for (let k = 0.96; k >= min && el.scrollWidth > el.clientWidth + 0.5; k -= 0.04) el.style.fontSize = `${(base * k).toFixed(2)}px`;
}
function fitTexts(root) {
  root.querySelectorAll('.fx-banner > span, .fx-plate .fx-amount > span').forEach((s) => shrinkToFit(s.parentElement));
}
// les polices arrivent après le premier encaissement : on réajuste l'animation à l'écran
document.fonts?.ready?.then(() => {
  const fx = $('fx');
  if (fx?.classList.contains('show')) fitTexts(fx);
});

/** Banderole de parchemin (ribbon-parchment, 3 tranches) : titres des animations. */
const banner = (text, cls = '') => `<span class="fx-banner ${cls}"><span>${text}</span></span>`;

/* ---------------------------------------------------------------- */
/* Combinaisons (à la relance)                                       */
/* ---------------------------------------------------------------- */

/** Classe une mise de côté : single, double (deux brelans), triple, quad, epic (5-6), straight, full (suite 1-6). */
export function comboKind(combos) {
  const labels = combos.map((c) => c.label);
  if (labels.some((l) => l === 'Suite 1 à 6')) return 'full';
  if (labels.some((l) => l.startsWith('Suite'))) return 'straight';
  const kinds = combos.filter((c) => c.dice.length >= 3 && c.dice.every((d) => d === c.dice[0]));
  const top = Math.max(0, ...kinds.map((c) => c.dice.length));
  if (top >= 5) return 'epic';
  if (top === 4) return 'quad';
  if (kinds.length >= 2) return 'double';
  if (top === 3) return 'triple';
  return 'single';
}

const COMBO_TITLES = { double: 'Double brelan !', full: 'Grande suite !' };

/** Médaillon de chaque combinaison : emblème et fond. */
const COMBO_MEDALS = {
  double: ['epees', 'quart'],
  triple: ['epees', 'quart'],
  quad: ['heaume', 'azur'],
  epic: ['couronne', 'gueules'],
  straight: ['roue', 'azur'],
  full: ['roue', 'gueules'],
};

/**
 * Animation de la mise de côté. ev : { dice, colors?, combos, points, tags, type: 'keep' | 'hot' }.
 * styles : matière par couleur (stylesFor(game, ev.player)) ; à défaut, correspondance classique.
 */
export function comboFx(ev, playerName, styles) {
  if (!ev?.dice?.length) return;
  const kind = comboKind(ev.combos || []);
  const hot = ev.type === 'hot';
  const best = (ev.combos || []).slice().sort((a, b) => b.points - a.points)[0];
  const title = hot ? 'Main chaude !' : COMBO_TITLES[kind] || (best ? `${best.label} !` : '');
  const byColor = Array.isArray(styles) ? styles : stylesFor(null);
  const dice = ev.dice
    .map((v, i) => {
      const c = ev.colors?.[i];
      const style = Number.isInteger(c) ? byColor[c] ?? 'bone' : 'bone';
      return `<span class="fx-die" style="--i:${i};--n:${ev.dice.length};--rot:${rnd(-14, 14).toFixed(0)}deg">${dieHtml(v, style)}</span>`;
    })
    .join('');
  const [emblem, ground] = hot ? ['calice', 'gueules'] : COMBO_MEDALS[kind] ?? [];
  let extra = '';
  if (kind === 'single') extra = sparks(8, 'spark');
  if (kind === 'triple' || kind === 'double') extra = `${sparks(10, 'spark')}${dust(10)}`;
  if (kind === 'quad') extra = `<i class="fx-ring"></i>${sparks(14, 'spark')}${dust(12)}`;
  if (kind === 'epic') extra = `<i class="fx-ring"></i><i class="fx-ring r2"></i>${sparks(20, 'spark gold big')}${dust(16)}`;
  if (kind === 'straight' || kind === 'full') extra = `<i class="fx-trail"></i>${kind === 'full' ? sparks(22, 'spark gold big') : sparks(12, 'spark')}`;
  const flames = hot || kind === 'epic' ? `<div class="fx-flames">${A.flames()}${A.flames()}${A.flames()}</div>` : '';
  const ms = { single: 1300, double: 1900, triple: 1800, quad: 2100, epic: 2500, straight: 2000, full: 2500 }[kind] + (hot ? 300 : 0);
  const shake = kind === 'epic' || kind === 'full' ? 2 : kind === 'quad' ? 1 : 0;
  play(
    `<div class="fx-combo k-${kind} ${hot ? 'is-hot' : ''} ${emblem ? 'has-medal' : ''}">
      <i class="fx-veil"></i>
      ${emblem ? `<i class="fx-rays"></i><div class="fx-medal">${flames}${A.medal(emblem, '', ground)}</div>` : ''}
      ${extra}
      <div class="fx-dice">${dice}</div>
      ${banner(esc(title))}
      <p class="fx-pts">+${fmt(ev.points)}${hot ? '<span class="fx-pts-sub">relancez tout</span>' : ''}</p>
      ${playerName ? `<p class="fx-who">${esc(playerName)}</p>` : ''}
    </div>`,
    'combo',
    ms,
    shake
  );
}

/** Rien ne marque : l'épée se brise. */
export function farkleFx({ name, points }) {
  play(
    `<div class="fx-farkle">
      <i class="fx-veil dark"></i>
      <div class="fx-medal">${A.medal('brisee', '', 'sable')}</div>
      ${dust(12)}
      ${banner('Rien ne marque !', 'sable')}
      <p class="fx-pts">${points ? `${esc(name)} perd ${fmt(points)} points` : `${esc(name)} passe son tour`}</p>
    </div>`,
    'farkle',
    2300,
    1
  );
}

function sparks(n, cls) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3);
    const d = rnd(70, 150);
    s += `<i class="${cls}" style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d * 0.7).toFixed(0)}px;--d:${rnd(0, 0.35).toFixed(2)}s"></i>`;
  }
  return s;
}

function dust(n) {
  let s = '';
  for (let i = 0; i < n; i++) {
    s += `<i class="dust" style="--x:${rnd(-170, 170).toFixed(0)}px;--y:${rnd(-30, 25).toFixed(0)}px;--s:${rnd(0.6, 1.5).toFixed(2)};--d:${rnd(0.25, 0.55).toFixed(2)}s"></i>`;
  }
  return s;
}

/* ---------------------------------------------------------------- */
/* Encaissement : panneau de gain peint, un par palier               */
/* ---------------------------------------------------------------- */

export const BANK_TIERS = [
  { min: 0, title: 'Encaissé !', coins: 0, ms: 1900, shake: 0 },
  { min: 300, title: 'Belle prise !', coins: 10, ms: 2300, shake: 0 },
  { min: 750, title: 'Beau butin !', coins: 20, ms: 2700, shake: 1 },
  { min: 1500, title: 'Un trésor !', coins: 34, ms: 3200, shake: 2 },
  { min: 3000, title: 'Légendaire !', coins: 52, ms: 3800, shake: 3 },
];

export function bankTier(points) {
  let t = 0;
  BANK_TIERS.forEach((tier, i) => points >= tier.min && (t = i));
  return t;
}

/** Géométrie du cartouche du panneau t (en % du sprite) et corps du chiffre (en fraction de la largeur). */
export function gainPlate(t) {
  const g = GAINS[Math.max(0, Math.min(GAINS.length - 1, t))];
  const s = SPRITES[g.sprite];
  const [x, y, w, h] = g.label;
  const pct = (v, ref) => `${((v / ref) * 100).toFixed(2)}%`;
  return {
    src: spriteUrl(g.sprite),
    w: s.w,
    h: s.h,
    style: `--lx:${pct(x, s.w)};--ly:${pct(y, s.h)};--lw:${pct(w, s.w)};--lh:${pct(h, s.h)};--fsr:${((g.fsH * 0.7) / s.w).toFixed(4)};--gink:${g.ink}`,
  };
}

/**
 * @param {{points:number}} ev
 * @param {{name:string, total:number, reached?:string|null, note?:string|null}} info
 *   reached : HTML déjà échappé (nom du joueur, objectif).
 */
export function bankFx(ev, { name, total, reached, note = null }) {
  const t = bankTier(ev.points);
  const tier = BANK_TIERS[t];
  const plate = gainPlate(t);
  const n = reduced() ? 0 : tier.coins;
  let coins = '';
  for (let i = 0; i < n; i++) {
    const x = rnd(-1, 1) * (120 + t * 40);
    const y = -rnd(70, 150 + t * 45);
    coins += `<i class="coin" style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;--r:${rnd(-540, 540).toFixed(0)}deg;--s:${rnd(0.7, 1.2).toFixed(2)};--d:${rnd(0.15, 0.35 + t * 0.1).toFixed(2)}s;--t:${rnd(1.1, 1.7).toFixed(2)}s"></i>`;
  }
  const fireworks = t >= 4 ? sparks(22, 'spark gold big') + sparks(12, 'spark red big') : t >= 3 ? sparks(14, 'spark gold big') : '';
  play(
    `<div class="fx-bank tier-${t}">
      ${t >= 3 ? '<i class="fx-rays"></i>' : ''}
      ${t >= 4 ? '<i class="fx-flash"></i>' : ''}
      <i class="fx-veil"></i>
      ${fireworks}
      <div class="fx-gain">
        <p class="fx-title">${esc(tier.title)}</p>
        <div class="fx-plate" style="${plate.style}">
          <img class="fx-plate-img" src="${plate.src}" width="${plate.w}" height="${plate.h}" alt="" draggable="false">
          <span class="fx-amount"><span>+${fmt(ev.points)}</span></span>
        </div>
        <p class="fx-sub">${esc(name)} porte son total à ${fmt(total)}</p>
        ${note ? `<p class="fx-note">${esc(nb(note))}</p>` : ''}
        ${reached ? `<p class="fx-reached">${nb(reached)}</p>` : ''}
      </div>
      <div class="fx-coins">${coins}</div>
    </div>`,
    'bank',
    tier.ms + (reached ? 900 : 0),
    tier.shake
  );
}

/** Précharge les panneaux de gain (le premier encaissement ne doit pas attendre l'image). */
export function preloadGains() {
  for (const g of GAINS) {
    const im = new Image();
    im.decoding = 'async';
    im.src = spriteUrl(g.sprite);
  }
}

/* ---------------------------------------------------------------- */
/* Tirage d'un pouvoir rare ou légendaire                            */
/* ---------------------------------------------------------------- */

export function drawFx({ name, rarity, label, icon }) {
  const legend = rarity === 'legend';
  clearBursts(false);
  play(
    `<div class="fx-draw d-${rarity}">
      <i class="fx-rays"></i>
      ${legend ? '<i class="fx-flash"></i>' + sparks(26, 'spark gold big') + sparks(14, 'spark red big') : sparks(14, 'spark')}
      <div class="fx-card">
        <span class="fx-pw-ring">${icon}</span>
        ${banner(legend ? 'Légendaire !' : 'Pouvoir rare !')}
        <p class="fx-name">${esc(name)}</p>
        <p class="fx-sub">${esc(label)}</p>
      </div>
    </div>`,
    'draw',
    legend ? 2000 : 1400,
    legend ? 2 : 0
  );
}

/* Gerbe d'étincelles sur une carte de tirage (calque à part : plusieurs peuvent se suivre). */
let $burst = null;
const BURST = {
  commun: { n: 7, cls: 'spark brown', ring: false },
  peu: { n: 12, cls: 'spark green', ring: true },
  rare: { n: 18, cls: 'spark blue big', ring: true },
  legend: { n: 26, cls: 'spark gold big', ring: true },
};

export function burstAt(el, rarity) {
  if (reduced()) return;
  if (!$burst) {
    $burst = document.createElement('div');
    $burst.id = 'fx-burst';
    $burst.setAttribute('aria-hidden', 'true');
  }
  if (!$burst.isConnected) document.body.append($burst);
  const r = el.getBoundingClientRect();
  const b = BURST[rarity] ?? BURST.commun;
  const wrap = document.createElement('div');
  wrap.className = `burst b-${rarity}`;
  wrap.style.left = `${r.left + r.width / 2}px`;
  wrap.style.top = `${r.top + r.height / 2}px`;
  const reach = Math.min(1.4, Math.max(0.6, r.width / 220));
  wrap.style.setProperty('--reach', reach.toFixed(2));
  wrap.innerHTML = `${b.ring ? '<i class="b-ring"></i>' : ''}${sparks(b.n, b.cls)}${rarity === 'legend' ? sparks(14, 'spark red big') : ''}`;
  $burst.append(wrap);
  setTimeout(() => wrap.remove(), 1500);
}

export function clearBursts(all = true) {
  if (all && $burst) $burst.innerHTML = '';
}

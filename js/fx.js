// Animations de jeu : combinaisons mises de côté, et encaissement (de plus en plus fastueux).
// Calque #fx : ne bloque jamais les touches, se retire tout seul (ou d'un toucher).
import * as A from './art.js';

const $fx = document.getElementById('fx');
const $app = document.getElementById('app');
const fmt = (n) => n.toLocaleString('fr-FR').replace(/ | /g, ' ');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rnd = (a, b) => a + Math.random() * (b - a);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let timer = 0;

export function clearFx() {
  clearTimeout(timer);
  $fx.innerHTML = '';
  $fx.className = '';
}

function play(html, cls, ms, shake = 0) {
  clearFx();
  const dur = reduced() ? Math.min(ms, 1400) : ms;
  $fx.style.setProperty('--ms', `${dur}ms`);
  $fx.className = `show ${cls}`;
  $fx.innerHTML = html;
  if (shake && !reduced()) {
    $app.classList.remove('shake-1', 'shake-2', 'shake-3');
    void $app.offsetWidth; // relance l'animation
    $app.classList.add(`shake-${shake}`);
    setTimeout(() => $app.classList.remove(`shake-${shake}`), 700);
  }
  timer = setTimeout(clearFx, dur);
}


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

const COMBO_TITLES = {
  single: null,
  double: 'Double brelan !',
  triple: null,
  quad: null,
  epic: null,
  straight: null,
  full: 'Grande suite !',
};

/** Médaillon de chaque combinaison : emblème et fond. */
const COMBO_MEDALS = {
  double: ['epees', 'quart'],
  triple: ['epees', 'quart'],
  quad: ['heaume', 'azur'],
  epic: ['couronne', 'gueules'],
  straight: ['roue', 'azur'],
  full: ['roue', 'gueules'],
};

/** Animation de la mise de côté. ev : { dice, combos, points, type: 'keep' | 'hot' }. */
export function comboFx(ev, playerName) {
  if (!ev?.dice?.length) return;
  const kind = comboKind(ev.combos || []);
  const hot = ev.type === 'hot';
  const best = (ev.combos || []).slice().sort((a, b) => b.points - a.points)[0];
  const title = hot ? 'Main chaude !' : COMBO_TITLES[kind] || (best ? `${best.label} !` : '');
  const dice = ev.dice
    .map((v, i) => `<span class="fx-die" style="--i:${i};--n:${ev.dice.length};--rot:${rnd(-14, 14).toFixed(0)}deg">${ev.colors ? A.die(v, '', A.DIE_STYLES[ev.colors[i]]) : A.die(v)}</span>`)
    .join('');
  const [emblem, ground] = hot ? ['calice', 'gueules'] : COMBO_MEDALS[kind] ?? [];
  let extra = '';
  if (kind === 'single') extra = sparks(8, 'spark');
  if (kind === 'triple' || kind === 'double') extra = `${sparks(10, 'spark')}${dust(10)}`;
  if (kind === 'quad') extra = `<i class="fx-ring"></i>${sparks(14, 'spark')}${dust(12)}`;
  if (kind === 'epic') extra = `<i class="fx-ring"></i><i class="fx-ring r2"></i>${sparks(20, 'spark gold big')}${dust(16)}`;
  if (kind === 'straight' || kind === 'full') extra = `<i class="fx-trail"></i>${kind === 'full' ? sparks(22, 'spark gold big') : sparks(12, 'spark')}`;
  const flames = hot || kind === 'epic' ? `<div class="fx-flames">${A.flames()}${A.flames()}${A.flames()}${A.flames()}</div>` : '';
  const ms = { single: 1300, double: 1900, triple: 1800, quad: 2100, epic: 2500, straight: 2000, full: 2500 }[kind] + (hot ? 300 : 0);
  const shake = kind === 'epic' || kind === 'full' ? 2 : kind === 'quad' ? 1 : 0;
  play(
    `<div class="fx-combo k-${kind} ${hot ? 'is-hot' : ''} ${emblem ? 'has-medal' : ''}">
      <i class="fx-veil"></i>
      ${emblem ? `<i class="fx-rays"></i><div class="fx-medal">${flames}${A.medal(emblem, '', ground)}</div>` : ''}
      ${extra}
      <div class="fx-dice">${dice}</div>
      ${A.ribbon(esc(title), 'fx-ribbon')}
      <p class="fx-pts">+${fmt(ev.points)}${hot ? ' · relancez tout' : ''}</p>
      ${ev.tags?.length ? `<p class="fx-tags">✦ ${ev.tags.map(esc).join(' · ')}</p>` : ''}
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
      ${A.ribbon('Rien ne marque !', 'fx-ribbon sable')}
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
/* Encaissement                                                      */
/* ---------------------------------------------------------------- */

export const BANK_TIERS = [
  { min: 0, title: 'Encaissé !', coins: 8, ms: 1800, shake: 0, medal: ['calice', 'azur'] },
  { min: 300, title: 'Belle prise !', coins: 18, ms: 2200, shake: 0, medal: ['tour', 'quart'] },
  { min: 750, title: 'Beau butin !', coins: 30, ms: 2600, shake: 1, medal: ['heaume', 'gueules'] },
  { min: 1500, title: 'Un trésor !', coins: 46, ms: 3100, shake: 2, medal: ['couronne', 'azur'] },
  { min: 3000, title: 'Légendaire !', coins: 70, ms: 3700, shake: 3, medal: ['couronne', 'gueules'] },
];

export function bankTier(points) {
  let t = 0;
  BANK_TIERS.forEach((tier, i) => points >= tier.min && (t = i));
  return t;
}

/**
 * @param {{points:number}} ev
 * @param {{name:string, total:number, reached?:string|null, note?:string|null}} info
 */
export function bankFx(ev, { name, total, reached, note = null }) {
  const t = bankTier(ev.points);
  const tier = BANK_TIERS[t];
  const n = reduced() ? Math.min(10, tier.coins) : tier.coins;
  let coins = '';
  for (let i = 0; i < n; i++) {
    const x = rnd(-1, 1) * (120 + t * 40);
    const y = -rnd(80, 180 + t * 50);
    coins += `<i class="coin" style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;--r:${rnd(-540, 540).toFixed(0)}deg;--s:${rnd(0.7, 1.25).toFixed(2)};--d:${rnd(0, 0.25 + t * 0.12).toFixed(2)}s;--t:${rnd(1.1, 1.7).toFixed(2)}s"></i>`;
  }
  const fireworks = t >= 4 ? sparks(24, 'spark gold big') + sparks(16, 'spark red big') : t >= 3 ? sparks(16, 'spark gold big') : '';
  play(
    `<div class="fx-bank tier-${t}">
      ${t >= 2 ? '<i class="fx-rays"></i>' : ''}
      ${t >= 4 ? '<i class="fx-flash"></i>' : ''}
      ${fireworks}
      <i class="fx-veil"></i>
      <div class="fx-card">
        <div class="fx-medal">${t >= 4 ? `<span class="fx-swords">${A.swords()}</span>` : ''}${A.medal(tier.medal[0], '', tier.medal[1])}</div>
        ${A.ribbon(tier.title, 'fx-ribbon')}
        <p class="fx-amount">+${fmt(ev.points)}</p>
        <p class="fx-sub">${esc(name)} · total ${fmt(total)}</p>
        ${note ? `<p class="fx-note">${esc(note)}</p>` : ''}
        ${reached ? `<p class="fx-reached">${reached}</p>` : ''}
      </div>
      <div class="fx-coins">${coins}</div>
    </div>`,
    'bank',
    tier.ms + (reached ? 900 : 0),
    tier.shake
  );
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
        ${icon}
        <p class="fx-title">${legend ? 'Légendaire !' : 'Pouvoir rare !'}</p>
        <p class="fx-amount">${esc(name)}</p>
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
  const b = BURST[rarity];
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

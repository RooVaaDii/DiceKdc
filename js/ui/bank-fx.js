// Encaissement : un médaillon illustré par palier, posé sur le tapis (sinon au centre de l'écran),
// jamais bloquant (pointer-events: none), puis effacé tout seul.
//
//   BANK_TIERS            paliers : seuil de points, titre, durée (5 illustrations « Belle bourse ! »)
//   bankTier(points)      indice du palier (0–4)
//   bankFx({ points, name, total, sub })   joue l'animation (texte brut, échappé ici)
//   farkleFx({ points, name })   « Rien ne marque » : le capybara en larmes, les points perdus
//   bankBusyUntil()       instant (ms) où l'animation en cours se termine (les bots attendent)
//   clearBankFx()         l'efface tout de suite
//
// Illustrations : img/bank/ (paliers 0 à 4) (tools/art/bank.py), farkle.webp (tools/art/farkle.py). Styles : css/app.css (.bank-fx).


export const BANK_TIERS = [
  { min: 0, title: 'Quelques écus', ms: 1900, coins: 0 },
  { min: 200, title: 'Bourse rondelette', ms: 2100, coins: 6 },
  { min: 400, title: 'Bourse bien garnie', ms: 2400, coins: 10 },
  { min: 600, title: 'Trésor de taverne !', ms: 2800, coins: 16 },
  { min: 800, title: 'Légendaire !', ms: 3400, coins: 26 },
];
/**
 * Ruban de chaque illustration (texte d'origine effacé par tools/art/bank.py, qui imprime ces mesures) :
 * taille de l'image, étendue du texte x0–x1, ligne médiane y = a·x² + b·x + c, hauteur des lettres, couleur.
 */
const RIBBON = [
  { w: 326, h: 483, x0: 61, x1: 274, f: [0.001178, -0.387768, 359.700492], fs: 36.6, ink: '#3b1a12' },
  { w: 328, h: 497, x0: 57, x1: 276, f: [0.001224, -0.400778, 373.316432], fs: 36, ink: '#3b1a12' },
  { w: 346, h: 503, x0: 70, x1: 292, f: [0.001319, -0.47033, 407.673803], fs: 36, ink: '#3b1a12' },
  { w: 396, h: 520, x0: 85, x1: 326, f: [0.001105, -0.442161, 431.353933], fs: 38.7, ink: '#4a2408' },
  // ruban rouge : la mesure automatique déborde sur la cape ; courbe reprise à la main sur le texte d'origine
  { w: 495, h: 520, x0: 92, x1: 420, f: [0.0011, -0.4818, 463.9], fs: 44, ink: '#fff1d0' },
];
const r1 = (n) => Math.round(n * 10) / 10;

/** Titre du palier écrit le long du ruban : courbe de Bézier quadratique qui suit la ligne médiane mesurée du ruban,
 *  abaissée d'un tiers de hauteur (ligne de base) ; les lettres tournent avec la courbe (textPath) et le titre est
 *  centré, à peine aéré. */
function ribbonSvg(t, title) {
  const R = RIBBON[t];
  const [a, b, c] = R.f;
  const y = (x) => a * x * x + b * x + c;
  const pad = (R.x1 - R.x0) * 0.08;
  const x0 = R.x0 - pad;
  const x1 = R.x1 + pad;
  const xm = (x0 + x1) / 2;
  const slope = 2 * a * x0 + b;
  const dy = R.fs * 0.34;
  const d = `M${r1(x0)} ${r1(y(x0) + dy)}Q${r1(xm)} ${r1(y(x0) + slope * (xm - x0) + dy)} ${r1(x1)} ${r1(y(x1) + dy)}`;
  return `<svg class="bf-ribbon" viewBox="0 0 ${R.w} ${R.h}" aria-hidden="true"><path id="bf-rb-${t}" d="${d}" fill="none"/>
    <text class="bf-title" fill="${R.ink}" font-size="${R.fs}" data-max="${r1(R.x1 - R.x0 + pad)}"><textPath href="#bf-rb-${t}" startOffset="50%" text-anchor="middle">${esc(title)}</textPath></text></svg>`;
}

/** Pièces lancées depuis le médaillon (palier 1 et plus). */
function coinsHtml(n) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const ang = -Math.PI / 2 + rnd(-1.25, 1.25);
    const dist = rnd(90, 170) * (n > 15 ? 1.25 : 1);
    out += `<i class="bf-coin" style="--x:${Math.round(Math.cos(ang) * dist)}px;--y:${Math.round(Math.sin(ang) * dist)}px;--r:${Math.round(rnd(-540, 540))}deg;--d:${Math.round(180 + rnd(0, 260))}ms;--s:${rnd(0.7, 1.15).toFixed(2)}"></i>`;
  }
  return `<div class="bf-coins">${out}</div>`;
}

/** Étincelles autour de l'illustration (paliers 2 et plus). */
function sparksHtml(n) {
  let out = '';
  for (let k = 0; k < n; k++) out += `<i class="bf-spark" style="left:${rnd(4, 96).toFixed(1)}%;top:${rnd(4, 80).toFixed(1)}%;--d:${Math.round(rnd(200, 1600))}ms;--s:${rnd(0.6, 1.3).toFixed(2)}"></i>`;
  return out;
}
const ART = [
  new URL('../../img/bank/tier-0.webp', import.meta.url).href,
  new URL('../../img/bank/tier-1.webp', import.meta.url).href,
  new URL('../../img/bank/tier-2.webp', import.meta.url).href,
  new URL('../../img/bank/tier-3.webp', import.meta.url).href,
  new URL('../../img/bank/tier-4.webp', import.meta.url).href,
];
const artUrl = (t) => ART[t];
const FARKLE_ART = new URL('../../img/bank/farkle.webp', import.meta.url).href;
/** À préparer dès la partie (js/app.js) : une bannière ne dure que 2 à 3 s. */
export const BANK_ART = [ART[0], ART[1], FARKLE_ART, ART[2], ART[3], ART[4]];

export function bankTier(points) {
  let t = 0;
  BANK_TIERS.forEach((tier, i) => points >= tier.min && (t = i));
  return t;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, ' ');
const reduced = () => matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);

let el = null;
let timer = 0;
let until = 0;

export const bankBusyUntil = () => until;

export function clearBankFx() {
  clearTimeout(timer);
  el?.remove();
  el = null;
  until = 0;
}

/** Le tapis s'il est affiché, sinon tout l'écran. */
function frame() {
  const a = document.querySelector('#app [data-toast-anchor]');
  const r = a && a.getClientRects().length ? a.getBoundingClientRect() : null;
  return r && r.width > 0 ? `top:${Math.round(r.top)}px;left:${Math.round(r.left)}px;width:${Math.round(r.width)}px;height:${Math.round(r.height)}px` : 'inset:0';
}

function countUp(node, to, ms) {
  if (!node || reduced()) return;
  const t0 = performance.now();
  const step = (now) => {
    if (!node.isConnected) return;
    const k = Math.min(1, (now - t0) / ms);
    node.textContent = `+${fmt(to * (1 - (1 - k) ** 3))}`;
    if (k < 1) requestAnimationFrame(step);
  };
  node.textContent = '+0';
  requestAnimationFrame(step);
}

/** Titre un peu aéré vers la largeur du ruban (8 % au plus, pour ne pas espacer les lettres) ; plus long, resserré. */
function fitTitle(root) {
  const tx = root.querySelector('.bf-title');
  const tp = tx?.querySelector('textPath');
  if (!tp || !tx.getComputedTextLength) return;
  try {
    const max = Number(tx.dataset.max);
    const len = tx.getComputedTextLength();
    tp.setAttribute('textLength', String(Math.round(len > max ? max : Math.min(Math.max(len, max * 0.9), len * 1.08))));
    if (len > max) tp.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  } catch {}
}

export function bankFx({ points, name = '', total = null, sub = '' }) {
  clearBankFx();
  const t = bankTier(points);
  const tier = BANK_TIERS[t];
  const ms = tier.ms + (sub ? 800 : 0);
  const line = total == null ? esc(name) : `${esc(name)} porte son total à ${fmt(total)}`;
  el = document.createElement('div');
  el.className = `bank-fx tier-${t}`;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText = `${frame()};--ms:${ms}ms`;
  el.innerHTML = `<div class="bf-card">
      ${t >= 3 ? '<div class="bf-burst" aria-hidden="true"><i class="bf-rays"></i><i class="bf-rays bf-rays2"></i></div>' : ''}
      <div class="bf-pic"><img class="bf-art" src="${artUrl(t)}" alt="" width="${RIBBON[t].w}" height="${RIBBON[t].h}" decoding="sync" fetchpriority="high" draggable="false">${ribbonSvg(t, tier.title)}${t >= 2 ? sparksHtml(4 + t * 3) : ''}</div>
      ${tier.coins && !reduced() ? coinsHtml(tier.coins) : ''}
      <div class="bf-plaque">
        <p class="bf-amount num">+${fmt(points)}</p>
        <p class="bf-sub">${line}</p>
        ${sub ? `<p class="bf-reached">${esc(sub)}</p>` : ''}
      </div>
    </div>`;
  el.setAttribute('aria-label', `${tier.title} +${fmt(points)}`);
  document.body.append(el);
  fitTitle(el);
  countUp(el.querySelector('.bf-amount'), points, 500 + t * 80);
  until = Date.now() + ms;
  const mine = el;
  timer = setTimeout(() => {
    if (el !== mine) return;
    el.classList.add('is-out');
    timer = setTimeout(() => el === mine && clearBankFx(), 260);
  }, ms);
}

/** « Rien ne marque » : même médaillon, illustration du capybara qui pleure, points du tour perdus. */
export function farkleFx({ points = 0, name = '' }) {
  clearBankFx();
  const ms = 2000;
  el = document.createElement('div');
  el.className = 'bank-fx is-farkle';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText = `${frame()};--ms:${ms}ms`;
  el.innerHTML = `<div class="bf-card">
      <div class="bf-pic"><img class="bf-art" src="${FARKLE_ART}" alt="" width="560" height="478" decoding="sync" fetchpriority="high" draggable="false"></div>
      <div class="bf-plaque">
        <p class="bf-amount">Rien ne marque</p>
        <p class="bf-sub">${points ? `${esc(name)} perd ${fmt(points)}` : `${esc(name)} passe son tour`}</p>
      </div>
    </div>`;
  document.body.append(el);
  until = Date.now() + ms;
  const mine = el;
  timer = setTimeout(() => {
    if (el !== mine) return;
    el.classList.add('is-out');
    timer = setTimeout(() => el === mine && clearBankFx(), 260);
  }, ms);
}

// Encaissement : un médaillon illustré par palier, posé sur le tapis (sinon au centre de l'écran),
// jamais bloquant (pointer-events: none), puis effacé tout seul.
//
//   BANK_TIERS            paliers : seuil de points, titre, durée (5 illustrations « Belle bourse ! »)
//   bankTier(points)      indice du palier (0–4)
//   bankFx({ points, name, total, sub })   joue l'animation (texte brut, échappé ici)
//   bankBusyUntil()       instant (ms) où l'animation en cours se termine (les bots attendent)
//   clearBankFx()         l'efface tout de suite
//
// Illustrations : img/bank/ (paliers 0 à 4) (tools/art/bank.py). Styles : css/app.css (.bank-fx).


export const BANK_TIERS = [
  { min: 0, title: 'Belle bourse !', ms: 1800 },
  { min: 200, title: 'Belle bourse !', ms: 2000 },
  { min: 400, title: 'Belle bourse !', ms: 2200 },
  { min: 600, title: 'Belle bourse !', ms: 2500 },
  { min: 800, title: 'Belle bourse !', ms: 2900 },
];
const ART = [
  new URL('../../img/bank/tier-0.webp', import.meta.url).href,
  new URL('../../img/bank/tier-1.webp', import.meta.url).href,
  new URL('../../img/bank/tier-2.webp', import.meta.url).href,
  new URL('../../img/bank/tier-3.webp', import.meta.url).href,
  new URL('../../img/bank/tier-4.webp', import.meta.url).href,
];
const artUrl = (t) => ART[t];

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
      <img class="bf-art" src="${artUrl(t)}" alt="${esc(tier.title)}" draggable="false">
      <div class="bf-plaque">
        <p class="bf-amount num">+${fmt(points)}</p>
        <p class="bf-sub">${line}</p>
        ${sub ? `<p class="bf-reached">${esc(sub)}</p>` : ''}
      </div>
    </div>`;
  document.body.append(el);
  countUp(el.querySelector('.bf-amount'), points, 500 + t * 80);
  until = Date.now() + ms;
  const mine = el;
  timer = setTimeout(() => {
    if (el !== mine) return;
    el.classList.add('is-out');
    timer = setTimeout(() => el === mine && clearBankFx(), 260);
  }, ms);
}

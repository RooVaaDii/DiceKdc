// Encaissement : un médaillon illustré par palier, posé sur le tapis (sinon au centre de l'écran),
// jamais bloquant (pointer-events: none), puis effacé tout seul.
//
//   BANK_TIERS            paliers : seuil de points, titre, pièces lancées, durée
//   bankTier(points)      indice du palier (0–6)
//   bankFx({ points, name, total, sub })   joue l'animation (texte brut, échappé ici)
//   bankBusyUntil()       instant (ms) où l'animation en cours se termine (les bots attendent)
//   clearBankFx()         l'efface tout de suite
//
// Illustrations : js/ui/bank-art.js. Styles : css/app.css (.bank-fx).

import { bankArt } from './bank-art.js';

export const BANK_TIERS = [
  { min: 0, title: 'Quelques piécettes', coins: 0, ms: 1600 },
  { min: 250, title: 'Petite bourse', coins: 6, ms: 1800 },
  { min: 500, title: 'Belle bourse', coins: 10, ms: 2000 },
  { min: 750, title: 'Grosse bourse', coins: 16, ms: 2200 },
  { min: 1000, title: 'Beau butin !', coins: 22, ms: 2500 },
  { min: 1500, title: 'Un trésor !', coins: 30, ms: 2800 },
  { min: 3000, title: 'Légendaire !', coins: 42, ms: 3200 },
];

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
  let coins = '';
  if (!reduced()) {
    for (let i = 0; i < tier.coins; i++) {
      const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05);
      const d = rnd(70, 110 + t * 18);
      coins += `<i class="bf-coin" style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;--r:${rnd(-420, 420).toFixed(0)}deg;--d:${rnd(0.1, 0.45).toFixed(2)}s;--s:${rnd(0.7, 1.15).toFixed(2)}"></i>`;
    }
  }
  const line = total == null ? esc(name) : `${esc(name)} porte son total à ${fmt(total)}`;
  el = document.createElement('div');
  el.className = `bank-fx tier-${t}`;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.style.cssText = `${frame()};--ms:${ms}ms`;
  el.innerHTML = `<div class="bf-card">
      <div class="bf-art">${bankArt(t)}<span class="bf-coins" aria-hidden="true">${coins}</span></div>
      <p class="bf-title">${esc(tier.title)}</p>
      <p class="bf-amount num">+${fmt(points)}</p>
      <p class="bf-sub">${line}</p>
      ${sub ? `<p class="bf-reached">${esc(sub)}</p>` : ''}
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

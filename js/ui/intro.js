// Annonce de début de partie (maquette « La partie commence ! ») : cadre fin rouille, bannière à la fleur de lys
// sur sa barre, trompettes croisées à fanions, adversaires (têtes) devant la bannière, ruban, château au loin.
// Tout est dessiné ici en SVG (pas d'image) et chaque pièce entre à son tour (css/app.css : .intro).
// ≈ 3 s ; un toucher l'abrège.
//
//   playIntro(game)    joue l'annonce (partie non campagne, 2 joueurs ou plus)
//   introBusyUntil()   fin de l'annonce (ms) : les bots attendent

import { headHtml, defaultHead } from '../heads.js';
import { tidy } from '../game.js';
import { LYS } from './art.js';

const MS = 2400;
const INK = '#3b1a12';
const RUST = '#a8341f';
const CREAM = '#fcf6ec';
const GOLD = '#e3a43b';
const GOLD_D = '#b87422';
const TAN = '#e8d2ae';
const HAZE = '#cdb293';

let el = null;
let timer = 0;
let until = 0;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduced = () => matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const lys = (x, y, s, c) => `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="0 0 100 100"><path d="${LYS}" fill="${c}"/></svg>`;

const lysIcon = (cls) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${LYS}" fill="${RUST}"/></svg>`;

export const introBusyUntil = () => until;

/** Trompette couchée, pavillon à gauche (x = 0), embouchure à x = 132 ; un fanion pend sous le tube. */
const trumpet = `
  <path d="M44 4H70V42L57 33L44 42Z" fill="${RUST}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  ${lys(57, 19, 16, CREAM)}
  <path d="M30 -4.5H128V4.5H30Z" fill="${GOLD}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M34 -4.5C20 -6 10 -15 3 -23V23C10 15 20 6 34 4.5Z" fill="${GOLD}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  <ellipse cx="4" cy="0" rx="4.5" ry="21" fill="${GOLD_D}" stroke="${INK}" stroke-width="2"/>
  <path d="M40 -1.5H120" stroke="#f6d28a" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="132" cy="0" r="4.6" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>`;

const rays = (x, y, dir) =>
  [-55, -25, 5]
    .map((a, i) => {
      const r = ((dir < 0 ? 180 - a : a) * Math.PI) / 180;
      const r0 = 16 + i * 2;
      const r1 = r0 + 16;
      return `<path d="M${(x + Math.cos(r) * r0).toFixed(1)} ${(y - Math.sin(r) * r0).toFixed(1)}L${(x + Math.cos(r) * r1).toFixed(1)} ${(y - Math.sin(r) * r1).toFixed(1)}" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/>`;
    })
    .join('');

/** Bannière sur sa barre, trompettes croisées, éclats. viewBox 360 × 250. */
const herald = `<svg class="in-herald" viewBox="0 0 360 250" aria-hidden="true" focusable="false">
  <g class="in-rays">${rays(92, 92, -1)}${rays(268, 92, 1)}</g>
  <g class="in-banner">
    <path d="M118 42L180 14L242 42" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="180" cy="12" r="6" fill="${GOLD}" stroke="${INK}" stroke-width="2.4"/>
    <path d="M120 44H240V250H120Z" fill="${RUST}" stroke="${INK}" stroke-width="2.6"/>
    ${lys(180, 98, 50, CREAM)}
    <path d="M100 43H260" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M102 43H258" stroke="${GOLD}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="96" cy="43" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="264" cy="43" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2.4"/>
  </g>
  <g class="in-trump l"><g transform="translate(176 226) rotate(30) translate(-132 0)">${trumpet}</g></g>
  <g class="in-trump r"><g transform="translate(184 226) scale(-1 1) rotate(30) translate(-132 0)">${trumpet}</g></g>
</svg>`;

/** Ruban à pans repliés. viewBox 360 × 112 ; le texte est posé par-dessus en HTML (police des titres). */
const ribbon = `<svg class="in-ribbon-art" viewBox="0 0 360 112" preserveAspectRatio="none" aria-hidden="true" focusable="false">
  <path d="M50 40L6 44L24 72L8 104L62 104L50 90Z" fill="${TAN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M310 40L354 44L336 72L352 104L298 104L310 90Z" fill="${TAN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M50 90L62 104L62 88Z M310 90L298 104L298 88Z" fill="#b99a74" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M46 24Q180 -4 314 24V92Q180 64 46 92Z" fill="${CREAM}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
</svg>`;

/** Château au loin entre deux nuages, sur sa colline. viewBox 360 × 130. */
const castle = `<svg class="in-castle" viewBox="0 0 360 130" aria-hidden="true" focusable="false">
  <g fill="${HAZE}" opacity=".55">
    <path d="M28 96c0-10 9-16 19-14 4-9 17-11 24-4 8-2 15 4 15 12 0 4-2 6-5 6H33c-3 0-5-0-5 0z"/>
    <path d="M268 92c0-9 8-15 17-13 4-8 15-10 22-3 8-2 14 4 14 11 0 3-2 5-5 5h-43c-3 0-5 0-5 0z"/>
  </g>
  <path d="M40 126C90 106 140 100 180 102C222 100 280 108 330 126Z" fill="${HAZE}" opacity=".5"/>
  <g fill="#b99a7c">
    <path d="M118 112V66h-4V56h7v5h5v-5h6v5h5v-5h7v10h-4v46z"/>
    <path d="M206 112V66h-4V56h7v5h5v-5h6v5h5v-5h7v10h-4v46z"/>
    <path d="M136 112V84h-3v-8h6v4h5v-4h6v4h5v-4h6v4h5v-4h6v4h5v-4h6v4h5v-4h6v4h5v-4h6v8h-3v28z"/>
    <path d="M162 112V42h-4V30h7v6h5v-6h6v6h5v-6h7v12h-4v70z"/>
    <path d="M125 56V40M213 56V40M180 30V12" stroke="#b99a7c" stroke-width="2"/>
    <path d="M125 40l13 4-13 4zM213 40l13 4-13 4zM180 12l15 5-15 5z"/>
  </g>
  <path d="M176 112v-14a4 4 0 0 1 8 0v14zM178 62a2 2 0 0 1 4 0v8h-4z" fill="${CREAM}" opacity=".8"/>
</svg>`;

/** Titre sur deux lignes cintrées comme le ruban : chaque ligne de base suit la courbe des bords de la bande
 *  un peu plus que la bande (flèche 22 contre 14), centrées sur elle (haut 10 → bas 78 au milieu). */
let tid = 0;
const arc = (y) => `M40 ${y + 22}Q180 ${y - 22} 320 ${y + 22}`;
function title() {
  const k = `in-arc${++tid}`;
  return `<svg class="in-title" viewBox="0 0 360 112" aria-label="La partie commence !" role="img">
  <defs><path id="${k}a" d="${arc(40)}"/><path id="${k}b" d="${arc(68)}"/></defs>
  <text aria-hidden="true"><textPath href="#${k}a" startOffset="50%" text-anchor="middle">La partie</textPath></text>
  <text aria-hidden="true"><textPath href="#${k}b" startOffset="50%" text-anchor="middle">commence !</textPath></text>
</svg>`;
}

function close() {
  clearTimeout(timer);
  if (!el) return;
  const mine = el;
  mine.classList.add('is-out');
  setTimeout(() => mine.remove(), 260);
  el = null;
  until = Math.min(until, Date.now() + 400);
}

const fighter = (p, i, n) =>
  `<div class="in-p${n === 2 ? (i ? ' r' : ' l') : ''}" style="--i:${i}">${headHtml(p.head || defaultHead(p.name), 'in-head')}</div>`;

export function playIntro(state) {
  const game = tidy(state);
  if (!game || game.campaign || (game.players?.length ?? 0) < 2 || reduced()) return;
  close();
  const ps = game.players;
  const n = ps.length;
  const target = Number(game.target || 0).toLocaleString('fr-FR').replace(/\s/g, ' ');
  const names =
    n === 2
      ? `<span>${esc(ps[0].name)}</span><i>contre</i><span>${esc(ps[1].name)}</span>`
      : ps.map((p) => `<span>${esc(p.name)}</span>`).join('<i>·</i>');
  el = document.createElement('div');
  el.className = `intro n${Math.min(n, 6)}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <div class="in-frame" aria-hidden="true"></div>
    <div class="in-col">
      ${lysIcon('in-lys')}
      <div class="in-stage">
        ${herald}
        <div class="in-fighters">${ps.map((p, i) => fighter(p, i, n)).join('')}</div>
      </div>
      <div class="in-ribbon">${ribbon}${title()}</div>
      <p class="in-names">${names}</p>
      <p class="in-goal">Premier à ${target} points</p>
      <div class="in-rule" aria-hidden="true"><span></span>${lysIcon('in-lys2')}<span></span></div>
      ${castle}
    </div>`;
  el.addEventListener('pointerdown', close, { once: true });
  document.body.append(el);
  until = Date.now() + MS;
  timer = setTimeout(close, MS);
}

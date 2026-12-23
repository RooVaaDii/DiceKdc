// Tuto du Farkle : trois cartes au premier lancer avec les dés de l'app (Classique et Pouvoirs), une fois par
// appareil, jamais en duel ni en campagne. Même forme que les tutos de L'Ossuaire (js/ui/ossuaire/tuto.js), dont il
// reprend les classes (css/ossuaire-tuto.css) : une vignette sur le tapis, un titre, un texte court, la suite en lys.
//
//   maybe(game, core)   l'écran de jeu l'appelle à chaque rendu : montre le tuto si c'est le moment, le marque vu
//   leave()             l'écran de jeu se ferme
//   actions             tuto-next, tuto-prev, tuto-done
//
// Mode test (?test=1) : coupé, sauf avec ?tuto=1. Stockage : localStorage['des-de-taverne.tuto.v1'].
import * as S from '../store.js';
import { dieHtml } from './die.js';
import { frameHtml, drawFrames, lys } from './art.js';
import { introBusyUntil } from './intro.js';

const KEY = 'des-de-taverne.tuto.v1';
const CLS = 'tuto-sheet';

/** Dés sur le tapis : held = indices gardés, away = indices déjà mis de côté. */
const dice = (vals, { held = [], away = [] } = {}) =>
  `<span class="oss-tuto-dice">${vals.map((v, i) => dieHtml(v, { cls: held.includes(i) ? 'is-selected' : away.includes(i) ? 'is-away' : '' })).join('')}</span>`;

const CARDS = [
  {
    title: 'Ce qui marque',
    text: `<p>Un <b>1</b> vaut 100 points, un <b>5</b> vaut 50. Trois dés pareils font un brelan : trois 4 valent 400. Les suites marquent aussi.</p>
      <p>Un 2, un 3, un 4 ou un 6 tout seul ne vaut rien. Le livre, en haut de l’écran, garde le barème.</p>`,
    scene: () => dice([1, 4, 4, 4, 5, 2], { held: [0, 1, 2, 3, 4] }),
  },
  {
    title: 'Garde, puis relance',
    text: `<p>À chaque lancer, touche les dés que tu gardes : un au moins, et seulement des dés qui marquent. Puis <b>relance</b> les autres pour marquer encore.</p>
      <p>Si tous tes dés ont marqué, tu les relances tous.</p>`,
    scene: () => dice([1, 5, 3, 6, 2, 2], { away: [0, 1] }),
  },
  {
    title: 'Encaisse avant de tout perdre',
    text: `<p>Un lancer où rien ne marque te fait perdre tous les points du tour. <b>Encaisser</b> les met à l’abri et passe la main.</p>
      <p>Moins il te reste de dés, plus le prochain lancer est risqué.</p>`,
    scene: () => dice([2, 3, 4, 6, 6, 3]),
  },
];

let page = -1; // carte affichée ; -1 : pas de tuto
let timer = 0;
let seen = false; // déjà montré depuis l'ouverture de l'app (stockage plein : rien n'est gardé sur l'appareil)

/** Mode test : coupé d'office, sauf ?tuto=1. */
function off(core) {
  return core.testMode && new URLSearchParams(location.search).get('tuto') !== '1';
}

function html(core) {
  const c = CARDS[page];
  const n = CARDS.length;
  const last = page === n - 1;
  return `<div class="oss-tuto" data-page="${page}">
    <p class="oss-tuto-top">Carte ${page + 1} sur ${n}</p>
    <div class="oss-tuto-stage">
      ${frameHtml('cartouche', 'oss-tuto-frame')}
      <div class="oss-tuto-scene" data-key="sc-${page}">${c.scene()}</div>
    </div>
    <div class="oss-tuto-card" data-key="cd-${page}">
      <h2 class="sheet-title oss-tuto-title">${c.title}</h2>
      <div class="oss-tuto-text">${c.text}</div>
    </div>
    <div class="oss-tuto-pager">
      ${page > 0 ? `<button class="icon-btn oss-tuto-prev" type="button" data-act="tuto-prev" aria-label="Carte précédente">${core.ico('back')}</button>` : ''}
      <span class="oss-tuto-lys" aria-hidden="true">${CARDS.map((_, i) => lys(`oss-tuto-dot${i === page ? ' is-on' : i < page ? ' is-past' : ''}`)).join('')}</span>
    </div>
    <div class="sheet-actions${last ? '' : ' row-2'}">
      <button class="btn btn-secondary" type="button" data-act="tuto-done" data-key="skip"${last ? ' hidden' : ''}>Passer</button>
      <button class="btn btn-primary" type="button" data-act="${last ? 'tuto-done' : 'tuto-next'}" data-key="next">${last ? 'Compris' : 'Suivant'}</button>
    </div>
  </div>`;
}

function paint(core, update, dir = 1) {
  core.openModal(html(core), CLS, { update });
  const sheet = document.querySelector(`#sheet .${CLS}`);
  if (!sheet) return;
  drawFrames(sheet);
  if (!update) return;
  sheet.scrollTop = 0;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const el of sheet.querySelectorAll('.oss-tuto-card, .oss-tuto-scene')) {
    el.animate([{ opacity: 0, transform: `translateX(${dir * 14}px)` }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  }
}

/** C'est le premier lancer d'un joueur de cet appareil, avec les dés de l'app. */
const due = (g, core) =>
  !!g?.virtual && g.phase === 'playing' && !g.online && !g.campaign && !g.turn.roll && !g.turn.rolls && !!core.isLocalTurn() && !off(core) && !seen && !S.read(KEY);

export function maybe(g, core) {
  clearTimeout(timer);
  timer = 0;
  if (!due(g, core)) return;
  const later = () => maybe(core.getGame(), core);
  // l'annonce de début de partie d'abord ; une feuille ou un panneau ouvert passe avant aussi
  const wait = introBusyUntil() - Date.now();
  if (wait > 0) return void (timer = setTimeout(later, wait + 60));
  if (core.windowOpen()) return void (timer = setTimeout(later, 500));
  seen = true;
  S.write(KEY, 1);
  page = 0;
  // feuille ouverte sans geste : à la fermeture, le focus ira au bouton Lancer
  const a = document.activeElement;
  if (!a || a === document.body) document.getElementById('btn-roll')?.focus({ preventScroll: true });
  paint(core, false);
}

export function leave() {
  clearTimeout(timer);
  timer = 0;
  page = -1;
}

export const actions = {
  'tuto-next': (_el, core) => {
    if (page < 0 || page >= CARDS.length - 1) return core.closeModal();
    page++;
    paint(core, true, 1);
  },
  'tuto-prev': (_el, core) => {
    if (page <= 0) return;
    page--;
    paint(core, true, -1);
  },
  'tuto-done': (_el, core) => {
    page = -1;
    core.closeModal();
  },
};

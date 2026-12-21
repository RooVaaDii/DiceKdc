// Provocations du duel en ligne (PROTO 2, js/online/proto.js : TAUNTS, T.taunt) : huit phrases courtes, bientôt
// chacune avec son illustration (img/taunts/<id>.webp). Envoyées par core.online.taunt(id) ; le serveur les renvoie
// aux deux places, et la bulle n'apparaît qu'à ce retour (chez l'émetteur aussi), près du score de l'émetteur, ~2,5 s.
//
//   LIST                   [{ id, text, art }] dans l'ordre de TAUNTS ; art faux : la phrase seule (aucune requête)
//   openButton(core, cls)  bouton d'ouverture (en-tête de la partie, écran de fin du duel), grisé pendant le délai
//   openSheet(core)        feuille de choix : les huit, puis « Faire taire <adversaire> »
//   onTaunt(core)          provocation reçue (app.js, changement 'taunt' de core.online) : bulle montée
//   sync(core)             après chaque rendu et changement : bulles recalées sur leur ancre, feuille à jour
//   actions                taunt-open, taunt-send, taunt-mute
//
// Les bulles vivent hors de #app (calque #taunt-layer sur <body>) : les redessins de l'écran (morph) ne les touchent
// pas, elles suivent seulement leur ancre, l'élément [data-taunt-seat="<place>"] de l'écran (case de score en
// partie, ligne du classement sur l'écran de fin). Elles ne prennent aucun toucher (pointer-events: none).
// Styles : css/taunts.css.
import { TAUNTS } from '../online/proto.js';

/** Les huit, dans l'ordre de TAUNTS. Passer `art` à vrai quand img/taunts/<id>.webp existe. */
export const LIST = [
  { id: 'tremble', text: 'Tremble, manant !', art: false },
  { id: 'rire', text: 'Ha ! Ha ! Ha !', art: false },
  { id: 'sante', text: 'À ta santé !', art: false },
  { id: 'salut', text: 'Bien joué.', art: false },
  { id: 'bailler', text: 'Tu joues ou tu dors ?', art: false },
  { id: 'poule', text: 'Cot cot !', art: false },
  { id: 'veine', text: 'Quelle veine…', art: false },
  { id: 'vielle', text: 'Pleure pas, va.', art: false },
].filter((t) => TAUNTS.includes(t.id));

const BY_ID = new Map(LIST.map((t) => [t.id, t]));
export const tauntOf = (id) => BY_ID.get(id) ?? null;

/** Durée d'une bulle à l'écran (fondu de sortie compris : OUT_MS de plus). */
export const SHOW_MS = 2500;
const OUT_MS = 220;

const artUrl = (id) => new URL(`../../img/taunts/${id}.webp`, import.meta.url).href;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Illustration carrée (seulement si art est vrai : sinon rien, ni requête ni cadre vide). */
function artHtml(t, px, cls) {
  if (!t.art) return '';
  return `<img class="${cls}" src="${artUrl(t.id)}" width="${px}" height="${px}" alt="${esc(t.text)}" loading="lazy" decoding="async">`;
}

/* Bulle de parole : tracé maison aux conventions de js/ui/icons.js (grille 24, trait 2,1, bouts ronds). Muet : barré. */
const bubbleIcon = (muted) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5.5 5h13a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H11l-4.5 3.5v-3.5h-1a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/>${
    muted ? '<path d="M4 3.5l16 17"/>' : '<path d="M8.5 10.75h.01M12 10.75h.01M15.5 10.75h.01"/>'
  }</svg>`;

const O = (core) => core?.online ?? null;
const inDuel = (core) => {
  const ph = O(core)?.phase;
  return ph === 'playing' || ph === 'over';
};
function names(core) {
  const o = O(core);
  const g = core.getGame?.();
  return [0, 1].map((i) => g?.players?.[i]?.name ?? o?.players?.[i]?.name ?? (i === o?.seat ? 'Toi' : o?.foe?.name ?? 'L’adversaire'));
}
const foeName = (core) => names(core)[1 - (O(core)?.seat ?? 0)];

/* ------------------------------------------------------------------ */
/* Bouton d'ouverture, feuille de choix                                */
/* ------------------------------------------------------------------ */

/** Bouton « Provoquer » (icône seule). Grisé pendant le délai ou sans connexion : il ouvre quand même la feuille
 *  (on peut toujours y faire taire l'adversaire). Rien hors d'un duel. */
export function openButton(core, cls = '') {
  const o = O(core);
  if (!inDuel(core)) return '';
  const wait = !o.canTaunt?.();
  return `<button class="icon-btn tt-open${wait ? ' is-wait' : ''}${o.mute ? ' is-muted' : ''}${cls ? ` ${cls}` : ''}" type="button" data-act="taunt-open" data-key="tt-open" aria-haspopup="dialog" aria-label="Provoquer${wait ? ' (un instant)' : ''}">${bubbleIcon(!!o.mute)}</button>`;
}

function sheetHtml(core) {
  const o = O(core);
  const foe = esc(foeName(core));
  const ready = !!o.canTaunt?.();
  const why = ready ? `Ta bulle s’affiche près de ton score, chez toi et chez ${foe}.` : o.connected === false ? 'Connexion au duel…' : 'Un instant entre deux provocations…';
  const cells = LIST.map(
    (t) =>
      `<button class="btn btn-secondary tt-pick${t.art ? ' has-art' : ''}" type="button" data-act="taunt-send" data-id="${t.id}" data-key="tt-${t.id}"${ready ? '' : ' disabled'}>${artHtml(t, 48, 'tt-pick-art')}<span class="tt-pick-t">${esc(t.text)}</span></button>`
  ).join('');
  return `<h2 class="sheet-title">Provoquer</h2>
    <p class="sheet-text tt-why" aria-live="polite">${why}</p>
    <div class="tt-grid">${cells}</div>
    <button class="chip tt-mute" type="button" data-act="taunt-mute" data-key="tt-mute" aria-pressed="${o.mute ? 'true' : 'false'}">${bubbleIcon(true)}Faire taire ${foe}</button>`;
}

const SHEET_CLS = 'taunt-sheet';
const sheetOpen = () => !!document.querySelector(`#sheet:not([hidden]) > .sheet.${SHEET_CLS}`);

export function openSheet(core) {
  if (!inDuel(core)) return;
  core.openModal(sheetHtml(core), SHEET_CLS);
}

/* ------------------------------------------------------------------ */
/* Bulles                                                              */
/* ------------------------------------------------------------------ */

const timers = [
  { hide: 0, drop: 0 },
  { hide: 0, drop: 0 },
];

/** Calque des bulles (sur <body>, hors de #app) : une case par place, chacune région polie pour l'adversaire. */
function layer() {
  let el = document.getElementById('taunt-layer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'taunt-layer';
    el.innerHTML = '<div class="tt-slot" data-seat="0"></div><div class="tt-slot" data-seat="1"></div>';
    document.body.append(el);
  }
  return el;
}
const slotOf = (seat) => layer().querySelector(`.tt-slot[data-seat="${seat}"]`);

/** L'adversaire est annoncé (aria-live polite), pas soi-même (on vient de la choisir). */
function voice(core) {
  const me = O(core)?.seat;
  for (const s of layer().querySelectorAll('.tt-slot')) s.setAttribute('aria-live', Number(s.dataset.seat) === me ? 'off' : 'polite');
}

function clear(seat) {
  const t = timers[seat];
  clearTimeout(t.hide);
  clearTimeout(t.drop);
  t.hide = t.drop = 0;
  const s = document.getElementById('taunt-layer')?.querySelector(`.tt-slot[data-seat="${seat}"]`);
  if (s) s.replaceChildren();
}

/** Place la bulle de `seat` au-dessus de son ancre, côté de l'ancre, la queue vers l'écusson ; jamais sous l'ancre
 *  (le tapis et les boutons restent dégagés). Sans ancre à l'écran : cachée. */
function place(seat) {
  const b = document.getElementById('taunt-layer')?.querySelector(`.tt-slot[data-seat="${seat}"] > .tt-bubble`);
  if (!b) return;
  const anchor = document.querySelector(`#app [data-taunt-seat="${seat}"]`);
  const A = anchor?.getBoundingClientRect();
  if (!A || !A.width) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const W = b.offsetWidth;
  const H = b.offsetHeight;
  const right = A.left + A.width / 2 > vw / 2;
  let left = Math.max(8, Math.min(vw - 8 - W, right ? A.right - W : A.left));
  const shell = document.getElementById('shell');
  const minTop = 4 + (shell ? parseFloat(getComputedStyle(shell).paddingTop) || 0 : 0);
  // la queue (10 px sous la bulle) mord le haut de l'ancre
  const top = Math.max(minTop, A.top + 8 - H);
  // paysage et grand écran : la case est à droite du tapis, la bulle ne déborde pas sur lui
  const mat = document.querySelector('#app .tray')?.getBoundingClientRect();
  if (mat?.width && A.left >= mat.right - 1 && left < mat.right + 4 && top < mat.bottom && top + H > mat.top) left = Math.min(vw - 8 - W, mat.right + 4);
  const aim = (anchor.querySelector('.score-crest, .rk-pos') ?? anchor).getBoundingClientRect();
  const tail = Math.max(18, Math.min(W - 18, aim.left + aim.width / 2 - left));
  b.style.left = `${Math.round(left)}px`;
  b.style.top = `${Math.round(top)}px`;
  b.style.setProperty('--tail', `${Math.round(tail)}px`);
  b.classList.toggle('is-r', right);
}

/** Provocation reçue (core.online.taunted) : bulle de l'émetteur, qui remplace la précédente de la même place. */
export function onTaunt(core) {
  const o = O(core);
  const got = o?.taunted;
  const t = got && tauntOf(got.id);
  if (!t || !inDuel(core) || (got.seat !== 0 && got.seat !== 1)) return;
  if (got.seat !== o.seat && o.mute) return;
  const seat = got.seat;
  const slot = slotOf(seat);
  voice(core);
  clear(seat);
  const who = esc(names(core)[seat]);
  const b = document.createElement('div');
  b.className = `tt-bubble${t.art ? ' has-art' : ''}`;
  b.innerHTML = `<span class="sr-only">${who} : </span>${artHtml(t, 64, 'tt-art')}<span class="tt-say">${esc(t.text)}</span>`;
  slot.append(b);
  place(seat);
  const tm = timers[seat];
  tm.hide = setTimeout(() => {
    b.classList.add('is-out');
    tm.drop = setTimeout(() => b.remove(), OUT_MS);
  }, SHOW_MS);
}

/** Après chaque rendu (app.js) et chaque changement du duel : bulles recalées sur leur ancre (ou retirées hors
 *  d'un duel, ou l'adversaire mis en sourdine), feuille de choix à jour (délai fini, sourdine). */
export function sync(core) {
  const el = document.getElementById('taunt-layer');
  if (!inDuel(core)) {
    if (el) [0, 1].forEach(clear);
    return;
  }
  const o = O(core);
  if (el) {
    voice(core);
    if (o.mute) clear(1 - o.seat);
    place(0);
    place(1);
  }
  if (sheetOpen()) core.openModal(sheetHtml(core), SHEET_CLS, { update: true });
}

// l'écran tourne ou change de taille : les bulles suivent leur ancre
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => {
    place(0);
    place(1);
  });
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export const actions = {
  'taunt-open': (_el, core) => openSheet(core),
  'taunt-send': (el, core) => {
    const o = O(core);
    if (!o?.taunt?.(el.dataset.id)) return sync(core);
    core.closeModal();
  },
  'taunt-mute': (_el, core) => {
    const o = O(core);
    o?.setMute?.(!o.mute);
  },
};

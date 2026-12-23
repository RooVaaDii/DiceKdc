// Provocations (PROTO 2, js/online/proto.js : TAUNTS, T.taunt) : huit phrases courtes, chacune avec son illustration
// (img/taunts/<id>.webp). Deux sources, jamais en même temps :
//   duel en ligne  core.online.taunt(id) ; le serveur les renvoie aux deux places ; « Faire taire » l'adversaire.
//   table          core.live.taunt(id) (parties entre amis, js/live.js) ; la table les renvoie à tous les appareils ;
//                  « Faire taire » chaque autre joueur connecté. Il faut un joueur choisi sur l'appareil pour en
//                  envoyer ; tous les appareils de la table les voient. Pas en campagne (ni scores ni classement).
// La bulle n'apparaît qu'au retour du serveur (chez l'émetteur aussi), près du score de l'émetteur, ~2,5 s.
//
//   LIST                   [{ id, text, art }] dans l'ordre de TAUNTS ; art faux : la phrase seule (aucune requête)
//   openButton(core, cls)  bouton d'ouverture (en-tête de la partie, écran de fin), grisé pendant le délai
//   openSheet(core)        feuille de choix : les huit, puis « Faire taire <nom> » (un par autre joueur à une table)
//   onTaunt(core, from)    provocation reçue (from : 'duel', changement 'taunt' de core.online ; 'table',
//                          core.live.taunted) : bulle montée
//   tableOn(core)          partie d'une table où les provocations ont cours (ancres à poser, bulles à montrer)
//   sync(core)             après chaque rendu et changement : bulles recalées sur leur ancre, feuille à jour
//   actions                taunt-open, taunt-send, taunt-mute
//
// Les bulles vivent hors de #app (calque #taunt-layer sur <body>) : les redessins de l'écran (morph) ne les touchent
// pas, elles suivent seulement leur ancre, l'élément [data-taunt-seat="<i>"] de l'écran (case de score en partie,
// ligne du classement sur l'écran de fin ; i : index du joueur dans la partie). Une case du calque par joueur
// (.tt-slot[data-seat="<i>"]). Elles ne prennent aucun toucher (pointer-events: none). Styles : css/taunts.css.
import { TAUNTS } from '../online/proto.js';
import { soft } from './images.js';

/** Les huit, dans l'ordre de TAUNTS. Passer `art` à vrai quand img/taunts/<id>.webp existe. */
export const LIST = [
  { id: 'tremble', text: 'Tremble, manant !', art: true },
  { id: 'rire', text: 'Ha ! Ha ! Ha !', art: true },
  { id: 'sante', text: 'À ta santé !', art: true },
  { id: 'salut', text: 'Bien joué.', art: true },
  { id: 'bailler', text: 'Tu joues ou tu dors ?', art: true },
  { id: 'poule', text: 'Cot cot !', art: true },
  { id: 'veine', text: 'Quelle veine…', art: true },
  { id: 'vielle', text: 'Pleure pas, va.', art: true },
].filter((t) => TAUNTS.includes(t.id));

const BY_ID = new Map(LIST.map((t) => [t.id, t]));
export const tauntOf = (id) => BY_ID.get(id) ?? null;

/** Durée d'une bulle à l'écran (fondu de sortie compris : OUT_MS de plus). */
export const SHOW_MS = 2500;
const OUT_MS = 220;

const artUrl = (id) => new URL(`../../img/taunts/${id}.webp`, import.meta.url).href;
/** Illustrations à préparer là où l'on peut provoquer (js/app.js) : la bulle ne reste que SHOW_MS. */
export const art = (core) => (source(core) ? LIST.filter((t) => t.art).map((t) => artUrl(t.id)) : []);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Illustration carrée (seulement si art est vrai : sinon rien, ni requête ni cadre vide). */
function artHtml(t, px, cls) {
  if (!t.art) return '';
  return `<img class="${cls}" src="${artUrl(t.id)}" width="${px}" height="${px}" alt="${esc(t.text)}" decoding="sync" fetchpriority="high" ${soft}>`;
}

/* Bulle de parole : tracé maison aux conventions de js/ui/icons.js (grille 24, trait 2,1, bouts ronds). Muet : barré. */
const bubbleIcon = (muted) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5.5 5h13a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H11l-4.5 3.5v-3.5h-1a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/>${
    muted ? '<path d="M4 3.5l16 17"/>' : '<path d="M8.5 10.75h.01M12 10.75h.01M15.5 10.75h.01"/>'
  }</svg>`;

const O = (core) => core?.online ?? null;
const L = (core) => core?.live ?? null;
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

/** Partie d'une table (pas un duel, pas une campagne), en cours ou finie : les provocations y ont cours. */
export function tableOn(core) {
  if (inDuel(core) || O(core)?.active) return false;
  if (!L(core)?.active) return false;
  const g = core.getGame?.();
  return !!g && !g.online && !g.campaign && (g.phase === 'playing' || g.phase === 'over');
}

/** Index du joueur humain `name` dans la partie (comme core.mySeat), ou -1. */
const indexOfName = (g, name) => (g?.players ?? []).findIndex((p) => !p.bot && p.name === name);

/** Les autres joueurs humains connectés à la table (noms de core.live.seats, ni le mien, ni '*'), sans doublon. */
function others(core) {
  const l = L(core);
  const out = [];
  for (const x of l?.seats ?? []) {
    const n = x?.name;
    if (typeof n !== 'string' || !n || n === '*' || n === l.seat || x.by === l.clientId || out.includes(n)) continue;
    out.push(n);
  }
  return out;
}

/** Source des provocations affichées : 'duel', 'table' ou null. */
const source = (core) => (inDuel(core) ? 'duel' : tableOn(core) ? 'table' : null);

/** Place de cet appareil (index dans la partie) : ses bulles ne sont pas annoncées. */
const myIndex = (core, src) => (src === 'duel' ? O(core)?.seat ?? null : core.mySeat?.() ?? null);

/* ------------------------------------------------------------------ */
/* Bouton d'ouverture, feuille de choix                                */
/* ------------------------------------------------------------------ */

/** Bouton « Provoquer » (icône seule). Grisé pendant le délai ou sans connexion : il ouvre quand même la feuille
 *  (on peut toujours y faire taire). Rien hors d'un duel ni d'une table ; à une table, seulement avec un joueur choisi
 *  sur l'appareil et présent dans la partie. */
export function openButton(core, cls = '') {
  const src = source(core);
  if (!src) return '';
  let wait;
  let muted;
  if (src === 'duel') {
    const o = O(core);
    wait = !o.canTaunt?.();
    muted = !!o.mute;
  } else {
    const l = L(core);
    if (core.mySeat?.() == null) return '';
    wait = !l.canTaunt?.();
    const rest = others(core);
    muted = rest.length > 0 && rest.every((n) => l.muted?.has(n));
  }
  return `<button class="icon-btn tt-open${wait ? ' is-wait' : ''}${muted ? ' is-muted' : ''}${cls ? ` ${cls}` : ''}" type="button" data-act="taunt-open" data-key="tt-open" aria-haspopup="dialog" aria-label="Provoquer${wait ? ' (un instant)' : ''}">${bubbleIcon(muted)}</button>`;
}

const cellsHtml = (ready) =>
  LIST.map(
    (t) =>
      `<button class="btn btn-secondary tt-pick${t.art ? ' has-art' : ''}" type="button" data-act="taunt-send" data-id="${t.id}" data-key="tt-${t.id}"${ready ? '' : ' disabled'}>${artHtml(t, 48, 'tt-pick-art')}<span class="tt-pick-t">${esc(t.text)}</span></button>`
  ).join('');

function sheetHtml(core) {
  if (source(core) === 'table') return tableSheetHtml(core);
  const o = O(core);
  const foe = esc(foeName(core));
  const ready = !!o.canTaunt?.();
  const why = ready ? `Ta bulle s’affiche près de ton score, chez toi et chez ${foe}.` : o.connected === false ? 'Connexion au duel…' : 'Un instant entre deux provocations…';
  return `<h2 class="sheet-title">Provoquer</h2>
    <p class="sheet-text tt-why" aria-live="polite">${why}</p>
    <div class="tt-grid">${cellsHtml(ready)}</div>
    <button class="chip tt-mute" type="button" data-act="taunt-mute" data-key="tt-mute" aria-pressed="${o.mute ? 'true' : 'false'}">${bubbleIcon(true)}Faire taire ${foe}</button>`;
}

/** Table : les huit, puis un interrupteur « Faire taire <nom> » par autre joueur connecté (aucun s'il n'y en a pas). */
function tableSheetHtml(core) {
  const l = L(core);
  const ready = !!l.canTaunt?.();
  const why = ready ? 'Ta bulle s’affiche près de ton score, sur tous les appareils de la table.' : l.status !== 'online' ? 'Connexion à la table…' : 'Un instant entre deux provocations…';
  const rest = others(core);
  const mutes = rest
    .map((n, k) => `<button class="chip tt-mute" type="button" data-act="taunt-mute" data-name="${esc(n)}" data-key="tt-mute-${k}" aria-pressed="${l.muted?.has(n) ? 'true' : 'false'}">${bubbleIcon(true)}<span class="tt-mute-n">Faire taire ${esc(n)}</span></button>`)
    .join('');
  return `<h2 class="sheet-title">Provoquer</h2>
    <p class="sheet-text tt-why" aria-live="polite">${why}</p>
    <div class="tt-grid">${cellsHtml(ready)}</div>
    ${mutes ? `<div class="tt-mutes${rest.length > 1 ? ' is-many' : ''}">${mutes}</div>` : ''}`;
}

const SHEET_CLS = 'taunt-sheet';
const sheetOpen = () => !!document.querySelector(`#sheet:not([hidden]) > .sheet.${SHEET_CLS}`);

export function openSheet(core) {
  const src = source(core);
  if (!src || (src === 'table' && core.mySeat?.() == null)) return;
  core.openModal(sheetHtml(core), SHEET_CLS);
}

/* ------------------------------------------------------------------ */
/* Bulles                                                              */
/* ------------------------------------------------------------------ */

const timers = new Map(); // place -> { hide, drop }

/** Calque des bulles (sur <body>, hors de #app) : une case par place (créée à la demande), chacune région polie. */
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
function slotOf(seat) {
  const el = layer();
  let s = el.querySelector(`.tt-slot[data-seat="${seat}"]`);
  if (!s) {
    s = document.createElement('div');
    s.className = 'tt-slot';
    s.dataset.seat = String(seat);
    el.append(s);
  }
  return s;
}
const slots = () => [...(document.getElementById('taunt-layer')?.querySelectorAll('.tt-slot') ?? [])];
const seatsShown = () => slots().map((s) => Number(s.dataset.seat));

/** Les autres sont annoncés (aria-live polite), pas soi-même (on vient de la choisir). */
function voice(core, src) {
  const me = myIndex(core, src);
  for (const s of layer().querySelectorAll('.tt-slot')) s.setAttribute('aria-live', Number(s.dataset.seat) === me ? 'off' : 'polite');
}

function clear(seat) {
  const t = timers.get(seat);
  if (t) {
    clearTimeout(t.hide);
    clearTimeout(t.drop);
    timers.delete(seat);
  }
  const s = document.getElementById('taunt-layer')?.querySelector(`.tt-slot[data-seat="${seat}"]`);
  if (s) s.replaceChildren();
}

/** Place la bulle de `seat` au-dessus de son ancre, côté de l'ancre, la queue vers l'écusson ; jamais sous l'ancre
 *  (le tapis et les boutons restent dégagés). Sans ancre à l'écran (ou ancre sortie de sa rangée qui défile) :
 *  cachée. */
function place(seat) {
  const b = document.getElementById('taunt-layer')?.querySelector(`.tt-slot[data-seat="${seat}"] > .tt-bubble`);
  if (!b) return;
  const anchor = document.querySelector(`#app [data-taunt-seat="${seat}"]`);
  const A = anchor?.getBoundingClientRect();
  const row = anchor?.closest('.scores')?.getBoundingClientRect();
  if (!A || !A.width || (row?.width && (A.left + A.width / 2 < row.left || A.left + A.width / 2 > row.right))) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const W = b.offsetWidth;
  const H = b.offsetHeight;
  const aim = (anchor.querySelector('.score-crest, .rk-pos') ?? anchor).getBoundingClientRect();
  // du côté de l'ancre ; à une table, ancre plus large que la bulle (colonne des scores sur grand écran, ligne du
  // classement) : du côté de l'écusson (le duel garde sa règle)
  const wide = A.width > W && b.parentElement?.dataset.src === 'table';
  const right = wide ? aim.left + aim.width / 2 > A.left + A.width / 2 : A.left + A.width / 2 > vw / 2;
  let left = Math.max(8, Math.min(vw - 8 - W, right ? A.right - W : A.left));
  const shell = document.getElementById('shell');
  const minTop = 4 + (shell ? parseFloat(getComputedStyle(shell).paddingTop) || 0 : 0);
  // la queue (10 px sous la bulle) mord le haut de l'ancre
  const top = Math.max(minTop, A.top + 8 - H);
  // paysage et grand écran : la case est à droite du tapis, la bulle ne déborde pas sur lui
  const mat = document.querySelector('#app .tray')?.getBoundingClientRect();
  if (mat?.width && A.left >= mat.right - 1 && left < mat.right + 4 && top < mat.bottom && top + H > mat.top) left = Math.min(vw - 8 - W, mat.right + 4);
  const tail = Math.max(18, Math.min(W - 18, aim.left + aim.width / 2 - left));
  b.style.left = `${Math.round(left)}px`;
  b.style.top = `${Math.round(top)}px`;
  b.style.setProperty('--tail', `${Math.round(tail)}px`);
  b.classList.toggle('is-r', right);
}

/** Provocation reçue : bulle de l'émetteur, qui remplace la précédente de la même place. `from` : 'duel'
 *  (core.online.taunted : { seat }) ou 'table' (core.live.taunted : { name, by }). */
export function onTaunt(core, from = 'duel') {
  let got;
  let seat;
  let who;
  if (from === 'table') {
    const l = L(core);
    got = l?.taunted;
    if (!got || !tableOn(core)) return;
    if (got.by !== l.clientId && l.muted?.has(got.name)) return;
    const g = core.getGame();
    seat = indexOfName(g, got.name);
    if (seat < 0) return; // joueur absent de la partie : pas de bulle
    who = g.players[seat].name;
  } else {
    const o = O(core);
    got = o?.taunted;
    if (!got || !inDuel(core) || (got.seat !== 0 && got.seat !== 1)) return;
    if (got.seat !== o.seat && o.mute) return;
    seat = got.seat;
    who = names(core)[seat];
  }
  const t = tauntOf(got.id);
  if (!t) return;
  const slot = slotOf(seat);
  voice(core, from);
  clear(seat);
  slot.dataset.src = from;
  slot.dataset.name = who;
  const b = document.createElement('div');
  b.className = `tt-bubble${t.art ? ' has-art' : ''}`;
  b.innerHTML = `<span class="sr-only">${esc(who)} : </span>${artHtml(t, 64, 'tt-art')}<span class="tt-say">${esc(t.text)}</span>`;
  slot.append(b);
  place(seat);
  const tm = { hide: 0, drop: 0 };
  timers.set(seat, tm);
  tm.hide = setTimeout(() => {
    b.classList.add('is-out');
    tm.drop = setTimeout(() => {
      b.remove();
      if (timers.get(seat) === tm) timers.delete(seat);
    }, OUT_MS);
  }, SHOW_MS);
}

/** Après chaque rendu (app.js) et chaque changement du duel ou de la table : bulles recalées sur leur ancre (ou
 *  retirées hors d'un duel et d'une table, ou leur joueur mis en sourdine, ou parti de cette place), feuille de choix
 *  à jour (délai fini, sourdines). */
export function sync(core) {
  const el = document.getElementById('taunt-layer');
  const src = source(core);
  if (!src) {
    if (el) seatsShown().forEach(clear);
    return;
  }
  if (el) {
    voice(core, src);
    const g = core.getGame?.();
    const o = O(core);
    const l = L(core);
    for (const s of slots()) {
      if (!s.firstChild) continue;
      const seat = Number(s.dataset.seat);
      const name = s.dataset.name;
      const stale =
        s.dataset.src !== src ||
        (src === 'duel'
          ? o.mute && seat === 1 - o.seat
          : g?.players?.[seat]?.name !== name || (seat !== core.mySeat?.() && l.muted?.has(name)));
      if (stale) clear(seat);
      else place(seat);
    }
  }
  if (sheetOpen()) {
    if (src === 'table' && core.mySeat?.() == null) core.closeModal();
    else core.openModal(sheetHtml(core), SHEET_CLS, { update: true });
  }
}

// l'écran tourne ou change de taille : les bulles suivent leur ancre
if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => seatsShown().forEach(place));
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export const actions = {
  'taunt-open': (_el, core) => openSheet(core),
  'taunt-send': (el, core) => {
    const c = source(core) === 'table' ? L(core) : O(core);
    if (!c?.taunt?.(el.dataset.id)) return sync(core);
    core.closeModal();
  },
  'taunt-mute': (el, core) => {
    if (source(core) === 'table') {
      const l = L(core);
      const n = el.dataset.name;
      if (n) l?.setMute?.(n, !l.muted?.has(n));
      return;
    }
    const o = O(core);
    o?.setMute?.(!o.mute);
  },
};

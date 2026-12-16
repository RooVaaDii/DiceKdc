// Cœur de l'application : état (partie, annulation, réglages), table en direct, profils partagés,
// fenêtres (feuille, panneau), notifications. Chaque vue reçoit ce module (objet `core`) et n'agit
// sur la partie qu'à travers lui. Aucun rendu d'écran ici : app.js branche les vues (configure).
import * as G from './game.js';
import * as S from './store.js';
import * as BOT from './bot.js';
import * as A from './art.js';
import { Live, newCode, normaliseCode, CODE_RE } from './live.js';
import { DIR, SHIELDS, ICONS } from './sprites.js';

const params = new URLSearchParams(location.search);
/** `?test=1` : crochet de test (window.__dk) et rythme rapide des bots possible. */
export const testMode = params.get('test') === '1';

/** Nouvelle coquille (index.html de la V2 : #shell, #pane, #dice-layer) : sprites img/v2 disponibles. */
export const hasShell = () => !!document.getElementById('shell');

export const DEFAULT_NAMES = ['Aldric', 'Bertille', 'Gauvain', 'Mahaut', 'Perceval', 'Ysolde'];

/* ------------------------------------------------------------------ */
/* Petits utilitaires                                                  */
/* ------------------------------------------------------------------ */

export const fmt = (n) => n.toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');
export const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Écart de trophées signé : « +14 », « −9 », « ±0 ». */
export const signed = (d) => (d > 0 ? `+${fmt(d)}` : d < 0 ? `−${fmt(-d)}` : '±0');

export function vibrate(p) {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* non pris en charge */
  }
}

// Icônes : sprites de la V2 (sprites.js) quand la coquille est là, sinon les dessins SVG actuels.
// Sans sprite (plus, corbeille, appareils, menu, plein écran) : toujours le dessin SVG.
export function ico(name, cls = '') {
  const sprite = Object.values(ICONS).find((n) => n === `ico-${name}`);
  if (hasShell() && sprite) return `<img class="ico ${cls}" src="${DIR}${sprite}.webp" alt="" draggable="false">`;
  const svg = A.icons[name];
  return svg ? svg.replace('<svg', `<svg data-ico="${name}"`) : '';
}

// Écus des joueurs (profil partagé : crest 0–5 ; sinon la place à table).
export function crest(index, name = '', cls = '') {
  const i = ((index | 0) % SHIELDS.length + SHIELDS.length) % SHIELDS.length;
  if (hasShell()) return `<span class="crest ${cls}"><img src="${DIR}${SHIELDS[i]}.webp" alt="" draggable="false"></span>`;
  return `<span class="crest ${cls}">${A.playerShield(i, name || '?')}</span>`;
}

/* ------------------------------------------------------------------ */
/* Réglages de la prochaine partie                                     */
/* ------------------------------------------------------------------ */

/** Noms proposés (texte indicatif) pour les lignes laissées vides. */
export function placeholders(names, bots = []) {
  // Chaque ligne garde « son » nom (Aldric, Bertille…) sauf s'il est déjà pris ; les bots ont des noms de taverne.
  const taken = new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean));
  return names.map((n, i) => {
    if (n.trim()) return n.trim();
    const pool = bots[i] ? BOT.BOT_NAMES : [DEFAULT_NAMES[i], ...DEFAULT_NAMES];
    const pick = pool.find((d) => d && !taken.has(d.toLowerCase())) ?? `Joueur ${i + 1}`;
    taken.add(pick.toLowerCase());
    return pick;
  });
}

export function normaliseSetup(s) {
  const base = { names: ['', ''], bots: [null, null], starter: 0, target: 2000, diceCount: 6, mode: 'classic', roll: 'real' };
  if (!s || !Array.isArray(s.names)) return base;
  const names = s.names.slice(0, G.MAX_PLAYERS).map(String);
  while (names.length < G.MIN_PLAYERS) names.push('');
  const bots = names.map((_, i) => (BOT.BOT_LEVELS[s.bots?.[i]] ? s.bots[i] : null));
  return {
    names,
    bots,
    starter: Math.min(Math.max(0, s.starter | 0), names.length - 1),
    target: G.TARGETS.includes(s.target) ? s.target : base.target,
    diceCount: G.DICE_COUNTS.includes(s.diceCount) ? s.diceCount : base.diceCount,
    mode: G.MODES.includes(s.mode) ? s.mode : base.mode,
    roll: s.roll === 'app' ? 'app' : 'real',
  };
}

/* ------------------------------------------------------------------ */
/* État                                                                */
/* ------------------------------------------------------------------ */

let game = null; // état de la partie (null = écran de préparation)
let history = []; // états précédents, pour « Annuler »
let setup = normaliseSetup(S.loadSetup());
let origin = 'local'; // auteur du dernier coup : 'local' | 'bot' | 'remote'
let quietUntil = 0; // garde l'avertissement « partie mise à jour » à l'écran
let joinToast = false; // annoncer l'arrivée à une table rejointe
let queued = null; // partie finie dont le résultat est dans la file des profils

// Branchements posés par app.js (rendu, animations, vues).
const hooks = {
  render: () => {},
  announce: () => {},
  onAct: () => {}, // juste avant l'enregistrement d'un coup (la vue de jeu oublie son mode « choix de face »)
  onUndo: () => {}, // annulation (locale ou de la table) : couper les animations, reposer les dés
  onLive: () => {}, // la table en direct a changé (statut, appareils)
  onPane: () => {}, // panneau ouvert / fermé (onglet actif)
  panes: {}, // nom -> vue de panneau { render(game, core, arg), after?, sync? }
};
export function configure(h) {
  Object.assign(hooks, h);
}

export const getGame = () => game;
export const getHistory = () => history;
export const getSetup = () => setup;
export function setSetup(s) {
  setup = normaliseSetup(s);
  S.saveSetup(setup);
  return setup;
}
export const lastOrigin = () => origin;
/** Le coup à jouer revient à une personne devant un appareil (pas un bot, partie en cours). */
export const isLocalTurn = () => !!game && game.phase !== 'over' && !BOT.botToPlay(game);

/** Reprise au démarrage (partie sauvegardée sur l'appareil). */
export function restore(saved) {
  if (!saved) return;
  game = saved.game;
  history = saved.history;
}

/* ------------------------------------------------------------------ */
/* Profils partagés (js/profiles.js, chargé à part : l'app joue sans)  */
/* ------------------------------------------------------------------ */

let PM = null;
const warn = (what, e) => console.warn(`[profils] ${what}`, e);
function call(name, dflt, args) {
  const f = PM?.[name];
  if (typeof f !== 'function') return dflt;
  try {
    return f(...args);
  } catch (e) {
    warn(name, e);
    return dflt;
  }
}
const sync = (name, dflt) => (...args) => call(name, dflt, args);
const later = (name) => (...args) =>
  Promise.resolve()
    .then(() => call(name, null, args))
    .catch((e) => {
      warn(name, e);
      return null;
    });

export const profiles = {
  get ready() {
    return !!PM;
  },
  list: sync('list', []),
  get: sync('get', null),
  byName: sync('byName', null),
  resultFor: sync('resultFor', null),
  pending: sync('pending', 0),
  syncInfo: sync('syncInfo', null), // { at, rev } : dernière synchronisation réussie
  queueResult: sync('queueResult', undefined),
  cancelResult: sync('cancelResult', undefined),
  refresh: later('refresh'),
  ensure: later('ensure'),
  patch: later('patch'),
  flush: later('flush'),
  migrateRoster: later('migrateRoster'),
};

/** Charge le module des profils ; onChange à chaque mise à jour du cache ou de la file d'envoi. */
export async function loadProfiles(onChange) {
  try {
    const m = await import('./profiles.js');
    PM = m.default && typeof m.default.list === 'function' ? m.default : m;
    call('init', null, [{ onChange }]);
    return true;
  } catch (e) {
    PM = null;
    warn('module indisponible, trophées désactivés', e);
    return false;
  }
}

/** Joueurs à la mise en route : profil connu (pid) ou invité (nom laissé vide). */
function identities(names) {
  const guests = names.map((_, i) => !setup.bots[i] && !setup.names[i].trim());
  const pids = names.map((n, i) => (setup.bots[i] || guests[i] ? null : profiles.byName(n)?.id ?? null));
  return { pids, guests };
}

/* ------------------------------------------------------------------ */
/* Coups, annulation, enregistrement                                   */
/* ------------------------------------------------------------------ */

/** Enregistre l'état (appareil, parties passées, résultat à envoyer) puis redessine. */
function commit() {
  S.saveGame(game, history);
  if (game?.phase === 'over') {
    S.upsertPast(game);
    S.rememberPlayers(game.players.filter((p) => !p.bot).map((p) => p.name));
    if (queued !== game.id) {
      queued = game.id;
      profiles.queueResult(game);
    }
  } else if (game?.id) {
    // fin de partie annulée : on la retire de l'historique et de la file d'envoi
    if (S.removePast(game.id) || queued === game.id) profiles.cancelResult(game.id);
    if (queued === game.id) queued = null;
  }
  render();
}

export function render() {
  hooks.render();
}

export function act(fn, ...args) {
  const next = fn(game, ...args);
  if (next === game) return false;
  origin = BOT.botToPlay(game) ? 'bot' : 'local';
  hooks.onAct();
  history.push(game);
  game = next;
  live.send({ type: 'act', game });
  commit();
  hooks.announce(game.last);
  return true;
}

export function canUndo() {
  return history.length > 0 || (live.active && live.status === 'online' && live.canUndo);
}

export function undo() {
  if (!canUndo()) return;
  // On remonte jusqu'au dernier geste d'un humain (sinon le bot rejouerait aussitôt).
  do {
    if (history.length) game = history.pop();
    live.send({ type: 'undo' });
  } while (history.length && BOT.botToPlay(game));
  origin = 'local';
  hideToast();
  hooks.onUndo();
  commit();
  toast(`<p class="t-main">Action annulée</p>`, 'info', 1100);
}

/** Remplace la partie pour toute la table (nouvelle partie, revanche, abandon). */
export function resetGame(next) {
  if (next?.players.some((p) => p.bot)) next = { ...next, host: live.clientId };
  game = next;
  history = [];
  origin = 'local';
  if (game && !live.active) live.join(newCode());
  live.send({ type: 'reset', game });
  commit();
}

export function startGame() {
  const names = placeholders(setup.names, setup.bots).map((n, i) => G.cleanName(n, i));
  S.saveSetup(setup);
  S.rememberPlayers(names.filter((_, i) => !setup.bots[i]));
  profiles.flush({ force: true });
  const { pids, guests } = identities(names);
  resetGame(
    G.newGame({ names, bots: setup.bots, pids, guests, starter: setup.starter, target: setup.target, diceCount: setup.diceCount, mode: setup.mode, virtual: setup.roll === 'app' })
  );
}

/** Reprend les joueurs et réglages d'une partie pour préparer la suivante. */
export function keepSetupFrom(g) {
  setup = normaliseSetup({ ...setup, names: g.players.map((p) => (p.guest ? '' : p.name)), bots: g.players.map((p) => p.bot ?? null), target: g.target, diceCount: g.diceCount, starter: g.starter, mode: g.mode ?? 'classic', roll: g.virtual ? 'app' : 'real' });
  S.saveSetup(setup);
}

export function quitToSetup() {
  if (game) keepSetupFrom(game);
  if (game?.phase === 'over') profiles.flush({ force: true });
  closeModal();
  closePane();
  resetGame(null);
}

export function rematch() {
  profiles.flush({ force: true });
  resetGame(G.rematch(game));
}

/* ------------------------------------------------------------------ */
/* Table en direct                                                     */
/* ------------------------------------------------------------------ */

function onTableState(msg, { mine, dropped }) {
  const changed = JSON.stringify(game) !== JSON.stringify(msg.game ?? null);
  if (!changed) {
    if (joinToast) announceJoin();
    return;
  }
  const prev = game;
  game = msg.game ?? null;
  if (!mine) history = [];
  origin = mine ? origin : 'remote';
  if (game?.current !== prev?.current || game?.phase !== prev?.phase) hooks.onAct();
  if (!game && prev) keepSetupFrom(prev);
  if (msg.op === 'undo') hooks.onUndo();
  commit();
  if (joinToast) return announceJoin();
  if (dropped) {
    quietUntil = Date.now() + 2600;
    toast(`<p class="t-main">Partie mise à jour</p><p class="t-sub">Un autre appareil a joué pendant la coupure.</p>`, 'info', 2800);
  } else if (!mine && Date.now() > quietUntil) {
    if (msg.op === 'undo') toast(`<p class="t-main">Action annulée</p>`, 'info', 1100);
    else if (msg.op === 'act' && game?.last) hooks.announce(game.last);
    else if (msg.op === 'reset') toast(`<p class="t-main">${game ? 'Nouvelle partie !' : 'Partie abandonnée'}</p>`, 'info', 1800);
  }
}

function announceJoin() {
  joinToast = false;
  toast(
    `<p class="t-main">Table ${live.code}</p><p class="t-sub">${game ? 'Vous suivez la partie en direct.' : 'En attente du lancement de la partie.'}</p>`,
    'info',
    2200
  );
}

export const live = new Live({ onState: onTableState, onChange: () => hooks.onLive() });

export function liveLabel() {
  if (!live.active) return '';
  if (live.status === 'online') return plural(Math.max(1, live.peers), 'appareil') + ' connecté' + (live.peers > 1 ? 's' : '');
  if (live.status === 'connecting') return 'Connexion…';
  return 'Hors ligne — la partie continue ici';
}

/** Ouvre une table pour cette partie (code neuf) ; la partie en cours y est envoyée. */
export function openTable() {
  if (live.active) return;
  live.join(newCode());
  if (game) live.send({ type: 'reset', game });
}

/** Rejoint une table par son code ; rend un message d'erreur, ou null. */
export function joinTable(raw) {
  const code = normaliseCode(raw);
  if (!CODE_RE.test(code)) return 'Le code fait 5 caractères (lettres et chiffres).';
  closeModal();
  closePane();
  if (live.code === code) return null;
  joinToast = true;
  live.join(code);
  render();
  return null;
}

/** Lien d'invitation ?t=CODE ouvert au démarrage. */
export function joinInvite(raw) {
  const code = normaliseCode(raw);
  if (!CODE_RE.test(code)) return false;
  if (live.code !== code) {
    joinToast = true;
    live.join(code);
  }
  return true;
}

export function leaveTable() {
  const code = live.code;
  live.leave();
  closeModal();
  closePane();
  render();
  toast(`<p class="t-main">Table ${code} quittée</p><p class="t-sub">La partie continue sur cet appareil seulement.</p>`, 'info', 2400);
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

const $toast = () => document.getElementById('toast');
let toastTimer = 0;

export function toast(html, kind = 'info', ms = 2200) {
  const el = $toast();
  if (!el) return;
  clearTimeout(toastTimer);
  el.className = `show ${kind}`;
  el.innerHTML = `<div class="toast-box">${html}</div>`;
  toastTimer = setTimeout(hideToast, ms);
}

export function hideToast() {
  const el = $toast();
  clearTimeout(toastTimer);
  if (!el || !el.className) return;
  el.className = '';
  // une fois effacée, la bulle quitte la page (Safari en gardait les coins du bord de vélin)
  toastTimer = setTimeout(() => el.replaceChildren(), 250);
}

/* ------------------------------------------------------------------ */
/* Fenêtres : feuille (#modal) et panneau (#pane)                      */
/* ------------------------------------------------------------------ */

const $modal = () => document.getElementById('modal');
const $pane = () => document.getElementById('pane');

export function openModal(html, cls = '') {
  const m = $modal();
  // sans coquille V2, un panneau vit dans la feuille : une autre feuille le remplace
  if (pane && !$pane() && !String(cls).split(' ').includes('pane')) dropPane();
  m.innerHTML = `<div class="sheet-back modal-back" data-act="close"></div>
    <div class="sheet modal-box parchment ${cls}" role="dialog" aria-modal="true">
      <button class="close modal-x icon-btn" data-act="close" aria-label="Fermer">${ico('close')}</button>
      ${html}
    </div>`;
  m.hidden = false;
  m.querySelector('.modal-x').focus({ preventScroll: true });
}

export function closeModal() {
  const m = $modal();
  if (!m) return;
  m.hidden = true;
  m.innerHTML = '';
  if (pane && !$pane()) dropPane();
}

function dropPane() {
  pane = null;
  hooks.onPane(null);
}

export const modalOpen = () => !$modal()?.hidden;

let pane = null; // { name, arg } du panneau ouvert
export const paneName = () => pane?.name ?? null;
export const paneOpen = () => !!pane;

/** Ouvre un panneau (table, classement, regles). Sans coquille V2 : dans la feuille (#modal). */
export function openPane(name, arg) {
  const view = hooks.panes[name];
  if (!view) return;
  pane = { name, arg };
  drawPane();
  hooks.onPane(name);
}

function drawPane(keepScroll = false) {
  const view = hooks.panes[pane.name];
  const inner = view.render(game, core, pane.arg);
  const el = $pane();
  if (el) {
    const body = el.querySelector('.pane-body');
    const top = keepScroll ? body?.scrollTop ?? 0 : 0;
    el.innerHTML = `<section class="pane pane-${pane.name}" role="dialog" aria-modal="false" aria-label="${esc(view.title ?? pane.name)}">
        <button class="close pane-x" data-act="close" aria-label="Fermer">${ico('close')}</button>
        <div class="pane-body">${inner}</div>
      </section>`;
    el.hidden = false;
    if (top) el.querySelector('.pane-body').scrollTop = top;
    view.after?.(el, core, pane.arg);
  } else {
    const box = $modal().querySelector('.modal-box');
    const top = keepScroll ? box?.scrollTop ?? 0 : 0;
    openModal(`<div class="pane-body">${inner}</div>`, `pane pane-${pane.name}`);
    if (top) $modal().querySelector('.modal-box').scrollTop = top;
    view.after?.($modal(), core, pane.arg);
  }
}

/** Redessine le panneau ouvert (même onglet, même défilement), s'il porte ce nom. */
export function refreshPane(name = null, arg) {
  if (!pane || (name && pane.name !== name)) return;
  if (arg !== undefined) pane.arg = arg;
  if (!$pane() && !$modal().querySelector(`.modal-box.pane-${pane.name}`)) {
    dropPane();
    return;
  }
  drawPane(true);
}

export function closePane() {
  if (!pane) return;
  pane = null;
  const el = $pane();
  if (el) {
    el.hidden = true;
    el.innerHTML = '';
  } else {
    closeModal();
  }
  hooks.onPane(null);
}

/** Fermer : la feuille d'abord, puis le panneau. */
export function closeTop() {
  if (modalOpen()) return closeModal(); // y compris un panneau logé dans la feuille
  closePane();
}

/** Les bots attendent qu'aucune fenêtre ne soit ouverte. */
export const windowOpen = () => modalOpen() || paneOpen();

/** L'objet passé aux vues (contrat de la section 7). */
export const core = {
  getGame,
  getSetup,
  setSetup,
  getHistory,
  live,
  profiles,
  act,
  undo,
  canUndo,
  resetGame,
  render,
  toast,
  hideToast,
  openModal,
  closeModal,
  openPane,
  closePane,
  refreshPane,
  paneName,
  paneOpen,
  modalOpen,
  windowOpen,
  closeTop,
  fmt,
  esc,
  plural,
  signed,
  isLocalTurn,
  lastOrigin,
  testMode,
  hasShell,
  ico,
  crest,
  vibrate,
  placeholders,
  startGame,
  rematch,
  quitToSetup,
  openTable,
  joinTable,
  leaveTable,
  liveLabel,
};
export default core;

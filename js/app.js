// Application : branche les vues sur le cœur (core.js), le rendu de #app, les bots, les annonces,
// les évènements du document, l'écran allumé, la taille de l'écran et le démarrage.
//
// Vues (contrat de la section 7) : render(game, core) -> html, after(game, core) facultatif,
// actions { 'prefixe-nom'(el, core) } fusionnées dans un seul gestionnaire de clics.
// L'écran de jeu vient de ./ui/game.js, la coquille (onglets, travées) de ./ui/shell.js.
import * as G from './game.js';
import * as A from './art.js';
import * as S from './store.js';
import { comboFx, bankFx, farkleFx, clearFx } from './fx.js';
import * as UI from './anim.js';
import * as BOT from './bot.js';
import { POWERS } from './powers.js';
import core, { configure, restore, joinInvite, loadProfiles, getGame, testMode, esc, fmt } from './core.js';
import * as setupView from './ui/setup.js';
import * as draftView from './ui/draft.js';
import * as overView from './ui/over.js';
import * as tableView from './ui/table.js';
import * as rankingView from './ui/ranking.js';
import * as rulesView from './ui/rules.js';
import * as modals from './ui/modals.js';
import * as gameScreen from './ui/game.js';
import * as shell from './ui/shell.js';
import { showPowerNotes } from './notify.js';
import { powerEventsOf } from './power-events.js';
import { stylesFor } from './dice-styles.js';

const $app = document.getElementById('app');

/* ------------------------------------------------------------------ */
/* Vues et actions                                                     */
/* ------------------------------------------------------------------ */

const gameView = gameScreen;
const notes = { showPowerNotes, powerEventsOf };

const PANES = { table: tableView, classement: rankingView, regles: rulesView };
const ACTIONS = {};
function mergeActions() {
  for (const k of Object.keys(ACTIONS)) delete ACTIONS[k];
  for (const v of [gameView, setupView, draftView, overView, tableView, rankingView, rulesView, modals]) Object.assign(ACTIONS, v.actions ?? {});
}

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

const screenOf = (g) => (!g ? 'setup' : g.phase === 'over' ? 'over' : g.phase === 'draft' ? 'draft' : 'game');
const viewOf = (screen) => ({ setup: setupView, over: overView, draft: draftView, game: gameView })[screen];

// Zones qui défilent : on garde leur position d'un rendu à l'autre du même écran (sinon un clic ramène en haut).
const SCROLLERS = ['.setup-scroll', '.p-list', '.pw-cards', '.rk-list', '.hist-body', '.setup'];
let shownScreen = null;
function setApp(html, screen) {
  const kept = SCROLLERS.map((sel) => $app.querySelector(sel)?.scrollTop ?? 0);
  $app.innerHTML = html;
  if (screen !== shownScreen) {
    $app.firstElementChild?.classList.add('screen-in');
    return;
  }
  SCROLLERS.forEach((sel, i) => {
    const el = kept[i] && $app.querySelector(sel);
    if (el) el.scrollTop = kept[i];
  });
}

function render() {
  const g = getGame();
  const screen = screenOf(g);
  const view = viewOf(screen);
  if (shownScreen === 'game' && screen !== 'game') gameView.leave?.();
  document.body.dataset.screen = screen;
  setApp(view.render(g, core), screen);
  shownScreen = screen;
  view.after?.(g, core);
  rankingView.sync(core, 'game');
  keepAwake(!!g && g.phase !== 'over');
  scheduleBot();
}

/* ---------- Bots ---------- */

let botTimer = 0;
let botFor = null;
let fast = false; // ?test=1 : bots sans attente (window.__dk.fast)

/** Temps avant le prochain geste d'un bot : laisser voir les dés rouler et les animations finir. */
function botDelay(g) {
  if (fast) return 30;
  const now = Date.now();
  const air = Math.max(0, gameView.busyUntil?.() ?? 0) - now;
  if (g.phase === 'draft') return Math.max(1100, draftView.busyUntil() - now + 900);
  const type = g.last?.type;
  const base =
    type === 'bank' || type === 'farkle' || type === 'steal' || type === 'draft-done' ? 2700
    : type === 'keep' || type === 'hot' ? (g.last.combos?.some((c) => c.dice.length >= 3) ? 2200 : 900)
    : type === 'roll' || type === 'power' || type === 'rescue' ? 700
    : 650;
  return Math.max(base, air + 650);
}

/** Si c'est à un bot de jouer, il joue son prochain geste après un temps. */
function scheduleBot() {
  const game = getGame();
  if (botTimer && botFor === game) return;
  clearTimeout(botTimer);
  botTimer = 0;
  botFor = null;
  if (!game || !BOT.botToPlay(game)) return;
  // Un seul appareil fait jouer les bots (celui qui a lancé la partie) ; les autres prennent le relais s'il se tait.
  const { live } = core;
  const host = !game.host || game.host === live.clientId || !live.active;
  botFor = game;
  botTimer = setTimeout(() => {
    botTimer = 0;
    const now = getGame();
    if (now !== botFor) return scheduleBot();
    botFor = null;
    // une fenêtre ouverte (règles, menu, panneau…) : le bot attend qu'on la ferme
    if (core.windowOpen()) {
      botTimer = setTimeout(scheduleBot, fast ? 60 : 800);
      return;
    }
    // dés encore en vol, ou posés il y a moins de 650 ms (lancer plus long que prévu : image en retard) :
    // le bot attend qu'ils soient posés, plus un temps, avant de choisir
    const wait = (gameView.busyUntil?.() ?? 0) + 650 - Date.now();
    if (!fast && wait > 0) {
      botTimer = setTimeout(scheduleBot, wait);
      return;
    }
    const m = BOT.nextMove(now);
    if (!m) return;
    const args = m.fn.startsWith('draft') ? [...m.args, Math.random] : m.args;
    if (!core.act(G[m.fn], ...args)) core.act(G.farkle);
  }, botDelay(game) + (host ? 0 : 8000));
}

/* ---------- Annonces (effets, bulles) ---------- */

function announce(ev) {
  const game = getGame();
  if (!ev || !game) return;
  const name = esc(game.players[ev.player].name);
  let noted = false;
  if (notes) {
    try {
      const list = notes.powerEventsOf(ev, game);
      if (list?.length) notes.showPowerNotes(list);
      noted = true;
    } catch (e) {
      console.warn('[notes]', e);
    }
  }
  if (ev.type === 'farkle') {
    core.hideToast();
    core.vibrate([60, 40, 120]);
    farkleFx({ name: game.players[ev.player].name, points: ev.points });
  } else if (ev.type === 'hot' || ev.type === 'keep') {
    core.hideToast();
    if (ev.type === 'hot') core.vibrate(40);
    comboFx(ev, null, stylesFor(game, ev.player));
  } else if (ev.type === 'draft-next') {
    core.toast(`<p class="t-main">À ${name} de tirer</p><p class="t-sub">Passez-lui l'appareil : 5 pouvoirs, gardez-en 3.</p>`, 'info', 2600);
  } else if (ev.type === 'draft-done') {
    core.toast(`<p class="t-main">Que la partie commence !</p><p class="t-sub">${name} lance les dés.</p>`, 'info', 2200);
  } else if (ev.type === 'draft-reroll') {
    core.toast(`<p class="t-main">Tirage relancé</p>`, 'info', 1100);
  } else if (ev.type === 'power') {
    if (noted) return;
    const P = POWERS[ev.id];
    core.toast(`<p class="t-main">${esc(P.name)}</p><p class="t-sub">${ev.on ? (P.kind === 'turn' ? 'utilisé pour ce tour' : 'utilisé pour la partie') : 'de nouveau disponible'}</p>`, 'info', 1500);
  } else if (ev.type === 'steal') {
    core.vibrate([20, 40, 20]);
    if (noted) return;
    const victim = esc(game.players[ev.from].name);
    const extra = ev.reached ? ` ${name} atteint ${fmt(game.target)} !` : '';
    core.toast(`${A.powerIcon('voleur', 'toast-ico')}<p class="t-main">Au voleur !</p><p class="t-sub">${name} prend ${fmt(ev.points)} points à ${victim}.${extra}</p>`, 'info', 2600);
  } else if (ev.type === 'rescue') {
    core.vibrate([30, 30, 60]);
    if (noted) return;
    core.toast(`${A.powerIcon(ev.id, 'toast-ico')}<p class="t-main">${esc(POWERS[ev.id].name)} !</p><p class="t-sub">Relancez tous les dés : ${fmt(ev.points)} points toujours en jeu.</p>`, 'info', 2600);
  } else if (ev.type === 'bank') {
    core.hideToast();
    core.vibrate(ev.points >= 1500 ? [40, 30, 40, 30, 80] : 30);
    const p = game.players[ev.player];
    let reached = null;
    if (ev.reached) {
      const others = G.lastTurnQueue(game).map((i) => esc(game.players[i].name));
      reached = `${name} atteint ${fmt(game.target)} !${others.length ? ` Dernier tour pour ${others.join(', ')}.` : ''}`;
    }
    const note = ev.rescue ? `sauvé par ${POWERS[ev.rescue].name}` : ev.bonus ? `dont +${fmt(ev.bonus)} de l'Usurier` : null;
    bankFx(ev, { name: p.name, total: p.score, reached, note });
  }
}

/* ---------- Table en direct, profils, panneaux ---------- */

function onLive() {
  const { live } = core;
  if (getGame()) render();
  else {
    const el = $app.querySelector('.table-banner');
    if (el) el.outerHTML = setupView.bannerHtml(core);
    const join = $app.querySelector('[data-act="setup-join"]');
    if (join && live.active) render();
  }
  tableView.sync(core);
  try {
    shell?.setLiveBadge?.({ active: live.active, status: live.status, peers: live.peers });
  } catch (e) {
    console.warn('[shell]', e);
  }
}

const dupToasted = new Set();
function onProfiles() {
  const { profiles } = core;
  // écarts de trophées reçus : gardés dans l'historique de l'appareil
  for (const g of S.loadPast().slice(0, 30)) {
    if (g.deltas) continue;
    const r = profiles.resultFor(g.id);
    if (r?.deltas) S.setPastDeltas(g.id, r.deltas);
  }
  const g = getGame();
  if (g?.phase === 'over') {
    const r = profiles.resultFor(g.id);
    if (r?.deltas) S.setPastDeltas(g.id, r.deltas);
    if (r?.duplicate && !dupToasted.has(g.id)) {
      dupToasted.add(g.id);
      core.toast(`<p class="t-main">Trophées déjà comptés</p><p class="t-sub">Le premier résultat de cette partie reste valable.</p>`, 'info', 2400);
    }
    render();
  } else if (!g && !document.activeElement?.matches?.('#app input.name')) {
    render();
  }
  rankingView.sync(core, 'profiles');
}

function onPane(name) {
  document.body.dataset.tab = name ?? 'jouer';
  try {
    shell?.setTab?.(name ?? 'jouer');
  } catch (e) {
    console.warn('[shell]', e);
  }
  if (!name) scheduleBot();
}

/** Onglets de la coquille : Jouer (menu pendant une partie), Table, Classement, Règles. */
function onTab(name) {
  if (name === 'jouer') {
    if (core.paneOpen()) core.closePane();
    else if (getGame()) modals.openMenu(core);
    return;
  }
  if (core.paneName() === name) core.closePane();
  else core.openPane(name);
}


/* ------------------------------------------------------------------ */
/* Évènements                                                          */
/* ------------------------------------------------------------------ */

document.addEventListener('click', (e) => {
  // Tirage en cours d'apparition : un toucher n'importe où affiche tout d'un coup.
  if (draftView.revealing() && e.target.closest('#app .draft')) {
    draftView.skip(core);
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  if (a === 'close') return core.closeTop();
  if (a === 'undo') return core.undo();
  ACTIONS[a]?.(el, core);
});

document.addEventListener('submit', (e) => {
  if (e.target.dataset.form !== 'table-join') return;
  e.preventDefault();
  tableView.submit(e.target, core);
});

// Saisie des noms : enregistrée à la volée, sans redessiner (le clavier reste ouvert).
document.addEventListener('input', (e) => setupView.onInput(e, core));

// Le clavier se ferme avec « Entrée / OK », ou en touchant n'importe où ailleurs.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('input.name')) {
    e.preventDefault();
    e.target.blur();
  }
  if (e.key === 'Escape' && core.windowOpen()) core.closeTop();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-act]:not(button)')) {
    e.preventDefault();
    e.target.click();
  }
});

document.addEventListener('pointerdown', (e) => {
  const active = document.activeElement;
  if (active && active.matches('input') && !e.target.closest('input')) active.blur();
  // éclat d'or au toucher des boutons
  const b = e.target.closest('.btn, .icon-btn, .plate, .seg button, .tabs button, .chip, .crown-btn, .p-crown, .pad-die, .kept, .pw-color');
  if (b && !b.disabled) UI.tapBurst(e.clientX, e.clientY, b.matches('.red, .farkle, .crimson') ? 'red' : b.matches('.green, .live-btn, .blue') ? 'blue' : 'gold');
});

document.addEventListener('focusin', (e) => {
  // Un nom déjà saisi est sélectionné : on le remplace en tapant.
  if (e.target.matches('input.name') && e.target.value) e.target.select();
});

document.addEventListener('focusout', (e) => setupView.onFocusOut(e, core));

document.getElementById('toast')?.addEventListener('click', () => core.hideToast());

/* ------------------------------------------------------------------ */
/* Écran allumé pendant la partie                                      */
/* ------------------------------------------------------------------ */

let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => (wakeLock = null));
    } else if (!on && wakeLock) {
      await wakeLock.release();
      wakeLock = null;
    }
  } catch {
    wakeLock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  const g = getGame();
  if (document.visibilityState === 'visible') keepAwake(!!g && g.phase === 'playing');
});

/* ------------------------------------------------------------------ */
/* Taille de l'écran                                                   */
/* ------------------------------------------------------------------ */

/*
 * Hauteur utile. Onglet de navigateur : innerHeight (suit le clavier et les barres). App installée :
 * rien en JS, le CSS donne 100vh / 100lvh (voir base.css, bande vide iOS).
 */
const installed = () =>
  navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
function fitViewport() {
  const root = document.documentElement;
  root.style.setProperty('--app-w', `${window.innerWidth}px`);
  // App installée : la hauteur vient du CSS (100vh / 100lvh, voir base.css). innerHeight y est trop
  // court de la barre d'état au lancement : le figer ici recréait la bande vide en bas.
  if (installed()) {
    root.style.removeProperty('--app-h');
    return;
  }
  root.style.setProperty('--app-h', `${Math.max(window.innerHeight, root.clientHeight)}px`);
}
for (const ev of ['resize', 'orientationchange', 'pageshow']) addEventListener(ev, () => requestAnimationFrame(fitViewport));
document.addEventListener('focusout', () => setTimeout(fitViewport, 300));
document.addEventListener('focusin', () => setTimeout(fitViewport, 0));
visualViewport?.addEventListener('resize', () => requestAnimationFrame(fitViewport));

/* ------------------------------------------------------------------ */
/* Démarrage                                                           */
/* ------------------------------------------------------------------ */

/** Coquille : onglets (Jouer, Table, Classement, Règles) et travées. */
function initShell() {
  try {
    shell.initShell?.({ onTab });
    shell.setTab?.(core.paneName() ?? 'jouer');
  } catch (e) {
    console.warn('[shell]', e);
  }
}

configure({
  render,
  announce,
  onAct: () => gameView.onAct?.(),
  onUndo: () => {
    clearFx();
    gameView.settle?.();
  },
  onLive,
  onPane,
  panes: PANES,
});

if (testMode) {
  // Crochet de test (?test=1) : état, coups, et bots sans attente.
  window.__dk = {
    get game() {
      return getGame();
    },
    act: (fn, ...args) => core.act(fn, ...args),
    get fast() {
      return fast;
    },
    set fast(v) {
      fast = !!v;
      clearTimeout(botTimer);
      botTimer = 0;
      botFor = null;
      scheduleBot();
    },
  };
}

async function boot() {
  restore(S.loadGame());
  // Lien d'invitation : ?t=CODE
  if (joinInvite(new URLSearchParams(location.search).get('t'))) {
    window.history.replaceState(null, '', location.pathname + (testMode ? '?test=1' : ''));
  }
  fitViewport();
  initShell();
  mergeActions();
  document.body.dataset.tab = 'jouer';
  render();
  onLive();
  document.fonts?.ready.then(() => document.body.classList.add('fonts-ok'));
  // Profils partagés (trophées) : l'app joue sans eux s'ils manquent.
  if (await loadProfiles(onProfiles)) {
    core.profiles.migrateRoster();
    onProfiles();
  }
}
boot();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Nouvelle version installée : on recharge aussitôt (la partie est sauvegardée), plus de version périmée.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  // ui/game.js attend ses modules (await de premier niveau) : « load » peut être déjà passé ici.
  const registerSW = () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
  if (document.readyState === 'complete') registerSW();
  else window.addEventListener('load', registerSW);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
  });
}

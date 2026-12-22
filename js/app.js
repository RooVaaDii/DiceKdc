// Application : branche les vues sur le cœur (core.js), le rendu de #app, les bots, les annonces,
// les évènements du document, l'écran allumé, la taille de l'écran et le démarrage.
//
// Vues : render(game, core) -> html, after(game, core) facultatif, actions { 'prefixe-nom'(el, core) }
// fusionnées dans un seul gestionnaire de clics (data-act). #app est mis à jour sur place (morph.js) :
// d'un rendu à l'autre du même écran, les nœuds inchangés restent les mêmes.
// L'écran de jeu vient de ./ui/game.js, la barre d'onglets de ./ui/shell.js, les toasts de ./ui/feedback.js.
import * as G from './game.js';
import * as S from './store.js';
import * as BOT from './bot.js';
import { POWERS } from './powers.js';
import core, { configure, restore, joinInvite, loadProfiles, getGame, testMode, fmt } from './core.js';
import * as setupView from './ui/setup.js';
import * as draftView from './ui/draft.js';
import * as campView from './ui/campaign.js';
import * as ossView from './ui/ossuaire.js';
import * as overView from './ui/over.js';
import * as tableView from './ui/table.js';
import * as rankingView from './ui/ranking.js';
import * as rulesView from './ui/rules.js';
import * as profileView from './ui/profile.js';
import * as mineView from './ui/mine.js';
import * as meView from './ui/me.js';
import * as onlineView from './ui/online.js';
import * as taunts from './ui/taunts.js';
import { revealPlayers, revealOpen } from './ui/reveal.js';
import * as modals from './ui/modals.js';
import * as gameScreen from './ui/game.js';
import * as shell from './ui/shell.js';
import { morphHtml } from './ui/morph.js';
import { powerEventsOf } from './power-events.js';
import { bankFx, farkleFx, bankBusyUntil } from './ui/bank-fx.js';
import { playIntro, introBusyUntil } from './ui/intro.js';
import * as keys from './ui/keys.js';
import { isDesk, onTier } from './ui/wide.js';
import * as nav from './ui/nav.js';

const $app = document.getElementById('app');

/* ------------------------------------------------------------------ */
/* Vues et actions                                                     */
/* ------------------------------------------------------------------ */

const gameView = gameScreen;

const PANES = { table: tableView, classement: rankingView, regles: rulesView, profil: profileView, moi: mineView };
const ACTIONS = {};
function mergeActions() {
  for (const k of Object.keys(ACTIONS)) delete ACTIONS[k];
  for (const v of [gameView, setupView, draftView, campView, overView, tableView, rankingView, rulesView, profileView, meView, modals, onlineView, taunts, ossView]) Object.assign(ACTIONS, v.actions ?? {});
}

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

// Duel en ligne (core.online, js/online/proto.js) : « adversaire trouvé » tant que la partie n'est pas arrivée, puis
// l'écran de jeu, puis la fin (phase over, même si la partie s'est arrêtée avant l'objectif : abandon, délais).
function screenOf(g) {
  const ph = core.online?.phase;
  if (ph === 'over') return 'over';
  if (ph === 'found' || (core.online?.active && !g)) return 'found';
  return !g ? 'setup' : g.phase === 'over' ? 'over' : g.phase === 'draft' ? 'draft' : g.phase === 'camp' ? 'camp' : 'game';
}
const viewOf = (screen) => ({ setup: setupView, over: overView, draft: draftView, camp: campView, game: gameView, found: onlineView.foundView })[screen];

// Zones qui défilent : la racine .screen et tout élément [data-scroll]. Les nœuds gardés par morph gardent
// leur défilement d'eux-mêmes ; s'il a fallu en recréer un, sa position est remise.
const SCROLLERS = '.screen, [data-scroll]';
let shownScreen = null;
function setApp(html, screen, tr) {
  // changement de page (js/ui/nav.js) : l'ancienne page est déjà détachée, contenu neuf, nav.finish la fait glisser
  if (tr) {
    $app.innerHTML = html;
    return;
  }
  if (screen !== shownScreen) {
    // nouvel écran : contenu neuf, fondu court
    $app.innerHTML = html;
    $app.firstElementChild?.classList.add('screen-in');
    return;
  }
  // calques d'une transition en cours : hors de #app le temps du morph (il les retirerait)
  const layers = nav.lift();
  const kept = [...$app.querySelectorAll(SCROLLERS)].map((el) => [el, el.scrollTop]);
  // même écran : mise à jour sur place
  morphHtml($app, html);
  const now = [...$app.querySelectorAll(SCROLLERS)];
  kept.forEach(([el, top], i) => {
    if (top && !el.isConnected && now[i]) now[i].scrollTop = top;
  });
  nav.drop(layers);
}

function render() {
  const g = getGame();
  const oss = ossView.active();
  const screen = oss ? 'ossuaire' : screenOf(g);
  const view = oss ? ossView : viewOf(screen);
  if (shownScreen === 'game' && screen !== 'game') gameView.leave?.();
  document.body.dataset.screen = screen;
  // retour à l'écran Jouer : le joueur de l'appareil reprend la première place
  if (screen === 'setup' && shownScreen && shownScreen !== 'setup' && !testMode) meView.ensureMe(core);
  if (shownScreen === screen) view.before?.(g, core);
  const html = view.render(g, core);
  // page de navigation qui change (accueil ↔ mode, Ossuaire…) : glissement (js/ui/nav.js)
  const tr = nav.prepare(html);
  setApp(html, screen, tr);
  const prevScreen = shownScreen;
  shownScreen = screen;
  view.after?.(g, core);
  keys.decorate();
  onlineView.sync(core);
  taunts.sync(core);
  if (prevScreen !== screen) deskScreen(screen);
  rankingView.sync(core, 'game');
  keepAwake(!!g && g.phase !== 'over');
  scheduleBot();
  askSeat();
  nav.finish(tr);
}

/** Table partagée : dès qu'un autre appareil est là, celui-ci choisit son joueur (une fois). */
let seatAsked = '';
function askSeat() {
  const g = getGame();
  if (!core.needSeat() || core.windowOpen()) return;
  const key = `${core.live.code}:${g.id}`;
  if (seatAsked === key) return;
  seatAsked = key;
  modals.openSeat(core);
}

/* ---------- Bots ---------- */

let botTimer = 0;
let botFor = null;
let fast = false; // ?test=1 : bots sans attente (window.__dk.fast)

/** Temps avant le prochain geste d'un bot : laisser voir les dés rouler et les animations finir. */
function botDelay(g) {
  if (fast) return 30;
  const now = Date.now();
  const air = Math.max(0, gameView.busyUntil?.() ?? 0, bankBusyUntil(), introBusyUntil()) - now;
  if (g.phase === 'draft') return Math.max(1100, draftView.busyUntil() - now + 900);
  // 2-2, 4-4, 6-6 au premier lancer : laisser aux joueurs le temps de crier « Trou de bite »
  if (G.canTdb(g) && g.virtual) return Math.max(4200, air + 3000);
  // une paire sur les 3 derniers dés : le temps de crier « Fion »
  if (G.canFion(g) && g.virtual) return Math.max(2800, air + 1800);
  // choix des dés : le premier peu après l'arrêt des dés, les suivants à la file, puis on garde aussitôt
  const next = BOT.nextMove(g)?.fn;
  const picking = (g.turn?.selection?.length ?? 0) > 0;
  if (next === 'toggleRolled') return picking ? 260 : Math.max(550, air + 450);
  if ((next === 'keepAndReroll' || next === 'bank') && picking) return Math.max(380, air + 200);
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
    const wait = (gameView.busyUntil?.() ?? 0) + 450 - Date.now();
    if (!fast && wait > 0) {
      botTimer = setTimeout(scheduleBot, wait);
      return;
    }
    // dés 3D encore en chargement (début de partie) : le bot attend, sinon ses dés apparaîtraient déjà posés
    if (!fast && now.virtual && gameView.diceReady && !gameView.diceReady()) {
      gameView.preload3d?.();
      botTimer = setTimeout(scheduleBot, 150);
      return;
    }
    const m = BOT.nextMove(now);
    if (!m) return;
    const args = m.fn.startsWith('draft') ? [...m.args, Math.random] : m.args;
    if (!core.act(G[m.fn], ...args)) core.act(G.farkle);
  }, botDelay(game) + (host ? 0 : 8000));
}

/* « Rien ne marque » : jamais automatique. Le joueur touche « Rien ne marque » (bouton principal) ; un pouvoir
   qui peut changer le lancer ou sauver le tour reste ainsi toujours jouable. */

/* ---------- Annonces (toasts) ---------- */

/** « Brelan de 5 : +500 », « Un 1 + Un 5 : +150 ». */
function comboLine(ev) {
  const labels = (ev.combos ?? []).map((c) => c.label).filter(Boolean);
  return `${labels.length ? labels.join(' + ') : 'Gardé'} : +${fmt(ev.points ?? 0)}`;
}

/**
 * Chaque coup annoncé (local, bot ou reçu de la table) : une ligne de toast pour le coup lui-même, puis
 * une par pouvoir déclenché (power-events.js). Textes bruts : feedback.js échappe.
 */
function announce(ev) {
  const game = getGame();
  if (!ev || !game) return;
  const name = game.players[ev.player]?.name ?? '';
  let notes = [];
  try {
    notes = powerEventsOf(ev, game) ?? [];
  } catch (e) {
    console.warn('[notes]', e);
  }
  const say = (text, opts) => core.toast(text, opts);
  if (game.campaign) campAnnounce(ev, game, say);
  if (ev.type === 'farkle') {
    core.vibrate([60, 40, 120]);
    if (ev.fion) say('Rien ne marque', { tone: 'bad', sub: ev.points ? `${name} perd ${fmt(ev.points)}` : `${name} passe son tour` });
    else farkleFx({ points: ev.points ?? 0, name });
  } else if (ev.type === 'hot' || ev.type === 'keep') {
    if (ev.type === 'hot') core.vibrate(40);
    say(comboLine(ev), { tone: 'accent', sub: ev.type === 'hot' ? 'Main chaude : relancez tous les dés' : '' });
  } else if (ev.type === 'draft-next') {
    const seated = core.mySeat() != null || core.live.takenByOthers().size > 0;
    say(`À ${name} de tirer`, { sub: seated ? '5 pouvoirs, gardez-en 3.' : "Passez-lui l'appareil : 5 pouvoirs, gardez-en 3.", ms: 2600, now: true });
  } else if (ev.type === 'draft-done') {
    say('Que la partie commence', { sub: `${name} lance les dés.`, ms: 2000, now: true });
  } else if (ev.type === 'draft-reroll') {
    say('Tirage relancé', { now: true });
  } else if (ev.type === 'power' && !notes.length) {
    const P = POWERS[ev.id];
    say(P.name, { sub: ev.on ? (P.kind === 'turn' ? 'utilisé pour ce tour' : 'utilisé pour la partie') : 'de nouveau disponible' });
  } else if (ev.type === 'steal') {
    core.vibrate([20, 40, 20]);
    if (ev.reached) say(`${name} atteint ${fmt(game.target)}`, { tone: 'good' });
  } else if (ev.type === 'rescue') {
    core.vibrate([30, 30, 60]);
  } else if (game.campaign && ['tdb', 'fion', 'bank'].includes(ev.type)) {
    // campagne : cris et frappes s'animent sur l'ennemi (ui/campaign.js)
  } else if (ev.type === 'tdb') {
    core.vibrate([40, 30, 40, 30, 120]);
    const by = game.players[ev.by]?.name ?? '';
    say('Trou de bite !', { tone: ev.reroll ? 'accent' : 'good', sub: ev.reroll ? `${name} l'a dit le premier : il rejoue` : `${by} l'a dit le premier : +${fmt(ev.points ?? 0)}${ev.reached ? `, atteint ${fmt(game.target)}` : ''}`, ms: 2400, now: true });
  } else if (ev.type === 'fion') {
    core.vibrate([40, 30, 120]);
    const by = game.players[ev.by]?.name ?? '';
    // duel en ligne : le Fion se touche (bouton), il ne se crie pas
    const first = game.online ? 'l’a touché le premier' : 'l\'a dit le premier';
    if (ev.wrong) say('Fion à tort !', { tone: 'bad', sub: ev.by === ev.player ? `${name} : pas de paire, rien ne marque${ev.points ? ` (${fmt(ev.points)} perdus)` : ''}` : `${by} : pas de paire, −${fmt(ev.penalty ?? 0)}`, ms: 2400, now: true });
    else if (ev.by === ev.player) say('Fion !', { tone: 'accent', sub: `${name} fait un brelan de ${ev.face}${ev.hot ? ' : main chaude, il relance tout' : ''}`, ms: 2400, now: true });
    else say('Fion !', { tone: 'bad', sub: `${by} ${first} : ${name} perd tout${ev.points ? ` (${fmt(ev.points)})` : ''}`, ms: 2400, now: true });
  } else if (ev.type === 'bank') {
    core.vibrate(ev.points >= 1500 ? [40, 30, 40, 30, 80] : 30);
    let sub = '';
    if (ev.reached) {
      const others = G.lastTurnQueue(game).map((i) => game.players[i].name);
      sub = `atteint ${fmt(game.target)}${others.length ? `. Dernier tour pour ${others.join(', ')}` : ''}`;
    }
    bankFx({ points: ev.points, name, total: game.players[ev.player]?.score ?? null, sub });
  }
  // pouvoirs : « Le Dragon » + « Gaspard : mise doublée : +500 »
  for (const n of notes) say(n.title, { sub: `${n.player} ${n.text}`, ms: n.rarity === 'legend' ? 2200 : 1600 });
}

/** Campagne : rien à annoncer ici. La contre-attaque sur un « rien ne marque » (et son effet : cœur perdu, bouclier,
 *  esquive, Prière) est annoncée par la séquence du combat (js/ui/campaign.js, afterFight), au moment du coup. */
function campAnnounce() {}

/* ---------- Table en direct, profils, panneaux ---------- */

function onLive() {
  const { live } = core;
  // choix du joueur ouvert : les places prises ailleurs changent en direct
  // (mise à jour sur place : même feuille, ni entrée ni fondu rejoués, focus et défilement gardés)
  if (document.querySelector('#sheet:not([hidden]) .seat-list')) modals.openSeat(core, { update: true });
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

/* ---------- Duel en ligne (js/online.js : core.online ; vues : js/ui/online.js) ---------- */

/** core.online a changé : adversaire trouvé (fenêtres refermées, l'écran du duel au premier plan), pastille de
 *  l'onglet Jouer pendant une recherche, puis redessin. */
function onOnline(kind) {
  // provocation reçue : sa bulle (hors de #app), sans redessiner l'écran
  if (kind === 'taunt') return taunts.onTaunt(core);
  // « Fion » touché trop tard (l'autre l'a touché le premier, ou la main a changé) : rien de grave, l'état fait foi
  if (kind === 'fion-late') core.toast('Trop tard !', { sub: 'La main a déjà changé.', ms: 1600 });
  const prev = onlineView.onChange(core, kind);
  const ph = core.online?.phase ?? 'idle';
  if (ph !== prev && (ph === 'found' || (ph === 'playing' && prev !== 'over'))) {
    if (core.modalOpen()) core.closeModal();
    if (core.paneOpen()) core.closePane();
  }
  try {
    shell?.setSearchBadge?.(ph === 'searching');
  } catch (e) {
    console.warn('[shell]', e);
  }
  render();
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
      core.toast('Trophées déjà comptés', { sub: 'Le premier résultat de cette partie reste valable.', ms: 2400 });
    }
    render();
  } else if (!g && !document.activeElement?.matches?.('#app input.name')) {
    render();
  }
  rankingView.sync(core, 'profiles');
  // profils arrivés ou changés : les campagnes de leurs joueurs aussi (premier lancement sur un appareil)
  core.syncCampaigns?.();
  profileView.sync(core);
  // « Qui es-tu ? » ouvert avant l'arrivée des profils : on les propose
  // (mise à jour sur place, comme le choix du joueur de la table : la feuille n'est pas reconstruite)
  if (document.querySelector('#sheet:not([hidden]) > .sheet.me-ask') && !document.activeElement?.matches?.('.me-new input')) meView.openAsk(core, { update: true });
  // « Chercher un adversaire » touché avant que le profil existe sur le serveur : la recherche part maintenant
  onlineView.afterMe(core);
  // paliers atteints pendant la partie (ou la campagne) : révélés une fois le résultat compté
  // (duel en ligne : seulement le joueur de cet appareil, pas les paliers de l'adversaire)
  if (g && (g.phase === 'over' || (g.campaign && g.phase !== 'playing' && g.phase !== 'draft'))) revealPlayers(core, g.online ? [g.players[g.online.seat]] : g.players);
}

function onPane(name) {
  document.body.dataset.tab = name ?? 'jouer';
  try {
    shell?.setTab?.(name ?? 'jouer');
  } catch (e) {
    console.warn('[shell]', e);
  }
  if (!name) {
    docked = false;
    scheduleBot();
    // ordinateur, écran Jouer : le Classement reprend sa place à droite (sauf s'il a été refermé)
    if (isDesk()) queueMicrotask(dock);
  }
}

/** Onglets de la coquille : Jouer (menu pendant une partie), Table, Classement, Règles. */
function onTab(name) {
  if (name === 'jouer') {
    // partie terminée : l'écran de fin est déjà là (Fermer / Revanche), pas de menu d'abandon
    if (core.paneOpen()) {
      dockClosing();
      core.closePane();
    } else if (getGame() && getGame().phase !== 'over') modals.openMenu(core);
    return;
  }
  // onglet déjà ouvert : on remonte en haut du panneau, sans le refermer
  if (core.paneName() === name) document.getElementById('pane')?.scrollTo({ top: 0, behavior: 'smooth' });
  else {
    if (name === 'classement') dockPref(true);
    docked = false;
    core.openPane(name);
  }
}

/* ---------- Ordinateur (js/ui/wide.js, css/wide-shell.css) ---------- */

// Classement ouvert d'office à droite de l'écran Jouer (D3) : refermable, choix gardé sur l'appareil.
const DOCK_KEY = 'des-de-taverne.classement-ouvert.v1';
let docked = false; // le panneau ouvert l'a été d'office (et non par l'onglet)
const dockWanted = () => S.read(DOCK_KEY) !== false;
function dockPref(open) {
  if (isDesk()) S.write(DOCK_KEY, !!open);
}
/** Fermeture voulue par le joueur (bouton fermer, Échap, onglet Jouer) : le Classement ne revient plus d'office. */
function dockClosing() {
  if (isDesk() && core.paneName() === 'classement' && !core.modalOpen()) dockPref(false);
}
/** Écran Jouer, aucun panneau, aucune feuille : le Classement s'ouvre à droite. */
function dock() {
  if (!isDesk() || document.body.dataset.screen !== 'setup' || core.paneOpen() || core.modalOpen() || revealOpen() || !dockWanted()) return;
  core.openPane('classement');
  docked = true;
}
/** Changement d'écran sur ordinateur : un panneau en colonne se ferme en entrant en partie (il couvrirait les
 *  boutons et ferait attendre les bots) ; de retour à l'écran Jouer, le Classement revient à droite. */
function deskScreen(screen) {
  if (!isDesk()) return;
  if (['game', 'draft', 'camp', 'found'].includes(screen) && core.paneOpen() && !core.paneIsPage()) {
    docked = false;
    core.closePane();
  }
  if (screen === 'setup') queueMicrotask(dock);
}
/** Changement de palier (fenêtre redimensionnée) : en-tête du panneau (Agrandir), écrans, Classement d'office. */
function onTierChange(now) {
  if (now !== 'desk' && docked && core.paneName() === 'classement') {
    // hors ordinateur, le panneau couvrirait l'écran Jouer : celui ouvert d'office se referme
    docked = false;
    core.closePane();
  }
  core.redrawPane();
  render();
  dock();
}


/* ------------------------------------------------------------------ */
/* Évènements                                                          */
/* ------------------------------------------------------------------ */

const LOCAL_ONLY = new Set(['game-roll', 'game-reroll', 'game-bank', 'game-farkle', 'game-clear', 'game-toggle', 'game-rescue', 'game-keep', 'game-unkeep', 'game-pick', 'draft-mark', 'draft-color', 'draft-reroll', 'draft-ok', 'menu-power-use', 'menu-power-play', 'menu-rescue', 'menu-farkle', ...campView.SEATED]);

document.addEventListener('click', (e) => {
  // Tirage en cours d'apparition : un toucher n'importe où affiche tout d'un coup.
  if (draftView.revealing() && e.target.closest('#app .draft')) {
    draftView.skip(core);
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const a = el.dataset.act;
  if (a === 'close') {
    dockClosing();
    if (document.querySelector('#sheet:not([hidden]) > .sheet.me-ask')) onlineView.dropPending();
    return core.closeTop();
  }
  if (a === 'pane-wide') return core.togglePaneWide();
  if (a === 'undo') return core.undo();
  // table partagée : les gestes du tour ne partent que de l'appareil du joueur qui joue
  if (LOCAL_ONLY.has(a) && !core.isLocalTurn()) return;
  ACTIONS[a]?.(el, core);
  // « Qui es-tu ? » ouvert par « Chercher un adversaire » : profil choisi, la recherche part ; « Plus tard », oubliée
  if (a === 'me-pick') onlineView.afterMe(core);
  else if (a === 'me-later') onlineView.dropPending();
});

document.addEventListener('submit', (e) => {
  const form = e.target.dataset.form;
  if (form === 'setup-add') {
    e.preventDefault();
    return setupView.submit(e.target, core);
  }
  if (form === 'me-new') {
    e.preventDefault();
    meView.submit(e.target, core);
    return onlineView.afterMe(core);
  }
  if (form === 'pro-rename') {
    e.preventDefault();
    return profileView.submit(e.target, core);
  }
  if (form !== 'table-join') return;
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
  if (e.key === 'Escape' && revealOpen()) return document.querySelector('.reveal .rv-skip')?.click();
  if (e.key === 'Escape' && core.windowOpen()) {
    dockClosing();
    if (document.querySelector('#sheet:not([hidden]) > .sheet.me-ask')) onlineView.dropPending();
    core.closeTop();
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-act]:not(button)')) {
    e.preventDefault();
    e.target.click();
  }
});

document.addEventListener('pointerdown', (e) => {
  const active = document.activeElement;
  if (active && active.matches('input') && !e.target.closest('input')) active.blur();
});

document.addEventListener('focusin', (e) => {
  // Un nom déjà saisi est sélectionné : on le remplace en tapant.
  if (e.target.matches('input.name') && e.target.value) e.target.select();
});

document.addEventListener('focusout', (e) => setupView.onFocusOut(e, core));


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
 * rien en JS, le CSS donne 100vh / 100lvh (voir css/app.css, bande vide iOS).
 */
const installed = () =>
  navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
function fitViewport() {
  const root = document.documentElement;
  root.style.setProperty('--app-w', `${window.innerWidth}px`);
  // App installée : la hauteur vient du CSS (100vh / 100lvh, voir css/app.css). innerHeight y est trop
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

/** Coquille : onglets (Jouer, Table, Classement, Règles). */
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
  onUndo: () => gameView.settle?.(),
  onLive,
  onLiveTaunt: () => taunts.onTaunt(core, 'table'),
  onOnline,
  onPane,
  onStart: (g) => !testMode && playIntro(g),
  panes: PANES,
});

if (testMode) {
  // Crochet de test (?test=1) : état, coups, et bots sans attente.
  window.__dk = {
    get game() {
      return getGame();
    },
    get setup() {
      return core.getSetup();
    },
    act: (fn, ...args) => core.act(fn, ...args),
    core,
    /** Changements de page et geste retour (js/ui/nav.js). */
    get nav() {
      return nav.state();
    },
    /** Duel en ligne : redessin après un changement de core.online (scripts de test qui le simulent). */
    onOnline: (kind) => onOnline(kind),
    /** Lancers animés par l'écran de jeu (nombre) : un nouveau lancer à l'écran l'augmente de 1. */
    get rollsShown() {
      return gameView.rollsShown?.() ?? 0;
    },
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
  keys.initKeys(core, { onTab });
  nav.init({ app: $app, pane: document.getElementById('pane') });
  onTier(onTierChange);
  document.body.dataset.tab = 'jouer';
  render();
  onLive();
  // Profils partagés (trophées) : l'app joue sans eux s'ils manquent.
  if (await loadProfiles(onProfiles)) {
    core.profiles.migrateRoster();
    core.shareDeviceSeals?.();
    onProfiles();
    if (!testMode) core.initCampaignSync?.();
  }
  // « Qui es-tu ? » (une fois les profils connus, pour les proposer)
  if (!testMode) {
    meView.askIfNeeded(core);
    render();
  }
}
boot();
// dés 3D chargés dès l'ouverture (au repos), pas au premier lancer : le premier lancer roule comme les autres
setTimeout(() => (window.requestIdleCallback ?? ((f) => setTimeout(f, 0)))(() => gameView.preload3d?.()), 1500);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Nouvelle version installée : on recharge aussitôt (la partie est sauvegardée), plus de version périmée.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    location.reload();
  });
  const registerSW = () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
  if (document.readyState === 'complete') registerSW();
  else window.addEventListener('load', registerSW);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
      checkStale();
    }
  });
  if (!testMode) setTimeout(checkStale, 4000);
}

/**
 * Garde-fou : si l'app tourne sur une version dont le serveur n'est plus (le cache de la version en ligne n'apparaît
 * pas dans les 25 s qui suivent, malgré la demande de mise à jour), on vide les fichiers de l'app et on recharge
 * depuis le réseau. Les données (localStorage : profil, campagnes, réglages) ne sont pas touchées. Une fois par
 * 10 minutes au plus, pour ne jamais boucler.
 */
let staleCheck = null;
function checkStale() {
  if (staleCheck || !navigator.serviceWorker?.controller || !navigator.onLine || !('caches' in window)) return;
  staleCheck = fetch('sw.js', { cache: 'no-store' })
    .then((r) => (r.ok ? r.text() : ''))
    .then((txt) => {
      const live = /const CACHE = '([^']+)'/.exec(txt)?.[1];
      if (!live) return;
      const has = () => caches.keys().then((k) => k.includes(live));
      return has().then((ok) => {
        if (ok) return;
        navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
        return new Promise((res) => setTimeout(res, 25000)).then(has).then((ok2) => {
          if (ok2) return;
          const KEY = 'des-de-taverne.reset-cache';
          if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 600000) return;
          sessionStorage.setItem(KEY, String(Date.now()));
          return navigator.serviceWorker
            .getRegistrations()
            .then((rs) => Promise.all(rs.map((r) => r.unregister())))
            .then(() => caches.keys())
            .then((ks) => Promise.all(ks.filter((k) => k.startsWith('des-de-taverne')).map((k) => caches.delete(k))))
            .then(() => location.reload());
        });
      });
    })
    .catch(() => {})
    .finally(() => {
      staleCheck = null;
    });
}

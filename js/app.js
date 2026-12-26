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
import * as ossView from './ui/ossuaire-porte.js';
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
import { bankFx, farkleFx, bankBusyUntil, BANK_ART } from './ui/bank-fx.js';
import * as IMG from './ui/images.js';
import { headUrl } from './heads.js';
import { actArt } from './ui/camp-art.js';
import { ACTS } from './campaign/data.js';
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
  Object.assign(ACTIONS, ossView.modeActions());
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
  if (prevScreen !== screen) {
    deskScreen(screen);
    prepareArt();
  }
  rankingView.sync(core, 'game');
  keepAwake(!!g && g.phase !== 'over');
  scheduleBot();
  askSeat();
  nav.finish(tr);
}

/** Images que l'écran affiché peut faire venir (js/ui/images.js), une fois l'app posée ; L'Ossuaire prépare les siennes. */
let posed = false;
function prepareArt() {
  if (!posed) return;
  if (shownScreen === 'setup') {
    const s = core.getSetup();
    IMG.ahead([...core.placeholders(s.names, s.bots).map((n) => headUrl(core.headOf(n))), ...ossView.homeArt()]);
  } else if (shownScreen === 'camp' || shownScreen === 'game') {
    const camp = getGame()?.campaign;
    IMG.ahead(camp ? actArt(ACTS[camp.act] ?? ACTS[0]) : [...BANK_ART, ...taunts.art(core)]);
  }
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
  // 3 derniers dés, avec ou sans paire : le même temps pour crier « Fion » (l'attente ne dit rien du lancer)
  const cry = BOT.fionWait(g);
  if (cry) return Math.max(cry + 1000, air + cry);
  // campagne : une paire sur les 3 derniers dés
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
    say(comboLine(ev), { tone: 'accent', sub: ev.type === 'hot' ? `Main chaude : ${game.campaign ? 'relancez' : 'relance'} tous les dés` : '' });
  } else if (ev.type === 'draft-next') {
    const seated = core.mySeat() != null || core.live.takenByOthers().size > 0;
    say(`À ${name} de tirer`, { sub: seated ? '5 pouvoirs, garde-en 3.' : "Passe-lui l'appareil : 5 pouvoirs, garde-en 3.", ms: 2600, now: true });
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
    else if (ev.undone) say('La partie continue', { sub: `${game.players[ev.from]?.name ?? ''} repasse sous ${fmt(game.target)}` });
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
    if (ev.wrong) {
      // tous ceux qui l'ont crié à tort sont punis (ev.all : les autres joueurs, s'ils sont plusieurs)
      const roller = ev.by === ev.player ? `${name}${ev.all ? '' : ' : pas de paire,'} rien ne marque${ev.points ? ` (${fmt(ev.points)} perdus)` : ''}` : '';
      const others = (ev.all ?? (roller ? [] : [{ p: ev.by, pts: ev.penalty ?? 0 }])).map((x) => `${game.players[x.p]?.name ?? ''} −${fmt(x.pts)}`);
      const sub = ev.all ? `Pas de paire : ${[...others, roller].filter(Boolean).join(', ')}` : roller || `${by} : pas de paire, −${fmt(ev.penalty ?? 0)}`;
      // repassé sous l'objectif : plus de dernier tour
      say('Fion à tort !', { tone: 'bad', sub: ev.undone ? `${sub}. Sous ${fmt(game.target)} : la partie continue` : sub, ms: ev.all || ev.undone ? 3200 : 2400, now: true });
    }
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

/** Joueurs renommés (ici ou sur un autre appareil) : habitués et écran Jouer prennent le nom actuel. Jamais en partie : un
 *  nouveau joueur a pu y reprendre l'ancien nom. */
function followRenames() {
  const renamed = S.syncRoster(core.profiles);
  if (!renamed.size) return;
  const to = new Map([...renamed].map(([a, b]) => [a.toLowerCase(), b]));
  const s = core.getSetup();
  const names = s.names.map((n, i) => (s.bots[i] ? n : to.get(n.trim().toLowerCase()) ?? n));
  if (names.every((n, i) => n === s.names[i])) return;
  // déjà là sous son nouveau nom : la place se vide plutôt que de le compter deux fois
  core.setSetup({ ...s, names: names.map((n, i) => (n !== s.names[i] && names.some((m, j) => j !== i && !s.bots[j] && m.trim().toLowerCase() === n.toLowerCase() && (j < i || m === s.names[j])) ? '' : n)) });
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
  if (!g) followRenames();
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
  if (form === 'pro-rename' || form === 'pro-code') {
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
    /** Moteur et bots : les scripts de test n'ont pas à les importer (fichiers sans nom fixe une fois l'app construite). */
    G,
    BOT,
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

/* ---------- Mise à jour de l'app ---------- */

// Nouvelle version installée : l'app se recharge à un moment calme (accueil ou fin de partie, rien d'ouvert, pas de
// duel), ou dès qu'elle passe en arrière-plan : jamais sous les doigts. La partie est sauvegardée à chaque coup ;
// l'Ossuaire ouvert se rouvre après.
const REOPEN_KEY = 'des-de-taverne.rouvrir'; // sessionStorage : 'ossuaire'
let onCalm = null; // ce qui attend un moment calme
function isCalm() {
  if (core.online?.active || core.online?.phase === 'searching') return false;
  if (document.visibilityState === 'hidden') return true;
  return (shownScreen === 'setup' || shownScreen === 'over') && !ossView.active() && !core.modalOpen() && (!core.paneOpen() || docked) && !revealOpen() && !document.activeElement?.matches?.('input, textarea');
}
function whenCalm(run) {
  if (!onCalm) {
    setInterval(tryCalm, 2000);
    document.addEventListener('visibilitychange', tryCalm);
  }
  onCalm = run;
  tryCalm();
}
function tryCalm() {
  if (!onCalm || !isCalm()) return;
  const run = onCalm;
  onCalm = () => {}; // une seule fois
  run();
}
function reload(to = ossView.active() ? 'ossuaire' : '') {
  try {
    if (to) sessionStorage.setItem(REOPEN_KEY, to);
  } catch {
    /* stockage indisponible : l'app s'ouvrira sur l'accueil */
  }
  location.reload();
}
/** Après un rechargement de mise à jour : l'Ossuaire se rouvre s'il l'était (la descente est sauvegardée à chaque geste). */
function reopenOssuaire() {
  try {
    if (sessionStorage.getItem(REOPEN_KEY) !== 'ossuaire') return;
    sessionStorage.removeItem(REOPEN_KEY);
  } catch {
    return;
  }
  if (!getGame() && !core.online?.active) ossView.open(core);
}

async function boot() {
  restore(S.loadGame());
  // Lien d'invitation : ?t=CODE
  if (joinInvite(new URLSearchParams(location.search).get('t'))) {
    window.history.replaceState(null, '', location.pathname + (testMode ? '?test=1' : ''));
  }
  fitViewport();
  initShell();
  ossView.init({ onLoad: mergeActions, onFail: ossuaireFailed });
  mergeActions();
  keys.initKeys(core, { onTab });
  nav.init({ app: $app, pane: document.getElementById('pane') });
  onTier(onTierChange);
  document.body.dataset.tab = 'jouer';
  try {
    render();
  } catch (e) {
    // la partie gardée ne s'affiche pas : mise de côté comme un état invalide (js/store.js), l'app s'ouvre sur l'accueil
    console.error('[reprise]', e);
    core.shelveGame();
    shownScreen = null;
    render();
  }
  if (S.aside) core.toast('Partie illisible', { sub: 'Elle est mise de côté : tu peux en commencer une autre.', tone: 'bad', ms: 3600 });
  onLive();
  started();
  reopenOssuaire();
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
/** Premier rendu fait : l'écran de chargement (index.html) s'efface à l'image suivante, sans jamais retenir l'app. */
function started() {
  const go = () => dispatchEvent(new Event('app-ready'));
  if (document.visibilityState === 'hidden') go();
  else requestAnimationFrame(go);
}

// Feuilles de style chargées par index.html à côté de l'écran de chargement : le premier rendu mesure la page, il les attend.
if (window.__css) await window.__css;
boot();
// Au repos : dés 3D (le premier lancer roule comme les autres), puis L'Ossuaire, puis les images de l'écran suivant.
IMG.busyIf(() => (gameView.busyUntil?.() ?? 0) > Date.now());
const idle = (fn) => (window.requestIdleCallback ?? ((f) => setTimeout(f, 0)))(fn);
setTimeout(
  () =>
    idle(async () => {
      if ((await gameView.preload3d?.()) === false) checkStale();
      idle(async () => {
        await ossView.preload();
        posed = true;
        prepareArt();
      });
    }),
  1500
);

/* ---------- Service worker (sw.js) ---------- */

const swOn = 'serviceWorker' in navigator && location.protocol !== 'file:';
// Paquet de cette page (« app-XXXX.js ») : sw.js cite ceux de la version en ligne. Absent des sources, servies telles quelles.
const ENTRY = /\/(app-[\w-]+\.js)$/.exec(import.meta.url)?.[1] ?? null;
const RETRY = [60_000, 300_000, 900_000]; // installation ratée : nouveaux essais
let swTries = 0;
const watched = new WeakSet();

/** Demande la version en ligne ; si son installation échoue, l'ancienne continue de servir et on redemande plus tard. */
function registerSW() {
  return navigator.serviceWorker
    .register('sw.js', { updateViaCache: 'none' })
    .then((r) => {
      const watch = () => {
        const sw = r.installing;
        if (!sw || watched.has(sw)) return;
        watched.add(sw);
        sw.addEventListener('statechange', () => {
          if (sw.state === 'redundant' && swTries < RETRY.length) setTimeout(registerSW, RETRY[swTries++]);
          if (sw.state === 'activated') swTries = 0;
        });
      };
      r.onupdatefound = watch;
      watch();
      return r.update();
    })
    .catch(() => {});
}
/** L'app tourne : le service worker complète les images manquantes, puis retire l'ancienne version. */
const tellReady = () => navigator.serviceWorker.controller?.postMessage({ type: 'ready', entry: ENTRY });

if (swOn) {
  let controlled = !!navigator.serviceWorker.controller; // première visite : rien à recharger
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled) return whenCalm(reload);
    controlled = true;
    tellReady();
  });
  if (document.readyState === 'complete') registerSW();
  else window.addEventListener('load', registerSW);
  setTimeout(tellReady, 6000);
  addEventListener('online', () => {
    registerSW();
    tellReady();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    registerSW();
    checkStale();
  });
  if (!testMode) setTimeout(checkStale, 4000);
}

/** sw.js en ligne : { cache, mine } (nom de son cache ; cette page en fait-elle partie ?), ou null (hors ligne). */
async function liveVersion() {
  try {
    const r = await fetch('sw.js', { cache: 'no-store' });
    const txt = r.ok ? await r.text() : '';
    const cache = /\bCACHE\s*=\s*["']([^"']+)["']/.exec(txt)?.[1];
    return cache ? { cache, mine: !ENTRY || txt.includes(ENTRY) } : null;
  } catch {
    return null;
  }
}

/** L'Ossuaire ne se charge pas : page d'une version que le serveur n'a plus, ou deuxième échec réseau revenu, on recharge
 *  (il se rouvre après). Rend vrai si l'app se recharge. */
async function ossuaireFailed(again) {
  const live = await liveVersion();
  if (!live || (live.mine && !again) || !onceIn10min('ossuaire')) return false;
  reload('ossuaire');
  return true;
}
function onceIn10min(what) {
  const KEY = `des-de-taverne.reset-${what}`;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 600000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

/**
 * Garde-fou : la version en ligne n'est pas celle de cette page, et 25 s après l'avoir demandée son cache n'existe
 * toujours pas (sw.js le crée dès le début de l'installation : une installation lente ou à reprendre ne compte pas).
 * On vide alors les fichiers de l'app et on recharge depuis le réseau, s'il répond. Les données (localStorage :
 * profil, campagnes, réglages) ne sont pas touchées. Une fois par 10 minutes au plus, pour ne jamais boucler.
 */
let staleCheck = null;
function checkStale() {
  if (!swOn || staleCheck || !navigator.serviceWorker.controller || !navigator.onLine || !('caches' in window)) return;
  const stuck = async () => {
    const live = await liveVersion();
    return !!live && !(await caches.has(live.cache));
  };
  staleCheck = (async () => {
    if (!(await stuck())) return;
    registerSW();
    await new Promise((r) => setTimeout(r, 25000));
    if (!(await stuck())) return;
    whenCalm(async () => {
      const page = await fetch('./', { cache: 'no-store' }).catch(() => null);
      if (!page?.ok || !onceIn10min('cache')) return;
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
      for (const k of await caches.keys()) if (k.startsWith('des-de-taverne')) await caches.delete(k);
      reload();
    });
  })()
    .catch(() => {})
    .finally(() => (staleCheck = null));
}

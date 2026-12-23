// Cœur de l'application : état (partie, annulation, réglages), table en direct, duel en ligne, profils partagés,
// fenêtres (feuille, panneau), notifications. Chaque vue reçoit ce module (objet `core`) et n'agit
// sur la partie qu'à travers lui. Aucun rendu d'écran ici : app.js branche les vues (configure).
import * as G from './game.js';
import * as S from './store.js';
import * as BOT from './bot.js';
import * as CAMP from './campaign/engine.js';
import * as CSTORE from './campaign/store.js';
import * as CLOUD from './campaign/cloud.js';
import { Live, newCode, normaliseCode, CODE_RE } from './live.js';
import { Online } from './online.js';
import { ERR } from './online/proto.js';
import { deviceKey, myProfileId } from './profiles.js';
import { icon } from './ui/icons.js';
import * as H from './heads.js';
import * as U from './unlocks.js';
import { toast as showToast, clearToasts } from './ui/feedback.js';
import { isDesk } from './ui/wide.js';
import { morphHtml } from './ui/morph.js';

const params = new URLSearchParams(location.search);
/** `?test=1` : crochet de test (window.__dk) et rythme rapide des bots possible. */
export const testMode = params.get('test') === '1';
/** Modes en essai (Aventure) : pré-prod (nom d'hôte « preprod ») et poste local seulement. */
export const proto = /preprod/.test(location.hostname) || ['127.0.0.1', 'localhost'].includes(location.hostname);

/** Coquille à onglets (index.html : #shell, #tabs, #pane) : les panneaux s'ouvrent dans #pane. */
export const hasShell = () => !!document.getElementById('shell');

export const DEFAULT_NAMES = ['Aldric', 'Bertille', 'Gauvain', 'Mahaut', 'Perceval', 'Ysolde'];

/* ------------------------------------------------------------------ */
/* Petits utilitaires                                                  */
/* ------------------------------------------------------------------ */

/** Nombre venu de n'importe où : un vrai nombre, sinon 0 (rien d'autre ne doit finir dans du HTML). */
export const num = (n) => Number(n) || 0;
export const fmt = (n) => num(n).toLocaleString('fr-FR').replace(/[\u202f\u00a0 ]/g, '\u00a0');
export const plural = (n, word) => `${num(n)} ${word}${num(n) > 1 ? 's' : ''}`;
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

/** Icône en ligne (js/ui/icons.js). */
export const ico = (name, cls = '') => icon(name, cls);

/** Couleur d'un joueur (profil partagé : crest 0–5 ; sinon sa place à table) : pastille .swatch .c-N. */
export function crest(index, _name = '', cls = '') {
  const i = ((index | 0) % 6 + 6) % 6;
  return `<span class="swatch crest c-${i}${cls ? ` ${cls}` : ''}" aria-hidden="true"></span>`;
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

/** Joueurs au moins : la campagne se joue aussi seul. */
export const minPlayers = (mode) => (mode === 'adventure' ? 1 : G.MIN_PLAYERS);

export function normaliseSetup(s) {
  const base = { names: ['', ''], bots: [null, null], starter: 0, target: 2000, diceCount: 6, mode: 'classic', roll: 'real' };
  if (!s || !Array.isArray(s.names)) return base;
  const names = s.names.slice(0, G.MAX_PLAYERS).map(String);
  while (names.length < minPlayers(s.mode)) names.push('');
  const bots = names.map((_, i) => (BOT.BOT_LEVELS[s.bots?.[i]] ? s.bots[i] : null));
  return {
    names,
    bots,
    starter: Math.min(Math.max(0, s.starter | 0), names.length - 1),
    target: G.TARGETS.includes(s.target) ? s.target : base.target,
    diceCount: G.DICE_COUNTS.includes(s.diceCount) ? s.diceCount : base.diceCount,
    mode: G.MODES.includes(s.mode) || s.mode === 'adventure' ? s.mode : base.mode,
    roll: s.roll === 'app' ? 'app' : 'real',
    heroic: !!s.heroic,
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
  onLiveTaunt: () => {}, // provocation reçue de la table (core.live.taunted) : sa bulle, sans redessiner
  onPane: () => {}, // panneau ouvert / fermé (onglet actif)
  onStart: () => {}, // nouvelle partie lancée sur cet appareil (annonce des adversaires)
  // duel en ligne changé (phase, état reçu, compte, connexion…) : l'app redessine. core ne redessine pas lui-même
  // pour un duel : ce crochet le fait (par défaut, render). Argument : le genre de changement (js/online.js).
  onOnline: () => render(),
  panes: {}, // nom -> vue de panneau { render(game, core, arg), after?, sync? }
};
export function configure(h) {
  Object.assign(hooks, h);
}

/** Partie affichée : pendant un duel en ligne, la vue publique du serveur (game.online = { match, seat }). */
export const getGame = () => duelGame() ?? game;
export const getHistory = () => history;
export const getSetup = () => setup;
export function setSetup(s) {
  setup = normaliseSetup(s);
  S.saveSetup(setup);
  return setup;
}
/** Données du setup indexées par joueur (normaliseSetup) : elles suivent leur joueur quand l'ordre change. */
const PER_PLAYER = ['names', 'bots'];
/**
 * Déplace le joueur `from` à la place `to` (l'ordre de la liste est l'ordre de jeu) : ses données le suivent et le
 * fanion (starter) reste sur le même joueur. Enregistré comme le reste du setup ; rend le setup.
 */
export function moveSetupPlayer(from, to) {
  const n = setup.names.length;
  if (from === to || ![from, to].every((k) => Number.isInteger(k) && k >= 0 && k < n)) return setup;
  const order = [...setup.names.keys()];
  order.splice(to, 0, ...order.splice(from, 1));
  const next = { ...setup, starter: order.indexOf(setup.starter) };
  for (const key of PER_PLAYER) next[key] = order.map((i) => setup[key][i]);
  return setSetup(next);
}
export const lastOrigin = () => origin;
/** Le coup à jouer revient à une personne devant un appareil (pas un bot, partie en cours). */
/** Joueur dont c'est le tour (le tirage des pouvoirs compris). */
export const turnSeat = (g = getGame()) => (g?.phase === 'draft' ? g.draft?.player : g?.phase === 'camp' ? g.campaign?.actor ?? null : g?.current);

/** Table partagée : joueur tenu par cet appareil (index), ou null (pas choisi, ou plusieurs joueurs ici). */
export function mySeat(g = getGame()) {
  if (g?.online) return g.online.seat; // duel en ligne : la place de cet appareil
  if (!live.active || !g || !live.seat || live.seat === '*') return null;
  const i = g.players.findIndex((p) => !p.bot && p.name === live.seat);
  return i >= 0 ? i : null;
}

/** Le coup à jouer revient à une personne devant cet appareil (pas un bot, partie en cours ; à une table
 *  partagée, le joueur choisi ici, ou un joueur qu'aucun autre appareil n'a pris). */
export function isLocalTurn() {
  if (online.active) return online.isMyTurn(); // duel : seulement quand game.current === seat (et connecté)
  if (!game || game.phase === 'over' || BOT.botToPlay(game)) return false;
  if (!live.active) return true;
  if (tableWait()) return false;
  const seat = turnSeat(game);
  if (seat == null) return true; // campagne : choix de groupe (carte, taverne…), tout le monde peut le faire
  const me = mySeat();
  if (me != null) return seat === me;
  return !live.takenByOthers().has(game.players[seat]?.name);
}

/** Table partagée à plusieurs appareils, partie à plusieurs humains : cet appareil doit choisir son joueur. */
export function needSeat() {
  if (online.active) return false;
  if (!live.active || live.status !== 'online' || live.peers < 2 || !game || game.phase === 'over') return false;
  if (game.players.filter((p) => !p.bot).length < 2 || live.seat === '*') return false;
  return mySeat() == null;
}

export function pickSeat(name) {
  live.setSeat(name);
  render();
}

/** Reprise au démarrage (partie sauvegardée sur l'appareil). */
export function restore(saved) {
  if (!saved || saved.game?.adventure) return; // ancienne Aventure (remplacée par la campagne)
  game = saved.game;
  history = saved.history;
}

/** La partie gardée ne s'affiche pas (démarrage) : mise de côté sur l'appareil, l'app repart de l'accueil. */
export function shelveGame() {
  if (live.active) live.leave(); // la table rendrait la même partie
  S.setAside();
  game = null;
  history = [];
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
  applyOnline: sync('applyOnline', false),
  queueFeat: sync('queueFeat', false),
  refresh: later('refresh'),
  ensure: later('ensure'),
  patch: later('patch'),
  remove: later('remove'),
  restore: later('restore'),
  deletedProfiles: sync('deletedProfiles', []),
  ownership: sync('ownership', { state: 'unknown', devices: null }), // profil de l'appareil : à nous, à un autre appareil
  claimProfile: later('claimProfile'),
  claimMine: later('claimMine'),
  meChanged: later('meChanged'),
  newRecoveryCode: later('newRecoveryCode'),
  keepOnlyMe: later('keepOnlyMe'),
  stats: later('stats'),
  flush: later('flush'),
  migrateRoster: later('migrateRoster'),
};

/** Charge le module des profils ; onChange à chaque mise à jour du cache ou de la file d'envoi. */
export async function loadProfiles(onChange) {
  try {
    const m = await import('./profiles.js');
    PM = m.default && typeof m.default.list === 'function' ? m.default : m;
    call('init', null, [
      {
        onChange: (kind) => {
          // profil réclamé par cet appareil : ses campagnes refusées jusque-là repartent
          if (kind === 'claim' && profiles.ownership().state === 'mine') {
            CLOUD.release();
            // la page En ligne était arrêtée sur « profil d'un autre appareil » : on peut de nouveau y chercher
            if (online.phase === 'error' && online.error === ERR.key) online.leave();
          }
          onChange(kind);
        },
      },
    ]);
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

/** Tête d'un joueur : celle de la partie, sinon celle de son nom (choix local, profil, défaut). */
export function headOf(nameOrPlayer) {
  if (nameOrPlayer && typeof nameOrPlayer === 'object') {
    if (H.isHead(nameOrPlayer.head)) return nameOrPlayer.head;
    nameOrPlayer = nameOrPlayer.name;
  }
  return H.headOf(nameOrPlayer, profiles.byName(String(nameOrPlayer ?? '').trim()));
}

/** Armoiries d'un joueur (ou d'un nom) : celles de son profil partagé, sinon celles de son nom. */
export function lookOf(nameOrPlayer) {
  const name = typeof nameOrPlayer === 'object' ? nameOrPlayer?.name : nameOrPlayer;
  const pid = typeof nameOrPlayer === 'object' ? nameOrPlayer?.pid : null;
  const p = (pid && profiles.get(pid)) || profiles.byName(String(name ?? '').trim());
  return U.lookOf(name, p);
}

/** Exploits de campagne atteints (envoyés une fois par campagne et par exploit). */
function campaignFeats(g) {
  const c = g?.campaign;
  if (!c?.id) return;
  const feats = [];
  if (c.stats?.fights > 0) feats.push('c-fight');
  if (c.stats?.bosses > 0) feats.push('c-boss');
  if (c.act > 0 || c.result === 'won') feats.push('c-act');
  if (c.result === 'won') feats.push('c-won');
  if (c.result === 'won' && c.heroic) feats.push('c-heroic');
  // sceaux brisés pendant la campagne : gardés dans le profil de chaque joueur
  for (const id of c.broken ?? []) feats.push(U.sealFeat(id));
  for (const f of feats) profiles.queueFeat(f, g.players, `${c.id}:${f}`);
}

/** Sceaux d'une campagne : ceux de l'appareil et ceux des profils de ses joueurs nommés. */
export function campSeals(names = []) {
  const all = new Set(CSTORE.seals());
  for (const n of names) for (const id of profiles.byName(String(n ?? '').trim())?.seals ?? []) all.add(id);
  return U.SEAL_IDS.filter((id) => all.has(id));
}

/** Joueurs humains nommés de la mise en route (ni bot, ni invité). */
export const setupNamed = () => setup.names.map((n) => String(n ?? '').trim()).filter((n, i) => n && !setup.bots[i]);

/**
 * Sceaux gardés sur cet appareil avant qu'ils suivent les profils : ceux des campagnes gardées vont à leurs
 * joueurs ; ceux dont la campagne a été oubliée vont aux joueurs de la prochaine campagne lancée ici.
 */
export function shareDeviceSeals(players = null) {
  for (const x of CSTORE.list()) if (x.game?.campaign) campaignFeats(x.game);
  if (!players) return;
  for (const id of CSTORE.seals()) for (const p of players) profiles.queueFeat(U.sealFeat(id), [p], `appareil:${String(p.name).trim().toLowerCase()}:${id}`);
}

/**
 * Campagnes gardées avec les profils : envoi après chaque coup, et récupération de celles du joueur de
 * l'appareil, des joueurs choisis et des joueurs des campagnes déjà là.
 */
// Récupération des campagnes : lancée à l'ouverture, au retour sur l'app, à l'arrivée des profils (app.js) et
// sur l'onglet Moi ; une même liste de profils n'est redemandée qu'après PULL_GAP.
const PULL_GAP = 15_000;
let campSync = null; // { key, at } une fois initCampaignSync appelé
export function syncCampaigns() {
  if (!campSync) return Promise.resolve(0);
  const me = S.read('des-de-taverne.moi.v1');
  // le joueur de l'appareil par son id, et par son nom (id inconnu quand il a été choisi avant l'arrivée des profils)
  const pids = [me?.id, me?.name && profiles.byName(me.name)?.id, ...setupNamed().map((n) => profiles.byName(n)?.id)];
  for (const x of CSTORE.list()) for (const p of x.game?.players ?? []) pids.push(p.pid ?? (p.name && !p.bot && !p.guest ? profiles.byName(p.name)?.id : null));
  const ids = [...new Set(pids.filter(Boolean))];
  const key = ids.join(',');
  if (key === campSync.key && Date.now() - campSync.at < PULL_GAP) return Promise.resolve(0);
  campSync = { key, at: Date.now() };
  return CLOUD.pull(ids);
}
export const forgetCampaign = (id) => CLOUD.forget(id);
export function initCampaignSync() {
  // une fois par appareil : les campagnes déjà gardées ici partent avec les profils de leurs joueurs
  // (v2 : encore une fois, pour celles refusées faute de profil connu au moment de l'envoi)
  if (!S.read('des-de-taverne.camp-migre.v2')) {
    for (const x of CSTORE.list()) CLOUD.queue(x.game);
    S.write('des-de-taverne.camp-migre.v2', 1);
  }
  campSync = { key: '', at: 0 };
  CLOUD.init({
    onChange: () => {
      render();
      if (pane?.name === 'moi') refreshPane('moi');
    },
    onFull: () => toast('Campagne gardée sur cet appareil', { sub: 'Plus de place en ligne pour ses joueurs : elle partira dès qu’il y en aura.', ms: 4200 }),
    wake: () => {
      campSync.at = 0;
      syncCampaigns();
    },
  });
  return syncCampaigns();
}

/** Choix d'une tête pour un nom : gardé sur l'appareil, envoyé au profil partagé si c'est celui de l'appareil. */
export async function pickHead(name, id) {
  if (!H.isHead(id)) return;
  H.setLocalHead(name, id);
  render();
  const p = profiles.byName(String(name ?? '').trim());
  if (!p?.id || p.id !== mePid()) return;
  const r = await profiles.patch(p.id, { head: id });
  if (r?.ok) H.clearLocalHead(name);
}

/* ------------------------------------------------------------------ */
/* Coups, annulation, enregistrement                                   */
/* ------------------------------------------------------------------ */

let fullToasted = false;
/** Stockage de l'appareil plein : dit une seule fois. */
function storageFull() {
  if (fullToasted) return;
  fullToasted = true;
  toast('Stockage plein', { tone: 'bad', sub: 'La partie continue, mais elle sera perdue si tu fermes l’app. Libère de la place sur l’appareil.', ms: 5000 });
}

/** Enregistre l'état (appareil, parties passées, résultat à envoyer) puis redessine. */
function commit() {
  let kept = S.saveGame(game, history);
  if (game?.campaign) {
    kept = CSTORE.save(game) && kept;
    CLOUD.queue(game);
    campaignFeats(game);
  }
  if (game?.phase === 'over' && !game.campaign) {
    S.upsertPast(game);
    S.rememberPlayers(game.players.filter((p) => !p.bot).map((p) => p.name));
    // duel en ligne : jamais de résultat envoyé par l'app (le serveur le poste ; `game` n'en est d'ailleurs jamais un)
    if (queued !== game.id && !game.online && !online.active) {
      queued = game.id;
      profiles.queueResult(game);
    }
  } else if (game?.id && !game.campaign) {
    // fin de partie annulée : on la retire de l'historique et de la file d'envoi
    if (S.removePast(game.id) || queued === game.id) profiles.cancelResult(game.id);
    if (queued === game.id) queued = null;
  }
  render();
  if (!kept) storageFull();
}

export function render() {
  hooks.render();
}

export function act(fn, ...args) {
  if (online.active) return actOnline(fn, args); // duel : une intention part au serveur, le moteur n'est pas appliqué ici
  if (tableWait()) return false; // table rejointe, état pas encore reçu : rien ne se joue
  let next = fn(game, ...args);
  if (next === game) return false;
  if (next?.campaign) next = CAMP.advance(next, game); // campagne : dégâts, contre-attaques, fin de manche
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
  if (online.active || tableWait()) return false; // pas d'annulation en duel, ni avant l'état de la table
  return history.length > 0 || (live.active && live.status === 'online' && live.canUndo);
}

export function undo() {
  if (!canUndo()) return;
  // On remonte jusqu'au dernier geste d'un humain (sinon le bot rejouerait aussitôt).
  do {
    const back = history.length ? history.pop() : undefined;
    if (back) game = back;
    live.send({ type: 'undo', ...(back ? { then: back } : {}) });
  } while (history.length && BOT.botToPlay(game));
  origin = 'local';
  hideToast();
  hooks.onUndo();
  commit();
  toast('Action annulée', { now: true });
}

/** Table rejointe dont l'état n'est pas encore arrivé : aucun geste (la partie d'ici n'est pas la sienne). */
export const tableWait = () => live.active && !live.synced;

/** Remplace la partie pour toute la table (nouvelle partie, revanche, abandon). Faux si la table n'a pas répondu. */
export function resetGame(next) {
  if (tableWait()) {
    toast('Connexion à la table…', { sub: 'Quitte la table (onglet Table) pour jouer seul ici.', ms: 2400, now: true });
    return false;
  }
  if (next?.players.some((p) => p.bot)) next = { ...next, host: live.clientId };
  game = next;
  history = [];
  origin = 'local';
  // pas de table d'office : seulement celle qu'on a ouverte ou rejointe (onglet Table)
  if (live.active) live.send({ type: 'reset', game });
  commit();
  return true;
}

export function startGame() {
  const names = placeholders(setup.names, setup.bots).map((n, i) => G.cleanName(n, i));
  S.saveSetup(setup);
  S.rememberPlayers(names.filter((_, i) => !setup.bots[i]));
  profiles.flush({ force: true });
  const { pids, guests } = identities(names);
  if (setup.mode === 'adventure') {
    // Campagne : les joueurs humains seulement, de 1 à 4
    const keep = names.map((n, i) => i).filter((i) => !setup.bots[i]);
    if (keep.length < 1 || keep.length > 4) {
      toast('La campagne se joue seul ou jusqu’à 4', { tone: 'bad', sub: 'Sans bot.', now: true });
      return;
    }
    const named = keep.filter((i) => !guests[i]);
    // profils des joueurs nommés créés s'il le faut : la campagne part avec eux (js/campaign/cloud.js)
    if (named.some((i) => !pids[i])) profiles.ensure(named.map((i) => names[i]));
    shareDeviceSeals(named.map((i) => ({ name: names[i], pid: pids[i] })));
    resetGame(CAMP.newCampaign({ names: keep.map((i) => names[i]), pids: keep.map((i) => pids[i]), guests: keep.map((i) => guests[i]), virtual: setup.roll === 'app', seals: campSeals(named.map((i) => names[i])), heroic: !!setup.heroic }));
    return;
  }
  const ok = resetGame(
    G.newGame({ names, bots: setup.bots, pids, guests, heads: names.map((n) => headOf(n)), starter: setup.starter, target: setup.target, diceCount: setup.diceCount, mode: setup.mode, virtual: setup.roll === 'app' })
  );
  if (ok) hooks.onStart(game);
}

/** Reprend les joueurs et réglages d'une partie pour préparer la suivante. */
export function keepSetupFrom(g) {
  setup = normaliseSetup({ ...setup, names: g.players.map((p) => (p.guest ? '' : p.name)), bots: g.players.map((p) => p.bot ?? null), target: g.target, diceCount: g.diceCount, starter: g.starter, mode: g.campaign ? 'adventure' : g.mode ?? 'classic', roll: g.virtual ? 'app' : 'real' });
  S.saveSetup(setup);
}

export function quitToSetup() {
  if (online.active) {
    // duel : on ne le quitte qu'une fois fini (pendant la partie, il faut abandonner : online.resign())
    if (!online.leave()) return;
    closeModal();
    closePane();
    return;
  }
  if (game) keepSetupFrom(game);
  if (game?.phase === 'over') profiles.flush({ force: true });
  closeModal();
  closePane();
  resetGame(null);
}

/** Reprend une campagne gardée sur cet appareil. */
export function resumeCampaign(id) {
  const g = CSTORE.get(id);
  if (!g) return toast('Campagne illisible ici', { sub: 'Elle est gardée : mets l’app à jour, puis réessaie.', tone: 'bad', ms: 2800, now: true });
  resetGame(g);
}

export function rematch() {
  if (online.active) return online.rematch(); // duel : revanche demandée au serveur
  profiles.flush({ force: true });
  if (game?.campaign) return quitToSetup();
  if (resetGame(G.rematch(game))) hooks.onStart(game);
}

/* ------------------------------------------------------------------ */
/* Table en direct                                                     */
/* ------------------------------------------------------------------ */

const DROPPED = {
  cut: ['Partie mise à jour', 'Un autre appareil a joué pendant la coupure.'],
  race: ['Partie mise à jour', 'Un autre appareil a joué en même temps.'],
  refused: ['Coup refusé par la table', 'La partie reprend où la table en est.'],
};

function onTableState(msg, { mine, dropped, why }) {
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
  try {
    commit();
  } catch (e) {
    // dernier filet : un état valide en apparence qui ne se dessine pas ne doit pas rester à l'écran ni sur l'appareil
    console.error('[table]', e);
    game = prev;
    S.saveGame(game, history);
    return onBadTable();
  }
  if (joinToast) return announceJoin();
  if (dropped) {
    quietUntil = Date.now() + 2600;
    const [text, sub] = DROPPED[why] ?? DROPPED.race;
    toast(text, { sub, ms: 2800, now: true });
  } else if (!mine && Date.now() > quietUntil) {
    if (msg.op === 'undo') toast('Action annulée', { now: true });
    else if (msg.op === 'act' && game?.last) hooks.announce(game.last);
    else if (msg.op === 'reset') toast(game ? 'Nouvelle partie' : 'Partie abandonnée', { ms: 1800, now: true });
  }
}

function announceJoin() {
  joinToast = false;
  toast(`Table ${live.code}`, { sub: game ? 'Tu suis la partie en direct.' : 'En attente du lancement de la partie.', ms: 2200, now: true });
}

/** La table porte une partie que l'app ne sait pas afficher : on la quitte, la partie d'ici reste. */
function onBadTable() {
  const code = live.code;
  joinToast = false;
  live.leave();
  render();
  toast(`Table ${code} illisible`, { sub: 'Sa partie ne peut pas s’afficher ici. Mets l’app à jour, ou ouvre une autre table.', tone: 'bad', ms: 3600, now: true });
}

/** Table ouverte sous un code déjà pris : elle a changé de code, celui déjà donné mène ailleurs. */
function onTableMoved(from, to) {
  toast(`Ta table est maintenant ${to}`, { sub: `Le code ${from} était déjà pris : donne le nouveau.`, ms: 5000, now: true });
}

/** Table effacée du serveur (30 jours sans visite) : la partie d'ici continue sans elle. */
function onTableWiped(code) {
  joinToast = false;
  render();
  toast(`Table ${code} fermée`, { sub: `Personne n’y est venu depuis 30 jours.${game ? ' La partie continue sur cet appareil.' : ''}`, ms: 4200, now: true });
}

export const live = new Live({ onState: onTableState, onChange: () => hooks.onLive(), onTaunt: () => hooks.onLiveTaunt(), onBad: onBadTable, onMoved: onTableMoved, onWiped: onTableWiped });

export function liveLabel() {
  if (!live.active) return '';
  if (live.status === 'online') return plural(Math.max(1, live.peers), 'appareil') + ' connecté' + (live.peers > 1 ? 's' : '');
  if (live.status === 'connecting') return 'Connexion…';
  if (!live.synced) return 'Hors ligne : la table n’a pas encore répondu';
  return 'Hors ligne : la partie continue ici';
}

/** Ouvre une table pour cette partie (code neuf) ; la partie en cours y est envoyée. */
export function openTable() {
  if (live.active) return;
  live.open(newCode(), game);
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
  toast(`Table ${code} quittée`, { sub: 'La partie continue sur cet appareil seulement.', ms: 2400, now: true });
}

/* ------------------------------------------------------------------ */
/* Duel en ligne (js/online.js ; contrat : js/online/proto.js)         */
/* ------------------------------------------------------------------ */

/** Profil de l'appareil (« Qui es-tu ? ») : son id, ou celui du profil qui porte son nom ; null sinon. */
export const mePid = myProfileId;

/** Gestes du moteur -> intentions du protocole. Tout autre geste est refusé en duel. */
const INTENTS = new Map([
  [G.rollDice, 'roll'],
  [G.toggleRolled, 'toggle'],
  [G.keepAndReroll, 'keep'],
  [G.bank, 'bank'],
  [G.farkle, 'farkle'],
]);

/** Duel : envoie l'intention de fn (toggle appliqué tout de suite sur place). Rend false si rien n'est parti. */
function actOnline(fn, args) {
  const a = INTENTS.get(fn);
  const g = online.game;
  if (!a || !g || !online.isMyTurn()) return false;
  // coup impossible ici (le moteur rend le même état) : inutile de le proposer au serveur
  if (a !== 'toggle' && fn(g, ...args) === g) return false;
  hooks.onAct();
  return a === 'toggle' ? online.intent('toggle', args[0]) : online.intent(a);
}

/**
 * Duel fini : gardé dans l'historique de l'appareil (Classement › Parties, étiquette « En ligne »), sans rien
 * envoyer (le serveur a noté la manche). Forfait (abandon, délais, absence) : la partie n'est pas finie au moteur,
 * le gagnant vient de `over`. Les écarts de trophées s'y ajoutent ensuite (app.js, onProfiles, via applyOnline).
 */
function rememberDuel() {
  const g = online.game;
  const o = online.over;
  if (online.phase !== 'over' || !g?.id || !o?.reason || o.reason === 'cancel') return;
  S.upsertPast({ ...g, winners: Number.isInteger(o.winner) ? [o.winner] : g.winners ?? [], online: { match: online.match, reason: o.reason } });
}

/** Changement venu de js/online.js : animations et annonces comme pour un coup reçu de la table, puis redessin. */
function onOnline(kind, info) {
  if (kind === 'over') rememberDuel();
  // refusé alors qu'on se croyait relié : détaché depuis un autre appareil. Le serveur tranche, et Moi demande le code.
  if (kind === 'error' && online.error === ERR.key && profiles.ownership().state === 'mine') profiles.claimProfile(mePid());
  const g = info?.next;
  if (info && g !== info.prev && g) {
    const p = info.prev;
    if (kind !== 'toggle' && (!p || g.id !== p.id || g.current !== p.current || g.phase !== p.phase)) hooks.onAct();
    origin = g.last && g.last.player !== online.seat ? 'remote' : 'local';
  }
  hooks.onOnline(kind);
  if (info?.announce && g?.last && duelGame() === g) hooks.announce(g.last);
}

/** Écarts de trophées reçus en fin de duel : rangés dans le cache des profils (Classement, Moi, écran de fin). */
function onOnlineResult(r) {
  rememberDuel(); // avant les écarts : app.js les range dans cette partie passée
  profiles.applyOnline({ id: r.id, players: r.players, deltas: r.deltas, winner: r.winner });
}

export const online = new Online({ onChange: onOnline, getPid: mePid, getKey: deviceKey, claim: () => (profiles.ready && profiles.ownership().state !== 'mine' ? profiles.claimMine() : null), onResult: onOnlineResult });

/** Vue publique du duel quand elle occupe l'écran de jeu (partie ou fin), sinon null. */
function duelGame() {
  return online.phase === 'playing' || online.phase === 'over' ? online.game : null;
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

/** toast(text, { tone, sub, ms, now }) et hideToast() : voir js/ui/feedback.js. */
export const toast = showToast;
export const hideToast = clearToasts;

/* ------------------------------------------------------------------ */
/* Fenêtres : feuille (#sheet) et panneau (#pane)                      */
/* ------------------------------------------------------------------ */

const $modal = () => document.getElementById('sheet');
const $pane = () => document.getElementById('pane');

/* Focus d'une feuille : retenu dedans (Tab et Maj+Tab bouclent), rendu à l'élément d'origine à la fermeture. */
let opener = null; // élément qui avait le focus avant l'ouverture (une feuille qui en remplace une autre le garde)
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function sheetFocusables() {
  const box = $modal()?.querySelector('.sheet');
  if (!box) return [];
  return [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
}
function trapTab(e) {
  if (e.key !== 'Tab' || !modalOpen()) return;
  const list = sheetFocusables();
  if (!list.length) return;
  const first = list[0];
  const lastEl = list[list.length - 1];
  const inside = $modal().contains(document.activeElement);
  if (e.shiftKey && (!inside || document.activeElement === first)) {
    e.preventDefault();
    lastEl.focus();
  } else if (!e.shiftKey && (!inside || document.activeElement === lastEl)) {
    e.preventDefault();
    first.focus();
  }
}
/** Élément encore à l'écran qui peut reprendre le focus : jamais un champ de saisie (le clavier du téléphone s'ouvrirait). */
function canRefocus(el) {
  return !!el && el.isConnected && !el.disabled && !el.matches('input, textarea, select, [contenteditable]') && !el.closest('#sheet, [hidden], [inert]') && !!el.getClientRects().length;
}
function restoreFocus() {
  const el = opener;
  opener = null;
  if (canRefocus(el)) el.focus({ preventScroll: true });
}
if (typeof document !== 'undefined') document.addEventListener('keydown', trapTab);

/** Contenu de la feuille (sous .sheet) : poignée, Fermer, puis le HTML de la vue. */
const sheetInner = (html) => `
      <span class="sheet-grab" aria-hidden="true"></span>
      <button class="sheet-x icon-btn" type="button" data-act="close" aria-label="Fermer">${ico('close')}</button>
      ${html}
    `;

/**
 * Ouvre une feuille. `update: true` : si la même feuille (mêmes classes) est déjà ouverte, elle est mise à jour sur
 * place (morphHtml) au lieu d'être recréée : même nœud .sheet, pas d'entrée ni de fondu rejoués, défilement et focus
 * gardés. Réservé aux rafraîchissements d'une feuille par l'appli (table en direct, profils arrivés) : un geste du
 * joueur qui ouvre une autre feuille sous la même classe (« confirm tdb », « cf-cry »…) la recrée toujours.
 */
export function openModal(html, cls = '', { update = false } = {}) {
  const m = $modal();
  if (update && patchModal(m, html, cls)) return;
  // sans coquille V2, un panneau vit dans la feuille : une autre feuille le remplace
  if (pane && !$pane() && !String(cls).split(' ').includes('pane')) dropPane();
  if (m.hidden) {
    const a = document.activeElement;
    opener = a && a !== document.body && !m.contains(a) ? a : null;
  }
  m.innerHTML = `<div class="sheet-back" data-act="close"></div>
    <div class="sheet ${cls}" role="dialog" aria-modal="true">${sheetInner(html)}</div>`;
  m.hidden = false;
  m.querySelector('.sheet-x').focus({ preventScroll: true });
}

/** Met à jour sur place la feuille ouverte si elle porte exactement ces classes ; false sinon (à ouvrir). */
function patchModal(m, html, cls) {
  const box = !m.hidden && m.querySelector(':scope > .sheet');
  if (!box) return false;
  const want = ['sheet', ...String(cls).split(/\s+/).filter(Boolean)];
  const has = [...box.classList];
  if (want.length !== has.length || !want.every((c) => box.classList.contains(c))) return false;
  const top = box.scrollTop;
  const a = document.activeElement;
  const inside = !!a && box.contains(a);
  morphHtml(box, sheetInner(html));
  box.scrollTop = top;
  // le focus reste sur le même bouton ; s'il a disparu ou s'est désactivé, il revient sur Fermer
  const now = document.activeElement;
  if (inside && (!now || !box.contains(now) || now.disabled)) box.querySelector('.sheet-x')?.focus({ preventScroll: true });
  return true;
}

/** La feuille qui se ferme part en copie inerte hors de #sheet (le vrai calque est libre aussitôt) et s'y enroule. */
function sheetOut(m) {
  if (m.hidden || !m.firstElementChild || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = document.createElement('div');
  g.className = 'sheet-ghost';
  g.setAttribute('aria-hidden', 'true');
  g.inert = true;
  while (m.firstChild) g.appendChild(m.firstChild);
  for (const el of g.querySelectorAll('[id]')) el.removeAttribute('id');
  document.body.appendChild(g);
  setTimeout(() => g.remove(), 260);
}

export function closeModal() {
  const m = $modal();
  if (!m) return;
  const was = !m.hidden;
  sheetOut(m);
  m.hidden = true;
  m.innerHTML = '';
  if (was) restoreFocus();
  if (pane && !$pane()) dropPane();
}

function dropPane() {
  pane = null;
  paneWide = false;
  markPaneWidth();
  hooks.onPane(null);
}

export const modalOpen = () => !$modal()?.hidden;

let pane = null; // { name, arg } du panneau ouvert
export const paneName = () => pane?.name ?? null;
export const paneOpen = () => !!pane;

/*
 * Largeur du panneau sur ordinateur (css/wide-shell.css) : <body data-pane="col"> en colonne à droite de #app,
 * "page" sur les colonnes 2 et 3 (toujours pour le Profil et Moi ; à la demande, bouton Agrandir, pour le
 * Classement et les Règles). Attribut absent quand aucun panneau n'est ouvert. Sans effet sous 1 100 px.
 */
const PAGE_PANES = new Set(['profil', 'moi']);
const WIDE_PANES = new Set(['classement', 'regles']);
let paneWide = false; // Agrandir : gardé d'un panneau à l'autre jusqu'à la fermeture
export const paneIsPage = () => !!pane && (PAGE_PANES.has(pane.name) || (paneWide && WIDE_PANES.has(pane.name)));
function markPaneWidth() {
  if (typeof document === 'undefined') return;
  if (pane) document.body.dataset.pane = paneIsPage() ? 'page' : 'col';
  else delete document.body.dataset.pane;
}
/** Bouton Agrandir / Réduire de l'en-tête du panneau (ordinateur seulement). */
function wideBtn() {
  if (!pane || !WIDE_PANES.has(pane.name) || !isDesk()) return '';
  const on = paneWide;
  const path = on ? 'M10 4v6H4M14 20v-6h6M10 10 4 4M14 14l6 6' : 'M4 10V4h6M20 14v6h-6M4 4l6 6M20 20l-6-6';
  return `<button class="pane-wide icon-btn" type="button" data-act="pane-wide" aria-pressed="${on}" aria-label="${on ? 'Réduire en colonne' : 'Agrandir en page'}" title="${on ? 'Réduire' : 'Agrandir'}"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${path}"/></svg></button>`;
}
/** Agrandir (page) ou réduire (colonne) le Classement et les Règles sur ordinateur. */
export function togglePaneWide(on = !paneWide) {
  if (!pane || !WIDE_PANES.has(pane.name)) return;
  paneWide = !!on;
  const kb = document.activeElement?.matches?.('.pane-wide');
  drawPane(true, true);
  hooks.onPane(pane.name);
  // le bouton est redessiné : au clavier, le focus le suit
  if (kb) $pane()?.querySelector('.pane-wide')?.focus({ preventScroll: true });
}
/** Redessine le panneau ouvert en entier (en-tête compris), même défilement : changement de palier. */
export function redrawPane() {
  if (pane) drawPane(true, true);
}

/** Ouvre un panneau (table, classement, regles) dans #pane (à défaut, dans la feuille #sheet). */
let paneOpener = null; // élément qui avait le focus à l'ouverture du panneau (rendu à la fermeture)
export function openPane(name, arg) {
  const view = hooks.panes[name];
  if (!view) return;
  if (!pane) {
    const a = document.activeElement;
    paneOpener = a && a !== document.body && !a.closest('#pane, #sheet') ? a : null;
  }
  pane = { name, arg };
  drawPane();
  hooks.onPane(name);
}

/** Source HTML de chaque bannière posée dans un panneau : une bannière inchangée est gardée telle quelle. */
const plateSrc = new WeakMap();
/** Clé d'une bannière : son HTML, sans les numéros d'identifiants (ar23c, ar24c…) tirés à chaque dessin. */
const plateKey = (el) => el.outerHTML.replace(/(id="|#)([A-Za-z_-]+)\d+([A-Za-z_-]*)(?=["),\s])/g, '$1$2~$3');

/**
 * Remplace le contenu d'un panneau déjà ouvert sans le recréer : pas de fondu d'entrée (#pane > .pane, css/app.css)
 * à chaque onglet, et les bannières identiques gardent leur nœud (calques composés, masques déjà décodés).
 */
function patchPaneBody(body, html) {
  const old = new Map();
  for (const el of body.querySelectorAll('.plate')) {
    const k = plateSrc.get(el);
    if (k) (old.get(k) ?? old.set(k, []).get(k)).push(el);
  }
  const t = document.createElement('template');
  t.innerHTML = html;
  for (const el of t.content.querySelectorAll('.plate')) {
    const k = plateKey(el);
    const same = old.get(k)?.shift();
    if (same) el.replaceWith(same);
    else plateSrc.set(el, k);
  }
  body.replaceChildren(t.content);
}

function markPlates(root) {
  for (const el of root.querySelectorAll('.plate')) if (!plateSrc.has(el)) plateSrc.set(el, plateKey(el));
}

function drawPane(keepScroll = false, full = false) {
  const view = hooks.panes[pane.name];
  const inner = view.render(getGame(), core, pane.arg);
  const el = $pane();
  const body = el?.querySelector(`:scope > .pane.pane-${pane.name} > .pane-body`);
  markPaneWidth();
  if (el && keepScroll && body && !el.hidden && !full) {
    const top = el.scrollTop;
    patchPaneBody(body, inner);
    el.scrollTop = top;
    view.after?.(el, core, pane.arg);
    return;
  }
  if (el) {
    const top = keepScroll ? el.scrollTop : 0;
    el.innerHTML = `<section class="pane pane-${pane.name}" role="dialog" aria-modal="false" aria-label="${esc(view.title ?? pane.name)}">
        <button class="pane-x icon-btn" type="button" data-act="close" aria-label="Fermer">${ico('close')}</button>${wideBtn()}
        <div class="pane-body">${inner}</div>
      </section>`;
    el.hidden = false;
    markPlates(el);
    el.scrollTop = top;
    view.after?.(el, core, pane.arg);
  } else {
    const box = $modal().querySelector('.sheet');
    const top = keepScroll ? box?.scrollTop ?? 0 : 0;
    openModal(`<div class="pane-body">${inner}</div>`, `pane pane-${pane.name}`);
    if (top) $modal().querySelector('.sheet').scrollTop = top;
    view.after?.($modal(), core, pane.arg);
  }
}

/** Redessine le panneau ouvert (même onglet, même défilement), s'il porte ce nom. */
export function refreshPane(name = null, arg) {
  if (!pane || (name && pane.name !== name)) return;
  if (arg !== undefined) pane.arg = arg;
  if (!$pane() && !$modal().querySelector(`.sheet.pane-${pane.name}`)) {
    dropPane();
    return;
  }
  drawPane(true);
}

export function closePane() {
  if (!pane) return;
  pane = null;
  paneWide = false;
  markPaneWidth();
  const el = $pane();
  const back = paneOpener;
  paneOpener = null;
  let lost = false;
  if (el) {
    const a = document.activeElement;
    // focus dans le panneau, ou perdu (sur téléphone, l'écran est masqué sous le panneau) alors qu'un geste l'a ouvert ;
    // pas un panneau ouvert d'office (Classement à droite sur ordinateur) que l'appli referme d'elle-même
    lost = el.contains(a) || ((!a || a === document.body) && !!back);
    el.hidden = true;
    el.innerHTML = '';
  } else {
    closeModal();
  }
  hooks.onPane(null);
  // le focus revient à ce qui a ouvert le panneau, à défaut au menu de la partie ou à l'onglet actif.
  // Après onPane : sur téléphone, l'écran (#app) n'est de nouveau affiché qu'à ce moment.
  if (lost && !modalOpen()) {
    const to = [back, document.getElementById('game-burger'), document.querySelector('#app [data-act="menu-open"]'), document.querySelector('#tabs .tab[aria-pressed="true"]')].find(canRefocus);
    to?.focus({ preventScroll: true });
  }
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
  moveSetupPlayer,
  getHistory,
  live,
  online,
  mePid,
  profiles,
  act,
  shelveGame,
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
  paneIsPage,
  togglePaneWide,
  redrawPane,
  modalOpen,
  windowOpen,
  closeTop,
  fmt,
  num,
  esc,
  plural,
  signed,
  isLocalTurn,
  turnSeat,
  mySeat,
  needSeat,
  pickSeat,
  lastOrigin,
  testMode,
  proto,
  hasShell,
  ico,
  crest,
  headOf,
  lookOf,
  pickHead,
  campSeals,
  setupNamed,
  shareDeviceSeals,
  syncCampaigns,
  forgetCampaign,
  initCampaignSync,
  vibrate,
  placeholders,
  startGame,
  rematch,
  resumeCampaign,
  quitToSetup,
  openTable,
  joinTable,
  leaveTable,
  liveLabel,
};
export default core;

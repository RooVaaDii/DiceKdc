// Sauvegarde locale de la partie et de l'historique d'annulation.
import { isPlayable } from './valid.js';

const GAME_KEY = 'des-de-taverne.partie.v1';
/** Partie illisible mise de côté au démarrage, telle quelle (gardée, jamais relue par l'app). */
const ASIDE_KEY = 'des-de-taverne.partie-ecartee.v1';
const SETUP_KEY = 'des-de-taverne.reglages.v1';
const MAX_HISTORY = 50; // annulations gardées sur l'appareil
const SHORT_HISTORY = 5; // stockage plein : la partie passe avant son historique

export function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Rend faux si rien n'a été écrit (stockage plein ou indisponible) : la partie continue en mémoire. */
export function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Partie gardée, ou null. Un état que l'app ne saurait pas afficher est mis de côté (setAside), pas effacé. */
export function loadGame() {
  const saved = read(GAME_KEY);
  if (!saved?.game) return null;
  if (!isPlayable(saved.game)) {
    setAside();
    return null;
  }
  // annulation : seulement les états sains qui précèdent la partie, sans trou
  const list = Array.isArray(saved.history) ? saved.history : [];
  let from = list.length;
  while (from > 0 && isPlayable(list[from - 1])) from--;
  return { game: saved.game, history: list.slice(from) };
}

/** Une partie a été mise de côté depuis l'ouverture de l'app. */
export let aside = false;

/** Met de côté la partie gardée (sous une autre clé) : l'app s'ouvre sur l'accueil. */
export function setAside() {
  aside = true;
  try {
    const raw = localStorage.getItem(GAME_KEY);
    localStorage.removeItem(GAME_KEY); // d'abord : le stockage est peut-être plein
    if (raw) localStorage.setItem(ASIDE_KEY, raw);
  } catch {
    /* stockage indisponible */
  }
}

/** Garde la partie ; stockage plein : avec un historique court, puis sans. Faux si la partie n'est pas gardée. */
export function saveGame(game, history) {
  if (!game) return write(GAME_KEY, null);
  return [MAX_HISTORY, SHORT_HISTORY, 0].some((n) => write(GAME_KEY, { game, history: n ? history.slice(-n) : [] }));
}

export function loadSetup() {
  return read(SETUP_KEY);
}

export function saveSetup(setup) {
  write(SETUP_KEY, setup);
}

/* ---------- Parties passées et joueurs habitués ---------- */

const PAST_KEY = 'des-de-taverne.historique.v1';
const ROSTER_KEY = 'des-de-taverne.joueurs.v1';
const LIVE_KEY = 'des-de-taverne.table.v1';
export const MAX_PAST = 100;

export function loadPast() {
  const list = read(PAST_KEY);
  return Array.isArray(list) ? list : [];
}

/** Enregistre (ou met à jour) une partie terminée. */
export function upsertPast(game) {
  const before = loadPast().find((g) => g.id === game.id);
  const entry = {
    id: game.id,
    at: game.startedAt ?? Date.now(),
    endedAt: before?.endedAt ?? Date.now(),
    ...(before?.deltas ? { deltas: before.deltas } : {}),
    target: game.target,
    diceCount: game.diceCount,
    rounds: game.round,
    mode: game.mode ?? 'classic',
    ...(game.online ? { online: game.online } : {}), // duel en ligne : { match, reason }
    winners: game.winners,
    players: game.players.map((p) => ({
      name: p.name,
      score: p.score,
      turns: p.turns,
      bestTurn: p.bestTurn,
      farkles: p.farkles,
      ...(p.bot ? { bot: p.bot } : {}),
      ...(p.pid ? { pid: p.pid } : {}),
      ...(p.guest ? { guest: true } : {}),
    })),
  };
  const list = loadPast().filter((g) => g.id !== game.id);
  list.unshift(entry);
  write(PAST_KEY, list.slice(0, MAX_PAST));
}

/** Retire une partie (si sa fin a été annulée). Rend vrai si elle y était. */
export function removePast(id) {
  const list = loadPast();
  const next = list.filter((g) => g.id !== id);
  if (next.length === list.length) return false;
  write(PAST_KEY, next);
  return true;
}

/** Ajoute à une partie passée les écarts de trophées reçus du serveur (champ facultatif `deltas`). */
export function setPastDeltas(id, deltas) {
  if (!Array.isArray(deltas)) return false;
  const list = loadPast();
  const g = list.find((x) => x.id === id);
  if (!g || JSON.stringify(g.deltas) === JSON.stringify(deltas)) return false;
  g.deltas = deltas.map(({ pid, name, before, after, delta }) => ({ pid, name, before, after, delta }));
  write(PAST_KEY, list);
  return true;
}

export function clearPast() {
  write(PAST_KEY, null);
}

export function loadRoster() {
  const list = read(ROSTER_KEY);
  return Array.isArray(list) ? list.filter((n) => typeof n === 'string') : [];
}

/** Ajoute des noms aux joueurs habitués (les plus récents en tête). */
export function rememberPlayers(names) {
  const keep = loadRoster().filter((n) => !names.some((m) => m.toLowerCase() === n.toLowerCase()));
  write(ROSTER_KEY, [...names, ...keep].slice(0, 40));
}

export function forgetPlayer(name) {
  write(ROSTER_KEY, loadRoster().filter((n) => n !== name));
}

/** Profil d'un joueur d'une partie passée : son pid, sinon celui des écarts de trophées à son nom ; null : inconnu ou invité. */
export function pastPid(g, p) {
  if (p.bot || p.guest) return null;
  return p.pid ?? g.deltas?.find((d) => String(d.name ?? '').toLowerCase() === p.name.toLowerCase())?.pid ?? null;
}

/**
 * Joueurs renommés : un habitué dont le nom n'est plus celui d'aucun profil, mais dont la dernière partie d'ici donne le
 * profil, prend le nom actuel (une seule ligne par joueur). Rend les changements : ancien nom → nouveau.
 * @param {{byName:(n:string)=>object|null, get:(id:string)=>object|null}} profiles
 */
export function syncRoster(profiles) {
  const list = loadRoster();
  const renamed = new Map();
  let past = null;
  for (const n of list) {
    if (profiles.byName(n)) continue;
    past ??= loadPast();
    for (const g of past) {
      const p = g.players?.find((x) => !x.bot && x.name.toLowerCase() === n.toLowerCase());
      if (!p) continue;
      const now = profiles.get(pastPid(g, p))?.name;
      if (now) renamed.set(n, now);
      break; // la plus récente fait foi : un invité ou un nouveau joueur a pu reprendre ce nom
    }
  }
  if (!renamed.size) return renamed;
  const seen = new Set();
  write(ROSTER_KEY, list.map((n) => renamed.get(n) ?? n).filter((n) => !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())));
  return renamed;
}

/* ---------- Table en direct ---------- */

export function loadLive() {
  return read(LIVE_KEY);
}

export function saveLive(live) {
  write(LIVE_KEY, live);
}

/* ---------- Duel en ligne (js/online.js) ---------- */

// Jeton du duel en cours, pour le reprendre après une coupure ou à la réouverture de l'app :
// { v: 1, match, ticket, seat, target, foe, at }. Effacé quand on quitte le duel.
const ONLINE_KEY = 'des-de-taverne.online.v1';

export function loadOnline() {
  return read(ONLINE_KEY);
}

export function saveOnline(value) {
  write(ONLINE_KEY, value);
}

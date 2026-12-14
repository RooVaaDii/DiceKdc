// Sauvegarde locale de la partie et de l'historique d'annulation.

const GAME_KEY = 'des-de-taverne.partie.v1';
const SETUP_KEY = 'des-de-taverne.reglages.v1';
const MAX_HISTORY = 300;

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage plein ou indisponible : la partie continue en mémoire */
  }
}

export function loadGame() {
  const saved = read(GAME_KEY);
  if (!saved || !saved.game || saved.game.v !== 1) return null;
  return { game: saved.game, history: Array.isArray(saved.history) ? saved.history : [] };
}

export function saveGame(game, history) {
  write(GAME_KEY, game ? { game, history: history.slice(-MAX_HISTORY) } : null);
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
const MAX_PAST = 100;

export function loadPast() {
  const list = read(PAST_KEY);
  return Array.isArray(list) ? list : [];
}

/** Enregistre (ou met à jour) une partie terminée. */
export function upsertPast(game) {
  const entry = {
    id: game.id,
    at: game.startedAt ?? Date.now(),
    endedAt: loadPast().find((g) => g.id === game.id)?.endedAt ?? Date.now(),
    target: game.target,
    diceCount: game.diceCount,
    rounds: game.round,
    mode: game.mode ?? 'classic',
    winners: game.winners,
    players: game.players.map((p) => ({ name: p.name, score: p.score, turns: p.turns, bestTurn: p.bestTurn, farkles: p.farkles })),
  };
  const list = loadPast().filter((g) => g.id !== game.id);
  list.unshift(entry);
  write(PAST_KEY, list.slice(0, MAX_PAST));
}

/** Retire une partie (si sa fin a été annulée). */
export function removePast(id) {
  const list = loadPast();
  const next = list.filter((g) => g.id !== id);
  if (next.length !== list.length) write(PAST_KEY, next);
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

/* ---------- Table en direct ---------- */

export function loadLive() {
  return read(LIVE_KEY);
}

export function saveLive(live) {
  write(LIVE_KEY, live);
}

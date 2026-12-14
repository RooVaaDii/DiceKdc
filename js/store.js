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

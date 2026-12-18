// Campagne legacy : ce que l'appareil garde d'une soirée à l'autre (localStorage).
//  - les campagnes en cours (l'état complet, pour reprendre plus tard), 8 au plus
//  - les sceaux brisés (débloquent classes, reliques, difficulté, acte secret dans les campagnes suivantes)
import { summary } from './engine.js';

const KEY = 'dk-campaigns';
const LEGACY = 'dk-legacy';
const MAX = 8;

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key, v) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* stockage plein ou bloqué */
  }
}

/** Campagnes gardées : [{ id, savedAt, sum, game }], la plus récente d'abord. */
export const list = () => read(KEY, []);

/** Garde l'état de la campagne (appelé à chaque coup) et les sceaux brisés. */
export function save(game) {
  if (!game?.campaign) return;
  const all = list().filter((x) => x.id !== game.campaign.id);
  all.unshift({ id: game.campaign.id, savedAt: Date.now(), sum: summary(game), game });
  write(KEY, all.slice(0, MAX));
  if (game.campaign.broken?.length) addSeals(game.campaign.broken);
}

/** Campagne reçue d'un autre appareil (js/campaign/cloud.js) : gardée telle quelle, avec son heure. */
export function put(game, savedAt) {
  if (!game?.campaign?.id) return;
  const all = list().filter((x) => x.id !== game.campaign.id);
  all.push({ id: game.campaign.id, savedAt, sum: summary(game), game });
  all.sort((a, b) => b.savedAt - a.savedAt);
  write(KEY, all.slice(0, MAX));
}

export function remove(id) {
  write(
    KEY,
    list().filter((x) => x.id !== id)
  );
}

export const get = (id) => list().find((x) => x.id === id)?.game ?? null;

/** Sceaux brisés sur cet appareil. */
export const seals = () => read(LEGACY, { seals: [] }).seals ?? [];

export function addSeals(ids) {
  const now = seals();
  const next = [...new Set([...now, ...ids])];
  if (next.length !== now.length) write(LEGACY, { ...read(LEGACY, {}), seals: next });
}

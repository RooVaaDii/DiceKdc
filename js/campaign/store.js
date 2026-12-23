// Campagne legacy : ce que l'appareil garde d'une soirée à l'autre (localStorage).
//  - les campagnes en cours (l'état complet, pour reprendre plus tard), 8 au plus ; celles reçues d'un autre appareil
//    (cloud: true) se contentent de la place qui reste : une campagne en cours jouée ici ne leur cède jamais la sienne
//  - les sceaux brisés (débloquent classes, reliques, difficulté, acte secret dans les campagnes suivantes)
import { summary } from './engine.js';
import { isPlayable, isCampSummary } from '../valid.js';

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
    return true;
  } catch {
    return false; // stockage plein ou bloqué
  }
}

/** Tout ce qui est gardé, entrées illisibles comprises (jamais effacées en réécrivant la liste). */
const all = () => {
  const v = read(KEY, []);
  return Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [];
};

/** Campagnes gardées : [{ id, savedAt, sum, game }], la plus récente d'abord (celles que l'app sait montrer). */
export const list = () => all().filter((x) => typeof x.id === 'string' && x.game?.campaign && isCampSummary(x.sum));

/** Peut céder sa place à une campagne reçue : reçue elle aussi, ou terminée. */
const yields = (x) => !!x.cloud || !!x.sum?.result;

/** Ramène la liste à MAX en retirant d'abord les plus anciennes de celles qui peuvent partir. */
function fit(items) {
  const out = [...items];
  while (out.length > MAX) {
    const i = out.findLastIndex(yields);
    out.splice(i < 0 ? out.length - 1 : i, 1);
  }
  return out;
}

/** Garde l'état de la campagne (appelé à chaque coup) et les sceaux brisés. Faux si rien n'a pu être écrit. */
export function save(game) {
  if (!game?.campaign) return true;
  const mine = { id: game.campaign.id, savedAt: Date.now(), sum: summary(game), game };
  const rest = all().filter((x) => x.id !== mine.id);
  // stockage plein : les campagnes reçues des autres appareils (le serveur les a) cèdent la place
  const ok = write(KEY, fit([mine, ...rest])) || write(KEY, fit([mine, ...rest.filter((x) => !x.cloud)]));
  if (game.campaign.broken?.length) addSeals(game.campaign.broken);
  return ok;
}

/**
 * Campagne reçue d'un autre appareil (js/campaign/cloud.js) : gardée telle quelle, avec son heure, s'il reste de la
 * place une fois les campagnes en cours d'ici servies. Vrai si elle est gardée.
 */
export function put(game, savedAt) {
  if (!game?.campaign?.id || !isPlayable(game)) return false;
  const id = game.campaign.id;
  const kept = fit([...all().filter((x) => x.id !== id), { id, savedAt, sum: summary(game), game, cloud: true }].sort((a, b) => b.savedAt - a.savedAt));
  return kept.some((x) => x.id === id) && write(KEY, kept);
}

export function remove(id) {
  write(
    KEY,
    all().filter((x) => x.id !== id)
  );
}

export const get = (id) => {
  const g = all().find((x) => x.id === id)?.game ?? null;
  return isPlayable(g) ? g : null;
};

/** Sceaux brisés sur cet appareil. */
export const seals = () => read(LEGACY, { seals: [] }).seals ?? [];

export function addSeals(ids) {
  const now = seals();
  const next = [...new Set([...now, ...ids])];
  if (next.length !== now.length) write(LEGACY, { ...read(LEGACY, {}), seals: next });
}

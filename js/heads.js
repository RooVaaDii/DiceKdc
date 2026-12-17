// Têtes de joueur : 18 capybaras costumés (img/heads/<id>.webp, tirés de tools/art/heads.py).
// Chaque nom a sa tête : celle choisie sur cet appareil (en attente d'envoi), sinon celle du profil
// partagé, sinon une tête par défaut tirée du nom (stable d'un appareil à l'autre).
import { read, write } from './store.js';

export const HEADS = [
  ['chevalier', 'Chevalier'], ['chaperon', 'Chaperon'], ['mage', 'Mage'], ['eveque', 'Évêque'], ['roi', 'Roi'], ['archer', 'Archer'],
  ['troubadour', 'Troubadour'], ['viking', 'Viking'], ['medecin', 'Médecin'], ['moine', 'Moine'], ['cuisinier', 'Cuisinier'], ['alchimiste', 'Alchimiste'],
  ['pirate', 'Pirate'], ['ombre', 'Ombre'], ['mousquetaire', 'Mousquetaire'], ['barbare', 'Barbare'], ['druide', 'Druide'], ['erudit', 'Érudit'],
].map(([id, label]) => ({ id, label }));

const IDS = new Set(HEADS.map((h) => h.id));
const KEY = 'des-de-taverne.tetes.v1'; // { clé du nom: id } choix locaux pas encore sur le serveur

export const isHead = (id) => typeof id === 'string' && IDS.has(id);
export const headUrl = (id) => `img/heads/${isHead(id) ? id : HEADS[0].id}.webp`;
const key = (name) => String(name ?? '').trim().toLowerCase();

/** Tête par défaut d'un nom : un hachage simple du nom, la même partout. */
export function defaultHead(name) {
  let h = 0;
  for (const ch of key(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return HEADS[h % HEADS.length].id;
}

/** Tête d'un nom : choix local, puis profil partagé, puis défaut. */
export function headOf(name, profile = null) {
  const local = (read(KEY) ?? {})[key(name)];
  if (isHead(local)) return local;
  if (isHead(profile?.head)) return profile.head;
  return defaultHead(name);
}

/** Retient le choix sur l'appareil (jusqu'à ce que le serveur l'ait). */
export function setLocalHead(name, id) {
  if (!key(name) || !isHead(id)) return;
  write(KEY, { ...(read(KEY) ?? {}), [key(name)]: id });
}

/** Le serveur a la tête : le choix local n'a plus à primer. */
export function clearLocalHead(name) {
  const all = read(KEY) ?? {};
  if (!(key(name) in all)) return;
  delete all[key(name)];
  write(KEY, all);
}

/** Image d'une tête, dans son médaillon (span.head). */
export const headHtml = (id, cls = '') =>
  `<span class="head${cls ? ` ${cls}` : ''}" aria-hidden="true"><img src="${headUrl(id)}" alt="" draggable="false" decoding="async"></span>`;

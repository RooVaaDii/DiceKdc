// Têtes de joueur : 18 capybaras costumés (img/heads/<id>.webp, tirés de tools/art/heads.py).
// Chaque nom a sa tête : celle choisie sur cet appareil (en attente d'envoi), sinon celle du profil
// partagé, sinon une tête par défaut tirée du nom (stable d'un appareil à l'autre).
import { read, write } from './store.js';
import { FREE_HEADS, headNeed, ownsHead, RULE } from './unlocks.js';
import { icon } from './ui/icons.js';
import { soft } from './ui/images.js';

export const HEADS = [
  ['chevalier', 'Chevalier'], ['chaperon', 'Chaperon'], ['mage', 'Mage'], ['eveque', 'Évêque'], ['roi', 'Roi'], ['archer', 'Archer'],
  ['troubadour', 'Troubadour'], ['viking', 'Viking'], ['medecin', 'Médecin'], ['moine', 'Moine'], ['cuisinier', 'Cuisinier'], ['alchimiste', 'Alchimiste'],
  ['pirate', 'Pirate'], ['ombre', 'Ombre'], ['mousquetaire', 'Mousquetaire'], ['barbare', 'Barbare'], ['druide', 'Druide'], ['erudit', 'Érudit'],
].map(([id, label]) => ({ id, label }));

const IDS = new Set(HEADS.map((h) => h.id));
const KEY = 'des-de-taverne.tetes.v1'; // { clé du nom: id } choix locaux pas encore sur le serveur

export const isHead = (id) => typeof id === 'string' && IDS.has(id);
/** Tête à l'écran : petite, décodée avec lui (decoding="async" laissait une image sans tête), en fondu si elle arrive après. */
const IMG_ATTRS = `width="256" height="256" decoding="sync" fetchpriority="high" ${soft}`;
export const headUrl = (id) => `img/heads/${isHead(id) ? id : HEADS[0].id}.webp`;
const key = (name) => String(name ?? '').trim().toLowerCase();

/** Tête par défaut d'un nom : un hachage simple du nom, parmi les têtes libres, la même partout. */
export function defaultHead(name) {
  let h = 0;
  for (const ch of key(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return FREE_HEADS[h % FREE_HEADS.length];
}

/**
 * Grille de choix des têtes : les têtes verrouillées montrent leur palier et ne se choisissent pas
 * (sauf la tête actuelle, gardée si elle a été choisie avant les déblocages).
 * @param act data-act des boutons ; extra : attributs en plus (ex. data-i)
 */
export function headGridHtml({ cur, unlocked = new Set(), act, extra = '' }) {
  return HEADS.map((h) => {
    const need = headNeed(h.id);
    const open = h.id === cur || ownsHead(h.id, unlocked);
    const lock = open ? '' : `<small class="head-need">${RULE[need]?.label ?? ''}</small>`;
    // la tête garde ses couleurs : seul un cadenas, et le palier en dessous, disent qu'elle est à débloquer
    const badge = open ? '' : `<span class="head-lock">${icon('lock')}</span>`;
    return `<button class="head-pick${open ? '' : ' is-locked'}" type="button" data-act="${act}" ${extra} data-h="${h.id}" aria-pressed="${h.id === cur}" aria-label="${h.label}${open ? '' : ` : verrouillée, ${RULE[need]?.label ?? ''}`}" ${open ? '' : 'disabled'}>${headHtml(h.id)}${badge}<span>${h.label}</span>${lock}</button>`;
  }).join('');
}

/** Tête choisissable par ce profil (ou un invité sans profil) ? */
export const canPickHead = (id, unlocked = new Set(), cur = null) => isHead(id) && (id === cur || ownsHead(id, unlocked));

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
  `<span class="head${cls ? ` ${cls}` : ''}" aria-hidden="true"><img src="${headUrl(id)}" alt="" draggable="false" ${IMG_ATTRS}></span>`;

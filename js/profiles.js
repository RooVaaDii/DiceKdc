// Profils partagés et trophées, côté app (module ES du navigateur).
//  - cache local des profils : des-de-taverne.profils.v1 = {rev, at, profiles, results} ;
//  - file d'envoi hors ligne : des-de-taverne.envois.v1 = [{op:'ensure', names} | {op:'result', gameId, body, notBefore}] ;
//  - un résultat part 5 s après la fin de partie (ou aussitôt avec flush({force:true}), et dès que l'app passe en
//    arrière-plan), pour qu'annuler le dernier coup juste après la fin ne compte pas de trophées ; cancelResult
//    le retire tant qu'il n'est pas parti ;
//  - échec réseau : l'envoi est gardé et retenté (délai croissant) ; réponse 4xx : l'envoi est abandonné.
//  - duel en ligne : rien n'est envoyé (le serveur note la partie) ; applyOnline range les écarts reçus dans `over`.
// Ce module ne dépend pas de app.js : il lit et écrit localStorage lui-même.
import { nameKey } from './elo.js';
import { gameStats } from './stats.js';

export const CACHE_KEY = 'des-de-taverne.profils.v1';
export const OUTBOX_KEY = 'des-de-taverne.envois.v1';
export const MIGRATED_KEY = 'des-de-taverne.migre.v1';
export const ROSTER_KEY = 'des-de-taverne.joueurs.v1';
export const RESULT_DELAY = 5_000;
const SYNC_EVERY = 60_000;
const RETRY_MIN = 5_000;
const RETRY_MAX = 5 * 60_000;
const MAX_RESULTS = 100;

let opts = {};
let cache = { rev: null, at: 0, profiles: [], results: {}, feats: [] };
let outbox = [];
let flushing = null;
let retryDelay = 0;
let retryTimer = null;
let dueTimer = null;
let syncTimer = null;
let listeners = null;

const now = () => (opts.now ? opts.now() : Date.now());
const store = () => opts.storage ?? globalThis.localStorage;

function read(key) {
  try {
    const raw = store()?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    if (value == null) store()?.removeItem(key);
    else store()?.setItem(key, JSON.stringify(value));
  } catch {
    /* stockage plein ou indisponible : on continue en mémoire */
  }
}

function changed(kind) {
  try {
    opts.onChange?.(kind);
  } catch (e) {
    console.error(e);
  }
}

const saveCache = () => write(CACHE_KEY, cache);
const saveOutbox = () => write(OUTBOX_KEY, outbox);

async function api(method, path, body) {
  const f = opts.fetch ?? globalThis.fetch;
  const res = await f(`${opts.base ?? ''}${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    keepalive: method !== 'GET',
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* corps vide ou non JSON */
  }
  return { status: res.status, ok: res.ok, data };
}

/** Fusionne des profils renvoyés par le serveur dans le cache. */
function mergeProfiles(list) {
  if (!Array.isArray(list) || !list.length) return;
  const byId = new Map(cache.profiles.map((p) => [p.id, p]));
  for (const p of list) {
    if (!p || !p.id) continue;
    const { existing, ...clean } = p;
    byId.set(p.id, { ...byId.get(p.id), ...clean });
  }
  cache.profiles = [...byId.values()];
}

function rememberResult(gameId, result) {
  cache.results = { ...cache.results, [gameId]: result };
  const ids = Object.keys(cache.results);
  if (ids.length > MAX_RESULTS) for (const id of ids.slice(0, ids.length - MAX_RESULTS)) delete cache.results[id];
}

/* ---------- Démarrage et synchronisation ---------- */

/**
 * @param {{onChange?:(kind:string)=>void, fetch?:Function, storage?:Storage, now?:()=>number,
 *          base?:string, auto?:boolean}} [o] auto:false = ni minuterie ni écouteurs (tests)
 */
export function init(o = {}) {
  stop();
  opts = { auto: true, ...o };
  const c = read(CACHE_KEY);
  cache = {
    rev: c && Number.isFinite(c.rev) ? c.rev : null,
    at: c?.at ?? 0,
    profiles: Array.isArray(c?.profiles) ? c.profiles : [],
    results: c && c.results && typeof c.results === 'object' ? c.results : {},
    feats: Array.isArray(c?.feats) ? c.feats : [],
  };
  const ob = read(OUTBOX_KEY);
  outbox = Array.isArray(ob) ? ob.filter((it) => it && (it.op === 'ensure' || it.op === 'result' || it.op === 'feat')) : [];
  flushing = null;
  retryDelay = 0;
  if (opts.auto && typeof window !== 'undefined') {
    const wake = () => sync();
    // app fermée ou mise de côté : le résultat en attente part tout de suite (keepalive), sinon il attendrait la réouverture
    const vis = () => (document.visibilityState === 'visible' ? sync() : outbox.some((it) => it.op === 'result') && flush({ force: true }).catch(() => {}));
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', vis);
    listeners = () => {
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', vis);
    };
    syncTimer = setInterval(sync, SYNC_EVERY);
    scheduleDue();
    sync();
  }
}

/** Arrête minuteries et écouteurs (utile aux tests). */
export function stop() {
  clearTimeout(retryTimer);
  clearTimeout(dueTimer);
  clearInterval(syncTimer);
  retryTimer = dueTimer = syncTimer = null;
  listeners?.();
  listeners = null;
}

function sync() {
  return flush()
    .then(() => refresh())
    .catch(() => {});
}

function scheduleDue() {
  if (!opts.auto) return;
  clearTimeout(dueTimer);
  const next = Math.min(...outbox.filter((it) => it.op === 'result').map((it) => it.notBefore ?? 0));
  if (Number.isFinite(next)) dueTimer = setTimeout(() => flush(), Math.max(0, next - now()) + 50);
}

function scheduleRetry() {
  retryDelay = Math.min(RETRY_MAX, retryDelay ? retryDelay * 2 : RETRY_MIN);
  if (!opts.auto) return;
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => flush(), retryDelay);
}

/* ---------- Lecture ---------- */

/** Profils en cache, trophées décroissants. */
export function list() {
  return [...cache.profiles].sort((a, b) => b.trophies - a.trophies || nameKey(a.name).localeCompare(nameKey(b.name)));
}

export function get(id) {
  return cache.profiles.find((p) => p.id === id) ?? null;
}

/** Profil dont le nom correspond (même normalisation que le serveur : sans accents, sans casse). */
export function byName(name) {
  const k = nameKey(name);
  return (k && cache.profiles.find((p) => nameKey(p.name) === k)) || null;
}

/** Nombre d'envois en attente. */
export function pending() {
  return outbox.length;
}

/** {rated, deltas, duplicate?} une fois le résultat connu, sinon null. */
export function resultFor(gameId) {
  return cache.results[gameId] ?? null;
}

/** Dernière synchronisation réussie (ms) et révision du cache. */
export function syncInfo() {
  return { at: cache.at, rev: cache.rev };
}

/* ---------- Réseau ---------- */

/** Recharge les profils (seulement s'ils ont changé depuis la révision en cache). */
export async function refresh() {
  const q = cache.rev == null ? '' : `?rev=${encodeURIComponent(cache.rev)}`;
  const r = await api('GET', `/api/profiles${q}`);
  if (!r.ok || !r.data) throw new Error(`profils : ${r.status}`);
  cache.at = now();
  if (!r.data.unchanged && Array.isArray(r.data.profiles)) {
    cache.profiles = r.data.profiles;
    cache.rev = r.data.rev;
    saveCache();
    changed('profiles');
  } else {
    cache.rev = r.data.rev;
    saveCache();
  }
  return list();
}

/**
 * Crée ou relie des profils par nom. Hors ligne, la demande attend dans la file d'envoi.
 * @returns {Promise<(object|null)[]>} les profils connus pour ces noms après l'envoi (null si inconnu)
 */
export async function ensure(names) {
  const clean = [...new Set((names ?? []).filter((n) => typeof n === 'string' && nameKey(n)))];
  if (clean.length) {
    outbox.push({ op: 'ensure', names: clean });
    saveOutbox();
    changed('outbox');
    await flush();
  }
  return clean.map((n) => byName(n));
}

/** Supprime un profil du classement partagé (en ligne uniquement). */
export async function remove(id) {
  const r = await api('DELETE', `/api/profiles/${encodeURIComponent(id)}`);
  if (r.ok || r.status === 404) {
    cache.profiles = cache.profiles.filter((p) => p.id !== id);
    cache.rev = null;
    saveCache();
    changed('profiles');
  }
  return { ok: r.ok || r.status === 404, status: r.status };
}

/** Fiche d'un profil (en ligne uniquement) : {ok, data} ou {ok:false, status}. */
export async function stats(id) {
  try {
    const r = await api('GET', `/api/profiles/${encodeURIComponent(id)}/stats`);
    return r.ok ? { ok: true, data: r.data } : { ok: false, status: r.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

/**
 * Renomme un profil ou change son écu (en ligne uniquement).
 * @returns {Promise<{ok:boolean, status:number, profile?:object, error?:string}>}
 *          409 : {ok:false, error:'name_taken', profile: le profil qui porte déjà ce nom}
 */
export async function patch(id, change) {
  const r = await api('PATCH', `/api/profiles/${encodeURIComponent(id)}`, change ?? {});
  if (r.ok && r.data?.profile) {
    mergeProfiles([r.data.profile]);
    saveCache();
    changed('profiles');
    return { ok: true, status: r.status, profile: r.data.profile };
  }
  if (r.status === 409 && r.data?.profile) mergeProfiles([r.data.profile]);
  return { ok: false, status: r.status, error: r.data?.error ?? 'error', profile: r.data?.profile };
}

/** Corps envoyé au serveur pour une partie terminée. */
export function resultBody(game, endedAt = now()) {
  return {
    v: 1,
    gameId: game.id,
    endedAt,
    mode: game.mode ?? 'classic',
    target: game.target,
    diceCount: game.diceCount,
    rounds: game.round,
    players: game.players.map((p, i) => {
      const st = p.bot ? null : gameStats(game, i); // style de jeu (js/stats.js), pour la fiche du profil
      return {
        ...(p.pid ? { pid: p.pid } : {}),
        name: p.name,
        bot: !!p.bot,
        ...(p.guest ? { guest: true } : {}),
        score: p.score,
        ...(st ? { st } : {}),
      };
    }),
  };
}

/**
 * Met en file le résultat d'une partie terminée (envoi RESULT_DELAY plus tard).
 * @returns {boolean} false si la partie n'est pas finie, ou si son résultat est déjà connu
 *          (il est alors marqué duplicate:true : « Trophées déjà comptés »).
 */
export function queueResult(game) {
  if (!game || game.phase !== 'over' || !game.id) return false;
  const known = cache.results[game.id];
  if (known) {
    if (!known.duplicate) {
      rememberResult(game.id, { ...known, duplicate: true });
      saveCache();
      changed('result');
    }
    return false;
  }
  const item = { op: 'result', gameId: game.id, body: resultBody(game), notBefore: now() + RESULT_DELAY };
  const i = outbox.findIndex((it) => it.op === 'result' && it.gameId === game.id);
  if (i >= 0) outbox[i] = item;
  else outbox.push(item);
  saveOutbox();
  changed('outbox');
  scheduleDue();
  return true;
}

/**
 * Exploit de campagne (js/unlocks.js : CAMP_FEATS) pour les joueurs nommés : envoyé dès que possible,
 * une fois par campagne et par exploit (key).
 */
export function queueFeat(feat, players, key) {
  const sent = cache.feats ?? (cache.feats = []);
  if (sent.includes(key)) return false;
  const list = (players ?? []).filter((p) => p && !p.bot && !p.guest && String(p.name ?? '').trim()).map((p) => ({ ...(p.pid ? { pid: p.pid } : {}), name: p.name }));
  if (!list.length) return false;
  sent.push(key);
  if (sent.length > 200) sent.splice(0, sent.length - 200);
  saveCache();
  outbox.push({ op: 'feat', feat, players: list.slice(0, 4) });
  saveOutbox();
  changed('outbox');
  flush().catch(() => {});
  return true;
}

/**
 * Duel en ligne terminé (message `over` de js/online.js) : le serveur a déjà noté la partie et donne les écarts de
 * trophées par place. Ils sont rangés tout de suite dans le cache, sans rien envoyer : trophées, parties et
 * victoires des deux profils (Classement, Moi), et résultat de la partie sous son id (resultFor, écran de fin).
 * Une seule fois par partie (un second `over` de la même partie ne recompte rien). La prochaine synchronisation
 * recharge la liste complète du serveur, qui fait foi.
 * @param {{id:string, players:{pid?:string, name?:string, trophies?:number}[], deltas:number[], winner?:number|null}} r
 * @returns {boolean} true si rangé maintenant
 */
export function applyOnline({ id, players, deltas, winner = null } = {}) {
  if (!id || !Array.isArray(players) || !Array.isArray(deltas) || cache.results[id]) return false;
  const rows = [];
  players.forEach((pl, i) => {
    const delta = deltas[i];
    if (!pl || !Number.isFinite(delta)) return;
    const p = (pl.pid && get(pl.pid)) || (pl.name ? byName(pl.name) : null);
    const before = Number.isFinite(p?.trophies) ? p.trophies : Number.isFinite(pl.trophies) ? pl.trophies : null;
    if (before == null) return;
    const after = before + delta;
    if (p) {
      p.trophies = after;
      p.games = (p.games ?? 0) + 1;
      if (winner === i) p.wins = (p.wins ?? 0) + 1;
    }
    rows.push({ pid: pl.pid ?? p?.id ?? null, name: pl.name ?? p?.name ?? '', before, after, delta });
  });
  if (!rows.length) return false;
  rememberResult(id, { rated: true, deltas: rows, duplicate: false, online: true });
  cache.rev = null; // forcer un rechargement complet à la prochaine synchronisation
  saveCache();
  changed('result');
  return true;
}

/** La fin de partie a été annulée avant l'envoi : retire le résultat. @returns {boolean} retiré */
export function cancelResult(gameId) {
  const before = outbox.length;
  outbox = outbox.filter((it) => !(it.op === 'result' && it.gameId === gameId));
  if (outbox.length === before) return false;
  saveOutbox();
  changed('outbox');
  scheduleDue();
  return true;
}

/**
 * Envoie la file dans l'ordre. Les résultats pas encore dus (notBefore) attendent, sauf avec force.
 * Échec réseau ou 5xx : arrêt, l'envoi reste en file et sera retenté. 4xx : l'envoi est abandonné.
 */
export function flush({ force = false } = {}) {
  if (flushing) {
    // Un envoi est déjà en cours : on le laisse finir, puis on repasse si on force.
    return force ? flushing.then(() => flush({ force })) : flushing;
  }
  flushing = run(force).finally(() => {
    flushing = null;
  });
  return flushing;
}

async function run(force) {
  let sentResult = false;
  let i = 0;
  while (i < outbox.length) {
    const it = outbox[i];
    if (it.op === 'result' && !force && (it.notBefore ?? 0) > now()) {
      i++;
      continue;
    }
    let r;
    try {
      r =
        it.op === 'ensure'
          ? await api('POST', '/api/profiles', { names: it.names })
          : it.op === 'feat'
            ? await api('POST', '/api/feats', { v: 1, feat: it.feat, players: it.players })
            : await api('POST', '/api/results', it.body);
    } catch {
      scheduleRetry();
      return false;
    }
    if (r.status >= 500 || r.status === 0) {
      scheduleRetry();
      return false;
    }
    // Retire l'élément traité (la file a pu changer pendant l'attente).
    const at = outbox.indexOf(it);
    if (at >= 0) outbox.splice(at, 1);
    if (!r.ok) {
      console.warn(`Envoi abandonné (${r.status})`, it, r.data);
    } else if (it.op === 'ensure' || it.op === 'feat') {
      mergeProfiles(r.data?.profiles);
      if (Number.isFinite(r.data?.rev) && r.data.rev !== cache.rev) cache.rev = null; // forcer un rechargement complet
      saveCache();
      changed('profiles');
    } else {
      const d = r.data ?? {};
      rememberResult(it.gameId, { rated: !!d.rated, deltas: Array.isArray(d.deltas) ? d.deltas : [], duplicate: !!d.duplicate });
      for (const x of d.deltas ?? []) {
        const p = x.pid && get(x.pid);
        if (p) p.trophies = x.after;
      }
      cache.rev = null;
      saveCache();
      sentResult = true;
      changed('result');
    }
    saveOutbox();
    changed('outbox');
  }
  retryDelay = 0;
  if (sentResult) await refresh().catch(() => {});
  scheduleDue();
  return true;
}

/* ---------- Migration des habitués de l'appareil ---------- */

/**
 * Une fois par appareil : les joueurs habitués locaux deviennent des profils partagés
 * (un nom déjà pris est le même profil). La liste locale n'est pas modifiée.
 * @param {string[]} [roster] par défaut, lue dans des-de-taverne.joueurs.v1
 * @returns {Promise<boolean>} true si la migration a été lancée maintenant
 */
export async function migrateRoster(roster) {
  if (read(MIGRATED_KEY)?.roster) return false;
  const names = Array.isArray(roster) ? roster : read(ROSTER_KEY);
  const clean = Array.isArray(names) ? names.filter((n) => typeof n === 'string' && nameKey(n)) : [];
  if (clean.length) {
    outbox.push({ op: 'ensure', names: [...new Set(clean)].slice(0, 50) });
    saveOutbox();
    changed('outbox');
  }
  // La file est conservée : marquer la migration dès la mise en file suffit (elle partira au retour du réseau).
  write(MIGRATED_KEY, { roster: true });
  if (clean.length) await flush().catch(() => {});
  return true;
}

// Campagnes gardées avec les profils (serveur, /api/campaigns) : chaque campagne d'au moins un joueur nommé
// est envoyée quelques secondes après le dernier coup (tout de suite si l'app passe en arrière-plan), et les
// campagnes des profils de l'appareil sont récupérées à l'ouverture : on reprend sur n'importe quel appareil.
// La plus récente gagne. Hors ligne, les envois attendent (des-de-taverne.camp-envois.v1). Refusée (401, 403 : le
// profil d'un joueur appartient à un autre appareil ; 429 : trop d'envois), une campagne reste ici, à envoyer : elle
// repart plus tard, ou dès que le profil est réclamé (release), et une version du serveur ne la remplace jamais. De même
// si le serveur n'a plus de place pour ce joueur (409 campaign_limit) : c'est dit une fois (onFull).
import * as CSTORE from './store.js';
import { keyHeaders } from '../profiles.js';
import { isPlayable } from '../valid.js';

const DIRTY_KEY = 'des-de-taverne.camp-envois.v1'; // ids de campagnes à envoyer
const GONE_KEY = 'des-de-taverne.camp-oubliees.v1'; // ids oubliés ici, à oublier aussi sur le serveur
const HELD_KEY = 'des-de-taverne.camp-refusees.v1'; // [[id, heure du prochain essai]]
const FULL_KEY = 'des-de-taverne.camp-pleines.v1'; // ids sans place sur le serveur, déjà dit au joueur
const DELAY = 3000;
const HOLD_RIGHT = 6 * 3600_000; // 401, 403, plus de place
const HOLD_SLOW = 30 * 60_000; // 429

let timer = null;
let busy = false;
let onChange = () => {};
let onFull = () => {};

function read(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function write(key, v) {
  try {
    localStorage.setItem(key, JSON.stringify(v.slice(-40)));
  } catch {
    /* stockage plein : l'envoi sera retenté au prochain coup */
  }
}

async function api(method, path, body) {
  const res = await fetch(path, {
    method,
    headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(method === 'GET' ? {} : keyHeaders()) },
    body: body === undefined ? undefined : JSON.stringify(body),
    keepalive: method !== 'GET' && (!body || JSON.stringify(body).length < 60_000),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* corps vide */
  }
  return { ok: res.ok, status: res.status, data };
}

/** Joueurs à qui la campagne appartient : nommés, ni invités ni bots. */
const ownersOf = (game) =>
  (game?.players ?? []).filter((p) => p && !p.bot && !p.guest && String(p.name ?? '').trim()).map((p) => ({ ...(p.pid ? { pid: p.pid } : {}), name: p.name }));

export function init(o = {}) {
  onChange = o.onChange ?? onChange;
  onFull = o.onFull ?? onFull;
  if (typeof document !== 'undefined')
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') push();
      else o.wake?.();
    });
  if (typeof window !== 'undefined') window.addEventListener('online', () => push());
  push();
}

/** La campagne a changé : envoi regroupé dans quelques secondes. */
export function queue(game) {
  const id = game?.campaign?.id;
  if (!id || !ownersOf(game).length) return;
  const dirty = read(DIRTY_KEY);
  if (!dirty.includes(id)) write(DIRTY_KEY, [...dirty, id]);
  clearTimeout(timer);
  timer = setTimeout(push, DELAY);
}

/** Envoi (ou oubli) refusé pour l'instant : pas de nouvel essai avant un moment. Vrai si c'est le cas. */
function hold(id, { status, data }) {
  const full = status === 409 && data?.error === 'campaign_limit';
  if (status !== 401 && status !== 403 && status !== 429 && !full) return false;
  write(HELD_KEY, [...read(HELD_KEY).filter(([x]) => x !== id), [id, Date.now() + (status === 429 ? HOLD_SLOW : HOLD_RIGHT)]]);
  if (full) {
    const told = read(FULL_KEY);
    if (!told.includes(id)) write(FULL_KEY, [...told, id]);
    if (!told.length) onFull(); // les suivantes : le joueur le sait déjà
  }
  return true;
}
/** Campagne enregistrée, ou oubliée : quand il n'en reste plus sans place, le prochain manque de place sera redit. */
const placed = (id) => read(FULL_KEY).includes(id) && write(FULL_KEY, read(FULL_KEY).filter((x) => x !== id));
const held = (id) => read(HELD_KEY).some(([x, at]) => x === id && at > Date.now());

/** Profil réclamé par cet appareil : les campagnes refusées repartent tout de suite. */
export function release() {
  if (!read(HELD_KEY).length) return;
  write(HELD_KEY, []);
  push();
}

/** Envoie les campagnes en attente (et les oublis). */
export async function push() {
  clearTimeout(timer);
  if (busy) return;
  busy = true;
  try {
    for (const id of read(GONE_KEY)) {
      if (held(id)) continue;
      const r = await api('DELETE', `/api/campaigns/${encodeURIComponent(id)}`).catch(() => null);
      if (r?.ok || r?.status === 404) write(GONE_KEY, read(GONE_KEY).filter((x) => x !== id));
      else if (r) hold(id, r);
    }
    for (const id of read(DIRTY_KEY)) {
      if (held(id)) continue;
      const x = CSTORE.list().find((c) => c.id === id);
      const players = ownersOf(x?.game);
      let done = !x || !players.length;
      if (!done) {
        const r = await api('PUT', `/api/campaigns/${encodeURIComponent(id)}`, { v: 1, savedAt: x.savedAt, players, sum: x.sum, game: x.game }).catch(() => null);
        if (!r) break; // hors ligne : on réessaiera
        if (hold(id, r)) continue;
        // refusé : inutile d'insister, sauf « aucun profil connu » (le profil du joueur est en cours de création) :
        // gardée en attente, elle repart au prochain envoi
        done = r.ok || (r.status >= 400 && r.status < 500 && r.data?.error !== 'players');
      }
      if (done) {
        write(DIRTY_KEY, read(DIRTY_KEY).filter((c) => c !== id));
        placed(id);
      }
    }
  } finally {
    busy = false;
  }
}

/** Récupère les campagnes de ces profils plus récentes que celles de l'appareil. @returns nombre reçu */
export async function pull(pids) {
  const ids = [...new Set((pids ?? []).filter(Boolean))].slice(0, 8);
  if (!ids.length) return 0;
  const r = await api('GET', `/api/campaigns?pids=${ids.map(encodeURIComponent).join(',')}`).catch(() => null);
  if (!r?.ok || !Array.isArray(r.data?.campaigns)) return 0;
  const gone = read(GONE_KEY);
  const dirty = read(DIRTY_KEY);
  let got = 0;
  for (const c of r.data.campaigns) {
    if (!c?.id || gone.includes(c.id) || dirty.includes(c.id)) continue;
    const local = CSTORE.list().find((x) => x.id === c.id);
    // une copie d'ici que l'app ne sait plus montrer (enregistrée par une ancienne version) ne barre pas la bonne
    if (local && isPlayable(local.game) && local.savedAt >= c.savedAt) continue;
    const g = await api('GET', `/api/campaigns/${encodeURIComponent(c.id)}`).catch(() => null);
    const game = g?.ok ? g.data?.game : null;
    // un état que l'app ne saurait pas montrer n'entre pas ; une campagne jouée ici entre-temps garde la sienne
    if (game?.campaign?.id !== c.id || !isPlayable(game) || read(DIRTY_KEY).includes(c.id)) continue;
    if (CSTORE.put(game, Number(g.data.savedAt) || 0)) got++;
  }
  if (got) onChange();
  return got;
}

/** Oublie une campagne ici et pour ses joueurs. */
export function forget(id) {
  CSTORE.remove(id);
  placed(id);
  write(DIRTY_KEY, read(DIRTY_KEY).filter((x) => x !== id));
  if (!read(GONE_KEY).includes(id)) write(GONE_KEY, [...read(GONE_KEY), id]);
  push();
}

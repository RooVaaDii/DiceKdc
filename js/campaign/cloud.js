// Campagnes gardées avec les profils (serveur, /api/campaigns) : chaque campagne d'au moins un joueur nommé
// est envoyée quelques secondes après le dernier coup (tout de suite si l'app passe en arrière-plan), et les
// campagnes des profils de l'appareil sont récupérées à l'ouverture : on reprend sur n'importe quel appareil.
// La plus récente gagne. Hors ligne, les envois attendent (des-de-taverne.camp-envois.v1).
import * as CSTORE from './store.js';

const DIRTY_KEY = 'des-de-taverne.camp-envois.v1'; // ids de campagnes à envoyer
const GONE_KEY = 'des-de-taverne.camp-oubliees.v1'; // ids oubliés ici, à oublier aussi sur le serveur
const DELAY = 3000;

let timer = null;
let busy = false;
let onChange = () => {};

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
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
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

/** Envoie les campagnes en attente (et les oublis). */
export async function push() {
  clearTimeout(timer);
  if (busy) return;
  busy = true;
  try {
    for (const id of read(GONE_KEY)) {
      const r = await api('DELETE', `/api/campaigns/${encodeURIComponent(id)}`).catch(() => null);
      if (r?.ok || r?.status === 404) write(GONE_KEY, read(GONE_KEY).filter((x) => x !== id));
    }
    for (const id of read(DIRTY_KEY)) {
      const x = CSTORE.list().find((c) => c.id === id);
      const players = ownersOf(x?.game);
      let done = !x || !players.length;
      if (!done) {
        const r = await api('PUT', `/api/campaigns/${encodeURIComponent(id)}`, { v: 1, savedAt: x.savedAt, players, sum: x.sum, game: x.game }).catch(() => null);
        if (!r) break; // hors ligne : on réessaiera
        // refusé : inutile d'insister, sauf « aucun profil connu » (le profil du joueur est en cours de création) :
        // gardée en attente, elle repart au prochain envoi
        done = r.ok || (r.status >= 400 && r.status < 500 && r.data?.error !== 'players');
      }
      if (done) write(DIRTY_KEY, read(DIRTY_KEY).filter((c) => c !== id));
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
    if (local && local.savedAt >= c.savedAt) continue;
    const g = await api('GET', `/api/campaigns/${encodeURIComponent(c.id)}`).catch(() => null);
    if (!g?.ok || !g.data?.game?.campaign) continue;
    CSTORE.put(g.data.game, g.data.savedAt);
    got++;
  }
  if (got) onChange();
  return got;
}

/** Oublie une campagne ici et pour ses joueurs. */
export function forget(id) {
  CSTORE.remove(id);
  write(DIRTY_KEY, read(DIRTY_KEY).filter((x) => x !== id));
  if (!read(GONE_KEY).includes(id)) write(GONE_KEY, [...read(GONE_KEY), id]);
  push();
}

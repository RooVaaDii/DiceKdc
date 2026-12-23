// L'Ossuaire : progression gardée avec le profil « C'est moi » (serveur, /api/ossuaire/:pid, clé d'appareil en en-tête).
// Ne voyage que la méta (cendres en banque, déblocages, records, cercles, codex) ; la descente en cours reste ici.
//
//   sync(live, { force, apply })   live() = la méta vivante ; lit le serveur, fusionne, applique ici (apply), envoie si le serveur a moins.
//                                  Sans force : rien si la méta n'a pas bougé depuis le dernier accord.
//                                  Rend 'ok' | 'idle' | 'skip' | 'offline' | 'held'. Ne lève jamais.
//   merge(ici, là, accord)         pur : la méta fusionnée ; accord = banque du dernier accord, null s'il n'y en a pas.
//
// La fusion ne retire rien : déblocages et codex, union ; descentes, victoires, records et cercles, maximum.
// Cendres en banque : par écart. L'appareil retient la banque du dernier accord ; ce qu'il a gagné ou dépensé depuis
// s'ajoute à celle du serveur. Sans accord (premier passage, ou progression d'ici perdue) : la plus grosse des deux.
// Qui appelle : js/ui/ossuaire/session.js, à l'ouverture du mode (force), au retour à l'accueil, à la fin d'une
// descente et à l'achat ; jamais pendant un combat. Hors ligne ou sans profil : silence, on réessaie au prochain passage.
// Un appareil nourrit un seul profil : s'il change de main (« C'est moi » passe à quelqu'un d'autre), sa progression
// ne part pas dans l'autre profil, sauf si le premier n'existe plus.
import { get as profileOf, keyHeaders, myProfileId, ownership } from '../profiles.js';
import { sanitizeMeta } from './core/meta.js';

export const SYNC_KEY = 'des-de-taverne.ossuaire.envoi.v1';
// { pid, at, sig, ok, bank, sent } : ok = signature au dernier accord ; bank = banque du serveur déjà comptée ici ;
// sent = { sig, bank } de l'envoi en cours : si le serveur l'a reçu et que sa réponse s'est perdue, on repart de lui
const HOLD_RIGHT = 60_000; // 401, 403 : le temps que le profil soit réclamé
const HOLD_SLOW = 15 * 60_000; // 429

let busy = null;
let heldUntil = 0;

/* ---------- Fusion ---------- */

const union = (a, b) => [...new Set([...a, ...b])];

export function merge(here, there, bank = null) {
  const a = sanitizeMeta(here);
  const b = sanitizeMeta(there);
  const out = sanitizeMeta(null);
  out.cendresBank = bank == null ? Math.max(a.cendresBank, b.cendresBank) : Math.max(0, b.cendresBank + a.cendresBank - bank);
  out.unlocked = union(a.unlocked, b.unlocked);
  for (const k of ['runs', 'wins', 'bestDepth', 'bestHit', 'cercleMax']) out[k] = Math.max(a[k], b[k]);
  for (const id of union(Object.keys(a.heritageWins), Object.keys(b.heritageWins))) out.heritageWins[id] = Math.max(a.heritageWins[id] ?? 0, b.heritageWins[id] ?? 0);
  for (const k of ['relics', 'dice', 'enemies']) out.seen[k] = union(a.seen[k], b.seen[k]);
  return out;
}

/** Empreinte d'une méta, indépendante de l'ordre des listes. */
export function sigOf(meta) {
  const m = sanitizeMeta(meta);
  const wins = Object.entries(m.heritageWins).sort(([a], [b]) => (a < b ? -1 : 1));
  return JSON.stringify([m.cendresBank, m.runs, m.wins, m.bestDepth, m.bestHit, m.cercleMax, m.unlocked.sort(), wins, m.seen.relics.sort(), m.seen.dice.sort(), m.seen.enemies.sort()]);
}

const EMPTY = sigOf(null);

/* ---------- Ce que l'appareil sait du dernier accord ---------- */

function readState() {
  try {
    const s = JSON.parse(localStorage.getItem(SYNC_KEY) || 'null');
    return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  } catch {
    return {};
  }
}
function writeState(s) {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify(s));
  } catch {
    /* stockage plein : l'accord sera refait au prochain passage */
  }
}

/** Retient la signature de la méta d'ici, et l'heure où on l'a vue changer (date de la sauvegarde envoyée). */
function stamp(meta) {
  const s = readState();
  const sig = sigOf(meta);
  if (s.sig === sig) return s;
  const next = { ...s, sig, at: Date.now() };
  writeState(next);
  return next;
}

/* ---------- Réseau ---------- */

async function api(method, pid, body) {
  const res = await fetch(`/api/ossuaire/${encodeURIComponent(pid)}`, {
    method,
    headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...keyHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
    keepalive: method === 'PUT',
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* corps vide ou non JSON */
  }
  return { ok: res.ok, status: res.status, data };
}

/** Refus à retenter plus tard (droits, trop d'envois) ; vrai si c'en est un. */
function hold(status) {
  if (status !== 401 && status !== 403 && status !== 429) return false;
  heldUntil = Date.now() + (status === 429 ? HOLD_SLOW : HOLD_RIGHT);
  return true;
}

/** Profil à servir, ou null : aucun, à un autre appareil, ou progression déjà attachée à un autre profil vivant. */
function target(s) {
  const pid = myProfileId();
  if (!pid || ownership(pid).state === 'other') return null;
  if (s.pid && s.pid !== pid && profileOf(s.pid)) return null;
  return pid;
}

/** Accord avec le serveur. Un seul à la fois : un appel pendant un autre le rejoint. */
export function sync(live, opts = {}) {
  busy ??= run(live, opts)
    .catch(() => 'offline')
    .finally(() => {
      busy = null;
    });
  return busy;
}

async function run(live, { force = false, apply = () => {} }) {
  const before = stamp(live());
  const pid = target(before);
  if (!pid) return 'skip';
  if (!force && before.pid === pid && before.ok === before.sig) return 'idle';
  if (Date.now() < heldUntil) return 'held';

  const r = await api('GET', pid);
  if (!r.ok && !(r.status === 404 && r.data?.error === 'not_found')) return hold(r.status) ? 'held' : 'offline';
  // relu après l'attente : une fin de descente ou un achat a pu passer entre-temps
  const meta = live();
  const s = stamp(meta);
  const cloud = r.ok && r.data?.meta ? r.data.meta : null;
  const there = cloud && sigOf(cloud);
  // une méta vierge ne peut pas suivre un accord en jouant : la progression d'ici a été perdue, tout revient du serveur
  const met = s.pid === pid && s.sig !== EMPTY;
  const bank = !met ? null : s.sent?.sig === there ? s.sent.bank : s.bank ?? null;
  const got = cloud ? merge(meta, cloud, bank) : sanitizeMeta(meta);
  const sig = sigOf(got);
  if (sig !== s.sig) apply(got);
  const state = { pid, at: Math.max(s.at, Number(r.data?.savedAt) || 0), sig, ok: s.pid === pid ? s.ok : undefined };
  if (cloud) state.bank = sanitizeMeta(cloud).cendresBank; // comptée ici, que l'envoi aboutisse ou non

  if (cloud ? sig === there : sig === EMPTY) {
    writeState({ ...state, ok: sig });
    return 'ok';
  }
  writeState({ ...state, sent: { sig, bank: got.cendresBank } });
  const w = await api('PUT', pid, { v: 1, savedAt: state.at, meta: got });
  if (!w.ok) return hold(w.status) ? 'held' : 'offline';
  // la méta a pu bouger pendant l'envoi : seul ce qui est parti est d'accord
  const { sent, ...now } = readState();
  writeState({ ...now, ok: sig, bank: sent?.bank ?? got.cendresBank });
  return 'ok';
}

/** Oublie les attentes en mémoire (tests). */
export function resetHold() {
  heldUntil = 0;
}

// Worker Cloudflare :
//  - les fichiers de l'app sont servis par Workers Static Assets (dist/, voir wrangler.jsonc) ;
//    le Worker ne s'exécute d'abord que pour /api/* ;
//  - /api/table/CODE : une « table » partagée (Durable Object + WebSocket) pour jouer en direct
//    à plusieurs appareils sur la même partie ;
//  - /api/profiles, /api/results, /api/feats, /api/campaigns, /api/ossuaire : profils partagés, trophées et
//    progressions (Durable Object SQLite « Profiles ») ; droits : clé d'appareil, en-tête x-dk-key ;
//  - /api/admin/* : sauvegarde et réparations (secret ADMIN_KEY ; mode d'emploi : docs/EXPLOITATION.md) ;
//  - /api/lobby, /api/match/ID, /api/online : duel en ligne du mode Classique (objets Lobby et Match, ./online.js).
import { DurableObject } from 'cloudflare:workers';
import { hashKey, sha256 } from './online.js';
import { LOBBY_PATH, MATCH_PATH, ONLINE_PATH, MATCH_ID, RESULT_PREFIX, END, TAUNTS, T } from './online/proto.js';
import { rate, rateDuel, ranks, nameKey, cleanProfileName, START, DUEL_START } from './elo.js';
import { cleanStats, summarize, lostFion } from './stats.js';
import { UNLOCK_RULES, CAMP_FEATS, SEAL_FEATS, sealsOfFeats, factsOf, unlockedOf, cleanLook, legacyOf, rightsOf, LOOK_VERSION } from './unlocks.js';
import { isPlayable, isCampSummary } from './valid.js';

export { Lobby, Match } from './online.js';

const ELO_RULES = 3; // version des règles de trophées : un changement rejoue l'historique (Profiles.replayRatings)

const CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/; // pas de I, O, 0, 1 : codes lisibles à voix haute
const MAX_HISTORY = 200;
const MAX_STATE = 256 * 1024;
const DAY = 24 * 3600 * 1000;
const TABLE_KEEP = 30 * DAY; // une table silencieuse depuis ce temps est effacée

/** Horloge d'un objet : celle du serveur, ou env.NOW (une fonction : tests seulement, tests/server-env.js). */
const clockOf = (env) => (typeof env?.NOW === 'function' ? env.NOW : () => Date.now());

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/api\/table\/([^/]+)$/);
    if (m) {
      const code = m[1].toUpperCase();
      if (!CODE_RE.test(code)) return new Response('Code de table invalide', { status: 400 });
      if (request.headers.get('upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
      const headers = new Headers(request.headers);
      headers.set('x-table-code', code); // la table connaît son code (pour la liste des tables ouvertes)
      return env.TABLES.get(env.TABLES.idFromName(code)).fetch(new Request(request, { headers }));
    }
    // Duel en ligne : file d'attente (un seul objet), duels (un objet chacun), nombre de joueurs.
    if (url.pathname === LOBBY_PATH) {
      if (request.headers.get('upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
      return env.LOBBY.get(env.LOBBY.idFromName('global')).fetch(request);
    }
    if (url.pathname.startsWith(MATCH_PATH)) {
      const id = url.pathname.slice(MATCH_PATH.length);
      if (!MATCH_ID.test(id)) return new Response('Duel inconnu', { status: 400 });
      if (request.headers.get('upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
      return env.MATCHES.get(env.MATCHES.idFromName(id)).fetch(request);
    }
    if (url.pathname === ONLINE_PATH) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method' }, 405);
      return env.LOBBY.get(env.LOBBY.idFromName('global')).count().then((n) => json(n));
    }
    if (url.pathname === '/api/health') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method' }, 405);
      return url.searchParams.get('deep') === '1' ? deepHealth(env) : json({ ok: true, v: 2 });
    }
    if (/^\/api\/(profiles|results|tables|feats|campaigns|ossuaire)(\/|$)/.test(url.pathname)) {
      return env.PROFILES.get(env.PROFILES.idFromName('global')).fetch(request);
    }
    // administration : n'existe que si le secret est posé (la clé donnée est vérifiée par Profiles)
    if (url.pathname.startsWith('/api/admin/') && env.ADMIN_KEY) return env.PROFILES.get(env.PROFILES.idFromName('global')).fetch(request);
    if (url.pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);
    return env.ASSETS.fetch(request);
  },
};

/** /api/health?deep=1 : Profiles et Lobby répondent-ils ? 503 si l'un des deux est en panne. */
async function deepHealth(env) {
  const ask = async (fn) => {
    let timer = 0;
    try {
      const late = new Promise((_, no) => (timer = setTimeout(() => no(new Error('délai dépassé')), 5000)));
      return { ok: true, ...(await Promise.race([fn(), late])) };
    } catch (e) {
      console.error('health', e);
      return { ok: false };
    } finally {
      clearTimeout(timer);
    }
  };
  const [profiles, lobby] = await Promise.all([
    ask(() => env.PROFILES.get(env.PROFILES.idFromName('global')).ping()),
    ask(() => env.LOBBY.get(env.LOBBY.idFromName('global')).count()),
  ]);
  const ok = profiles.ok && lobby.ok;
  return json({ ok, v: 2, profiles, lobby }, ok ? 200 : 503);
}

/** Attachement d'une connexion de table : { by, name, taunt? } (joueur choisi, dernière provocation), ou null. */
function attachmentOf(ws) {
  try {
    return ws.deserializeAttachment() ?? null;
  } catch {
    return null;
  }
}

/**
 * Une table : l'état de la partie, son historique d'annulation et les appareils connectés.
 * Chaque modification porte le numéro de version attendu (rev) : si un autre appareil a joué
 * entre-temps, elle est refusée et l'appareil reçoit l'état à jour.
 */
export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.now = clockOf(env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
  }

  async fetch(request) {
    const code = request.headers.get('x-table-code');
    if (code && CODE_RE.test(code) && this.code !== code) {
      this.code = code;
      await this.ctx.storage.put('code', code);
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.send(JSON.stringify(await this.snapshot()));
    this.broadcastPeers();
    await this.touch();
    await this.note(null, true);
    return new Response(null, { status: 101, webSocket: client });
  }

  /**
   * Ménage : l'heure du dernier coup est dans `meta` (déjà écrit à chaque coup), celle de la dernière visite dans
   * `seen` (une fois par jour au plus). Une seule alarme, posée à la première connexion ; quand elle sonne, elle
   * repart à la vraie échéance, ou efface la table si rien n'a bougé depuis TABLE_KEEP : un coup n'en écrit aucune.
   */
  async touch() {
    const now = this.now();
    if (now - ((await this.ctx.storage.get('seen')) ?? 0) >= DAY) await this.ctx.storage.put('seen', now);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(now + TABLE_KEEP);
  }

  async alarm() {
    const now = this.now();
    const last = Math.max((await this.meta()).at ?? 0, (await this.ctx.storage.get('seen')) ?? 0);
    const due = this.peers() ? now + DAY : last + TABLE_KEEP; // un appareil encore là : on repasse demain
    if (due > now) return this.ctx.storage.setAlarm(due);
    await this.ctx.storage.deleteAll();
    this.code = undefined;
  }

  /**
   * Annonce la table à la liste des tables ouvertes (objet Profiles) : joueurs, scores, appareils.
   * Au plus une fois toutes les 10 s pendant le jeu ; tout de suite à l'arrivée ou au départ d'un appareil.
   */
  async note(except, now = false) {
    try {
      if (!now && this.now() - (this.noted ?? 0) < 10_000) return;
      this.noted = this.now();
      this.code ??= await this.ctx.storage.get('code');
      if (!this.code) return;
      const g = (await this.meta()).game;
      const info = g
        ? {
            // rien de la partie n'est recopié tel quel : valeurs connues, nombres, et noms sans de quoi faire du HTML
            phase: ['draft', 'playing', 'over', 'camp'].includes(g.phase) ? g.phase : 'playing',
            mode: g.campaign ? 'adventure' : g.mode === 'powers' ? 'powers' : 'classic',
            round: Number(g.round) || 1,
            target: Number(g.target) || null,
            players: (Array.isArray(g.players) ? g.players : []).slice(0, 10).map((p) => ({
              name: String(p?.name ?? '').replace(/[<>"]/g, '').slice(0, 18),
              score: Number(p?.score) || 0,
              ...(typeof p?.head === 'string' && HEAD_RE.test(p.head) ? { head: p.head } : {}),
              ...(p?.bot ? { bot: true } : {}),
            })),
          }
        : null;
      await this.env.PROFILES.get(this.env.PROFILES.idFromName('global')).noteTable({ code: this.code, peers: this.peers(except), info });
    } catch {
      /* la liste n'est qu'un confort */
    }
  }

  async meta() {
    return (await this.ctx.storage.get('meta')) ?? { rev: 0, game: null, hstart: 0, hlen: 0 };
  }

  async snapshot(m) {
    m ??= await this.meta();
    // ack : { by, id } de la dernière opération acceptée (null : aucune, ou envoyée par une app sans identifiants)
    return { type: 'state', rev: m.rev, game: m.game, canUndo: m.hlen > m.hstart, peers: this.peers(), seats: this.seats(), ack: m.ack ?? null };
  }

  /** Joueur choisi par chaque appareil connecté : [{ by, name }] (name '*' : plusieurs joueurs sur l'appareil). */
  seats(except) {
    const out = [];
    for (const w of this.ctx.getWebSockets()) {
      if (w === except || w.readyState !== WebSocket.OPEN) continue;
      let a = null;
      try {
        a = w.deserializeAttachment();
      } catch {
        /* rien */
      }
      if (a?.by && typeof a.name === 'string') out.push({ by: a.by, name: a.name });
    }
    return out;
  }

  peers(except) {
    return this.ctx.getWebSockets().filter((w) => w !== except && w.readyState === WebSocket.OPEN).length;
  }

  broadcast(msg, except) {
    const data = JSON.stringify(msg);
    for (const w of this.ctx.getWebSockets()) {
      if (w === except) continue;
      try {
        w.send(data);
      } catch {
        /* appareil parti */
      }
    }
  }

  broadcastPeers(except) {
    this.broadcast({ type: 'peers', peers: this.peers(except), seats: this.seats(except) }, except);
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_STATE) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg?.type === 'seat') {
      // place prise par cet appareil : gardée avec la connexion, annoncée à toute la table ; l'heure de la dernière
      // provocation (taunt) reste attachée à la connexion, quel que soit le joueur choisi ensuite
      const by = typeof msg.by === 'string' ? msg.by.slice(0, 40) : '';
      const name = typeof msg.name === 'string' ? msg.name.slice(0, 40) : null;
      const last = attachmentOf(ws)?.taunt;
      const keep = Number.isFinite(last) ? { taunt: last } : null;
      ws.serializeAttachment(by && name ? { by, name, ...keep } : keep);
      this.broadcastPeers();
      return;
    }
    if (msg?.type === 'taunt') return this.taunt(ws, msg);
    if (!msg || !['act', 'undo', 'reset'].includes(msg.type)) return;

    const m = await this.meta();
    const by = typeof msg.by === 'string' ? msg.by.slice(0, 40) : null;
    const id = typeof msg.id === 'string' && msg.id ? msg.id.slice(0, 64) : null;
    // la même opération renvoyée (sa réponse s'était perdue) : déjà faite, l'appareil reçoit l'état et son ack
    if (id && m.ack?.id === id && m.ack.by === by) return ws.send(JSON.stringify(await this.snapshot(m)));
    const refuse = async () => ws.send(JSON.stringify({ ...(await this.snapshot(m)), rejected: true }));
    if (msg.rev !== m.rev) return refuse();

    if (msg.type === 'undo') {
      if (m.hlen > m.hstart) {
        m.hlen--;
        m.game = (await this.ctx.storage.get(`h:${m.hlen}`)) ?? null;
        await this.ctx.storage.delete(`h:${m.hlen}`);
      } else {
        // plus rien à annuler ici : l'appareil remonte avant l'ouverture de la table, il dit où (`then`). Rien n'est
        // empilé, sinon l'annulation suivante repartirait en avant.
        if (!isPlayable(msg.then)) return refuse();
        m.game = msg.then;
      }
    } else {
      // un coup, ou une remise à zéro (nouvelle partie, null : plus de partie) : l'état d'avant va dans l'historique
      const game = msg.game ?? null;
      if (game === null ? msg.type !== 'reset' : !isPlayable(game)) return refuse();
      // (« pas de partie » ne s'empile pas : annuler rend la partie d'avant, jamais une table vide)
      if (m.game !== null) {
        await this.ctx.storage.put(`h:${m.hlen}`, m.game);
        m.hlen++;
        if (m.hlen - m.hstart > MAX_HISTORY) {
          await this.ctx.storage.delete(`h:${m.hstart}`);
          m.hstart++;
        }
      }
      m.game = game;
    }
    m.ack = id ? { by, id } : null;
    m.at = this.now();
    m.rev++;
    await this.ctx.storage.put('meta', m);
    this.broadcast({ ...(await this.snapshot(m)), by, op: msg.type });
    await this.note(null, msg.type === 'reset' || m.game?.phase === 'over');
  }

  /**
   * Provocation { type: 'taunt', id } (ids : TAUNTS de ./online/proto.js) : il faut un joueur choisi sur cet appareil
   * (ni '*' ni vide), une partie en cours ou finie, et T.taunt depuis la dernière provocation acceptée de cet appareil
   * (heure gardée dans l'attachement de la connexion : elle survit à l'hibernation ; une seconde connexion du même
   * appareil, pas encore fermée, compte aussi). Acceptée : renvoyée à tous les appareils, l'émetteur compris
   * ({ type: 'taunt', name, id, by }). Refusée : ignorée en silence. Jamais stockée : ni rev, ni historique, ni liste.
   * Les apps d'avant ignorent ce type de message (js/live.js, receive).
   */
  async taunt(ws, msg) {
    if (typeof msg.id !== 'string' || !TAUNTS.includes(msg.id)) return;
    const a = attachmentOf(ws);
    if (!a?.by || typeof a.name !== 'string' || !a.name.trim() || a.name === '*') return;
    const g = (await this.meta()).game;
    if (!g || (g.phase !== 'playing' && g.phase !== 'over')) return;
    const now = this.now();
    const last = [ws, ...this.ctx.getWebSockets().filter((w) => w !== ws && attachmentOf(w)?.by === a.by)]
      .map((w) => (w === ws ? a : attachmentOf(w))?.taunt)
      .filter(Number.isFinite);
    if (last.length && now - Math.max(...last) < T.taunt) return;
    ws.serializeAttachment({ ...a, taunt: now });
    this.broadcast({ type: 'taunt', name: a.name, id: msg.id, by: a.by });
  }

  async webSocketClose(ws, code) {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, 'au revoir');
    } catch {
      /* déjà fermé */
    }
    this.broadcastPeers(ws);
    await this.note(ws, true);
  }

  async webSocketError(ws) {
    this.broadcastPeers(ws);
    await this.note(ws, true);
  }
}

/* ---------- Profils partagés et trophées ---------- */

const MAX_PROFILES = 500;
const TABLE_TTL = 6 * 3600 * 1000; // une table silencieuse depuis 6 h sort de la liste
const MAX_BODY = 16 * 1024;
const MAX_CAMP_BODY = 128 * 1024; // une campagne gardée (état complet, chronique comprise)
const MAX_CAMPAIGNS = 300; // au-delà, les plus anciennes sont oubliées
const MAX_SCORE = 1_000_000;
const CRESTS = 6; // écus 0 à 5
const MAX_NAMES = 50;
const MAX_CAMP_PLAYER = 20; // campagnes gardées par profil
const MAX_OSSUAIRE = 64 * 1024;

/* Clés d'appareil et droits */
const TRANSITION_END = Date.UTC(2027, 0, 20); // jusque-là : envois sans clé acceptés, anciens profils réclamables sans code
const MAX_DEVICES = 4; // appareils qu'un ancien profil accepte sans code pendant la transition
const TRASH = 30 * DAY; // un profil supprimé peut être rendu tout ce temps
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 signes, sans I, O, 0, 1
const CODE_TRIES = 10; // codes faux par heure et par profil
const DAILY = 60; // résultats, et exploits, par appareil et par jour
const WRITES = 120; // écritures par minute, par adresse IP et par appareil
const AHEAD = 5 * 60 * 1000; // avance d'horloge tolérée chez un appareil
const RESULT_AGE = 60 * DAY; // une partie finie il y a plus longtemps est datée d'aujourd'hui

class HttpError extends Error {
  constructor(status, error, extra) {
    super(error);
    this.status = status;
    this.extra = extra;
  }
}
const bad = (error, extra) => new HttpError(400, error, extra);

const isInt = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

function checkCrest(crest) {
  if (crest === undefined) return undefined;
  if (!isInt(crest, 0, CRESTS - 1)) throw bad('crest');
  return crest;
}

const HEAD_RE = /^[a-z]{2,16}$/; // tête de joueur (img/heads/<id>.webp) ; null : par défaut

function checkHead(head) {
  if (head === undefined || head === null) return head;
  if (typeof head !== 'string' || !HEAD_RE.test(head)) throw bad('head');
  return head;
}

function checkName(name) {
  if (typeof name !== 'string') throw bad('name');
  const clean = cleanProfileName(name);
  if (!clean || !nameKey(clean)) throw bad('name');
  return clean;
}

const END_REASONS = Object.values(END);

/**
 * Corps d'un résultat de partie, validé et réduit aux champs utiles.
 * online : résultat d'un duel en ligne, posté par l'objet Match (Profiles.postOnline). Seul ce chemin accepte
 * un identifiant `online:` et le mode 'online' : POST /api/results les refuse (sinon un faux résultat posté
 * avant la fin du duel ferait passer le vrai pour un doublon). Il garde aussi `real` (vrais scores d'un forfait,
 * `score` portant alors 1 et 0) et `end` (motif de fin).
 */
function checkResult(b, online, now) {
  if (!b || typeof b !== 'object' || Array.isArray(b) || b.v !== 1) throw bad('v');
  if (typeof b.gameId !== 'string' || !/^[\w.:-]{1,100}$/.test(b.gameId)) throw bad('gameId');
  if (b.gameId.startsWith(RESULT_PREFIX) !== online) throw bad('gameId');
  if ((b.mode === 'online') !== online) throw bad('mode');
  if (!Array.isArray(b.players) || b.players.length < 2 || b.players.length > 10) throw bad('players');
  const players = b.players.map((p) => {
    if (!p || typeof p !== 'object') throw bad('players');
    if (!isInt(p.score, 0, MAX_SCORE)) throw bad('score');
    if (p.pid !== undefined && p.pid !== null && (typeof p.pid !== 'string' || p.pid.length > 64)) throw bad('pid');
    const bot = !!p.bot;
    const name = cleanProfileName(typeof p.name === 'string' ? p.name : '');
    const guest = !!p.guest || (!bot && !nameKey(name));
    const st = bot ? null : cleanStats(p.st);
    const real = online && isInt(p.real, 0, MAX_SCORE) ? { real: p.real } : {};
    return { ...(p.pid ? { pid: p.pid } : {}), name, bot, guest, score: p.score, ...real, ...(st ? { st } : {}) };
  });
  const num = (x) => (Number.isFinite(x) ? Math.round(x) : null);
  return {
    v: 1,
    gameId: b.gameId,
    endedAt: online || (b.endedAt >= now - RESULT_AGE && b.endedAt <= now + AHEAD) ? num(b.endedAt) ?? now : now,
    mode: typeof b.mode === 'string' ? b.mode.slice(0, 20) : 'classic',
    target: num(b.target),
    diceCount: num(b.diceCount),
    rounds: num(b.rounds),
    ...(online && END_REASONS.includes(b.end) ? { end: b.end } : {}),
    players,
  };
}

const parse = (t, fallback) => {
  try {
    return t ? JSON.parse(t) : fallback;
  } catch {
    return fallback;
  }
};

/** Joueurs d'une campagne ou d'un exploit : [{ pid, name }], 1 à 4. */
function checkPlayers(list) {
  if (!Array.isArray(list) || !list.length || list.length > 4) throw bad('players');
  return list.map((p) => {
    if (!p || typeof p !== 'object') throw bad('players');
    if (p.pid !== undefined && p.pid !== null && (typeof p.pid !== 'string' || p.pid.length > 64)) throw bad('pid');
    return { pid: p.pid ?? null, name: cleanProfileName(typeof p.name === 'string' ? p.name : '') };
  });
}

const isBody = (b) => !!b && typeof b === 'object' && !Array.isArray(b);

/** Comparaison à temps constant de deux empreintes hexadécimales de même longueur. */
function sameHash(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i % b.length);
  return diff === 0;
}

const publicProfile = (r, seals = [], claimed = false) => ({
  id: r.id,
  claimed,
  seals,
  name: r.name,
  look: parse(r.look, null),
  unlocks: parse(r.unlocks, []),
  legacy: parse(r.legacy, []),
  crest: r.crest,
  head: r.head ?? null,
  trophies: r.trophies,
  duel: r.duel ?? DUEL_START,
  duels: r.duels ?? 0,
  games: r.games,
  wins: r.wins,
  updatedAt: r.updated_at,
});

/**
 * Un seul objet (idFromName('global')) : il traite les requêtes une à une, et chaque écriture
 * se fait dans une transaction (transactionSync). Un résultat est identifié par l'id de la partie :
 * le premier envoi compte, les suivants reçoivent les mêmes deltas (duplicate:true).
 *
 * Droits : un appareil a une clé (en-tête x-dk-key), dont seule l'empreinte arrive jusqu'ici (`hash`, null sans clé) ;
 * la table `keys` dit quels appareils tiennent un profil. Un profil supprimé (deleted_at) reste 30 jours, invisible :
 * byId et byKey ne le trouvent pas, count ne le compte pas, son nom est libre (name_key remplacée).
 */
export class Profiles extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.now = clockOf(env);
    this.hits = new Map(); // écritures de la minute, par adresse et par appareil (freins : en mémoire seulement)
    this.hitsFrom = 0;
    this.tries = new Map(); // pid -> heures des codes faux de la dernière heure
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS profiles(
        id TEXT PRIMARY KEY, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE,
        crest INTEGER NOT NULL DEFAULT 0, trophies INTEGER NOT NULL DEFAULT ${START},
        games INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER, updated_at INTEGER);
      CREATE TABLE IF NOT EXISTS results(
        game_id TEXT PRIMARY KEY, ended_at INTEGER, rated INTEGER, body TEXT, deltas TEXT, created_at INTEGER);
      CREATE INDEX IF NOT EXISTS results_ended ON results(ended_at);
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
      INSERT OR IGNORE INTO meta(k, v) VALUES('rev', '0');
    `);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS live_tables(code TEXT PRIMARY KEY, peers INTEGER NOT NULL, info TEXT, updated_at INTEGER NOT NULL)`);
    // v66 : la tête choisie par le joueur
    this.column('profiles', 'head', 'TEXT');
    // v104 : clés d'appareil, suppression réversible, code de rattachement ; auteur (empreinte) d'un envoi. Rien que des
    // ajouts, et avant tout ce qui suit : les recherches de profils lisent deleted_at.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS keys(pid TEXT NOT NULL, hash TEXT NOT NULL, at INTEGER, PRIMARY KEY(pid, hash))`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS ossuaire(pid TEXT PRIMARY KEY, saved_at INTEGER NOT NULL, meta TEXT NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS cancelled_results(game_id TEXT PRIMARY KEY, at INTEGER, body TEXT)`);
    this.column('profiles', 'deleted_at', 'INTEGER');
    this.column('profiles', 'code', 'TEXT');
    this.column('profiles', 'closed', 'INTEGER'); // « déconnecter les autres » : plus de rattachement sans code, même pendant la transition
    this.column('results', 'author', 'TEXT');
    this.sql.exec(`CREATE INDEX IF NOT EXISTS results_author ON results(author, created_at)`);
    // règles 3 : cote des duels en ligne, séparée des trophées (js/elo.js : rateDuel), et duels déjà joués
    this.column('profiles', 'duel', 'INTEGER');
    this.column('profiles', 'duels', 'INTEGER');
    // heure de cette mise à jour : les profils d'avant peuvent être réclamés sans code pendant la transition
    this.sql.exec(`INSERT OR IGNORE INTO meta(k, v) VALUES('keys', ?)`, String(this.now()));
    // règles de trophées changées (js/elo.js) : tout l'historique est rejoué une fois
    // (l'ancien classement est gardé dans meta, « elo:<règles d'avant> » : { id: trophées })
    const rules = this.row(`SELECT v FROM meta WHERE k = 'elo'`)?.v;
    const replayed = rules !== String(ELO_RULES);
    if (replayed)
      this.ctx.storage.transactionSync(() => {
        const old = this.rows(`SELECT id, trophies FROM profiles`);
        if (old.length) this.sql.exec(`INSERT OR IGNORE INTO meta(k, v) VALUES(?, ?)`, `elo:${rules ?? 1}`, JSON.stringify(Object.fromEntries(old.map((p) => [p.id, p.trophies]))));
        this.replayRatings();
      });
    // v76 : armoiries (look), paliers atteints (unlocks), exploits de campagne (feats)
    this.column('profiles', 'look', 'TEXT');
    this.column('profiles', 'unlocks', 'TEXT');
    this.sql.exec(`CREATE TABLE IF NOT EXISTS feats(pid TEXT NOT NULL, feat TEXT NOT NULL, at INTEGER, PRIMARY KEY(pid, feat))`);
    // v84 : campagnes gardées avec les profils de leurs joueurs (reprises depuis n'importe quel appareil)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS campaigns(id TEXT PRIMARY KEY, saved_at INTEGER NOT NULL, sum TEXT NOT NULL, game TEXT NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS campaign_players(cid TEXT NOT NULL, pid TEXT NOT NULL, PRIMARY KEY(cid, pid))`);
    this.column('feats', 'author', 'TEXT');
    this.column('campaigns', 'author', 'TEXT');
    // v97 : droits acquis de la bannière v1, figés une seule fois (avant le recalcul des paliers v2 ci-dessous) :
    // pièces et têtes que chaque profil avait par ses paliers v1 (js/unlocks.js : legacyOf). Un profil créé après n'en a pas.
    this.column('profiles', 'legacy', 'TEXT');
    if (this.row(`SELECT v FROM meta WHERE k = 'legacy'`)?.v !== '1')
      this.ctx.storage.transactionSync(() => {
        for (const p of this.rows(`SELECT id, unlocks FROM profiles`)) {
          const legacy = legacyOf(parse(p.unlocks, []));
          if (legacy.length) this.sql.exec(`UPDATE profiles SET legacy = ? WHERE id = ?`, JSON.stringify(legacy), p.id);
        }
        this.sql.exec(`INSERT OR REPLACE INTO meta(k, v) VALUES('legacy', '1')`);
        this.bump();
      });
    if (replayed || this.row(`SELECT v FROM meta WHERE k = 'unlocks'`)?.v !== String(UNLOCK_RULES))
      this.ctx.storage.transactionSync(() => {
        for (const p of this.rows(`SELECT * FROM profiles`)) this.refreshUnlocks(p);
        this.sql.exec(`INSERT OR REPLACE INTO meta(k, v) VALUES('unlocks', ?)`, String(UNLOCK_RULES));
        this.bump();
      });
    // profils supprimés en attente de purge : leur alarme doit être là (elle peut manquer après un retour en arrière)
    if (this.row(`SELECT 1 AS x FROM profiles WHERE deleted_at IS NOT NULL LIMIT 1`)) ctx.blockConcurrencyWhile(() => this.arm());
  }

  /** Ajoute une colonne si elle manque. */
  column(table, name, type) {
    if (!this.rows(`PRAGMA table_info(${table})`).some((c) => c.name === name)) this.sql.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
  }

  /** Parties d'un profil, de la plus ancienne à la plus récente (fiche, paliers). */
  gamesOf(prof) {
    const id = prof.id;
    const key = prof.name_key;
    const games = [];
    for (const r of this.rows(`SELECT body, deltas, rated FROM results ORDER BY ended_at ASC, created_at ASC`)) {
      const body = JSON.parse(r.body);
      const ps = body.players ?? [];
      const i = ps.findIndex((p) => !p.bot && !p.guest && (p.pid === id || nameKey(p.name) === key));
      if (i < 0) continue;
      const me = ps[i];
      // victoire et rang : scores de la note (1 et 0 pour un forfait en ligne) ; affichage : vrais scores (real)
      const best = Math.max(...ps.map((p) => p.score));
      const rank = 1 + ps.filter((p) => p.score > me.score).length;
      const d = JSON.parse(r.deltas ?? '[]').find((x) => x.pid === id || nameKey(x.name) === key) ?? null;
      const rs = ps.map((p) => p.score);
      const shown = ps.map((p) => (Number.isInteger(p.real) ? { ...p, score: p.real } : p));
      games.push({ at: body.endedAt, mode: body.mode, target: body.target, n: ps.length, score: shown[i].score, win: me.score === best, rank, st: me.st ?? null, d, ps: shown, rs, i });
    }
    return games;
  }

  /** Chiffres d'un profil pour les paliers (record de trophées, exploits de campagne compris). */
  factsFor(prof, games = this.gamesOf(prof)) {
    const rated = games.filter((g) => g.mode !== 'online' && g.d && Number.isFinite(g.d.after));
    const peak = Math.max(prof.trophies ?? START, ...rated.map((g) => g.d.after));
    const feats = this.rows(`SELECT feat FROM feats WHERE pid = ?`, prof.id).map((x) => x.feat);
    return factsOf(games, { peak, feats });
  }

  /** Recalcule les paliers atteints d'un profil ; true s'ils ont changé. */
  refreshUnlocks(prof) {
    const next = unlockedOf(this.factsFor(prof));
    const before = parse(prof.unlocks, []);
    // un palier atteint le reste (règles ou historique qui changent)
    const all = [...new Set([...before, ...next])];
    if (all.length === before.length) return false;
    this.sql.exec(`UPDATE profiles SET unlocks = ?, updated_at = ? WHERE id = ?`, JSON.stringify(all), this.now(), prof.id);
    return true;
  }

  /** Rejoue toutes les parties notées dans l'ordre, avec les règles actuelles de js/elo.js : trophées, parties,
   *  victoires et écarts enregistrés sont recalculés (les profils supprimés comptent encore pour leurs adversaires). */
  replayRatings() {
    const st = new Map(); // pid -> { r, g, w : trophées, parties, victoires ; d, dg : cote et duels en ligne }
    const zero = () => ({ r: START, g: 0, w: 0, d: DUEL_START, dg: 0 });
    const get = (pid) => st.get(pid) ?? (st.set(pid, zero()), st.get(pid));
    for (const res of this.rows(`SELECT game_id, body, deltas FROM results WHERE rated = 1 ORDER BY ended_at ASC, created_at ASC`)) {
      const old = JSON.parse(res.deltas);
      const { players = [], mode } = JSON.parse(res.body);
      const duel = mode === 'online';
      const list = old
        .map((d) => ({ d: { ...d, pid: d.pid || this.byKey(nameKey(d.name))?.id || null }, p: players.find((p) => p.name === d.name) }))
        .filter((x) => x.d.pid && x.p);
      if (list.length < 2) continue;
      const out = (duel ? rateDuel : rate)(list.map(({ d, p }, i) => ({ id: i, rating: get(d.pid)[duel ? 'd' : 'r'], score: p.score, games: get(d.pid)[duel ? 'dg' : 'g'] - (duel ? 0 : get(d.pid).dg) })));
      const rk = ranks(list.map(({ p }) => p.score));
      const deltas = out.map((o, i) => {
        const me = get(list[i].d.pid);
        me[duel ? 'd' : 'r'] = o.after;
        me.g++;
        if (duel) me.dg++;
        if (rk[i] === 1) me.w++;
        return { pid: list[i].d.pid, name: list[i].d.name, before: o.before, after: o.after, delta: o.delta };
      });
      this.sql.exec(`UPDATE results SET deltas = ? WHERE game_id = ?`, JSON.stringify(deltas), res.game_id);
    }
    const now = this.now();
    for (const p of this.rows(`SELECT id FROM profiles`)) {
      const x = st.get(p.id) ?? zero();
      this.sql.exec(`UPDATE profiles SET trophies = ?, duel = ?, duels = ?, games = ?, wins = ? , updated_at = ? WHERE id = ?`, x.r, x.d, x.dg, x.g, x.w, now, p.id);
    }
    this.sql.exec(`INSERT OR REPLACE INTO meta(k, v) VALUES('elo', ?)`, String(ELO_RULES));
    this.bump();
  }

  /* --- accès SQL --- */

  rows(q, ...args) {
    return this.sql.exec(q, ...args).toArray();
  }
  row(q, ...args) {
    return this.rows(q, ...args)[0] ?? null;
  }
  rev() {
    return Number(this.row(`SELECT v FROM meta WHERE k = 'rev'`).v);
  }
  bump() {
    this.sql.exec(`UPDATE meta SET v = CAST(CAST(v AS INTEGER) + 1 AS TEXT) WHERE k = 'rev'`);
  }
  byId(id) {
    return this.row(`SELECT * FROM profiles WHERE id = ? AND deleted_at IS NULL`, id);
  }
  byKey(key) {
    return this.row(`SELECT * FROM profiles WHERE name_key = ? AND deleted_at IS NULL`, key);
  }
  /** Profil supprimé, encore récupérable (ou pas encore purgé), sinon null. */
  trashed(id) {
    return id ? this.row(`SELECT * FROM profiles WHERE id = ? AND deleted_at IS NOT NULL`, id) : null;
  }
  count() {
    return this.row(`SELECT COUNT(*) AS n FROM profiles WHERE deleted_at IS NULL`).n;
  }
  insertProfile(name, crest = 0) {
    const now = this.now();
    const p = { id: crypto.randomUUID(), name, name_key: nameKey(name), crest, trophies: START, games: 0, wins: 0, created_at: now, updated_at: now };
    this.sql.exec(
      `INSERT INTO profiles(id, name, name_key, crest, trophies, games, wins, created_at, updated_at) VALUES(?, ?, ?, ?, ?, 0, 0, ?, ?)`,
      p.id, p.name, p.name_key, p.crest, p.trophies, now, now,
    );
    return p;
  }

  /* --- clés et droits (toujours dans une transaction quand on écrit ensuite) --- */

  devices(pid) {
    return this.row(`SELECT COUNT(*) AS n FROM keys WHERE pid = ?`, pid).n;
  }
  linked(pid, hash) {
    return !!hash && !!this.row(`SELECT 1 AS x FROM keys WHERE pid = ? AND hash = ?`, pid, hash);
  }
  /** Lie un appareil à un profil ; le premier rend le profil « réclamé » (visible : rev monte). */
  link(pid, hash) {
    const first = !this.devices(pid);
    this.sql.exec(`INSERT OR IGNORE INTO keys(pid, hash, at) VALUES(?, ?, ?)`, pid, hash, this.now());
    if (first) this.bump();
  }
  /** Le profil, si la clé est la sienne : 401 sans clé, 404 inconnu, 403 à un autre. */
  own(id, hash) {
    if (!hash) throw new HttpError(401, 'key');
    const p = this.byId(id);
    if (!p) throw new HttpError(404, 'not_found');
    if (!this.linked(id, hash)) throw new HttpError(403, 'key');
    return p;
  }
  /** Résultats, exploits et campagnes : une clé, n'importe laquelle ; sans clé (vieilles versions) jusqu'à la fin de la transition. */
  anyKey(hash) {
    if (!hash && this.now() >= TRANSITION_END) throw new HttpError(401, 'key');
  }

  /** Frein : écritures par minute, par adresse et par appareil. En mémoire : aucun coût en base, oublié si l'objet dort. */
  brake(request, hash) {
    const now = this.now();
    if (now - this.hitsFrom >= 60_000 || this.hits.size > 20_000) {
      this.hitsFrom = now;
      this.hits.clear();
    }
    const ip = request.headers.get('cf-connecting-ip');
    for (const k of [ip && `ip:${ip}`, hash && `key:${hash}`]) {
      if (!k) continue;
      const n = (this.hits.get(k) ?? 0) + 1;
      this.hits.set(k, n);
      if (n > WRITES) throw new HttpError(429, 'slow');
    }
  }

  /* --- requêtes --- */

  async fetch(request) {
    try {
      const hash = await hashKey(request.headers.get('x-dk-key'));
      const admin = new URL(request.url).pathname.startsWith('/api/admin/');
      if (admin || (request.method !== 'GET' && request.method !== 'HEAD')) this.brake(request, hash);
      return admin ? await this.admin(request) : await this.route(request, hash);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...(e.extra ?? {}) }, e.status);
      console.error(e);
      return json({ error: 'server' }, 500);
    }
  }

  async readBody(request, max = MAX_BODY) {
    const len = Number(request.headers.get('content-length') || 0);
    if (len > max) throw new HttpError(413, 'too_large');
    const text = await request.text();
    if (text.length > max || (text.length * 3 > max && new TextEncoder().encode(text).length > max)) throw new HttpError(413, 'too_large');
    try {
      return JSON.parse(text);
    } catch {
      throw bad('json');
    }
  }

  async route(request, hash) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');
    const method = request.method;
    const decode = (x) => {
      try {
        return decodeURIComponent(x);
      } catch {
        throw bad('id');
      }
    };

    if (path === '/api/tables') {
      if (method !== 'GET') throw new HttpError(405, 'method');
      return this.listTables();
    }
    if (path === '/api/profiles') {
      if (method === 'GET') return this.listProfiles(url);
      if (method === 'POST') return this.createProfiles(await this.readBody(request));
      throw new HttpError(405, 'method');
    }
    const sm = path.match(/^\/api\/profiles\/([^/]+)\/(stats|claim|code|devices|restore)$/);
    if (sm) {
      const id = decode(sm[1]);
      if (method !== (sm[2] === 'stats' ? 'GET' : 'POST')) throw new HttpError(405, 'method');
      if (sm[2] === 'stats') return this.profileStats(id);
      if (sm[2] === 'claim') return this.claim(id, hash, await this.readBody(request));
      if (sm[2] === 'code') return this.newCode(id, hash);
      if (sm[2] === 'devices') return this.keepMe(id, hash, await this.readBody(request));
      return this.restoreProfile(id, hash);
    }
    const pm = path.match(/^\/api\/profiles\/([^/]+)$/);
    if (pm) {
      if (method === 'DELETE') return this.deleteProfile(decode(pm[1]), hash);
      if (method !== 'PATCH') throw new HttpError(405, 'method');
      return this.patchProfile(decode(pm[1]), await this.readBody(request), hash);
    }
    const om = path.match(/^\/api\/ossuaire\/([^/]+)$/);
    if (om) {
      if (method === 'GET') return this.getOssuaire(decode(om[1]), hash);
      if (method === 'PUT') return this.putOssuaire(decode(om[1]), await this.readBody(request, MAX_OSSUAIRE), hash);
      throw new HttpError(405, 'method');
    }
    if (path === '/api/campaigns') {
      if (method !== 'GET') throw new HttpError(405, 'method');
      return this.listCampaigns(url);
    }
    const cm = path.match(/^\/api\/campaigns\/([^/]+)$/);
    if (cm) {
      const id = decode(cm[1]);
      if (method === 'GET') return this.getCampaign(id);
      if (method === 'PUT') return this.putCampaign(id, await this.readBody(request, MAX_CAMP_BODY), hash);
      if (method === 'DELETE') return this.deleteCampaign(id, hash);
      throw new HttpError(405, 'method');
    }
    if (path === '/api/feats') {
      if (method !== 'POST') throw new HttpError(405, 'method');
      return this.postFeat(await this.readBody(request), hash);
    }
    if (path === '/api/results') {
      if (method === 'GET') return this.listResults(url);
      if (method === 'POST') return this.postResult(await this.readBody(request), url.searchParams.get('dry') === '1', hash);
      throw new HttpError(405, 'method');
    }
    throw new HttpError(404, 'not_found');
  }

  /* --- clé d'appareil : réclamer, code, appareils --- */

  /** Lie cet appareil au profil (droits : docs/EXPLOITATION.md, « Clés »). */
  async claim(id, hash, b) {
    if (!hash) throw new HttpError(401, 'key');
    if (!isBody(b) || b.v !== 1) throw bad('v');
    const given = typeof b.code === 'string' ? b.code.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
    const code = given ? await sha256(`${id}:${given}`) : null;
    const now = this.now();
    let wrong = false;
    const n = this.ctx.storage.transactionSync(() => {
      const p = this.byId(id);
      if (!p) throw new HttpError(404, 'not_found');
      const had = this.devices(id);
      if (this.linked(id, hash)) return had;
      if (had && code) {
        const tries = (this.tries.get(id) ?? []).filter((at) => now - at < 3600_000);
        if (tries.length >= CODE_TRIES) throw new HttpError(429, 'slow');
        if (!p.code || !sameHash(code, p.code)) {
          this.tries.set(id, [...tries, now]);
          wrong = true;
          return had;
        }
      } else if (had) {
        const since = Number(this.row(`SELECT v FROM meta WHERE k = 'keys'`).v);
        if (now >= TRANSITION_END || p.closed || (p.created_at ?? 0) >= since || had >= MAX_DEVICES) throw new HttpError(403, 'claimed');
      }
      this.link(id, hash);
      return this.devices(id);
    });
    if (wrong) throw new HttpError(403, 'code');
    return json({ ok: true, devices: n });
  }

  /** Nouveau code de rattachement, à taper sur un autre appareil ; il remplace le précédent. */
  async newCode(id, hash) {
    this.own(id, hash);
    const letters = [...crypto.getRandomValues(new Uint8Array(10))].map((b) => CODE_ALPHABET[b % 32]).join('');
    const code = await sha256(`${id}:${letters}`);
    this.ctx.storage.transactionSync(() => {
      this.own(id, hash);
      this.sql.exec(`UPDATE profiles SET code = ? WHERE id = ?`, code, id);
    });
    return json({ code: `${letters.slice(0, 5)}-${letters.slice(5)}` });
  }

  /** Détache tous les autres appareils (le code en cours tombe avec eux : l'un d'eux a pu le voir), et ferme le
   *  rattachement sans code de la transition : sinon ils reviendraient seuls à leur prochaine ouverture. */
  keepMe(id, hash, b) {
    if (!isBody(b) || b.v !== 1 || b.keep !== 'me') throw bad('keep');
    return this.ctx.storage.transactionSync(() => {
      this.own(id, hash);
      this.sql.exec(`DELETE FROM keys WHERE pid = ? AND hash <> ?`, id, hash);
      this.sql.exec(`UPDATE profiles SET code = NULL, closed = 1 WHERE id = ?`, id);
      return json({ devices: this.devices(id) });
    });
  }

  /** Entrée en file d'un duel (appel du Lobby) : la fiche si l'appareil tient ce profil, { refused } sinon ; null : inconnu.
   *  Un profil sans appareil est lié à celui-ci. */
  enter(pid, hash) {
    return this.ctx.storage.transactionSync(() => {
      const prof = this.profileFor(pid);
      if (!prof) return null;
      if (!hash || (!this.linked(pid, hash) && this.devices(pid))) return { refused: true };
      this.link(pid, hash);
      return prof;
    });
  }

  /** /api/health?deep=1 */
  ping() {
    return { profiles: this.count(), rev: this.rev() };
  }

  /** Fiche d'un profil : bilan, forme, courbe des trophées, adversaires, style de jeu (js/stats.js). */
  profileStats(id) {
    const prof = this.byId(id);
    if (!prof) throw new HttpError(404, 'not_found');
    const games = this.gamesOf(prof);
    const known = new Map();
    const whose = (p) => {
      const k = `${p.pid ?? ''}:${nameKey(p.name)}`;
      if (!known.has(k)) known.set(k, (p.pid && this.byId(p.pid)) || this.byKey(nameKey(p.name)) || null);
      return known.get(k);
    };
    /** Chiffres d'une liste de parties : toutes, ou celles d'un genre (split). */
    const sheet = (list) => {
      const n = list.length;
      // adversaires, sans les bots : face-à-face (meilleur score que l'autre dans la même partie)
      const opp = new Map();
      for (const g of list) {
        g.ps.forEach((p, j) => {
          if (j === g.i || p.guest || p.bot) return;
          // le profil d'aujourd'hui (nom actuel, page à ouvrir), sinon le nom d'alors
          const q = whose(p);
          if (q?.id === id) return;
          const k = q?.id ?? nameKey(p.name);
          const o = opp.get(k) ?? { name: q?.name ?? p.name, ...(q ? { id: q.id } : {}), games: 0, won: 0, lost: 0 };
          o.games++;
          if (g.rs[g.i] > g.rs[j]) o.won++;
          else if (g.rs[g.i] < g.rs[j]) o.lost++;
          opp.set(k, o);
        });
      }
      const rivals = [...opp.values()].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name)).slice(0, 60);
      let streak = 0;
      for (let k = n - 1; k >= 0 && list[k].win === list[n - 1].win; k--) streak++;
      const style = summarize(list.map((g) => g.st));
      if (style) style.oral.fionHit += list.reduce((s, g) => s + lostFion(g.ps, g.i), 0);
      return {
        games: n,
        wins: list.filter((g) => g.win).length,
        avgScore: n ? Math.round(list.reduce((s, g) => s + g.score, 0) / n) : 0,
        bestScore: n ? Math.max(...list.map((g) => g.score)) : 0,
        avgRank: n ? +(list.reduce((s, g) => s + g.rank, 0) / n).toFixed(2) : 0,
        podiums: list.filter((g) => g.rank <= 3 && g.n > 2).length,
        form: list.slice(-10).map((g) => (g.win ? 'V' : 'D')),
        streak: n ? { win: list[n - 1].win, n: streak } : null,
        rivals,
        style,
      };
    };
    const online = games.filter((g) => g.mode === 'online');
    const powers = games.filter((g) => g.mode === 'powers');
    const plain = games.filter((g) => g.mode !== 'powers'); // les duels en ligne se jouent sans pouvoirs
    const rated = games.filter((g) => g.mode !== 'online' && g.d && Number.isFinite(g.d.after));
    return json({
      v: 1,
      profile: this.pub(prof),
      ...sheet(games),
      // les deux genres joués : les mêmes chiffres pour chacun (avec les pouvoirs, tours et scores n'ont rien à voir)
      ...(powers.length && plain.length ? { split: { plain: sheet(plain), powers: sheet(powers) } } : {}),
      modes: { classic: plain.length - online.length, powers: powers.length, online: online.length },
      online: { games: online.length, wins: online.filter((g) => g.win).length },
      peak: rated.length ? Math.max(...rated.map((g) => g.d.after)) : prof.trophies,
      history: rated.slice(-40).map((g) => ({ at: g.at, after: g.d.after, delta: g.d.delta })),
      first: games.length ? games[0].at : null,
      facts: this.factsFor(prof, games),
    });
  }

  /** Profil public, avec ses sceaux de campagne. */
  pub(r) {
    return publicProfile(r, sealsOfFeats(this.rows(`SELECT feat FROM feats WHERE pid = ?`, r.id).map((x) => x.feat)), this.devices(r.id) > 0);
  }

  listProfiles(url) {
    const rev = this.rev();
    const asked = url.searchParams.get('rev');
    if (asked !== null && Number(asked) === rev) return json({ v: 1, rev, unchanged: true });
    const profiles = this.rows(`SELECT * FROM profiles WHERE deleted_at IS NULL ORDER BY trophies DESC, name_key ASC`).map((r) => this.pub(r));
    return json({ v: 1, rev, profiles });
  }

  createProfiles(b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) throw bad('body');
    let items;
    if (Array.isArray(b.names)) {
      if (b.names.length > MAX_NAMES) throw bad('names');
      items = b.names
        .filter((n) => typeof n === 'string' && nameKey(cleanProfileName(n)))
        .map((n) => ({ name: cleanProfileName(n) }));
    } else if (typeof b.name === 'string') {
      items = [{ name: checkName(b.name), crest: checkCrest(b.crest) }];
    } else throw bad('names');

    return this.ctx.storage.transactionSync(() => {
      let created = 0;
      const out = items.map(({ name, crest }) => {
        const found = this.byKey(nameKey(name));
        if (found) return { ...this.pub(found), existing: true };
        if (this.count() >= MAX_PROFILES) throw new HttpError(409, 'profile_limit');
        created++;
        return { ...this.pub(this.insertProfile(name, crest ?? 0)), existing: false };
      });
      if (created) this.bump();
      return json({ rev: this.rev(), profiles: out });
    });
  }

  /** Une table annonce son état (RPC depuis l'objet Table) ; sans appareil connecté, elle sort de la liste. */
  noteTable({ code, peers, info }) {
    if (typeof code !== 'string' || !CODE_RE.test(code)) return;
    const now = this.now();
    if (!(peers > 0)) this.sql.exec(`DELETE FROM live_tables WHERE code = ?`, code);
    else
      this.sql.exec(
        `INSERT INTO live_tables(code, peers, info, updated_at) VALUES(?, ?, ?, ?)
         ON CONFLICT(code) DO UPDATE SET peers = excluded.peers, info = excluded.info, updated_at = excluded.updated_at`,
        code, Math.min(99, Math.floor(peers)), info ? JSON.stringify(info).slice(0, 4096) : null, now
      );
    this.sql.exec(`DELETE FROM live_tables WHERE updated_at < ?`, now - TABLE_TTL);
  }

  /** Tables ouvertes à rejoindre : un appareil au moins, vues récemment, partie pas terminée. */
  listTables() {
    const since = this.now() - TABLE_TTL;
    const tables = this.rows(`SELECT * FROM live_tables WHERE peers > 0 AND updated_at >= ? ORDER BY updated_at DESC LIMIT 40`, since)
      .map((r) => {
        let info = null;
        try {
          info = r.info ? JSON.parse(r.info) : null;
        } catch {
          /* rien */
        }
        return { code: r.code, peers: r.peers, at: r.updated_at, ...(info ?? { phase: 'waiting', players: [] }) };
      })
      .filter((t) => t.phase !== 'over')
      .slice(0, 20);
    return json({ tables });
  }

  patchProfile(id, b, hash) {
    if (!hash) throw new HttpError(401, 'key');
    if (!isBody(b)) throw bad('body');
    const name = b.name === undefined ? undefined : checkName(b.name);
    const crest = checkCrest(b.crest);
    const head = checkHead(b.head);
    return this.ctx.storage.transactionSync(() => {
      const p = this.own(id, hash);
      let look;
      if (b.look !== undefined) {
        // client resté en cache (look v1) : il écraserait la bannière v2 enregistrée, qu'il ne sait pas afficher
        const obj = !!b.look && typeof b.look === 'object' && !Array.isArray(b.look);
        if (obj && (b.look.v === undefined || b.look.v === 1) && parse(p.look, null)?.v === LOOK_VERSION) throw new HttpError(409, 'client_outdated');
        look = b.look === null ? null : cleanLook(b.look, rightsOf({ unlocks: parse(p.unlocks, []), legacy: parse(p.legacy, []) }));
        if (b.look !== null && !look) throw bad('look');
        if (look?.locked) throw new HttpError(403, 'locked', { locked: look.locked });
        look = look ? JSON.stringify(look) : null;
      }
      if (name !== undefined) {
        const other = this.byKey(nameKey(name));
        if (other && other.id !== id) throw new HttpError(409, 'name_taken', { profile: this.pub(other) });
      }
      const next = { ...p, ...(name !== undefined ? { name, name_key: nameKey(name) } : {}), ...(crest !== undefined ? { crest } : {}), ...(head !== undefined ? { head } : {}), ...(look !== undefined ? { look } : {}) };
      if (next.name !== p.name || next.crest !== p.crest || (next.head ?? null) !== (p.head ?? null) || (next.look ?? null) !== (p.look ?? null)) {
        next.updated_at = this.now();
        this.sql.exec(`UPDATE profiles SET name = ?, name_key = ?, crest = ?, head = ?, look = ?, updated_at = ? WHERE id = ?`, next.name, next.name_key, next.crest, next.head ?? null, next.look ?? null, next.updated_at, id);
        this.bump();
      }
      return json({ profile: this.pub(next), rev: this.rev() });
    });
  }

  /** Supprime un profil : invisible partout et nom libre tout de suite, effacé pour de bon après TRASH (les parties déjà
   *  comptées restent dans l'historique des résultats). */
  async deleteProfile(id, hash) {
    const out = this.ctx.storage.transactionSync(() => {
      this.own(id, hash);
      const now = this.now();
      // une clé de nom porte toujours des lettres sans accent (nameKey) : celle-ci ne peut être le nom de personne
      this.sql.exec(`UPDATE profiles SET deleted_at = ?, name_key = ?, updated_at = ? WHERE id = ?`, now, `supprimé:${id}`, now, id);
      this.bump();
      return { deleted: id, rev: this.rev(), until: now + TRASH };
    });
    await this.arm();
    return json(out);
  }

  /** Rend un profil supprimé (hash : un de ses appareils ; admin : sans clé). */
  async restoreProfile(id, hash, admin = false) {
    if (!admin && !hash) throw new HttpError(401, 'key');
    const out = this.ctx.storage.transactionSync(() => {
      const live = this.byId(id);
      if (live) {
        if (!admin) this.own(id, hash);
        return { profile: this.pub(live), rev: this.rev() }; // déjà là
      }
      const p = this.trashed(id);
      const now = this.now();
      if (!p || now - p.deleted_at >= TRASH) throw new HttpError(404, 'not_found');
      if (!admin && !this.linked(id, hash)) throw new HttpError(403, 'key');
      const other = this.byKey(nameKey(p.name));
      if (other) throw new HttpError(409, 'name_taken', { profile: this.pub(other) });
      this.sql.exec(`UPDATE profiles SET deleted_at = NULL, name_key = ?, updated_at = ? WHERE id = ?`, nameKey(p.name), now, id);
      this.bump();
      return { profile: this.pub(this.byId(id)), rev: this.rev() };
    });
    await this.arm();
    return json(out);
  }

  /** Efface pour de bon les profils supprimés depuis TRASH, avec ce qui n'était qu'à eux. */
  purge() {
    this.ctx.storage.transactionSync(() => {
      for (const { id } of this.rows(`SELECT id FROM profiles WHERE deleted_at <= ?`, this.now() - TRASH)) {
        for (const { cid } of this.rows(`SELECT cid FROM campaign_players WHERE pid = ?`, id)) this.leaveCampaign(cid, id);
        for (const t of ['keys', 'feats', 'ossuaire']) this.sql.exec(`DELETE FROM ${t} WHERE pid = ?`, id);
        this.sql.exec(`DELETE FROM profiles WHERE id = ?`, id);
      }
    });
  }

  /** Unique alarme : la prochaine purge, s'il y a un profil supprimé. */
  async arm() {
    const { at } = this.row(`SELECT MIN(deleted_at) AS at FROM profiles WHERE deleted_at IS NOT NULL`);
    if (at === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(Math.max(at + TRASH, this.now() + 1000));
  }

  async alarm() {
    this.purge();
    await this.arm();
  }

  /* --- progression de l'Ossuaire --- */

  getOssuaire(id, hash) {
    this.own(id, hash);
    const r = this.row(`SELECT * FROM ossuaire WHERE pid = ?`, id);
    if (!r) throw new HttpError(404, 'not_found');
    return json({ v: 1, savedAt: r.saved_at, meta: parse(r.meta, null) });
  }

  /** Garde la progression telle quelle : c'est l'app qui fusionne, avant d'envoyer (js/ossuaire/cloud.js). */
  putOssuaire(id, b, hash) {
    if (!hash) throw new HttpError(401, 'key');
    if (!isBody(b) || b.v !== 1) throw bad('v');
    if (!Number.isFinite(b.savedAt) || b.savedAt <= 0) throw bad('savedAt');
    if (!isBody(b.meta)) throw bad('meta');
    const savedAt = Math.round(Math.min(b.savedAt, this.now() + AHEAD));
    return this.ctx.storage.transactionSync(() => {
      this.own(id, hash);
      this.sql.exec(`INSERT OR REPLACE INTO ossuaire(pid, saved_at, meta) VALUES(?, ?, ?)`, id, savedAt, JSON.stringify(b.meta));
      return json({ ok: true, savedAt });
    });
  }

  storedResult(gameId) {
    const r = this.row(`SELECT * FROM results WHERE game_id = ?`, gameId);
    return r && { gameId: r.game_id, endedAt: r.ended_at, rated: !!r.rated, body: JSON.parse(r.body), deltas: JSON.parse(r.deltas) };
  }

  /** Résultat d'une partie : n'importe quelle clé d'appareil (on joue souvent à plusieurs sur un téléphone prêté). */
  postResult(raw, dry, hash) {
    this.anyKey(hash);
    const body = checkResult(raw, false, this.now());
    // dry=1 : aucune écriture n'est faite (et aucune transaction n'est ouverte).
    if (dry) return json(this.record(body, true));
    return this.ctx.storage.transactionSync(() => {
      // un doublon n'écrit rien : il ne compte pas dans la journée de l'appareil
      const fresh = !this.storedResult(body.gameId) && !this.cancelled(body.gameId);
      if (fresh && hash && this.row(`SELECT COUNT(*) AS n FROM results WHERE author = ? AND created_at > ?`, hash, this.now() - DAY).n >= DAILY) throw new HttpError(429, 'slow');
      return json(this.record(body, false, false, hash));
    });
  }

  /** Partie retirée par l'administration : un appareil qui la renvoie ne la fait pas revenir. */
  cancelled(gameId) {
    return !!this.row(`SELECT 1 AS x FROM cancelled_results WHERE game_id = ?`, gameId);
  }

  /**
   * Résultat d'un duel en ligne (appel direct de l'objet Match, jamais par HTTP). Mêmes calculs que POST
   * /api/results ; les joueurs ne sont résolus que par leur pid (un profil supprimé entre-temps n'est pas recréé).
   * Le premier envoi compte : un second envoi du même duel rend duplicate:true et les mêmes écarts.
   */
  postOnline(raw) {
    const body = checkResult(raw, true, this.now());
    return this.ctx.storage.transactionSync(() => this.record(body, false, true));
  }

  /** Fiche d'un profil pour le Lobby : nom, tête, bannière, trophées (la valeur du serveur), parties, victoires et paliers
   *  (niveau et rang du médaillon), ou null. */
  profileFor(pid) {
    if (typeof pid !== 'string' || !pid || pid.length > 64) return null;
    const r = this.byId(pid);
    return r ? { pid: r.id, name: r.name, head: r.head ?? null, look: parse(r.look, null), trophies: r.trophies, duel: r.duel ?? DUEL_START, games: r.games, wins: r.wins, unlocks: parse(r.unlocks, []), legacy: parse(r.legacy, []) } : null;
  }

  /** Enregistre un résultat validé (dry : calcul seul, sans écriture). */
  record(body, dry, byPid = false, author = null) {
    // 1. Partie déjà comptée : on renvoie le résultat enregistré.
    const done = this.storedResult(body.gameId);
    if (done) return { gameId: done.gameId, rated: done.rated, duplicate: true, deltas: done.deltas, rev: this.rev() };
    if (this.cancelled(body.gameId)) return { gameId: body.gameId, rated: false, duplicate: true, deltas: [], rev: this.rev() };

    // 2. Joueurs notés : humains non invités, résolus par pid, sinon par nom, sinon créés.
    let created = 0;
    let count = this.count();
    const seen = new Set();
    const rated = [];
    for (const p of body.players) {
      if (p.bot || p.guest) continue;
      const key = nameKey(p.name);
      let prof = byPid ? p.pid && this.byId(p.pid) : (p.pid && this.byId(p.pid)) || this.byKey(key);
      if (!prof) {
        // profil supprimé : pas recréé par une partie qui porte encore son identifiant (il garde ainsi son nom à rendre)
        if (byPid || seen.has(`k:${key}`) || count >= MAX_PROFILES || this.trashed(p.pid)) continue;
        if (dry) prof = { id: null, name: p.name, name_key: key, trophies: START, games: 0, wins: 0 };
        else prof = this.insertProfile(p.name);
        count++;
        created++;
      }
      const tag = prof.id ? `i:${prof.id}` : `k:${key}`;
      if (seen.has(tag)) continue; // même profil deux fois dans la partie : seul le premier compte
      seen.add(tag);
      seen.add(`k:${prof.name_key}`);
      rated.push({ p, prof });
    }

    // 3. Ratings et rangs recalculés par le serveur, à partir de ses propres trophées.
    const isRated = rated.length >= 2;
    let deltas = [];
    if (isRated) {
      // en ligne : la cote ; à table : les trophées (js/elo.js)
      const duel = body.mode === 'online';
      const out = duel
        ? rateDuel(rated.map(({ p, prof }, i) => ({ id: i, rating: prof.duel ?? DUEL_START, score: p.score, games: prof.duels ?? 0 })))
        : rate(rated.map(({ p, prof }, i) => ({ id: i, rating: prof.trophies, score: p.score, games: (prof.games ?? 0) - (prof.duels ?? 0) })));
      const rk = ranks(rated.map(({ p }) => p.score));
      deltas = out.map((d, i) => ({ pid: rated[i].prof.id, name: rated[i].p.name, before: d.before, after: d.after, delta: d.delta }));
      if (!dry) {
        const now = this.now();
        rated.forEach(({ prof }, i) => {
          this.sql.exec(
            `UPDATE profiles SET ${duel ? 'duels = COALESCE(duels, 0) + 1, duel' : 'trophies'} = ?, games = games + 1, wins = wins + ?, updated_at = ? WHERE id = ?`,
            out[i].after, rk[i] === 1 ? 1 : 0, now, prof.id,
          );
        });
      }
    }

    // 4. Résultat enregistré (même non noté, pour que les envois suivants soient des doublons).
    if (!dry) {
      this.sql.exec(
        `INSERT INTO results(game_id, ended_at, rated, body, deltas, created_at, author) VALUES(?, ?, ?, ?, ?, ?, ?)`,
        body.gameId, body.endedAt, isRated ? 1 : 0, JSON.stringify(body), JSON.stringify(deltas), this.now(), author,
      );
      let moved = false;
      for (const { prof } of rated) {
        const fresh = prof.id && this.byId(prof.id);
        if (fresh && this.refreshUnlocks(fresh)) moved = true;
      }
      if (created || isRated || moved) this.bump();
    }
    return { gameId: body.gameId, rated: isRated, duplicate: false, deltas, rev: this.rev() };
  }

  /** Exploit ou sceau de campagne (s-<sceau>) pour les joueurs nommés d'une campagne : { v: 1, feat, players: [{ pid?, name }] }. */
  postFeat(b, hash) {
    this.anyKey(hash);
    if (!b || typeof b !== 'object' || b.v !== 1 || !(CAMP_FEATS.includes(b.feat) || SEAL_FEATS.includes(b.feat))) throw bad('feat');
    const players = checkPlayers(b.players);
    return this.ctx.storage.transactionSync(() => {
      let moved = false;
      const out = [];
      for (const p of players) {
        const key = nameKey(p.name);
        if (!key) continue;
        let prof = (p.pid && this.byId(p.pid)) || this.byKey(key);
        if (!prof) {
          if (this.count() >= MAX_PROFILES || this.trashed(p.pid)) continue;
          prof = this.insertProfile(p.name);
          moved = true;
        }
        const had = this.rows(`SELECT 1 FROM feats WHERE pid = ? AND feat = ?`, prof.id, b.feat).length > 0;
        // (un exploit déjà connu ne compte pas dans la journée de l'appareil ; un refus annule tout l'envoi)
        if (!had && hash && this.row(`SELECT COUNT(*) AS n FROM feats WHERE author = ? AND at > ?`, hash, this.now() - DAY).n >= DAILY) throw new HttpError(429, 'slow');
        this.sql.exec(`INSERT OR IGNORE INTO feats(pid, feat, at, author) VALUES(?, ?, ?, ?)`, prof.id, b.feat, this.now(), hash);
        if (!had && SEAL_FEATS.includes(b.feat)) moved = true; // un sceau nouveau : les autres appareils doivent le voir
        if (this.refreshUnlocks(this.byId(prof.id))) moved = true;
        out.push(this.pub(this.byId(prof.id)));
      }
      if (moved) this.bump();
      return json({ rev: this.rev(), profiles: out });
    });
  }

  /* ---------- Campagnes gardées ---------- */

  /** Campagnes des profils demandés (?pids=a,b) : [{ id, savedAt, sum }], la plus récente d'abord. */
  listCampaigns(url) {
    const pids = String(url.searchParams.get('pids') ?? '').split(',').map((x) => x.trim()).filter((x) => x && x.length <= 64).slice(0, 8);
    if (!pids.length) return json({ v: 1, campaigns: [] });
    const rows = this.rows(
      `SELECT DISTINCT c.id, c.saved_at, c.sum FROM campaigns c JOIN campaign_players cp ON cp.cid = c.id JOIN profiles p ON p.id = cp.pid AND p.deleted_at IS NULL WHERE cp.pid IN (${pids.map(() => '?').join(',')}) ORDER BY c.saved_at DESC LIMIT 20`,
      ...pids
    );
    return json({ v: 1, campaigns: rows.map((r) => ({ id: r.id, savedAt: r.saved_at, sum: parse(r.sum, null) })) });
  }

  getCampaign(id) {
    const r = this.row(`SELECT * FROM campaigns WHERE id = ?`, id);
    if (!r) throw new HttpError(404, 'not_found');
    return json({ v: 1, id: r.id, savedAt: r.saved_at, game: parse(r.game, null) });
  }

  /** Profils enregistrés avec une campagne (supprimés compris : elle reste protégée le temps qu'on puisse les rendre). */
  campPlayers(id) {
    return this.rows(`SELECT pid FROM campaign_players WHERE cid = ?`, id).map((x) => x.pid);
  }

  /**
   * Droit d'écrire une campagne : la clé est liée à l'un de ses joueurs, ou aucun de ses joueurs n'est réclamé.
   * Campagne déjà gardée : ses joueurs enregistrés font foi, et l'auteur du premier envoi peut toujours. Si personne
   * n'est réclamé, seul cet auteur peut (une campagne d'avant les clés n'en a pas : comme avant).
   * (Envoi sans clé d'une campagne sans auteur : voir putCampaign.)
   */
  mayWriteCampaign(pids, hash, author) {
    if (hash && author === hash) return true;
    if (pids.some((pid) => this.linked(pid, hash))) return true;
    return !pids.some((pid) => this.devices(pid)) && (!author || !hash);
  }

  /**
   * Garde une campagne : { v: 1, savedAt, players: [{ pid?, name }], sum, game }. La plus récente gagne
   * (un envoi plus ancien que celui gardé est ignoré : stale).
   */
  putCampaign(id, b, hash) {
    this.anyKey(hash);
    if (typeof id !== 'string' || !id || id.length > 64) throw bad('id');
    if (!isBody(b) || b.v !== 1) throw bad('body');
    if (!Number.isFinite(b.savedAt) || b.savedAt <= 0) throw bad('savedAt');
    if (!isPlayable(b.game) || b.game.campaign?.id !== id) throw bad('game');
    if (!isCampSummary(b.sum)) throw bad('sum');
    const players = checkPlayers(b.players);
    const ahead = this.now() + AHEAD;
    const savedAt = Math.min(b.savedAt, ahead);
    const refuse = () => new HttpError(hash ? 403 : 401, 'key');
    return this.ctx.storage.transactionSync(() => {
      const old = this.row(`SELECT saved_at, author FROM campaigns WHERE id = ?`, id);
      const known = old ? this.campPlayers(id) : [];
      // vieille app encore ouverte (sans clé) : elle peut finir d'envoyer une campagne sans auteur, même si l'un des
      // joueurs a été réclamé depuis un autre appareil ; refusée, sa partie serait perdue. anyKey y met fin le 2027-01-20.
      const lax = !hash && !old?.author;
      if (old && !lax && !this.mayWriteCampaign(known, hash, old.author)) throw refuse();
      if (old && Math.min(old.saved_at, ahead) > savedAt) return json({ ok: true, stale: true, savedAt: old.saved_at });
      const pids = [];
      for (const p of players) {
        const prof = (p.pid && this.byId(p.pid)) || (nameKey(p.name) && this.byKey(nameKey(p.name)));
        if (prof) pids.push(prof.id);
      }
      if (!pids.length) throw bad('players');
      if (!old && !lax && !this.mayWriteCampaign(pids, hash, null)) throw refuse();
      if (old) this.sql.exec(`UPDATE campaigns SET saved_at = ?, sum = ?, game = ? WHERE id = ?`, savedAt, JSON.stringify(b.sum), JSON.stringify(b.game), id);
      else this.sql.exec(`INSERT INTO campaigns(id, saved_at, sum, game, author) VALUES(?, ?, ?, ?, ?)`, id, savedAt, JSON.stringify(b.sum), JSON.stringify(b.game), hash);
      for (const pid of pids) this.sql.exec(`INSERT OR IGNORE INTO campaign_players(cid, pid) VALUES(?, ?)`, id, pid);
      if (!old) this.makeRoom(id, pids, hash);
      return json({ ok: true, savedAt });
    });
  }

  /**
   * Une campagne de plus : au-delà des plafonds (par profil, puis en tout), les plus anciennes de l'auteur de l'envoi
   * s'effacent, jamais celles d'un autre ; s'il n'en a pas, l'envoi est refusé (409, tout est annulé).
   * Le plafond par profil se règle entre les profils de cet appareil, s'il en tient un dans cette campagne : celles qu'une
   * autre clé a écrites (stockage vidé, autre téléphone) perdent seulement ce joueur, et restent aux autres. Un compagnon
   * qui a déjà ses 20 campagnes n'empêche pas l'envoi : son propre appareil fera la place au sien.
   */
  makeRoom(id, pids, hash) {
    // campagne d'avant les clés (sans auteur) : à l'appareil lié à l'un de ses joueurs ; sans clé, si aucun n'est réclamé
    const mine = (c) => {
      if (c.author) return c.author === hash;
      const its = this.campPlayers(c.id);
      return hash ? its.some((pid) => this.linked(pid, hash)) : !its.some((pid) => this.devices(pid));
    };
    const evict = (over, rows, pid = null) => {
      for (const c of rows) {
        if (over <= 0) return;
        if (c.id === id) continue;
        if (pid !== null && c.author !== hash) this.leaveCampaign(c.id, pid);
        else if (mine(c)) this.dropCampaign(c.id);
        else continue;
        over--;
      }
      if (over > 0) throw new HttpError(409, 'campaign_limit');
    };
    const held = pids.filter((pid) => this.linked(pid, hash));
    for (const pid of held.length ? held : pids) {
      const rows = this.rows(`SELECT c.id, c.author FROM campaigns c JOIN campaign_players cp ON cp.cid = c.id WHERE cp.pid = ? ORDER BY c.saved_at ASC`, pid);
      evict(rows.length - MAX_CAMP_PLAYER, rows, held.length ? pid : null);
    }
    const n = this.row(`SELECT COUNT(*) AS n FROM campaigns`).n;
    if (n > MAX_CAMPAIGNS) evict(n - MAX_CAMPAIGNS, this.rows(`SELECT id, author FROM campaigns ORDER BY saved_at ASC`));
  }

  /** Retire un joueur d'une campagne gardée ; sans plus aucun joueur, elle s'efface. */
  leaveCampaign(id, pid) {
    this.sql.exec(`DELETE FROM campaign_players WHERE cid = ? AND pid = ?`, id, pid);
    if (!this.campPlayers(id).length) this.dropCampaign(id);
  }

  dropCampaign(id) {
    this.sql.exec(`DELETE FROM campaigns WHERE id = ?`, id);
    this.sql.exec(`DELETE FROM campaign_players WHERE cid = ?`, id);
  }

  /** Oublie une campagne (pour tous ses joueurs) : mêmes droits que pour l'écrire. */
  deleteCampaign(id, hash) {
    this.anyKey(hash);
    return this.ctx.storage.transactionSync(() => {
      const old = this.row(`SELECT author FROM campaigns WHERE id = ?`, id);
      if (old && !this.mayWriteCampaign(this.campPlayers(id), hash, old.author)) throw new HttpError(hash ? 403 : 401, 'key');
      this.dropCampaign(id);
      return json({ deleted: id });
    });
  }

  /* ---------- Administration (docs/EXPLOITATION.md) ---------- */

  /** Sans le secret ADMIN_KEY, ou avec une mauvaise clé : 404, comme si rien n'existait. */
  async admin(request) {
    const secret = this.env.ADMIN_KEY;
    const given = request.headers.get('x-admin-key');
    if (typeof secret !== 'string' || !secret || !given || !sameHash(await sha256(given), await sha256(secret))) throw new HttpError(404, 'not_found');
    const op = new URL(request.url).pathname.replace(/^\/api\/admin\//, '').replace(/\/+$/, '');
    const POSTS = { release: this.release, restore: this.adminRestore, 'cancel-result': this.cancelResult, bookmark: this.bookmark, rewind: this.rewind };
    if (op === 'export') {
      if (request.method !== 'GET') throw new HttpError(405, 'method');
      return this.exportAll();
    }
    if (!Object.hasOwn(POSTS, op)) throw new HttpError(404, 'not_found');
    if (request.method !== 'POST') throw new HttpError(405, 'method');
    const b = await this.readBody(request);
    if (!isBody(b)) throw bad('body');
    return POSTS[op].call(this, b);
  }

  /** Tout ce que garde cet objet, sauf les empreintes (clés, codes, auteurs) : un appareil n'y est qu'un nombre. */
  exportAll() {
    const strip = ({ code, author, ...r }) => r; // eslint-disable-line no-unused-vars
    const table = (name) => this.rows(`SELECT * FROM ${name}`).map(strip);
    return json({
      v: 1,
      at: this.now(),
      meta: Object.fromEntries(this.rows(`SELECT k, v FROM meta`).map((r) => [r.k, r.v])),
      profiles: table('profiles').map((p) => ({ ...p, devices: this.devices(p.id) })),
      results: table('results'),
      cancelled: table('cancelled_results'),
      feats: table('feats'),
      campaigns: table('campaigns'),
      campaignPlayers: table('campaign_players'),
      ossuaire: table('ossuaire'),
    });
  }

  /** { pid } : détache tous les appareils d'un profil (téléphone perdu, profil réclamé par erreur) ; il redevient libre. */
  release(b) {
    return this.ctx.storage.transactionSync(() => {
      if (!this.byId(b.pid ?? '')) throw new HttpError(404, 'not_found');
      const released = this.devices(b.pid);
      this.sql.exec(`DELETE FROM keys WHERE pid = ?`, b.pid);
      this.sql.exec(`UPDATE profiles SET code = NULL, closed = NULL WHERE id = ?`, b.pid);
      this.bump();
      return json({ released });
    });
  }

  adminRestore(b) {
    return this.restoreProfile(String(b.pid ?? ''), null, true);
  }

  /** { gameId } : retire une partie, puis rejoue toutes les autres (trophées, parties, victoires). Paliers atteints gardés. */
  cancelResult(b) {
    return this.ctx.storage.transactionSync(() => {
      const r = this.row(`SELECT * FROM results WHERE game_id = ?`, String(b.gameId ?? ''));
      if (!r) throw new HttpError(404, 'not_found');
      this.sql.exec(`INSERT OR REPLACE INTO cancelled_results(game_id, at, body) VALUES(?, ?, ?)`, r.game_id, this.now(), r.body);
      this.sql.exec(`DELETE FROM results WHERE game_id = ?`, r.game_id);
      this.replayRatings();
      return json({ cancelled: r.game_id, rev: this.rev() });
    });
  }

  /** Signets de restauration de Durable Objects : 30 jours en arrière, absents sous `wrangler dev`. */
  async mark(at) {
    const min = this.now() - 30 * DAY;
    if (at !== undefined && !(Number.isFinite(at) && at >= min && at <= this.now())) throw bad('at');
    try {
      return at === undefined ? await this.ctx.storage.getCurrentBookmark() : await this.ctx.storage.getBookmarkForTime(at);
    } catch (e) {
      console.error('signet', e);
      throw new HttpError(501, 'bookmark');
    }
  }

  /** { at? } : signet d'à présent, ou de l'heure `at` (ms). */
  async bookmark(b) {
    return json({ bookmark: await this.mark(b.at), at: b.at ?? this.now() });
  }

  /** { bookmark } ou { at } : remet TOUT cet objet dans l'état de ce signet, puis redémarre ; `undo` : signet pour revenir. */
  async rewind(b) {
    if (typeof b.bookmark !== 'string' && b.at === undefined) throw bad('bookmark');
    const to = typeof b.bookmark === 'string' ? b.bookmark : await this.mark(b.at);
    let undo;
    try {
      undo = await this.ctx.storage.onNextSessionRestoreBookmark(to);
    } catch (e) {
      console.error('retour en arrière', e);
      throw new HttpError(501, 'bookmark');
    }
    setTimeout(() => this.ctx.abort('retour à un signet'), 250); // le temps que la réponse parte
    return json({ ok: true, to, undo });
  }

  listResults(url) {
    const n = Number(url.searchParams.get('limit') ?? 50);
    const limit = Number.isInteger(n) && n > 0 ? Math.min(n, 200) : 50;
    const results = this.rows(`SELECT * FROM results ORDER BY ended_at DESC, created_at DESC LIMIT ?`, limit).map((r) => {
      const body = JSON.parse(r.body);
      return {
        gameId: r.game_id,
        endedAt: r.ended_at,
        rated: !!r.rated,
        // duel en ligne : mode 'online' et motif de fin (end : score, resign, timeout, gone), pour l'étiquette
        ...(body.mode === 'online' ? { mode: 'online', ...(body.end ? { end: body.end } : {}) } : {}),
        players: body.players,
        deltas: JSON.parse(r.deltas),
      };
    });
    return json({ results });
  }
}

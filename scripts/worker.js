// Worker Cloudflare :
//  - les fichiers de l'app sont servis par Workers Static Assets (dist/, voir wrangler.jsonc) ;
//    le Worker ne s'exécute d'abord que pour /api/* ;
//  - /api/table/CODE : une « table » partagée (Durable Object + WebSocket) pour jouer en direct
//    à plusieurs appareils sur la même partie ;
//  - /api/profiles, /api/results, /api/feats : profils partagés et trophées (Durable Object SQLite « Profiles ») ;
//  - /api/lobby, /api/match/ID, /api/online : duel en ligne du mode Classique (objets Lobby et Match, ./online.js).
import { DurableObject } from 'cloudflare:workers';
import { LOBBY_PATH, MATCH_PATH, ONLINE_PATH, MATCH_ID, RESULT_PREFIX, END, TAUNTS, T } from './online/proto.js';
import { rate, ranks, nameKey, cleanProfileName, START } from './elo.js';
import { cleanStats, summarize } from './stats.js';
import { UNLOCK_RULES, CAMP_FEATS, SEAL_FEATS, sealsOfFeats, factsOf, unlockedOf, cleanLook, legacyOf, rightsOf, LOOK_VERSION } from './unlocks.js';

export { Lobby, Match } from './online.js';

const ELO_RULES = 2; // version des règles de trophées : un changement rejoue l'historique (Profiles.replayRatings)

const CODE_RE = /^[A-HJ-NP-Z2-9]{5}$/; // pas de I, O, 0, 1 : codes lisibles à voix haute
const MAX_HISTORY = 200;
const MAX_STATE = 256 * 1024;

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
      return json({ ok: true, v: 2 });
    }
    if (/^\/api\/(profiles|results|tables|feats|campaigns)(\/|$)/.test(url.pathname)) {
      return env.PROFILES.get(env.PROFILES.idFromName('global')).fetch(request);
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);
    return env.ASSETS.fetch(request);
  },
};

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
    await this.note(null, true);
    return new Response(null, { status: 101, webSocket: client });
  }

  /**
   * Annonce la table à la liste des tables ouvertes (objet Profiles) : joueurs, scores, appareils.
   * Au plus une fois toutes les 10 s pendant le jeu ; tout de suite à l'arrivée ou au départ d'un appareil.
   */
  async note(except, now = false) {
    try {
      if (!now && Date.now() - (this.noted ?? 0) < 10_000) return;
      this.noted = Date.now();
      this.code ??= await this.ctx.storage.get('code');
      if (!this.code) return;
      const g = (await this.meta()).game;
      const info = g
        ? {
            phase: String(g.phase ?? ''),
            mode: g.campaign ? 'adventure' : String(g.mode ?? 'classic'),
            round: Number(g.round) || 1,
            target: Number(g.target) || null,
            players: (Array.isArray(g.players) ? g.players : []).slice(0, 10).map((p) => ({
              name: String(p?.name ?? '').slice(0, 18),
              score: Number(p?.score) || 0,
              ...(typeof p?.head === 'string' ? { head: p.head.slice(0, 16) } : {}),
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
    return { type: 'state', rev: m.rev, game: m.game, canUndo: m.hlen > m.hstart, peers: this.peers(), seats: this.seats() };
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
    if (msg.rev !== m.rev) {
      ws.send(JSON.stringify({ ...(await this.snapshot(m)), rejected: true }));
      return;
    }
    const validGame = (g) => g === null || (typeof g === 'object' && !Array.isArray(g) && g.v === 1);

    if (msg.type === 'act') {
      if (!validGame(msg.game) || msg.game === null) return;
      await this.ctx.storage.put(`h:${m.hlen}`, m.game);
      m.hlen++;
      if (m.hlen - m.hstart > MAX_HISTORY) {
        await this.ctx.storage.delete(`h:${m.hstart}`);
        m.hstart++;
      }
      m.game = msg.game;
    } else if (msg.type === 'undo') {
      if (m.hlen <= m.hstart) {
        ws.send(JSON.stringify({ ...(await this.snapshot(m)), rejected: true }));
        return;
      }
      m.hlen--;
      m.game = (await this.ctx.storage.get(`h:${m.hlen}`)) ?? null;
      await this.ctx.storage.delete(`h:${m.hlen}`);
    } else {
      if (!validGame(msg.game)) return;
      const keys = [...(await this.ctx.storage.list({ prefix: 'h:' })).keys()];
      for (let i = 0; i < keys.length; i += 128) await this.ctx.storage.delete(keys.slice(i, i + 128));
      m.hstart = m.hlen = 0;
      m.game = msg.game;
    }
    m.rev++;
    await this.ctx.storage.put('meta', m);
    this.broadcast({ ...(await this.snapshot(m)), by: msg.by ?? null, op: msg.type });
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
    const now = Date.now();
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
function checkResult(b, online = false) {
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
    endedAt: num(b.endedAt) ?? Date.now(),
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

const publicProfile = (r, seals = []) => ({
  id: r.id,
  seals,
  name: r.name,
  look: parse(r.look, null),
  unlocks: parse(r.unlocks, []),
  legacy: parse(r.legacy, []),
  crest: r.crest,
  head: r.head ?? null,
  trophies: r.trophies,
  games: r.games,
  wins: r.wins,
  updatedAt: r.updated_at,
});

/**
 * Un seul objet (idFromName('global')) : il traite les requêtes une à une, et chaque écriture
 * se fait dans une transaction (transactionSync). Un résultat est identifié par l'id de la partie :
 * le premier envoi compte, les suivants reçoivent les mêmes deltas (duplicate:true).
 */
export class Profiles extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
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
    if (!this.rows(`PRAGMA table_info(profiles)`).some((c) => c.name === 'head')) this.sql.exec(`ALTER TABLE profiles ADD COLUMN head TEXT`);
    // v72 : trophées avec expérience et placement (js/elo.js) : tout l'historique est rejoué une fois
    if (this.row(`SELECT v FROM meta WHERE k = 'elo'`)?.v !== String(ELO_RULES)) this.ctx.storage.transactionSync(() => this.replayRatings());
    // v76 : armoiries (look), paliers atteints (unlocks), exploits de campagne (feats)
    const cols = this.rows(`PRAGMA table_info(profiles)`).map((c) => c.name);
    if (!cols.includes('look')) this.sql.exec(`ALTER TABLE profiles ADD COLUMN look TEXT`);
    if (!cols.includes('unlocks')) this.sql.exec(`ALTER TABLE profiles ADD COLUMN unlocks TEXT`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS feats(pid TEXT NOT NULL, feat TEXT NOT NULL, at INTEGER, PRIMARY KEY(pid, feat))`);
    // v84 : campagnes gardées avec les profils de leurs joueurs (reprises depuis n'importe quel appareil)
    this.sql.exec(`CREATE TABLE IF NOT EXISTS campaigns(id TEXT PRIMARY KEY, saved_at INTEGER NOT NULL, sum TEXT NOT NULL, game TEXT NOT NULL)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS campaign_players(cid TEXT NOT NULL, pid TEXT NOT NULL, PRIMARY KEY(cid, pid))`);
    // v97 : droits acquis de la bannière v1, figés une seule fois (avant le recalcul des paliers v2 ci-dessous) :
    // pièces et têtes que chaque profil avait par ses paliers v1 (js/unlocks.js : legacyOf). Un profil créé après n'en a pas.
    if (!this.rows(`PRAGMA table_info(profiles)`).some((c) => c.name === 'legacy')) this.sql.exec(`ALTER TABLE profiles ADD COLUMN legacy TEXT`);
    if (this.row(`SELECT v FROM meta WHERE k = 'legacy'`)?.v !== '1')
      this.ctx.storage.transactionSync(() => {
        for (const p of this.rows(`SELECT id, unlocks FROM profiles`)) {
          const legacy = legacyOf(parse(p.unlocks, []));
          if (legacy.length) this.sql.exec(`UPDATE profiles SET legacy = ? WHERE id = ?`, JSON.stringify(legacy), p.id);
        }
        this.sql.exec(`INSERT OR REPLACE INTO meta(k, v) VALUES('legacy', '1')`);
        this.bump();
      });
    if (this.row(`SELECT v FROM meta WHERE k = 'unlocks'`)?.v !== String(UNLOCK_RULES))
      this.ctx.storage.transactionSync(() => {
        for (const p of this.rows(`SELECT * FROM profiles`)) this.refreshUnlocks(p);
        this.sql.exec(`INSERT OR REPLACE INTO meta(k, v) VALUES('unlocks', ?)`, String(UNLOCK_RULES));
        this.bump();
      });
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
    const rated = games.filter((g) => g.d && Number.isFinite(g.d.after));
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
    this.sql.exec(`UPDATE profiles SET unlocks = ?, updated_at = ? WHERE id = ?`, JSON.stringify(all), Date.now(), prof.id);
    return true;
  }

  /** Rejoue toutes les parties notées dans l'ordre, avec les règles actuelles de js/elo.js : trophées, parties,
   *  victoires et écarts enregistrés sont recalculés (les profils supprimés comptent encore pour leurs adversaires). */
  replayRatings() {
    const st = new Map(); // pid -> { r, g, w }
    const get = (pid) => st.get(pid) ?? (st.set(pid, { r: START, g: 0, w: 0 }), st.get(pid));
    for (const res of this.rows(`SELECT game_id, body, deltas FROM results WHERE rated = 1 ORDER BY ended_at ASC, created_at ASC`)) {
      const old = JSON.parse(res.deltas);
      const players = JSON.parse(res.body).players ?? [];
      const list = old
        .map((d) => ({ d: { ...d, pid: d.pid || this.byKey(nameKey(d.name))?.id || null }, p: players.find((p) => p.name === d.name) }))
        .filter((x) => x.d.pid && x.p);
      if (list.length < 2) continue;
      const out = rate(list.map(({ d, p }, i) => ({ id: i, rating: get(d.pid).r, score: p.score, games: get(d.pid).g })));
      const rk = ranks(list.map(({ p }) => p.score));
      const deltas = out.map((o, i) => {
        const me = get(list[i].d.pid);
        me.r = o.after;
        me.g++;
        if (rk[i] === 1) me.w++;
        return { pid: list[i].d.pid, name: list[i].d.name, before: o.before, after: o.after, delta: o.delta, xp: o.xp };
      });
      this.sql.exec(`UPDATE results SET deltas = ? WHERE game_id = ?`, JSON.stringify(deltas), res.game_id);
    }
    const now = Date.now();
    for (const p of this.rows(`SELECT id FROM profiles`)) {
      const x = st.get(p.id) ?? { r: START, g: 0, w: 0 };
      this.sql.exec(`UPDATE profiles SET trophies = ?, games = ?, wins = ? , updated_at = ? WHERE id = ?`, x.r, x.g, x.w, now, p.id);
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
    return this.row(`SELECT * FROM profiles WHERE id = ?`, id);
  }
  byKey(key) {
    return this.row(`SELECT * FROM profiles WHERE name_key = ?`, key);
  }
  count() {
    return this.row(`SELECT COUNT(*) AS n FROM profiles`).n;
  }
  insertProfile(name, crest = 0) {
    const now = Date.now();
    const p = { id: crypto.randomUUID(), name, name_key: nameKey(name), crest, trophies: START, games: 0, wins: 0, created_at: now, updated_at: now };
    this.sql.exec(
      `INSERT INTO profiles(id, name, name_key, crest, trophies, games, wins, created_at, updated_at) VALUES(?, ?, ?, ?, ?, 0, 0, ?, ?)`,
      p.id, p.name, p.name_key, p.crest, p.trophies, now, now,
    );
    return p;
  }

  /* --- requêtes --- */

  async fetch(request) {
    try {
      return await this.route(request);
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
    if (text.length > max) throw new HttpError(413, 'too_large');
    try {
      return JSON.parse(text);
    } catch {
      throw bad('json');
    }
  }

  async route(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');
    const method = request.method;

    if (path === '/api/tables') {
      if (method !== 'GET') throw new HttpError(405, 'method');
      return this.listTables();
    }
    if (path === '/api/profiles') {
      if (method === 'GET') return this.listProfiles(url);
      if (method === 'POST') return this.createProfiles(await this.readBody(request));
      throw new HttpError(405, 'method');
    }
    const sm = path.match(/^\/api\/profiles\/([^/]+)\/stats$/);
    if (sm) {
      if (method !== 'GET') throw new HttpError(405, 'method');
      return this.profileStats(decodeURIComponent(sm[1]));
    }
    const pm = path.match(/^\/api\/profiles\/([^/]+)$/);
    if (pm) {
      if (method === 'DELETE') return this.deleteProfile(decodeURIComponent(pm[1]));
      if (method !== 'PATCH') throw new HttpError(405, 'method');
      return this.patchProfile(decodeURIComponent(pm[1]), await this.readBody(request));
    }
    if (path === '/api/campaigns') {
      if (method !== 'GET') throw new HttpError(405, 'method');
      return this.listCampaigns(url);
    }
    const cm = path.match(/^\/api\/campaigns\/([^/]+)$/);
    if (cm) {
      const id = decodeURIComponent(cm[1]);
      if (method === 'GET') return this.getCampaign(id);
      if (method === 'PUT') return this.putCampaign(id, await this.readBody(request, MAX_CAMP_BODY));
      if (method === 'DELETE') return this.deleteCampaign(id);
      throw new HttpError(405, 'method');
    }
    if (path === '/api/feats') {
      if (method !== 'POST') throw new HttpError(405, 'method');
      return this.postFeat(await this.readBody(request));
    }
    if (path === '/api/results') {
      if (method === 'GET') return this.listResults(url);
      if (method === 'POST') return this.postResult(await this.readBody(request), url.searchParams.get('dry') === '1');
      throw new HttpError(405, 'method');
    }
    throw new HttpError(404, 'not_found');
  }

  /** Fiche d'un profil : bilan, forme, courbe des trophées, adversaires, style de jeu (js/stats.js). */
  profileStats(id) {
    const prof = this.byId(id);
    if (!prof) throw new HttpError(404, 'not_found');
    const games = this.gamesOf(prof);
    const n = games.length;
    const wins = games.filter((g) => g.win).length;
    // adversaires : face-à-face (meilleur score que l'autre dans la même partie)
    const opp = new Map();
    for (const g of games) {
      g.ps.forEach((p, j) => {
        if (j === g.i || p.guest) return;
        const k = p.bot ? `bot:${p.name}` : nameKey(p.name);
        const o = opp.get(k) ?? { name: p.name, bot: !!p.bot, games: 0, won: 0, lost: 0 };
        o.games++;
        if (g.rs[g.i] > g.rs[j]) o.won++;
        else if (g.rs[g.i] < g.rs[j]) o.lost++;
        opp.set(k, o);
      });
    }
    const rivals = [...opp.values()].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name)).slice(0, 6);
    let streak = 0;
    for (let k = n - 1; k >= 0 && games[k].win === games[n - 1].win; k--) streak++;
    const rated = games.filter((g) => g.d && Number.isFinite(g.d.after));
    return json({
      v: 1,
      profile: this.pub(prof),
      games: n,
      wins,
      avgScore: n ? Math.round(games.reduce((s, g) => s + g.score, 0) / n) : 0,
      bestScore: n ? Math.max(...games.map((g) => g.score)) : 0,
      avgRank: n ? +(games.reduce((s, g) => s + g.rank, 0) / n).toFixed(2) : 0,
      podiums: games.filter((g) => g.rank <= 3 && g.n > 2).length,
      modes: {
        classic: games.filter((g) => g.mode !== 'powers' && g.mode !== 'online').length,
        powers: games.filter((g) => g.mode === 'powers').length,
        online: games.filter((g) => g.mode === 'online').length,
      },
      online: { games: games.filter((g) => g.mode === 'online').length, wins: games.filter((g) => g.mode === 'online' && g.win).length },
      form: games.slice(-10).map((g) => (g.win ? 'V' : 'D')),
      streak: n ? { win: games[n - 1].win, n: streak } : null,
      peak: rated.length ? Math.max(...rated.map((g) => g.d.after)) : prof.trophies,
      history: rated.slice(-40).map((g) => ({ at: g.at, after: g.d.after, delta: g.d.delta })),
      rivals,
      style: summarize(games.map((g) => g.st)),
      first: n ? games[0].at : null,
      facts: this.factsFor(prof, games),
    });
  }

  /** Profil public, avec ses sceaux de campagne. */
  pub(r) {
    return publicProfile(r, sealsOfFeats(this.rows(`SELECT feat FROM feats WHERE pid = ?`, r.id).map((x) => x.feat)));
  }

  listProfiles(url) {
    const rev = this.rev();
    const asked = url.searchParams.get('rev');
    if (asked !== null && Number(asked) === rev) return json({ v: 1, rev, unchanged: true });
    const profiles = this.rows(`SELECT * FROM profiles ORDER BY trophies DESC, name_key ASC`).map((r) => this.pub(r));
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
    const now = Date.now();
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
    const since = Date.now() - TABLE_TTL;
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

  patchProfile(id, b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) throw bad('body');
    const name = b.name === undefined ? undefined : checkName(b.name);
    const crest = checkCrest(b.crest);
    const head = checkHead(b.head);
    return this.ctx.storage.transactionSync(() => {
      const p = this.byId(id);
      if (!p) throw new HttpError(404, 'not_found');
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
        next.updated_at = Date.now();
        this.sql.exec(`UPDATE profiles SET name = ?, name_key = ?, crest = ?, head = ?, look = ?, updated_at = ? WHERE id = ?`, next.name, next.name_key, next.crest, next.head ?? null, next.look ?? null, next.updated_at, id);
        this.bump();
      }
      return json({ profile: this.pub(next), rev: this.rev() });
    });
  }

  /** Retire un profil du classement (les parties déjà comptées restent dans l'historique des résultats). */
  deleteProfile(id) {
    return this.ctx.storage.transactionSync(() => {
      const p = this.byId(id);
      if (!p) throw new HttpError(404, 'not_found');
      this.sql.exec(`DELETE FROM profiles WHERE id = ?`, id);
      this.bump();
      return json({ deleted: id, rev: this.rev() });
    });
  }

  storedResult(gameId) {
    const r = this.row(`SELECT * FROM results WHERE game_id = ?`, gameId);
    return r && { gameId: r.game_id, endedAt: r.ended_at, rated: !!r.rated, body: JSON.parse(r.body), deltas: JSON.parse(r.deltas) };
  }

  postResult(raw, dry) {
    const body = checkResult(raw);
    // dry=1 : aucune écriture n'est faite (et aucune transaction n'est ouverte).
    return json(dry ? this.record(body, true) : this.ctx.storage.transactionSync(() => this.record(body, false)));
  }

  /**
   * Résultat d'un duel en ligne (appel direct de l'objet Match, jamais par HTTP). Mêmes calculs que POST
   * /api/results ; les joueurs ne sont résolus que par leur pid (un profil supprimé entre-temps n'est pas recréé).
   * Le premier envoi compte : un second envoi du même duel rend duplicate:true et les mêmes écarts.
   */
  postOnline(raw) {
    const body = checkResult(raw, true);
    return this.ctx.storage.transactionSync(() => this.record(body, false, true));
  }

  /** Fiche d'un profil pour le Lobby : nom, tête, bannière, trophées (la valeur du serveur), parties, victoires et paliers
   *  (niveau et rang du médaillon), ou null. */
  profileFor(pid) {
    if (typeof pid !== 'string' || !pid || pid.length > 64) return null;
    const r = this.byId(pid);
    return r ? { pid: r.id, name: r.name, head: r.head ?? null, look: parse(r.look, null), trophies: r.trophies, games: r.games, wins: r.wins, unlocks: parse(r.unlocks, []), legacy: parse(r.legacy, []) } : null;
  }

  /** Enregistre un résultat validé (dry : calcul seul, sans écriture). */
  record(body, dry, byPid = false) {
    // 1. Partie déjà comptée : on renvoie le résultat enregistré.
    const done = this.storedResult(body.gameId);
    if (done) return { gameId: done.gameId, rated: done.rated, duplicate: true, deltas: done.deltas, rev: this.rev() };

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
        if (byPid || seen.has(`k:${key}`) || count >= MAX_PROFILES) continue;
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
      const out = rate(rated.map(({ p, prof }, i) => ({ id: i, rating: prof.trophies, score: p.score, games: prof.games ?? 0 })));
      const rk = ranks(rated.map(({ p }) => p.score));
      deltas = out.map((d, i) => ({ pid: rated[i].prof.id, name: rated[i].p.name, before: d.before, after: d.after, delta: d.delta, xp: d.xp }));
      if (!dry) {
        const now = Date.now();
        rated.forEach(({ prof }, i) => {
          this.sql.exec(
            `UPDATE profiles SET trophies = ?, games = games + 1, wins = wins + ?, updated_at = ? WHERE id = ?`,
            out[i].after, rk[i] === 1 ? 1 : 0, now, prof.id,
          );
        });
      }
    }

    // 4. Résultat enregistré (même non noté, pour que les envois suivants soient des doublons).
    if (!dry) {
      this.sql.exec(
        `INSERT INTO results(game_id, ended_at, rated, body, deltas, created_at) VALUES(?, ?, ?, ?, ?, ?)`,
        body.gameId, body.endedAt, isRated ? 1 : 0, JSON.stringify(body), JSON.stringify(deltas), Date.now(),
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
  postFeat(b) {
    if (!b || typeof b !== 'object' || b.v !== 1 || !(CAMP_FEATS.includes(b.feat) || SEAL_FEATS.includes(b.feat))) throw bad('feat');
    if (!Array.isArray(b.players) || !b.players.length || b.players.length > 4) throw bad('players');
    const players = b.players.map((p) => {
      if (!p || typeof p !== 'object') throw bad('players');
      if (p.pid !== undefined && p.pid !== null && (typeof p.pid !== 'string' || p.pid.length > 64)) throw bad('pid');
      return { pid: p.pid ?? null, name: cleanProfileName(typeof p.name === 'string' ? p.name : '') };
    });
    return this.ctx.storage.transactionSync(() => {
      let moved = false;
      const out = [];
      for (const p of players) {
        const key = nameKey(p.name);
        if (!key) continue;
        let prof = (p.pid && this.byId(p.pid)) || this.byKey(key);
        if (!prof) {
          if (this.count() >= MAX_PROFILES) continue;
          prof = this.insertProfile(p.name);
          moved = true;
        }
        const had = this.rows(`SELECT 1 FROM feats WHERE pid = ? AND feat = ?`, prof.id, b.feat).length > 0;
        this.sql.exec(`INSERT OR IGNORE INTO feats(pid, feat, at) VALUES(?, ?, ?)`, prof.id, b.feat, Date.now());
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
      `SELECT DISTINCT c.id, c.saved_at, c.sum FROM campaigns c JOIN campaign_players cp ON cp.cid = c.id WHERE cp.pid IN (${pids.map(() => '?').join(',')}) ORDER BY c.saved_at DESC LIMIT 20`,
      ...pids
    );
    return json({ v: 1, campaigns: rows.map((r) => ({ id: r.id, savedAt: r.saved_at, sum: parse(r.sum, null) })) });
  }

  getCampaign(id) {
    const r = this.row(`SELECT * FROM campaigns WHERE id = ?`, id);
    if (!r) throw new HttpError(404, 'not_found');
    return json({ v: 1, id: r.id, savedAt: r.saved_at, game: parse(r.game, null) });
  }

  /**
   * Garde une campagne : { v: 1, savedAt, players: [{ pid?, name }], sum, game }. La plus récente gagne
   * (un envoi plus ancien que celui gardé est ignoré : stale).
   */
  putCampaign(id, b) {
    if (typeof id !== 'string' || !id || id.length > 64) throw bad('id');
    if (!b || typeof b !== 'object' || b.v !== 1) throw bad('body');
    if (!Number.isFinite(b.savedAt) || b.savedAt <= 0) throw bad('savedAt');
    if (!b.game || typeof b.game !== 'object' || b.game.campaign?.id !== id) throw bad('game');
    if (!b.sum || typeof b.sum !== 'object' || Array.isArray(b.sum)) throw bad('sum');
    if (!Array.isArray(b.players) || !b.players.length || b.players.length > 4) throw bad('players');
    const players = b.players.map((p) => {
      if (!p || typeof p !== 'object') throw bad('players');
      if (p.pid !== undefined && p.pid !== null && (typeof p.pid !== 'string' || p.pid.length > 64)) throw bad('pid');
      return { pid: p.pid ?? null, name: cleanProfileName(typeof p.name === 'string' ? p.name : '') };
    });
    return this.ctx.storage.transactionSync(() => {
      const now = this.row(`SELECT saved_at FROM campaigns WHERE id = ?`, id);
      if (now && now.saved_at > b.savedAt) return json({ ok: true, stale: true, savedAt: now.saved_at });
      const pids = [];
      for (const p of players) {
        const prof = (p.pid && this.byId(p.pid)) || (nameKey(p.name) && this.byKey(nameKey(p.name)));
        if (prof) pids.push(prof.id);
      }
      if (!pids.length) throw bad('players');
      this.sql.exec(`INSERT OR REPLACE INTO campaigns(id, saved_at, sum, game) VALUES(?, ?, ?, ?)`, id, b.savedAt, JSON.stringify(b.sum), JSON.stringify(b.game));
      for (const pid of pids) this.sql.exec(`INSERT OR IGNORE INTO campaign_players(cid, pid) VALUES(?, ?)`, id, pid);
      const n = this.row(`SELECT COUNT(*) AS n FROM campaigns`).n;
      if (n > MAX_CAMPAIGNS) {
        const old = this.rows(`SELECT id FROM campaigns ORDER BY saved_at ASC LIMIT ?`, n - MAX_CAMPAIGNS).map((r) => r.id);
        for (const x of old) {
          this.sql.exec(`DELETE FROM campaigns WHERE id = ?`, x);
          this.sql.exec(`DELETE FROM campaign_players WHERE cid = ?`, x);
        }
      }
      return json({ ok: true, savedAt: b.savedAt });
    });
  }

  /** Oublie une campagne (pour tous ses joueurs). */
  deleteCampaign(id) {
    return this.ctx.storage.transactionSync(() => {
      this.sql.exec(`DELETE FROM campaigns WHERE id = ?`, id);
      this.sql.exec(`DELETE FROM campaign_players WHERE cid = ?`, id);
      return json({ deleted: id });
    });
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

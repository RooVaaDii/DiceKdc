// Duel en ligne du mode Classique : les deux Durable Objects (plan docs/plan-matchmaking.md, 2.1 à 2.8).
//  - Lobby (un seul, idFromName('global')) : la file d'attente. Les joueurs en file sont ses WebSockets, leur
//    fiche (venue de Profiles, jamais du client) est dans l'attachement. Il apparie (js/online/pairing.js) et crée
//    le duel par appel entre objets.
//  - Match (un par duel) : l'arbitre (js/online/referee.js). Il garde la partie, tire les dés, valide les
//    intentions, tient l'horloge, poste le résultat à Profiles, puis s'efface.
// Aucun minuteur : toutes les échéances passent par l'unique alarme de chaque objet (setAlarm remplace la
// précédente), pour que l'objet puisse hiberner entre deux messages.
//
// Copié en worker/online.js par scripts/build.mjs : les imports sont ceux du dossier worker/.
import { DurableObject } from 'cloudflare:workers';
import { PROTO, T, PAIR, TARGET, MATCH, ERR, CLOSE_REPLACED, KEY_RE } from './online/proto.js';
import { pair, nextAlarm } from './online/pairing.js';
import { nameAllowed } from './online/names.js';
import * as R from './online/referee.js';
import { levelOf } from './unlocks.js';

const MAX_MSG = 2048; // un message client tient en quelques dizaines d'octets
const DUEL_TTL = 3 * 3600 * 1000; // un duel que le Lobby croit en cours depuis plus longtemps est oublié
const MAX_SOCKETS = 8; // connexions ouvertes à un même duel (deux places, reprises comprises)

const PING = new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}');

/**
 * Délais réduits pour les essais de coupure sous `wrangler dev` : variable ONLINE_DEV_SCALE (entre 0 et 1,
 * par exemple --var ONLINE_DEV_SCALE:0.1). Jamais définie dans wrangler.jsonc : en production, null.
 */
function devScale(env) {
  const k = Number(env?.ONLINE_DEV_SCALE);
  return k > 0 && k < 1 ? k : null;
}
function timesFor(env) {
  const k = devScale(env);
  if (!k) return T;
  // strikes : un nombre, pas un délai ; taunt : anti-spam des provocations, sans rien qui l'attende (le réduire ferait
  // accepter sous wrangler dev des rafales que la production refuse)
  const t = Object.fromEntries(Object.entries(T).map(([key, v]) => [key, key === 'strikes' || key === 'taunt' ? v : Math.round(v * k)]));
  // l'app envoie `ready` T.foundScreen après `found` (délai non réduit, il est dans l'app) : une fenêtre plus courte
  // annulerait tout duel joué depuis l'app sous wrangler dev
  t.ready = Math.max(t.ready, T.foundScreen + 2_000);
  return t;
}
function pairFor(env) {
  const k = devScale(env);
  return k ? { ...PAIR, every: Math.round(PAIR.every * k), open: Math.round(PAIR.open * k) } : PAIR;
}

const hex = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');

/**
 * Empreinte (SHA-256, hexadécimal) de la clé d'un appareil, seule trace que le serveur en garde ; null si la clé n'a
 * pas la bonne forme. Asynchrone : à calculer avant d'ouvrir une transaction.
 */
export async function hashKey(key) {
  return typeof key === 'string' && KEY_RE.test(key) ? sha256(key.toLowerCase()) : null;
}
export async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0];

function parseMsg(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_MSG) return null;
  try {
    const m = JSON.parse(raw);
    return m && typeof m === 'object' && !Array.isArray(m) && typeof m.t === 'string' ? m : null;
  } catch {
    return null;
  }
}

function send(ws, msg) {
  try {
    ws.send(JSON.stringify(msg));
  } catch {
    /* connexion partie */
  }
}

function close(ws, code = 1000, reason = '') {
  try {
    ws.close(code, reason);
  } catch {
    /* déjà fermée */
  }
}

function attachment(ws) {
  try {
    return ws.deserializeAttachment() ?? null;
  } catch {
    return null;
  }
}

const open = (ws) => ws.readyState === WebSocket.OPEN;

/**
 * File d'exécution d'un objet : un seul traitement à la fois (pendant un appel à un autre objet, d'autres messages
 * pourraient sinon entrer et modifier le même état). Fonction du module, pas une méthode : rien à exposer en RPC.
 */
const queues = new WeakMap();
function serial(obj, fn) {
  const next = (queues.get(obj) ?? Promise.resolve()).then(fn);
  queues.set(obj, next.catch((e) => console.error(e)));
  return next;
}

/* ------------------------------------------------------------------ */
/* Lobby : la file d'attente                                           */
/* ------------------------------------------------------------------ */

export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(PING);
    this.pairCfg = pairFor(env);
  }

  profiles() {
    return this.env.PROFILES.get(this.env.PROFILES.idFromName('global'));
  }

  async fetch(request) {
    if (request.headers.get('upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Joueurs en file : connexions ouvertes qui ont dit `hello`. */
  waiting() {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (!open(ws)) continue;
      const a = attachment(ws);
      if (a?.pid) out.push({ ws, ...a });
    }
    return out;
  }

  webSocketMessage(ws, raw) {
    return serial(this, () => this.onMessage(ws, raw));
  }

  webSocketClose(ws, code) {
    close(ws, code === 1005 || code === 1006 ? 1000 : code, 'au revoir');
    return serial(this, () => this.arm());
  }

  webSocketError() {
    return serial(this, () => this.arm());
  }

  alarm() {
    return serial(this, () => this.match());
  }

  async onMessage(ws, raw) {
    const msg = parseMsg(raw);
    if (!msg) return;
    if (msg.t === 'cancel') {
      close(ws, 1000, 'cancel');
      return this.arm();
    }
    if (msg.t !== 'hello' || attachment(ws)?.pid) return;
    const refuse = (code) => {
      send(ws, { t: 'error', code });
      close(ws, 1000, code);
    };
    if (msg.proto !== PROTO) return refuse(ERR.update);
    const pid = typeof msg.pid === 'string' && msg.pid.length <= 64 ? msg.pid : null;
    if (!pid) return refuse(ERR.profile);
    // Identité : nom, tête, trophées viennent de Profiles, jamais du client ; sa clé dit que ce profil est à lui
    // (profil sans clé : elle lui est liée). La clé ne va pas plus loin que cette ligne : ni attachement, ni journal.
    const hash = await hashKey(msg.key);
    const prof = await this.profiles().enter(pid, hash);
    if (!prof) return refuse(ERR.profile);
    if (prof.refused) return refuse(ERR.key);
    if (!nameAllowed(prof.name)) return refuse(ERR.name);
    const now = Date.now();
    // Déjà en duel : l'app y retourne.
    const live = await this.duelOf(pid, now);
    if (live) {
      send(ws, { t: 'resume', match: live });
      close(ws, 1000, 'resume');
      return;
    }
    // Déjà en file sur une autre connexion : l'ancienne est fermée et remplacée.
    for (const w of this.waiting()) {
      if (w.pid === pid && w.ws !== ws) {
        send(w.ws, { t: 'error', code: ERR.busy });
        close(w.ws, 1000, ERR.busy);
      }
    }
    // Ancienneté gardée si un duel vient d'être annulé alors que ce joueur était prêt.
    const credit = await this.ctx.storage.get(`credit:${pid}`);
    if (credit) await this.ctx.storage.delete(`credit:${pid}`);
    const since = credit && credit.until > now && credit.since <= now ? credit.since : now;
    ws.serializeAttachment({ pid, name: prof.name, head: prof.head ?? null, look: prof.look ?? null, trophies: prof.trophies, level: levelOf(prof).level, since });
    send(ws, { t: 'queued', since, online: await this.count(now) });
    return this.match();
  }

  /** Duel en cours de ce profil (vérifié auprès du duel lui-même), ou null. */
  async duelOf(pid, now) {
    const e = await this.ctx.storage.get(`pid:${pid}`);
    if (!e) return null;
    let alive = false;
    if (now - e.at < DUEL_TTL) {
      try {
        alive = await this.env.MATCHES.get(this.env.MATCHES.idFromName(e.match)).alive();
      } catch {
        alive = false;
      }
    }
    if (alive) return e.match;
    await this.forget(e.match, [pid]);
    return null;
  }

  async forget(match, pids) {
    for (const pid of pids) {
      const e = await this.ctx.storage.get(`pid:${pid}`);
      if (e?.match === match) await this.ctx.storage.delete(`pid:${pid}`);
    }
    await this.ctx.storage.delete(`duel:${match}`);
  }

  /** Forme les paires possibles, crée leurs duels, puis pose l'alarme du prochain élargissement. */
  async match() {
    const now = Date.now();
    const queue = this.waiting();
    const used = new Set();
    for (const [i, j] of pair(queue, now, this.pairCfg)) {
      const a = queue[i];
      const b = queue[j];
      const id = hex(12);
      const seats = [a, b].map((p) => ({ pid: p.pid, name: p.name, head: p.head, look: p.look, trophies: p.trophies, level: p.level ?? null, since: p.since, ticket: hex(16) }));
      try {
        const ok = await this.env.MATCHES.get(this.env.MATCHES.idFromName(id)).setup({ id, seats });
        if (!ok) continue;
      } catch (e) {
        console.error('Lobby : duel non créé', e);
        continue;
      }
      await this.ctx.storage.put(`duel:${id}`, { pids: [a.pid, b.pid], at: now });
      for (const p of [a, b]) await this.ctx.storage.put(`pid:${p.pid}`, { match: id, at: now });
      [a, b].forEach((p, seat) => {
        const foe = seats[1 - seat];
        send(p.ws, { t: 'found', match: id, ticket: seats[seat].ticket, seat, target: TARGET, foe: { name: foe.name, head: foe.head, look: foe.look, trophies: foe.trophies, level: foe.level } });
        close(p.ws, 1000, 'found');
      });
      used.add(i).add(j);
    }
    return this.arm(queue.filter((_, k) => !used.has(k)), now);
  }

  /** Une seule alarme, à l'instant exact où la première paire impossible le devient ; aucune sous 2 joueurs. */
  async arm(queue = this.waiting(), now = Date.now()) {
    const at = nextAlarm(queue, now, this.pairCfg);
    const cur = await this.ctx.storage.getAlarm();
    if (at === null) {
      if (cur !== null) await this.ctx.storage.deleteAlarm();
    } else if (cur !== at) await this.ctx.storage.setAlarm(at);
  }

  /** Joueurs en file et en duel (GET /api/online, et `queued`). */
  async count(now = Date.now()) {
    let playing = 0;
    for (const [key, d] of await this.ctx.storage.list({ prefix: 'duel:' })) {
      if (now - d.at >= DUEL_TTL) await this.forget(key.slice(5), d.pids);
      else playing += d.pids.length;
    }
    return { queue: this.waiting().length, playing };
  }

  /* --- appels du Match --- */

  /** Un duel reprend (revanche) ou se termine : la liste des duels en cours suit. */
  async duel({ match, pids, live }) {
    if (typeof match !== 'string' || !Array.isArray(pids)) return;
    if (!live) return this.forget(match, pids);
    const now = Date.now();
    await this.ctx.storage.put(`duel:${match}`, { pids, at: now });
    for (const pid of pids) await this.ctx.storage.put(`pid:${pid}`, { match, at: now });
  }

  /** Duel annulé alors que ce joueur était prêt : il retrouvera son ancienneté en revenant dans la file. */
  async credit({ pid, since }) {
    if (typeof pid !== 'string' || !Number.isFinite(since)) return;
    await this.ctx.storage.put(`credit:${pid}`, { since, until: Date.now() + 60_000 });
  }
}

/* ------------------------------------------------------------------ */
/* Match : un duel                                                     */
/* ------------------------------------------------------------------ */

export class Match extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(PING);
    this.t = timesFor(env);
    this.dev = !!devScale(env);
  }

  async load() {
    if (this.m === undefined) this.m = (await this.ctx.storage.get('m')) ?? null;
    return this.m;
  }

  async save(m) {
    this.m = m;
    await this.ctx.storage.put('m', m);
    await this.arm();
  }

  /** Unique alarme : la prochaine échéance du duel (décision, absence, « prêt », ménage) ou un nouvel essai de note. */
  async arm() {
    const m = this.m;
    let at = R.nextDue(m, this.t);
    if (m?.retryAt && (at === null || m.retryAt < at)) at = m.retryAt;
    const cur = await this.ctx.storage.getAlarm();
    if (at === null) {
      if (cur !== null) await this.ctx.storage.deleteAlarm();
    } else if (cur !== at) await this.ctx.storage.setAlarm(at);
  }

  lobby() {
    return this.env.LOBBY.get(this.env.LOBBY.idFromName('global'));
  }

  /* --- appels du Lobby --- */

  /** Création du duel par le Lobby (une seule fois). */
  setup({ id, seats }) {
    return serial(this, async () => {
      if (await this.load()) return false;
      await this.save(R.createMatch({ id, seats, now: Date.now() }, this.t));
      return true;
    });
  }

  /** Le duel occupe-t-il encore ses joueurs (prêt ou en partie) ? */
  alive() {
    return serial(this, async () => {
      const m = await this.load();
      return !!m && (m.phase === MATCH.ready || m.phase === MATCH.playing);
    });
  }

  /* --- connexions --- */

  async fetch(request) {
    if (request.headers.get('upgrade') !== 'websocket') return new Response('WebSocket attendu', { status: 426 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    if (this.ctx.getWebSockets().filter(open).length > MAX_SOCKETS) {
      send(server, { t: 'error', code: ERR.full });
      close(server, 1000, ERR.full);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Connexions ouvertes de chaque place. */
  sockets(seat) {
    return this.ctx.getWebSockets().filter((ws) => open(ws) && attachment(ws)?.seat === seat);
  }

  /** Envoie à chaque place son `state` (vue publique : jamais la graine). */
  broadcastState(except) {
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except || !open(ws)) continue;
      const a = attachment(ws);
      if (Number.isInteger(a?.seat)) send(ws, R.stateMsg(this.m, a.seat, now));
    }
  }

  broadcast(msg) {
    for (const ws of this.ctx.getWebSockets()) if (open(ws) && Number.isInteger(attachment(ws)?.seat)) send(ws, msg);
  }

  webSocketMessage(ws, raw) {
    return serial(this, () => this.onMessage(ws, raw));
  }

  webSocketClose(ws, code) {
    const seat = attachment(ws)?.seat; // lu avant la fermeture : l'attachement ne survit pas à la connexion
    close(ws, code === 1005 || code === 1006 ? 1000 : code, 'au revoir');
    return serial(this, () => this.left(ws, seat));
  }

  webSocketError(ws) {
    const seat = attachment(ws)?.seat;
    return serial(this, () => this.left(ws, seat));
  }

  /** Une connexion se ferme : sa place est absente si elle n'en a plus d'autre. */
  async left(ws, seat) {
    const m = await this.load();
    if (!m || !Number.isInteger(seat) || this.sockets(seat).some((w) => w !== ws)) return;
    const x = R.disconnect(m, seat, Date.now());
    if (x === m) return;
    await this.save(x);
    this.broadcastState(ws);
  }

  async onMessage(ws, raw) {
    const msg = parseMsg(raw);
    if (!msg) return;
    if (msg.t === 'join') return this.join(ws, msg);
    const seat = attachment(ws)?.seat;
    if (!Number.isInteger(seat)) return; // pas de place : seul `join` est écouté
    const m = await this.load();
    if (!m) return;
    const now = Date.now();
    if (msg.t === 'ready') {
      const r = R.ready(m, seat, now, rnd, this.t);
      if (r.changed) {
        await this.save(r.m);
        this.broadcastState();
      }
      return;
    }
    if (msg.t === 'do') {
      const r = R.act(m, seat, msg, now, rnd, this.t);
      if (!r.ok) {
        send(ws, { t: 'no', rev: m.rev, why: r.why });
        send(ws, R.stateMsg(m, seat, now));
        return;
      }
      await this.save(r.m);
      this.broadcastState();
      if (r.ended) await this.finish();
      return;
    }
    if (msg.t === 'taunt') {
      // Provocation : jamais stockée dans le duel ni rejouée. L'heure de la dernière acceptée est dans l'attachement
      // de la connexion (survit à l'hibernation). Refusée (id inconnu, trop tôt, mauvaise phase) : ignorée en silence.
      const a = attachment(ws) ?? { seat };
      if (!R.taunt(m, seat, msg.id, now, a.taunt, this.t).ok) return;
      ws.serializeAttachment({ ...a, taunt: now });
      this.broadcast({ t: 'taunt', seat, id: msg.id });
      return;
    }
    if (msg.t === 'resign') {
      const r = R.resign(m, seat, now, this.t);
      if (!r.changed) return;
      await this.save(r.m);
      this.broadcastState();
      if (r.ended) await this.finish();
      return;
    }
    if (msg.t === 'rematch') {
      const r = R.askRematch(m, seat, now, rnd, this.t);
      if (!r.asked) return;
      await this.save(r.m);
      this.broadcast({ t: 'rematch', by: seat });
      if (r.started) {
        this.broadcastState();
        await this.tellLobby(true);
      }
      return;
    }
    if (msg.t === 'dev' && this.dev && msg.op === 'repost' && m.phase === MATCH.over) {
      // wrangler dev seulement (ONLINE_DEV_SCALE) : renvoie le résultat de la manche, pour vérifier le doublon
      const res = await this.profiles().postOnline(R.resultBody(m));
      send(ws, { t: 'dev', op: 'repost', duplicate: !!res?.duplicate, deltas: R.deltasBySeat(m, res?.deltas) });
    }
  }

  async join(ws, msg) {
    const refuse = (code) => {
      send(ws, { t: 'error', code });
      close(ws, 1000, code);
    };
    const m = await this.load();
    const seat = m ? R.seatOf(m, msg.ticket) : -1;
    if (msg.proto !== PROTO) {
      // mise en ligne pendant le duel : une app d'avant ne peut plus le finir, il est annulé plutôt que perdu par absence
      if (seat >= 0 && R.outdated(m, msg.proto)) {
        await this.save(R.cancel(m, Date.now(), this.t));
        this.broadcastState();
        await this.finish();
      }
      return refuse(ERR.update);
    }
    if (!m) return refuse(ERR.gone);
    if (seat < 0) return refuse(ERR.ticket);
    // délai des provocations : repris de la connexion remplacée si elle est encore ouverte (sinon, il repart de zéro)
    const prev = [ws, ...this.sockets(seat)].map((w) => attachment(w)).filter((x) => x?.seat === seat && Number.isFinite(x.taunt));
    const taunt = prev.length ? Math.max(...prev.map((x) => x.taunt)) : null;
    for (const w of this.sockets(seat)) if (w !== ws) close(w, CLOSE_REPLACED, 'remplacée');
    ws.serializeAttachment(taunt === null ? { seat } : { seat, taunt });
    const x = R.connect(m, seat);
    if (x !== m) await this.save(x);
    send(ws, R.stateMsg(this.m, seat, Date.now()));
    if (this.m.phase === MATCH.over || this.m.phase === MATCH.cancelled) send(ws, R.overMsg(this.m));
    if (x !== m) this.broadcastState(ws); // l'adversaire voit le retour
    if (R.unsaved(this.m) && !this.m.retryAt) await this.finish(); // note jamais partie (duel d'avant retryAt)
  }

  /* --- échéances --- */

  alarm() {
    return serial(this, async () => {
      const m = await this.load();
      if (!m) return;
      const now = Date.now();
      if (R.unsaved(m) ? now >= (m.retryAt ?? 0) : m.retryAt && now >= m.retryAt) return this.finish();
      const sweepAt = R.sweepDue(m, this.t);
      if (sweepAt !== null && now >= sweepAt) return this.sweep();
      const r = R.tick(m, now, this.t);
      if (r.changed) {
        await this.save(r.m);
        this.broadcastState();
        if (r.ended) await this.finish();
      } else await this.arm();
    });
  }

  /** Ménage : le duel efface tout son stockage (alarme comprise, date de compatibilité ≥ 2026-02-24). */
  async sweep() {
    for (const ws of this.ctx.getWebSockets()) {
      send(ws, { t: 'error', code: ERR.gone });
      close(ws, 1000, ERR.gone);
    }
    await this.ctx.storage.deleteAll();
    this.m = null;
  }

  profiles() {
    return this.env.PROFILES.get(this.env.PROFILES.idFromName('global'));
  }

  async tellLobby(live) {
    try {
      await this.lobby().duel({ match: this.m.id, pids: this.m.seats.map((s) => s.pid), live });
    } catch (e) {
      console.error('Match : Lobby injoignable', e);
    }
  }

  /**
   * Fin de manche : la note est enregistrée par Profiles (seul le serveur poste un résultat `online:`), puis `over`
   * part avec les écarts de trophées. Duel annulé : rien n'est compté, les joueurs prêts gardent leur ancienneté.
   * Profiles en panne : le duel est gardé (R.sweepDue) et l'envoi réessayé, de plus en plus espacé (R.retryLater).
   */
  async finish() {
    let m = this.m;
    const again = !!m.tries; // nouvel essai : le Lobby et les joueurs savent déjà la fin
    if (m.phase === MATCH.cancelled) {
      for (const s of m.seats) {
        if (!s.ready) continue;
        try {
          await this.lobby().credit({ pid: s.pid, since: s.since });
        } catch {
          /* confort */
        }
      }
    } else if (m.phase === MATCH.over && m.over && !m.over.deltas) {
      try {
        const res = await this.profiles().postOnline(R.resultBody(m));
        m = R.noted(m, res?.deltas);
      } catch (e) {
        console.error('Match : note non enregistrée', e);
        m = R.retryLater(m, Date.now(), this.t);
      }
    } else if (m.retryAt) {
      m = { ...m };
      delete m.retryAt;
    }
    await this.save(m);
    if (!again) await this.tellLobby(false);
    if (!again || !m.tries) this.broadcast(R.overMsg(m));
  }
}


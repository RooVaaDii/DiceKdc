// Client du duel en ligne (js/online.js) contre un faux serveur : faux WebSocket, faux fetch, horloge simulée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as P from '../js/profiles.js';
import { Online } from '../js/online.js';
import { PROTO, T, CLIENT, MATCH, END, ERR, CLOSE_REPLACED, TAUNTS } from '../js/online/proto.js';
import { LIST as TAUNT_LIST } from '../js/ui/taunts.js';

const MATCH_ID = 'a1b2c3d4e5f6a7b8c9d0e1f2';
const SERVER_AHEAD = 5_000; // l'horloge du serveur avance de 5 s sur celle de l'appareil

/* ---------- Bancs d'essai ---------- */

function fakeClock(start = 1_000_000) {
  let t = start;
  let id = 0;
  const timers = new Map();
  return {
    now: () => t,
    setTimeout: (f, ms) => {
      const k = ++id;
      timers.set(k, { at: t + Math.max(0, ms | 0), f });
      return k;
    },
    clearTimeout: (k) => timers.delete(k),
    setInterval: () => 0,
    tick(ms) {
      const end = t + ms;
      for (;;) {
        let next = null;
        for (const [k, v] of timers) if (v.at <= end && (!next || v.at < next[1].at)) next = [k, v];
        if (!next) break;
        timers.delete(next[0]);
        t = next[1].at;
        next[1].f();
      }
      t = end;
    },
  };
}

function fakeSockets() {
  const all = [];
  class FakeWS {
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.sent = [];
      all.push(this);
    }
    send(d) {
      if (this.readyState !== 1) throw new Error('pas ouverte');
      this.sent.push(JSON.parse(d));
    }
    close(code) {
      this.readyState = 3;
      this.closedWith = code;
    }
    // côté serveur
    open() {
      this.readyState = 1;
      this.onopen?.();
    }
    push(msg) {
      this.onmessage?.({ data: JSON.stringify(msg) });
    }
    drop(code = 1006) {
      this.readyState = 3;
      this.onclose?.({ code });
    }
    get path() {
      return new URL(this.url).pathname;
    }
  }
  return { FakeWS, all, last: () => all[all.length - 1], on: (path) => all.filter((w) => w.path === path) };
}

function memStore(seed = null) {
  const box = { value: seed };
  return { box, load: () => (box.value == null ? null : JSON.parse(JSON.stringify(box.value))), save: (v) => (box.value = v == null ? null : JSON.parse(JSON.stringify(v))) };
}

/** Une app : client branché sur les faux. */
function makeClient({ clock = fakeClock(), sockets = fakeSockets(), store = memStore(), pid = 'p1', key = null, claim, fetch, offline = () => false } = {}) {
  const changes = [];
  const results = [];
  let updates = 0;
  const o = new Online({
    onChange: (kind) => changes.push(kind),
    getPid: () => pid,
    getKey: () => key,
    ...(claim ? { claim } : {}),
    onResult: (r) => results.push(r),
    WebSocket: sockets.FakeWS,
    fetch: fetch ?? (async () => ({ ok: false })),
    now: clock.now,
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
    setInterval: clock.setInterval,
    load: store.load,
    save: store.save,
    wsBase: () => 'wss://des.example',
    httpBase: 'https://des.example',
    offline,
    requestUpdate: () => updates++,
    auto: false,
  });
  return { o, clock, sockets, store, changes, results, updates: () => updates };
}

/** Partie publique (sans graine), comme le serveur l'envoie. */
function publicGame(starter = 0) {
  const g = G.newGame({ names: ['Romain', 'Mathurin'], pids: ['p1', 'p2'], starter, target: 3000, virtual: true });
  delete g.seed;
  return g;
}
function rolled(g) {
  // un lancer fixé (le serveur tire les dés) : 1, 5, 2, 3, 4, 6
  const s = JSON.parse(JSON.stringify(g));
  s.turn.roll = [1, 5, 2, 3, 4, 6].map((v, c) => ({ c, v }));
  s.last = { type: 'roll', player: s.current };
  return s;
}

const PLAYERS = [
  { pid: 'p1', name: 'Romain', head: 'barde', look: null, trophies: 412 },
  { pid: 'p2', name: 'Mathurin', head: 'moine', look: null, trophies: 455 },
];

function state(clock, { rev, phase = MATCH.playing, game = null, you = 0, deadline = 30_000, gone = [null, null], strikes = [0, 0], fion }) {
  const now = clock.now() + SERVER_AHEAD;
  return { t: 'state', rev, phase, game, you, players: PLAYERS, deadline: deadline == null ? null : now + deadline, now, gone, strikes, ...(fion ? { fion } : {}) };
}

/** Jusqu'à « adversaire trouvé » : file, puis found, connexion au duel ouverte. */
function toFound(c) {
  const { o, sockets } = c;
  o.search();
  const lobby = sockets.last();
  lobby.open();
  lobby.push({ t: 'queued', since: c.clock.now() + SERVER_AHEAD, online: { queue: 1, playing: 4 } });
  lobby.push({ t: 'found', match: MATCH_ID, ticket: 'secret-ticket', seat: 0, target: 3000, foe: { name: 'Mathurin', head: 'moine', look: null, trophies: 455 } });
  const m = sockets.last();
  m.open();
  return { lobby, m };
}

/** Jusqu'à la partie en cours, au tour de cet appareil. */
function toPlaying(c, game = publicGame(0)) {
  const { lobby, m } = toFound(c);
  m.push(state(c.clock, { rev: 1, phase: MATCH.ready, game: null, deadline: null }));
  c.clock.tick(T.foundScreen);
  m.push(state(c.clock, { rev: 2, game }));
  return { lobby, m, game };
}

/* ---------- Suite d'états du plan 2.4 ---------- */

test('cycle complet : idle → searching → found → playing → over → idle', () => {
  const c = makeClient();
  const { o, sockets, clock, store } = c;
  assert.equal(o.phase, CLIENT.idle);
  assert.equal(o.active, false);

  assert.equal(o.search(), true);
  assert.equal(o.phase, CLIENT.searching);
  const lobby = sockets.last();
  assert.equal(lobby.path, '/api/lobby');
  lobby.open();
  assert.deepEqual(lobby.sent, [{ t: 'hello', proto: PROTO, pid: 'p1' }]);

  lobby.push({ t: 'queued', since: clock.now() + SERVER_AHEAD, online: { queue: 3, playing: 2 } });
  assert.equal(o.phase, CLIENT.searching);
  assert.deepEqual(o.count, { queue: 3, playing: 2 });
  assert.equal(o.since, clock.now(), 'since est une heure locale');

  lobby.push({ t: 'found', match: MATCH_ID, ticket: 'secret-ticket', seat: 1, target: 3000, foe: { name: 'Mathurin', head: 'moine', look: null, trophies: 455 } });
  assert.equal(o.phase, CLIENT.found);
  assert.equal(o.active, true);
  assert.equal(o.seat, 1);
  assert.equal(o.foe.name, 'Mathurin');
  assert.equal(lobby.readyState, 3, 'la connexion de file est fermée');
  assert.equal(store.box.value.match, MATCH_ID);
  assert.equal(store.box.value.ticket, 'secret-ticket');

  const m = sockets.last();
  assert.equal(m.path, `/api/match/${MATCH_ID}`);
  assert.ok(!m.url.includes('secret-ticket'), 'le jeton ne passe jamais dans l’URL');
  m.open();
  assert.deepEqual(m.sent, [{ t: 'join', proto: PROTO, ticket: 'secret-ticket' }]);

  m.push(state(clock, { rev: 1, phase: MATCH.ready, you: 1, deadline: null }));
  assert.equal(o.phase, CLIENT.found);
  clock.tick(T.foundScreen);
  assert.deepEqual(m.sent.at(-1), { t: 'ready' });

  const g = publicGame(1);
  m.push(state(clock, { rev: 2, game: g, you: 1 }));
  assert.equal(o.phase, CLIENT.playing);
  assert.deepEqual(o.game.online, { match: MATCH_ID, seat: 1 });
  assert.equal(o.game.id, g.id);
  assert.equal(o.isMyTurn(), true);
  assert.deepEqual(o.players, PLAYERS);

  const end = { ...g, phase: 'over', winners: [1] };
  m.push({ t: 'over', game: end, reason: END.score, winner: 1, deltas: [16, -16], rematchUntil: clock.now() + SERVER_AHEAD + T.rematch });
  assert.equal(o.phase, CLIENT.over);
  assert.equal(o.active, true);
  assert.deepEqual(o.over, { reason: END.score, winner: 1, deltas: [16, -16], rematchUntil: clock.now() + T.rematch });
  assert.equal(o.deadline, null);
  assert.equal(c.results.length, 1);
  assert.equal(c.results[0].id, g.id);
  assert.deepEqual(c.results[0].deltas, [16, -16]);

  assert.equal(o.leave(), true);
  assert.equal(o.phase, CLIENT.idle);
  assert.equal(o.active, false);
  assert.equal(o.game, null);
  assert.equal(store.box.value, null, 'jeton effacé en quittant');
  assert.equal(m.readyState, 3);
});

test('annuler la recherche : cancel envoyé, retour à idle', () => {
  const c = makeClient();
  c.o.search();
  const lobby = c.sockets.last();
  lobby.open();
  lobby.push({ t: 'queued', since: c.clock.now(), online: { queue: 1, playing: 0 } });
  assert.equal(c.o.cancel(), true);
  assert.deepEqual(lobby.sent.at(-1), { t: 'cancel' });
  assert.equal(c.o.phase, CLIENT.idle);
  c.clock.tick(60_000);
  assert.equal(c.sockets.all.length, 1, 'aucune reconnexion après annulation');
});

test('sans profil : erreur profile, aucune connexion', () => {
  const c = makeClient({ pid: null });
  assert.equal(c.o.search(), false);
  assert.equal(c.o.phase, CLIENT.error);
  assert.equal(c.o.error, ERR.profile);
  assert.equal(c.sockets.all.length, 0);
});

test('pendant la partie, rien n’est envoyé hors de son tour ; leave refusé', () => {
  const c = makeClient();
  const { m } = toPlaying(c, publicGame(1)); // l'adversaire commence
  assert.equal(c.o.isMyTurn(), false);
  const before = m.sent.length;
  assert.equal(c.o.intent('roll'), false);
  assert.equal(m.sent.length, before);
  assert.equal(c.o.leave(), false, 'on ne quitte pas un duel en cours : il faut abandonner');
  assert.equal(c.o.resign(), true);
  assert.deepEqual(m.sent.at(-1), { t: 'resign' });
});

/* ---------- Intentions ---------- */

test('intentions : roll attend l’état, toggle appliqué sur place et envoyés un par un', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c);
  const sent0 = m.sent.length;
  assert.equal(c.o.intent('roll'), true);
  assert.deepEqual(m.sent.at(-1), { t: 'do', rev: 2, a: 'roll' });
  assert.equal(c.o.game.turn.roll, undefined, 'le lancer attend le serveur');
  assert.equal(c.o.intent('roll'), false, 'double appui : un seul lancer part');
  assert.equal(m.sent.length, sent0 + 1);

  const r = rolled(game);
  m.push(state(c.clock, { rev: 3, game: r }));
  assert.equal(c.o.busy, false);
  assert.equal(c.o.game.turn.roll.length, 6);

  // deux dés gardés coup sur coup : affichés tout de suite, envoyés l'un après l'autre
  assert.equal(c.o.intent('toggle', 0), true);
  assert.equal(c.o.intent('toggle', 1), true);
  assert.deepEqual(c.o.game.turn.selection, [{ c: 0, v: 1 }, { c: 1, v: 5 }]);
  assert.deepEqual(m.sent.at(-1), { t: 'do', rev: 3, a: 'toggle', c: 0 });
  assert.equal(c.o.busy, true);

  // le serveur confirme le premier : le second part avec le nouveau rev, l'affichage garde les deux
  m.push(state(c.clock, { rev: 4, game: G.toggleRolled(r, 0) }));
  assert.deepEqual(m.sent.at(-1), { t: 'do', rev: 4, a: 'toggle', c: 1 });
  assert.deepEqual(c.o.game.turn.selection, [{ c: 0, v: 1 }, { c: 1, v: 5 }]);

  // refus : l'affichage revient à l'état du serveur
  m.push({ t: 'no', rev: 4, why: 'test' });
  assert.deepEqual(c.o.game.turn.selection, [{ c: 0, v: 1 }]);
  assert.equal(c.o.busy, false);

  assert.equal(c.o.intent('toggle', 9), false, 'dé absent : refusé sur place, rien n’est envoyé');
  assert.equal(c.o.intent('tdb'), false, 'action hors protocole');
});

/* ---------- Reconnexion ---------- */

test('reconnexion au duel : même jeton, aucun coup rejoué, commandes inertes pendant la coupure', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c);
  c.o.intent('roll');
  m.drop();
  assert.equal(c.o.link, 'offline');
  assert.equal(c.o.isMyTurn(), false);
  assert.equal(c.o.busy, false, 'le lancer en vol est oublié');
  assert.equal(c.o.phase, CLIENT.playing);

  c.clock.tick(999);
  assert.equal(c.sockets.on(`/api/match/${MATCH_ID}`).length, 1);
  c.clock.tick(1);
  const m2 = c.sockets.last();
  assert.equal(m2.path, `/api/match/${MATCH_ID}`);
  m2.open();
  assert.deepEqual(m2.sent, [{ t: 'join', proto: PROTO, ticket: 'secret-ticket' }], 'seulement join, pas de coup rejoué');
  m2.push(state(c.clock, { rev: 3, game: rolled(game) }));
  assert.equal(c.o.link, 'online');
  assert.equal(c.o.isMyTurn(), true);

  // deuxième coupure : délai croissant puis remis à zéro après un état
  m2.drop();
  c.clock.tick(1000);
  const m3 = c.sockets.last();
  assert.notEqual(m3, m2);
  m3.drop();
  c.clock.tick(1999);
  assert.equal(c.sockets.last(), m3);
  c.clock.tick(1);
  assert.notEqual(c.sockets.last(), m3);
});

test('reconnexion sur l’écran de fin : les trophées du début de manche restent ceux de l’écran (state puis over)', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c);
  const end = { ...game, phase: 'over', winners: [0] };
  m.push(state(c.clock, { rev: 9, phase: MATCH.over, game: end, deadline: null }));
  m.push({ t: 'over', game: end, reason: END.score, winner: 0, deltas: [16, -16], rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  assert.deepEqual(c.o.players.map((p) => p.trophies), [412, 455]);
  // coupure, puis reprise : le serveur a déjà noté la manche, ses fiches portent les nouveaux trophées
  m.drop();
  c.clock.tick(1000);
  const m2 = c.sockets.last();
  m2.open();
  const noted = PLAYERS.map((p, i) => ({ ...p, trophies: p.trophies + [16, -16][i] }));
  m2.push({ ...state(c.clock, { rev: 9, phase: MATCH.over, game: end, deadline: null }), players: noted });
  m2.push({ t: 'over', game: end, reason: END.score, winner: 0, deltas: [16, -16], rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  assert.equal(c.o.phase, CLIENT.over);
  assert.deepEqual(c.o.players.map((p) => p.trophies), [412, 455], 'avant › après : 412 › 428, pas 428 › 444');
  // revanche : la nouvelle manche part des trophées notés
  m2.push({ ...state(c.clock, { rev: 10, game: publicGame(1) }), players: noted });
  assert.equal(c.o.phase, CLIENT.playing);
  assert.deepEqual(c.o.players.map((p) => p.trophies), [428, 439]);
});

test('appareil hors ligne : aucune connexion tentée (ni duel ni file) avant le retour du réseau', () => {
  let off = false;
  const c = makeClient({ offline: () => off });
  const { m } = toPlaying(c);
  off = true;
  m.drop();
  const n = c.sockets.all.length;
  c.clock.tick(20_000);
  assert.equal(c.sockets.all.length, n, 'pas de WebSocket ouverte hors ligne');
  assert.equal(c.o.link, 'offline');
  assert.equal(c.o.phase, CLIENT.playing);
  off = false;
  c.o.reconnectNow(); // évènement online
  const m2 = c.sockets.last();
  assert.equal(c.sockets.all.length, n + 1);
  assert.equal(m2.path, `/api/match/${MATCH_ID}`);
  m2.open();
  assert.deepEqual(m2.sent, [{ t: 'join', proto: PROTO, ticket: 'secret-ticket' }]);

  // file d'attente hors ligne : « Pas de connexion » tout de suite, aucune connexion avant le retour du réseau
  const q = makeClient({ offline: () => true });
  q.o.search();
  assert.equal(q.sockets.all.length, 0);
  assert.equal(q.o.phase, CLIENT.error);
  assert.equal(q.o.error, 'offline');
  q.clock.tick(60_000);
  assert.equal(q.sockets.all.length, 0);
});

test('connexion remplacée (CLOSE_REPLACED) : pas de reconnexion, erreur busy, jeton laissé à l’autre', () => {
  const c = makeClient();
  const { m } = toPlaying(c);
  m.drop(CLOSE_REPLACED);
  assert.equal(c.o.phase, CLIENT.error);
  assert.equal(c.o.error, ERR.busy);
  const n = c.sockets.all.length;
  c.clock.tick(60_000);
  assert.equal(c.sockets.all.length, n);
  c.o.leave();
  assert.equal(c.store.box.value?.match, MATCH_ID, 'le jeton gardé sert à l’autre onglet');
});

test('file : coupure isolée rattrapée sans changer d’écran, deux de suite → offline, puis retour en file', () => {
  const c = makeClient();
  c.o.search();
  const l1 = c.sockets.last();
  l1.open();
  l1.push({ t: 'queued', since: c.clock.now(), online: { queue: 1, playing: 0 } });
  l1.drop();
  assert.equal(c.o.phase, CLIENT.searching);
  c.clock.tick(1000);
  const l2 = c.sockets.last();
  assert.notEqual(l2, l1);
  l2.drop(); // serveur injoignable
  assert.equal(c.o.phase, CLIENT.error);
  assert.equal(c.o.error, 'offline');
  c.clock.tick(2000);
  const l3 = c.sockets.last();
  l3.open();
  assert.deepEqual(l3.sent, [{ t: 'hello', proto: PROTO, pid: 'p1' }]);
  l3.push({ t: 'queued', since: c.clock.now(), online: { queue: 1, playing: 0 } });
  assert.equal(c.o.phase, CLIENT.searching);
  assert.equal(c.o.error, null);
});

/* ---------- Jeton relu après un redémarrage ---------- */

test('redémarrage : le jeton gardé ramène dans le duel en cours', () => {
  const store = memStore();
  const a = makeClient({ store });
  const { game } = toPlaying(a);
  a.o.dispose(); // l'app est fermée

  const b = makeClient({ store }); // l'app est rouverte : nouvelle instance, même stockage
  const m = b.sockets.last();
  assert.ok(m, 'connexion au duel ouverte dès le démarrage');
  assert.equal(m.path, `/api/match/${MATCH_ID}`);
  m.open();
  assert.deepEqual(m.sent, [{ t: 'join', proto: PROTO, ticket: 'secret-ticket' }]);
  assert.equal(b.o.phase, CLIENT.idle, 'rien n’est affiché avant l’état du serveur');
  m.push(state(b.clock, { rev: 7, game: rolled(game) }));
  assert.equal(b.o.phase, CLIENT.playing);
  assert.equal(b.o.seat, 0);
  assert.equal(b.o.match, MATCH_ID);
  assert.equal(b.o.isMyTurn(), true);
});

test('redémarrage : duel déjà fini ou effacé → oublié sans rien afficher', () => {
  const saved = { v: 1, match: MATCH_ID, ticket: 'secret-ticket', seat: 0, target: 3000, foe: null, at: 1 };
  const a = makeClient({ store: memStore(saved) });
  const m = a.sockets.last();
  m.open();
  m.push(state(a.clock, { rev: 9, phase: MATCH.over, game: { ...publicGame(), phase: 'over', winners: [0] }, deadline: null }));
  m.push({ t: 'over', game: null, reason: END.score, winner: 0, deltas: [12, -12], rematchUntil: null });
  assert.equal(a.o.phase, CLIENT.idle);
  assert.equal(a.store.box.value, null);
  assert.equal(a.results.length, 0);

  const b = makeClient({ store: memStore(saved) });
  b.sockets.last().open();
  b.sockets.last().push({ t: 'error', code: ERR.gone });
  assert.equal(b.o.phase, CLIENT.idle);
  assert.equal(b.o.error, null);
  assert.equal(b.store.box.value, null);
});

test('Lobby « resume » : retour au duel gardé ; sans jeton ici, erreur busy', () => {
  const saved = { v: 1, match: MATCH_ID, ticket: 'secret-ticket', seat: 1, target: 3000, foe: null, at: 1 };
  const store = memStore(saved);
  const c = makeClient({ store });
  c.sockets.last().drop(); // pas de réseau au démarrage
  c.o.search();
  const lobby = c.sockets.on('/api/lobby')[0];
  lobby.open();
  lobby.push({ t: 'resume', match: MATCH_ID });
  const m = c.sockets.last();
  assert.equal(m.path, `/api/match/${MATCH_ID}`);
  m.open();
  assert.deepEqual(m.sent[0], { t: 'join', proto: PROTO, ticket: 'secret-ticket' });
  m.push(state(c.clock, { rev: 4, game: publicGame(1), you: 1 }));
  assert.equal(c.o.phase, CLIENT.playing);

  const d = makeClient();
  d.o.search();
  d.sockets.last().open();
  d.sockets.last().push({ t: 'resume', match: MATCH_ID });
  assert.equal(d.o.phase, CLIENT.error);
  assert.equal(d.o.error, ERR.busy);
});

/* ---------- Écart d'horloge ---------- */

test('écart d’horloge : échéance, absence et revanche ramenées à l’heure de l’appareil', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c);
  assert.equal(c.o.skew, SERVER_AHEAD);
  assert.equal(c.o.deadline, c.clock.now() + 30_000, 'deadline serveur − écart = heure locale');

  // un état arrivé en retard (300 ms de latence) n'abîme pas l'estimation : on garde le plus grand échantillon
  const late = state(c.clock, { rev: 3, game, deadline: 20_000, gone: [null, null] });
  c.clock.tick(300);
  const goneAt = late.now - 1_000;
  late.gone = [null, goneAt];
  m.push(late);
  assert.equal(c.o.skew, SERVER_AHEAD);
  assert.equal(c.o.deadline, late.deadline - SERVER_AHEAD);
  assert.deepEqual(c.o.gone, [null, goneAt - SERVER_AHEAD]);
  assert.equal(c.o.serverNow(), c.clock.now() + SERVER_AHEAD);
});

/* ---------- ready tout seul ---------- */

test('ready part seul T.foundScreen après found, une fois ; renvoyé après une coupure', () => {
  const c = makeClient();
  const { m } = toFound(c);
  m.push(state(c.clock, { rev: 1, phase: MATCH.ready, deadline: null }));
  c.clock.tick(T.foundScreen - 1);
  assert.ok(!m.sent.some((x) => x.t === 'ready'), 'pas avant la fin de l’écran « trouvé »');
  c.clock.tick(1);
  assert.equal(m.sent.filter((x) => x.t === 'ready').length, 1);
  m.push(state(c.clock, { rev: 2, phase: MATCH.ready, deadline: null }));
  assert.equal(m.sent.filter((x) => x.t === 'ready').length, 1, 'une seule fois par connexion');

  m.drop();
  c.clock.tick(1000);
  const m2 = c.sockets.last();
  m2.open();
  assert.deepEqual(m2.sent, [{ t: 'join', proto: PROTO, ticket: 'secret-ticket' }, { t: 'ready' }]);
});

test('duel annulé (l’autre pas prêt) : celui qui était prêt retourne en file', () => {
  const c = makeClient();
  const { m } = toFound(c);
  m.push(state(c.clock, { rev: 1, phase: MATCH.ready, deadline: null }));
  c.clock.tick(T.foundScreen);
  c.clock.tick(T.ready);
  m.push(state(c.clock, { rev: 2, phase: MATCH.cancelled, deadline: null }));
  assert.equal(c.o.phase, CLIENT.searching);
  assert.equal(c.o.notice, 'cancelled');
  assert.equal(c.store.box.value, null);
  assert.equal(c.sockets.last().path, '/api/lobby');
});

test('abandon pendant « trouvé » : duel annulé, pas de retour en file', () => {
  const c = makeClient();
  const { m } = toFound(c);
  m.push(state(c.clock, { rev: 1, phase: MATCH.ready, deadline: null }));
  c.clock.tick(T.foundScreen);
  assert.equal(c.o.resign(), true);
  assert.deepEqual(m.sent.at(-1), { t: 'resign' });
  m.push(state(c.clock, { rev: 2, phase: MATCH.cancelled, deadline: null }));
  assert.equal(c.o.phase, CLIENT.idle);
  assert.equal(c.sockets.last(), m, 'aucune connexion à la file');
});

test('redémarrage : leave() à l’écran Jouer ne coupe pas la reprise en cours', () => {
  const saved = { v: 1, match: MATCH_ID, ticket: 'secret-ticket', seat: 0, target: 3000, foe: null, at: 1 };
  const c = makeClient({ store: memStore(saved) });
  c.o.leave();
  const m = c.sockets.last();
  assert.equal(m.readyState, 0);
  assert.equal(c.store.box.value.match, MATCH_ID);
  m.open();
  m.push(state(c.clock, { rev: 3, game: publicGame(0) }));
  assert.equal(c.o.phase, CLIENT.playing);
});

/* ---------- Revanche ---------- */

test('revanche : demandée par les deux, nouvelle partie dans le même duel', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c);
  m.push({ t: 'over', game: { ...game, phase: 'over', winners: [0] }, reason: END.score, winner: 0, deltas: null, rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  assert.equal(c.o.phase, CLIENT.over);
  assert.equal(c.results.length, 0, 'écarts pas encore connus');
  // second over avec les écarts : rangés, les demandes de revanche restent
  m.push({ t: 'rematch', by: 1 });
  m.push({ t: 'over', game: { ...game, phase: 'over', winners: [0] }, reason: END.score, winner: 0, deltas: [14, -14], rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  assert.equal(c.results.length, 1);
  assert.deepEqual([...c.o.rematchBy], [1]);

  assert.equal(c.o.rematch(), true);
  assert.deepEqual(m.sent.at(-1), { t: 'rematch' });
  assert.deepEqual([...c.o.rematchBy].sort(), [0, 1]);

  const next = publicGame(1);
  m.push(state(c.clock, { rev: 20, game: next }));
  assert.equal(c.o.phase, CLIENT.playing);
  assert.equal(c.o.over, null);
  assert.equal(c.o.rematchBy.size, 0);
  assert.equal(c.o.game.id, next.id);
  assert.equal(c.o.isMyTurn(), false, 'l’autre commence la revanche');
});

test('revanche refusée après le délai ; nouvel adversaire depuis la fin', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c);
  m.push({ t: 'over', game: { ...game, phase: 'over', winners: [1] }, reason: END.resign, winner: 1, deltas: [-20, 20], rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  c.clock.tick(T.rematch + 1);
  assert.equal(c.o.rematch(), false);
  assert.equal(c.o.search(), true, 'Nouvel adversaire');
  assert.equal(c.o.phase, CLIENT.searching);
  assert.equal(m.readyState, 3);
  assert.equal(c.store.box.value, null);
});

/* ---------- Erreurs ---------- */

test('erreur update : phase error, mise à jour demandée, pas de reconnexion', () => {
  const c = makeClient();
  c.o.search();
  const lobby = c.sockets.last();
  lobby.open();
  lobby.push({ t: 'error', code: ERR.update });
  lobby.drop(1000);
  assert.equal(c.o.phase, CLIENT.error);
  assert.equal(c.o.error, ERR.update);
  assert.equal(c.updates(), 1);
  c.clock.tick(60_000);
  assert.equal(c.sockets.all.length, 1);
  assert.equal(c.o.leave(), true);
  assert.equal(c.o.phase, CLIENT.idle);
});

test('erreur name : phase error, code name ; une nouvelle recherche repart', () => {
  const c = makeClient();
  c.o.search();
  const lobby = c.sockets.last();
  lobby.open();
  lobby.push({ t: 'error', code: ERR.name });
  assert.equal(c.o.phase, CLIENT.error);
  assert.equal(c.o.error, ERR.name);
  assert.equal(c.updates(), 0);
  c.clock.tick(60_000);
  assert.equal(c.sockets.all.length, 1);
  assert.equal(c.o.search(), true);
  assert.equal(c.o.phase, CLIENT.searching);
  assert.equal(c.o.error, null);
});

test('erreur ticket au duel : phase error, jeton effacé', () => {
  const c = makeClient();
  const { m } = toFound(c);
  m.push({ t: 'error', code: ERR.ticket });
  assert.equal(c.o.phase, CLIENT.error);
  assert.equal(c.o.error, ERR.ticket);
  assert.equal(c.store.box.value, null);
});

/* ---------- GET /api/online, ping ---------- */

test('refreshCount : GET /api/online', async () => {
  const calls = [];
  const c = makeClient({
    fetch: async (url) => {
      calls.push(url);
      return { ok: true, json: async () => ({ queue: 2, playing: 6 }) };
    },
  });
  assert.deepEqual(await c.o.refreshCount(), { queue: 2, playing: 6 });
  assert.deepEqual(calls, ['https://des.example/api/online']);
  assert.ok(c.changes.includes('count'));
});

test('ping toutes les 15 s, reconnexion après 40 s de silence', () => {
  const c = makeClient();
  const { m } = toPlaying(c);
  c.o.heartbeat();
  assert.deepEqual(m.sent.at(-1), { type: 'ping' });
  c.clock.tick(41_000);
  c.o.heartbeat();
  assert.notEqual(c.sockets.last(), m);
  assert.equal(m.readyState, 3);
});

/* ---------- Trophées reçus dans over -> cache des profils ---------- */

function memStorage(seed = {}) {
  const map = new Map(Object.entries(seed).map(([k, v]) => [k, JSON.stringify(v)]));
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}

test('profiles.applyOnline : trophées rangés tout de suite, une seule fois par partie', () => {
  const storage = memStorage({
    [P.CACHE_KEY]: {
      rev: 4,
      at: 1,
      profiles: [
        { id: 'p1', name: 'Romain', trophies: 700, duel: 412, games: 10, wins: 6 },
        { id: 'p2', name: 'Mathurin', trophies: 700, duel: 455, games: 3, wins: 1 },
      ],
      results: {},
    },
  });
  const kinds = [];
  P.init({ storage, auto: false, onChange: (k) => kinds.push(k), fetch: async () => ({ ok: false, status: 0, json: async () => null }) });
  assert.equal(P.applyOnline({ id: 'g1', players: PLAYERS, deltas: [16, -16], winner: 0 }), true);
  assert.equal(P.get('p1').duel, 428);
  assert.equal(P.get('p1').wins, 7);
  assert.equal(P.get('p2').duel, 439);
  assert.equal(P.get('p2').trophies, 700, 'les trophées ne bougent pas');
  assert.equal(P.get('p2').games, 4);
  assert.deepEqual(P.resultFor('g1').deltas, [
    { pid: 'p1', name: 'Romain', before: 412, after: 428, delta: 16 },
    { pid: 'p2', name: 'Mathurin', before: 455, after: 439, delta: -16 },
  ]);
  assert.equal(P.resultFor('g1').rated, true);
  assert.deepEqual(kinds, ['result']);
  assert.equal(P.applyOnline({ id: 'g1', players: PLAYERS, deltas: [16, -16], winner: 0 }), false, 'second over : rien de recompté');
  assert.equal(P.get('p1').duel, 428);
  assert.equal(JSON.parse(storage.getItem(P.CACHE_KEY)).rev, null, 'rechargement complet à la prochaine synchronisation');
  assert.equal(P.pending(), 0, 'rien n’est envoyé');
  P.stop();
});

test('niveau de l’adversaire : celui de found reste après state (sans level), suit celui de state s’il y en a un', () => {
  const c = makeClient();
  const { o, sockets, clock } = c;
  o.search();
  const lobby = sockets.last();
  lobby.open();
  lobby.push({ t: 'queued', since: clock.now() + SERVER_AHEAD, online: { queue: 1, playing: 0 } });
  lobby.push({ t: 'found', match: MATCH_ID, ticket: 'secret-ticket', seat: 0, target: 3000, foe: { name: 'Mathurin', head: 'moine', look: null, trophies: 455, level: 23 } });
  const m = sockets.last();
  m.open();
  assert.equal(o.foe.level, 23);
  m.push(state(clock, { rev: 0, phase: MATCH.ready })); // ancien arbitre : players sans level
  assert.equal(o.phase, CLIENT.found);
  assert.equal(o.foe.level, 23);
  m.push({ ...state(clock, { rev: 0, phase: MATCH.ready }), players: PLAYERS.map((p, i) => ({ ...p, level: i ? 30 : 4 })) });
  assert.equal(o.foe.level, 30);
});

/* ---------- PROTO 2 et 3 : Fion en ligne (fenêtre du serveur), provocations ---------- */

/** Trois dés relancés (une paire de 2 : Fion possible), au tour de `current`. */
function threeLeft(g, values = [2, 2, 6]) {
  const s = JSON.parse(JSON.stringify(g));
  s.turn.points = 300;
  s.turn.diceLeft = 3;
  s.turn.rolls = 2;
  s.turn.aside = [{ dice: [1, 1, 1], colors: [0, 1, 2] }];
  s.turn.roll = values.map((v, k) => ({ c: 3 + k, v }));
  s.last = { type: 'roll', player: s.current };
  return s;
}

/** Fenêtre annoncée après un lancer de 3 dés : ouverte 2 500 ms après, pendant 2 000 ms. */
const WINDOW = { in: 2500, for: 2000 };

test('Fion : fenêtre { in, for } en heures locales, redessin à l’ouverture et à la fermeture, lanceur retenu', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c, publicGame(0)); // mon tour
  const at = c.clock.now();
  m.push(state(c.clock, { rev: 3, game: threeLeft(game, [2, 5, 6]), fion: WINDOW }));
  assert.deepEqual(c.o.game.online, { match: MATCH_ID, seat: 0, fion: { openAt: at + 2500, closeAt: at + 4500 } });
  assert.equal(c.o.canFion(), false, 'pas encore ouverte');
  assert.equal(c.o.fionWait(), true);
  assert.equal(c.o.intent('fion'), false);
  // avant la fermeture : choisir un dé, oui ; garder, relancer, encaisser, non
  assert.equal(c.o.intent('toggle', 4), true);
  assert.ok(c.o.game.online.fion, 'le dé choisi garde la fenêtre');
  for (const a of ['keep', 'bank', 'farkle']) assert.equal(c.o.intent(a), false, a);

  c.clock.tick(2499);
  assert.equal(c.changes.includes('fion-open'), false);
  c.clock.tick(1);
  assert.equal(c.changes.at(-1), 'fion-open');
  assert.equal(c.o.canFion(), true, 'ouverte, même avec un dé choisi');
  // le même lancer redit par le serveur (dé choisi) : mêmes heures, pas de second redessin
  const picked = threeLeft(game, [2, 5, 6]);
  picked.turn.selection = [{ c: 4, v: 5 }];
  m.push(state(c.clock, { rev: 4, game: picked, fion: { in: 30, for: 1990 } }));
  assert.equal(c.o.game.online.fion.closeAt, at + 4500);
  c.clock.tick(1999);
  assert.equal(c.o.canFion(), true);
  c.clock.tick(1);
  assert.equal(c.changes.at(-1), 'fion-close');
  assert.equal(c.changes.filter((k) => k === 'fion-open').length, 1);
  assert.equal(c.o.canFion(), false);
  assert.equal(c.o.intent('bank'), true, 'fenêtre refermée : le jeu reprend');
});

test('Fion à tort : plus de cri sur ce lancer, de nouveau possible au suivant', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c, publicGame(1));
  const roll = threeLeft(game, [2, 4, 6]);
  m.push(state(c.clock, { rev: 3, game: roll, fion: { in: 0, for: 2000 } }));
  assert.equal(c.o.intent('fion'), true);
  m.push(state(c.clock, { rev: 4, game: G.fionWrong(roll, 0), fion: { in: 0, for: 1900 } }));
  assert.equal(c.o.game.last.wrong, true);
  assert.equal(c.o.canFion(), false);
  const next = threeLeft(game, [3, 3, 6]);
  next.turn.rolls = 4;
  m.push(state(c.clock, { rev: 6, game: next, fion: { in: 0, for: 2000 } }));
  assert.equal(c.o.canFion(), true);
});

test('la clé d’appareil part dans `hello`, nulle part ailleurs', () => {
  const key = 'ab'.repeat(32);
  const c = makeClient({ key });
  const { lobby, m } = toPlaying(c);
  assert.deepEqual(lobby.sent[0], { t: 'hello', proto: PROTO, pid: 'p1', key });
  assert.ok(!lobby.url.includes(key) && !m.url.includes(key));
  assert.ok(!JSON.stringify(m.sent).includes(key));
  assert.ok(!JSON.stringify(c.store.box.value).includes(key));
});

test('Fion : parti hors de son tour (les deux places), une seule fois, sans rien appliquer sur place', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c, publicGame(1)); // l'adversaire joue
  assert.equal(c.o.isMyTurn(), false);
  assert.equal(c.o.canFion(), false, 'pas de lancer : pas de Fion');
  assert.equal(c.o.intent('fion'), false);

  const open = threeLeft(game);
  m.push(state(c.clock, { rev: 3, game: open }));
  assert.equal(c.o.canFion(), false, 'sans fenêtre du serveur, pas de Fion');
  m.push(state(c.clock, { rev: 3, game: open, fion: { in: 0, for: 2000 } }));
  assert.equal(c.o.canFion(), true);
  const sent0 = m.sent.length;
  assert.equal(c.o.intent('fion'), true);
  assert.deepEqual(m.sent.at(-1), { t: 'do', rev: 3, a: 'fion' });
  assert.equal(c.o.game, c.o.base, 'rien n’est appliqué sur place');
  assert.equal(c.o.intent('fion'), false, 'double appui : un seul Fion part');
  assert.equal(c.o.canFion(), false);
  assert.equal(m.sent.length, sent0 + 1);

  // le moteur tranche (le serveur) : Fion juste de l'adversaire, le lanceur perd son tour
  const judged = G.fion(open, 0);
  m.push(state(c.clock, { rev: 4, game: judged }));
  assert.equal(c.o.fionOut, false, 'Fion tranché');
  assert.equal(c.o.game.last.type, 'fion');
  assert.equal(c.o.late, null);
});

test('Fion : refusé ici quand la connexion est coupée', () => {
  const c2 = makeClient();
  const t2 = toPlaying(c2, publicGame(1));
  t2.m.push(state(c2.clock, { rev: 3, game: threeLeft(t2.game), fion: { in: 0, for: 2000 } }));
  assert.equal(c2.o.canFion(), true);
  t2.m.drop();
  assert.equal(c2.o.canFion(), false, 'connexion coupée');
  assert.equal(c2.o.intent('fion'), false);
});

test('Fion : course perdue (state de l’autre puis `no`) : « trop tard », sans erreur ni avertissement', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c, publicGame(1));
  const open = threeLeft(game);
  m.push(state(c.clock, { rev: 3, game: open, fion: { in: 0, for: 2000 } }));
  assert.equal(c.o.intent('fion'), true);
  // l'autre (le lanceur) a touché le premier : son brelan arrive, puis mon refus
  m.push(state(c.clock, { rev: 4, game: G.fion(open, 1) }));
  assert.equal(c.o.fionOut, true, 'pas encore tranché pour moi');
  const warn = console.warn;
  let warned = 0;
  console.warn = () => warned++;
  try {
    m.push({ t: 'no', rev: 4, why: 'rev' });
  } finally {
    console.warn = warn;
  }
  assert.equal(warned, 0);
  assert.equal(c.o.phase, CLIENT.playing, 'pas d’erreur');
  assert.equal(c.o.fionOut, false);
  assert.equal(c.o.late, c.clock.now());
  assert.equal(c.changes.at(-1), 'fion-late');
  assert.equal(c.o.busy, false);
  m.push(state(c.clock, { rev: 4, game: G.fion(open, 1) }));
  assert.equal(c.o.game.last.type, 'fion');
});

test('Fion crié sur une connexion muette, remplacée après 40 s : de nouveau possible aux lancers suivants', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c, publicGame(1));
  m.push(state(c.clock, { rev: 3, game: threeLeft(game), fion: { in: 0, for: 2000 } }));
  assert.equal(c.o.intent('fion'), true);
  c.clock.tick(41_000); // rien ne revient, et la connexion ne se ferme pas
  c.o.reconnectNow();
  const m2 = c.sockets.last();
  assert.notEqual(m2, m);
  assert.equal(c.o.fionOut, false);
  assert.equal(c.o.busy, false);
  m2.open();
  const next = threeLeft(game, [3, 3, 6]);
  next.turn.rolls = 4;
  m2.push(state(c.clock, { rev: 7, game: next, fion: { in: 0, for: 2000 } }));
  assert.equal(c.o.canFion(), true);
  assert.equal(m2.sent.some((x) => x.t === 'do'), false, 'le cri perdu ne repart pas');
});

test('connexion muette remplacée : un dé choisi mais pas confirmé revient à l’état du serveur', () => {
  const c = makeClient();
  const { game } = toPlaying(c, publicGame(0));
  c.sockets.last().push(state(c.clock, { rev: 3, game: threeLeft(game) }));
  assert.equal(c.o.intent('toggle', 5), true);
  c.clock.tick(41_000);
  c.o.reconnectNow();
  assert.equal(c.o.game, c.o.base);
  assert.equal(c.o.game.turn.selection.length, 0);
});

test('revanche : pas avant que la note soit enregistrée (second `over`), puis elle part', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c);
  const over = (deltas) => ({ t: 'over', game: { ...game, phase: 'over', winners: [0] }, reason: END.score, winner: 0, deltas, rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  m.push(over(null));
  const n = m.sent.length;
  assert.equal(c.o.rematch(), false);
  assert.equal(m.sent.length, n, 'rien n’est envoyé');
  assert.equal(c.o.rematchBy.size, 0, 'et rien n’est affiché comme demandé');
  m.push(over([14, -14]));
  assert.equal(c.o.rematch(), true);
  assert.deepEqual(m.sent.at(-1), { t: 'rematch' });
});

const settled = async () => {
  for (let i = 0; i < 4; i++) await Promise.resolve();
};
test('recherche pendant la réclamation du profil : `hello` attend sa fin, ou 2,5 s au plus', async () => {
  let done;
  const c = makeClient({ claim: () => new Promise((r) => (done = r)) });
  assert.equal(c.o.search(), true);
  assert.equal(c.o.phase, CLIENT.searching, 'l’écran de recherche est déjà là');
  assert.equal(c.sockets.all.length, 0);
  done();
  await settled();
  assert.equal(c.sockets.all.length, 1);
  c.clock.tick(3000);
  assert.equal(c.sockets.all.length, 1, 'une seule connexion');
  c.o.cancel();

  // réseau lent : on n'attend pas plus
  c.o.search();
  c.clock.tick(2499);
  assert.equal(c.sockets.all.length, 1);
  c.clock.tick(1);
  assert.equal(c.sockets.all.length, 2);
  c.o.cancel();

  // annulée pendant l'attente : rien ne part
  c.o.search();
  c.o.cancel();
  done();
  await settled();
  c.clock.tick(5000);
  assert.equal(c.sockets.all.length, 2);
});

test('provocations : envoyée, délai T.taunt côté client, reçue (les deux places), messages faux ignorés', () => {
  const c = makeClient();
  const { m } = toPlaying(c, publicGame(1));
  assert.equal(c.o.canTaunt(), true);
  assert.equal(c.o.taunt('inconnue'), false);
  assert.equal(c.o.taunt('poule'), true);
  assert.deepEqual(m.sent.at(-1), { t: 'taunt', id: 'poule' });
  assert.equal(c.o.taunted, null, 'rien d’affiché avant le retour du serveur');
  assert.equal(c.o.canTaunt(), false);
  assert.equal(c.o.taunt('rire'), false, 'délai : rien ne part');
  assert.equal(c.o.tauntReadyAt, c.clock.now() + T.taunt);
  const sent = m.sent.length;
  c.clock.tick(T.taunt - 1);
  assert.equal(c.o.canTaunt(), false);
  c.clock.tick(1);
  assert.equal(c.changes.at(-1), 'taunt-ready');
  assert.equal(c.o.canTaunt(), true);
  assert.equal(m.sent.length, sent);

  m.push({ t: 'taunt', seat: 0, id: 'poule' });
  assert.deepEqual({ seat: c.o.taunted.seat, id: c.o.taunted.id }, { seat: 0, id: 'poule' });
  assert.equal(c.changes.at(-1), 'taunt');
  m.push({ t: 'taunt', seat: 1, id: 'tremble' });
  assert.equal(c.o.taunted.seat, 1);
  assert.equal(c.o.taunted.n, 2);
  for (const bad of [{ t: 'taunt', seat: 2, id: 'rire' }, { t: 'taunt', seat: 1, id: 'nope' }, { t: 'quoi', x: 1 }]) m.push(bad);
  assert.equal(c.o.taunted.n, 2, 'messages faux ou inconnus ignorés');
  assert.equal(c.o.phase, CLIENT.playing);

  // écran de fin : toujours possible
  m.push({ t: 'over', game: { ...c.o.base, phase: 'over' }, reason: END.resign, winner: 0, deltas: [12, -12], rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  assert.equal(c.o.taunt('salut'), true);
  m.drop();
  c.clock.tick(T.taunt);
  assert.equal(c.o.taunt('salut'), false, 'connexion coupée');
});

test('provocations : faire taire l’adversaire (les siennes restent), gardé à la revanche, oublié au duel suivant', () => {
  const c = makeClient();
  const { m, game } = toPlaying(c, publicGame(1));
  assert.equal(c.o.mute, false);
  assert.equal(c.o.setMute(true), true);
  assert.equal(c.changes.at(-1), 'mute');
  m.push({ t: 'taunt', seat: 1, id: 'rire' });
  assert.equal(c.o.taunted, null, 'adversaire muet : ignorée');
  m.push({ t: 'taunt', seat: 0, id: 'sante' });
  assert.equal(c.o.taunted.id, 'sante', 'les miennes restent');

  // revanche : même duel, toujours muet
  m.push({ t: 'over', game: { ...game, phase: 'over', winners: [0] }, reason: END.score, winner: 0, deltas: [10, -10], rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  c.o.rematch();
  m.push({ t: 'rematch', by: 1 });
  m.push(state(c.clock, { rev: 9, game: publicGame(0) }));
  assert.equal(c.o.phase, CLIENT.playing);
  assert.equal(c.o.mute, true);

  // nouveau duel : la voix revient
  m.push({ t: 'over', game: { ...publicGame(0), phase: 'over', winners: [0] }, reason: END.score, winner: 0, deltas: [10, -10], rematchUntil: c.clock.now() + SERVER_AHEAD + T.rematch });
  c.o.search();
  assert.equal(c.o.mute, false);
  assert.equal(c.o.taunted, null);
});

test('provocations : les textes de l’app suivent TAUNTS (mêmes ids, même ordre), phrases courtes', () => {
  assert.deepEqual(TAUNT_LIST.map((t) => t.id), TAUNTS);
  for (const t of TAUNT_LIST) {
    assert.ok(t.text && t.text.length <= 24, t.id);
    assert.equal(typeof t.art, 'boolean', t.id);
  }
});

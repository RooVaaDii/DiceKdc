// Synchronisation des tables (js/live.js) contre une fausse table qui suit scripts/worker.js (Table), avec ou sans
// `ack` : arrivée lente, coupures, coups croisés, code déjà pris, état illisible.
import { test, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';

/* ---------- Fausse table et navigateur minimal ---------- */

const J = (x) => JSON.parse(JSON.stringify(x));

class FakeTable {
  constructor({ ack = true, then = true } = {}) {
    Object.assign(this, { ack, then, rev: 0, game: null, hist: [], last: null, socks: new Set(), got: [] });
  }
  snap() {
    return { type: 'state', rev: this.rev, game: this.game, canUndo: this.hist.length > 0, peers: this.socks.size, seats: [], ...(this.ack && this.last ? { ack: this.last } : {}) };
  }
  handle(ws, msg) {
    if (!['act', 'undo', 'reset'].includes(msg.type)) return;
    this.got.push(msg);
    const no = () => ws.deliver({ ...this.snap(), rejected: true });
    if (msg.rev !== this.rev) return no();
    if (msg.type === 'undo') {
      if (this.hist.length) this.game = this.hist.pop();
      else if (this.then && msg.then) this.game = J(msg.then); // rien à dépiler : l'état d'avant l'ouverture, donné par l'appareil
      else return no();
    } else {
      if (msg.type === 'reset') this.hist = [];
      else this.hist.push(this.game);
      this.game = J(msg.game);
    }
    this.rev++;
    this.last = { by: msg.by, id: msg.id };
    for (const w of this.socks) w.deliver({ ...this.snap(), by: msg.by ?? null, op: msg.type });
  }
}

let tables = {};
const sockets = [];
let auto = true; // la connexion s'ouvre et rend l'état d'elle-même
class FakeWS {
  static OPEN = 1;
  constructor(url) {
    this.code = url.split('/').at(-1);
    this.table = tables[this.code] ??= new FakeTable();
    this.readyState = 1;
    this.deaf = false; // réponses perdues en route
    sockets.push(this);
    if (auto) queueMicrotask(() => this.arrive());
  }
  arrive() {
    this.table.socks.add(this);
    this.deliver(this.table.snap());
  }
  deliver(msg) {
    if (!this.deaf && this.readyState === 1) this.onmessage?.({ data: JSON.stringify(msg) });
  }
  send(d) {
    if (this.readyState !== 1) throw new Error('fermée');
    this.table.handle(this, JSON.parse(d));
  }
  close() {
    this.readyState = 3;
    this.table.socks.delete(this);
  }
  cut() {
    this.close();
    this.onclose?.({ code: 1006 });
  }
}

const mem = new Map();
const saved = {};
const globals = {
  WebSocket: FakeWS,
  document: { addEventListener() {}, visibilityState: 'visible' },
  location: { protocol: 'http:', host: 'example.test', href: 'http://example.test/' },
  addEventListener: () => {},
  localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
};
for (const [k, value] of Object.entries(globals)) {
  saved[k] = Object.getOwnPropertyDescriptor(globalThis, k);
  Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
}
const { Live } = await import('../js/live.js');

beforeEach(() => {
  sockets.length = 0;
  tables = {};
  auto = true;
  mem.clear();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_000_000 });
});
afterEach(() => mock.timers.reset());
test.after(() => {
  for (const [k, d] of Object.entries(saved)) {
    if (d) Object.defineProperty(globalThis, k, d);
    else delete globalThis[k];
  }
});

const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

/** Un appareil : la partie locale suit la règle de js/core.js (coup joué tout de suite, puis envoyé). */
function device() {
  mem.delete('des-de-taverne.table.v1');
  const d = { game: null, infos: [], bad: 0, history: [], moved: [], wiped: [] };
  d.live = new Live({
    onState: (msg, info) => {
      d.game = msg.game ?? null;
      d.infos.push(info);
    },
    onChange: () => {},
    onBad: () => {
      d.bad++;
      d.live.leave();
    },
    onMoved: (from, to) => d.moved.push([from, to]),
    onWiped: (code) => d.wiped.push(code),
  });
  d.act = (g) => {
    if (d.live.active && !d.live.synced) return false;
    d.history.push(d.game);
    d.game = g;
    return d.live.send({ type: 'act', game: g });
  };
  d.undo = () => {
    const back = d.history.pop();
    d.game = back;
    return d.live.send({ type: 'undo', then: back });
  };
  d.ws = () => sockets.findLast((w) => w.owner === d) ?? sockets.at(-1);
  return d;
}
const start = () => G.newGame({ names: ['Romain', 'Mathurin'], starter: 0, target: 2000, virtual: true });
const step = (g, points) => {
  const s = J(g);
  s.turn.points = points;
  return s;
};
const toasts = (d) => d.infos.filter((i) => i.dropped);

/* ---------- Rejoindre ---------- */

test('arrivée lente et toucher immédiat : rien n’est mis en file, la table n’est pas écrasée', async () => {
  const theirs = step(start(), 700);
  tables.ABCDE = Object.assign(new FakeTable(), { rev: 9, game: theirs });
  auto = false;
  const d = device();
  d.game = start(); // une partie locale en cours
  d.live.join('ABCDE');
  assert.equal(d.live.synced, false);
  assert.equal(d.act(step(d.game, 50)), false, 'geste inactif');
  assert.equal(d.live.send({ type: 'reset', game: d.game }), false, 'même une remise à zéro ne part pas');
  assert.deepEqual(d.live.queue, []);
  // rechargée avant la réponse : toujours rien
  assert.equal(JSON.parse(mem.get('des-de-taverne.table.v1')).queue.length, 0);
  sockets.at(-1).arrive();
  await settle();
  assert.equal(d.live.synced, true);
  assert.equal(d.game.turn.points, 700, 'l’app montre la partie de la table');
  assert.equal(tables.ABCDE.got.length, 0);
  assert.equal(toasts(d).length, 0, 'aucun « Un autre appareil a joué »');
  assert.equal(d.act(step(d.game, 750)), true, 'puis on joue');
  assert.equal(tables.ABCDE.game.turn.points, 750);
});

test('une file héritée d’une version d’avant, sans numéro, ne part pas vers une table rejointe', async () => {
  tables.ABCDE = Object.assign(new FakeTable(), { rev: 4, game: step(start(), 300) });
  mem.set('des-de-taverne.table.v1', JSON.stringify({ v: 2, clientId: 'MOI', code: 'ABCDE', rev: null, queue: [{ type: 'act', game: start(), rev: null, by: 'MOI' }] }));
  const live = new Live({ onState() {}, onChange() {} });
  await settle();
  assert.equal(live.rev, 4);
  assert.equal(tables.ABCDE.got.length, 0);
});

/* ---------- Ouvrir ---------- */

test('ouvrir une table : la partie y est posée, coups joués avant la réponse compris', async () => {
  auto = false;
  const d = device();
  d.game = start();
  d.live.open('NEUVE', d.game);
  assert.equal(d.live.synced, true, 'à nous : on joue tout de suite');
  d.act(step(d.game, 100));
  d.act(step(d.game, 200));
  sockets.at(-1).arrive();
  await settle();
  const t = tables.NEUVE;
  assert.deepEqual(t.got.map((m) => [m.type, m.rev]), [['reset', 0], ['act', 1], ['act', 2]]);
  assert.equal(t.game.turn.points, 200);
  assert.equal(d.live.queue.length, 0);
  assert.equal(new Set(t.got.map((m) => m.id)).size, 3, 'un id unique par opération');
  assert.ok(t.got.every((m) => !('tries' in m)));
});

test('code déjà pris : la table des autres reste intacte, la nôtre s’ouvre sous un autre code', async () => {
  const theirs = step(start(), 700);
  tables.PRISE = Object.assign(new FakeTable(), { rev: 9, game: theirs });
  const d = device();
  d.game = start();
  d.live.open('PRISE', d.game);
  await settle();
  assert.equal(tables.PRISE.got.length, 0);
  assert.deepEqual(tables.PRISE.game, J(theirs));
  assert.notEqual(d.live.code, 'PRISE');
  assert.deepEqual(d.moved, [['PRISE', d.live.code]], 'le changement de code est dit');
  assert.equal(tables[d.live.code].game.id, d.game.id);
});

/* ---------- Coupures ---------- */

for (const ack of [true, false]) {
  const kind = ack ? 'serveur avec ack' : 'serveur sans ack';

  test(`coupure après le premier de deux coups : le premier n’est pas rejoué, le second part (${kind})`, async () => {
    tables.ABCDE = Object.assign(new FakeTable({ ack }), { rev: 3, game: start() });
    const d = device();
    d.live.join('ABCDE');
    await settle();
    const ws = sockets.at(-1);
    ws.deaf = true; // la réponse du premier coup se perd
    d.act(step(d.game, 100));
    d.act(step(d.game, 200));
    assert.equal(tables.ABCDE.rev, 4, 'le premier est arrivé');
    ws.cut();
    d.act(step(d.game, 300)); // hors ligne
    mock.timers.tick(1500);
    await settle();
    assert.deepEqual(tables.ABCDE.got.map((m) => m.game.turn.points), [100, 200, 300]);
    assert.equal(tables.ABCDE.game.turn.points, 300);
    assert.equal(d.game.turn.points, 300);
    assert.equal(d.live.queue.length, 0);
    assert.equal(toasts(d).length, 0, 'aucun faux « Un autre appareil a joué »');
  });

  test(`annulation perdue en route, puis coup suivant (${kind})`, async () => {
    tables.ABCDE = Object.assign(new FakeTable({ ack }), { rev: 3, game: start() });
    const d = device();
    d.live.join('ABCDE');
    await settle();
    d.act(step(d.game, 100));
    const ws = sockets.at(-1);
    ws.deaf = true;
    d.undo();
    d.act(step(d.game, 450));
    ws.cut();
    mock.timers.tick(1500);
    await settle();
    assert.deepEqual(tables.ABCDE.got.map((m) => m.type), ['act', 'undo', 'act']);
    assert.equal(tables.ABCDE.game.turn.points, 450);
    assert.equal(toasts(d).length, 0);
  });

  test(`un autre appareil a joué pendant la coupure : sa partie gagne, et c’est dit (${kind})`, async () => {
    tables.ABCDE = Object.assign(new FakeTable({ ack }), { rev: 3, game: start() });
    const d = device();
    d.live.join('ABCDE');
    await settle();
    sockets.at(-1).cut();
    d.act(step(d.game, 100));
    const t = tables.ABCDE;
    t.handle({ deliver() {} }, { type: 'act', rev: 3, by: 'AUTRE', id: 'x1', game: step(start(), 900) });
    mock.timers.tick(1500);
    await settle();
    assert.equal(d.game.turn.points, 900);
    assert.equal(t.game.turn.points, 900);
    assert.deepEqual(toasts(d), [{ mine: false, dropped: true, why: 'cut' }]);
  });

  test(`coups croisés : celui arrivé second est abandonné avec ses suivants, sans effacer l’autre (${kind})`, async () => {
    tables.ABCDE = Object.assign(new FakeTable({ ack }), { rev: 3, game: start() });
    const d = device();
    d.live.join('ABCDE');
    await settle();
    const ws = sockets.at(-1);
    const t = tables.ABCDE;
    // mes deux coups partent pendant que celui de l'autre arrive à la table
    const late = [];
    ws.send = (x) => late.push(JSON.parse(x));
    d.act(step(d.game, 100));
    d.act(step(d.game, 200));
    t.handle({ deliver() {} }, { type: 'act', rev: 3, by: 'AUTRE', id: 'x1', game: step(start(), 900) });
    assert.equal(late.length, 1, 'un seul coup en vol : le second ne peut pas passer derrière');
    assert.deepEqual(toasts(d), [{ mine: false, dropped: true, why: 'race' }]);
    // je rejoue aussitôt ; puis le refus de l'ancien coup arrive : il ne touche pas au nouveau
    d.act(step(d.game, 950));
    assert.equal(late.length, 2);
    for (const m of late) t.handle(ws, m);
    assert.equal(t.game.turn.points, 950);
    assert.equal(d.game.turn.points, 950);
    assert.equal(toasts(d).length, 1);
  });
}

for (const then of [true, false]) {
  test(`annuler au-delà de l’ouverture de la table (${then ? 'serveur qui lit `then`' : 'ancien serveur : posé comme un coup'})`, async () => {
    tables.NEUVE = new FakeTable({ then });
    const d = device();
    d.game = start();
    for (const n of [100, 200, 300]) d.act(step(d.game, n)); // avant la table : seul l'appareil les connaît
    d.live.open('NEUVE', d.game);
    await settle();
    d.act(step(d.game, 400));
    d.undo();
    assert.equal(d.game.turn.points, 300, 'coup joué à la table');
    d.undo();
    assert.equal(d.game.turn.points, 200, 'premier coup d’avant');
    assert.equal(tables.NEUVE.game.turn.points, 200);
    assert.equal(tables.NEUVE.got.at(then ? -1 : -2).then.turn.points, 200);
    assert.equal(toasts(d).length, 0);
    if (!then) return; // (ancien serveur : il dépile ensuite ce coup, comme avant)
    for (const n of [100, 0]) {
      d.undo();
      assert.equal(d.game.turn.points, n);
      assert.equal(tables.NEUVE.game.turn.points, n);
    }
    assert.equal(tables.NEUVE.hist.length, 0, 'rien n’est empilé');
  });
}

test('table dictée, un ami y lance la partie avant notre première réponse : on y reste', async () => {
  auto = false;
  const d = device();
  d.live.open('DICTE', null);
  tables.DICTE.game = step(start(), 700);
  tables.DICTE.rev = 1;
  sockets.at(-1).arrive();
  await settle();
  assert.equal(d.live.code, 'DICTE');
  assert.equal(d.live.rev, 1);
  assert.equal(d.game.turn.points, 700);
  assert.deepEqual(d.moved, []);
  assert.equal(tables.DICTE.got.length, 0);
});

test('table effacée du serveur : quittée, la partie d’ici reste, et c’est dit', async () => {
  tables.ABCDE = Object.assign(new FakeTable(), { rev: 12, game: step(start(), 700) });
  const d = device();
  d.live.join('ABCDE');
  await settle();
  const mine = d.game;
  const seen = d.infos.length;
  sockets.at(-1).cut();
  d.act(step(d.game, 750)); // joué hors ligne : gardé aussi
  tables.ABCDE = new FakeTable();
  mock.timers.tick(1500);
  await settle();
  assert.deepEqual(d.wiped, ['ABCDE']);
  assert.equal(d.live.active, false);
  assert.equal(d.infos.length, seen, 'aucun état vide montré');
  assert.equal(d.game.turn.points, 750);
  assert.notEqual(mine, null);
  // la même, rouverte exprès : une table neuve comme une autre
  d.live.join('ABCDE');
  await settle();
  assert.equal(d.live.rev, 0);
  assert.equal(d.wiped.length, 1);
});

test('les coups en attente survivent à la fermeture de l’app', async () => {
  tables.ABCDE = Object.assign(new FakeTable(), { rev: 3, game: start() });
  const d = device();
  d.live.join('ABCDE');
  await settle();
  sockets.at(-1).cut();
  d.act(step(d.game, 100));
  d.act(step(d.game, 200));
  const again = new Live({ onState() {}, onChange() {} });
  await settle();
  assert.equal(again.queue.length, 0);
  assert.equal(tables.ABCDE.game.turn.points, 200);
});

test('coup sans réponse, connexion ouverte : reconnexion, puis la file repart', async () => {
  tables.ABCDE = Object.assign(new FakeTable(), { rev: 3, game: start() });
  const d = device();
  d.live.join('ABCDE');
  await settle();
  sockets.at(-1).send = () => {}; // avalé en route
  d.act(step(d.game, 100));
  mock.timers.tick(31_000);
  await settle();
  assert.equal(sockets.length, 2);
  assert.equal(tables.ABCDE.game.turn.points, 100);
  assert.equal(d.live.queue.length, 0);
});

/* ---------- État illisible ---------- */

test('état piégé ou illisible : jamais montré, la table est quittée', async () => {
  for (const bad of [{ v: 1 }, { ...step(start(), 0), round: '<img src=x onerror=alert(1)>' }, 'texte', []]) {
    tables.ABCDE = Object.assign(new FakeTable(), { rev: 2, game: bad });
    const d = device();
    d.game = start();
    const mine = d.game;
    d.live.join('ABCDE');
    await settle();
    assert.equal(d.bad, 1);
    assert.equal(d.infos.length, 0);
    assert.equal(d.game, mine, 'la partie d’ici reste');
    assert.equal(d.live.active, false);
  }
});

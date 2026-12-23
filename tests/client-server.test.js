// Le vrai client (js/profiles.js, js/live.js) contre le vrai serveur (scripts/worker.js, banc tests/server-env.js) :
// deux appareils et un profil, une table avec une réponse perdue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer, worker } from './server-env.js';
import * as G from '../js/game.js';

const s = makeServer();
const boxes = { a: new Map(), b: new Map() };
let box = boxes.a;
globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: (k) => box.delete(k) };
globalThis.location ??= { protocol: 'https:', host: 'test.local', href: 'https://test.local/' };
globalThis.document ??= { addEventListener() {}, visibilityState: 'visible' };
globalThis.addEventListener ??= () => {};
// minuteries de l'app (pouls de la table) : elles ne doivent pas retenir le processus
const every = globalThis.setInterval;
globalThis.setInterval = (...a) => every(...a).unref();
const P = await import('../js/profiles.js');
const use = (name) => {
  box = boxes[name];
  P.init({ auto: false, fetch: (u, i) => worker.fetch(new Request(`https://test.local${u}`, i), s.env), now: () => s.clock.now });
};
const ME = 'des-de-taverne.moi.v1';

test('un profil, deux appareils : réclamé, code, renommage, appareils déconnectés, suppression annulée', async () => {
  use('a');
  const [me] = await P.ensure(['Romain']);
  box.set(ME, JSON.stringify({ id: me.id, name: 'Romain' }));
  await P.meChanged();
  assert.deepEqual(P.ownership(), { state: 'mine', devices: 1 });
  const { code } = await P.newRecoveryCode(me.id);
  assert.match(code, /^[A-Z2-9]{5}-[A-Z2-9]{5}$/);

  use('b');
  box.set(ME, JSON.stringify({ id: me.id, name: 'Romain' }));
  await P.refresh();
  await P.meChanged();
  assert.equal(P.ownership().state, 'other');
  assert.deepEqual((({ status, error }) => [status, error])(await P.patch(me.id, { name: 'Pirate' })), [403, 'key']);
  assert.deepEqual(await P.claimProfile(me.id, 'AAAAA-AAAAA'), { ok: false, status: 403, error: 'code' });
  assert.equal((await P.claimProfile(me.id, code)).ok, true);
  assert.deepEqual(P.ownership(), { state: 'mine', devices: 2 });
  assert.equal((await P.patch(me.id, { name: 'Romain II' })).ok, true);

  use('a');
  assert.equal((await P.keepOnlyMe(me.id)).ok, true);
  assert.deepEqual(P.ownership(), { state: 'mine', devices: 1 });

  use('b');
  assert.equal((await P.patch(me.id, { name: 'Pirate' })).status, 403);
  assert.equal(P.ownership().state, 'other', 'cet appareil l’apprend au premier refus');
  assert.equal((await P.claimProfile(me.id, code)).error, 'code', 'l’ancien code est tombé aussi');

  use('a');
  await P.refresh();
  assert.equal((await P.remove(me.id)).ok, true);
  assert.equal((await P.restore(me.id)).ok, true);
  assert.equal(P.get(me.id).name, 'Romain II');
});

test('table : une réponse perdue, puis la suite ; rien n’est rejoué deux fois', async () => {
  const table = s.table('ABCDE');
  const socks = [];
  globalThis.WebSocket = class {
    static OPEN = 1;
    constructor(url) {
      this.readyState = 1;
      this.deaf = false;
      this.jobs = worker.fetch(new Request(url.replace(/^ws/, 'http'), { headers: { upgrade: 'websocket' } }), s.env).then((r) => {
        this.server = r.webSocket;
        const send = this.server.send.bind(this.server);
        this.server.send = (d) => (send(d), this.deliver(d));
        for (const m of this.server.sent.slice()) this.deliver(JSON.stringify(m));
      });
      socks.push(this);
    }
    deliver(d) {
      if (!this.deaf && this.readyState === 1) queueMicrotask(() => this.readyState === 1 && this.onmessage?.({ data: d }));
    }
    send(d) {
      this.jobs = this.jobs.then(() => table.webSocketMessage(this.server, d));
    }
    close() {
      this.readyState = 3;
    }
  };
  const settle = async () => {
    for (let i = 0; i < 12; i++) {
      await Promise.all(socks.map((w) => w.jobs));
      await new Promise((r) => setTimeout(r, 2));
    }
  };
  const { Live } = await import('../js/live.js');
  let shown = null;
  const infos = [];
  const live = new Live({ onState: (m, i) => ((shown = m.game), infos.push(i)), onChange() {} });
  const g0 = G.newGame({ names: ['Romain', 'Mathurin'], starter: 0, target: 2000, virtual: true });
  live.open('ABCDE', g0);
  await settle();
  const rev0 = live.rev;
  assert.equal(live.queue.length, 0);
  const g1 = G.rollDice(g0);
  assert.notEqual(g1, g0);
  const g2 = G.farkle(g1);
  assert.notEqual(g2, g1);
  socks[0].deaf = true;
  live.send({ type: 'act', game: g1 });
  live.send({ type: 'act', game: g2 });
  await settle();
  socks[0].close();
  socks[0].onclose({ code: 1006 });
  await new Promise((r) => setTimeout(r, 1300));
  await settle();
  assert.equal(live.queue.length, 0);
  assert.equal(live.rev, rev0 + 2);
  assert.equal(shown.current, g2.current);
  assert.equal(infos.filter((i) => i.dropped).length, 0);
  live.send({ type: 'undo', then: g1 });
  await settle();
  assert.deepEqual(shown.turn.roll, JSON.parse(JSON.stringify(g1.turn.roll)));
  // au-delà de l'ouverture : la table n'a plus rien à dépiler, l'appareil donne l'état d'avant, deux fois de suite
  live.send({ type: 'undo', then: g0 });
  await settle();
  const round = (n) => ({ ...g0, round: n });
  for (const n of [3, 2]) {
    live.send({ type: 'undo', then: round(n) });
    await settle();
    assert.equal(shown.round, n);
  }
  assert.equal(live.queue.length, 0);
  live.leave();
});

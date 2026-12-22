// Provocations aux tables (js/live.js, classe Live) : envoi, délai, réception, « Faire taire » par joueur, remise à
// zéro au changement de table. Faux WebSocket, horloge simulée (node:test mock.timers), pas de stockage (store.js
// tolère l'absence de localStorage).
import { test, mock, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { T, TAUNTS } from '../js/online/proto.js';

/* ---------- Bancs d'essai : navigateur minimal ---------- */

const sockets = [];
class FakeWS {
  static OPEN = 1;
  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.sent = [];
    sockets.push(this);
  }
  send(d) {
    this.sent.push(JSON.parse(d));
  }
  close() {
    this.readyState = 3;
  }
  /** Message du serveur. */
  push(msg) {
    this.onmessage?.({ data: JSON.stringify(msg) });
  }
}

const saved = {};
for (const k of ['WebSocket', 'document', 'location', 'addEventListener']) saved[k] = Object.getOwnPropertyDescriptor(globalThis, k);
Object.defineProperty(globalThis, 'WebSocket', { value: FakeWS, configurable: true, writable: true });
Object.defineProperty(globalThis, 'document', { value: { addEventListener() {}, visibilityState: 'visible' }, configurable: true, writable: true });
Object.defineProperty(globalThis, 'location', { value: { protocol: 'http:', host: 'example.test', href: 'http://example.test/' }, configurable: true, writable: true });
Object.defineProperty(globalThis, 'addEventListener', { value: () => {}, configurable: true, writable: true });

const { Live } = await import('../js/live.js');

beforeEach(() => {
  sockets.length = 0;
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1_000_000 });
});
afterEach(() => mock.timers.reset());

/** Une Live branchée sur la table CODE1, état reçu (prête), seat choisi (ou pas). */
function seated(seat, code = 'ABCDE') {
  const calls = { change: 0, taunts: [], states: 0 };
  const live = new Live({
    onState: () => calls.states++,
    onChange: () => calls.change++,
    onTaunt: (t) => calls.taunts.push({ ...t }),
  });
  live.join(code);
  const ws = sockets.at(-1);
  ws.push({ type: 'state', rev: 3, game: null, canUndo: false, peers: 3, seats: [] });
  if (seat !== undefined) live.setSeat(seat);
  return { live, ws, calls };
}
const taunts = (ws) => ws.sent.filter((m) => m.type === 'taunt');

/* ---------- Envoi et délai ---------- */

test('un joueur choisi : la provocation part, puis attend T.taunt', () => {
  const { live, ws, calls } = seated('Romain');
  assert.equal(live.canTaunt(), true);
  assert.equal(live.tauntReadyAt, 0);
  const before = calls.change;
  assert.equal(live.taunt('poule'), true);
  assert.deepEqual(taunts(ws), [{ type: 'taunt', id: 'poule' }]);
  assert.equal(live.tauntReadyAt, Date.now() + T.taunt);
  assert.ok(calls.change > before, 'onChange à l’envoi (bouton grisé)');
  // trop tôt : rien ne part
  assert.equal(live.canTaunt(), false);
  assert.equal(live.taunt('rire'), false);
  mock.timers.tick(T.taunt - 1);
  assert.equal(live.taunt('rire'), false);
  assert.equal(taunts(ws).length, 1);
  const mid = calls.change;
  mock.timers.tick(1);
  assert.ok(calls.change > mid, 'onChange à la fin du délai (bouton rendu)');
  assert.equal(live.canTaunt(), true);
  assert.equal(live.taunt('rire'), true);
  assert.deepEqual(taunts(ws).map((m) => m.id), ['poule', 'rire']);
  // jamais de rev ni de by : ce n'est pas un coup
  assert.ok(taunts(ws).every((m) => !('rev' in m) && Object.keys(m).length === 2));
  assert.equal(live.queue.length, 0);
});

test('rien sans joueur choisi, avec « * », avec un id inconnu, avant d’être prêt ou hors connexion', () => {
  const none = seated(undefined);
  assert.equal(none.live.seat, null);
  assert.equal(none.live.canTaunt(), false);
  assert.equal(none.live.taunt('poule'), false);
  assert.equal(taunts(none.ws).length, 0);

  const many = seated('*');
  assert.equal(many.live.canTaunt(), false);
  assert.equal(many.live.taunt('poule'), false);
  assert.equal(taunts(many.ws).length, 0);

  const me = seated('Romain');
  assert.equal(me.live.taunt('inconnu'), false);
  assert.equal(me.live.taunt(''), false);
  assert.equal(taunts(me.ws).length, 0);
  assert.equal(me.live.canTaunt(), true, 'un id refusé ne lance pas le délai');

  // table pas encore prête (aucun état reçu)
  const live = new Live({ onState() {}, onChange() {} });
  live.join('FGHJK');
  live.setSeat('Romain');
  assert.equal(live.canTaunt(), false);
  assert.equal(live.taunt('poule'), false);
  assert.equal(taunts(sockets.at(-1)).length, 0);

  // connexion perdue
  me.ws.readyState = 3;
  assert.equal(me.live.canTaunt(), false);
  assert.equal(me.live.taunt('poule'), false);

  // plus de table
  const gone = seated('Romain');
  gone.live.leave();
  assert.equal(gone.live.canTaunt(), false);
  assert.equal(gone.live.taunt('poule'), false);
});

/* ---------- Réception ---------- */

test('réception : taunted { name, id, by, at, n } et rappel onTaunt, sans toucher à la partie', () => {
  const { live, ws, calls } = seated('Romain');
  const rev = live.rev;
  ws.push({ type: 'taunt', name: 'Mathurin', id: 'rire', by: 'autre' });
  assert.deepEqual(live.taunted, { name: 'Mathurin', id: 'rire', by: 'autre', at: Date.now(), n: 1 });
  assert.equal(calls.taunts.length, 1);
  assert.equal(calls.states, 1, 'onState seulement pour l’état initial');
  assert.equal(live.rev, rev);
  // la sienne aussi (le serveur la renvoie à l'émetteur)
  ws.push({ type: 'taunt', name: 'Romain', id: 'salut', by: live.clientId });
  assert.equal(live.taunted.n, 2);
  assert.equal(live.taunted.name, 'Romain');
  // ignorées : id inconnu, nom vide ou '*'
  ws.push({ type: 'taunt', name: 'Mathurin', id: 'inconnu', by: 'autre' });
  ws.push({ type: 'taunt', name: '*', id: 'rire', by: 'autre' });
  ws.push({ type: 'taunt', name: '', id: 'rire', by: 'autre' });
  ws.push({ type: 'taunt', id: 'rire', by: 'autre' });
  assert.equal(calls.taunts.length, 2);
  assert.equal(live.taunted.n, 2);
  assert.ok(TAUNTS.includes(live.taunted.id));
});

test('« Faire taire » par joueur : ses provocations ignorées, les autres et les siennes passent', () => {
  const { live, ws, calls } = seated('Romain');
  const c0 = calls.change;
  assert.equal(live.setMute('Mathurin', true), true);
  assert.ok(calls.change > c0, 'onChange (feuille et bouton à jour)');
  assert.equal(live.setMute('Mathurin', true), false, 'déjà muet : rien ne change');
  assert.equal(live.setMute('', true), false);
  assert.deepEqual([...live.muted], ['Mathurin']);
  ws.push({ type: 'taunt', name: 'Mathurin', id: 'rire', by: 'b' });
  assert.equal(calls.taunts.length, 0);
  assert.equal(live.taunted, null);
  ws.push({ type: 'taunt', name: 'Gaspard', id: 'poule', by: 'c' });
  assert.equal(calls.taunts.length, 1);
  assert.equal(live.taunted.name, 'Gaspard');
  // ses propres bulles restent visibles, même sous un nom mis en sourdine
  live.setMute('Romain', true);
  ws.push({ type: 'taunt', name: 'Romain', id: 'salut', by: live.clientId });
  assert.equal(calls.taunts.length, 2);
  assert.equal(live.taunted.name, 'Romain');
  // rendre la parole
  assert.equal(live.setMute('Mathurin', false), true);
  ws.push({ type: 'taunt', name: 'Mathurin', id: 'rire', by: 'b' });
  assert.equal(calls.taunts.length, 3);
  assert.equal(live.taunted.name, 'Mathurin');
});

test('changement de table (join, leave) : sourdines, dernière reçue et délai oubliés', () => {
  const { live, ws } = seated('Romain');
  live.setMute('Mathurin', true);
  assert.equal(live.taunt('poule'), true);
  ws.push({ type: 'taunt', name: 'Romain', id: 'poule', by: live.clientId });
  assert.ok(live.taunted);
  assert.ok(live.tauntReadyAt > Date.now());

  live.join('FGHJK');
  assert.equal(live.muted.size, 0);
  assert.equal(live.taunted, null);
  assert.equal(live.tauntReadyAt, 0);
  const ws2 = sockets.at(-1);
  assert.notEqual(ws2, ws);
  ws2.push({ type: 'state', rev: 0, game: null, peers: 2, seats: [] });
  live.setSeat('Romain');
  assert.equal(live.canTaunt(), true, 'nouvelle table : pas de délai hérité');
  live.setMute('Gaspard', true);
  assert.equal(live.taunt('rire'), true);

  live.leave();
  assert.equal(live.muted.size, 0);
  assert.equal(live.taunted, null);
  assert.equal(live.tauntReadyAt, 0);
  // le minuteur de fin de délai a été coupé : pas d'onChange fantôme
  let changes = 0;
  live.onChange = () => changes++;
  mock.timers.tick(T.taunt + 10);
  assert.equal(changes, 0);
});

test('sans rappel onTaunt (ancien branchement) : la réception reste sans effet de bord', () => {
  const live = new Live({ onState() {}, onChange() {} });
  live.join('ABCDE');
  const ws = sockets.at(-1);
  ws.push({ type: 'state', rev: 1, game: null, peers: 1, seats: [] });
  assert.doesNotThrow(() => ws.push({ type: 'taunt', name: 'Mathurin', id: 'rire', by: 'b' }));
  assert.equal(live.taunted.name, 'Mathurin');
});

test.after(() => {
  for (const [k, d] of Object.entries(saved)) {
    if (d) Object.defineProperty(globalThis, k, d);
    else delete globalThis[k];
  }
});

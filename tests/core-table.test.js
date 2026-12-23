// js/core.js : partie locale et table partagée, partie illisible, nombres sûrs pour le HTML.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';

const mem = new Map();
const toasts = [];
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.location ??= { search: '', protocol: 'http:', host: 'test', hostname: 'test', href: 'http://test/', origin: 'http://test' };
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
globalThis.document ??= {
  addEventListener() {},
  removeEventListener() {},
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  visibilityState: 'hidden',
  documentElement: { classList: { toggle() {}, add() {}, remove() {} }, dataset: {} },
  body: { dataset: {}, classList: { toggle() {}, add() {}, remove() {} } },
};
globalThis.fetch = async () => {
  throw new TypeError('hors ligne');
};
const every = globalThis.setInterval;
globalThis.setInterval = (...a) => {
  const t = every(...a);
  t.unref?.();
  return t;
};
const socks = [];
globalThis.WebSocket = class {
  static OPEN = 1;
  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.sent = [];
    socks.push(this);
  }
  send(d) {
    this.sent.push(JSON.parse(d));
  }
  close() {
    this.readyState = 3;
  }
  push(m) {
    this.onmessage({ data: JSON.stringify(m) });
  }
};
const C = await import('../js/core.js');
const S = await import('../js/store.js');
const { core } = C;
const game = () => G.newGame({ names: ['Romain', 'Mathurin'], starter: 0, target: 2000, virtual: true });
const acts = (ws) => ws.sent.filter((m) => ['act', 'reset', 'undo'].includes(m.type));

test('fmt, num, plural : jamais autre chose qu’un nombre', () => {
  const evil = '<img src=x onerror=alert(1)>';
  assert.equal(C.fmt(evil), '0');
  assert.equal(C.num(evil), 0);
  assert.equal(C.num(undefined), 0);
  assert.equal(C.fmt(1500).replace(/\s/g, ' '), '1 500');
  assert.ok(!C.plural(evil, 'tour').includes('<'));
  assert.ok(!C.signed(evil).includes('<'));
});

test('table rejointe : rien ne bouge avant le premier état, puis la partie d’ici est celle de la table', () => {
  C.restore({ game: game(), history: [] });
  const mine = C.getGame();
  core.live.join('ABCDE');
  const ws = socks.at(-1);
  assert.equal(C.act(G.rollDice), false);
  assert.equal(C.getGame(), mine);
  assert.equal(core.canUndo(), false);
  assert.equal(acts(ws).length, 0);
  const theirs = game();
  ws.push({ type: 'state', rev: 5, game: theirs, canUndo: false, peers: 2, seats: [] });
  assert.equal(C.getGame().id, theirs.id);
  assert.equal(acts(ws).length, 0);
});

test('état illisible reçu : la table est quittée, la partie affichée reste', () => {
  const before = C.getGame();
  socks.at(-1).push({ type: 'state', rev: 6, game: { v: 1 }, canUndo: false, peers: 2, seats: [] });
  assert.equal(core.live.active, false);
  assert.equal(C.getGame(), before);
});

test('partie qui ne s’affiche pas : mise de côté, l’app repart de l’accueil', () => {
  S.saveGame(game(), []);
  C.shelveGame();
  assert.equal(C.getGame(), null);
  assert.equal(S.loadGame(), null);
  assert.ok(mem.get('des-de-taverne.partie-ecartee.v1'));
});

test('table effacée du serveur : la partie d’ici reste, à l’écran et sur l’appareil, avec ses annulations', () => {
  C.restore({ game: game(), history: [] });
  C.openTable();
  const ws = socks.at(-1);
  const first = acts(ws).length;
  ws.push({ type: 'state', rev: 0, game: null, canUndo: false, peers: 1, seats: [] });
  const reset = acts(ws).at(-1);
  assert.ok(acts(ws).length > first);
  ws.push({ type: 'state', rev: 1, game: reset.game, canUndo: false, peers: 1, seats: [], ack: { by: reset.by, id: reset.id }, by: reset.by, op: 'reset' });
  assert.equal(C.act(G.rollDice), true);
  const mine = C.getGame();
  ws.onclose({ code: 1006 });
  core.live.reconnectNow();
  socks.at(-1).push({ type: 'state', rev: 0, game: null, canUndo: false, peers: 1, seats: [], ack: null });
  assert.equal(core.live.active, false);
  assert.equal(C.getGame(), mine);
  assert.equal(S.loadGame().game.id, mine.id);
  assert.equal(core.canUndo(), true);
});

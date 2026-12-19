import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pair, nextAlarm, windowFor, openAt, compatible } from '../js/online/pairing.js';
import { PAIR } from '../js/online/proto.js';

const p = (pid, trophies, since = 0) => ({ pid, trophies, since });

test('fenêtre : 100, puis +50 toutes les 5 s, illimitée à 30 s', () => {
  assert.equal(windowFor(0), 100);
  assert.equal(windowFor(4999), 100);
  assert.equal(windowFor(5000), 150);
  assert.equal(windowFor(10_000), 200);
  assert.equal(windowFor(29_999), 100 + 50 * 5);
  assert.equal(windowFor(30_000), Infinity);
  assert.equal(windowFor(-5), 100);
});

test('écart 80 : apparié tout de suite', () => {
  assert.deepEqual(pair([p('a', 300), p('b', 380)], 0), [[0, 1]]);
});

test('écart 180 : apparié à 10 s, pas avant', () => {
  const q = [p('a', 300), p('b', 480)];
  assert.deepEqual(pair(q, 9_999), []);
  assert.deepEqual(pair(q, 10_000), [[0, 1]]);
  assert.equal(nextAlarm(q, 0), 10_000, 'prochaine alarme exacte');
});

test('tout écart à 30 s', () => {
  const q = [p('a', 0), p('b', 5000)];
  assert.deepEqual(pair(q, 29_999), []);
  assert.deepEqual(pair(q, 30_000), [[0, 1]]);
  assert.equal(nextAlarm(q, 1000), 30_000);
});

test('l\'attente qui compte est celle du plus ancien des deux', () => {
  const q = [p('a', 300, 0), p('b', 450, 9_000)];
  // à 10 s, a attend depuis 10 s (fenêtre 200), b depuis 1 s : appariés
  assert.deepEqual(pair(q, 10_000), [[0, 1]]);
  assert.equal(compatible(q[0], q[1], 5_000), true);
  assert.equal(compatible(q[0], q[1], 4_999), false);
});

test('trois joueurs : le plus ancien servi d\'abord, avec le plus proche en trophées', () => {
  const q = [p('new', 410, 3_000), p('old', 400, 0), p('mid', 330, 1_000)];
  assert.deepEqual(pair(q, 3_000), [[1, 0]]);
  // seul le candidat dans la fenêtre est pris (far : écart 200, hors fenêtre à 2 s)
  const q2 = [p('old', 400, 0), p('far', 600, 1_000), p('near', 470, 2_000)];
  assert.deepEqual(pair(q2, 2_000), [[0, 2]]);
});

test('à égalité d\'écart, le candidat le plus ancien', () => {
  const q = [p('a', 400, 0), p('b', 450, 2_000), p('c', 350, 1_000)];
  assert.deepEqual(pair(q, 2_000), [[0, 2]]);
});

test('plusieurs paires en même temps, chacun une seule fois', () => {
  const q = [p('a', 300, 0), p('b', 310, 1), p('c', 900, 2), p('d', 905, 3), p('e', 2000, 4)];
  const out = pair(q, 10);
  assert.deepEqual(out, [[0, 1], [2, 3]]);
  const used = out.flat();
  assert.equal(new Set(used).size, used.length);
});

test('même pid jamais apparié avec lui-même', () => {
  const q = [p('a', 300, 0), p('a', 300, 10)];
  assert.deepEqual(pair(q, 60_000), []);
  assert.equal(nextAlarm(q, 0), null);
  assert.equal(openAt(q[0], q[1]), null);
});

test('prochaine alarme : aucune sous deux joueurs, la première ouverture sinon', () => {
  assert.equal(nextAlarm([], 0), null);
  assert.equal(nextAlarm([p('a', 300)], 0), null);
  // écarts 260 (ouverture à 20 s) et 160 (10 s depuis le plus ancien, b, entré à 2 s)
  const q = [p('a', 300, 0), p('b', 560, 2_000), p('c', 720, 3_000)];
  assert.equal(nextAlarm(q, 3_000), 2_000 + 10_000);
  // déjà possible : maintenant
  assert.equal(nextAlarm([p('a', 300, 0), p('b', 350, 0)], 777), 777);
});

test('réglages réduits (essais sous wrangler dev)', () => {
  const cfg = { ...PAIR, every: 500, open: 3_000 };
  const q = [p('a', 300), p('b', 480)];
  assert.deepEqual(pair(q, 999, cfg), []);
  assert.deepEqual(pair(q, 1_000, cfg), [[0, 1]]);
  assert.equal(nextAlarm(q, 0, cfg), 1_000);
});

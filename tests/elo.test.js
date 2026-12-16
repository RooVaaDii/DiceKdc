import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rate, expected, nameKey, cleanProfileName, ranks, K, START } from '../js/elo.js';

const byId = (out) => Object.fromEntries(out.map((d) => [d.id, d]));

test('constantes : K = 32, départ 300', () => {
  assert.equal(K, 32);
  assert.equal(START, 300);
});

test('deux joueurs à égalité de trophées : ±16', () => {
  const o = byId(rate([{ id: 'a', rating: 300, score: 2000 }, { id: 'b', rating: 300, score: 1500 }]));
  assert.deepEqual(o.a, { id: 'a', before: 300, after: 316, delta: 16 });
  assert.deepEqual(o.b, { id: 'b', before: 300, after: 284, delta: -16 });
});

test('battre un joueur 200 au-dessus : +24 ; perdre contre 200 en dessous : −24', () => {
  const o = byId(rate([{ id: 'low', rating: 400, score: 2000 }, { id: 'high', rating: 600, score: 100 }]));
  assert.equal(o.low.delta, 24);
  assert.equal(o.high.delta, -24);
});

test('égalité de score : 0.5 chacun, rien ne bouge entre égaux', () => {
  const o = byId(rate([{ id: 'a', rating: 300, score: 1000 }, { id: 'b', rating: 300, score: 1000 }]));
  assert.equal(o.a.delta, 0);
  assert.equal(o.b.delta, 0);
  assert.ok(!Object.is(o.a.delta, -0));
});

test('moyenne par paires : ±16 entre égaux quel que soit le nombre de joueurs', () => {
  const o = byId(
    rate([
      { id: 1, rating: 300, score: 3000 },
      { id: 2, rating: 300, score: 2000 },
      { id: 3, rating: 300, score: 1000 },
      { id: 4, rating: 300, score: 0 },
    ]),
  );
  assert.equal(o[1].delta, 16);
  assert.equal(o[4].delta, -16);
  // 2e : (1 − 0.5)·2 + (0 − 0.5) = 0.5 → 32 × 0.5 / 3 = 5.33 → 5
  assert.equal(o[2].delta, 5);
  assert.equal(o[3].delta, -5);
});

test('moins de 2 joueurs notés : aucun changement', () => {
  assert.deepEqual(rate([{ id: 'a', rating: 512, score: 9000 }]), [{ id: 'a', before: 512, after: 512, delta: 0 }]);
  assert.deepEqual(rate([]), []);
});

test('plancher à 0 : le delta affiché est le changement réel', () => {
  const o = byId(rate([{ id: 'a', rating: 5, score: 0 }, { id: 'b', rating: 5, score: 100 }]));
  assert.equal(o.a.after, 0);
  assert.equal(o.a.delta, -5);
  assert.equal(o.b.after, 21);
});

test('rating absent : départ 300', () => {
  const o = byId(rate([{ id: 'a', score: 10 }, { id: 'b', score: 0 }]));
  assert.equal(o.a.before, 300);
  assert.equal(o.a.after, 316);
});

test('somme nulle entre deux joueurs, et symétrie de l’arrondi', () => {
  for (const [ra, rb] of [[300, 300], [300, 345], [1000, 250], [0, 37]]) {
    const o = byId(rate([{ id: 'a', rating: ra + 400, score: 1 }, { id: 'b', rating: rb + 400, score: 0 }]));
    assert.equal(o.a.delta + o.b.delta, 0, `${ra}/${rb}`);
  }
});

test('expected est complémentaire', () => {
  assert.equal(expected(300, 300), 0.5);
  assert.ok(Math.abs(expected(500, 300) + expected(300, 500) - 1) < 1e-12);
});

test('rangs partagés', () => {
  assert.deepEqual(ranks([100, 300, 300, 0]), [3, 1, 1, 4]);
});

test('nameKey : sans accents, sans casse, espaces resserrés', () => {
  assert.equal(nameKey('  Hélène   de  Troie '), 'helene de troie');
  assert.equal(nameKey('GAUVAIN'), nameKey('gauvain'));
  assert.equal(nameKey('Ysolde'), nameKey('Ÿsolde'));
  assert.equal(nameKey(''), '');
  assert.equal(cleanProfileName('  a   b  '), 'a b');
  assert.equal(cleanProfileName('x'.repeat(30)).length, 18);
});

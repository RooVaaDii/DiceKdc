import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rate, expected, nameKey, cleanProfileName, ranks, xpBonus, K, START, XP_GAMES, NAME_MAX, PSEUDO_MAX } from '../js/elo.js';

const byId = (out) => Object.fromEntries(out.map((d) => [d.id, d]));

test('constantes : K = 32, départ 300', () => {
  assert.equal(K, 32);
  assert.equal(START, 300);
});

test('pseudo : saisie à 14 caractères, noms acceptés jusqu’à 18 (anciens pseudos gardés)', () => {
  assert.equal(PSEUDO_MAX, 14);
  assert.equal(NAME_MAX, 18);
  assert.equal(cleanProfileName('x'.repeat(18)).length, NAME_MAX); // un pseudo existant de 18 caractères reste entier
});

test('deux joueurs à égalité de trophées : ±16', () => {
  const o = byId(rate([{ id: 'a', rating: 300, score: 2000 }, { id: 'b', rating: 300, score: 1500 }]));
  assert.deepEqual(o.a, { id: 'a', before: 300, after: 316, delta: 16, xp: 0 });
  assert.deepEqual(o.b, { id: 'b', before: 300, after: 284, delta: -16, xp: 0 });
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
  assert.deepEqual(rate([{ id: 'a', rating: 512, score: 9000 }]), [{ id: 'a', before: 512, after: 512, delta: 0, xp: 0 }]);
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

test('expérience : +10 à la première partie, décroissant, 0 dès la 50e ; ≈ +280 au total', () => {
  assert.equal(xpBonus(0), 10);
  assert.equal(xpBonus(25), 5);
  assert.equal(xpBonus(49), 1);
  assert.equal(xpBonus(XP_GAMES), 0);
  assert.equal(xpBonus(500), 0);
  assert.equal(xpBonus(undefined), 0);
  let total = 0;
  for (let g = 0; g < 200; g++) total += xpBonus(g);
  assert.ok(total > 250 && total < 300, `total ${total}`);
});

test('avec games : expérience ajoutée, placement K × 1,5 sur les 10 premières parties', () => {
  // deux débutants égaux : ±24 (placement) puis +10 d'expérience chacun
  const o = byId(rate([{ id: 'a', rating: 300, score: 2, games: 0 }, { id: 'b', rating: 300, score: 1, games: 0 }]));
  assert.deepEqual(o.a, { id: 'a', before: 300, after: 334, delta: 34, xp: 10 });
  assert.deepEqual(o.b, { id: 'b', before: 300, after: 286, delta: -14, xp: 10 });
  // deux habitués (60 parties) : Elo pur
  const h = byId(rate([{ id: 'a', rating: 500, score: 2, games: 60 }, { id: 'b', rating: 500, score: 1, games: 60 }]));
  assert.equal(h.a.delta, 16);
  assert.equal(h.b.delta, -16);
});

test('un joueur régulier (41 % de victoires à 3 joueurs, 34 parties) dépasse nettement un nouveau', () => {
  let r = { me: 300, x: 300, y: 300 };
  let g = 0;
  for (let i = 0; i < 34; i++) {
    const win = i % 5 < 2; // 2 victoires sur 5
    const out = byId(rate([
      { id: 'me', rating: r.me, score: win ? 3 : 1, games: g },
      { id: 'x', rating: r.x, score: 2, games: g },
      { id: 'y', rating: r.y, score: win ? 1 : 3, games: g },
    ]));
    r = { me: out.me.after, x: out.x.after, y: out.y.after };
    g++;
  }
  assert.ok(r.me > START + 150, `trophées ${r.me}`);
});

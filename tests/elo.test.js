import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rate, rateDuel, duelK, expected, nameKey, cleanProfileName, ranks, START, DUEL_START, EARLY, NAME_MAX, PSEUDO_MAX } from '../js/elo.js';

const byId = (out) => Object.fromEntries(out.map((d) => [d.id, d]));

test('pseudo : saisie à 14 caractères, noms acceptés jusqu’à 18 (anciens pseudos gardés)', () => {
  assert.equal(PSEUDO_MAX, 14);
  assert.equal(NAME_MAX, 18);
  assert.equal(cleanProfileName('x'.repeat(18)).length, NAME_MAX); // un pseudo existant de 18 caractères reste entier
});

test('à table, entre égaux : +20 ; la défaite coûte peu en bas, autant à 1 000, plus au-dessus', () => {
  const at = (r) => rate([{ id: 'a', rating: r, score: 2000 }, { id: 'b', rating: r, score: 1500 }]).map((d) => d.delta);
  assert.deepEqual(at(300), [20, -6]);
  assert.deepEqual(at(600), [20, -12]);
  assert.deepEqual(at(1000), [20, -20]);
  assert.deepEqual(at(1500), [20, -30]);
  assert.deepEqual(at(3000), [20, -30]);
});

test('à table, contre un débutant : au moins +14, et une défaite reste bornée', () => {
  for (const r of [600, 900, 1500, 3000]) {
    const [w] = rate([{ id: 'a', rating: r, score: 2 }, { id: 'b', rating: 300, score: 1 }]);
    const [l] = rate([{ id: 'a', rating: r, score: 1 }, { id: 'b', rating: 300, score: 2 }]);
    assert.ok(w.delta >= 14 && w.delta < 20, `${r} : ${w.delta}`);
    assert.ok(l.delta < 0 && l.delta >= -39, `${r} : ${l.delta}`);
  }
  // battre plus fort que soi rapporte plus
  assert.equal(rate([{ id: 'a', rating: 600, score: 2 }, { id: 'b', rating: 900, score: 1 }])[0].delta, 26);
});

test('à table, à plusieurs : moyenne des duels, +4 au vainqueur par joueur au-delà de deux (12 au plus)', () => {
  const four = (scores) => rate(scores.map((score, id) => ({ id, rating: 1000, score }))).map((d) => d.delta);
  assert.deepEqual(four([3000, 2000, 1000, 0]), [28, 7, -7, -20]);
  assert.deepEqual(four([3000, 3000, 1000, 0]).slice(0, 2), [13, 13], 'à égalité : pas de bonus');
  assert.equal(rate(Array.from({ length: 9 }, (_, i) => ({ id: i, rating: 1000, score: 9 - i })))[0].delta, 32);
});

test('premières parties : gains × 1,5, défaites inchangées', () => {
  const [a, b] = rate([{ id: 'a', rating: 300, score: 2, games: 0 }, { id: 'b', rating: 300, score: 1, games: 0 }]);
  assert.deepEqual([a.delta, b.delta], [30, -6]);
  assert.equal(rate([{ id: 'a', rating: 300, score: 2, games: EARLY }, { id: 'b', rating: 300, score: 1 }])[0].delta, 20);
});

test('égalité de score entre égaux : rien ne bouge à 1 000 ; pas de -0', () => {
  for (const f of [rate, rateDuel]) {
    const o = f([{ id: 'a', rating: 1000, score: 1000 }, { id: 'b', rating: 1000, score: 1000 }]);
    assert.ok(o.every((d) => Object.is(d.delta, 0)));
  }
});

test('moins de 2 joueurs notés : aucun changement', () => {
  assert.deepEqual(rate([{ id: 'a', rating: 512, score: 9000 }]), [{ id: 'a', before: 512, after: 512, delta: 0 }]);
  assert.deepEqual(rate([]), []);
  assert.deepEqual(rateDuel([{ id: 'a', rating: 512, score: 9000 }]), [{ id: 'a', before: 512, after: 512, delta: 0 }]);
});

test('plancher à 0 : le delta affiché est le changement réel ; rating absent : départ', () => {
  const o = byId(rate([{ id: 'a', rating: 5, score: 0 }, { id: 'b', rating: 5, score: 100 }]));
  assert.deepEqual([o.a.after, o.a.delta], [0, -5]);
  assert.equal(rate([{ id: 'a', score: 10 }, { id: 'b', score: 0 }])[0].before, START);
  assert.equal(rateDuel([{ id: 'a', score: 10 }, { id: 'b', score: 0 }])[0].before, DUEL_START);
});

test('en ligne : somme nulle entre habitués, K qui baisse avec les duels joués', () => {
  assert.deepEqual([duelK(0), duelK(10), duelK(30), duelK(undefined)], [64, 40, 28, 64]);
  for (const [ra, rb] of [[1000, 1000], [1200, 1000], [900, 1450]]) {
    const o = rateDuel([{ id: 'a', rating: ra, score: 1, games: 50 }, { id: 'b', rating: rb, score: 0, games: 50 }]);
    assert.equal(o[0].delta + o[1].delta, 0, `${ra}/${rb}`);
  }
  assert.equal(rateDuel([{ id: 'a', rating: 1000, score: 1, games: 50 }, { id: 'b', rating: 1000, score: 0, games: 50 }])[0].delta, 14);
});

test('expected est complémentaire ; 300 points d’écart : 67 %', () => {
  assert.equal(expected(300, 300), 0.5);
  assert.ok(Math.abs(expected(500, 300) + expected(300, 500) - 1) < 1e-12);
  assert.ok(Math.abs(expected(600, 300) - 0.666) < 0.001);
});

test('un groupe d’amis qui se retrouve et accueille des débutants dépasse le plafond d’avant (600)', () => {
  // le meilleur gagne 6 duels sur 10 contre ses amis, 7 sur 10 contre les débutants (tirage fixe)
  let me = 300;
  let friend = 300;
  for (let g = 0; g < 200; g++) {
    const rookie = g % 3 === 0;
    const win = rookie ? g % 10 < 7 : g % 5 < 3;
    const [a, b] = rate([{ id: 'me', rating: me, score: win ? 2 : 1, games: g }, { id: 'x', rating: rookie ? 300 : friend, score: win ? 1 : 2, games: rookie ? 0 : g }]);
    me = a.after;
    if (!rookie) friend = b.after;
  }
  assert.ok(me > 800, `moi ${me}`);
  assert.ok(friend > 600, `ami ${friend}`);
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

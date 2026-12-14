import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreDice, ofAKindPoints, hasScoringDie } from '../js/rules.js';

const pts = (d) => scoreDice(d).points;
const valid = (d) => scoreDice(d).valid;

test('dés seuls : 1 = 100, 5 = 50', () => {
  assert.equal(pts([1]), 100);
  assert.equal(pts([5]), 50);
  assert.equal(pts([1, 1]), 200);
  assert.equal(pts([1, 5]), 150);
  assert.equal(pts([5, 5]), 100);
});

test('trois identiques', () => {
  assert.equal(pts([1, 1, 1]), 1000);
  assert.equal(pts([2, 2, 2]), 200);
  assert.equal(pts([3, 3, 3]), 300);
  assert.equal(pts([4, 4, 4]), 400);
  assert.equal(pts([5, 5, 5]), 500);
  assert.equal(pts([6, 6, 6]), 600);
});

test('chaque dé identique en plus double le total', () => {
  assert.equal(pts([2, 2, 2, 2]), 400);
  assert.equal(pts([2, 2, 2, 2, 2]), 800);
  assert.equal(pts([2, 2, 2, 2, 2, 2]), 1600);
  assert.equal(pts([1, 1, 1, 1]), 2000);
  assert.equal(pts([1, 1, 1, 1, 1]), 4000);
  assert.equal(pts([1, 1, 1, 1, 1, 1]), 8000);
  assert.equal(pts([5, 5, 5, 5]), 1000);
  assert.equal(pts([6, 6, 6, 6, 6]), 2400);
  assert.equal(ofAKindPoints(4, 6), 3200);
});

test('suites', () => {
  assert.equal(pts([1, 2, 3, 4, 5]), 500);
  assert.equal(pts([2, 3, 4, 5, 6]), 750);
  assert.equal(pts([1, 2, 3, 4, 5, 6]), 1500);
  assert.equal(pts([6, 4, 2, 5, 3, 1]), 1500, 'ordre indifférent');
});

test('suite + dé supplémentaire', () => {
  assert.equal(pts([1, 2, 3, 4, 5, 5]), 550);
  assert.equal(pts([1, 1, 2, 3, 4, 5]), 600);
  assert.equal(pts([2, 3, 4, 5, 6, 5]), 800);
  assert.equal(pts([2, 3, 4, 5, 6, 1]), 1500, '1-6 vaut plus que 2-6 + 1');
  assert.equal(valid([1, 2, 3, 4, 5, 2]), false);
});

test('combinaisons multiples dans un même lancer', () => {
  assert.equal(pts([2, 2, 2, 3, 3, 3]), 500);
  assert.equal(pts([1, 1, 1, 5, 5, 5]), 1500);
  assert.equal(pts([4, 4, 4, 1, 5]), 550);
  assert.equal(pts([1, 1, 1, 1, 5]), 2050);
  assert.equal(pts([5, 5, 5, 5, 1, 1]), 1200);
});

test('la meilleure lecture est retenue', () => {
  // quatre 1 : carré (2000) plutôt que brelan + un 1 (1100)
  assert.equal(pts([1, 1, 1, 1]), 2000);
  // 1,1,1,2,3,4,5 impossible (7 dés) — 1,2,3,4,5 + 1 + 1 n'existe pas ; vérif sur 6 dés
  assert.equal(pts([1, 1, 2, 3, 4, 5]), 600);
});

test('dés qui ne marquent pas', () => {
  const r = scoreDice([1, 2]);
  assert.equal(r.valid, false);
  assert.deepEqual(r.dead, [2]);
  assert.equal(r.points, 100);
  assert.equal(valid([2, 2]), false);
  assert.equal(valid([3, 4, 6]), false);
  assert.equal(valid([]), false, 'il faut garder au moins un dé');
  assert.deepEqual(scoreDice([2, 2, 2, 3]).dead, [3]);
});

test('détection d’un lancer sans points', () => {
  assert.equal(hasScoringDie([2, 3, 4, 6, 6, 2]), false);
  assert.equal(hasScoringDie([2, 3, 4, 6, 6, 5]), true);
  assert.equal(hasScoringDie([2, 2, 2, 3]), true);
});

test('libellés lisibles', () => {
  assert.deepEqual(scoreDice([1, 1, 5]).combos.map((c) => c.label).sort(), ['2 × 1', 'Un 5']);
  assert.equal(scoreDice([4, 4, 4, 4]).combos[0].label, 'Carré de 4');
  assert.equal(scoreDice([1, 2, 3, 4, 5]).combos[0].label, 'Suite 1 à 5');
});

test('valeurs invalides rejetées', () => {
  assert.throws(() => scoreDice([0]));
  assert.throws(() => scoreDice([7]));
});

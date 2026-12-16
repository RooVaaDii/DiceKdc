import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';

const start = (o = {}) => G.newGame({ names: ['Ana', 'Bert', 'Cyr'], starter: 0, target: 2000, diceCount: 6, virtual: true, rng: () => 0.42, ...o });
const withRoll = (g, faces) => {
  g = G.rollDice(g);
  g.turn.roll = faces.map((v, c) => ({ c, v }));
  return g;
};

test('trou de bite : seulement 2-2, 4-4, 6-6 au premier lancer des 6 dés', () => {
  assert.equal(G.canTdb(start()), false, 'pas encore lancé');
  assert.equal(G.canTdb(withRoll(start(), [6, 2, 4, 2, 6, 4])), true);
  assert.equal(G.canTdb(withRoll(start(), [2, 2, 4, 4, 6, 5])), false);
  assert.equal(G.canTdb(withRoll(start({ diceCount: 5 }), [2, 2, 4, 4, 6])), false);
  // après une relance : plus le premier lancer
  let g = withRoll(start(), [1, 2, 3, 3, 4, 6]);
  g = G.toggleRolled(g, 0);
  g = G.keepAndReroll(g);
  g.turn.roll = g.turn.roll.map((d, k) => ({ ...d, v: [2, 2, 4, 4, 6][k] }));
  assert.equal(G.canTdb(g), false);
});

test('trou de bite : le lanceur le dit, il rejoue', () => {
  const g0 = withRoll(start(), [2, 2, 4, 4, 6, 6]);
  const g = G.tdb(g0, 0);
  assert.equal(g.current, 0);
  assert.equal(g.players[0].score, 0);
  assert.equal(g.turn.roll.length, 6);
  assert.equal(g.turn.rolls, 0);
  assert.equal(g.last.type, 'tdb');
  assert.equal(g.last.reroll, true);
});

test('trou de bite : un autre le dit, +250 pour lui, le tour du lanceur s’arrête', () => {
  const g0 = withRoll(start(), [2, 2, 4, 4, 6, 6]);
  const g = G.tdb(g0, 2);
  assert.equal(g.players[2].score, 250);
  assert.equal(g.players[0].score, 0);
  assert.equal(g.players[0].farkles, 1);
  assert.equal(g.current, 1);
  assert.equal(g.last.points, 250);
  assert.equal(G.tdb(g0, 9), g0, 'joueur inconnu');
});

test('trou de bite : vrais dés, proposé tant que rien n’est gardé au premier lancer', () => {
  let g = start({ virtual: false });
  assert.equal(G.canTdb(g), true);
  g = G.addDie(g, 1);
  assert.equal(G.canTdb(g), false);
  const h = G.tdb(start({ virtual: false, target: 1500 }), 1);
  assert.equal(h.players[1].score, 250);
  assert.equal(h.current, 1);
});

test('trou de bite : +250 qui atteint l’objectif lance le dernier tour', () => {
  let g = withRoll(start(), [2, 2, 4, 4, 6, 6]);
  g.players[1].score = 1800;
  g = G.tdb(g, 1);
  assert.equal(g.players[1].score, 2050);
  assert.deepEqual(g.finalRound, { by: 1 });
  assert.equal(g.last.reached, true);
});

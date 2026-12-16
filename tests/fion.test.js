import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';

const start = (o = {}) => G.newGame({ names: ['Ana', 'Bert'], starter: 0, target: 2000, diceCount: 6, virtual: true, rng: () => 0.42, ...o });

/** Ana a gardé 1-1-1 (1000), il lui reste 3 dés, lancés sur `faces`. */
function threeLeft(faces, o) {
  let g = G.rollDice(start(o));
  g.turn.roll = [1, 1, 1, 3, 4, 6].map((v, c) => ({ c, v }));
  for (const c of [0, 1, 2]) g = G.toggleRolled(g, c);
  g = G.keepAndReroll(g);
  g.turn.roll = g.turn.roll.map((d, i) => ({ ...d, v: faces[i] }));
  return g;
}

test('fion : 3 dés en main, une paire', () => {
  assert.equal(G.canFion(threeLeft([3, 3, 4])), true);
  assert.equal(G.canFion(threeLeft([3, 4, 6])), false, 'pas de paire');
  assert.equal(G.canFion(threeLeft([3, 3, 3])), false, 'déjà un brelan');
  let g = G.rollDice(start());
  g.turn.roll = [3, 3, 4, 2, 6, 6].map((v, c) => ({ c, v }));
  assert.equal(G.canFion(g), false, '6 dés en main');
});

test('fion : le lanceur fait un brelan, main chaude', () => {
  const g0 = threeLeft([4, 2, 4]);
  const g = G.fion(g0, 0);
  assert.equal(g.current, 0);
  assert.equal(g.turn.points, 1000 + 400);
  assert.equal(g.turn.diceLeft, 6);
  assert.equal(g.turn.roll.length, 6);
  assert.equal(g.last.type, 'fion');
  assert.equal(g.last.face, 4);
  assert.equal(g.last.hot, true);
});

test("fion : un autre joueur le dit, le lanceur perd tout", () => {
  const g = G.fion(threeLeft([5, 5, 2]), 1);
  assert.equal(g.current, 1);
  assert.equal(g.players[0].score, 0);
  assert.equal(g.last.type, 'fion');
  assert.equal(g.last.points, 1000);
  assert.equal(g.log.at(-1).t, 'farkle');
});

test('fion : vrais dés, la face est donnée', () => {
  let g = start({ virtual: false });
  g = G.addDie(g, 1);
  g = G.addDie(g, 1);
  g = G.addDie(g, 1);
  g = G.keepAndReroll(g);
  assert.equal(G.canFion(g), true);
  assert.equal(G.fion(g, 0), g, 'face manquante');
  const n = G.fion(g, 0, 6);
  assert.equal(n.turn.points, 1600);
  assert.equal(n.turn.diceLeft, 6);
});

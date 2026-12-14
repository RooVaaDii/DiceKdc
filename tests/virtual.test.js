import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';

const start = (o = {}) => G.newGame({ names: ['Ana', 'Bert'], starter: 0, target: 2000, diceCount: 6, virtual: true, rng: () => 0.42, ...o });

test("dés de l'app : lancer, garder, relancer le reste", () => {
  let g = start();
  assert.equal(g.virtual, true);
  assert.equal(G.keepAndReroll(g), g, 'rien à garder avant le lancer');
  g = G.rollDice(g);
  assert.equal(g.turn.roll.length, 6);
  assert.equal(G.rollDice(g), g, 'un seul lancer à la fois');
  // force un lancer connu
  g.turn.roll = [1, 5, 2, 3, 4, 6].map((v, c) => ({ c, v }));
  g = G.toggleRolled(g, 0);
  g = G.toggleRolled(g, 1);
  assert.deepEqual(G.selectionColors(g), [0, 1]);
  assert.equal(G.selectionInfo(g).points, 150);
  g = G.toggleRolled(g, 1); // rendu
  assert.equal(G.selectionInfo(g).points, 100);
  g = G.keepAndReroll(g);
  assert.equal(g.turn.points, 100);
  assert.equal(g.turn.roll.length, 5);
  assert.ok(!g.turn.roll.some((d) => d.c === 0), 'le dé gardé est sur le tapis');
  assert.deepEqual(g.turn.aside[0].colors, [0]);
});

test("dés de l'app : le hasard est dans l'état (Annuler ne relance pas autrement)", () => {
  const g = start();
  assert.deepEqual(G.rollDice(g).turn.roll, G.rollDice(g).turn.roll);
});

test("dés de l'app : rien ne marque", () => {
  let g = G.rollDice(start());
  g.turn.roll = [2, 3, 4, 6, 2, 3].map((v, c) => ({ c, v }));
  assert.equal(G.rollScores(g), false);
  g.turn.roll[5].v = 5;
  assert.equal(G.rollScores(g), true);
});

test("dés de l'app : main chaude, tous les dés reviennent", () => {
  let g = G.rollDice(start());
  g.turn.roll = [1, 1, 1, 5, 5, 5].map((v, c) => ({ c, v }));
  for (let c = 0; c < 6; c++) g = G.toggleRolled(g, c);
  g = G.keepAndReroll(g);
  assert.equal(g.turn.points, 1500);
  assert.equal(g.turn.roll.length, 6);
  assert.deepEqual(g.turn.aside, []);
});

test("dés de l'app : pouvoirs joués sur le lancer", () => {
  let g = G.newGame({ names: ['A', 'B'], mode: 'powers', virtual: true, rng: () => 0.3 });
  g.phase = 'playing';
  g.draft = null;
  g.players[0].powers = [
    { id: 'heraut', c: 0, used: false },
    { id: 'plombe', c: 1, used: false },
    { id: 'fortune', c: 2, used: false },
  ];
  g = G.rollDice(g);
  g.turn.roll = [6, 3, 2, 4, 2, 3].map((v, c) => ({ c, v }));
  assert.equal(G.rollScores(g), false, 'rien ne marque… sauf grâce au Héraut');
  g = G.playPower(g, 'heraut');
  assert.equal(g.turn.roll[0].v, 1);
  assert.equal(G.rollScores(g), true);
  assert.ok(G.powerSpent(g, 0, 'heraut'));
  assert.equal(G.playPower(g, 'heraut'), g, '1× par tour');
  g = G.playPower(g, 'plombe', 5);
  assert.equal(g.turn.roll[1].v, 5);
  const before = JSON.stringify(g.turn.roll);
  g = G.playPower(g, 'fortune');
  assert.notEqual(JSON.stringify(g.turn.roll), before);
  assert.ok(G.powerSpent(g, 0, 'fortune'));
});

test('revanche : garde les dés de l’app', () => {
  assert.equal(G.rematch(start()).virtual, true);
  assert.equal(G.rematch(G.newGame({ names: ['A', 'B'] })).virtual, undefined);
});

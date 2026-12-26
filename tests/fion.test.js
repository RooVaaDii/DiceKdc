import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import { gameStats, cleanStats } from '../js/stats.js';
import { isPlayable } from '../js/valid.js';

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

test('fion à tort : le lanceur le crie sans paire, rien ne marque', () => {
  const g0 = threeLeft([3, 4, 6]);
  assert.equal(G.canCallFion(g0), true);
  const g = G.fion(g0, 0);
  assert.equal(g.current, 1, 'tour perdu');
  assert.equal(g.players[0].score, 0);
  assert.equal(g.last.wrong, true);
  assert.equal(g.last.points, 1000);
  assert.equal(g.log.at(-1).wrong, true);
});

test('fion à tort : un autre joueur le crie, −500 (pas sous 0), le lanceur continue', () => {
  const g0 = threeLeft([3, 4, 5]);
  g0.players[1].score = 1200;
  const g = G.fion(g0, 1);
  assert.equal(g.current, 0, 'le lanceur garde la main');
  assert.equal(g.turn.points, 1000);
  assert.equal(g.players[1].score, 700);
  assert.equal(g.last.penalty, 500);
  assert.equal(g.log.at(-1).t, 'fion-wrong');
  const z = G.fion(threeLeft([3, 4, 5]), 1);
  assert.equal(z.players[1].score, 0);
  assert.equal(z.last.penalty, 0);
});

test('fion à tort : vrais dés, la table le dit ; jamais avec une vraie paire des dés de l’app', () => {
  let g = start({ virtual: false });
  for (let k = 0; k < 3; k++) g = G.addDie(g, 1);
  g = G.keepAndReroll(g);
  g.players[1].score = 900;
  const n = G.fionWrong(g, 1);
  assert.equal(n.players[1].score, 400);
  assert.equal(n.current, 0);
  const p = threeLeft([2, 2, 4]);
  assert.equal(G.fionWrong(p, 1), p, 'une paire : pas à tort');
});

test('fion à tort : tous ceux qui l’ont crié sont punis, le lanceur compris', () => {
  const g0 = threeLeft([3, 4, 5], { names: ['Ana', 'Bert', 'Cid', 'Dom'] });
  g0.players[1].score = 1200;
  g0.players[2].score = 300;
  const g = G.fionWrong(g0, [2, 1]);
  assert.deepEqual(g.players.map((p) => p.score), [0, 700, 0, 0]);
  assert.equal(g.current, 0, 'le lanceur n’a pas crié : il continue');
  assert.deepEqual(g.last.all, [{ p: 2, pts: 300 }, { p: 1, pts: 500 }]);
  const all = G.fionWrong(g0, [0, 1, 2, 1]);
  assert.deepEqual(all.players.map((p) => p.score), [0, 700, 0, 0]);
  assert.equal(all.current, 1, 'le lanceur a crié aussi : tour perdu');
  assert.deepEqual([all.last.by, all.last.points], [0, 1000]);
  assert.deepEqual(all.log.slice(-3).map((e) => [e.t, e.p]), [['fion-wrong', 1], ['fion-wrong', 2], ['farkle', 0]]);
  assert.ok(isPlayable(all) && isPlayable(g));
  assert.equal(G.fionWrong(g0, []), g0);
  assert.equal(G.fionWrong(g0, [1, 9]), g0);
});

test('fion : les statistiques du lanceur gardent la partie, et le « Fion » subi', () => {
  const g = G.fion(threeLeft([5, 5, 2]), 1);
  const a = gameStats(g, 0);
  assert.deepEqual([a.t, a.f, a.k, a.ofs], [1, 1, 1, 1]);
  assert.deepEqual(cleanStats(a), a);
  assert.equal(gameStats(G.fionWrong(threeLeft([3, 4, 6]), 0), 0).ofw, 1);
  // partie commencée avant la correction : le tour n'a pas ses relances, elle compte quand même
  const old = { log: g.log.map(({ k: _k, hot: _h, ...e }) => e) };
  assert.equal(gameStats(old, 0).ofs, 1);
});

test('fion à tort : repassé sous l’objectif, le dernier tour est annulé et la partie continue', () => {
  const g0 = threeLeft([3, 4, 6], { starter: 1 }); // Bert a ouvert la manche, Ana (la dernière) joue
  const at = (b, o = {}) => {
    const g = structuredClone(g0);
    g.current = 0;
    g.players[1].score = b;
    g.finalRound = { by: 1 };
    return Object.assign(g, o);
  };
  const g = G.fionWrong(at(2300), 1);
  assert.deepEqual([g.players[1].score, g.finalRound, g.last.undone], [1800, null, true]);
  const next = G.farkle(g);
  assert.deepEqual([next.phase, next.winners, next.current], ['playing', null, 1]);
  assert.ok(isPlayable(g));
  // il reste au-dessus : rien ne change
  const up = G.fionWrong(at(2600), 1);
  assert.deepEqual([up.finalRound, up.last.undone], [{ by: 1 }, undefined]);
  assert.equal(G.farkle(up).phase, 'over');
  // le lanceur s'est trompé aussi : son tour finit, sans finir la partie
  const both = G.fionWrong(at(2300), [0, 1]);
  assert.deepEqual([both.phase, both.finalRound, both.current], ['playing', null, 1]);
});

test('fion à tort : un autre joueur est encore à l’objectif, le dernier tour reste', () => {
  const g0 = threeLeft([3, 4, 6], { names: ['Ana', 'Bert', 'Cid'], starter: 1 });
  Object.assign(g0, { current: 0, finalRound: { by: 1 } }); // ordre : Bert, Cid, Ana ; Ana joue en dernier
  g0.players[1].score = 2100;
  g0.players[2].score = 2050;
  const g = G.fionWrong(g0, 1);
  assert.deepEqual(g.finalRound, { by: 2 });
  assert.deepEqual(G.farkle(g).winners, [2]);
});

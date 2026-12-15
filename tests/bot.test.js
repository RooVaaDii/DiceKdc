import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import { nextMove, botToPlay, plan } from '../js/bot.js';

function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

/** Fait jouer des bots jusqu'à la fin ; rend la partie et le nombre de gestes. */
function playOut(game, rng, limit = 20000) {
  let g = game;
  let moves = 0;
  while (g.phase !== 'over' && moves < limit) {
    const m = nextMove(g);
    assert.ok(m, `un geste attendu (phase ${g.phase})`);
    const args = m.fn.startsWith('draft') ? [...m.args, rng] : m.args;
    const next = G[m.fn](g, ...args);
    assert.notEqual(next, g, `le geste ${m.fn} doit changer la partie`);
    g = next;
    moves++;
  }
  return { g, moves };
}

test('des bots finissent une partie classique', () => {
  for (let k = 0; k < 30; k++) {
    const rng = seeded(k + 1);
    const game = G.newGame({ names: ['A', 'B', 'C'], bots: ['prudent', 'ruse', 'hardi'], target: 2000, rng });
    assert.equal(game.virtual, true);
    const { g } = playOut(game, rng);
    assert.equal(g.phase, 'over');
    assert.ok(g.winners.length >= 1);
  }
});

test('des bots finissent une partie avec pouvoirs', () => {
  for (let k = 0; k < 30; k++) {
    const rng = seeded(100 + k);
    const game = G.newGame({ names: ['A', 'B'], bots: ['ruse', 'hardi'], mode: 'powers', target: 3000, rng });
    const { g } = playOut(game, rng);
    assert.equal(g.phase, 'over');
  }
});

test("un humain n'est jamais joué par l'app", () => {
  const game = G.newGame({ names: ['Moi', 'Bot'], bots: [null, 'ruse'] });
  assert.equal(botToPlay(game), null);
  assert.equal(nextMove(game), null);
});

test('le bot garde un 1 plutôt que 1 et 5 au premier lancer', () => {
  let g = G.newGame({ names: ['A', 'B'], bots: ['ruse', 'ruse'] });
  g = { ...g, turn: { ...g.turn, roll: [1, 5, 2, 3, 4, 6].map((v, c) => ({ c, v })) } };
  // 1 2 3 4 5 6 : la suite marque tout, c'est mieux
  assert.deepEqual(plan(g).colors, [0, 1, 2, 3, 4, 5]);
  g = { ...g, turn: { ...g.turn, roll: [1, 5, 2, 3, 3, 6].map((v, c) => ({ c, v })) } };
  const p = plan(g);
  assert.deepEqual(p.colors, [0]);
  assert.equal(p.bank, false);
});

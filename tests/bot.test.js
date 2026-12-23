import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import { nextMove, botToPlay, plan, fionCry, fionWait, FION_WAIT, BOT_LEVELS, BOT_LEVEL_IDS } from '../js/bot.js';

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

/** L'autre joueur (ou le premier) a la main, 3 dés lancés sur `faces`, `points` déjà gardés. */
function threeLeft(faces, bots, { current = 0, seed = 1, points = 300, scores = [] } = {}) {
  const g = G.newGame({ names: bots.map((_, i) => `J${i}`), bots, virtual: true, target: 4000 });
  g.players.forEach((p, i) => (p.score = scores[i] ?? 0));
  return { ...g, current, seed, turn: { ...g.turn, points, rolls: 1, diceLeft: 3, aside: [{ dice: [3, 3, 3], pts: 300, colors: [3, 4, 5] }], roll: faces.map((v, c) => ({ c, v })) } };
}

test('Novice : encaisse dès 200 points, sinon relance ; les tempéraments sont dans l’ordre du réglage', () => {
  assert.deepEqual(BOT_LEVEL_IDS, ['novice', 'prudent', 'ruse', 'hardi']);
  const on = (faces, points, bot) => plan(threeLeft(faces, [bot, null], { points }));
  assert.equal(on([1, 2, 4], 100, 'novice').bank, true);
  assert.equal(on([5, 2, 4], 100, 'novice').bank, false, '150 : il relance');
  assert.equal(on([1, 2, 4], 100, 'ruse').bank, false, 'le Rusé vise plus haut');
  let g = threeLeft([1, 2, 4], ['novice', null], { points: 100 });
  for (let k = 0; k < 2; k++) g = G[nextMove(g).fn](g, ...nextMove(g).args);
  assert.equal(g.players[0].score, 200);
});

test('Novice : partie finie, et nettement moins de victoires que le Rusé', () => {
  let wins = 0;
  for (let k = 0; k < 400; k++) {
    const rng = seeded(500 + k);
    const { g } = playOut(G.newGame({ names: ['A', 'B'], bots: ['novice', 'ruse'], starter: k % 2, target: 2000, rng }), rng);
    if (g.winners.includes(0)) wins += 1 / g.winners.length;
  }
  assert.ok(wins < 400 * 0.42, `${wins} victoires sur 400`);
});

test('tempérament inconnu (partie d’une autre version) : joué comme le Rusé, sans planter', () => {
  const roll = threeLeft([1, 1, 4], ['ruse', 'ruse']);
  const alien = { ...roll, players: roll.players.map((p) => ({ ...p, bot: 'ogre' })) };
  assert.deepEqual(nextMove(alien), nextMove(roll));
  assert.deepEqual(fionCry(alien), fionCry(roll));
});

test('Fion : l’attente d’un bot est la même avec ou sans paire, nulle quand rien ne peut se crier', () => {
  const pair = threeLeft([2, 2, 4], ['ruse', null]);
  const none = threeLeft([2, 3, 4], ['ruse', null]);
  assert.equal(fionWait(pair), FION_WAIT);
  assert.equal(fionWait(none), FION_WAIT);
  assert.equal(fionWait({ ...none, campaign: {} }), 0);
  assert.equal(fionWait({ ...none, virtual: undefined }), 0);
  assert.equal(fionWait(G.toggleRolled(pair, 0)), 0, 'un dé choisi : trop tard pour crier');
  assert.equal(fionWait(G.rollDice(G.newGame({ names: ['A', 'B'], bots: ['ruse'] }))), 0, 'six dés');
});

test('Fion : chaque bot crie dans son temps, avant la fin de l’attente ; seul le Téméraire se trompe, rarement', () => {
  const N = 4000;
  for (const id of BOT_LEVEL_IDS) {
    const f = BOT_LEVELS[id].fion;
    let cries = 0;
    let wrong = 0;
    for (let seed = 0; seed < N; seed++) {
      const c = fionCry(threeLeft([4, 2, 4], [null, id], { seed: seed * 7919 }));
      if (c) {
        cries++;
        assert.equal(c.by, 1);
        assert.ok(c.ms >= f.from && c.ms <= f.to && c.ms <= FION_WAIT && c.ms >= 1000, `${id} : ${c.ms} ms`);
      }
      if (fionCry(threeLeft([4, 2, 3], [null, id], { seed: seed * 7919 }))) wrong++;
      assert.equal(fionCry(threeLeft([4, 2, 3], [id, null], { seed: seed * 7919 })), null, 'jamais à tort sur son propre lancer');
    }
    assert.ok(Math.abs(cries / N - (1 - f.miss)) < 0.03, `${id} : ${cries} cris`);
    assert.ok(id === 'hardi' ? wrong > 0 && wrong < N * 0.05 : wrong === 0, `${id} : ${wrong} cris à tort`);
  }
});

test('Fion : le même cri à chaque redessin, jamais sans bot ni en campagne ; puni d’un cri à tort, il se tait', () => {
  const g = threeLeft([5, 5, 2], [null, 'ruse', 'hardi'], { seed: 12345 });
  const c = fionCry(g);
  assert.ok(c);
  assert.deepEqual(fionCry(JSON.parse(JSON.stringify(g))), c);
  assert.equal(G.fion(g, c.by).players[0].farkles, 1, 'le cri est valable pour le moteur');
  assert.equal(fionCry(threeLeft([5, 5, 2], [null, null])), null);
  assert.equal(fionCry({ ...g, campaign: {} }), null);
  let seed = 0;
  while (!fionCry(threeLeft([2, 3, 4], [null, 'hardi'], { seed }))) seed++;
  const w = threeLeft([2, 3, 4], [null, 'hardi'], { seed, scores: [0, 900] });
  const after = G.fion(w, 1);
  assert.equal(after.players[1].score, 400);
  assert.equal(after.current, 0);
  assert.equal(fionCry(after), null, 'même lancer : il ne recommence pas');
});

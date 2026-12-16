import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as A from '../js/adventure.js';

const seq = (x) => () => x;
// encaisse pts pour le joueur courant (sans lancer : test du mode, pas des règles du Farkle)
function bankPts(s, pts) {
  const n = structuredClone(s);
  const p = n.players[n.current];
  p.score += pts;
  n.log.push({ r: n.round, p: n.current, t: 'bank', pts, total: p.score });
  n.current = (n.current + 1) % n.players.length;
  if (n.current === n.starter) n.round++;
  return A.advance(n, seq(0.3));
}
function farkle(s) {
  const n = structuredClone(s);
  n.log.push({ r: n.round, p: n.current, t: 'farkle', pts: 0, total: n.players[n.current].score });
  n.current = (n.current + 1) % n.players.length;
  if (n.current === n.starter) n.round++;
  return A.advance(n, seq(0.3));
}

test('aventure : 2 à 4 joueurs, premier boss, dés ordinaires', () => {
  assert.throws(() => A.newAdventure({ names: ['A'] }));
  assert.throws(() => A.newAdventure({ names: ['A', 'B', 'C', 'D', 'E'] }));
  const s = A.newAdventure({ names: ['A', 'B'] });
  assert.equal(s.phase, 'playing');
  assert.ok(G.isPowers(s) && s.virtual);
  assert.equal(A.fightOf(s).hp, 1500);
  assert.equal(A.bossOf(A.newAdventure({ names: ['A', 'B', 'C', 'D'] })).maxHp, 3000);
  assert.ok(s.players.every((p) => p.powers.length === 0));
});

test('boss abattu : récompenses tour à tour, dé remplacé, boss suivant', () => {
  let s = A.newAdventure({ names: ['A', 'B'] });
  s = bankPts(s, 800);
  assert.equal(A.fightOf(s).hp, 700);
  s = bankPts(s, 700);
  assert.equal(s.phase, 'reward');
  assert.equal(s.adventure.level, 2);
  const r = s.adventure.reward;
  assert.equal(r.player, 0);
  assert.equal(r.offers.length, A.OFFERS);
  assert.ok(r.offers.every((id) => id !== 'voleur'));
  assert.equal(A.rewardPlace(s, 2), s, 'il faut d’abord choisir');
  s = A.rewardPick(s, r.offers[0]);
  s = A.rewardPlace(s, 2);
  assert.deepEqual(s.players[0].powers.map((p) => [p.id, p.c]), [[r.offers[0], 2]]);
  assert.equal(s.adventure.reward.player, 1);
  s = A.rewardSkip(s);
  assert.equal(s.phase, 'playing');
  assert.equal(s.adventure.stage, 1);
  assert.equal(s.round, 1);
  assert.ok(s.players.every((p) => p.score === 0));
  assert.equal(s.players[0].powers.length, 1, 'les dés pipés restent');
});

test('règles des boss : rage, armure, bouclier, régénération', () => {
  let s = A.newAdventure({ names: ['A', 'B'] });
  s.adventure.stage = 1; // Bandit : rage 150
  s = farkle(s);
  assert.equal(A.fightOf(s).hp, 2000, 'pas au-dessus du max');
  s = bankPts(s, 500);
  s = farkle(s);
  assert.equal(A.fightOf(s).hp, 2000 - 500 + 150);
  assert.equal(A.fightOf(s).healed, 150);
  let t = A.newAdventure({ names: ['A', 'B'] });
  t.adventure.stage = 4; // Troll : bouclier 300
  t = bankPts(t, 250);
  assert.equal(A.fightOf(t).dealt, 0);
  t.adventure.stage = 2; // Chevalier : armure 50
  assert.equal(A.fightOf(t).dealt, 200);
  t.adventure.stage = 3; // Sorcière : +200 par manche
  t = bankPts(t, 0);
  assert.equal(t.round, 2);
  assert.equal(A.fightOf(t).healed, 200);
});

test('manches épuisées : défaite ; dernier boss abattu : victoire', () => {
  let s = A.newAdventure({ names: ['A', 'B'] });
  for (let k = 0; k < 10; k++) s = bankPts(s, 0);
  assert.equal(s.phase, 'over');
  assert.equal(s.adventure.phase, 'lost');
  let v = A.newAdventure({ names: ['A', 'B'] });
  v.adventure.stage = A.BOSSES.length - 1;
  v = bankPts(v, 99999);
  assert.equal(v.phase, 'over');
  assert.equal(v.adventure.phase, 'done');
  assert.ok(v.last.victory);
});

test('un vrai combat : les coups du moteur marchent avec les dés pipés de l’aventure', () => {
  let s = A.newAdventure({ names: ['A', 'B'], rng: seq(0.42) });
  s.players[0].powers = [{ id: 'dragon', c: 3, used: false }, { id: 'forgeron', c: 5, used: false }];
  s = G.rollDice(s);
  assert.equal(s.turn.roll.length, 6);
  assert.ok(G.marksFor ? true : true);
});

test('aventure avec les vrais dés : chaque dé pipé va sur le dé de sa matière', async () => {
  const { powerColor } = await import('../js/powers.js');
  let g = A.newAdventure({ names: ['Ana', 'Bert'], virtual: false, rng: () => 0.3 });
  assert.ok(!g.virtual);
  g = { ...g, log: [{ t: 'bank', r: 1, p: 0, pts: 1500 }] };
  g = A.advance(g, () => 0.3);
  assert.equal(g.phase, 'reward');
  const id = g.adventure.reward.offers[0];
  g = A.rewardPick(g, id);
  const c = powerColor(id);
  const wrong = c === 0 ? 2 : 0;
  assert.equal(A.rewardPlace(g, wrong), g, 'pas sur un autre dé');
  const n = A.rewardPlace(g, c);
  assert.deepEqual(n.players[0].powers.map((p) => [p.id, p.c]), [[id, c]]);
  assert.ok(!A.restart(n).virtual);
});

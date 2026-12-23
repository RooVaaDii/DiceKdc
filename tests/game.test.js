import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';

const start = (o = {}) => G.newGame({ names: ['Ana', 'Bert', 'Cid'], starter: 0, target: 1500, diceCount: 6, ...o });
const pick = (s, ...dice) => dice.reduce((acc, d) => G.addDie(acc, d), s);

test('création de partie et validations', () => {
  const s = start({ starter: 1 });
  assert.equal(s.current, 1);
  assert.equal(s.turn.diceLeft, 6);
  assert.throws(() => G.newGame({ names: ['Seul'] }));
  assert.throws(() => G.newGame({ names: 'abcdefghijk'.split('') }));
  assert.equal(G.newGame({ names: 'abcdefghij'.split('') }).players.length, 10);
  assert.throws(() => G.newGame({ names: ['a', 'b'], target: 2500 }));
  assert.throws(() => G.newGame({ names: ['a', 'b'], diceCount: 4 }));
  assert.equal(G.newGame({ names: ['  ', 'b'] }).players[0].name, 'Joueur 1');
});

test('il faut garder au moins un dé qui marque', () => {
  let s = start();
  assert.equal(G.canContinue(s), false);
  assert.equal(G.keepAndReroll(s), s, 'sans sélection : rien ne se passe');
  s = pick(s, 2);
  assert.equal(G.canContinue(s), false);
  assert.equal(G.canBank(s), false);
  s = G.removeDie(s, 0);
  s = pick(s, 5);
  assert.equal(G.canContinue(s), true);
});

test('relancer puis encaisser cumule les points du tour', () => {
  let s = start();
  s = pick(s, 1, 1, 1);
  s = G.keepAndReroll(s);
  assert.equal(s.turn.points, 1000);
  assert.equal(s.turn.diceLeft, 3);
  s = pick(s, 5);
  assert.equal(G.pendingPoints(s), 1050);
  s = G.bank(s);
  assert.equal(s.players[0].score, 1050);
  assert.equal(s.current, 1);
  assert.equal(s.turn.points, 0);
  assert.equal(s.turn.diceLeft, 6);
});

test('on ne peut pas mettre de côté plus de dés qu’il n’en reste', () => {
  let s = start({ diceCount: 5 });
  s = pick(s, 1, 1, 1, 5, 5);
  assert.equal(G.canAddDie(s), false);
  assert.equal(G.addDie(s, 5).turn.selection.length, 5);
});

test('tous les dés ont marqué : on peut tous les relancer', () => {
  let s = start();
  s = pick(s, 1, 2, 3, 4, 5, 6);
  assert.equal(G.diceAfterKeep(s), 6);
  s = G.keepAndReroll(s);
  assert.equal(s.turn.diceLeft, 6);
  assert.equal(s.turn.points, 1500);
  assert.equal(s.last.type, 'hot');
  // en plusieurs étapes
  s = pick(s, 1, 1, 1);
  s = G.keepAndReroll(s);
  s = pick(s, 5, 5, 5);
  s = G.keepAndReroll(s);
  assert.equal(s.turn.diceLeft, 6);
  assert.equal(s.turn.points, 3000);
});

test('rien ne marque : les points du tour sont perdus', () => {
  let s = start();
  s = G.keepAndReroll(pick(s, 1, 1, 1));
  s = G.farkle(s);
  assert.equal(s.players[0].score, 0);
  assert.equal(s.players[0].farkles, 1);
  assert.equal(s.last.type, 'farkle');
  assert.equal(s.last.points, 1000);
  assert.equal(s.current, 1);
});

test('fin de partie : les joueurs restants de la manche ont un dernier tour', () => {
  let s = start({ starter: 0 });
  s = G.bank(pick(s, 1, 2, 3, 4, 5, 6)); // Ana : 1500 -> objectif atteint
  assert.equal(s.phase, 'playing');
  assert.deepEqual(s.finalRound, { by: 0 });
  assert.deepEqual(G.lastTurnQueue(s), [1, 2]);
  s = G.farkle(s); // Bert
  assert.equal(s.phase, 'playing');
  s = G.bank(pick(s, 1, 1, 1, 1)); // Cid : 2000
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, [2]);
});

test('le dernier joueur de la manche atteint l’objectif : fin immédiate', () => {
  let s = start({ starter: 1 }); // ordre : Bert, Cid, Ana
  s = G.farkle(s);
  s = G.farkle(s);
  assert.equal(s.current, 0);
  s = G.bank(pick(s, 1, 2, 3, 4, 5, 6));
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, [0]);
});

test('égalité possible', () => {
  let s = G.newGame({ names: ['A', 'B'], target: 1500 });
  s = G.bank(pick(s, 1, 2, 3, 4, 5, 6));
  s = G.bank(pick(s, 1, 2, 3, 4, 5, 6));
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, [0, 1]);
  const r = G.ranking(s.players);
  assert.deepEqual(r.map((p) => p.rank), [1, 1]);
});

test('un seul déclenchement du dernier tour', () => {
  let s = G.newGame({ names: ['A', 'B', 'C', 'D'], starter: 2, target: 1500 }); // C, D, A, B
  s = G.farkle(s); // C
  s = G.bank(pick(s, 1, 2, 3, 4, 5, 6)); // D atteint
  assert.deepEqual(G.lastTurnQueue(s), [0, 1]);
  s = G.bank(pick(s, 1, 1, 1, 1)); // A dépasse aussi : pas de nouveau tour
  assert.deepEqual(s.finalRound, { by: 3 });
  s = G.farkle(s); // B
  assert.equal(s.phase, 'over');
  assert.deepEqual(s.winners, [0]);
});

test('les manches se comptent depuis le premier joueur', () => {
  let s = start({ starter: 2 });
  assert.equal(s.round, 1);
  s = G.farkle(s); // Cid
  s = G.farkle(s); // Ana
  assert.equal(s.round, 1);
  s = G.farkle(s); // Bert
  assert.equal(s.round, 2);
  assert.equal(s.current, 2);
});

test('les fonctions ne modifient pas l’état reçu', () => {
  const s = start();
  const before = JSON.stringify(s);
  G.bank(pick(s, 1));
  G.farkle(s);
  assert.equal(JSON.stringify(s), before);
});

test('revanche : mêmes joueurs ; sans gagnant, le joueur suivant commence', () => {
  let s = G.newGame({ names: ['A', 'B'], target: 1500, starter: 1 });
  const r = G.rematch(s);
  assert.equal(r.starter, 0);
  assert.deepEqual(r.players.map((p) => p.name), ['A', 'B']);
  assert.equal(r.players[0].score, 0);
});

test('revanche : le gagnant commence, quel que soit le nombre de joueurs ; égalité : rotation', () => {
  const end = (scores, starter, winners = G.computeWinners(scores.map((score) => ({ score })))) => {
    const g = G.newGame({ names: scores.map((_, i) => `J${i}`), starter });
    return { ...g, phase: 'over', winners };
  };
  assert.equal(G.rematch(end([2100, 900], 0)).starter, 0, 'le gagnant recommence s’il commençait déjà');
  assert.equal(G.rematch(end([900, 2100], 0)).starter, 1);
  assert.equal(G.rematch(end([900, 1200, 2100, 300], 0)).starter, 2);
  assert.equal(G.rematch(end([2100, 2100], 0)).starter, 1, 'égalité : le suivant');
  assert.equal(G.rematch(end([2100, 2100, 100], 2)).starter, 0, 'égalité : le suivant, en boucle');
  assert.equal(G.rematch(end([100, 200], 1, null)).starter, 0, 'partie arrêtée : le suivant');
  assert.equal(G.rematch(end([100, 200], 1, [7])).starter, 0, 'gagnant hors table : ignoré');
  const p = G.rematch({ ...G.newGame({ names: ['A', 'B', 'C'], mode: 'powers', virtual: true }), phase: 'over', winners: [2] });
  assert.equal(p.starter, 2);
  assert.equal(p.draft.player, 2, 'Pouvoirs : le gagnant tire aussi le premier');
});

test('passer aux dés de l’app : seulement tant que rien n’est joué, joueurs et réglages gardés', () => {
  const s = G.newGame({ names: ['Ana', 'Bert', 'Cid'], starter: 1, target: 3000, diceCount: 5, pids: ['p1'], heads: ['pirate'] });
  assert.equal(G.canUseAppDice(s), true);
  const g = G.useAppDice(s, () => 0.5);
  assert.equal(g.virtual, true);
  assert.equal(g.seed, 2 ** 31);
  assert.deepEqual([g.id, g.players, g.target, g.diceCount, g.current], [s.id, s.players, 3000, 5, 1]);
  assert.equal(G.rollDice(g).turn.roll.length, 5);
  assert.equal(s.virtual, undefined, 'l’état d’avant ne bouge pas : Annuler le rend');
  for (const played of [G.addDie(s, 1), G.farkle(s), G.bank(G.addDie(s, 1)), G.keepAndReroll(G.addDie(s, 1)), g, { ...s, campaign: {} }, { ...s, phase: 'over' }]) {
    assert.equal(G.canUseAppDice(played), false);
    assert.equal(G.useAppDice(played), played);
  }
});

test('état reçu : plus rien qui puisse sortir d’un texte ou d’un attribut, hors des noms ; sain : rendu tel quel', () => {
  const s = G.bank(G.addDie(G.newGame({ names: ['<b>Ana</b>', 'Bert'], mode: 'classic' }), 1));
  assert.equal(G.tidy(s), s);
  assert.equal(G.tidy(null), null);
  const bad = '"><img src=x onerror=alert(1)>';
  const evil = { ...s, target: bad, round: bad, turn: { ...s.turn, points: bad, roll: [{ c: bad, v: bad }], [bad]: 1 }, players: s.players.map((p) => ({ ...p, score: bad, bot: bad, powers: [{ id: bad, c: bad }] })), log: [{ t: bad }] };
  const clean = G.tidy(evil);
  const { players } = clean;
  const walk = (v, key) => {
    if (typeof v === 'string') return key === 'name' || assert.doesNotMatch(v, /[<>&"'`]/);
    if (v && typeof v === 'object') for (const k of Object.keys(v)) (assert.doesNotMatch(k, /[<>&"'`]/), walk(v[k], Array.isArray(v) ? key : k));
  };
  walk(clean);
  assert.equal(players[0].name, '<b>Ana</b>', 'les noms restent, échappés à l’affichage');
  assert.equal(evil.target, bad, 'l’état reçu n’est pas modifié');
  assert.equal(G.tidy(evil), clean, 'calculé une fois');
});

test('journal des tours', () => {
  let s = start();
  s = G.bank(pick(s, 1, 1, 1)); // Ana 1000
  s = G.keepAndReroll(pick(s, 5));
  s = G.farkle(s); // Bert perd 50
  assert.deepEqual(s.log, [
    { r: 1, p: 0, t: 'bank', pts: 1000, total: 1000, k: 0, left: 3, hot: 0 },
    { r: 1, p: 1, t: 'farkle', pts: 50, total: 0, k: 1, hot: 0 },
  ]);
  assert.ok(s.id && s.id !== G.rematch(s).id, 'chaque partie a son identifiant');
});

test('l’évènement de jeu décrit les combinaisons (pour les animations)', () => {
  let s = start();
  s = G.keepAndReroll(pick(s, 4, 4, 4, 5));
  assert.deepEqual(s.last.dice, [4, 4, 4, 5]);
  assert.deepEqual(s.last.combos.map((c) => c.label).sort(), ['Brelan de 4', 'Un 5']);
  s = G.bank(pick(s, 1));
  assert.equal(s.last.type, 'bank');
  assert.equal(s.last.points, 550);
  assert.deepEqual(s.last.combos.map((c) => c.label), ['Un 1']);
});

test('les dés mis de côté restent sur le tapis, et repartent en main chaude', () => {
  let g = G.newGame({ names: ['A', 'B'], diceCount: 6 });
  g = G.addDie(g, 1); g = G.addDie(g, 5);
  g = G.keepAndReroll(g);
  assert.deepEqual(g.turn.aside, [{ dice: [1, 5], pts: 150 }]);
  g = G.addDie(g, 2); g = G.addDie(g, 2); g = G.addDie(g, 2);
  g = G.keepAndReroll(g);
  assert.equal(g.turn.aside.length, 2);
  assert.deepEqual(g.turn.aside[1], { dice: [2, 2, 2], pts: 200 });
  g = G.addDie(g, 5);
  g = G.keepAndReroll(g);
  assert.deepEqual(g.turn.aside, []);
  assert.equal(g.turn.diceLeft, 6);
  g = G.addDie(g, 1);
  g = G.bank(g);
  assert.deepEqual(g.turn.aside, []);
});

test('moyenne de points par tour', () => {
  assert.equal(G.average({ score: 0, turns: 0 }), 0);
  assert.equal(G.average({ score: 1000, turns: 3 }), 333);
  let g = G.newGame({ names: ['A', 'B'] });
  g = G.addDie(g, 1);
  g = G.bank(g);
  g = G.farkle(g);
  g = G.addDie(g, 5);
  g = G.bank(g);
  assert.equal(G.average(g.players[0]), 75);
  assert.equal(G.average(g.players[1]), 0);
});

test('objectifs élevés : 6 000 et 10 000', () => {
  assert.equal(G.newGame({ names: ['A', 'B'], target: 6000 }).target, 6000);
  assert.equal(G.newGame({ names: ['A', 'B'], target: 10000 }).target, 10000);
  assert.throws(() => G.newGame({ names: ['A', 'B'], target: 5000 }));
});

test('profils : pid et invité portés par les joueurs humains, gardés à la revanche', () => {
  const s = G.newGame({ names: ['Ana', 'Bot', '', 'Dan'], bots: [null, 'ruse', null, null], pids: ['p-ana', 'p-bot', null, ''], guests: [false, true, true, false] });
  assert.equal(s.v, 1);
  assert.equal(s.players[0].pid, 'p-ana');
  assert.equal(s.players[1].pid, undefined, 'un bot n’a pas de profil');
  assert.equal(s.players[1].guest, undefined);
  assert.equal(s.players[2].guest, true);
  assert.equal(s.players[2].pid, undefined);
  assert.equal('pid' in s.players[3], false, 'pas de pid vide');
  const r = G.rematch(s);
  assert.equal(r.players[0].pid, 'p-ana');
  assert.equal(r.players[2].guest, true);
  assert.equal(r.players[1].bot, 'ruse');
  // sans pids : rien d'ajouté (format inchangé)
  const plain = G.newGame({ names: ['a', 'b'] });
  assert.deepEqual(Object.keys(plain.players[0]).sort(), ['bestTurn', 'farkles', 'name', 'score', 'turns']);
});

test('têtes : gardées dans la partie et à la revanche, ids invalides ignorés', () => {
  const g = G.newGame({ names: ['Aude', 'Bertrand'], heads: ['pirate', '../x'] });
  assert.equal(g.players[0].head, 'pirate');
  assert.equal(g.players[1].head, undefined);
  assert.equal(G.rematch(g).players[0].head, 'pirate');
});

// Compatibilité de l'état de partie (v: 1) entre l'ancien moteur (instantané dans fixtures/v1) et le nouveau.
// - l'ancien moteur doit accepter un état neuf portant pid / guest (appareil pas encore mis à jour à une table) ;
// - le nouveau moteur doit reprendre un état sauvegardé par l'ancien.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as OLD from './fixtures/v1/game.js';
import * as G from '../js/game.js';
import * as BOT from '../js/bot.js';

const saved = JSON.parse(readFileSync(new URL('./fixtures/old-states.json', import.meta.url), 'utf8'));
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

/** Joue quelques coups « raisonnables » avec un moteur donné ; échoue si un coup jette. */
function play(E, s, steps = 60) {
  for (let k = 0; k < steps && s.phase !== 'over'; k++) {
    if (s.phase === 'draft') {
      const d = s.draft;
      s = d.marks.length < 3 ? E.draftToggle(s, d.hand.find((id) => !d.marks.includes(id)), seq(0.2)) : E.draftConfirm(s, seq(0.4));
      continue;
    }
    if (s.virtual) {
      if (!s.turn.roll) { s = E.rollDice(s); continue; }
      if (!E.rollScores(s)) { s = E.farkle(s); continue; }
      const scoring = s.turn.roll.find((d) => d.v === 1 || d.v === 5);
      if (scoring && !E.selectionColors(s).includes(scoring.c)) { s = E.toggleRolled(s, scoring.c); continue; }
      const next = E.bank(s);
      s = next === s ? E.farkle(s) : next;
      continue;
    }
    const powered = E.isPowers(s);
    const n = s.turn.selection.length;
    if (n === 0) s = E.addDie(s, 1, powered ? s.turn.diceLeft - 1 : undefined);
    else s = k % 3 ? E.bank(s) : E.keepAndReroll(s);
    if (s.turn.selection.length === 0 && n === 0) s = E.farkle(s);
  }
  return s;
}

test('fixtures : états de l’ancien moteur présents et au format v1', () => {
  for (const [k, { game }] of Object.entries(saved)) {
    assert.equal(game.v, 1, k);
    assert.ok(Array.isArray(game.players), k);
  }
});

test('nouveau moteur : reprend une partie sauvegardée par l’ancien (réels, pouvoirs dans l’app, finie)', () => {
  for (const [k, { game }] of Object.entries(saved)) {
    const s = structuredClone(game);
    assert.doesNotThrow(() => {
      G.selectionInfo(s);
      G.lastTurnQueue(s);
      G.ranking(s.players);
      BOT.botToPlay(s);
      const end = play(G, s);
      G.ranking(end.players);
      G.rematch(end);
    }, k);
  }
  // l'état d'une partie finie reste lisible : gagnants, classement
  const over = saved.over.game;
  assert.equal(over.phase, 'over');
  assert.deepEqual(G.computeWinners(over.players), over.winners);
});

test('ancien moteur : accepte un état neuf avec pid / guest sans jeter', () => {
  const states = [
    G.newGame({ names: ['Ana', 'Bert', ''], pids: ['p1', null, null], guests: [false, false, true], target: 1500 }),
    G.newGame({ names: ['Ana', 'Gaspard'], bots: [null, 'ruse'], pids: ['p1'], target: 1500, mode: 'powers' }),
    G.newGame({ names: ['Ana', 'Bert'], pids: ['p1', 'p2'], virtual: true, target: 1500 }),
  ];
  for (const s0 of states) {
    const s = structuredClone(s0);
    assert.doesNotThrow(() => {
      OLD.selectionInfo(s);
      const end = play(OLD, s);
      OLD.ranking(end.players);
      OLD.rematch(end);
    });
    // l'ancien moteur garde les champs inconnus des joueurs pendant la partie (clone de l'état)
    const after = OLD.addDie(structuredClone(s0), 1, OLD.isPowers(s0) ? 0 : undefined);
    if (s0.players[0].pid && s0.phase === 'playing') assert.equal(after.players[0].pid, s0.players[0].pid);
  }
});

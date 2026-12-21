import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as R from '../js/online/referee.js';
import { T, MATCH, END, resultId } from '../js/online/proto.js';

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0];
const seats = () => [
  { pid: 'pa', name: 'Ana', head: null, trophies: 300, ticket: 'ta', since: 0 },
  { pid: 'pb', name: 'Bert', head: 'gaspard', trophies: 420, ticket: 'tb', since: 0 },
];

/** Duel prêt et commencé à `now` ; `first` : rnd forcé pour choisir qui commence. */
function started(now = 1000, first = 0) {
  let m = R.createMatch({ id: 'abc123abc123abc123abc123', now, seats: seats() });
  m = R.ready(m, 0, now, rnd).m;
  const r = R.ready(m, 1, now, () => first);
  assert.equal(r.started, true);
  return r.m;
}

const doIt = (m, seat, a, extra = {}, now = 2000, rr = rnd) => R.act(m, seat, { t: 'do', rev: m.rev, a, ...extra }, now, rr);

/** Lance, puis relance jusqu'à obtenir un lancer qui marque (ou qui ne marque pas, si scoring = false). */
function rollUntil(m, scoring) {
  for (let k = 0; k < 500; k++) {
    const r = doIt(m, m.game.current, 'roll');
    assert.equal(r.ok, true, r.why);
    if (G.rollScores(r.m.game) === scoring) return r.m;
  }
  throw new Error('lancer introuvable');
}

test('création, prêts, début : la place tirée au sort commence, 6 dés, objectif 3 000, dés de l\'app', () => {
  const m0 = R.createMatch({ id: 'x', now: 0, seats: seats() });
  assert.equal(m0.phase, MATCH.ready);
  assert.equal(m0.readyBy, T.ready);
  const one = R.ready(m0, 0, 10, rnd);
  assert.equal(one.started, false);
  assert.equal(R.ready(one.m, 0, 10, rnd).changed, false, 'deux fois prêt : rien');
  const m = started(1000, 1);
  assert.equal(m.phase, MATCH.playing);
  assert.equal(m.game.current, 1);
  assert.equal(m.game.target, 3000);
  assert.equal(m.game.diceCount, 6);
  assert.equal(m.game.virtual, true);
  assert.deepEqual(m.game.players.map((p) => p.pid), ['pa', 'pb']);
  assert.equal(m.deadline, 1000 + T.decide);
  assert.equal(m.n, 1);
});

test('intention hors tour, rev périmé, action inconnue, phase : refusées', () => {
  const m = started(1000, 0);
  assert.equal(doIt(m, 1, 'roll').why, 'turn');
  assert.equal(R.act(m, 0, { t: 'do', rev: m.rev - 1, a: 'roll' }, 2000, rnd).why, 'rev');
  for (const a of ['tdb', 'fion', 'undo', 'reset', 'rescue', 'playPower', undefined]) assert.equal(doIt(m, 0, a).why, 'action', String(a));
  const before = R.createMatch({ id: 'x', now: 0, seats: seats() });
  assert.equal(R.act(before, 0, { t: 'do', rev: 0, a: 'roll' }, 1, rnd).why, 'phase');
  // le duel refusé est rendu tel quel
  assert.equal(doIt(m, 1, 'roll').m, m);
});

test('les dés viennent d\'une graine fraîche, jamais de celle de l\'état', () => {
  const m = started(1000, 0);
  const r = doIt(m, 0, 'roll', {}, 2000, () => 123456);
  const expect = G.rollDice({ ...m.game, seed: 123456 });
  assert.deepEqual(r.m.game.turn.roll, expect.turn.roll);
  // la graine de l'état (que le client ne voit d'ailleurs pas) n'entre pas dans le lancer
  const r2 = doIt(m, 0, 'roll', {}, 2000, () => 987654);
  assert.deepEqual(r2.m.game.turn.roll, G.rollDice({ ...m.game, seed: 987654 }).turn.roll);
  const r3 = doIt({ ...m, game: { ...m.game, seed: 1 } }, 0, 'roll', {}, 2000, () => 987654);
  assert.deepEqual(r3.m.game.turn.roll, r2.m.game.turn.roll);
});

test('la vue publique et les messages n\'ont pas de graine', () => {
  let m = started(1000, 0);
  m = doIt(m, 0, 'roll').m;
  assert.ok('seed' in m.game, 'le serveur la garde');
  assert.equal('seed' in R.publicGame(m.game), false);
  const st = R.stateMsg(m, 0, 5);
  assert.equal(JSON.stringify(st).includes('"seed"'), false);
  assert.equal(JSON.stringify(st).includes('"ticket"'), false, 'ni les jetons');
  assert.equal(JSON.stringify(R.overMsg(m)).includes('"seed"'), false);
  assert.equal(st.you, 0);
  assert.equal(st.deadline, m.deadline);
  assert.deepEqual(st.players.map((p) => p.name), ['Ana', 'Bert']);
});

test('« rien ne marque » : refusé sans lancer et quand le lancer marque, accepté sinon', () => {
  let m = started(1000, 0);
  assert.equal(doIt(m, 0, 'farkle').why, 'noroll');
  const scoring = rollUntil(m, true);
  assert.equal(doIt(scoring, 0, 'farkle').why, 'scores');
  // un lancer sans point : seulement possible avec peu de dés en main ; on le fabrique
  const dead = { ...m, game: { ...m.game, turn: { ...m.game.turn, roll: [{ c: 0, v: 2 }, { c: 1, v: 3 }, { c: 2, v: 4 }, { c: 3, v: 6 }] } } };
  assert.equal(G.rollScores(dead.game), false);
  const r = doIt(dead, 0, 'farkle');
  assert.equal(r.ok, true);
  assert.equal(r.m.game.current, 1);
  assert.equal(r.m.deadline, 2000 + T.decide, 'nouveau tour : l\'horloge repart');
});

test('toggle : dé absent refusé, dé du lancer accepté sans relancer l\'horloge', () => {
  let m = started(1000, 0);
  assert.equal(doIt(m, 0, 'toggle', { c: 0 }).why, 'illegal', 'pas de lancer');
  m = rollUntil(m, true);
  assert.equal(doIt(m, 0, 'toggle', { c: 9 }).why, 'illegal');
  assert.equal(doIt(m, 0, 'toggle', { c: '1' }).why, 'die');
  assert.equal(doIt(m, 0, 'toggle').why, 'die');
  const r = doIt(m, 0, 'toggle', { c: m.game.turn.roll[0].c }, 9999);
  assert.equal(r.ok, true);
  assert.equal(r.m.rev, m.rev + 1);
  assert.equal(r.m.deadline, m.deadline, 'cocher un dé ne relance pas l\'horloge');
});

test('keep et bank : il faut une sélection qui marque', () => {
  let m = started(1000, 0);
  assert.equal(doIt(m, 0, 'bank').why, 'illegal');
  assert.equal(doIt(m, 0, 'keep').why, 'illegal');
  m = rollUntil(m, true);
  assert.equal(doIt(m, 0, 'keep').why, 'illegal', 'rien de choisi');
});

// Intentions aléatoires légales : un sous-ensemble qui marque, puis encaisser ou relancer.
function randomPlay(m, rand) {
  let guard = 0;
  while (m.phase === MATCH.playing && guard++ < 5000) {
    const g = m.game;
    const seat = g.current;
    if (!g.turn.roll) {
      m = doIt(m, seat, 'roll').m;
      continue;
    }
    if (!G.rollScores(g)) {
      const r = doIt(m, seat, 'farkle');
      assert.equal(r.ok, true, r.why);
      m = r.m;
      continue;
    }
    if (!g.turn.selection.length) {
      const roll = g.turn.roll;
      const subsets = [];
      for (let k = 1; k < 1 << roll.length; k++) {
        const dice = roll.filter((_, i) => k & (1 << i));
        if (G.selectionInfo({ ...g, turn: { ...g.turn, selection: dice.map((d) => ({ c: d.c, v: d.v })) } }).valid) subsets.push(dice);
      }
      const pick = subsets[Math.floor(rand() * subsets.length)];
      for (const d of pick) {
        const r = doIt(m, seat, 'toggle', { c: d.c });
        assert.equal(r.ok, true, r.why);
        m = r.m;
      }
      continue;
    }
    const r = doIt(m, seat, rand() < 0.45 ? 'bank' : 'keep');
    assert.equal(r.ok, true, r.why);
    m = r.m;
  }
  return m;
}

test('500 parties jouées par intentions aléatoires légales se terminent au score', () => {
  let seedish = 7;
  const rand = () => ((seedish = (seedish * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let i = 0; i < 500; i++) {
    const m = randomPlay(started(1000, i % 2), rand);
    assert.equal(m.phase, MATCH.over, `partie ${i}`);
    assert.equal(m.over.reason, END.score);
    const top = Math.max(...m.game.players.map((p) => p.score));
    assert.ok(top >= 3000);
    if (m.over.winner !== null) assert.equal(m.game.players[m.over.winner].score, top);
    const body = R.resultBody(m);
    assert.equal(body.gameId, resultId(m.id, 1));
    assert.deepEqual(body.players.map((p) => p.score), m.game.players.map((p) => p.score));
    assert.equal(body.players.some((p) => 'real' in p), false);
  }
});

test('délai dépassé : tour perdu ; deux de suite : forfait, noté 1 contre 0', () => {
  let m = started(1000, 0);
  m = rollUntil(m, true);
  m = doIt(m, 0, 'toggle', { c: m.game.turn.roll.find((d) => d.v === 1 || d.v === 5)?.c ?? m.game.turn.roll[0].c }).m;
  // pas encore l'heure
  assert.equal(R.tick(m, m.deadline - 1).changed, false);
  let r = R.tick(m, m.deadline);
  assert.equal(r.changed, true);
  assert.equal(r.ended, false);
  assert.equal(r.m.game.current, 1, 'tour perdu');
  assert.equal(r.m.game.last.type, 'timeout');
  assert.equal(r.m.game.players[0].score, 0);
  assert.deepEqual(r.m.strikes, [1, 0]);
  m = r.m;
  // l'adversaire joue (sa série reste à 0), puis perd son tour aussi
  m = doIt(m, 1, 'roll', {}, m.deadline - 10).m;
  r = R.tick(m, m.deadline);
  m = r.m;
  assert.deepEqual(m.strikes, [1, 1]);
  assert.equal(m.game.current, 0);
  // une action remet la série à 0
  const acted = doIt(m, 0, 'roll', {}, m.deadline - 5).m;
  assert.deepEqual(acted.strikes, [0, 1]);
  // sans rien faire : 2e délai de suite pour la place 0 → forfait
  r = R.tick(m, m.deadline);
  assert.equal(r.ended, true);
  assert.equal(r.m.phase, MATCH.over);
  assert.equal(r.m.over.reason, END.timeout);
  assert.equal(r.m.over.winner, 1);
  assert.equal(r.m.over.loser, 0);
  assert.deepEqual(R.ratingScores(r.m), [0, 1]);
  const body = R.resultBody(r.m);
  assert.deepEqual(body.players.map((p) => p.score), [0, 1]);
  assert.deepEqual(body.players.map((p) => p.real), r.m.game.players.map((p) => p.score));
  assert.equal(body.end, END.timeout);
  assert.equal(body.mode, 'online');
});

test('abandon : défaite pendant la partie, annulation avant les deux prêts, rien après la fin', () => {
  const m = started(1000, 0);
  const r = R.resign(m, 1, 1500);
  assert.equal(r.m.over.reason, END.resign);
  assert.equal(r.m.over.winner, 0);
  assert.deepEqual(R.ratingScores(r.m), [1, 0]);
  assert.equal(R.resign(r.m, 0, 1600).changed, false);
  const early = R.ready(R.createMatch({ id: 'x', now: 0, seats: seats() }), 0, 1, rnd).m;
  const c = R.resign(early, 1, 2);
  assert.equal(c.m.phase, MATCH.cancelled);
  assert.equal(c.m.over.reason, END.cancel);
  assert.equal(c.m.over.winner, null);
  assert.deepEqual(c.m.over.deltas, [0, 0]);
});

test('pas prêts à temps : duel annulé ; prêts : la partie démarre', () => {
  const m = R.ready(R.createMatch({ id: 'x', now: 0, seats: seats() }), 0, 1, rnd).m;
  assert.equal(R.tick(m, T.ready - 1).changed, false);
  const r = R.tick(m, T.ready);
  assert.equal(r.m.phase, MATCH.cancelled);
  assert.equal(r.ended, true);
  assert.equal(R.overMsg(r.m).reason, END.cancel);
});

test('absence : 60 s d\'affilée = forfait ; retour avant : reprise ; les deux absents : le premier échu perd', () => {
  let m = started(1000, 0);
  m = R.disconnect(m, 1, 2000);
  assert.equal(R.disconnect(m, 1, 2500).gone[1], 2000, 'l\'absence compte depuis la première coupure');
  assert.equal(m.rev, started(1000, 0).rev, 'la présence ne fait pas monter rev');
  assert.equal(R.nextDue(m), Math.min(m.deadline, 2000 + T.gone));
  const back = R.connect(m, 1);
  assert.equal(back.gone[1], null);
  // l'adversaire absent, la place 0 joue : pas de forfait avant 60 s
  let x = { ...m, deadline: 10 ** 12 };
  assert.equal(R.tick(x, 2000 + T.gone - 1).changed, false);
  let r = R.tick(x, 2000 + T.gone);
  assert.equal(r.m.over.reason, END.gone);
  assert.equal(r.m.over.winner, 0);
  // les deux absents
  x = R.disconnect(R.disconnect({ ...m, gone: [null, null], deadline: 10 ** 12 }, 0, 3000), 1, 2500);
  r = R.tick(x, 3000 + T.gone);
  assert.equal(r.m.over.loser, 1, 'le premier délai d\'absence échu perd');
});

test('revanche : les deux dans le délai, après la note, l\'autre commence', () => {
  const m = started(1000, 0);
  let over = R.resign(m, 1, 1500).m;
  assert.equal(R.askRematch(over, 0, 1600, rnd).asked, false, 'pas avant la note');
  over = R.noted(over, [
    { pid: 'pa', before: 300, after: 340, delta: 40 },
    { pid: 'pb', before: 420, after: 390, delta: -30 },
  ]);
  assert.deepEqual(over.over.deltas, [40, -30]);
  assert.deepEqual(over.seats.map((s) => s.trophies), [340, 390]);
  assert.equal(R.askRematch(over, 0, 1500 + T.rematch + 1, rnd).asked, false, 'trop tard');
  const one = R.askRematch(over, 0, 1600, rnd);
  assert.equal(one.asked, true);
  assert.equal(one.started, false);
  assert.equal(R.askRematch(one.m, 0, 1601, rnd).asked, false, 'deux fois : rien');
  const two = R.askRematch(one.m, 1, 1700, rnd);
  assert.equal(two.started, true);
  assert.equal(two.m.phase, MATCH.playing);
  assert.equal(two.m.n, 2);
  assert.equal(two.m.game.starter, 1);
  assert.equal(two.m.game.current, 1);
  assert.deepEqual(two.m.game.players.map((p) => p.score), [0, 0]);
  assert.equal(two.m.over, null);
  assert.equal(R.resultBody({ ...R.resign(two.m, 0, 1800).m }).gameId, resultId(m.id, 2));
});

test('ménage : échéance après la fin, aucune pendant l\'attente « prêt » hors readyBy', () => {
  const m0 = R.createMatch({ id: 'x', now: 0, seats: seats() });
  assert.equal(R.nextDue(m0), T.ready);
  const over = R.resign(started(1000, 0), 0, 2000).m;
  assert.equal(R.nextDue(over), 2000 + T.rematch + T.sweep);
  assert.equal(R.nextDue(null), null);
  assert.equal(R.seatOf(m0, 'tb'), 1);
  assert.equal(R.seatOf(m0, 'faux'), -1);
  assert.equal(R.seatOf(m0, ''), -1);
});

test('niveau des places : gardé par le duel et transmis dans state (inconnu : null)', () => {
  const m = R.createMatch({ id: 'x', now: 0, seats: [{ ...seats()[0], level: 17 }, seats()[1]] });
  assert.equal(m.seats[0].level, 17);
  assert.equal(m.seats[1].level, null);
  const msg = R.stateMsg(m, 0, 0);
  assert.equal(msg.players[0].level, 17);
  assert.equal(msg.players[1].level, null);
  assert.ok(!('ticket' in msg.players[0]));
});

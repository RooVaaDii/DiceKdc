import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as R from '../js/online/referee.js';
import { T, MATCH, END, TAUNTS, ACTIONS, resultId } from '../js/online/proto.js';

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
  for (const a of ['tdb', 'undo', 'reset', 'rescue', 'playPower', undefined]) assert.equal(doIt(m, 0, a).why, 'action', String(a));
  // « Fion » est une intention connue : ici refusée parce qu'il n'y a pas 3 dés lancés
  assert.equal(doIt(m, 0, 'fion').why, 'fion');
  assert.equal(doIt(m, 1, 'fion').why, 'fion', 'hors tour : pas refusé pour le tour, mais pour la règle');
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
  let now = 2000;
  const play = (seat, a, extra) => doIt(m, seat, a, extra, now);
  while (m.phase === MATCH.playing && guard++ < 5000) {
    const g = m.game;
    if (m.fion) now = Math.max(now, m.fion.closeAt); // la fenêtre du « Fion » passe avant de garder ou d'encaisser
    const seat = g.current;
    if (!g.turn.roll) {
      m = play(seat, 'roll').m;
      continue;
    }
    if (!G.rollScores(g)) {
      const r = play(seat, 'farkle');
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
        const r = play(seat, 'toggle', { c: d.c });
        assert.equal(r.ok, true, r.why);
        m = r.m;
      }
      continue;
    }
    const r = play(seat, rand() < 0.45 ? 'bank' : 'keep');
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

test('revanche : les deux dans le délai, après la note, le gagnant commence', () => {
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
  assert.equal(two.m.game.starter, 0);
  assert.equal(two.m.game.current, 0);
  assert.deepEqual(two.m.game.players.map((p) => p.score), [0, 0]);
  assert.equal(two.m.over, null);
  assert.equal(R.resultBody({ ...R.resign(two.m, 0, 1800).m }).gameId, resultId(m.id, 2));
});

test('ménage : échéance après la fin, aucune pendant l\'attente « prêt » hors readyBy', () => {
  const m0 = R.createMatch({ id: 'x', now: 0, seats: seats() });
  assert.equal(R.nextDue(m0), T.ready);
  const over = R.noted(R.resign(started(1000, 0), 0, 2000).m, []);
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

/* ------------------------------------------------------------------ */
/* « Fion » en ligne (depuis PROTO 2)                                  */
/* ------------------------------------------------------------------ */

/**
 * La place 0 a gardé 1-1-1 (1000) par les intentions du duel ; il lui reste 3 dés, lancés sur `faces` (fabriqués :
 * on réécrit le lancer dans l'état, comme les tests du moteur). `keepAt` : heure de la relance (échéance keepAt + T.decide).
 */
function threeLeft(faces, { keepAt = 2000, first = 0 } = {}) {
  let m = started(1000, first);
  const seat = m.game.current;
  m = doIt(m, seat, 'roll').m;
  m.game.turn.roll = [1, 1, 1, 3, 4, 6].map((v, c) => ({ c, v }));
  for (const c of [0, 1, 2]) m = doIt(m, seat, 'toggle', { c }).m;
  const r = doIt(m, seat, 'keep', {}, keepAt);
  assert.equal(r.ok, true, r.why);
  m = r.m;
  assert.equal(m.game.turn.diceLeft, 3);
  m.game.turn.roll = m.game.turn.roll.map((d, i) => ({ ...d, v: faces[i] }));
  assert.equal(G.canCallFion(m.game), true);
  return m;
}

const fion = (m, seat, now = 5000, rr = rnd) => R.act(m, seat, { t: 'do', rev: m.rev, a: 'fion' }, now, rr);

test('Fion juste du lanceur : brelan, main chaude, dés relancés d\'une graine fraîche, rev + 1, horloge relancée', () => {
  const m = threeLeft([4, 2, 4]);
  m.strikes = [1, 1];
  const r = fion(m, 0, 5000, () => 424242);
  assert.equal(r.ok, true, r.why);
  assert.equal(r.ended, false);
  const g = r.m.game;
  assert.equal(g.current, 0, 'le lanceur garde la main');
  assert.equal(g.turn.points, 1000 + 400);
  assert.equal(g.turn.diceLeft, 6);
  assert.equal(g.turn.roll.length, 6, 'tous les dés relancés');
  assert.equal(g.last.type, 'fion');
  assert.equal(g.last.by, 0);
  assert.equal(g.last.face, 4);
  assert.equal(g.last.hot, true);
  assert.equal(r.m.rev, m.rev + 1);
  assert.equal(r.m.deadline, 5000 + T.decide, 'des dés ont été lancés : l\'horloge repart');
  assert.deepEqual(r.m.strikes, [0, 1], 'le lanceur a agi : sa série repart de 0');
  // les dés viennent de la graine fraîche, pas de celle de l'état
  assert.deepEqual(g.turn.roll, G.fion({ ...m.game, seed: 424242 }, 0).turn.roll);
  const other = fion({ ...m, game: { ...m.game, seed: 1 } }, 0, 5000, () => 424242);
  assert.deepEqual(other.m.game.turn.roll, g.turn.roll);
  assert.notEqual(m.game.seed, 424242);
  assert.equal(R.publicGame(g).seed, undefined);
  assert.equal(m.game.turn.diceLeft, 3, 'le duel reçu n\'est pas modifié');
});

test('Fion juste de l\'adversaire, hors de son tour : le lanceur perd son tour, au tour de l\'adversaire', () => {
  const m = threeLeft([5, 5, 2]);
  m.strikes = [1, 1];
  assert.equal(m.game.current, 0);
  const r = fion(m, 1);
  assert.equal(r.ok, true, r.why);
  const g = r.m.game;
  assert.equal(g.current, 1);
  assert.equal(g.players[0].score, 0, 'les 1000 du tour sont perdus');
  assert.equal(g.last.type, 'fion');
  assert.equal(g.last.by, 1);
  assert.equal(g.last.points, 1000);
  assert.equal(g.turn.roll, undefined, 'nouveau tour : rien de lancé');
  assert.equal(r.m.rev, m.rev + 1);
  assert.equal(r.m.deadline, 5000 + T.decide, 'nouveau tour : l\'horloge repart');
  assert.deepEqual(r.m.strikes, [1, 1], 'un Fion de l\'adversaire n\'efface aucune série de délais');
});

test('Fion à tort du lanceur : son tour est perdu', () => {
  const m = threeLeft([3, 4, 6]);
  const r = fion(m, 0);
  assert.equal(r.ok, true, r.why);
  assert.equal(r.m.game.current, 1);
  assert.equal(r.m.game.players[0].score, 0);
  assert.equal(r.m.game.last.wrong, true);
  assert.equal(r.m.deadline, 5000 + T.decide);
  // un brelan n'est pas une paire : à tort aussi
  assert.equal(fion(threeLeft([5, 5, 5]), 0).m.game.last.wrong, true);
});

test('Fion à tort de l\'adversaire : −500 sur son score (pas sous 0), le lanceur garde la main et son échéance', () => {
  const m = threeLeft([3, 4, 5]);
  m.game.players[1].score = 1200;
  m.strikes = [1, 0];
  const r = fion(m, 1, 6000);
  assert.equal(r.ok, true, r.why);
  const g = r.m.game;
  assert.equal(g.current, 0, 'le lanceur continue');
  assert.equal(g.turn.points, 1000);
  assert.deepEqual(g.turn.roll, m.game.turn.roll, 'rien n\'est relancé');
  assert.equal(g.players[1].score, 700);
  assert.equal(g.last.penalty, 500);
  assert.equal(r.m.rev, m.rev + 1);
  assert.equal(r.m.deadline, m.deadline, 'l\'échéance du lanceur ne bouge pas');
  assert.equal(r.m.deadline, 2000 + T.fionIn + T.fionFor + T.decide);
  assert.deepEqual(r.m.strikes, [1, 0], 'la série du lanceur reste');
  // pas sous 0
  const z = fion(threeLeft([3, 4, 5]), 1);
  assert.equal(z.m.game.players[1].score, 0);
  assert.equal(z.m.game.last.penalty, 0);
  // le lanceur peut ensuite jouer normalement (rev à jour)
  const c = r.m.game.turn.roll.find((d) => d.v === 5).c;
  assert.equal(doIt(r.m, 0, 'toggle', { c }).ok, true);
});

test('Fion refusé quand il n\'est pas recevable : début de tour, 4 dés restants, partie finie', () => {
  let m = started(1000, 0);
  assert.equal(fion(m, 0).why, 'fion', 'rien de lancé');
  m = doIt(m, 0, 'roll').m;
  m.game.turn.roll = [3, 3, 4, 2, 6, 6].map((v, c) => ({ c, v }));
  assert.equal(fion(m, 1).why, 'fion', '6 dés lancés');
  // 4 dés restants
  let four = doIt(started(1000, 0), 0, 'roll').m;
  four.game.turn.roll = [1, 1, 2, 3, 4, 6].map((v, c) => ({ c, v }));
  for (const c of [0, 1]) four = doIt(four, 0, 'toggle', { c }).m;
  four = doIt(four, 0, 'keep').m;
  assert.equal(four.game.turn.diceLeft, 4);
  four.game.turn.roll = four.game.turn.roll.map((d, i) => ({ ...d, v: [3, 3, 4, 6][i] }));
  assert.equal(fion(four, 0).why, 'fion');
  assert.equal(fion(four, 1).why, 'fion');
  // le duel refusé est rendu tel quel
  assert.equal(fion(four, 1).m, four);
  const three = threeLeft([5, 5, 2]);
  // partie finie
  const over = R.resign(three, 1, 3000).m;
  assert.equal(fion(over, 0).why, 'phase');
});

test('Fion : la course entre les deux places se joue au rev (le second est refusé)', () => {
  const m = threeLeft([6, 6, 2]);
  const msg = { t: 'do', rev: m.rev, a: 'fion' };
  // l'adversaire arrive le premier
  const a = R.act(m, 1, msg, 5000, rnd);
  assert.equal(a.ok, true);
  assert.equal(a.m.game.current, 1);
  const late = R.act(a.m, 0, msg, 5001, rnd);
  assert.equal(late.ok, false);
  assert.equal(late.why, 'rev');
  assert.equal(late.m, a.m);
  // le lanceur arrive le premier
  const b = R.act(m, 0, msg, 5000, rnd);
  assert.equal(b.ok, true);
  assert.equal(b.m.game.last.hot, true);
  assert.equal(R.act(b.m, 1, msg, 5001, rnd).why, 'rev');
});

test('Fion qui termine la partie : dernier tour du dernier joueur perdu, fin au score', () => {
  const m = threeLeft([2, 2, 3]);
  // la place 1 a atteint l'objectif en commençant : la place 0 joue son dernier tour
  m.game.starter = 1;
  m.game.finalRound = { by: 1 };
  m.game.players[1].score = 3200;
  const r = fion(m, 1);
  assert.equal(r.ok, true, r.why);
  assert.equal(r.ended, true);
  assert.equal(r.m.phase, MATCH.over);
  assert.equal(r.m.game.phase, 'over');
  assert.equal(r.m.over.reason, END.score);
  assert.equal(r.m.over.winner, 1);
  assert.equal(r.m.deadline, null);
  assert.equal(r.m.rev, m.rev + 2, 'l\'intention, puis la fin');
  // le lanceur qui a raison, lui, continue son dernier tour
  const go = fion(m, 0);
  assert.equal(go.ended, false);
  assert.equal(go.m.phase, MATCH.playing);
});

test('hors de son tour, seul « Fion » est recevable', () => {
  const m = threeLeft([4, 4, 1]);
  for (const a of ACTIONS.filter((x) => x !== 'fion')) assert.equal(doIt(m, 1, a, { c: 3 }).why, 'turn', a);
  assert.equal(fion(m, 1).ok, true);
});

test('revanche : le gagnant du duel commence (score, abandon, délais) ; égalité : l’autre joueur', () => {
  const next = (m) => R.askRematch(R.askRematch(R.noted(m, []), 0, m.endedAt + 1, rnd).m, 1, m.endedAt + 2, rnd).m.game.starter;
  // le dernier joueur rate son dernier tour : fin au score, a contre b
  const score = (a, b, starter) => {
    const m = started(1000, starter);
    m.game.current = 1 - starter;
    m.game.finalRound = { by: starter };
    m.game.players.forEach((p, k) => (p.score = [a, b][k]));
    const x = rollUntil(m, false);
    const r = doIt(x, 1 - starter, 'farkle');
    assert.equal(r.ended && r.m.over.reason, END.score, r.why);
    return r.m;
  };
  for (const s of [0, 1]) {
    assert.equal(next(score(3000, 100, s)), 0, 'score : place 0');
    assert.equal(next(score(100, 3000, s)), 1, 'score : place 1');
    assert.equal(next(score(3000, 3000, s)), 1 - s, 'égalité : rotation');
    for (const loser of [0, 1]) assert.equal(next(R.resign(started(1000, s), loser, 2000).m), 1 - loser, `abandon de la place ${loser}`);
    // deux délais dépassés de suite par la même place
    let m = started(1000, s);
    while (m.phase === MATCH.playing) m = R.tick(m, m.deadline).m;
    assert.equal(m.over.reason, END.timeout);
    assert.equal(next(m), m.over.winner, 'délais');
  }
});

/* ------------------------------------------------------------------ */
/* Fenêtre du « Fion » (PROTO 3)                                       */
/* ------------------------------------------------------------------ */

const OPEN = 2000 + T.fionIn; // threeLeft relance à 2000
const CLOSE = OPEN + T.fionFor;

test('fenêtre : ouverte 2,5 s après tout lancer de 3 dés, paire ou non, pendant 2 s ; annoncée aux deux places', () => {
  assert.equal(T.fionIn, 2500);
  assert.equal(T.fionFor, 2000);
  for (const faces of [[4, 4, 2], [2, 3, 4], [5, 5, 5]]) {
    const m = threeLeft(faces);
    for (const seat of [0, 1]) {
      assert.deepEqual(R.stateMsg(m, seat, 2000).fion, { in: 2500, for: 2000 });
      assert.deepEqual(R.stateMsg(m, seat, 3000).fion, { in: 1500, for: 2000 });
      assert.deepEqual(R.stateMsg(m, seat, OPEN + 500).fion, { in: 0, for: 1500 });
      assert.equal('fion' in R.stateMsg(m, seat, CLOSE), false);
    }
    // avant, juste avant, à la fermeture, après : refusé aux deux
    for (const seat of [0, 1]) {
      for (const at of [2000, OPEN - 1, CLOSE, CLOSE + 5000]) assert.equal(fion(m, seat, at).why, 'fion', `${faces} place ${seat} à ${at}`);
      for (const at of [OPEN, CLOSE - 1]) assert.equal(fion(m, seat, at).ok, true, `${faces} place ${seat} à ${at}`);
    }
  }
  // pas de fenêtre sur un autre lancer
  assert.equal('fion' in R.stateMsg(doIt(started(1000, 0), 0, 'roll').m, 0, 2000), false);
});

test('fenêtre : choisir puis rendre un dé ne ferme rien, ni pour l’un ni pour l’autre', () => {
  const m = threeLeft([5, 5, 2]);
  const c = m.game.turn.roll[0].c;
  const picked = doIt(m, 0, 'toggle', { c }, OPEN + 100).m;
  const back = doIt(picked, 0, 'toggle', { c }, OPEN + 200).m;
  for (const x of [picked, back])
    for (const seat of [0, 1]) {
      const r = fion(x, seat, OPEN + 300);
      assert.equal(r.ok, true, r.why);
      assert.equal(r.m.game.last.wrong, undefined, 'juste');
      assert.equal(r.m.fion, null, 'cri juste : fenêtre fermée');
    }
  // l'adversaire crie avec le rev d'avant ces gestes : recevable, pour l'état d'aujourd'hui
  const r = R.act(back, 1, { t: 'do', rev: m.rev, a: 'fion' }, OPEN + 300, rnd);
  assert.equal(r.ok, true, r.why);
  assert.equal(r.m.rev, back.rev + 1);
  assert.equal(r.m.game.current, 1);
  // mais pas avec un rev d'avant le lancer, ni un autre geste avec un vieux rev
  assert.equal(R.act(back, 1, { t: 'do', rev: m.rev - 1, a: 'fion' }, OPEN + 300, rnd).why, 'rev');
  assert.equal(R.act(back, 0, { t: 'do', rev: m.rev, a: 'toggle', c }, OPEN + 300, rnd).why, 'rev');
});

test('fenêtre : cri à tort de l’adversaire, une seule fois ; le lanceur garde ses dés choisis et peut encore crier', () => {
  const m = threeLeft([5, 3, 2]);
  m.game.players[1].score = 1200;
  const c = m.game.turn.roll.find((d) => d.v === 5).c;
  const picked = doIt(m, 0, 'toggle', { c }, 2500).m;
  const one = fion(picked, 1, OPEN + 10).m;
  assert.equal(one.game.players[1].score, 700);
  assert.deepEqual(one.game.turn.selection, [{ c, v: 5 }], 'le dé choisi reste choisi');
  assert.equal(one.deadline, m.deadline);
  const twice = fion(one, 1, OPEN + 20);
  assert.equal(twice.why, 'fion', 'double cri : refusé');
  assert.equal(twice.m.game.players[1].score, 700);
  // le cri du lanceur parti en même temps (rev d'avant) est refusé ; un cri fait en connaissance passe
  assert.equal(R.act(one, 0, { t: 'do', rev: picked.rev, a: 'fion' }, OPEN + 20, rnd).why, 'rev');
  const own = fion(one, 0, OPEN + 30);
  assert.equal(own.ok, true);
  assert.equal(own.m.game.last.wrong, true);
  assert.equal(own.m.game.current, 1);
  // le lancer suivant rouvre une fenêtre neuve
  const next = threeLeft([5, 3, 2]);
  assert.deepEqual(next.fion.wrong, [false, false]);
});

test('fenêtre : le lanceur choisit, mais ne garde, ne relance ni n’encaisse avant la fermeture ; ensuite plus aucun cri', () => {
  const m = threeLeft([5, 3, 2]);
  const c = m.game.turn.roll.find((d) => d.v === 5).c;
  const picked = doIt(m, 0, 'toggle', { c }, 2100);
  assert.equal(picked.ok, true, 'choisir est permis tout de suite');
  for (const at of [2100, OPEN, CLOSE - 1]) for (const a of ['keep', 'bank', 'farkle']) assert.equal(doIt(picked.m, 0, a, {}, at).why, 'fion-wait', `${a} à ${at}`);
  assert.equal(doIt(picked.m, 0, 'bank', {}, CLOSE).ok, true);
  assert.equal(doIt(picked.m, 0, 'keep', {}, CLOSE).ok, true);
  assert.equal(fion(picked.m, 1, CLOSE).why, 'fion');
  // rien ne marque : même attente (elle ne dit rien du lancer), puis le tour passe
  const dead = threeLeft([2, 3, 4]);
  assert.equal(doIt(dead, 0, 'farkle', {}, OPEN).why, 'fion-wait');
  const r = doIt(dead, 0, 'farkle', {}, CLOSE);
  assert.equal(r.ok, true, r.why);
  assert.equal(r.m.fion, null);
  // abandonner reste possible pendant l'attente
  assert.equal(R.resign(dead, 0, OPEN).m.fion, null);
});

test('fenêtre : l’échéance du lanceur commence à la fermeture', () => {
  const m = threeLeft([5, 3, 2]);
  assert.equal(m.deadline, CLOSE + T.decide);
  assert.equal(R.nextDue(m), CLOSE + T.decide);
  assert.equal(R.tick(m, 2000 + T.decide).changed, false);
  const t = R.tick(m, CLOSE + T.decide);
  assert.equal(t.m.game.last.type, 'timeout');
  assert.equal(t.m.fion, null);
  // « Fion » juste du lanceur : six dés relancés, pas de nouvelle fenêtre, horloge normale
  const hot = fion(threeLeft([4, 4, 2]), 0, OPEN);
  assert.equal(hot.m.fion, null);
  assert.equal(hot.m.deadline, OPEN + T.decide);
});

test('fenêtre : duel d’avant PROTO 3 (sans champ fion) : il se joue, sans cri', () => {
  const m = threeLeft([5, 5, 2]);
  delete m.fion;
  assert.equal(fion(m, 1).why, 'fion');
  assert.equal('fion' in R.stateMsg(m, 0, 5000), false);
  assert.equal(doIt(m, 0, 'toggle', { c: m.game.turn.roll[0].c }).ok, true);
});

test('résultat pas encore enregistré : duel gardé 24 h, essais espacés ; enregistré : ménage normal', () => {
  const over = R.resign(started(1000, 0), 0, 2000).m;
  assert.equal(R.unsaved(over), true);
  assert.equal(R.sweepDue(over), 2000 + T.keep);
  assert.equal(T.keep, 24 * 3600_000);
  let m = over;
  const waits = [];
  for (let k = 0; k < 12; k++) {
    m = R.retryLater(m, 10_000);
    waits.push(m.retryAt - 10_000);
  }
  assert.deepEqual(waits.slice(0, 4), [5000, 10_000, 20_000, 40_000]);
  assert.equal(waits.at(-1), T.retryMax);
  const done = R.noted(m, []);
  assert.equal('retryAt' in done || 'tries' in done, false);
  assert.equal(R.unsaved(done), false);
  assert.equal(R.sweepDue(done), done.sweepAt);
  const cancelled = R.resign(R.createMatch({ id: 'x', now: 0, seats: seats() }), 0, 10).m;
  assert.equal(R.sweepDue(cancelled), 10 + T.sweep, 'duel annulé : rien à enregistrer');
});

/* ------------------------------------------------------------------ */
/* Provocations (PROTO 2)                                              */
/* ------------------------------------------------------------------ */

test('provocations : id connu, partie en cours ou finie, délai entre deux d\'une même place ; le duel ne bouge pas', () => {
  const m = started(1000, 0);
  const copy = JSON.stringify(m);
  for (const id of TAUNTS) assert.equal(R.taunt(m, 0, id, 2000, null).ok, true, id);
  assert.equal(R.taunt(m, 1, 'rire', 2000, undefined).ok, true, 'aucune avant');
  assert.equal(R.taunt(m, 0, 'inconnu', 2000, null).why, 'id');
  assert.equal(R.taunt(m, 0, undefined, 2000, null).why, 'id');
  assert.equal(R.taunt(m, 0, ['rire'], 2000, null).why, 'id');
  assert.equal(R.taunt(m, 0, 'toString', 2000, null).why, 'id');
  assert.equal(R.taunt(m, 2, 'rire', 2000, null).why, 'seat');
  // trop tôt, puis juste à temps
  assert.equal(R.taunt(m, 0, 'rire', 2000 + T.taunt - 1, 2000).why, 'soon');
  assert.equal(R.taunt(m, 0, 'rire', 2000 + T.taunt, 2000).ok, true);
  // délai passé en paramètre (wrangler dev)
  assert.equal(R.taunt(m, 0, 'rire', 2100, 2000, { ...T, taunt: 50 }).ok, true);
  assert.equal(JSON.stringify(m), copy, 'ni rev ni stockage');
  // phases
  const ready = R.createMatch({ id: 'x', now: 0, seats: seats() });
  assert.equal(R.taunt(ready, 0, 'rire', 10, null).why, 'phase', 'pas pendant l\'attente « prêt »');
  const cancelled = R.resign(ready, 0, 10).m;
  assert.equal(R.taunt(cancelled, 0, 'rire', 20, null).why, 'phase', 'pas dans un duel annulé');
  const over = R.resign(m, 1, 3000).m;
  assert.equal(R.taunt(over, 1, 'salut', 3100, null).ok, true, 'sur l\'écran de fin');
  assert.equal(R.taunt(null, 0, 'rire', 0, null).why, 'phase');
});

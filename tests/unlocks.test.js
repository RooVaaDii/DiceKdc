import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../js/unlocks.js';

const row = (o) => ({ mode: 'classic', n: 2, score: 2000, win: true, i: 0, ps: [{ name: 'A', score: 2000 }, { name: 'B', score: 500 }], ...o });

test('factsOf : parties, victoires, bots, série', () => {
  const rows = [
    row({}),
    row({ ps: [{ name: 'A' }, { name: 'X', bot: 'rusé' }, { name: 'Y', bot: 'rusé' }, { name: 'Z', bot: 'rusé' }], n: 4 }),
    row({ win: false }),
    row({ mode: 'powers' }),
  ];
  const f = U.factsOf(rows, { peak: 420, feats: ['c-fight', 'nimporte'] });
  assert.equal(f.games, 4);
  assert.equal(f.wins, 3);
  assert.equal(f.botWins, 1);
  assert.equal(f.botsBeaten, 3);
  assert.equal(f.streak, 2);
  assert.equal(f.powersWins, 1);
  assert.equal(f.peak, 420);
  assert.equal(f['c-fight'], 1);
  assert.equal(f.nimporte, undefined);
});

test('unlockedOf et progressOf', () => {
  const f = { peak: 410, games: 5, wins: 1, botWins: 1, botsBeaten: 3 };
  const got = U.unlockedOf(f);
  for (const id of ['tr350', 'tr400', 'g5', 'w1', 'b1', 'b3']) assert.ok(got.includes(id), id);
  assert.ok(!got.includes('tr450'));
  assert.deepEqual(U.progressOf(U.RULE.g10, f), { cur: 5, goal: 10, done: false });
  assert.deepEqual(U.progressOf(U.RULE.g5, f), { cur: 5, goal: 5, done: true });
});

test('chaque pièce verrouillée renvoie à un palier connu', () => {
  for (const kind of U.PART_KINDS) for (const p of U.PARTS[kind]) if (p.need) assert.ok(U.RULE[p.need], `${kind}:${p.id}`);
  assert.ok(U.rewardsOf('g50').some((r) => r.kind === 'frame' && r.id === 'or'));
});

test('defaultLook : la même bannière pour tous, valide sans aucun palier', () => {
  const a = U.defaultLook('Aldric');
  assert.deepEqual(a, U.defaultLook('Zoé'));
  assert.deepEqual(U.cleanLook(a, new Set()), a);
});

test('têtes : six libres, les autres débloquées par un palier existant ; récompenses listées', () => {
  assert.equal(U.FREE_HEADS.length, 6);
  for (const h of U.HEAD_UNLOCKS) if (h.need) assert.ok(U.RULE[h.need], h.id);
  assert.ok(U.ownsHead('chevalier', new Set()));
  assert.ok(!U.ownsHead('roi', new Set()));
  assert.ok(U.ownsHead('roi', new Set(['tr500'])));
  assert.ok(U.rewardsOf('w1').some((r) => r.kind === 'head' && r.id === 'mage'));
});

test('cleanLook : refuse les pièces inconnues, signale les verrouillées, borne les médailles', () => {
  const base = U.defaultLook('Zoé');
  assert.equal(U.cleanLook(null), null);
  assert.equal(U.cleanLook({ ...base, frame: 'diamant' }), null);
  assert.deepEqual(U.cleanLook({ ...base, frame: 'or' }, new Set()), { locked: ['frame:or'] });
  assert.equal(U.cleanLook({ ...base, frame: 'or' }, new Set(['g50'])).frame, 'or');
  assert.deepEqual(U.cleanLook({ ...base, medals: ['w1'] }, new Set()), { locked: ['medal:w1'] });
  assert.equal(U.cleanLook({ ...base, medals: ['w1', 'g5', 'b1', 'tr350'] }, new Set(['w1', 'g5', 'b1', 'tr350'])), null);
  assert.deepEqual(U.cleanLook({ ...base, medals: ['w1', 'w1'] }, new Set(['w1'])).medals, ['w1']);
});

test('lookOf : armoiries du profil si valides, sinon celles du nom', () => {
  const look = { ...U.defaultLook('A'), frame: 'fer' };
  assert.equal(U.lookOf('A', { look, unlocks: ['x-streak3'] }).frame, 'fer');
  assert.deepEqual(U.lookOf('A', { look, unlocks: [] }), U.defaultLook('A'));
});

test('levelOf : niveau et expérience', () => {
  assert.deepEqual(U.levelOf({ games: 0, wins: 0, unlocks: [] }), { level: 1, xp: 0, need: 400 });
  assert.deepEqual(U.levelOf({ games: 4, wins: 0, unlocks: [] }), { level: 2, xp: 0, need: 500 });
  const l = U.levelOf({ games: 100, wins: 60, unlocks: Array(20).fill('x') });
  assert.ok(l.level > 10 && l.xp < l.need);
});

test('sceaux : la liste du profil suit celle de la campagne', async () => {
  const D = await import('../js/campaign/data.js');
  assert.deepEqual([...U.SEAL_IDS].sort(), Object.keys(D.SEALS).sort());
  assert.deepEqual(U.sealsOfFeats(['c-fight', 's-heroique', 's-inconnu']), ['heroique']);
  const f = U.factsOf([], { feats: ['s-heroique'] });
  assert.equal(f['s-heroique'], undefined); // un sceau ne compte pour aucun palier
});

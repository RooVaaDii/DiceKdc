import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gameStats, cleanStats, summarize } from '../js/stats.js';

const game = {
  log: [
    { r: 1, p: 0, t: 'bank', pts: 300, total: 300, k: 1, left: 3, hot: 0 },
    { r: 1, p: 1, t: 'tdb', by: 1, from: 0, pts: 250, total: 250 }, // Bert dit « Trou de bite » sur le lancer d'Ana
    { r: 2, p: 0, t: 'tdb', by: 0, pts: 0, total: 300 }, // Ana le dit sur son propre lancer
    { r: 2, p: 0, t: 'fion', by: 0, face: 4, pts: 0, total: 300 }, // Ana : fion sur son lancer
    { r: 2, p: 0, t: 'farkle', fion: 1, pts: 200, total: 300, k: 2, hot: 0 }, // Bert crie fion sur Ana
    { r: 3, p: 1, t: 'fion-wrong', pts: 250, total: 0 }, // Bert crie à tort
    { r: 3, p: 1, t: 'farkle', fion: 1, wrong: true, pts: 0, total: 0, k: 1, hot: 0 }, // Bert à tort sur son lancer
  ],
};

test('stats : règles orales dites, subies, criées à tort', () => {
  const a = gameStats(game, 0);
  assert.deepEqual({ ot: a.ot, os: a.os, of: a.of, ofs: a.ofs, ofw: a.ofw }, { ot: 1, os: 1, of: 1, ofs: 1, ofw: undefined });
  const b = gameStats(game, 1);
  assert.deepEqual({ ot: b.ot, of: b.of, ofw: b.ofw, os: b.os }, { ot: 1, of: 1, ofw: 2, os: undefined });
  assert.deepEqual(cleanStats(a), a);
  assert.equal(cleanStats({ ...a, ot: -1 }), null);
  const s = summarize([a, b, cleanStats({ t: 1, b: 1, f: 0, bt: 50, bp: 50, k: 0, lf: 5, h: 0 })]);
  assert.deepEqual(s.oral, { tdb: 2, tdbHit: 1, fion: 2, fionHit: 1, fionWrong: 2 });
});

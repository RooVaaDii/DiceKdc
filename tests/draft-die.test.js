import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as BOT from '../js/bot.js';
import { POWER_DIE, POWER_IDS, DIE_STYLES, powerColor, drawHand } from '../js/powers.js';

const rngOf = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

test('chaque pouvoir a son dé : 7 par matière', () => {
  for (const st of DIE_STYLES) assert.equal(POWER_IDS.filter((id) => POWER_DIE[id] === st).length, 7);
  assert.equal(POWER_DIE.dragon, 'obsidian');
  assert.equal(POWER_DIE.mage, 'amber');
  assert.equal(powerColor('dragon'), 0);
  assert.equal(powerColor('mage'), 4);
});

test('la main du tirage contient toujours les trois dés', () => {
  for (let k = 1; k < 300; k++) {
    const h = drawHand(5, [], DIE_STYLES, rngOf(k));
    assert.equal(new Set(h).size, 5);
    assert.equal(new Set(h.map((id) => POWER_DIE[id])).size >= 3, true);
  }
});

test('tirage : un pouvoir par dé, toujours sur sa couleur ; la relance garde les dés manquants', () => {
  for (let k = 1; k < 120; k++) {
    let g = G.newGame({ names: ['A', 'B'], mode: 'powers', rng: rngOf(k) });
    const d = g.draft;
    const a = d.hand[0];
    g = G.draftToggle(g, a);
    assert.equal(g.draft.colors[a], powerColor(a));
    const twin = g.draft.hand.find((id) => id !== a && POWER_DIE[id] === POWER_DIE[a]);
    if (twin) assert.equal(G.draftToggle(g, twin), g, 'même dé refusé');
    g = G.draftReroll(g, rngOf(k + 7));
    const open = new Set(g.draft.hand.filter((id) => id !== a).map((id) => POWER_DIE[id]));
    for (const st of DIE_STYLES) if (st !== POWER_DIE[a]) assert.ok(open.has(st), 'dé manquant dans la relance');
    // un bot finit toujours son tirage
    let n = 0;
    while (g.phase === 'draft' && n++ < 20) {
      const m = BOT.nextMove({ ...g, players: g.players.map((p) => ({ ...p, bot: 'normal' })) });
      g = G[m.fn](g, ...m.args, rngOf(k));
    }
    assert.equal(g.phase, 'playing');
    for (const p of g.players) for (const pw of p.powers) assert.equal(pw.c, powerColor(pw.id));
  }
});

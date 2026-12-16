import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import { stylesFor, poweredColors, styleOf, marksFor, AFFINITY, SPECIAL_ORDER, STYLE_NAMES, TINTS } from '../js/dice-styles.js';
import { COLOR_NAMES } from '../js/powers.js';

// partie Pouvoirs en jeu dont le joueur 0 a des pouvoirs sur les couleurs données
function powersGame(colors, { diceCount = 6, virtual = true, others = [2, 3, 5] } = {}) {
  const g = G.newGame({ names: ['Mahaut', 'Gauvain'], diceCount, mode: 'powers', virtual, rng: () => 0.1 });
  g.phase = 'playing';
  g.draft = null;
  g.players[0].powers = colors.map((c, i) => ({ id: ['tricheur', 'heraut', 'plombe'][i], c, used: false }));
  g.players[1].powers = others.filter((c) => c < diceCount).map((c, i) => ({ id: ['forgeron', 'fou', 'mage'][i], c, used: false }));
  return g;
}
const count = (arr, s) => arr.filter((x) => x === s).length;

test('styles : tables cohérentes avec les couleurs et Dice3D', () => {
  assert.deepEqual(STYLE_NAMES, ['bone', 'marble', 'obsidian', 'amber']);
  assert.equal(COLOR_NAMES[0], 'noir');
  assert.equal(COLOR_NAMES[1], 'gris');
  assert.equal(COLOR_NAMES[4], 'jaune');
  assert.deepEqual(AFFINITY, { 0: 'obsidian', 1: 'marble', 4: 'amber' });
  assert.deepEqual(SPECIAL_ORDER, ['marble', 'obsidian', 'amber']);
  assert.equal(TINTS.length, COLOR_NAMES.length);
});

test('styles : Classique 6 dés, noir/gris/jaune décoratifs, le reste en os', () => {
  const g = G.newGame({ names: ['A', 'B'], diceCount: 6, virtual: true });
  assert.deepEqual(stylesFor(g), ['obsidian', 'marble', 'bone', 'bone', 'amber', 'bone']);
});

test('styles : Classique 5 dés, 2 os + 3 spéciaux', () => {
  const g = G.newGame({ names: ['A', 'B'], diceCount: 5, virtual: true });
  const s = stylesFor(g);
  assert.deepEqual(s, ['obsidian', 'marble', 'bone', 'bone', 'amber']);
  assert.equal(count(s, 'bone'), 2);
});

test('styles : Classique avec de vrais dés, même correspondance', () => {
  const g = G.newGame({ names: ['A', 'B'], diceCount: 6 });
  assert.ok(!g.virtual);
  assert.deepEqual(stylesFor(g), ['obsidian', 'marble', 'bone', 'bone', 'amber', 'bone']);
});

test('styles : Pouvoirs, les trois couleurs d’affinité gardent leur matière', () => {
  const g = powersGame([0, 1, 4]);
  assert.deepEqual(stylesFor(g, 0), ['obsidian', 'marble', 'bone', 'bone', 'amber', 'bone']);
});

test('styles : Pouvoirs, aucune affinité → marbre, obsidienne, ambre par couleur croissante', () => {
  const g = powersGame([5, 2, 3]);
  assert.deepEqual(stylesFor(g, 0), ['bone', 'bone', 'marble', 'obsidian', 'bone', 'amber']);
});

test('styles : Pouvoirs, affinités d’abord, puis les matières restantes', () => {
  // noir (affinité obsidienne) + violet + vert : marbre puis ambre pour 3 et 5
  assert.deepEqual(stylesFor(powersGame([0, 3, 5]), 0), ['obsidian', 'bone', 'bone', 'marble', 'bone', 'amber']);
  // gris + jaune + blanc : le blanc prend l'obsidienne restante
  assert.deepEqual(stylesFor(powersGame([4, 2, 1]), 0), ['bone', 'marble', 'obsidian', 'bone', 'amber', 'bone']);
  // jaune + violet + vert : marbre, obsidienne
  assert.deepEqual(stylesFor(powersGame([4, 3, 5]), 0), ['bone', 'bone', 'bone', 'marble', 'amber', 'obsidian']);
});

test('styles : Pouvoirs, les dés non pipés sont en os, même noir/gris/jaune', () => {
  const s = stylesFor(powersGame([2, 3, 5]), 0);
  assert.equal(s[0], 'bone');
  assert.equal(s[1], 'bone');
  assert.equal(s[4], 'bone');
  assert.equal(count(s, 'bone'), 3);
  assert.equal(new Set(s.filter((x) => x !== 'bone')).size, 3);
});

test('styles : Pouvoirs 5 dés, 2 os + 3 spéciaux', () => {
  const g = powersGame([0, 2, 3], { diceCount: 5, others: [1, 4] });
  const s = stylesFor(g, 0);
  assert.equal(s.length, 5);
  assert.deepEqual(s, ['obsidian', 'bone', 'marble', 'amber', 'bone']);
  assert.equal(count(s, 'bone'), 2);
});

test('styles : Pouvoirs, chaque joueur voit ses propres dés pipés', () => {
  const g = powersGame([0, 1, 4], { others: [2, 3, 5] });
  assert.deepEqual(stylesFor(g, 1), ['bone', 'bone', 'marble', 'obsidian', 'bone', 'amber']);
  g.current = 1;
  assert.deepEqual(stylesFor(g), stylesFor(g, 1));
  assert.equal(styleOf(g, 5), 'amber');
});

test('styles : Pouvoirs avec de vrais dés, mêmes matières pour les dés pipés', () => {
  const g = powersGame([1, 3, 5], { virtual: false });
  assert.ok(!g.virtual);
  assert.deepEqual(stylesFor(g, 0), ['bone', 'marble', 'bone', 'obsidian', 'bone', 'amber']);
});

test('styles : pendant le tirage, les cartes gardées montrent leur dé pipé', () => {
  let g = G.newGame({ names: ['A', 'B'], mode: 'powers', virtual: true, rng: () => 0 });
  const [a, b] = g.draft.hand;
  g = G.draftToggle(g, a, () => 0);
  g = G.draftToggle(g, b, () => 0);
  const cols = poweredColors(g, g.draft.player);
  assert.equal(cols.length, 2);
  const s = stylesFor(g, g.draft.player);
  assert.equal(s.filter((x) => x !== 'bone').length, 2);
  // freeColor préfère noir, gris, jaune : affinités respectées
  for (const c of cols) assert.equal(s[c], AFFINITY[c]);
  // un autre joueur (pas encore de pouvoirs) : tout en os
  assert.ok(stylesFor(g, 1).every((x) => x === 'bone'));
});

test('styles : état vide ou ancien, jamais d’exception', () => {
  assert.deepEqual(stylesFor(null), ['obsidian', 'marble', 'bone', 'bone', 'amber', 'bone']);
  const g = powersGame([]);
  assert.ok(stylesFor(g, 0).every((x) => x === 'bone'));
  assert.deepEqual(poweredColors({ mode: 'powers', diceCount: 6, players: [{}] }, 0), []);
});

test('marques : Pouvoirs, l’id du pouvoir sur le dé qui le porte, null ailleurs', () => {
  const g = powersGame([0, 1, 4]);
  assert.deepEqual(marksFor(g, 0), ['tricheur', 'heraut', null, null, 'plombe', null]);
  assert.deepEqual(marksFor(g, 1), [null, null, 'forgeron', 'fou', null, 'mage']);
  g.current = 1;
  assert.deepEqual(marksFor(g), marksFor(g, 1));
});

test('marques : un pouvoir utilisé garde sa marque ; Classique sans marque', () => {
  const g = powersGame([1, 3, 5]);
  g.players[0].powers[0].used = true;
  assert.equal(marksFor(g, 0)[1], 'tricheur');
  const c = G.newGame({ names: ['A', 'B'], diceCount: 6, virtual: true });
  assert.deepEqual(marksFor(c), [null, null, null, null, null, null]);
  assert.deepEqual(marksFor(null), [null, null, null, null, null, null]);
  assert.equal(marksFor(powersGame([0, 1, 4], { diceCount: 5 }), 0).length, 5);
});

test('marques : pendant le tirage, les cartes gardées marquent leur dé', () => {
  let g = G.newGame({ names: ['A', 'B'], mode: 'powers', virtual: true, rng: () => 0 });
  const [a] = g.draft.hand;
  g = G.draftToggle(g, a, () => 0);
  const m = marksFor(g, g.draft.player);
  assert.equal(m.filter(Boolean).length, 1);
  assert.equal(m[g.draft.colors[a]], a);
});

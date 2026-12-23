import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import { scorePowered, drawPowers, POWER_IDS, POWERS, angelSave, usuryBonus } from '../js/powers.js';

const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };
const pw = (map) => (c) => map[c] ?? null;
const sel = (...pairs) => pairs.map(([c, v]) => ({ c, v }));

test('tirage : n pouvoirs distincts, hors exclus', () => {
  const d = drawPowers(5, ['jumeau', 'fou']);
  assert.equal(d.length, 5);
  assert.equal(new Set(d).size, 5);
  assert.ok(!d.includes('jumeau') && !d.includes('fou'));
  assert.equal(POWER_IDS.length, 21);
});

test('score sans pouvoir = score classique', () => {
  const r = scorePowered(sel([0, 1], [1, 1], [2, 1]), pw({}));
  assert.equal(r.points, 1000);
  assert.ok(r.valid);
});

test('Jumeau : compte pour deux dés', () => {
  assert.equal(scorePowered(sel([3, 1]), pw({ 3: 'jumeau' })).points, 200);
  const r = scorePowered(sel([3, 4], [0, 4]), pw({ 3: 'jumeau' }));
  assert.ok(r.valid);
  assert.equal(r.points, 400); // brelan de 4
  assert.ok(r.tags.includes('Jumeau'));
  // inutile : ne gâche pas une suite
  assert.equal(scorePowered(sel([0, 1], [1, 2], [2, 3], [3, 4], [4, 5]), pw({ 2: 'jumeau' })).points, 500);
});

test('Fou : sur un 6, joker', () => {
  const r = scorePowered(sel([0, 6], [1, 2], [2, 2]), pw({ 0: 'fou' }));
  assert.equal(r.points, 200); // brelan de 2
  assert.equal(scorePowered(sel([0, 6]), pw({ 0: 'fou' })).points, 100); // seul : un 1
  assert.equal(scorePowered(sel([0, 4]), pw({ 0: 'fou' })).valid, false);
});

test('Seigneur : double sa combinaison de 3 dés ou plus', () => {
  assert.equal(scorePowered(sel([0, 3], [1, 3], [2, 3]), pw({ 1: 'seigneur' })).points, 600);
  assert.equal(scorePowered(sel([0, 1]), pw({ 0: 'seigneur' })).points, 100);
});

test('Alchimiste et Porte-bonheur', () => {
  assert.equal(scorePowered(sel([4, 2]), pw({ 4: 'alchimiste' })).points, 100);
  const r = scorePowered(sel([5, 3], [1, 1]), pw({ 5: 'porte' }));
  assert.ok(r.valid);
  assert.equal(r.points, 150);
  assert.equal(scorePowered(sel([5, 3], [1, 4]), pw({ 5: 'porte' })).valid, false);
});

test('Ange (tout le tour) et arrondi de l\'Usurier', () => {
  assert.equal(angelSave(750), 750);
  assert.equal(usuryBonus(450), 90);
});

function drafted() {
  // 2 joueurs, tirages déterministes
  let g = G.newGame({ names: ['A', 'B'], mode: 'powers', rng: seq(0) });
  assert.equal(g.phase, 'draft');
  assert.equal(g.draft.hand.length, 5);
  return g;
}

test('tirage en début de partie : garder 3, relancer deux fois après en avoir verrouillé 1 ou 2', () => {
  let g = drafted();
  const [a, b, c] = g.draft.hand;
  assert.equal(G.canDraftReroll(g), false);
  g = G.draftToggle(g, a, seq(0));
  assert.equal(G.canDraftReroll(g), true);
  const before = g.draft.hand.slice();
  g = G.draftReroll(g, seq(0));
  assert.equal(g.draft.hand[0], a);
  assert.ok(g.draft.hand.slice(1).every((id) => !before.includes(id)));
  assert.equal(G.rerollsLeft(g), 1);
  assert.equal(G.canDraftReroll(g), true); // seconde relance
  const mid = g.draft.hand.slice();
  g = G.draftReroll(g, seq(0.5));
  assert.equal(g.draft.hand[0], a);
  assert.ok(g.draft.hand.slice(1).every((id) => !mid.includes(id)));
  assert.equal(G.rerollsLeft(g), 0);
  assert.equal(G.canDraftReroll(g), false);
  // ancienne partie (booléen) : plus de relance
  assert.equal(G.rerollsLeft({ ...g, draft: { ...g.draft, rerolls: undefined, rerolled: true } }), 0);
  g = G.draftToggle(g, g.draft.hand[1], seq(0));
  g = G.draftToggle(g, g.draft.hand[2], seq(0));
  assert.equal(G.draftToggle(g, g.draft.hand[3]), g); // pas plus de 3
  const colors = Object.values(g.draft.colors);
  assert.equal(new Set(colors).size, 3);
  // changer la couleur d'un pouvoir : une couleur libre
  const g2 = G.draftColor(g, a);
  assert.ok(!Object.entries(g2.draft.colors).some(([id, col]) => id !== a && col === g2.draft.colors[a]));
  g = G.draftConfirm(g);
  assert.equal(g.players[0].powers.length, 3);
  assert.equal(g.phase, 'draft');
  assert.equal(g.draft.player, 1);
  for (const id of g.draft.hand.slice(0, 3)) g = G.draftToggle(g, id);
  g = G.draftConfirm(g);
  assert.equal(g.phase, 'playing');
  assert.equal(g.players[1].powers.length, 3);
  void b; void c;
});

function playing(powersA) {
  let g = G.newGame({ names: ['A', 'B'], mode: 'powers' });
  g = { ...g, phase: 'playing', draft: null };
  g.players[0].powers = powersA.map(([id, c]) => ({ id, c, used: false }));
  g.players[1].powers = [];
  return g;
}

test('saisie par couleur : un dé de couleur une seule fois, pouvoirs appliqués', () => {
  let g = playing([['jumeau', 3]]);
  g = G.addDie(g, 1, 3);
  assert.equal(G.addDie(g, 5, 3), g); // déjà pris
  assert.equal(G.selectionInfo(g).points, 200);
  g = G.keepAndReroll(g);
  assert.equal(g.turn.diceLeft, 5);
  assert.ok(!G.handColors(g).includes(3));
  assert.equal(G.addDie(g, 1, 3), g); // mis de côté
  assert.deepEqual(g.turn.aside[0].colors, [3]);
  assert.deepEqual(g.last.colors, [3]);
});

test('Usurier : +20 % si son dé a marqué dans le tour', () => {
  let g = playing([['usurier', 0]]);
  g = G.addDie(g, 1, 0);
  g = G.keepAndReroll(g);
  g = G.addDie(g, 5, 1);
  assert.deepEqual(G.bankGain(g), { total: 180, bonus: 30 });
  g = G.bank(g);
  assert.equal(g.players[0].score, 180);
  assert.equal(g.last.bonus, 30);
});

test('Ange gardien et Sorcière quand rien ne marque', () => {
  let g = playing([['ange', 0], ['sorciere', 1]]);
  g = G.addDie(g, 1, 2); g = G.addDie(g, 1, 3); g = G.addDie(g, 1, 4);
  g = G.keepAndReroll(g); // 1000 au tour
  assert.deepEqual(G.rescues(g).map((r) => r.id), ['ange', 'sorciere']);
  const witch = G.rescue(g, 'sorciere');
  assert.equal(witch.current, 0);
  assert.equal(witch.turn.diceLeft, 6);
  assert.equal(witch.turn.points, 1000);
  assert.deepEqual(G.rescues(witch).map((r) => r.id), ['ange']); // Sorcière : 1× par tour
  assert.ok(G.powerSpent(witch, 0, 'sorciere'));
  const angel = G.rescue(g, 'ange');
  assert.equal(angel.players[0].score, 1000);
  assert.equal(angel.current, 1);
  assert.equal(angel.log.at(-1).save, 'ange');
  // dé de l'Ange déjà mis de côté : pas de sauvetage
  let h = playing([['ange', 0]]);
  h = G.addDie(h, 1, 0);
  h = G.keepAndReroll(h);
  assert.deepEqual(G.rescues(h), []);
  // la Sorcière revient au tour suivant
  let w = G.farkle(G.rescue(G.keepAndReroll(G.addDie(playing([['sorciere', 1]]), 1, 0)), 'sorciere'));
  w = G.farkle(w); // B
  assert.ok(!G.powerSpent(w, 0, 'sorciere'));
  assert.deepEqual(G.rescues(w).map((r) => r.id), ['sorciere']);
});

test('Tricheur (1× par tour) et Plombé (1× par partie)', () => {
  let g = playing([['tricheur', 0], ['plombe', 1]]);
  g = G.togglePower(g, 'tricheur');
  assert.ok(G.powerSpent(g, 0, 'tricheur'));
  g = G.togglePower(g, 'plombe');
  assert.ok(G.powerSpent(g, 0, 'plombe'));
  g = G.addDie(g, 5, 2);
  g = G.bank(g);
  g = G.farkle(g); // B
  assert.ok(!G.powerSpent(g, 0, 'tricheur'));
  assert.ok(G.powerSpent(g, 0, 'plombe'));
});

test('revanche en mode pouvoirs : nouveau tirage', () => {
  const g = G.rematch(playing([['fou', 0]]));
  assert.equal(g.mode, 'powers');
  assert.equal(g.phase, 'draft');
  assert.equal(g.draft.player, 1);
});

test('rareté : les communs sortent bien plus souvent que les légendaires', () => {
  let seed = 7;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const count = { commun: 0, peu: 0, rare: 0, legend: 0 };
  for (let i = 0; i < 4000; i++) count[POWERS[drawPowers(1, [], rng)[0]].rarity]++;
  assert.ok(count.commun > count.peu && count.peu > count.rare && count.rare > count.legend, JSON.stringify(count));
  assert.ok(count.legend > 250 && count.legend < 600, JSON.stringify(count));
  // tirage de 5 : toujours distinct, même avec un hasard bloqué
  assert.equal(new Set(drawPowers(5, [], () => 0.99)).size, 5);
  assert.equal(new Set(drawPowers(21, [], () => 0)).size, 21);
});

test('nouveaux pouvoirs de score', () => {
  assert.equal(scorePowered(sel([0, 4]), pw({ 0: 'forgeron' })).points, 50);
  assert.equal(scorePowered(sel([0, 1]), pw({ 0: 'prieur' })).points, 200);
  assert.equal(scorePowered(sel([0, 5], [1, 1]), pw({ 0: 'prieur' })).points, 200);
  assert.equal(scorePowered(sel([0, 1]), pw({ 0: 'percepteur' })).points, 150);
  assert.equal(scorePowered(sel([0, 3]), pw({ 0: 'percepteur' })).valid, false);
  assert.equal(scorePowered(sel([0, 2], [1, 2], [2, 2]), pw({ 0: 'chevalier' })).points, 400);
  const suite = sel([0, 1], [1, 2], [2, 3], [3, 4], [4, 5]);
  assert.equal(scorePowered(suite, pw({ 2: 'menestrel' })).points, 750);
  assert.equal(scorePowered(sel([0, 6], [1, 1]), pw({ 0: 'mage' })).points, 200); // 6 → 1 (le 6 et le 1 se touchent)
  assert.equal(scorePowered(sel([0, 4], [1, 5], [2, 5]), pw({ 0: 'mage' })).points, 500); // 4 → 5 : brelan
  assert.equal(scorePowered(sel([0, 3]), pw({ 0: 'mage' })).valid, false); // 3 → 2 ou 4 : rien
  assert.equal(scorePowered(sel([0, 1], [1, 5]), pw({ 0: 'dragon' })).points, 300);
  assert.equal(scorePowered(sel([0, 1], [1, 1], [2, 1]), pw({ 1: 'dragon' })).points, 2000);
});

test('Voleur : 300 points pris au meneur, une fois', () => {
  let g = playing([['voleur', 0]]);
  assert.equal(G.togglePower(g, 'voleur'), g); // personne n'a de points
  g.players[1].score = 900;
  g = G.togglePower(g, 'voleur');
  assert.equal(g.players[0].score, 300);
  assert.equal(g.players[1].score, 600);
  assert.equal(g.log.at(-1).t, 'steal');
  assert.ok(G.powerSpent(g, 0, 'voleur'));
  assert.equal(G.togglePower(g, 'voleur'), g);
});

test('Mendiant : 300 quand rien ne marque, même hors de la main', () => {
  let g = playing([['mendiant', 2]]);
  g = G.keepAndReroll(G.addDie(g, 1, 2)); // son dé est mis de côté
  assert.deepEqual(G.rescues(g).map((r) => [r.id, r.save]), [['mendiant', 300]]);
  g = G.rescue(g, 'mendiant');
  assert.equal(g.players[0].score, 300);
  assert.equal(g.current, 1);
});

test('tirage : les dés noir, gris et jaune (0, 1, 4) sont attribués en premier', () => {
  for (const r of [0, 0.4, 0.99]) {
    let g = G.newGame({ names: ['A', 'B'], mode: 'powers', rng: seq(0.3) });
    for (const id of g.draft.hand.slice(0, 3)) g = G.draftToggle(g, id, () => r);
    assert.deepEqual(Object.values(g.draft.colors).sort(), [0, 1, 4]);
  }
  // les trois préférées prises : on retombe sur les autres couleurs libres
  let g = G.newGame({ names: ['A', 'B'], mode: 'powers', diceCount: 5, rng: seq(0.3) });
  const [a, b, c] = g.draft.hand;
  g = G.draftToggle(g, a, () => 0);
  g = G.draftToggle(g, b, () => 0);
  g = G.draftToggle(g, c, () => 0);
  g = G.draftColor(g, a); // cycle manuel : couleur libre suivante, préférée ou non
  assert.equal(new Set(Object.values(g.draft.colors)).size, 3);
  assert.ok(Object.values(g.draft.colors).every((col) => col >= 0 && col < 5));
});

test('descriptions : ni « tu » ni « vous » (Classique et Pouvoirs tutoient, la Campagne vouvoie)', () => {
  for (const id of POWER_IDS) assert.doesNotMatch(POWERS[id].desc, /\b(tu|ton|ta|tes|vous|votre|vos)\b|[a-z]ez\b/i, id);
});

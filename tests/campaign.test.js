import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as C from '../js/campaign/engine.js';
import * as D from '../js/campaign/data.js';
import { powerColor } from '../js/powers.js';

const rng = () => 0.3;

/** Compagnie de 2 (chevalier, mage), sur la carte. */
function party(o = {}) {
  let g = C.newCampaign({ names: ['Ana', 'Bert'], rng, ...o });
  g = C.chooseClass(g, 0, 'chevalier');
  g = C.chooseClass(g, 1, 'mage');
  g = C.depart(g);
  return C.toMap(g);
}

/** Avance comme core.act : coup puis advance. */
const act = (g, fn, ...a) => C.advance(fn(g, ...a), g, rng);

/** Tour du joueur courant : dés de l'app forcés, garde des 1 et 5, encaisse avec la répartition. */
function bankTurn(g, faces, alloc = {}) {
  g = act(g, G.rollDice);
  g.turn.roll = faces.map((v, c) => ({ c, v }));
  for (const d of g.turn.roll) if (d.v === 1 || d.v === 5) g = act(g, G.toggleRolled, d.c);
  return act(g, C.campBank, alloc);
}

test('campagne : création, classes, départ, carte', () => {
  let g = C.newCampaign({ names: ['Ana', 'Bert'], rng });
  assert.equal(g.phase, 'camp');
  assert.equal(g.campaign.screen, 'heroes');
  assert.equal(C.depart(g), g, 'pas sans classes');
  g = C.chooseClass(g, 0, 'chevalier');
  assert.equal(C.chooseClass(g, 1, 'barde'), g, 'barde scellé');
  g = C.chooseClass(g, 1, 'mage');
  g = C.depart(g);
  assert.equal(g.campaign.screen, 'act');
  assert.equal(g.campaign.heroes[0].hearts, 7);
  assert.equal(g.campaign.heroes[1].hearts, 5);
  g = C.toMap(g);
  assert.equal(g.campaign.screen, 'map');
  assert.deepEqual(C.choicesOf(g.campaign), ['fight']);
});

test('combat : encaisser blesse, les boucliers coûtent, rien ne marque coûte un cœur', () => {
  let g = party();
  g = C.choosePlace(g, 0, rng);
  assert.equal(g.phase, 'playing');
  const f0 = g.campaign.fight;
  assert.equal(f0.enemy, 'loups');
  assert.equal(f0.hp, 1600);
  assert.ok(f0.intent?.name);
  // Ana (chevalier) : 1,1,5 = 250 ; 1 bouclier pour Bert coûte 200 -> 50 de dégâts
  g = bankTurn(g, [1, 1, 5, 2, 3, 4], { shields: [{ to: 1, n: 1 }] });
  assert.equal(g.campaign.heroes[1].shields, 1);
  assert.equal(g.campaign.fight.hp, 1600 - 50);
  assert.equal(g.current, 1);
  // Bert : rien ne marque -> 1 cœur
  g = act(g, G.rollDice);
  g.turn.roll = [2, 3, 4, 6, 2, 3].map((v, c) => ({ c, v }));
  const before = g.campaign.heroes[1];
  g = act(g, G.farkle);
  // le bouclier a pris le coup
  assert.equal(g.campaign.heroes[1].hearts, before.hearts);
  assert.equal(g.campaign.heroes[1].shields, 0);
});

test('fin de manche : l’intention tombe sur sa cible, la suivante est annoncée', () => {
  let g = party();
  g = C.choosePlace(g, 0, rng);
  g.campaign.fight.intent = { k: 'hit', n: 2, to: 'strong', name: 'Test', targets: [0] };
  const hp0 = g.campaign.heroes[0].hearts;
  g = bankTurn(g, [1, 2, 3, 4, 6, 6]);
  g = bankTurn(g, [5, 2, 3, 4, 6, 6]);
  assert.equal(g.round, 2);
  assert.equal(g.campaign.heroes[0].hearts, hp0 - 2);
  assert.notEqual(g.campaign.fight.intent.name, 'Test');
  assert.ok(g.campaign.fight.fx.some((e) => e.k === 'hurt' && e.to === 0 && e.n === 2));
});

test('victoire : XP, or, étape suivante ; défaite : retraite et cicatrices', () => {
  let g = party();
  g = C.choosePlace(g, 0, rng);
  g.campaign.fight.hp = 200;
  g = bankTurn(g, [1, 1, 1, 2, 3, 4]);
  assert.equal(g.phase, 'camp');
  assert.equal(g.campaign.screen, 'victory');
  assert.equal(g.campaign.gold, 20 + 15);
  assert.equal(g.campaign.heroes[0].xp, 40);
  g = C.proceed(g, rng);
  assert.equal(g.campaign.screen, 'map');
  assert.equal(g.campaign.step, 1);

  // défaite
  g = C.choosePlace(g, 0, rng);
  g.campaign.heroes.forEach((h) => (h.hearts = 1));
  g.campaign.fight.intent = { k: 'hit', n: 1, to: 'all', name: 'Tout', targets: [0, 1] };
  g = bankTurn(g, [5, 2, 3, 4, 6, 6]);
  g = bankTurn(g, [5, 2, 3, 4, 6, 6]);
  assert.equal(g.campaign.screen, 'defeat');
  assert.ok(g.campaign.heroes.every((h) => h.scars === 1));
  assert.equal(g.campaign.gold, Math.ceil(35 / 2));
  g = C.proceed(g, rng);
  assert.equal(g.campaign.screen, 'map');
  assert.equal(g.campaign.step, 1, 'même étape à refaire');
});

test('butin : le coup qui abat l’ennemi (blow), le dernier coup reçu par chaque héros tombé (fall)', () => {
  // victoire : Ana encaisse 1,1,1 = 1000 sur un ennemi à 200 PV
  let g = party();
  g = C.choosePlace(g, 0, rng);
  g.campaign.fight.hp = 200;
  g = bankTurn(g, [1, 1, 1, 2, 3, 4]);
  assert.equal(g.campaign.screen, 'victory');
  assert.deepEqual(g.campaign.spoils.blow, { by: 0, n: 200, absorbed: 0, why: 'bank', flat: false, round: 1 });
  assert.deepEqual(g.campaign.spoils.fall, [], 'personne n’est tombé');
  g = C.proceed(g, rng);

  // défaite : l'intention « Tout » abat Ana puis Bert à la fin de la manche ; le dernier est le coup fatal
  g = C.choosePlace(g, 0, rng);
  g.campaign.heroes.forEach((h) => (h.hearts = 1));
  g.campaign.fight.intent = { k: 'hit', n: 1, to: 'all', name: 'Tout', targets: [0, 1] };
  g = bankTurn(g, [5, 2, 3, 4, 6, 6]);
  g = bankTurn(g, [5, 2, 3, 4, 6, 6]);
  assert.equal(g.campaign.screen, 'defeat');
  const fall = g.campaign.spoils.fall;
  assert.deepEqual(fall.map((x) => x.to), [0, 1]);
  assert.deepEqual(fall[1], { to: 1, n: 1, blocked: 0, from: 'intent', intent: 'Tout', round: 1 });
  assert.equal(g.campaign.spoils.blow, undefined, 'pas de coup fatal porté en cas de défaite');
});

test('à terre : le tour passe ; relever un allié', () => {
  let g = party();
  g = C.choosePlace(g, 0, rng);
  g.campaign.heroes[1].down = true;
  g.campaign.heroes[1].hearts = 0;
  g = bankTurn(g, [1, 1, 5, 5, 1, 2], { revive: 1 });
  // 1-1-1 + 5-5 = 1100 ; relever coûte 500
  assert.equal(g.campaign.heroes[1].down, false);
  assert.equal(g.campaign.heroes[1].hearts, 2);
  assert.equal(g.current, 1);
});

test('cris de guerre : le lanceur rejoue et l’ennemi prend 250 ; oublié, il coûte un cœur', () => {
  let g = party();
  g = C.choosePlace(g, 0, rng);
  g = act(g, G.rollDice);
  g.turn.roll = [2, 2, 4, 4, 6, 6].map((v, c) => ({ c, v }));
  const hp = g.campaign.fight.hp;
  const h = C.cry(g, 'tdb', 1);
  const g2 = C.advance(h, g, rng);
  assert.equal(g2.campaign.fight.hp, hp - 250);
  assert.equal(g2.campaign.heroes[1].shields, 1, 'l’équipier gagne un bouclier');
  assert.equal(g2.current, 0, 'le lanceur rejoue');
  // oublié : le lanceur garde un dé sans crier
  const missed = act(g, G.toggleRolled, 0);
  assert.equal(missed.campaign.heroes[0].hearts, g.campaign.heroes[0].hearts - 1);
});

test('niveaux : talents proposés, dés pipés aux vrais dés sur leur couleur', () => {
  let g = party({ virtual: false });
  g = C.choosePlace(g, 0, rng);
  g.campaign.heroes.forEach((h) => (h.xp = 95));
  g.campaign.fight.hp = 10;
  g = G.addDie(g, 1, 2);
  g = C.advance(C.campBank(g, {}), g, rng);
  assert.equal(g.campaign.screen, 'victory');
  g = C.proceed(g, rng);
  assert.equal(g.campaign.screen, 'talent');
  assert.equal(g.campaign.heroes[0].level, 2);
  const t = g.campaign.pending.opts[0];
  g = C.chooseTalent(g, t, rng);
  assert.ok(g.campaign.heroes[0].talents.includes(t));
  g = C.chooseTalent(g, g.campaign.pending.opts[0], rng);
  assert.equal(g.campaign.screen, 'map');
  // dé pipé (vrais dés) : sur sa couleur
  g.campaign.queue = [{ k: 'dice', hero: 0 }];
  g.campaign.screen = 'victory';
  g = C.proceed(g, rng);
  const id = g.campaign.pending.offers[0];
  g = C.dicePick(g, id);
  const where = C.placesFor(g, 0, id);
  assert.deepEqual(where.dice, [powerColor(id)]);
  g = C.dicePlace(g, powerColor(id), rng);
  assert.deepEqual(g.players[0].powers.map((p) => p.id), [id]);
});

test('taverne, trésor, rencontre', () => {
  let g = party();
  g.campaign.gold = 200;
  g.campaign.screen = 'map';
  g.campaign.step = 3; // ['elite', 'tavern']
  g = C.choosePlace(g, 1, rng);
  assert.equal(g.campaign.screen, 'tavern');
  g.campaign.heroes[0].hearts = 1;
  g = C.tavernRest(g);
  assert.equal(g.campaign.heroes[0].hearts, C.maxHearts(g.campaign, g.campaign.heroes[0]));
  const id = g.campaign.node.shop[0];
  g = C.tavernBuy(g, id, 1);
  assert.equal(g.campaign.screen, 'dice');
  g = C.dicePlace(g, 2, rng);
  assert.equal(g.campaign.screen, 'tavern');
  assert.equal(g.players[1].powers[0].id, id);
  g = C.leave(g);
  assert.equal(g.campaign.step, 4);
  // rencontre au dé
  g.campaign.step = 1;
  g = C.choosePlace(g, 1, rng); // event
  assert.equal(g.campaign.screen, 'event');
  const ev = D.EVENTS[g.campaign.node.event];
  const k = ev.choices.findIndex((c) => !c.need || g.campaign.gold >= c.need.gold);
  g = C.eventChoose(g, k, 6, rng);
  assert.ok(g.campaign.node.result);
  g = C.eventDone(g, rng);
  assert.ok(['map', 'talent', 'dice'].includes(g.campaign.screen));
});

test('boss vaincu : sceaux brisés, acte suivant', () => {
  let g = party();
  g.campaign.step = 6;
  g = C.choosePlace(g, 0, rng);
  assert.equal(g.campaign.fight.tier, 'boss');
  g.campaign.fight.hp = 10;
  g = bankTurn(g, [1, 2, 3, 4, 6, 6]);
  assert.deepEqual(g.campaign.spoils.seals, ['barde']);
  for (let k = 0; k < 20 && g.campaign.screen !== 'act'; k++) {
    const c = g.campaign;
    if (c.screen === 'talent') g = C.chooseTalent(g, c.pending.opts[0], rng);
    else if (c.screen === 'dice') g = C.diceSkip(g, rng);
    else if (c.screen === 'relic') g = C.chooseRelic(g, c.pending.offers[0], rng);
    else g = C.proceed(g, rng);
  }
  assert.equal(g.campaign.screen, 'act');
  assert.equal(g.campaign.act, 1);
  assert.ok(g.campaign.seals.includes('barde'));
  assert.equal(g.campaign.relics.length, 1);
});

test('trésor : prendre une relique ou l’or fait avancer la route', () => {
  let g = party();
  g = C.choosePlace(g, 0, rng);
  // forcer un trésor à l'étape suivante
  const s = structuredClone(g);
  s.phase = 'camp';
  s.campaign.fight = null;
  s.campaign.screen = 'map';
  s.campaign.step = 2;
  g = C.choosePlace(s, s.campaign.step === 2 ? D.ACTS[0].route[2].indexOf('treasure') : 0, rng);
  assert.equal(g.campaign.screen, 'treasure');
  const id = g.campaign.node.relics[0];
  const r = C.chooseRelic(g, id, rng);
  assert.ok(r.campaign.relics.includes(id));
  assert.equal(r.campaign.screen, 'map');
  assert.equal(r.campaign.step, 3);
  const o = C.treasureGold(g);
  assert.equal(o.campaign.gold, g.campaign.gold + g.campaign.node.gold);
});

test('seul : un héros, +cœurs, chaque tour est une manche, dernier souffle une fois par combat', () => {
  let g = C.newCampaign({ names: ['Ana'], rng });
  assert.equal(g.players.length, 1);
  g = C.chooseClass(g, 0, 'mage');
  g = C.toMap(C.depart(g));
  assert.equal(g.campaign.heroes[0].hearts, D.CLASSES.mage.hearts + D.SOLO_HEARTS);
  g = C.choosePlace(g, 0, rng);
  assert.equal(g.round, 1);
  g = act(g, G.farkle);
  assert.equal(g.current, 0);
  assert.equal(g.round, 2, 'un tour = une manche');
  // à 1 ♥, un coup qui devrait l'abattre : il tient (une fois)
  g = structuredClone(g);
  g.campaign.heroes[0].hearts = 1;
  const calm = { k: 'armor', n: 0, name: 'Guette', targets: [] };
  g.campaign.fight.intent = calm;
  g.campaign.fight.idx = 99; // la prochaine intention : peu importe, on la remplace
  g = act(g, G.farkle);
  g.campaign.fight.intent = calm;
  assert.equal(g.campaign.heroes[0].hearts, 1);
  assert.equal(g.campaign.heroes[0].down, false);
  assert.equal(g.phase, 'playing');
  g = act(g, G.farkle);
  assert.equal(g.campaign.screen, 'defeat', 'la seconde fois, retraite');
});

test('cri oublié : un seul cœur par lancer, même en prenant et reposant un dé', () => {
  let g = party();
  g = C.choosePlace(g, 0, rng);
  g = act(g, G.rollDice);
  g.turn.roll = [1, 1, 1, 2, 3, 4].map((v, c) => ({ c, v }));
  for (const c of [0, 1, 2]) g = act(g, G.toggleRolled, c);
  g = act(g, G.keepAndReroll);
  g.turn.roll = g.turn.roll.map((d, k) => ({ ...d, v: [2, 2, 4][k] }));
  assert.ok(G.canFion(g));
  const hearts = g.campaign.heroes[0].hearts;
  const c0 = g.turn.roll[0].c;
  for (let k = 0; k < 3; k++) g = act(act(g, G.toggleRolled, c0), G.toggleRolled, c0);
  assert.equal(g.campaign.heroes[0].hearts, hearts - 1);
});

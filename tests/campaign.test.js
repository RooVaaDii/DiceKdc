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

/** Compagnie de `n` devant le boss de l'acte II, au niveau `level` (chevaliers), avec `scars` cicatrices. */
function atBoss(n, level, scars = 0) {
  let g = C.newCampaign({ names: ['Ana', 'Bert', 'Cléo'].slice(0, n), rng });
  for (let i = 0; i < n; i++) g = C.chooseClass(g, i, 'chevalier');
  g = structuredClone(C.toMap(C.depart(g)));
  const c = g.campaign;
  c.act = 1;
  c.step = C.actOf(c).route.length - 1;
  c.heroes.forEach((h) => Object.assign(h, { level, xp: D.LEVELS[level], scars, talents: D.CLASSES.chevalier.talents.slice(0, level - 1), hearts: 1 }));
  return g;
}

/** Perd le combat en cours : l'ennemi contre-attaque jusqu'à ce que tout le monde soit à terre. */
function lose(g) {
  for (let k = 0; C.inFight(g) && k < 200; k++) g = act(g, G.farkle);
  assert.equal(g.campaign.screen, 'defeat');
  return g;
}

test('héritier : un niveau de moins que le mort, ses talents à choisir, ses dés pipés gardés', () => {
  let g = atBoss(1, 5, D.SCARS_TO_DIE - 1);
  g.players[0].powers = [{ id: 'etoile', c: 2, used: false }];
  g = lose(C.choosePlace(g, 0, rng));
  assert.deepEqual(g.campaign.spoils.deaths, [0]);
  g = C.proceed(g, rng);
  assert.equal(g.campaign.screen, 'heir');
  g = C.proceed(C.heirClass(g, 'mage'), rng);
  const taught = [];
  while (g.campaign.screen === 'talent') {
    assert.ok(g.campaign.pending.opts.every((t) => D.CLASSES.mage.talents.includes(t) && !taught.includes(t)));
    taught.push(g.campaign.pending.opts[0]);
    g = C.chooseTalent(g, taught.at(-1), rng);
  }
  const h = g.campaign.heroes[0];
  assert.equal(h.level, 4);
  assert.equal(C.levelOf(h.xp), 4);
  assert.deepEqual(h.talents, taught);
  assert.equal(taught.length, 3);
  assert.equal(h.scars, 0);
  assert.equal(h.hearts, C.maxHearts(g.campaign, h));
  assert.equal(g.players[0].powers[0].id, 'etoile');
  assert.equal(g.campaign.screen, 'tavern', 'puis la halte');

  // mort au niveau 1 : l'héritier est au niveau 1, sans talent
  g = C.proceed(lose(C.choosePlace(atBoss(1, 1, 2), 0, rng)), rng);
  g = C.proceed(C.heirClass(g, 'voleur'), rng);
  assert.equal(g.campaign.heroes[0].level, 1);
  assert.equal(g.campaign.screen, 'tavern');
});

test('halte : après une défaite contre un boss seulement ; une cicatrice offerte, puis le même boss', () => {
  let g = atBoss(2, 3);
  g.campaign.gold = 100;
  g = lose(C.choosePlace(g, 0, rng));
  assert.equal(g.campaign.gold, 50);
  assert.deepEqual(g.campaign.heroes.map((h) => h.xp), [D.LEVELS[3] + D.HALT.xp, D.LEVELS[3] + D.HALT.xp]);
  g = C.proceed(g, rng);
  assert.equal(g.campaign.screen, 'tavern');
  assert.ok(g.campaign.node.halt);
  const step = g.campaign.step;
  assert.equal(C.scarPrice(g), 0);
  g = C.tavernScar(g, 0);
  assert.equal(g.campaign.gold, 50);
  assert.equal(g.campaign.heroes[0].scars, 0);
  assert.equal(C.scarPrice(g), D.PRICES.scar, 'une seule est offerte');
  g = C.tavernScar(g, 1);
  assert.equal(g.campaign.gold, 50 - D.PRICES.scar);
  g = C.leave(g);
  assert.equal(g.campaign.screen, 'map');
  assert.equal(g.campaign.step, step);
  assert.deepEqual(C.choicesOf(g.campaign), ['boss']);
  g = C.choosePlace(g, 0, rng);
  assert.equal(g.campaign.fight.tier, 'boss');

  // un combat ordinaire perdu : la carte, comme avant
  g = party();
  g = lose(C.choosePlace(g, 0, rng));
  assert.equal(g.campaign.heroes[0].xp, 0);
  assert.equal(C.proceed(g, rng).campaign.screen, 'map');
});

test('campagnes enregistrées avant la halte : talents déjà tirés, retraite et taverne se finissent', () => {
  // victoire d'avant : le talent porte ses deux propositions
  let g = structuredClone(party());
  Object.assign(g.campaign, { screen: 'victory', after: 'step', queue: [{ k: 'talent', hero: 0, opts: ['riposte', 'vigueur'], level: 2 }], spoils: { enemy: 'loups', tier: 'fight' } });
  g = C.proceed(g, rng);
  assert.deepEqual(g.campaign.pending.opts, ['riposte', 'vigueur']);
  g = C.chooseTalent(g, 'vigueur', rng);
  assert.equal(g.campaign.screen, 'map');
  assert.equal(g.campaign.step, 1);
  // retraite d'avant (after « map ») et taverne d'avant (sans halt)
  g = structuredClone(party());
  Object.assign(g.campaign, { screen: 'defeat', after: 'map', queue: [], spoils: { enemy: 'loups', tier: 'fight', lost: 3, deaths: [] } });
  assert.equal(C.proceed(g, rng).campaign.screen, 'map');
  Object.assign(g.campaign, { screen: 'tavern', gold: 50, node: { place: 'tavern', shop: [], bought: [] } });
  assert.equal(C.scarPrice(g), D.PRICES.scar);
  assert.equal(C.leave(g).campaign.step, 1);
});

test('talents en file : lisibles par une ancienne version, retirés si l’un vient d’être appris', () => {
  let g = structuredClone(party());
  g.campaign.heroes.forEach((h) => (h.xp = D.LEVELS[3])); // deux niveaux d'un coup à la prochaine victoire
  g = C.choosePlace(g, 0, rng);
  g.campaign.fight.hp = 1;
  g = bankTurn(g, [1, 1, 5, 2, 3, 4]);
  assert.equal(g.campaign.screen, 'victory');
  const talents = g.campaign.queue.filter((q) => q.k === 'talent');
  assert.equal(talents.length, 4);
  for (const q of talents) assert.ok(q.opts.length === 2 && q.opts.every((t) => D.CLASSES[g.campaign.heroes[q.hero].cls].talents.includes(t)));
  g = C.proceed(g, rng);
  assert.deepEqual(g.campaign.pending.opts, talents[0].opts);
  while (g.campaign.screen === 'talent') {
    const h = g.campaign.heroes[g.campaign.actor];
    assert.ok(g.campaign.pending.opts.length && !g.campaign.pending.opts.some((t) => h.talents.includes(t)), 'jamais un talent déjà appris');
    g = C.chooseTalent(g, g.campaign.pending.opts[0], rng);
  }
  assert.deepEqual(g.campaign.heroes.map((h) => h.talents.length), [2, 2]);
});

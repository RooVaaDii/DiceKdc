// js/valid.js : un état légitime n'est jamais refusé (parties simulées : tous modes, bots, 2 à 10 joueurs, 5 et 6 dés,
// campagne à chaque écran, états de l'ancien moteur) ; un état abîmé ou piégé l'est, et un état accepté ne fait pas
// jeter le moteur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../js/game.js';
import * as BOT from '../js/bot.js';
import * as C from '../js/campaign/engine.js';
import * as D from '../js/campaign/data.js';
import { isPlayable, isCampSummary } from '../js/valid.js';

/** Hasard rejouable. */
function rngOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const wire = (g) => JSON.parse(JSON.stringify(g)); // comme à travers une table ou une sauvegarde
const counts = { classic: 0, powers: 0, campaign: 0 };
function check(g, what) {
  counts[g.campaign ? 'campaign' : g.mode]++;
  if (!isPlayable(g) || !isPlayable(wire(g))) assert.fail(`refusé (${what}) : ${JSON.stringify(g).slice(0, 1500)}`);
  return g;
}

const NAMES = ['Ana', 'Bert <3', 'L"Ours"', 'a>b', 'Zoé & Cie', 'Ysolde', "D'Artagnan", '<b>gras</b>', 'Mahaut', '💀'];

/** Joue une partie jusqu'au bout avec les bots et des règles orales criées au hasard. */
function playOut(g, rng, what) {
  check(g, what);
  for (let k = 0; k < 6000 && g.phase !== 'over'; k++) {
    let next = g;
    if (g.phase === 'playing' && rng() < 0.2) {
      const by = Math.floor(rng() * g.players.length);
      if (G.canTdb(g)) next = G.tdb(g, by);
      else if (G.canCallFion(g)) next = G.fion(g, by, 1 + Math.floor(rng() * 6));
      else if (!g.virtual && G.canCallFion(g)) next = G.fionWrong(g, by);
    }
    if (next === g && g.virtual) {
      const m = BOT.nextMove(g);
      next = m ? G[m.fn](g, ...m.args) : G.farkle(g);
    }
    if (next === g) next = realMove(g, rng);
    if (next === g) next = G.farkle(g);
    g = check(next, `${what}, coup ${k}`);
  }
  assert.equal(g.phase, 'over', what);
  check(G.rematch(g, rng), `${what}, revanche`);
}

/** Vrais dés : saisie au hasard. */
function realMove(g, rng) {
  if (g.phase === 'draft') {
    const d = g.draft;
    if (d.marks.length === 1 && rng() < 0.4) return G.draftReroll(g, rng);
    if (d.marks.length < 3) return G.draftToggle(g, d.hand.find((id) => !d.marks.includes(id) && !G.draftClash(g, id)), rng);
    return G.draftConfirm(g, rng);
  }
  if (!g.turn.selection.length) {
    if (rng() < 0.15) return G.farkle(g);
    if (rng() < 0.1 && G.isPowers(g)) {
      const pw = g.players[g.current].powers[Math.floor(rng() * 3)];
      const x = pw ? G.togglePower(g, pw.id) : g;
      if (x !== g) return x;
    }
    return G.addDie(g, rng() < 0.5 ? 1 : 5, G.isPowers(g) ? G.handColors(g)[0] : undefined);
  }
  return rng() < 0.5 ? G.bank(g) : G.keepAndReroll(g);
}

test('Classique et Pouvoirs : aucun état de partie légitime refusé (bots, vrais dés, 2 à 10 joueurs, 5 et 6 dés)', () => {
  const rng = rngOf(1);
  const levels = [null, ...BOT.BOT_LEVEL_IDS];
  for (let k = 0; k < 90; k++) {
    const n = 2 + (k % 9);
    const mode = k % 2 ? 'powers' : 'classic';
    const virtual = k % 3 !== 0;
    const bots = Array.from({ length: n }, (_, i) => (virtual ? levels[(i + k) % levels.length] : null));
    const g = G.newGame({
      names: Array.from({ length: n }, (_, i) => (i === 3 ? '' : NAMES[(i + k) % NAMES.length])),
      starter: k % n,
      target: G.TARGETS[k % 3],
      diceCount: k % 4 ? 6 : 5,
      mode,
      virtual,
      bots,
      pids: Array.from({ length: n }, (_, i) => (i % 2 ? null : `pid-${i}`)),
      guests: Array.from({ length: n }, (_, i) => i === 3),
      heads: Array.from({ length: n }, (_, i) => (i % 3 ? 'gaspard' : null)),
      rng,
    });
    playOut(k % 5 ? g : { ...g, host: 'ABCDE12345' }, rng, `partie ${k}`);
  }
  assert.ok(counts.classic > 1000 && counts.powers > 1000, JSON.stringify(counts));
});

/** Un coup de campagne (combat : bot du moteur ; écrans : choix au hasard). */
function campMove(g, rng) {
  const c = g.campaign;
  const act = (fn, ...a) => C.advance(fn(g, ...a), g, rng);
  const any = (l) => l[Math.floor(rng() * l.length)];
  if (C.inFight(g)) {
    const healed = rng() < 0.02 ? C.usePotion(g, Math.floor(rng() * g.players.length)) : g;
    if (healed !== g) return healed;
    const cry = G.canTdb(g) ? 'tdb' : G.canFion(g) ? 'fion' : null;
    if (cry && rng() < 0.6) return act(C.cry, cry, Math.floor(rng() * g.players.length), 1 + Math.floor(rng() * 6));
    const m = g.virtual ? BOT.nextMove({ ...g, players: g.players.map((p) => ({ ...p, bot: 'ruse' })) }) : null;
    let next = g;
    if (m?.fn === 'bank') {
      const down = c.heroes.findIndex((h) => h.down);
      next = down >= 0 ? act(C.campBank, { revive: down }) : act(C.campBank, rng() < 0.3 ? { shields: [{ to: g.current, n: 1 }] } : {});
      if (next === g) next = act(C.campBank, {});
    } else if (m) next = act(G[m.fn], ...m.args);
    else if (!g.virtual) next = C.advance(realMove(g, rng), g, rng);
    return next === g ? act(G.farkle) : next;
  }
  switch (c.screen) {
    case 'heroes': {
      const i = c.heroes.findIndex((h) => !h.cls);
      return i < 0 ? C.depart(g) : C.chooseClass(g, i, any(C.classesFor(c.seals)));
    }
    case 'act': return C.toMap(g);
    case 'map': return C.choosePlace(g, Math.floor(rng() * C.choicesOf(c).length), rng);
    case 'victory':
    case 'defeat': return C.proceed(g, rng);
    case 'heir': return c.heroes[c.actor].cls ? C.proceed(g, rng) : C.heirClass(g, any(C.classesFor(c.seals)));
    case 'talent': return C.chooseTalent(g, any(c.pending.opts), rng);
    case 'dice': {
      const pd = c.pending;
      if (!pd.pick) return C.dicePick(g, any(pd.offers));
      const w = C.placesFor(g, c.actor, pd.pick);
      if (w.needDrop && pd.drop == null) return rng() < 0.3 ? C.diceSkip(g, rng) : C.diceDrop(g, g.players[c.actor].powers[0].c);
      return C.dicePlace(g, any(w.dice), rng);
    }
    case 'relic': return C.chooseRelic(g, any(c.pending.offers), rng);
    case 'treasure': return c.node.relics.length && rng() < 0.7 ? C.chooseRelic(g, any(c.node.relics), rng) : C.treasureGold(g);
    case 'tavern': {
      const tries = [() => C.tavernRest(g), () => C.tavernPotion(g), () => C.tavernScar(g, 0), () => C.tavernBuy(g, any(c.node.shop), Math.floor(rng() * g.players.length))];
      const next = rng() < 0.6 ? any(tries)() : g;
      return next === g ? C.leave(g) : next;
    }
    case 'event': {
      if (c.node.result) return C.eventDone(g, rng);
      const ks = D.EVENTS[c.node.event].choices.map((ch, k) => k).filter((k) => !((D.EVENTS[c.node.event].choices[k].need?.gold ?? 0) > c.gold));
      return C.eventChoose(g, any(ks), g.virtual ? null : 1 + Math.floor(rng() * 6), rng);
    }
    default: return g;
  }
}

const SEALS = Object.keys(D.SEALS);
const campStates = []; // un échantillon d'états pour les essais d'abîmage
test('Campagne : aucun état légitime refusé, à chaque écran, de 1 à 4 héros', () => {
  const rng = rngOf(7);
  const screens = new Set();
  let won = 0;
  for (let k = 0; k < 28; k++) {
    const n = 1 + (k % 4);
    let g = C.newCampaign({ names: Array.from({ length: n }, (_, i) => NAMES[(i + k) % NAMES.length]), virtual: k % 4 !== 3, seals: k % 2 ? SEALS : [], heroic: k % 5 === 1, rng });
    check(g, `campagne ${k}, départ`);
    for (let s = 0; s < 6000 && g.campaign.screen !== 'end'; s++) {
      // une campagne aidée une fois sur deux : elle va au bout
      if (k % 2 && C.inFight(g) && g.campaign.fight.hp > 400) g = { ...g, campaign: { ...g.campaign, fight: { ...g.campaign.fight, hp: 400 } } };
      // et une fois sur quatre des héros déjà bien blessés : il en meurt (écran de l'héritier)
      if (k % 4 === 2 && C.inFight(g) && g.campaign.heroes.some((h) => h.scars < 2)) g = { ...g, campaign: { ...g.campaign, heroes: g.campaign.heroes.map((h) => ({ ...h, scars: 2 })) } };
      const next = campMove(g, rng);
      if (next === g && g.campaign.screen !== 'end') assert.fail(`bloquée : ${g.campaign.screen}`);
      g = check(next, `campagne ${k}, ${next.campaign.screen}, coup ${s}`);
      if (!screens.has(g.campaign.screen) || s % 97 === 0) campStates.push(g);
      screens.add(g.campaign.screen);
      assert.ok(isCampSummary(C.summary(g)) && isCampSummary(wire(C.summary(g))), 'résumé');
    }
    if (g.campaign.screen === 'end') won++;
  }
  for (const s of ['heroes', 'act', 'map', 'fight', 'victory', 'defeat', 'talent', 'dice', 'relic', 'heir', 'event', 'treasure', 'tavern', 'end']) assert.ok(screens.has(s), `écran jamais atteint : ${s}`);
  assert.ok(won >= 3 && counts.campaign > 3000, `${won} finies, ${counts.campaign} états`);
});

test('états sauvegardés par l’ancien moteur (tests/fixtures) : acceptés', () => {
  const saved = JSON.parse(readFileSync(new URL('./fixtures/old-states.json', import.meta.url), 'utf8'));
  for (const [k, { game, history }] of Object.entries(saved)) {
    assert.equal(isPlayable(game), true, k);
    for (const h of history ?? []) if (h) assert.equal(isPlayable(h), true, k);
  }
  // champs apparus plus tard : ils peuvent manquer
  const { mode, id, startedAt, log, draft, ...old } = saved.classicReal.game;
  void [mode, id, startedAt, log, draft];
  assert.equal(isPlayable(old), true);
});

test('refusés : rien, état vide, types faux, HTML hors des noms', () => {
  for (const x of [null, undefined, {}, { v: 1 }, [], 'x', 1, { v: 2 }]) assert.equal(isPlayable(x), false, JSON.stringify(x));
  const g = wire(G.newGame({ names: ['Ana <3', 'Bert'], virtual: true, bots: [null, 'ruse'], heads: ['gaspard', 'mage'] }));
  assert.equal(isPlayable(g), true, 'un nom saisi garde ses caractères');
  const XSS = '"><img src=x onerror=alert(1)>';
  const wrong = [
    (s) => (s.players[0].score = XSS),
    (s) => (s.players[0].score = '100'),
    (s) => (s.players[0].turns = null),
    (s) => (s.players[0].name = 12),
    (s) => (s.players[0].name = 'x'.repeat(41)),
    (s) => (s.players[1].bot = XSS),
    (s) => (s.players[1].head = XSS),
    (s) => (s.players[0].pid = XSS),
    (s) => (s.players[0].autre = XSS),
    (s) => (s.players[0].name = { toString: 'x' }),
    (s) => (s.players = s.players.slice(0, 1)),
    (s) => (s.current = 7),
    (s) => (s.starter = -1),
    (s) => (s.round = XSS),
    (s) => (s.target = XSS),
    (s) => (s.target = 0),
    (s) => (s.diceCount = 1e9),
    (s) => (s.phase = XSS),
    (s) => (s.phase = 'over'),
    (s) => (s.phase = 'draft'),
    (s) => (s.phase = 'camp'),
    (s) => (s.mode = 'online'),
    (s) => delete s.turn,
    (s) => (s.turn.selection = [XSS]),
    (s) => (s.turn.selection = [1]),
    (s) => (s.turn.roll = [{ c: 0, v: XSS }]),
    (s) => (s.turn.roll = {}),
    (s) => (s.turn.points = null),
    (s) => (s.turn.aside = null),
    (s) => (s.last = { type: 'bank', player: 0, points: 1, combos: [{}] }),
    (s) => (s.last = { type: 'bank', player: 9 }),
    (s) => (s.last = { type: XSS }),
    (s) => (s.log = [{ t: 'bank', p: 0, pts: XSS }]),
    (s) => (s.log = [null]),
    (s) => (s.id = XSS),
    (s) => (s[XSS] = 1),
    (s) => (s.inconnu = { a: [{ b: XSS }] }),
    (s) => (s.campaign = {}),
    (s) => (s.finalRound = { by: 5 }),
    (s) => (s.winners = [9]),
  ];
  wrong.forEach((f, i) => {
    const s = structuredClone(g);
    f(s);
    assert.equal(isPlayable(s), false, `cas ${i} : ${f}`);
  });
  // la chronique peut citer un nom, pas porter autre chose
  const c = wire(C.newCampaign({ names: ['a<b', 'Bert'] }));
  assert.equal(isPlayable(c), true);
  c.campaign.chronicle.push({ a: 0, s: 0, text: 'a<b relève Bert <i>', at: 1 });
  assert.equal(isPlayable(c), false);
  const deep = structuredClone(g);
  let at = (deep.x = {});
  for (let k = 0; k < 40; k++) at = at.x = {};
  assert.equal(isPlayable(deep), false, 'trop profond');
});

test('résumé de campagne : types et chaînes', () => {
  const sum = C.summary(C.newCampaign({ names: ['Ana <3', 'Bert'] }));
  assert.equal(isCampSummary(sum), true);
  for (const x of [null, {}, [], { ...sum, names: 'Ana' }, { ...sum, gold: '<b>' }, { ...sum, levels: ['1'] }, { ...sum, name: '<b>' }, { ...sum, extra: '<b>' }]) assert.equal(isCampSummary(x), false);
});

/** Abîme un état à un endroit au hasard : valeur remplacée ou champ retiré. */
function damage(g, rng) {
  const s = wire(g);
  let o = s;
  for (;;) {
    const keys = Object.keys(o);
    if (!keys.length) return s;
    const k = keys[Math.floor(rng() * keys.length)];
    if (o[k] && typeof o[k] === 'object' && rng() < 0.75) {
      o = o[k];
      continue;
    }
    const v = [null, undefined, -1, 0, 7, 99, 'x', '', [], {}, true, 1.5][Math.floor(rng() * 12)];
    if (v === undefined && !Array.isArray(o)) delete o[k];
    else o[k] = v ?? null;
    return s;
  }
}

test('un état abîmé puis accepté ne fait jamais jeter le moteur ni le bot', () => {
  const rng = rngOf(99);
  const pool = [...campStates];
  for (const mode of G.MODES)
    for (const virtual of [true, false]) {
      let g = G.newGame({ names: ['Ana', 'Bert', 'Cid'], mode, virtual, bots: virtual ? ['ruse', 'hardi', null] : [], target: 1500, rng });
      for (let k = 0; k < 120 && g.phase !== 'over'; k++) {
        pool.push(g);
        const m = virtual ? BOT.nextMove(g) : null;
        const next = m ? G[m.fn](g, ...m.args) : realMove(g, rng);
        g = next === g ? G.farkle(g) : next;
      }
      pool.push(g);
    }
  let accepted = 0;
  for (let k = 0; k < 12000; k++) {
    const s = damage(pool[Math.floor(rng() * pool.length)], rng);
    if (!isPlayable(s)) continue;
    accepted++;
    try {
      G.ranking(s.players);
      G.selectionInfo(s);
      G.rollScores(s);
      G.canTdb(s);
      G.canFion(s);
      G.rescues(s);
      G.lastTurnQueue(s);
      if (s.campaign) {
        C.summary(s);
        for (let j = 0; j < 4 && s.campaign.screen !== 'end'; j++) campMove(s, rng);
      } else {
        if (s.phase === 'playing' && s.virtual) BOT.nextMove(s);
        realMove(s, rng);
        G.farkle(s);
      }
    } catch (e) {
      assert.fail(`${e.stack}\n${JSON.stringify(s).slice(0, 2500)}`);
    }
  }
  assert.ok(accepted > 500, `${accepted} acceptés`);
});

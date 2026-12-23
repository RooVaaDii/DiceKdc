// Le récit d'un tour (js/ui/ossuaire/combat-story.js) face au moteur : à chaque action, les temps montrés à l'écran
// doivent partir de l'état d'avant et retomber exactement sur l'état du moteur, et chaque gain écrit doit valoir la
// variation du chiffre. Des centaines de tours joués au hasard (graine fixe), avec toutes les reliques, tous les traits,
// toutes les runes, tous les ennemis, affixes, biomes et malédictions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AFFIXES, BIOMES, DICE, ENEMIES, RELICS, RUNES, RUN_CURSES, TRAITS } from '../js/ossuaire/content/index.js';
import { acknowledgeBust, bank, canCommit, holdBest, rollAgain, runEnemyTurn, startCombat, startWager, toggleHold, useRune } from '../js/ossuaire/core/combat.js';
import { defaultMeta } from '../js/ossuaire/core/meta.js';
import { newRun } from '../js/ossuaire/core/run.js';
import { bustStory, diffStory, enemyStory, forecast, foeWords, lostStep, maskBust, product, scoreStory, splitBust, turnOf, viewOf } from '../js/ui/ossuaire/combat-story.js';

/** Hasard à graine (mulberry32), pour que l'échec se rejoue. */
function dice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, pick: (l) => l[Math.floor(next() * l.length)], chance: (p) => next() < p };
}

const close = (a, b) => Math.abs(a - b) < 1e-6;

/** Écarts entre deux vues (vide : identiques). */
function diff(a, b) {
  const out = [];
  for (const k of ['points', 'mult', 'xmult', 'hp', 'guard', 'gold', 'grace', 'banks']) if (!close(a[k], b[k])) out.push(`${k} ${a[k]} ≠ ${b[k]}`);
  for (const k of ['hp', 'shield', 'strength', 'poison', 'phase', 'intentIndex', 'turnsPlayed']) if (!close(a.foe[k] ?? 0, b.foe[k] ?? 0)) out.push(`ennemi.${k} ${a.foe[k]} ≠ ${b.foe[k]}`);
  if (JSON.stringify(a.foe.passive) !== JSON.stringify(b.foe.passive)) out.push('passif');
  for (const k of ['active', 'pending']) if (a[k].join() !== b[k].join()) out.push(`${k} ${a[k]} ≠ ${b[k]}`);
  return out;
}

const NUM = /^([+−×÷]?)(\d[\d\u202f]*(?:,\d+)?)/;
const value = (t) => Number(t.match(NUM)?.[2].replace(/\u202f/g, '').replace(',', '.'));
const READ = {
  points: (v) => v.points, foe: (v) => v.foe.hp, shield: (v) => v.foe.shield, poison: (v) => v.foe.poison ?? 0, force: (v) => v.foe.strength,
  hp: (v) => v.hp, guard: (v) => v.guard, gold: (v) => v.gold,
};

/** Chaque pastille écrite vaut exactement la variation du chiffre qu'elle vise. */
function checkParts(from, steps, where) {
  let v = from;
  let shown = 0;
  for (const s of steps) {
    if (s.type === 'gain') {
      const adds = s.parts.filter((p) => p.q === 'mult' && p.x === undefined).reduce((n, p) => n + p.n, 0);
      const fact = s.parts.filter((p) => p.q === 'mult' && p.x !== undefined).reduce((n, p) => n * p.x, 1);
      const eff = (x) => x.mult * x.xmult;
      if (fact === 1) assert.ok(close((v.mult + adds) * v.xmult, eff(s.after)), `${where} : ${s.name}, mult`);
      else if (!adds) assert.ok(close(eff(v) * fact, eff(s.after)), `${where} : ${s.name}, ×mult`);
      for (const p of s.parts) {
        shown++;
        if (p.n !== undefined && p.q !== 'curse') assert.ok(close(value(p.text), Math.round(Math.abs(p.n) * 100) / 100), `${where} : ${s.name} écrit « ${p.text} » pour ${p.n}`);
        // un coup mortel s'écrit en entier (« −16 PV ») même s'il ne restait que 8 PV
        if (p.q === 'hp' && s.after.hp === 0) assert.ok(-p.n >= v.hp, where);
        else if (READ[p.q]) assert.ok(close(READ[p.q](s.after) - READ[p.q](v), p.n), `${where} : ${s.name}, ${p.q} ${READ[p.q](v)} → ${READ[p.q](s.after)} pour ${p.text}`);
      }
      if (s.quiet) assert.deepEqual(diff(v, s.after), [], `${where} : ${s.name} change un chiffre sans le dire`);
    }
    if (s.type === 'strike') {
      assert.equal(s.absorbed + s.rest, s.damage, where);
      assert.equal(v.foe.shield - s.absorbed, s.after.foe.shield, where);
      assert.equal(Math.max(0, v.foe.hp - s.rest), s.after.foe.hp, where);
    }
    assert.ok(s.name && !/undefined|NaN/.test(`${s.name}${s.note}${s.parts.map((p) => p.text)}`), `${where} : ${JSON.stringify(s)}`);
    v = s.after;
  }
  return shown;
}

function setup(r) {
  const run = newRun(defaultMeta(), { seed: Math.floor(r.next() * 1e9) });
  const biome = r.pick(Object.keys(BIOMES));
  run.map.biome = biome;
  run.dice = run.dice.map((d, i) => {
    const def = DICE[r.pick(Object.keys(DICE))];
    const trait = r.chance(0.5) ? r.pick(Object.keys(TRAITS)) : def.trait;
    return { uid: `d${i}`, defId: def.id, faces: [...def.faces], ...(trait ? { trait } : {}) };
  });
  const ids = Object.keys(RELICS);
  const n = Math.floor(r.next() * 9);
  run.relics = [];
  for (let i = 0; i < n; i++) run.relics.push({ uid: `r${i}`, defId: r.pick(ids), counter: r.chance(0.4) ? Math.floor(r.next() * 20) : 0 });
  run.gold = Math.floor(r.next() * 90);
  run.hp = 1 + Math.floor(r.next() * run.maxHp);
  run.scrolls = { brutalite: r.pick([0, 0, 1, 2]), tactique: r.pick([0, 0, 1, 2]), survie: 0 };
  for (const k of Object.keys(run.comboLevels)) run.comboLevels[k] = r.pick([1, 1, 2, 4]);
  Object.assign(run.mods, { healOnBank: r.pick([0, 0, 2]), bustDamage: r.pick([0, 0, 3]), enemyAttackBonus: r.pick([0, 0, 2]), permanentCurse: r.pick([null, null, null, 'halfMult', 'noFives', 'sealedDie']), graceBonus: r.pick([0, 0, 1]), baseMult: r.pick([0, 0, 1]) });
  run.runCurses = r.chance(0.3) ? [{ defId: r.pick(Object.keys(RUN_CURSES)), combatsLeft: 2 }] : [];
  run.runes = [r.pick(Object.keys(RUNES)), r.pick(Object.keys(RUNES))];
  const node = run.map.nodes[0];
  run.currentNodeId = node.id;
  const enemy = r.pick(Object.values(ENEMIES).filter((e) => e.id !== 'tenancier'));
  node.affix = r.chance(0.35) ? r.pick(Object.keys(AFFIXES)) : null;
  return { run, enemy };
}

test('le récit retombe sur le moteur, chaque gain écrit vaut sa variation (tours au hasard, tout le contenu)', () => {
  const r = dice(20261223);
  const seen = { relics: new Set(), traits: new Set(), runes: new Set(), passives: new Set(), affixes: new Set(), intents: new Set() };
  const n = { turns: 0, foes: 0, busts: 0, phases: 0, parts: 0, wagers: 0, hot: 0, previews: 0 };
  for (let fight = 0; fight < 900; fight++) {
    const { run, enemy } = setup(r);
    const wager = r.chance(0.08);
    if (wager) startWager(run, 5, 600);
    else startCombat(run, enemy.id);
    n.wagers += wager;
    if (!wager && r.chance(0.5)) run.combat.enemy.hp = run.combat.enemy.maxHp = run.combat.enemy.maxHp * 40;
    const c = run.combat;
    for (let k = 0; k < 60 && ['selecting', 'busted', 'enemyTurn'].includes(c.phase); k++) {
      const where = `combat ${fight}, geste ${k}, ${enemy.id}, ${c.phase}`;
      const masked = c.phase === 'busted' ? maskBust(viewOf(run, c), run, c) : null;
      if (c.phase === 'busted') {
        n.busts++;
        const { bust } = splitBust(c.lastEvents, run, c);
        const steps = bustStory(masked, run, c, bust);
        n.parts += checkParts(masked, steps, where);
        assert.deepEqual(diff(steps.at(-1)?.after ?? masked, viewOf(run, c)), [], where);
      }
      const i = run.runes.findIndex((id) => RUNES[id].usableIn.includes(c.phase));
      if (i >= 0 && r.chance(0.4)) {
        const from = viewOf(run, c);
        const id = run.runes[i];
        seen.runes.add(id);
        useRune(run, i);
        const steps = diffStory(from, viewOf(run, c), RUNES[id].name, { kind: 'rune' });
        n.parts += checkParts(from, steps, where);
        assert.deepEqual(diff(steps.at(-1).after, viewOf(run, c)), [], where);
        continue;
      }
      if (c.phase === 'busted') {
        acknowledgeBust(run);
        continue;
      }
      if (c.phase === 'enemyTurn') {
        n.foes++;
        const from = viewOf(run, c);
        const shifted = c.phaseShift !== null;
        if (c.enemy.passive) seen.passives.add(c.enemy.passive.kind);
        if (c.enemy.affix) seen.affixes.add(c.enemy.affix);
        runEnemyTurn(run);
        const steps = enemyStory(from, run, c, { shifted });
        n.parts += checkParts(from, steps, where);
        for (const s of steps) if (s.intent) seen.intents.add(s.intent.kind);
        n.phases += steps.some((s) => s.type === 'phase');
        const { bust } = splitBust(c.lastEvents, run, c);
        const end = steps.at(-1).after;
        // Grâce dépensée sur le lancer de début de tour : annoncée une fois les dés posés, pas ici
        const want = maskBust(viewOf(run, c), run, c);
        if (c.turn.graceUsed && !bustedByBlow(run, c)) want.grace = end.grace;
        if (c.phase === 'lost' && bust.length) want.hp = end.hp;
        // mort : l'intention suivante ne se montrera pas, l'écran garde celle qui a frappé
        if (c.phase === 'lost') Object.assign(want.foe, { intentIndex: end.foe.intentIndex, turnsPlayed: end.foe.turnsPlayed });
        assert.deepEqual(diff(end, want), [], `${where} → ${c.phase}`);
        assert.ok(foeWords(steps).length || c.phase === 'won', where);
        continue;
      }
      // tour du joueur : parfois une sélection à la main, sinon la meilleure
      if (r.chance(0.3)) for (const d of c.dice) d.state === 'table' && r.chance(0.4) && toggleHold(run, d.slot);
      if (!canCommit(run)) holdBest(run);
      if (!canCommit(run)) break;
      const f = forecast(run);
      n.previews++;
      const from = viewOf(run, c);
      const combos0 = c.turn.combos.length;
      const again = r.chance(0.45);
      for (const x of run.relics) seen.relics.add(x.defId);
      for (const d of c.dice) if (d.state === 'held' && run.dice[d.slot].trait) seen.traits.add(run.dice[d.slot].trait);
      (again ? rollAgain : bank)(run);
      const banked = c.lastEvents.some((e) => e.kind === 'bank');
      const { steps, bust } = scoreStory(from, run, c, combos0);
      n.parts += checkParts(from, steps, where);
      n.phases += steps.some((s) => s.type === 'phase');
      n.hot += steps.some((s) => s.name === 'Dés brûlants');
      if (banked) n.turns++;
      const end = steps.at(-1).after;
      const want = maskBust(viewOf(run, c), run, c);
      want.grace = end.grace;
      if (c.phase === 'lost' && bust.length) want.hp = end.hp;
      assert.deepEqual(diff(end, want), [], `${where} → ${again ? 'relance' : 'encaisse'} → ${c.phase}`);
      if (banked) {
        // l'aperçu annonçait les dégâts exacts, et points × mult donnent bien ces dégâts
        const join = steps.find((s) => s.type === 'join');
        assert.equal(f.damage, c.lastDamage, where);
        assert.equal(join.damage, c.lastDamage, where);
        assert.equal(product(join.after), c.lastDamage, where);
      }
      if (!f.bonus.length) assert.equal(product(f.set), f.damage, where);
    }
  }
  console.log(`récit : ${n.turns} encaissements, ${n.foes} tours ennemis, ${n.busts} Farkles, ${n.phases} secondes phases, ${n.hot} dés brûlants, ${n.wagers} tripots, ${n.parts} gains comparés`);
  assert.ok(n.turns >= 300 && n.foes >= 300 && n.busts >= 50 && n.phases >= 10 && n.hot >= 20, JSON.stringify(n));
  assert.deepEqual(Object.keys(RELICS).filter((id) => !seen.relics.has(id)), [], 'reliques jamais jouées');
  assert.deepEqual(Object.keys(TRAITS).filter((id) => !seen.traits.has(id)), [], 'traits jamais joués');
  assert.deepEqual(Object.keys(RUNES).filter((id) => !seen.runes.has(id)), [], 'runes jamais jouées');
  assert.deepEqual(Object.keys(AFFIXES).filter((id) => !seen.affixes.has(id)), [], 'affixes jamais joués');
  assert.deepEqual(['thorns', 'regen', 'armored', 'vampiric', 'hexer', 'evasive'].filter((id) => !seen.passives.has(id)), [], 'passifs jamais joués');
  assert.deepEqual(['attack', 'multiAttack', 'guard', 'curse', 'heal', 'enrage'].filter((id) => !seen.intents.has(id)), [], 'intentions jamais jouées');
});

/** Mort sous le coup de l'ennemi : le tour du joueur n'a pas commencé (la Grâce du tour d'avant ne compte pas). */
const bustedByBlow = (run, c) => c.phase === 'lost' && !splitBust(c.lastEvents, run, c).bust.length;

test('l’en-tête du tour ennemi s’accorde avec son nom', () => {
  const said = (name) => turnOf(name).slice('Au tour '.length);
  assert.equal(said('Rat des charniers'), 'du Rat des charniers');
  assert.equal(said('Le Bourdon'), 'du Bourdon');
  assert.equal(said('La Reine de sel'), 'de la Reine de sel');
  assert.equal(said('Goule affamée'), 'de la Goule affamée');
  assert.equal(said('L’Abbé des eaux'), 'de l’Abbé des eaux');
  assert.equal(said('Archiviste sans yeux'), 'de l’Archiviste sans yeux');
  assert.equal(said('Les Mains d’en bas'), 'des Mains d’en bas');
  assert.equal(said('Jumeaux de pierre'), 'des Jumeaux de pierre');
  assert.equal(said('Celui-d’en-bas'), 'de Celui-d’en-bas');
});

test('après un Farkle, le détail du tour finit à zéro (et non sur les dégâts qu’on aurait faits)', async () => {
  // combat-info.js tire core.js, qui s'attend à un navigateur : le strict nécessaire, rien n'est dessiné
  const def = (name, value) => name in globalThis || Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  def('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
  def('location', { search: '', hostname: 'test', href: 'http://test/', origin: 'http://test' });
  def('addEventListener', () => {});
  def('document', { addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], visibilityState: 'hidden', documentElement: { classList: { toggle() {}, add() {}, remove() {} }, dataset: {}, style: { setProperty() {} } }, body: { classList: { toggle() {}, add() {}, remove() {} }, dataset: {} } });
  const { tallySheet } = await import('../js/ui/ossuaire/combat-info.js');
  const core = { esc: String, fmt: (n) => String(n) };
  const run = newRun(defaultMeta(), { seed: 7 });
  run.relics = [];
  run.currentNodeId = run.map.nodes[0].id;
  startCombat(run, 'fossoyeur');
  const c = run.combat;
  c.phase = 'selecting';
  c.grace = 0;
  c.dice.forEach((d, i) => Object.assign(d, { state: 'table', value: [5, 5, 5, 2, 3, 4][i] }));
  for (const slot of [0, 1, 2]) toggleHold(run, slot);
  const from = viewOf(run, c);
  rollAgain(run);
  const { steps } = scoreStory(from, run, c, 0);
  const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text(tallySheet(core, run, c, steps, { past: true })), /500 × 2 = 1000 dégâts/, 'avant la perte');
  const lost = text(tallySheet(core, run, c, [...steps, lostStep(steps.at(-1).after)], { past: true }));
  assert.match(lost, /Rien ne marque tout est perdu 0 × 0 0 × 0 = 0 dégâts/);
  assert.doesNotMatch(lost, /1000/);
});

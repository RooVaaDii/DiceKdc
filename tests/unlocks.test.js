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
  assert.ok(U.ownsHead('roi', new Set(['tr800'])));
  assert.ok(!U.ownsHead('inconnue', new Set()));
  assert.ok(!U.ownsHead('constructor', new Set()));
  assert.deepEqual(U.rewardsOf('w1'), [{ kind: 'frame', id: 'cuir', label: 'Cuir clouté' }]);
  assert.deepEqual(U.rewardsOf('x-fion5'), [{ kind: 'head', id: 'mage', label: 'Mage' }]);
});

test('cleanLook : pièce inconnue ramenée au défaut, verrouillées signalées, médailles bornées', () => {
  const base = U.defaultLook('Zoé');
  assert.equal(U.cleanLook(null), null);
  assert.equal(U.cleanLook([]), null);
  assert.equal(U.cleanLook('or'), null);
  assert.equal(U.cleanLook(42), null);
  assert.deepEqual(U.cleanLook({ ...base, frame: 'diamant' }), base);
  assert.deepEqual(U.cleanLook({ ...base, frame: 'or' }, new Set()), { locked: ['frame:or'] });
  assert.equal(U.cleanLook({ ...base, frame: 'or' }, new Set(['g50'])).frame, 'or');
  assert.deepEqual(U.cleanLook({ ...base, medals: ['w1'] }, new Set()), { locked: ['medal:w1'] });
  // 4 médailles : coupées aux 2 premières, dans l'ordre choisi
  assert.deepEqual(U.cleanLook({ ...base, medals: ['w1', 'g5', 'b1', 'tr350'] }, new Set(['w1', 'g5', 'b1', 'tr350'])).medals, ['w1', 'g5']);
  assert.deepEqual(U.cleanLook({ ...base, medals: ['w1', 'w1'] }, new Set(['w1'])).medals, ['w1']);
  // id inconnu ou mal typé retiré sans erreur ; medals pas un tableau -> []
  assert.deepEqual(U.cleanLook({ ...base, medals: ['nope', 7, 'g5'] }, new Set(['g5'])).medals, ['g5']);
  assert.deepEqual(U.cleanLook({ ...base, medals: 'w1' }, new Set(['w1'])).medals, []);
  // couleur verrouillée sur deux clés : signalée une fois
  assert.deepEqual(U.cleanLook({ ...base, t1: 'pourpre', ct: 'pourpre' }, new Set()), { locked: ['tincture:pourpre'] });
  // pièce mal typée : défaut pour cette clé seulement
  assert.deepEqual(U.cleanLook({ ...base, t1: 5, charge: 'lys' }), { ...base, charge: 'lys' });
});

test('cleanLook : sortie v2 à 10 clés exactement, dans l\u2019ordre de DEFAULT_LOOK ; prestige', () => {
  const out = U.cleanLook({ ...U.defaultLook(), shape: 'rond', decor: 'dragon', crown: 'ailes', v: 1, foo: 1 });
  assert.deepEqual(Object.keys(out), Object.keys(U.DEFAULT_LOOK));
  assert.equal(Object.keys(out).length, 10);
  assert.equal(out.v, 2);
  assert.equal(U.cleanLook({ ...U.defaultLook(), prestige: 'duc' }).prestige, 'duc'); // le serveur vérifie seulement que l'id est connu
  assert.equal(U.cleanLook({ ...U.defaultLook(), prestige: 'empereur' }).prestige, 'auto');
  assert.equal(U.cleanLook({ ...U.defaultLook(), prestige: 3 }).prestige, 'auto');
  const { prestige: _, ...noPrestige } = U.defaultLook();
  assert.equal(U.cleanLook(noPrestige).prestige, 'auto');
});

const V1 = {
  v: 1, shape: 'rond', field: 'chevron', t1: 'azur', t2: 'argent', charge: 'cle', ct: 'argent', frame: 'or',
  decor: 'dragon', crown: 'ailes', fx: 'flammes', medals: ['w1', 'g5', 'b1'],
};

test('migration v1 -> v2 élément par élément : seuls les éléments supprimés reviennent au défaut', () => {
  const u = new Set(['w1', 'g5', 'b1', 'g50']);
  const out = U.cleanLook(V1, u);
  assert.deepEqual(out, { v: 2, field: 'plein', t1: 'azur', t2: 'argent', charge: 'cle', ct: 'argent', frame: 'or', fx: 'aucun', prestige: 'auto', medals: ['w1', 'g5'] });
  assert.deepEqual(U.fixLook(V1, u), out);
  assert.deepEqual(U.fixLook(V1, null), out);
  // chaque fond et chaque effet retirés reviennent au défaut, jamais « verrouillés »
  for (const id of U.REMOVED.field) assert.equal(U.cleanLook({ ...U.defaultLook(), field: id }, new Set()).field, 'plein', id);
  for (const id of U.REMOVED.fx) assert.equal(U.cleanLook({ ...U.defaultLook(), fx: id }, new Set()).fx, 'aucun', id);
  for (const k of ['field', 'fx']) for (const id of U.REMOVED[k]) assert.equal(U.partOf(k, id), null, `${k}:${id}`);
  // look v2 verrouillé -> { locked }
  const v2 = { ...U.defaultLook(), frame: 'royal', fx: 'lueur-3', medals: ['w100'] };
  assert.deepEqual(U.cleanLook(v2, new Set()), { locked: ['frame:royal', 'fx:lueur-3', 'medal:w100'] });
  // look non objet -> null
  for (const bad of [null, undefined, 'x', 1, [], [V1], true]) assert.equal(U.cleanLook(bad, u), null);
});

test('fixLook : ne rend jamais null ; pièces verrouillées au défaut, médailles non atteintes retirées ; null = confiance', () => {
  for (const bad of [null, undefined, 'x', 1, [], true]) assert.deepEqual(U.fixLook(bad), U.defaultLook());
  const v2 = { ...U.defaultLook(), frame: 'royal', t1: 'hermine', fx: 'lueur-3', charge: 'tour', medals: ['w100', 'w1', 'g5'] };
  assert.deepEqual(U.fixLook(v2, new Set(['w1', 'g5'])), { ...U.defaultLook(), medals: ['w1', 'g5'] });
  assert.deepEqual(U.fixLook(v2, new Set(['w1', 'g5', 'w10', 'x-crush'])), { ...U.defaultLook(), t1: 'hermine', charge: 'tour', medals: ['w1', 'g5'] });
  const trusted = U.fixLook(v2, null);
  assert.deepEqual(trusted, { ...v2, medals: ['w100', 'w1'] });
  assert.deepEqual(U.fixLook(v2), trusted);
  // un élément inconnu ne fait plus tomber toute la bannière
  assert.equal(U.fixLook({ ...v2, field: 'firmament' }, null).frame, 'royal');
});

test('lookOf : bannière du profil réparée pièce par pièce ; paliers inconnus = confiance', () => {
  const look = { ...U.defaultLook('A'), frame: 'fer' };
  assert.equal(U.lookOf('A', { look, unlocks: ['c-fight'] }).frame, 'fer');
  assert.deepEqual(U.lookOf('A', { look, unlocks: ['x-streak3'] }), U.defaultLook('A')); // ancien palier seul : rien
  assert.equal(U.lookOf('A', { look, unlocks: ['x-streak3'], legacy: ['frame:fer'] }).frame, 'fer'); // droit acquis figé
  assert.deepEqual(U.lookOf('A', { look, legacy: ['frame:fer'] }), { ...U.defaultLook('A'), frame: 'fer' }); // unlocks absent : confiance
  assert.deepEqual(U.lookOf('A', { look, unlocks: [] }), U.defaultLook('A'));
  assert.equal(U.lookOf('A', { look }).frame, 'fer'); // adversaire en ligne : unlocks absent
  assert.deepEqual(U.lookOf('A', { unlocks: [] }), U.defaultLook('A'));
  assert.deepEqual(U.lookOf('A'), U.defaultLook('A'));
  assert.equal(U.lookOf('A', { look: { ...V1 }, unlocks: ['g50'] }).frame, 'or');
});

test('owns / ownsHead : un ancien palier seul ne donne plus rien ; seuls les droits figés (legacy) comptent', () => {
  assert.ok(!U.owns('frame', 'royal', new Set()));
  assert.ok(U.owns('frame', 'royal', new Set(['w100'])));
  // nouveau joueur qui atteint l'ancien palier : rien (un palier, un élément)
  assert.ok(!U.owns('frame', 'royal', new Set(['tr1000'])));
  assert.ok(!U.owns('field', 'marbre', new Set(['x-clean'])));
  assert.ok(!U.owns('frame', 'braise', new Set(['x-hot'])));
  assert.ok(!U.ownsHead('roi', new Set(['tr500'])));
  assert.ok(!U.ownsHead('mage', new Set(['w1'])));
  // droits figés à la migration : 'kind:id' dans le Set des droits
  assert.ok(U.owns('field', 'marbre', new Set(['field:marbre'])));
  assert.ok(U.ownsHead('roi', new Set(['head:roi'])));
  assert.ok(!U.owns('field', 'gironne', new Set(['field:marbre'])));
  assert.ok(U.owns('charge', 'hache', new Set())); // devenue libre
  assert.ok(!U.owns('fx', 'flammes', new Set(['tr700']))); // effet v1 : n'existe plus
  assert.ok(!U.owns('shape', 'classique', new Set()));
  // la clé de LEGACY_NEED désigne une pièce qui existe, son palier aussi, et il diffère du palier v2
  for (const [key, old] of Object.entries(U.LEGACY_NEED)) {
    const [kind, id] = key.split(':');
    const need = kind === 'head' ? U.headNeed(id) : U.partOf(kind, id)?.need;
    assert.ok(need, key);
    assert.ok(U.RULE[old], key);
    assert.notEqual(need, old, key);
    assert.ok(!key.startsWith('fx:'), key);
    // ancien palier seul : plus rien ; droit figé : la pièce
    const has = (set) => (kind === 'head' ? U.ownsHead(id, set) : U.owns(kind, id, set));
    assert.ok(!has(new Set([old])), key);
    assert.ok(has(new Set([key])), key);
  }
  assert.ok(Object.isFrozen(U.LEGACY_NEED));
  // une pièce verrouillée tenue par droit figé passe cleanLook ; l'ancien palier seul : 403
  assert.equal(U.cleanLook({ ...U.defaultLook(), frame: 'runique' }, U.rightsOf({ unlocks: ['c-won'], legacy: ['frame:runique'] })).frame, 'runique');
  assert.deepEqual(U.cleanLook({ ...U.defaultLook(), frame: 'runique' }, new Set(['c-won'])), { locked: ['frame:runique'] });
});

test('legacyOf / rightsOf : droits v1 figés à la migration, sans toucher aux paliers ni à l’XP', () => {
  assert.deepEqual(U.legacyOf([]), []);
  assert.deepEqual(U.legacyOf(null), []);
  assert.ok(U.legacyOf(['x-clean']).includes('field:marbre'));
  assert.ok(U.legacyOf(['x-clean']).includes('head:ombre'));
  assert.deepEqual(U.legacyOf(['tr500']), ['head:roi']);
  // toutes les clés pour qui avait tous les anciens paliers
  assert.deepEqual(U.legacyOf(Object.values(U.LEGACY_NEED)).sort(), Object.keys(U.LEGACY_NEED).sort());
  const p = { games: 4, wins: 2, unlocks: ['x-clean', 'tr500'], legacy: U.legacyOf(['x-clean', 'tr500']) };
  assert.equal(U.xpOf(p), U.xpOf({ ...p, legacy: undefined })); // l'XP ne compte que les paliers
  const r = U.rightsOf(p);
  assert.ok(r.has('x-clean') && r.has('field:marbre') && r.has('head:roi'));
  assert.equal(U.rightsOf(null).size, 0);
  // médailles : un droit figé n'est pas un palier
  assert.deepEqual(U.cleanLook({ ...U.defaultLook(), medals: ['x-clean'] }, U.rightsOf({ legacy: ['field:marbre'] })), { locked: ['medal:x-clean'] });
});

/* ------------------------------------------------------------------ */
/* Table d'obtention (INTEGRATION.md, 2.2 à 2.4)                      */
/* ------------------------------------------------------------------ */

const locked = () => [
  ...U.PART_KINDS.flatMap((k) => U.PARTS[k].filter((p) => p.need).map((p) => ({ key: `${k}:${p.id}`, need: p.need }))),
  ...U.HEAD_UNLOCKS.filter((h) => h.need).map((h) => ({ key: `head:${h.id}`, need: h.need })),
];

const TABLE = {
  2: { tr350: 'field:gironne', g5: 'head:viking', g10: 'head:medecin', w1: 'frame:cuir', b1: 'head:pirate', 'x-tdb5': 'charge:cor', 'x-fion5': 'head:mage', w5: 'head:barbare', b5: 'head:druide', 'x-powers1': 'head:alchimiste', 'x-hot3': 'tincture:pourpre' },
  3: { tr400: 'fx:lueur-1', tr450: 'field:damas', tr500: 'field:vitrail', tr550: 'charge:couronne', g25: 'frame:bronze', w10: 'tincture:hermine', b10: 'frame:givre', b3: 'charge:capybara', 'c-fight': 'frame:fer', 'x-turn1000': 'charge:soleil', 'x-hot': 'fx:braises-1', 'x-clean': 'fx:givre-1', 'x-table5': 'field:etoiles', 'x-powers5': 'fx:eclairs-1', 'x-tdb20': 'head:erudit', 'x-fion20': 'head:ombre' },
  4: { tr600: 'fx:lueur-2', tr700: 'field:dore', tr800: 'head:roi', g50: 'frame:or', w25: 'tincture:vair', b25: 'tincture:tenne', 'c-boss': 'fx:brume-1', 'c-act': 'fx:arcanes-1', 'x-turn1500': 'head:mousquetaire', 'x-streak3': 'frame:braise', 'x-crush': 'charge:tour', 'x-turn2000': 'field:marbre', 'x-clean3': 'head:eveque' },
  5: { tr1000: 'fx:lueur-3', g100: 'field:gemmes', w50: 'field:rayons', 'c-won': 'fx:arcanes-2', 'c-heroic': 'frame:runique', 'x-turn3000': 'fx:eclairs-2', 'x-streak5': 'fx:braises-2', g200: 'field:constellations', w100: 'frame:royal' },
};

test('table : 49 règles, 49 éléments verrouillés, aucun palier partagé, chaque règle débloque exactement un élément', () => {
  assert.equal(U.RULES.length, 49);
  assert.equal(new Set(U.RULES.map((r) => r.id)).size, 49);
  const l = locked();
  assert.equal(l.length, 49);
  assert.equal(new Set(l.map((x) => x.need)).size, 49, 'palier partagé');
  for (const r of U.RULES) assert.equal(U.rewardsOf(r.id).length, 1, r.id);
  for (const x of l) assert.ok(U.RULE[x.need], `${x.key} : ${x.need}`);
});

test('table : RULE_TIER couvre exactement les règles ; effectifs 11/16/13/9 ; table 2.3 à l\u2019identique', () => {
  assert.deepEqual(Object.keys(U.RULE_TIER).sort(), U.RULES.map((r) => r.id).sort());
  for (const t of Object.values(U.RULE_TIER)) assert.ok(t >= 2 && t <= 5);
  const count = { 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const x of locked()) count[U.tierOf(x.need)]++;
  assert.deepEqual(count, { 2: 11, 3: 16, 4: 13, 5: 9 });
  const got = Object.fromEntries(locked().map((x) => [x.need, x.key]));
  for (const [tier, rows] of Object.entries(TABLE)) for (const [need, key] of Object.entries(rows)) {
    assert.equal(got[need], key, need);
    assert.equal(U.RULE_TIER[need], Number(tier), need);
  }
  assert.equal(U.tierOf(null), 1);
  assert.equal(U.tierOf(undefined), 1);
  assert.equal(U.tierOf('palier-inconnu'), 3);
});

test('table : éléments libres (35) ; aucun effet ni cadre animé en T2 ; effets T3 et plus', () => {
  const free = (k) => U.PARTS[k].filter((p) => !p.need).map((p) => p.id);
  assert.deepEqual(free('frame'), ['parchemin', 'chene']);
  assert.deepEqual(free('field'), ['plein', 'parti', 'coupe', 'fasce', 'pale', 'cercle', 'echiquete', 'tranche', 'ecartele', 'losange']);
  assert.deepEqual(free('tincture'), ['or', 'argent', 'gueules', 'azur', 'sinople', 'sable']);
  assert.deepEqual(free('charge'), ['aucun', 'lys', 'etoile', 'de', 'coeur', 'chope', 'cle', 'hache', 'epee', 'croissant']);
  assert.deepEqual(U.FREE_HEADS, ['chevalier', 'chaperon', 'moine', 'cuisinier', 'archer', 'troubadour']);
  assert.deepEqual(free('fx'), ['aucun']);
  for (const k of U.PART_KINDS) assert.ok(free(k).includes(U.DEFAULT_LOOK[Object.keys(U.LOOK_KEYS).find((x) => U.LOOK_KEYS[x] === k)]), k);
  for (const p of U.PARTS.fx) if (p.need) assert.ok(U.tierOf(p.need) >= 3, p.id);
  for (const id of ['givre', 'braise', 'runique', 'royal']) assert.ok(U.tierOf(U.partOf('frame', id).need) >= 3, id); // cadres animés (étincelles, braise, runes)
});

test('table : ordre croissant des familles', () => {
  const t = (kind, id) => U.tierOf(kind === 'head' ? U.headNeed(id) : U.partOf(kind, id).need);
  const fams = [
    ['field', ['etoiles', 'constellations']],
    ['frame', ['fer', 'braise']],
    ['frame', ['or', 'royal']],
    ['tincture', ['hermine', 'vair']],
    ['fx', ['lueur-1', 'lueur-2', 'lueur-3']],
    ['fx', ['eclairs-1', 'eclairs-2']],
    ['fx', ['braises-1', 'braises-2']],
    ['fx', ['arcanes-1', 'arcanes-2']],
    ['field', ['damas', 'dore']],
  ];
  for (const [kind, ids] of fams) for (let i = 1; i < ids.length; i++) assert.ok(t(kind, ids[i - 1]) < t(kind, ids[i]), `${kind}:${ids[i - 1]} < ${ids[i]}`);
  // les familles déclarées (fam) suivent le même ordre dans PARTS
  for (const kind of ['frame', 'fx']) {
    const byFam = {};
    for (const p of U.PARTS[kind]) if (p.fam) (byFam[p.fam] ??= []).push(t(kind, p.id));
    for (const [fam, ts] of Object.entries(byFam)) assert.deepEqual(ts, [...ts].sort((a, b) => a - b), `${kind}/${fam}`);
  }
});

test('effets : un id par niveau, avec libellé et famille ; ids v1 inconnus', () => {
  const fx = U.PARTS.fx.filter((p) => p.id !== 'aucun');
  assert.deepEqual(fx.map((p) => p.id), ['lueur-1', 'lueur-2', 'lueur-3', 'eclairs-1', 'eclairs-2', 'braises-1', 'braises-2', 'arcanes-1', 'arcanes-2', 'brume-1', 'givre-1']);
  for (const p of fx) {
    assert.ok(p.label && p.need, p.id);
    assert.equal(p.fam, p.id.split('-')[0], p.id);
  }
  assert.equal(U.partOf('fx', 'lueur-2').label, 'Lueur dorée II');
  assert.equal(U.partOf('fx', 'arcanes-2').label, 'Arcanes : couronne complète');
});

test('look v2 : PARTS sans shape, decor ni crown ; défauts ; MEDALS_MAX = 2', () => {
  assert.deepEqual(U.PART_KINDS, ['field', 'tincture', 'charge', 'frame', 'fx']);
  for (const k of ['shape', 'decor', 'crown']) assert.ok(!(k in U.PARTS), k);
  assert.equal(U.MEDALS_MAX, 2);
  assert.equal(U.LOOK_VERSION, 2);
  assert.equal(U.UNLOCK_RULES, 3);
  assert.deepEqual({ ...U.DEFAULT_LOOK }, { v: 2, field: 'plein', t1: 'gueules', t2: 'or', charge: 'de', ct: 'or', frame: 'parchemin', fx: 'aucun', prestige: 'auto', medals: [] });
  assert.ok(Object.isFrozen(U.DEFAULT_LOOK));
  assert.deepEqual(U.LOOK_KEYS, { field: 'field', t1: 'tincture', t2: 'tincture', charge: 'charge', ct: 'tincture', frame: 'frame', fx: 'fx' });
  const d = U.defaultLook();
  d.medals.push('w1');
  assert.deepEqual(U.DEFAULT_LOOK.medals, []); // defaultLook rend une copie
});

test('nouvelles règles : groupe, métrique, objectif, rang, ordre dans le groupe', () => {
  const NEW = {
    w5: ['parties', 'wins', 5, 2], w100: ['parties', 'wins', 100, 5], g200: ['parties', 'games', 200, 5], b5: ['bots', 'botWins', 5, 2],
    tr550: ['trophees', 'peak', 550, 3], 'x-powers1': ['exploits', 'powersWins', 1, 2], 'x-hot3': ['exploits', 'hot', 3, 2],
    'x-tdb5': ['exploits', 'tdb', 1, 2], 'x-tdb20': ['exploits', 'tdb', 3, 3], tr800: ['trophees', 'peak', 750, 4], tr1000: ['trophees', 'peak', 850, 5], 'x-fion20': ['exploits', 'fion', 20, 3], 'x-turn2000': ['exploits', 'bestTurn', 2000, 4],
    'x-clean3': ['exploits', 'cleanWins', 3, 4], 'x-streak5': ['exploits', 'streak', 5, 5],
  };
  for (const [id, [group, metric, goal, tier]] of Object.entries(NEW)) {
    const r = U.RULE[id];
    assert.ok(r, id);
    assert.deepEqual([r.group, r.metric, r.goal, U.RULE_TIER[id]], [group, metric, goal, tier], id);
    assert.ok(r.label && r.desc, id);
  }
  // dans un groupe, une même métrique va par objectif croissant
  for (const [g] of U.GROUPS) {
    const last = {};
    for (const r of U.RULES.filter((x) => x.group === g)) {
      if (r.metric in last) assert.ok(r.goal > last[r.metric], r.id);
      last[r.metric] = r.goal;
    }
  }
  const f = U.factsOf([], { peak: 560 });
  assert.ok(U.unlockedOf(f).includes('tr550'));
  assert.deepEqual(U.unlockedOf({ hot: 3 }), ['x-hot3']);
});

test('prestige : rangs, rankOfLevel, prestigeOf', () => {
  assert.deepEqual(U.PRESTIGE.map((r) => [r.id, r.lvl, r.tier]), [['ecuyer', 5, 1], ['chevalier', 10, 2], ['banneret', 20, 3], ['baron', 30, 4], ['comte', 40, 5], ['duc', 50, 5]]);
  assert.equal(U.rankOfLevel(1), null);
  assert.equal(U.rankOfLevel(4), null);
  assert.equal(U.rankOfLevel(5).id, 'ecuyer');
  assert.equal(U.rankOfLevel(19).id, 'chevalier');
  assert.equal(U.rankOfLevel(99).id, 'duc');
  const look = (prestige) => ({ ...U.defaultLook(), prestige });
  assert.equal(U.prestigeOf(look('auto'), 25).id, 'banneret');
  assert.equal(U.prestigeOf(look('chevalier'), 25).id, 'chevalier'); // choix atteint
  assert.equal(U.prestigeOf(look('duc'), 25).id, 'banneret'); // choix non atteint : comme auto
  assert.equal(U.prestigeOf(look('ecuyer'), 4), null); // sous le niveau 5
  assert.equal(U.prestigeOf(look('auto'), 4), null);
  assert.equal(U.prestigeOf(look('inconnu'), 12).id, 'chevalier');
  assert.equal(U.prestigeOf(null, 12).id, 'chevalier');
  assert.equal(U.prestigeOf(look('duc'), 50), U.PRESTIGE.at(-1)); // l'objet de PRESTIGE lui-même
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

test('règles 3 : seuils abaissés, textes accordés aux seuils, bannières et droits d’avant gardés', () => {
  // le seuil écrit dans le texte est celui de la règle
  for (const r of U.RULES.filter((x) => x.group === 'trophees')) assert.equal(Number(r.label.replace(/\D/g, '')), r.goal, r.id);
  assert.equal(U.RULE.tr1000.desc, 'Atteindre 850 trophées.');
  assert.match(U.RULE['x-tdb5'].desc, /une fois/);
  assert.match(U.RULE['x-tdb20'].desc, / 3 fois/);
  assert.deepEqual(U.unlockedOf({ peak: 760, tdb: 1 }).filter((id) => /^tr[78]|^x-tdb|^tr1000/.test(id)), ['tr700', 'tr800', 'x-tdb5']);
  assert.ok(U.unlockedOf({ peak: 850, tdb: 3 }).includes('tr1000'));
  // une pièce portée grâce à l'ancien palier reste valide : même id
  const look = { ...U.defaultLook(), fx: 'lueur-3', charge: 'cor' };
  assert.equal(U.cleanLook(look, new Set(['tr1000', 'x-tdb5'])).fx, 'lueur-3');
});

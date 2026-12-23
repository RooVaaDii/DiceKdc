/**
 * Cartes d'explication de l'Ossuaire : comprises en 3 secondes. Ce test tient les limites de longueur (tuto, feuilles,
 * descriptions du contenu, Règles) et compare au moteur chaque chiffre qu'elles annoncent.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

/* kit.js importe core.js, qui s'attend à un navigateur : le strict nécessaire, rien n'est dessiné. */
const mem = new Map();
const def = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
def('localStorage', { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) });
def('location', { search: '', hostname: 'test', href: 'http://test/', origin: 'http://test' });
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
const cls = { toggle() {}, add() {}, remove() {} };
def('document', { addEventListener() {}, removeEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], visibilityState: 'hidden', documentElement: { classList: cls, dataset: {} }, body: { dataset: {}, classList: cls } });
globalThis.fetch = async () => {
  throw new TypeError('hors ligne');
};
const every = globalThis.setInterval;
globalThis.setInterval = (...a) => {
  const t = every(...a);
  t.unref?.();
  return t;
};

const C = await import('../js/ossuaire/content/index.js');
const RUN = await import('../js/ossuaire/core/run.js');
const CB = await import('../js/ossuaire/core/combat.js');
const SC = await import('../js/ossuaire/core/scoring.js');
const META = await import('../js/ossuaire/core/meta.js');
const SES = await import('../js/ui/ossuaire/session.js');
const GL = await import('../js/ui/ossuaire/glossary.js');
const KIT = await import('../js/ui/ossuaire/kit.js');
const INFO = await import('../js/ui/ossuaire/combat-info.js');
const TUTO = await import('../js/ui/ossuaire/tuto.js');

const LIMITS = { tutoTitle: 5, tuto: 140, line: 100, scope: 32, ex: 90, detail: 80, details: 3, hint: 60 };
const plain = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/[ \n\t]+/g, ' ').trim();
const words = (s) => s.split(/[\s\u00a0\u202f]+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
const num = (n) => String(Math.round(n * 100) / 100).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
const sentences = (s) => (s.match(/[.!?…](?=\s|$)/g) ?? []).length;

const meta = META.defaultMeta();
/** Une descente neuve face à un ennemi, avec l'état voulu. */
function fight(enemyId = 'roi_os', over = {}, run = RUN.newRun(meta, { seed: 7 })) {
  CB.startCombat(run, enemyId);
  Object.assign(run.combat.enemy, over);
  return run;
}
const core = {
  html: '',
  esc: (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  fmt: num,
  ico: () => '',
  closeModal() {},
  modalOpen: () => false,
  openModal(html) {
    core.html = html;
  },
};
const sheet = (kind, id, run = null) => {
  Object.assign(SES.state(), { run, meta, view: run ? null : 'chapel' });
  core.html = '';
  KIT.actions['oss-info']({ dataset: { kind, id } }, core);
  return core.html;
};
const live = (id, run) => plain(GL.liveLine(id, run, meta));

describe('textes : une carte = une idée, dans les limites', () => {
  it('tuto : titre de 5 mots au plus, une ou deux phrases, 140 caractères au plus, et une vignette', () => {
    for (const { key } of TUTO.KEYS) {
      for (let i = 0; i < TUTO.cardCount(key); i++) {
        TUTO.show(core, `${key}:${i}`);
        const title = plain(/oss-tuto-title">([\s\S]*?)<\/h2>/.exec(core.html)[1]);
        const paras = core.html.match(/<p class="oss-tuto-text">[\s\S]*?<\/p>/g);
        assert.equal(paras.length, 1, `${key}:${i} : un seul paragraphe`);
        const text = plain(paras[0]);
        assert.ok(words(title) <= LIMITS.tutoTitle, `${key}:${i} titre « ${title} »`);
        assert.ok(text.length <= LIMITS.tuto, `${key}:${i} : ${text.length} caractères`);
        assert.ok(sentences(text) <= 2, `${key}:${i} : ${sentences(text)} phrases`);
        assert.match(core.html, /<div class="oss-tuto-scene"[^>]*><span/, `${key}:${i} : sans vignette`);
      }
    }
  });

  it('terme : une phrase de 100 caractères, une étiquette, un exemple, trois détails courts au plus', () => {
    for (const [id, t] of Object.entries(GL.TERMS)) {
      assert.ok(t.short.length <= LIMITS.line, `${id} : ${t.short.length} caractères`);
      assert.ok(sentences(t.short) <= 2, `${id} : trop de phrases`);
      assert.ok((t.scope ?? '').length <= LIMITS.scope, `${id} : durée « ${t.scope} »`);
      assert.ok((t.ex ?? '').length <= LIMITS.ex, `${id} : exemple de ${t.ex?.length}`);
      assert.ok(Array.isArray(t.details) && t.details.length <= LIMITS.details, `${id} : ${t.details?.length} détails`);
      for (const d of t.details) assert.ok(d.length <= LIMITS.detail, `${id} : détail de ${d.length}`);
      assert.equal('long' in t, false, `${id} : le second paragraphe est revenu`);
    }
  });

  it('contenu : chaque description tient en 100 caractères et deux phrases', () => {
    const regs = [C.AFFIXES, C.CURSES, C.TRAITS, C.COMBOS, C.DICE, C.RELICS, C.RUNES, C.HERITAGES, C.UNLOCKS, C.CERCLES];
    for (const reg of regs) for (const d of Object.values(reg)) {
      assert.ok(d.desc.length <= LIMITS.line, `${d.id ?? d.kind ?? d.level} : ${d.desc.length}`);
      assert.ok(sentences(d.desc) <= 3, `${d.id ?? d.kind ?? d.level} : trop de phrases`);
    }
    for (const c of Object.values(C.RUN_CURSES)) assert.ok(c.desc.length <= LIMITS.line, c.id);
    for (const b of Object.values(C.BIOMES)) if (b.rule) assert.ok(b.rule.desc.length <= LIMITS.line, b.id);
    for (const [k, v] of Object.entries(KIT.NODE_INFO)) assert.ok(v.hint.length <= LIMITS.hint, `${k} : ${v.hint.length}`);
  });

  it('feuilles : une seule grande phrase, un seul volet « Détails », trois lignes au plus', () => {
    const run = fight('roi_os', { poison: 4, strength: 2, shield: 200 });
    const kinds = {
      die: C.DICE, relic: C.RELICS, rune: C.RUNES, trait: C.TRAITS, enemy: C.ENEMIES, heritage: C.HERITAGES,
      combo: C.COMBOS, biome: C.BIOMES, curse: C.CURSES, runcurse: C.RUN_CURSES,
    };
    for (const r of [null, run]) for (const [kind, reg] of Object.entries(kinds)) for (const id of Object.keys(reg)) {
      const html = sheet(kind, id, r);
      assert.ok(html, `${kind} ${id} : feuille vide`);
      assert.ok((html.match(/class="oss-line"/g) ?? []).length <= 1, `${kind} ${id}`);
      const more = html.match(/<details class="oss-more">[\s\S]*?<\/details>/g) ?? [];
      assert.ok(more.length <= 1, `${kind} ${id}`);
      assert.ok((more[0]?.match(/<li>/g) ?? []).length <= LIMITS.details, `${kind} ${id}`);
      assert.doesNotMatch(plain(html), /undefined|NaN|null|\{counter\}/, `${kind} ${id}`);
    }
  });

  it('Règles : une règle par ligne, 100 caractères au plus, le premier volet seul ouvert', () => {
    Object.assign(SES.state(), { run: null, meta, view: 'home' });
    const html = KIT.rulesHtml();
    const lines = html.match(/<li>(?:(?!<li)[\s\S])*?<\/li>/g);
    assert.ok(lines.length > 15);
    for (const l of lines) assert.ok(plain(l).length <= LIMITS.line, plain(l));
    assert.equal((html.match(/<details class="oss-rsec"/g) ?? []).length, 4);
    assert.equal((html.match(/<details class="oss-rsec" open>/g) ?? []).length, 1);
    for (const c of Object.values(C.COMBOS)) assert.ok(html.includes(c.name), c.name);
  });

  it('vocabulaire : un mot = une chose', () => {
    const all = [
      ...Object.values(GL.TERMS).flatMap((t) => [t.short, t.ex ?? '', ...t.details]),
      ...[C.AFFIXES, C.CURSES, C.RUN_CURSES, C.TRAITS, C.DICE, C.RELICS, C.RUNES, C.HERITAGES, C.UNLOCKS, C.CERCLES].flatMap((r) => Object.values(r).map((d) => d.desc)),
    ];
    for (const t of all) {
      assert.doesNotMatch(t, /à l’encaissement/, t);
      assert.doesNotMatch(t, /dégâts infligés|points de vie max|isolés?\b|passif/i, t);
      assert.doesNotMatch(t, /[a-z]'[a-z]/i, `apostrophe droite : ${t}`);
    }
    assert.equal(GL.intentName({ kind: 'guard', value: 20 }), 'Bouclier 20', 'la Garde est au joueur');
  });
});

describe('textes : les chiffres sont ceux du moteur', () => {
  it('poison : la perte et la charge annoncées sont celles du tour ennemi', () => {
    for (const [charges, hp, shield] of [[4, 19500, 0], [1, 8000, 50], [7, 12345, 900]]) {
      const run = fight('roi_os', { poison: charges, hp, shield, phase: 2, passive: null });
      const text = live('poison', run);
      run.combat.phase = 'enemyTurn';
      CB.runEnemyTurn(run);
      const lost = hp - run.combat.enemy.hp;
      assert.ok(text.includes(`−${num(lost)} PV`), `${text} / perdu ${lost}`);
      assert.equal(run.combat.enemy.poison, charges - 1);
      assert.ok(charges > 1 ? text.includes(`puis ${charges - 1}.`) : /puis plus rien/.test(text), text);
    }
    assert.match(live('poison', fight('roi_os', { poison: 4, hp: 100 })), /il en meurt/);
    assert.equal(live('poison', fight('roi_os', { poison: 0 })), '');
    assert.equal(GL.TERMS.poison.ex.includes('−120, puis −90, puis −60, puis −30'), true);
    assert.equal(GL.poisonPerCharge(2000), 30);
  });

  it('Farkle : les risques annoncés sont comptés sur tous les lancers', () => {
    const odds = [1, 2, 3].map((n) => {
      let bad = 0;
      for (let k = 0; k < 6 ** n; k++) if (!SC.scoringPossible(Array.from({ length: n }, (_, i) => (Math.floor(k / 6 ** i) % 6) + 1))) bad++;
      return Math.round((100 * bad) / 6 ** n);
    });
    assert.deepEqual(GL.FARKLE_ODDS, odds);
    assert.deepEqual(odds, [67, 44, 28]);
    assert.match(GL.TERMS.farkle.ex, /1 dé : 67 %, 2 dés : 44 %, 3 dés : 28 %/);
  });

  it('intention : les PV annoncés sont ceux que le tour ennemi retire', () => {
    for (const guard of [0, 3, 6, 40]) {
      const run = fight('roi_os', { passive: null, strength: 2 });
      run.combat.playerGuard = guard;
      const it = CB.currentIntent(run.combat, run);
      assert.ok(['attack', 'multiAttack'].includes(it.kind));
      const text = plain(GL.figures(GL.intentText(it, guard)));
      const before = run.hp;
      run.combat.phase = 'enemyTurn';
      CB.runEnemyTurn(run);
      const lost = before - run.hp;
      if (lost) assert.ok(text.includes(`Vous perdrez ${num(lost)} PV`), `${text} / perdu ${lost}`);
      else assert.equal(text, 'Votre Garde absorbe tout.');
    }
  });

  it('fiole, intérêts, cercle : mêmes chiffres que la descente', () => {
    const run = RUN.newRun(meta, { seed: 3 });
    run.hp = 20;
    const heal = RUN.fioleHeal(run);
    assert.match(live('fiole', run), new RegExp(`\\+${heal} PV`));
    assert.match(GL.TERMS.fiole.ex, new RegExp(`\\+${Math.ceil(60 * RUN.FIOLE_HEAL_RATIO)} PV`));
    RUN.useFiole(run);
    assert.equal(run.hp, 20 + heal);
    run.gold = 13;
    assert.ok(live('interets', run).includes(`+${Math.floor(13 / RUN.INTEREST_STEP)}`));
    assert.equal(C.CERCLES[1].mods.cendresMult, 1.15);
  });

  it('combinaisons : points et mult de base, puis par niveau', () => {
    for (const [kind, c] of Object.entries(C.COMBOS)) {
      for (const lv of [1, 3]) {
        const v = SC.comboValue(kind, 4, { [kind]: lv });
        const text = GL.comboGain(kind, lv);
        assert.ok(text.includes(`${num(v.points)} points`), `${kind} niveau ${lv} : ${text}`);
        assert.equal(v.mult ? text.includes(`+${num(v.mult)} mult`) : !/mult/.test(text), true, `${kind} niveau ${lv} : ${text}`);
      }
      const base = SC.comboValue(kind, 4, { [kind]: 1 }).points;
      const quoted = { one: 100, five: 50, lowStraight: 500, highStraight: 750, fullStraight: 1500, threePairs: 750, twoTriples: 2500 }[kind];
      if (quoted) assert.ok(quoted === base && c.desc.includes(num(quoted)), `${kind} : ${c.desc}`);
    }
    const p = (k, f) => SC.comboValue(k, f, { [k]: 1 }).points;
    assert.deepEqual([p('triple', 4), p('triple', 1), p('quad', 4), p('quint', 4), p('sext', 4)], [400, 1000, 800, 1600, 3200]);
  });

  it('dés : ce que la phrase dit des faces est vrai', () => {
    const N = { un: 1, deux: 2, trois: 3, quatre: 4 };
    const count = (d, f) => d.faces.filter((x) => x === f).length;
    for (const d of Object.values(C.DICE)) {
      const t = d.desc.toLowerCase();
      for (const [, n, what] of t.matchAll(/(un|deux|trois|quatre) (as|joker|[2-6])(?!\d)/g)) {
        const f = what === 'as' ? 1 : what === 'joker' ? 0 : Number(what);
        assert.equal(count(d, f), N[n], `${d.id} : « ${n} ${what} », faces ${d.faces}`);
      }
      if (/ni as ni 5/.test(t)) assert.equal(count(d, 1) + count(d, 5), 0, d.id);
      if (/ni 5 ni 6/.test(t)) assert.equal(count(d, 5) + count(d, 6), 0, d.id);
      if (/pas d’as/.test(t)) assert.equal(count(d, 1), 0, d.id);
      for (const [, f] of t.matchAll(/pas de (\d)/g)) assert.equal(count(d, Number(f)), 0, `${d.id} : pas de ${f}`);
      if (/trois valeurs seulement/.test(t)) assert.equal(new Set(d.faces).size, 3, d.id);
      if (/que des 2 et des 4/.test(t)) assert.deepEqual([...new Set(d.faces)].sort(), [2, 4], d.id);
      if (/il ne marque jamais/.test(t)) assert.equal(KIT.soloOdds(d.faces), 0, d.id);
    }
    assert.equal(KIT.soloOdds(C.DICE.os.faces), 2);
  });

  it('reliques à gain variable : la ligne « Ici » donne ce que le hook ajoute, sans toucher au compteur', () => {
    const run = fight('roi_os', { poison: 8 });
    run.gold = 85;
    run.hp = Math.max(1, run.maxHp - 40);
    run.dice[0].trait = 'venin';
    run.dice[1].trait = 'dore';
    const cases = { chapelet: 16, registre: 30, tambour: 1, tison: 2, balance: 0, couronne_or: 0, saignee: 0, glas: 0, soufflet: 0, ostensoir: 0, calice_noir: 0 };
    for (const [id, counter] of Object.entries(cases)) {
      const inst = { uid: 'r1', defId: id, counter };
      const got = C.RELICS[id].onBank({ run, combat: run.combat, relic: { ...inst } });
      const text = plain(GL.relicLive(inst, run));
      assert.equal(inst.counter, counter, `${id} : compteur modifié`);
      assert.ok(got, `${id} : le cas du test ne rapporte rien`);
      if (got.points) assert.ok(text.includes(`+${num(got.points)} points`), `${id} : ${text}`);
      if (got.mult) assert.ok(text.includes(`+${num(got.mult)} mult`), `${id} : ${text}`);
      if (got.xmult) assert.ok(text.includes(`×${num(got.xmult)} mult`), `${id} : ${text}`);
    }
    // Fiole de venin : l'annonce suit le compteur réel
    for (let n = 0; n < 9; n++) {
      const inst = { uid: 'r1', defId: 'fiole_venin', counter: n };
      const now = /à votre prochain encaissement/.test(plain(GL.relicLive(inst, run)));
      const got = C.RELICS.fiole_venin.onBank({ run, combat: run.combat, relic: { ...inst } });
      assert.equal(!!got?.poison, now, `fiole de venin, compteur ${n}`);
    }
  });

  it('fiche d’ennemi en combat : prochain tour, poison et seconde phase chiffrés', () => {
    const run = fight('roi_os', { poison: 4, strength: 2, shield: 200 });
    Object.assign(SES.state(), { run, meta, view: null });
    const text = plain(INFO.foeSheet(core, run, run.combat));
    assert.ok(text.includes(GL.intentName(CB.currentIntent(run.combat, run))));
    assert.ok(text.includes(`−${num(INFO.poisonLoss(run.combat.enemy.maxHp, 4, run.combat.enemy.hp))} PV`));
    assert.ok(text.includes(`Sous ${num(Math.floor(run.combat.enemy.maxHp * C.ENEMIES.roi_os.phase2.atHpPct))} PV`));
    const wager = RUN.newRun(meta, { seed: 5 });
    CB.startWager(wager, 10, 600);
    const t = plain(INFO.foeSheet(core, wager, wager.combat));
    assert.match(t, /Cible600 dégâts/);
    assert.match(t, /Si vous gagnez20 or/);
  });
});

describe('textes : relecture', () => {
  const fresh = (over) => RUN.newRun(meta, { seed: 7, ...over });
  const foe = (run) => {
    Object.assign(SES.state(), { run, meta, view: null });
    return plain(INFO.foeSheet(core, run, run.combat).replace(/<details class="oss-more"><summary>Derniers[\s\S]*$/, ''));
  };

  it('« il vous maudit » ouvre Malédiction, pas l’affixe Maudit', () => {
    for (const t of [GL.passiveText({ kind: 'hexer', value: 3 }).desc, C.AFFIXES.maudit.desc, GL.TERMS.phase2.details[1]]) {
      assert.match(GL.kwText(t), /data-k="malediction"/, t);
      assert.doesNotMatch(GL.kwText(t), /data-k="affix-maudit"/, t);
    }
    assert.equal(GL.kwOf('Maudit'), 'affix-maudit');
  });

  it('un poison mortel, ou qui lance la seconde phase, passe avant l’action annoncée', () => {
    const dead = fight('squelette', { poison: 9, hp: 5 });
    assert.match(foe(dead), /Le poison l’achèvera avant qu’il agisse/);
    assert.doesNotMatch(foe(dead), /Vous perdrez/);
    assert.match(live('intention', dead), /l’achèvera/);
    dead.combat.phase = 'enemyTurn';
    CB.runEnemyTurn(dead);
    assert.equal(dead.combat.phase, 'won');
    const e = fight('roi_os').combat.enemy;
    const shift = fight('roi_os', { poison: 2, hp: Math.floor(e.maxHp * C.ENEMIES.roi_os.phase2.atHpPct) + 1 });
    assert.match(foe(shift), /seconde phase : il changera d’action/);
    shift.combat.phase = 'enemyTurn';
    CB.runEnemyTurn(shift);
    assert.equal(shift.combat.enemy.phase, 2);
  });

  it('épines : la fiche dit que la Garde est entamée avant le coup ; sans Garde, elle le dit aussi', () => {
    const run = fight('roi_os', { passive: { kind: 'thorns', value: 3 } });
    run.combat.playerGuard = 5;
    assert.match(foe(run), /ses épines passent avant/);
    run.combat.playerGuard = 0;
    assert.match(foe(run), /Vous perdrez \d+ PV : vous n’avez pas de Garde\./);
    assert.doesNotMatch(foe(run), /ses épines passent avant/);
  });

  it('affixe qui est un pouvoir (Vampire, Épineux) : dit une fois, pas deux', () => {
    for (const id of ['vampire', 'epineux']) {
      const run = fight('gardien_ossuaire', { affix: id, passive: { ...C.AFFIXES[id].passive } });
      const text = foe(run);
      assert.ok(text.includes(C.AFFIXES[id].desc), text);
      assert.ok(!text.includes(GL.passiveText(C.AFFIXES[id].passive).name), text);
      assert.ok(!plain(sheet('enemy', 'gardien_ossuaire', run)).includes(GL.passiveText(C.AFFIXES[id].passive).name));
    }
    // un affixe sans pouvoir laisse voir celui de l'ennemi
    const both = fight('gardien_ossuaire', { affix: 'blinde', passive: { kind: 'armored', value: 20 } });
    assert.match(foe(both), /Blindé[\s\S]*Cuirasse/);
  });

  it('règle de biome qui maudit et donne aussi un bonus : la fiche de combat dit tout, une seule fois', () => {
    for (const [biome, bonus] of [['cathedrale', '×1,5 mult'], ['puits', '+1 mult']]) {
      const run = fresh();
      run.map.biome = biome;
      CB.startCombat(run, 'squelette');
      const text = foe(run);
      const rule = C.BIOMES[biome].rule;
      assert.ok(run.combat.activeCurses.includes(rule.curse));
      assert.ok(text.includes(bonus), text);
      assert.ok(!text.includes(C.CURSES[rule.curse].name), `${biome} : malédiction répétée`);
    }
    const run = fresh();
    run.map.biome = 'egouts';
    CB.startCombat(run, 'squelette');
    assert.equal((foe(run).match(/Chaque Farkle vous coûte 6 PV/g) ?? []).length, 1);
  });

  it('malédiction : l’étiquette dit ce tour quand elle pèse déjà, le combat quand elle vient du biome', () => {
    const run = fight('squelette');
    const tag = () => /oss-tag-in">(?:<svg[\s\S]*?<\/svg>)?([^<]*)</.exec(GL.termSheet('curse-halfMult', { run }))[1];
    run.combat.pendingCurses = ['halfMult'];
    assert.equal(tag(), 'Votre prochain tour');
    run.combat.pendingCurses = [];
    run.combat.activeCurses = ['halfMult'];
    assert.equal(tag(), 'Ce tour');
    run.mods.permanentCurse = 'halfMult';
    assert.equal(tag(), 'Ce combat');
  });

  it('carte : la fiche d’un ennemi à portée annonce ses vrais PV, son affixe et ses vrais coups', () => {
    const run = fresh({ cercle: 6 });
    run.mods.enemyHpMult = 1.1;
    run.mods.enemyAttackBonus = 2;
    run.runCurses = [{ defId: 'sang_echauffe', combatsLeft: 3 }];
    run.phase = 'map';
    const node = RUN.reachableNodes(run)[0];
    Object.assign(node, { kind: 'elite', enemyId: 'gardien_ossuaire', affix: 'blinde' });
    const text = plain(sheet('enemy', 'gardien_ossuaire', run));
    RUN.enterNode(run, node.id);
    const e = run.combat.enemy;
    const flat = (t) => t.replace(/[\u00a0\u202f]/g, ' '); // les deux formateurs n'ont pas la même espace
    assert.ok(flat(text).includes(`${flat(num(e.maxHp))} PV`), `${text} / ${e.maxHp}`);
    assert.match(text, /Blindé/);
    const it = CB.currentIntent(run.combat, run);
    assert.ok(text.includes(GL.intentName(it)), `${text} / ${GL.intentName(it)}`);
    // la même fiche, hors d'une descente, garde les valeurs du registre
    assert.ok(flat(plain(sheet('enemy', 'gardien_ossuaire'))).includes(`${flat(num(C.ENEMIES.gardien_ossuaire.hp))} PV`));
  });

  it('pendant une séquence, les feuilles lisent le combat de l’écran, pas celui du moteur', () => {
    const run = fight('roi_os', { poison: 3 });
    run.combat.playerGuard = 0;
    const shown = { ...run, combat: { ...run.combat, playerGuard: 9, enemy: { ...run.combat.enemy, poison: 4 } } };
    Object.assign(SES.state(), { run, meta, view: null });
    const open = (k) => {
      core.html = '';
      GL.actions['oss-kw']({ dataset: { k } }, core);
      return plain(core.html);
    };
    assert.match(open('poison'), /3 charges/);
    GL.bindShown(() => shown);
    try {
      assert.match(open('poison'), /4 charges/);
      GL.bindShown(() => {
        throw new Error('écran parti');
      });
      assert.match(open('poison'), /3 charges/, 'un écran en défaut ne vide pas la feuille');
    } finally {
      GL.bindShown(null);
    }
    // Garde et Grâce : l'écran passe son propre combat
    assert.match(plain(INFO.noteSheet(core, run, shown.combat, 'garde')), /les 9 prochains dégâts/);
  });

  it('héritage : les pièces nommées sont expliquées, trois lignes au plus', () => {
    for (const h of Object.values(C.HERITAGES)) {
      const text = plain(sheet('heritage', h.id));
      const lines = sheet('heritage', h.id).match(/<li>[\s\S]*?<\/li>/g) ?? [];
      const parts = [...new Set(h.dice)].filter((d) => d !== 'os').length + h.relics.length + h.runes.length;
      assert.equal(lines.length, parts, h.id);
      for (const l of lines) assert.ok(plain(l).length <= 100, plain(l));
      for (const id of h.relics) assert.ok(text.includes(C.RELICS[id].name), text);
    }
  });

  it('compteurs : le Chapelet et le Tison comptent depuis qu’on les a', () => {
    for (const id of ['chapelet', 'tison']) assert.ok(GL.relicDetails(C.RELICS[id]).some((l) => /à partir du moment où vous avez/.test(l)), id);
  });

  it('vieille sauvegarde : aucune feuille ne casse quand des champs manquent', () => {
    const run = fight('roi_os', { poison: undefined, passive: undefined, affix: undefined });
    for (const k of ['mods', 'scrolls', 'runCurses']) delete run[k];
    delete run.combat.banks;
    delete run.combat.enemy.turnsPlayed;
    for (const id of Object.keys(GL.TERMS)) assert.doesNotMatch(plain(GL.termSheet(id, { run, meta })), /undefined|NaN/, id);
    assert.doesNotMatch(foe(run), /undefined|NaN/);
    Object.assign(SES.state(), { run, meta, view: null });
    assert.doesNotMatch(plain(KIT.rulesHtml()), /undefined|NaN/);
  });

  it('tuto : la carte de la route suit l’écran (portes en bas, « Entrer »)', () => {
    TUTO.show(core, 'map:0');
    assert.match(plain(core.html), /en bas : touchez une porte, puis Entrer/);
    TUTO.show(core, 'curse:0');
    assert.match(plain(core.html), /tout le combat si elle vient du biome/);
  });
});

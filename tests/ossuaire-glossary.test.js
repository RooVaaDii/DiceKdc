/**
 * Lexique de l'Ossuaire (js/ui/ossuaire/glossary.js) : chaque règle visible a un terme, et les textes du contenu
 * passent par kwText sans casser le HTML.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AFFIXES, BIOMES, COMBOS, CURSES, DICE, ENEMIES, HERITAGES, RELICS, RUNES, RUN_CURSES, TRAITS } from '../js/ossuaire/content/index.js';
import { CATS, KW_PATTERNS, PASSIVE_TERM, TERMS, kwOf, kwText, relicDetails, scopeOf, statusChips, termFor, termSheet } from '../js/ui/ossuaire/glossary.js';

/** Retire les balises produites par kwText : il ne doit rester aucun « < » du texte source. */
const stripKw = (html) => html.replace(/<button class="oss-kw"[^>]*>|<span class="oss-kw is-inert"[^>]*>|<\/button>|<\/span>/g, '');

describe('glossaire : couverture du contenu', () => {
  it('chaque passif d’ennemi (déf, seconde phase, affixe) a un terme', () => {
    const kinds = new Set();
    for (const e of Object.values(ENEMIES)) {
      if (e.passive) kinds.add(e.passive.kind);
      if (e.phase2?.passive) kinds.add(e.phase2.passive.kind);
    }
    for (const a of Object.values(AFFIXES)) if (a.passive) kinds.add(a.passive.kind);
    assert.ok(kinds.size > 0);
    for (const k of kinds) assert.ok(termFor('passive', k), `passif sans terme : ${k}`);
    for (const k of Object.keys(PASSIVE_TERM)) assert.ok(TERMS[PASSIVE_TERM[k]], `PASSIVE_TERM → terme absent : ${k}`);
  });

  it('chaque trait, affixe, malédiction, malédiction de descente et combinaison a un terme', () => {
    for (const id of Object.keys(TRAITS)) assert.ok(termFor('trait', id), `trait ${id}`);
    assert.equal(Object.keys(TRAITS).length, 10);
    for (const id of Object.keys(AFFIXES)) assert.ok(termFor('affix', id), `affixe ${id}`);
    for (const id of Object.keys(CURSES)) assert.ok(termFor('curse', id), `malédiction ${id}`);
    for (const id of Object.keys(RUN_CURSES)) assert.ok(termFor('runcurse', id), `malédiction de descente ${id}`);
    for (const id of Object.keys(COMBOS)) assert.ok(termFor('combo', id), `combinaison ${id}`);
    for (const id of ['brutalite', 'tactique', 'survie']) assert.ok(termFor('scroll', id), `parchemin ${id}`);
  });

  it('les termes de règle du contrat existent', () => {
    const wanted = [
      'points', 'mult', 'xmult', 'tour', 'lancer', 'encaisser', 'relancer', 'farkle', 'brulants', 'combinaison', 'niveau',
      'garde', 'grace', 'fiole', 'pv', 'or', 'interets', 'cendres',
      'poison', 'bouclier', 'epines', 'regen', 'cuirasse', 'force',
      'intention', 'phase2', 'affixe', 'malediction', 'malediction-descente',
      'rune', 'relique', 'parchemin', 'trait', 'joker', 'scelle',
    ];
    for (const id of wanted) assert.ok(TERMS[id], `terme manquant : ${id}`);
  });

  it('aucun terme sans texte, chaque terme a une catégorie connue', () => {
    for (const [id, t] of Object.entries(TERMS)) {
      for (const f of ['name', 'short']) assert.ok(typeof t[f] === 'string' && t[f].trim().length > 0, `${id}.${f} vide`);
      assert.ok(t.cat in CATS, `${id} : catégorie inconnue ${t.cat}`);
      if (t.scope != null) assert.ok(typeof t.scope === 'string' && t.scope.trim(), `${id}.scope vide`);
      assert.ok(termSheet(id).includes(`data-k="${id}"`), `${id} : feuille vide`);
    }
  });

  it('chaque motif de mot-clé mène à un terme', () => {
    for (const [, id] of KW_PATTERNS) assert.ok(TERMS[id], `motif vers un terme absent : ${id}`);
  });
});

describe('glossaire : kwText', () => {
  it('échappe le texte', () => {
    const html = kwText('<img src=x onerror="a()"> & \'poison\' "mult"');
    assert.ok(!stripKw(html).includes('<'), html);
    assert.ok(html.includes('&lt;img'));
    assert.ok(html.includes('&amp;'));
    assert.ok(html.includes('&quot;'));
    assert.ok(html.includes('&#39;'));
    assert.match(html, /data-k="poison"/);
  });

  it('reconnaît les accords et les formes composées', () => {
    const cases = {
      poison: 'poison', Poisons: 'poison', empoisonné: 'poison', empoisonnée: 'poison', 'charges de poison': 'poison',
      Bouclier: 'bouclier', boucliers: 'bouclier', Garde: 'garde', Grâces: 'grace', fioles: 'fiole',
      'dés brûlants': 'brulants', 'Dé brûlant': 'brulants', Farkles: 'farkle',
      encaissement: 'encaisser', encaissez: 'encaisser', relancez: 'relancer', relance: 'relancer',
      '×1,5 mult': 'xmult', '×2 mult': 'xmult', mult: 'mult',
      brelans: 'combo-triple', 'deux brelans': 'combo-twoTriples', 'trois paires': 'combo-threePairs',
      'as isolés': 'combo-one', 'as seul': 'combo-one', '5 isolés': 'combo-five', '5 seuls': 'combo-five', 'Suite royale': 'combo-fullStraight', suites: 'suite',
      'seconde phase': 'phase2', Intentions: 'intention', affixes: 'affixe', malédictions: 'malediction',
      'malédictions de descente': 'malediction-descente', 'Coffre maudit': 'malediction-descente',
      'Rune de givre': 'rune', 'Rune d’écho': 'rune', 'page de grimoire': 'grimoire', 'Dé de pierre': 'trait-pierre',
      '★': 'joker', scellé: 'scelle', 'Dé scellé': 'curse-sealedDie',
    };
    for (const [w, id] of Object.entries(cases)) assert.equal(kwOf(w), id, w);
  });

  it('reconnaît le nom de chaque passif, affixe, malédiction et trait', () => {
    for (const [kind, id] of Object.entries(PASSIVE_TERM)) assert.equal(kwOf(TERMS[id].name), id, kind);
    for (const a of Object.values(AFFIXES)) assert.equal(kwOf(a.name), `affix-${a.id}`, a.name);
    for (const c of Object.values(CURSES)) assert.equal(kwOf(c.name), `curse-${c.id}`, c.name);
    for (const t of Object.values(TRAITS)) assert.equal(kwOf(t.name), `trait-${t.id}`, t.name);
  });

  it('ne lie que la première occurrence, sauf all ; skip et inert', () => {
    const t = 'Le poison ronge. Encore du poison.';
    assert.equal(kwText(t).match(/data-k="poison"/g).length, 1);
    assert.equal(kwText(t, { all: true }).match(/data-k="poison"/g).length, 2);
    assert.ok(!kwText(t, { skip: 'poison' }).includes('oss-kw'));
    const inert = kwText(t, { inert: true });
    assert.ok(!inert.includes('<button'));
    assert.match(inert, /<span class="oss-kw is-inert" data-k="poison">poison<\/span>/);
  });

  it('ne coupe pas les mots : « relancer » n’est pas « lancer », « forcé » n’est pas « force »', () => {
    assert.ok(!kwText('relancer').includes('data-k="lancer"'));
    assert.ok(!kwText('un tour forcé').includes('data-k="force"'));
    assert.ok(!kwText('pas').includes('data-k="combo-one"'));
  });

  it('tous les textes du contenu passent sans laisser de balise brute', () => {
    const texts = [
      ...Object.values(RELICS).map((r) => r.desc), ...Object.values(RUNES).map((r) => r.desc), ...Object.values(TRAITS).map((t) => t.desc),
      ...Object.values(AFFIXES).map((a) => a.desc), ...Object.values(CURSES).map((c) => c.desc), ...Object.values(RUN_CURSES).map((c) => c.desc),
      ...Object.values(BIOMES).map((b) => b.rule?.desc ?? ''), ...Object.values(HERITAGES).map((h) => h.desc), ...Object.values(DICE).map((d) => d.desc ?? ''),
      ...Object.values(COMBOS).map((c) => c.desc), ...Object.values(TERMS).flatMap((t) => [t.short, t.ex ?? '', t.scope ?? '', ...t.details]),
    ];
    for (const s of texts) {
      const html = kwText(s);
      assert.ok(!stripKw(html).includes('<'), s);
      assert.equal(stripKw(html).replace(/&[a-z#0-9]+;/g, '_').length > 0 || !s, true);
    }
  });
});

describe('glossaire : portée et pastilles', () => {
  it('chaque relique, trait et rune a une portée lisible', () => {
    for (const r of Object.values(RELICS)) assert.ok(scopeOf(r), `relique ${r.id}`);
    for (const r of Object.values(RELICS)) assert.equal(scopeOf({ uid: 'r1', defId: r.id, counter: 0 }), scopeOf(r));
    for (const id of Object.keys(TRAITS)) assert.ok(scopeOf(id), `trait ${id}`);
    for (const r of Object.values(RUNES)) assert.ok(scopeOf(r), `rune ${r.id}`);
    assert.equal(scopeOf(RELICS.crane_fele), 'Toute la descente');
    assert.match(relicDetails(RELICS.tambour).join(' '), /repart de zéro à chaque combat/);
    assert.match(relicDetails(RELICS.registre).join(' '), /gardé toute la descente/);
    assert.match(scopeOf(RUNES.rune_fer), /à votre tour/);
    assert.match(scopeOf(RUNES.rune_revenant), /après un Farkle/);
  });

  it('pastilles d’un ennemi : poison, bouclier, force, passif, affixe', () => {
    const enemy = { defId: 'x', hp: 150, maxHp: 200, shield: 12, strength: 2, poison: 4, phase: 1, affix: 'epineux', passive: { kind: 'thorns', value: 3 } };
    const html = statusChips(enemy);
    for (const k of ['poison', 'bouclier', 'force', 'epines', 'affix-epineux']) assert.match(html, new RegExp(`data-k="${k}"`), k);
    assert.match(html, /perdra 12 PV/); // 4 charges × max(1, round(200 × 1,5 %)) = 12
    assert.equal(statusChips({ defId: 'x', hp: 10, maxHp: 10, shield: 0, strength: 0, poison: 0, phase: 1, affix: null, passive: null }), '');
    assert.ok(!statusChips({ ...enemy, passive: { kind: 'evasive', value: 50 } }, { banks: 1 }).includes('data-k="esquive"'));
  });

  it('pastilles du joueur : Garde, Grâce, malédictions', () => {
    const html = statusChips({ guard: 6, grace: 1, curses: ['noFives'] });
    for (const k of ['garde', 'grace', 'curse-noFives']) assert.match(html, new RegExp(`data-k="${k}"`), k);
  });
});

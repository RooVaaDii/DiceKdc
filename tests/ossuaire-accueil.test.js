// L'Ossuaire : l'accueil du mode (js/ui/ossuaire/home.js). Ce qu'il dit selon la descente et la méta : décor, personnage,
// profondeur (route faite, paliers encore ouverts, record), Chapelle, et une seule action principale.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* core.js s'attend à un navigateur : le strict nécessaire pour l'importer sous node (rien n'est dessiné). */
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location ??= { search: '', hostname: 'test', href: 'http://test/', origin: 'http://test' };
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
globalThis.document ??= {
  addEventListener() {},
  removeEventListener() {},
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  visibilityState: 'hidden',
  documentElement: { classList: { toggle() {}, add() {}, remove() {} }, dataset: {} },
  body: { dataset: {}, classList: { toggle() {}, add() {}, remove() {} } },
};
globalThis.window ??= globalThis;
globalThis.fetch = async () => {
  throw new TypeError('hors ligne');
};
// la synchro des profils tourne en tâche de fond : elle ne doit pas retenir le processus de test
const every = globalThis.setInterval;
globalThis.setInterval = (...a) => {
  const t = every(...a);
  t.unref?.();
  return t;
};

const { model, render, actions } = await import('../js/ui/ossuaire/home.js');
const session = await import('../js/ui/ossuaire/session.js');
const { BIOMES, HERITAGES, UNLOCKS } = await import('../js/ossuaire/content/index.js');
const { defaultMeta } = await import('../js/ossuaire/core/meta.js');
const { newRun, generateMap } = await import('../js/ossuaire/core/run.js');

const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (n) => String(n);
const core = { esc, fmt, plural: (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`, ico: () => '<svg></svg>' };
const metaWith = (o = {}) => Object.assign(defaultMeta(), o);
const html = (s) => render({ core, s: { ui: {}, ...s } });
/** Texte affiché, balises ôtées. */
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const runIn = (biome, meta = metaWith(), o = {}) => {
  const run = newRun(meta, {});
  run.map = generateMap(run, biome);
  run.biomeIndex = BIOMES[biome].tier - 1;
  return Object.assign(run, o);
};
const primaries = (h) => [...h.matchAll(/<button class="btn btn-primary[^>]*data-act="([^"]+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]]);

test('premier lancement : le Fossoyeur dans les Catacombes, la promesse du jeu, « Descendre » seul', () => {
  const s = { meta: metaWith(), run: null };
  const m = model(s);
  assert.deepEqual([m.live, m.biome, m.heritage, m.where, m.stats], [false, 'catacombes', 'fossoyeur', null, null]);
  assert.ok(m.depth.every((d) => d.state === 'ahead' && !d.best && !d.won));
  const h = html(s);
  assert.deepEqual(primaries(h), [['oss-home-new', 'Descendre']]);
  assert.ok(!h.includes('oss-home-resume'));
  assert.match(text(h), /Six dés d’os/);
  assert.match(text(h), /Vos cendres y achètent/);
});

test('descente en cours, dans chacun des neuf biomes : décor, palier, PV, une seule action principale', () => {
  for (const b of Object.values(BIOMES)) {
    const s = { meta: metaWith({ runs: 3 }), run: runIn(b.id, metaWith(), { hp: 41, maxHp: 60 }) };
    const m = model(s);
    assert.equal(m.biome, b.id);
    assert.deepEqual(m.depth.map((d) => d.state), [1, 2, 3, 4].map((t) => (t < b.tier ? 'done' : t === b.tier ? 'here' : 'ahead')), b.id);
    assert.deepEqual(m.depth[b.tier - 1].ids, [b.id]);
    const h = html(s);
    assert.ok(h.includes(`data-biome="${b.id}"`));
    assert.deepEqual(primaries(h), [['oss-home-resume', 'Reprendre la descente']], b.id);
    assert.match(h, /btn-secondary"[^>]*data-act="oss-home-new">Nouvelle descente</);
    assert.ok(text(h).includes(b.name));
    assert.match(text(h), /41 \/ 60 PV/);
    assert.equal(h.match(/class="oss-die[ "]|oss-die is-sm/g)?.length, 1, `${b.id} : un seul dé posé`);
  }
});

test('paliers à venir : seulement les biomes où la descente peut encore mener', () => {
  const m = model({ meta: metaWith(), run: runIn('egouts', metaWith(), { biomePath: ['catacombes', 'egouts'] }) });
  assert.deepEqual(m.depth.map((d) => d.ids), [['catacombes'], ['egouts'], BIOMES.egouts.next, ['puits']]);
  const free = model({ meta: metaWith(), run: null });
  assert.deepEqual(free.depth[0].ids, ['catacombes'], 'les Carrières verrouillées sont tues');
  const open = Object.values(UNLOCKS).find((u) => u.grants.kind === 'biome');
  assert.deepEqual(model({ meta: metaWith({ unlocked: [open.id] }), run: null }).depth[0].ids, ['catacombes', 'carrieres']);
});

test('où on en est : la salle, chez le Passeur, l’héritage et son cercle', () => {
  const run = runIn('catacombes', metaWith(), { heritage: 'apothicaire', cercle: 2 });
  assert.equal(model({ meta: metaWith(), run }).where.room, 'à l’entrée');
  assert.equal(model({ meta: metaWith(), run }).where.who, 'l’Apothicaire, cercle 2');
  run.currentNodeId = run.map.nodes.find((n) => n.row === 2).id;
  assert.equal(model({ meta: metaWith(), run }).where.room, `salle 3 sur ${run.map.rows}`);
  run.phase = 'passeur';
  assert.match(text(html({ meta: metaWith(), run })), /Chez le Passeur, l’Apothicaire, cercle 2/);
  for (const h of Object.keys(HERITAGES)) assert.equal(model({ meta: metaWith(), run: { ...run, heritage: h } }).heritage, h);
  assert.equal(model({ meta: metaWith(), run: { ...run, heritage: 'inconnu' } }).heritage, 'fossoyeur');
});

test('record : le palier le plus bas atteint, le Puits vaincu, et record égalé en cours de descente', () => {
  const at = (meta, run = null) => model({ meta: metaWith(meta), run }).depth.filter((d) => d.best).map((d) => d.tier);
  assert.deepEqual(at({ runs: 0 }), []);
  assert.deepEqual(at({ runs: 2, bestDepth: 0 }), [1]);
  assert.deepEqual(at({ runs: 2, bestDepth: 2 }), [3]);
  const won = html({ meta: metaWith({ runs: 9, wins: 1, bestDepth: 4, bestHit: 14200 }), run: null });
  assert.match(won, /oss-depth-tag" aria-hidden="true">Vaincu</);
  assert.match(text(won), /9 descentes, 1 victoire, plus gros coup 14200\./);
  assert.match(html({ meta: metaWith({ runs: 2, bestDepth: 1 }), run: runIn('egouts') }), />Ici, record</);
  // plus bas que le record enregistré (il ne l'est qu'à la fin) : c'est ici, pas deux paliers plus haut
  assert.deepEqual(at({ runs: 2, bestDepth: 0 }, runIn('forteresse')), [3]);
  assert.deepEqual(at({ runs: 2, bestDepth: 2 }, runIn('egouts')), [3], 'au-dessus du record : il reste où il est');
  assert.deepEqual(at({ runs: 0 }, runIn('egouts')), [], 'première descente : aucun record à battre');
});

test('Chapelle : l’achat à portée, sinon ce qu’il manque, sinon tout est débloqué', () => {
  const costs = Object.values(UNLOCKS).filter((u) => !(u.requires ?? []).length).map((u) => u.cost).sort((a, b) => a - b);
  const line = (meta) => text(html({ meta: metaWith({ runs: 1, ...meta }), run: null }));
  assert.match(line({ cendresBank: costs[0] }), /À votre portée : /);
  assert.match(line({ cendresBank: 400 }), /À votre portée : .+, et \d+ autres/);
  assert.match(line({ cendresBank: costs[0] - 1 }), /Encore 1 cendre : /);
  assert.match(line({ cendresBank: 7, unlocked: Object.keys(UNLOCKS) }), /Tout est débloqué/);
});

test('une descente finie n’est pas « en cours »', () => {
  const m = model({ meta: metaWith({ runs: 1 }), run: runIn('puits', metaWith(), { phase: 'defeat' }) });
  assert.equal(m.live, false);
});

test('l’arrivée se joue à l’ouverture, pas au retour de la Chapelle', () => {
  const s = session.state();
  Object.assign(s, { meta: metaWith({ runs: 1 }), run: null, ui: {} });
  assert.match(html(s), /oss-home is-arriving/);
  assert.match(html(s), /oss-home is-arriving/, 'un nouveau rendu ne la coupe pas');
  actions['oss-home-chapel'](null, { render() {}, closeModal() {} });
  assert.equal(s.view, 'chapel');
  assert.doesNotMatch(html(s), /is-arriving/);
});

test('reprendre : l’arrivée se rejouera au retour de la descente, même après un tour à la Chapelle', () => {
  const s = session.state();
  Object.assign(s, { meta: metaWith({ runs: 1 }), run: runIn('egouts'), view: 'home', ui: {} });
  const core = { render() {}, closeModal() {} };
  actions['oss-home-chapel'](null, core);
  assert.doesNotMatch(html(s), /is-arriving/);
  actions['oss-home-resume'](null, core);
  assert.equal(s.view, null);
  assert.match(html(s), /is-arriving/);
});

test('plein écran sans déplacer la page d’à côté : l’accueil se pose sur la fenêtre, #shell garde ses marges', () => {
  const css = readFileSync(new URL('../css/ossuaire-home.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#shell[^{}]*\{[^}]*padding/, 'changer les marges de #shell ferait sauter la page qui glisse');
  assert.match(css, /#app > \.oss-home, \.nav-ghost:has\(> \.oss-home\)[^{]*\{\s*position: fixed;[^}]*height: var\(--app-h\)/);
  for (const side of ['t', 'r', 'l']) assert.match(css, new RegExp(`\\.oss-home-dc \\{[^}]*var\\(--safe-${side}\\)`));
  assert.match(css, /\.oss-home-bar \{[^}]*var\(--safe-b\)/);
});

test('PV bas : la barre et le nombre le disent', () => {
  const css = readFileSync(new URL('../css/ossuaire-home.css', import.meta.url), 'utf8');
  assert.match(html({ meta: metaWith({ runs: 1 }), run: runIn('egouts', metaWith(), { hp: 12, maxHp: 60 }) }), /oss-home-run-hp">.*<\/p>\s*<span class="oss-hpbar is-low"/);
  assert.match(css, /\.oss-home-run > \.oss-hpbar\.is-low > i \{/);
});

test('geste retour : aux tailles courantes, rien ne défile sous le doigt (une zone qui défile le prendrait)', () => {
  const css = readFileSync(new URL('../css/ossuaire-home.css', import.meta.url), 'utf8');
  assert.doesNotMatch(/\.oss-home-in \{([^}]*)\}/.exec(css)[1], /overflow:/);
  const scrolls = [...css.matchAll(/@media ([^{]+) \{ \.oss-home-in \{ overflow: hidden auto; \} \}/g)].map((m) => m[1]);
  assert.deepEqual(scrolls, ['(max-height: 552px)', '(max-height: 374px)']);
});

// L'Ossuaire : chaque écran trouve ses images déjà annoncées par l'écran d'avant (js/ui/ossuaire/ahead.js), et la liste
// complète correspond aux fichiers. Les vrais écrans sont dessinés : une image ajoutée à l'un d'eux doit entrer dans nextArt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { basename } from 'node:path';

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
const every = globalThis.setInterval;
globalThis.setInterval = (...a) => {
  const t = every(...a);
  t.unref?.();
  return t;
};

const { nextArt, homeArt, allArt } = await import('../js/ui/ossuaire/ahead.js');
const { portraitUrl, biomeArtUrl } = await import('../js/ui/ossuaire/art.js');
const session = await import('../js/ui/ossuaire/session.js');
const RUN = await import('../js/ossuaire/core/run.js');
const { defaultMeta } = await import('../js/ossuaire/core/meta.js');
const { BIOMES } = await import('../js/ossuaire/content/index.js');
const { esc, fmt, plural, ico } = await import('../js/core.js');
const SCREENS = {};
for (const k of ['home', 'prerun', 'entry', 'map', 'event', 'sanctuary', 'passeur', 'end']) SCREENS[k] = await import(`../js/ui/ossuaire/${k}.js`);
const core = { esc, fmt, plural, ico, getSetup: () => ({}), headOf: () => 'mage' };

const name = (u) => decodeURIComponent(u).split('/img/ossuaire/')[1];
/** Images d'un écran, telles que son HTML les demande. */
function shown(screen, s) {
  Object.assign(session.state(), { ui: {}, view: null, ...s });
  const html = SCREENS[screen].render({ core, s: session.state() });
  return [...html.matchAll(/<img [^>]*\ssrc="([^"]+)"/g)].map((m) => m[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)));
}
const announced = (what, list, plan, seen) => {
  for (const u of list) assert.ok(plan.includes(u) || seen.has(u), `${what} : ${name(u)} n'était pas annoncée`);
  for (const u of list) seen.add(u);
};

test('accueil : ses images viennent d’abord, puis celles de l’entrée et de la préparation', () => {
  for (const meta of [defaultMeta(), Object.assign(defaultMeta(), { runs: 3 })]) {
    const plan = nextArt({ meta, run: null, view: 'home' });
    const home = shown('home', { meta, run: null, view: 'home' });
    announced('accueil', home, homeArt({ meta, run: null }), new Set());
    assert.ok(home.length >= 2);
    for (const u of home.filter((x) => !/-sm\.webp$/.test(x))) assert.ok(homeArt({ meta, run: null }).indexOf(u) < 2, name(u));
    if (meta.runs) announced('préparation', shown('prerun', { meta, run: null, view: 'prerun' }), plan, new Set());
    announced('entrée', shown('entry', { meta, run: RUN.newRun(meta, { seed: 5 }) }), plan, new Set());
  }
});

test('descentes entières : chaque salle, chaque carte, le Passeur et la fin trouvent leurs images annoncées', () => {
  const meta = defaultMeta();
  const kinds = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const run = RUN.newRun(meta, { seed });
    const seen = new Set();
    const plan = () => nextArt({ meta, run, view: null });
    for (;;) {
      const at = run.map.biome;
      announced(`entrée ${at}`, shown('entry', { meta, run }), nextArt({ meta, run, view: null }), seen);
      announced(`carte ${at}`, shown('map', { meta, run }), plan(), seen);
      for (let step = 0; RUN.reachableNodes(run).length; step++) {
        const open = RUN.reachableNodes(run);
        const n = open[(seed + step) % open.length];
        const before = plan();
        kinds.add(n.kind);
        n.visited = true;
        run.currentNodeId = n.id;
        // la salle
        if (n.enemyId) announced(`combat ${n.kind}`, [portraitUrl('enemy', n.enemyId), biomeArtUrl(at)], before, seen);
        if (n.kind === 'event') announced('autel', shown('event', { meta, run: { ...run, phase: 'event', event: { eventId: n.eventId, result: null } } }), before, seen);
        if (n.kind === 'sanctuary') announced('sanctuaire', shown('sanctuary', { meta, run: { ...run, phase: 'sanctuary', sanctuary: { used: null, result: null } } }), before, seen);
        // la carte au retour
        const inside = nextArt({ meta, run: { ...run, phase: 'reward' }, view: null });
        if (RUN.reachableNodes(run).length) announced('carte au retour', shown('map', { meta, run }), inside, seen);
        else if (!RUN.isFinalBiome(run)) announced('Passeur', shown('passeur', { meta, run: { ...run, phase: 'passeur' } }), inside, seen);
        else announced('fin', shown('end', { meta, run: { ...run, phase: 'victory' }, view: 'end' }), inside, seen);
      }
      if (RUN.isFinalBiome(run)) break;
      run.phase = 'passeur';
      const before = plan();
      RUN.chooseNextBiome(run, BIOMES[at].next[seed % BIOMES[at].next.length]);
      announced('entrée après le Passeur', shown('entry', { meta, run }), before, seen);
    }
  }
  for (const k of ['combat', 'elite', 'boss', 'event', 'shop', 'forge']) assert.ok(kinds.has(k), `${k} : jamais traversé`);
});

test('écran suivant : peu d’images, les plus proches d’abord', () => {
  const meta = defaultMeta();
  for (let seed = 1; seed <= 40; seed++) {
    const run = RUN.newRun(meta, { seed });
    const list = nextArt({ meta, run, view: null });
    assert.ok(list.length <= 12, `${list.length} images d'avance`);
    const near = RUN.reachableNodes(run).filter((n) => n.enemyId).map((n) => portraitUrl('enemy', n.enemyId));
    for (const u of near) assert.ok(list.indexOf(u) < 4, name(u));
  }
});

test('liste complète : chaque fichier de img/ossuaire une fois, aucun fichier absent, le biome en cours en tête', () => {
  const dir = new URL('../img/ossuaire/', import.meta.url);
  const files = readdirSync(dir).flatMap((d) => readdirSync(new URL(`${d}/`, dir)).filter((f) => f.endsWith('.webp')).map((f) => `${d}/${f}`));
  for (const run of [null, { map: { biome: 'jardins' } }]) assert.deepEqual(allArt(run).map(name).sort(), [...files].sort());
  const list = allArt({ map: { biome: 'jardins' } });
  assert.ok(list.indexOf(biomeArtUrl('jardins')) < list.indexOf(biomeArtUrl('catacombes')));
  assert.equal(basename(list.at(-1)).endsWith('.webp'), true);
});

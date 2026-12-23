// Porte de L'Ossuaire (js/ui/ossuaire-porte.js) : la bannière dit la même chose que le mode, sans le charger.
import test from 'node:test';
import assert from 'node:assert/strict';

/* core.js s'attend à un navigateur : le strict nécessaire pour l'importer sous node (rien n'est dessiné). */
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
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

const P = await import('../js/ui/ossuaire-porte.js');
const { BIOMES } = await import('../js/ossuaire/content/biomes.js');
const META = await import('../js/ossuaire/core/meta.js');
const { newRun } = await import('../js/ossuaire/core/run.js');

test('mêmes biomes et même clé de sauvegarde que le mode', () => {
  assert.deepEqual(P.BIOME_NAMES, Object.fromEntries(Object.entries(BIOMES).map(([id, b]) => [id, b.name])));
  assert.equal(P.RUN_KEY, META.RUN_KEY);
});

test('bannière : seul, descente en cours, sauvegarde illisible', () => {
  localStorage.removeItem(P.RUN_KEY);
  assert.equal(P.bannerMeta(), 'Seul');
  const run = newRun(META.loadMeta(), {});
  localStorage.setItem(P.RUN_KEY, JSON.stringify(run));
  assert.equal(P.bannerMeta(), `Descente en cours : ${BIOMES[run.map.biome].name}`);
  localStorage.setItem(P.RUN_KEY, JSON.stringify({ ...run, phase: 'defeat' }));
  assert.equal(P.bannerMeta(), 'Seul');
  for (const junk of ['{', '3', '{"phase":"map"}', '{"phase":"map","map":{"biome":"<b>","nodes":[]}}']) {
    localStorage.setItem(P.RUN_KEY, junk);
    assert.ok(['Seul', 'Descente en cours'].includes(P.bannerMeta()), junk);
  }
  assert.equal(P.active(), false);
});

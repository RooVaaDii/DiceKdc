// L'Ossuaire : quelle leçon chaque écran propose (js/ui/ossuaire.js, screenLessons).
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

const { screenLessons } = await import('../js/ui/ossuaire.js');
const META = await import('../js/ossuaire/core/meta.js');
const { newRun, reachableNodes } = await import('../js/ossuaire/core/run.js');

test('carte : la leçon des autres salles attend qu’il y en ait une à portée', () => {
  const meta = META.defaultMeta();
  const run = newRun(meta, { seed: 1 });
  const near = reachableNodes(run);
  const has = () => screenLessons('map', { meta, run }).includes('map:1');
  near.forEach((n) => (n.kind = 'combat'));
  assert.equal(has(), false);
  near[0].kind = 'shop';
  assert.equal(has(), true);
});

// Images d'avance (js/ui/images.js) dans un navigateur simulé : ordre, deux à la fois, mémoire bornée, moments où rien ne part.
import test from 'node:test';
import assert from 'node:assert/strict';

const flush = async (n = 20) => {
  for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r));
};
/** Attend qu'une condition soit vraie (machine chargée comprise). */
const until = async (fn) => {
  for (let i = 0; i < 1000 && !fn(); i++) await new Promise((r) => setTimeout(r, 10));
  assert.ok(fn(), `jamais arrivé : ${fn}`);
};
/** Un module neuf dans son navigateur : images de w × h points, chacune décodée quand le test le dit (ou tout de suite). */
let copy = 0;
async function browser({ w = 1000, h = 500, auto = true, bad = () => false } = {}) {
  const B = { asked: [], open: [], fetched: [], at: [], cached: new Set() };
  const def = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  B.nav = { onLine: true, connection: { saveData: false, effectiveType: '4g' } };
  B.doc = { visibilityState: 'visible' };
  def('navigator', B.nav);
  def('document', B.doc);
  def('Image', class {
    naturalWidth = w;
    naturalHeight = h;
    decode() {
      B.asked.push(this.src);
      return new Promise((ok, ko) => {
        const end = () => {
          B.open = B.open.filter((x) => x !== end);
          bad(this.src) ? ko(new Error('absente')) : ok();
        };
        B.open.push(end);
        if (auto) setImmediate(end);
      });
    }
  });
  def('caches', { match: async (u) => (B.cached.has(u) ? {} : undefined) });
  def('fetch', async (u, o) => {
    B.fetched.push([u, o?.priority]);
    B.at.push(performance.now());
    return { arrayBuffer: async () => new ArrayBuffer(1) };
  });
  def('requestIdleCallback', (f) => setImmediate(f));
  B.m = await import(`../js/ui/images.js?${++copy}`);
  B.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  return B;
}

test('d’avance : dans l’ordre, deux à la fois ; prêtes, elles sont gardées', async () => {
  const B = await browser({ auto: false });
  B.m.ahead(['a', 'b', 'c', 'a']);
  await flush();
  assert.deepEqual(B.asked, ['a', 'b']);
  assert.equal(B.m.held('a'), false, 'en route, pas encore prête');
  B.open[0]();
  await flush();
  assert.equal(B.m.held('a'), true);
  assert.deepEqual(B.asked, ['a', 'b', 'c'], 'la suivante part, sans doublon');
  // nouvel écran : la demande d'avant est remplacée, ce qui est prêt n'est pas redemandé
  B.m.ahead(['d', 'a']);
  while (B.open.length) (B.open[0](), await flush());
  assert.deepEqual(B.asked, ['a', 'b', 'c', 'd']);
});

test('mémoire bornée : sortent d’abord celles que l’écran suivant ne montre pas, puis les moins probables', async () => {
  const B = await browser({ w: 1000, h: 1000 }); // 4 Mo décodée : six tiennent dans KEEP
  assert.equal(Math.floor(B.m.KEEP / 4e6), 6);
  B.m.ahead(['v1', 'v2', 'v3']);
  await flush(60);
  B.m.ahead(['n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7']);
  await flush(200);
  assert.deepEqual(['v1', 'v2', 'v3', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7'].filter(B.m.held), ['n1', 'n2', 'n3', 'n4', 'n5', 'n6']);
});

test('rien ne part pendant un lancer, hors ligne ou page cachée ; tout reprend ensuite', async () => {
  const B = await browser();
  let rolling = true;
  B.m.busyIf(() => rolling);
  B.m.ahead(['a']);
  await flush();
  assert.deepEqual(B.asked, []);
  rolling = false;
  B.nav.onLine = false;
  await B.sleep(200);
  assert.deepEqual(B.asked, []);
  B.nav.onLine = true;
  B.doc.visibilityState = 'hidden';
  await B.sleep(200);
  assert.deepEqual(B.asked, []);
  B.doc.visibilityState = 'visible';
  await until(() => B.asked.length);
  assert.deepEqual(B.asked, ['a']);
});

test('image absente : oubliée, jamais redemandée d’avance', async () => {
  const B = await browser({ bad: (u) => u === 'x' });
  B.m.ahead(['x', 'a']);
  await flush(60);
  assert.deepEqual([B.m.held('x'), B.m.held('a')], [false, true]);
  B.m.ahead(['x']);
  await flush(60);
  assert.deepEqual(B.asked, ['x', 'a']);
});

test('le reste : au repos, un par un, en priorité basse, sauf ce qui est déjà en cache', async () => {
  const B = await browser();
  B.cached.add('r2');
  B.m.fill(['r1', 'r2', 'r3']);
  await until(() => B.fetched.length === 2);
  assert.deepEqual(B.fetched, [['r1', 'low'], ['r3', 'low']]);
  assert.ok(B.at[1] - B.at[0] > 140, 'un temps entre deux');
  assert.equal(B.m.held('r1'), false, 'téléchargée, pas décodée');
});

test('le reste attend le service worker, qui le gardera', async () => {
  const B = await browser();
  let claim;
  B.nav.serviceWorker = { controller: null, addEventListener: (t, f) => t === 'controllerchange' && (claim = f) };
  B.m.fill(['r1']);
  await flush(60);
  assert.deepEqual(B.fetched, []);
  claim();
  await until(() => B.fetched.length);
  assert.deepEqual(B.fetched, [['r1', 'low']]);
});

test('économie de données ou 2G : les trois plus probables, et rien d’autre', async () => {
  for (const c of [{ saveData: true, effectiveType: '4g' }, { saveData: false, effectiveType: '2g' }]) {
    const B = await browser();
    B.nav.connection = c;
    B.m.ahead(['a', 'b', 'c', 'd', 'e']);
    B.m.fill(['r1']);
    await until(() => B.asked.length === 3);
    await B.sleep(200);
    assert.deepEqual(B.asked, ['a', 'b', 'c']);
    assert.deepEqual(B.fetched, []);
  }
});

test('réseau perdu : le remplissage s’arrête au premier raté, l’écran suivant le relance', async () => {
  const B = await browser();
  const asked = [];
  let down = true;
  globalThis.fetch = async (u) => {
    asked.push(u);
    if (down) throw new TypeError('Failed to fetch');
    return { arrayBuffer: async () => new ArrayBuffer(1) };
  };
  B.m.fill(['r1', 'r2', 'r3']);
  await until(() => asked.length);
  await B.sleep(400);
  assert.deepEqual(asked, ['r1']);
  down = false;
  B.m.fill(['r1', 'r2', 'r3']);
  await until(() => asked.length === 4);
  assert.deepEqual(asked, ['r1', 'r1', 'r2', 'r3']);
});

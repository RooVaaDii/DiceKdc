// Service worker (sw.js) dans un décor simulé : installation, mise à jour, coupures, ménage, page d'une version d'avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const SRC = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://app.test/';
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const typeOf = (f) => (f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'image/webp');
const keyOf = (r) => new URL(typeof r === 'string' ? r : r.url, ORIGIN);

/** Caches du navigateur : une adresse, une réponse. */
function makeCaches() {
  const all = new Map();
  const wrap = (m) => ({
    m,
    async match(r, { ignoreSearch } = {}) {
      const u = keyOf(r);
      return m.get(ignoreSearch ? u.origin + u.pathname : u.href)?.clone();
    },
    put: async (r, res) => void m.set(keyOf(r).href, res),
  });
  return {
    all,
    open: async (k) => wrap(all.get(k) ?? all.set(k, new Map()).get(k)),
    keys: async () => [...all.keys()],
    has: async (k) => all.has(k),
    delete: async (k) => all.delete(k),
    files: (k) => [...(all.get(k)?.keys() ?? [])].map((h) => h.slice(ORIGIN.length)).sort(),
  };
}

/** Un serveur : { fichier: contenu } ; down(f) : panne. Chemin inconnu : index.html en 200, comme le vrai. */
function makeServer(files) {
  const s = { files, log: [], asked: [], down: () => false };
  s.fetch = async (r, o) => {
    const f = keyOf(r).pathname.slice(1) || 'index.html';
    s.log.push(f);
    s.asked.push(o ?? {});
    if (s.down(f)) throw new TypeError('réseau');
    const real = f in s.files ? f : 'index.html';
    return new Response(s.files[real], { status: 200, headers: { 'content-type': typeOf(real) } });
  };
  return s;
}

/** Exécute le sw.js d'une version : v = { cache, must: {f: contenu}, may, lazy }. */
function worker(v, { caches, server, tabs = [] }) {
  const lists = (o = {}) => JSON.stringify(Object.fromEntries(Object.entries(o).map(([f, c]) => [f, hash(c)])));
  const src = SRC.replace(
    /\/\* build:start \*\/[\s\S]*?\/\* build:end \*\//,
    `const CACHE = '${v.cache}'; const MUST = ${lists(v.must)}; const MAY = ${lists(v.may)}; const LAZY = ${lists(v.lazy)};`
  );
  const on = {};
  const self = {
    registration: { scope: ORIGIN },
    addEventListener: (t, f) => (on[t] = f),
    skipWaiting() {},
    clients: { matchAll: async () => tabs, claim: async () => {} },
  };
  vm.runInNewContext(src, {
    self, caches, fetch: server.fetch, location: new URL(ORIGIN), crypto, Response, Headers, URL, Uint8Array, AbortSignal, Promise, console,
    setTimeout: (f) => setTimeout(f, 0), // attentes entre essais : immédiates
  });
  const fire = async (type, extra = {}) => {
    const waits = [];
    let answer = null;
    on[type]({ waitUntil: (p) => waits.push(p), respondWith: (p) => (answer = p), ...extra });
    const res = await answer;
    await Promise.all(waits);
    return res;
  };
  return {
    install: () => fire('install'),
    activate: () => fire('activate'),
    ready: (entry) => fire('message', { data: { type: 'ready', entry } }),
    get: (path, mode = 'no-cors') => fire('fetch', { request: { url: ORIGIN + path, method: 'GET', mode } }),
  };
}

const V1 = { cache: 'des-de-taverne-aaa', must: { 'index.html': 'page 1', 'js/app-1.js': 'app 1', 'js/lib-9.js': 'lib' }, may: { 'img/a.webp': 'a', 'img/b.webp': 'b1' }, lazy: { 'img/ossuaire/x.webp': 'x' } };
const V2 = { cache: 'des-de-taverne-bbb', must: { 'index.html': 'page 2', 'js/app-2.js': 'app 2', 'js/lib-9.js': 'lib' }, may: { 'img/a.webp': 'a', 'img/b.webp': 'b2' }, lazy: { 'img/ossuaire/x.webp': 'x' } };
const all = (v) => ({ ...v.must, ...v.may, ...v.lazy });
const PROD = 'des-de-taverne-v100-pages';

async function installed(v = V1, server = makeServer(all(v)), caches = makeCaches()) {
  const sw = worker(v, { caches, server });
  await sw.install();
  await sw.activate();
  return { sw, server, caches };
}

test('première installation : tout sauf les images à la demande, puis l’app s’ouvre sans réseau', async () => {
  const { sw, server, caches } = await installed();
  assert.deepEqual(caches.files(V1.cache), ['img/a.webp', 'img/b.webp', 'index.html', 'js/app-1.js', 'js/lib-9.js']);
  server.down = () => true;
  assert.equal(await (await sw.get('', 'navigate')).text(), 'page 1');
  assert.equal(await (await sw.get('?t=ABCDE', 'navigate')).text(), 'page 1');
  assert.equal(await (await sw.get('js/lib-9.js?essai=2')).text(), 'lib');
});

test('l’installation ne passe jamais devant l’écran : priorité basse, deux images à la fois, le code d’abord', async () => {
  const may = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`img/${i}.webp`, `image ${i}`]));
  const v = { ...V1, may };
  const server = makeServer(all(v));
  let open = 0;
  let most = 0;
  const real = server.fetch;
  server.fetch = async (r, o) => {
    const img = /img\//.test(keyOf(r).pathname);
    if (img) most = Math.max(most, ++open);
    await new Promise((ok) => setTimeout(ok, 1));
    const res = await real(r, o);
    if (img) open -= 1;
    return res;
  };
  await worker(v, { caches: makeCaches(), server }).install();
  assert.ok(server.asked.every((o) => o.priority === 'low'));
  assert.equal(most, 2);
  assert.ok(server.log.findIndex((f) => /^img\//.test(f)) >= Object.keys(v.must).length);
  assert.deepEqual(server.log.filter((f) => /^img\//.test(f)), Object.keys(may), 'dans l’ordre de la liste');
});

test('mise à jour : seuls les fichiers changés sont téléchargés ; une image de l’Ossuaire déjà vue est recopiée', async () => {
  const { sw, caches } = await installed();
  await sw.get('img/ossuaire/x.webp');
  assert.ok(caches.files(V1.cache).includes('img/ossuaire/x.webp'));
  const server = makeServer(all(V2));
  const next = worker(V2, { caches, server });
  await next.install();
  assert.deepEqual([...new Set(server.log)].sort(), ['img/b.webp', 'index.html', 'js/app-2.js']);
  assert.ok(caches.files(V2.cache).includes('img/ossuaire/x.webp'));
  await next.activate();
  assert.deepEqual(await caches.keys(), [V2.cache]);
});

test('un fichier qui échoue est redemandé, trois essais en tout', async () => {
  const server = makeServer(all(V1));
  let n = 0;
  server.down = (f) => f === 'js/app-1.js' && ++n < 3;
  await installed(V1, server);
  assert.equal(server.log.filter((f) => f === 'js/app-1.js').length, 3);
});

test('script obligatoire absent : installation refusée, l’ancienne version sert toujours, l’essai suivant ne reprend que le reste', async () => {
  const { sw, caches } = await installed();
  const server = makeServer(all(V2));
  delete server.files['js/app-2.js']; // le serveur renvoie index.html à sa place
  const next = worker(V2, { caches, server });
  await assert.rejects(next.install(), /installation incomplète : js\/app-2\.js/);
  assert.ok(!caches.files(V2.cache).includes('js/app-2.js'), 'jamais une page HTML sous le nom d’un script');
  assert.equal(await (await sw.get('', 'navigate')).text(), 'page 1');
  assert.equal(await (await sw.get('js/app-1.js')).text(), 'app 1');
  server.files = all(V2);
  server.log.length = 0;
  await worker(V2, { caches, server }).install();
  assert.ok(!server.log.includes('index.html') && server.log.includes('js/app-2.js'), server.log.join());
});

test('image manquante : la version s’active, l’ancienne reste jusqu’à ce qu’elle soit reprise', async () => {
  const { caches } = await installed();
  const server = makeServer(all(V2));
  server.down = (f) => f === 'img/b.webp';
  const next = worker(V2, { caches, server, tabs: [{}] });
  await next.install();
  await next.activate();
  assert.deepEqual(await caches.keys(), [V1.cache, V2.cache]);
  await next.ready('app-2.js');
  assert.equal((await caches.keys()).length, 2, 'toujours incomplète');
  server.down = () => false;
  await next.ready('app-2.js');
  assert.deepEqual(await caches.keys(), [V2.cache]);
  assert.ok(caches.files(V2.cache).includes('img/b.webp'));
});

test('page restée sur la version d’avant : ses paquets viennent de l’ancien cache, gardé tant qu’elle est ouverte', async () => {
  const { caches } = await installed();
  const server = makeServer(all(V2));
  const tabs = [{}, {}];
  const next = worker(V2, { caches, server, tabs });
  await next.install();
  await next.activate();
  await next.ready('app-2.js');
  assert.equal(await (await next.get('js/app-1.js')).text(), 'app 1');
  await next.ready('app-1.js'); // la vieille page ne décide pas du ménage
  assert.equal((await caches.keys()).length, 2);
  tabs.pop();
  await next.ready('app-2.js');
  assert.deepEqual(await caches.keys(), [V2.cache]);
  const gone = await next.get('js/app-1.js');
  assert.equal(gone.status, 404, 'plus nulle part : une erreur nette, pas la page d’accueil');
});

test('ménage pendant que la version suivante s’installe : son cache reste, et elle s’ouvre sans réseau', async () => {
  const { sw, caches } = await installed();
  const server = makeServer(all(V2));
  const plain = server.fetch;
  let slowly;
  const gate = new Promise((ok) => (slowly = ok));
  server.fetch = async (r) => (keyOf(r).pathname === '/js/app-2.js' && (await gate), plain(r));
  const next = worker(V2, { caches, server });
  const installing = next.install();
  await new Promise((ok) => setTimeout(ok, 20));
  assert.ok(caches.files(V2.cache).includes('index.html'), 'installation commencée');
  await sw.ready('app-1.js');
  slowly();
  await installing;
  await next.activate();
  await next.ready('app-2.js');
  assert.deepEqual(await caches.keys(), [V2.cache]);
  server.down = () => true;
  assert.equal(await (await next.get('', 'navigate')).text(), 'page 2');
  assert.equal(await (await next.get('js/app-2.js')).text(), 'app 2');
});

test('page ou script effacé du cache : repris à l’ouverture suivante, avant de retirer l’ancienne version', async () => {
  const { sw, caches } = await installed();
  caches.all.get(V1.cache).delete(`${ORIGIN}index.html`);
  await sw.ready('app-1.js');
  assert.ok(caches.files(V1.cache).includes('index.html'));
});

test('depuis la version en production (fichiers non regroupés, sans empreintes) : images recopiées, reste téléchargé', async () => {
  const caches = makeCaches();
  const old = await caches.open(PROD);
  for (const [f, c] of Object.entries({ '': 'vieille page', 'index.html': 'vieille page', 'js/app.js': 'vieille app', 'js/vendor/dice3d-lib.js': 'vieille lib', 'img/a.webp': 'a', 'img/b.webp': 'b1' }))
    await old.put(f, new Response(c, { headers: { 'content-type': typeOf(f || 'index.html') } }));
  const server = makeServer(all(V2));
  const tabs = [{}];
  const next = worker(V2, { caches, server, tabs });
  await next.install();
  assert.deepEqual([...new Set(server.log)].sort(), ['img/b.webp', 'index.html', 'js/app-2.js', 'js/lib-9.js']);
  await next.activate();
  assert.equal(await (await next.get('js/vendor/dice3d-lib.js')).text(), 'vieille lib');
  assert.equal(await (await next.get('', 'navigate')).text(), 'page 2');
  await next.ready('app-2.js');
  assert.deepEqual(await caches.keys(), [V2.cache]);
});

test('sources (npm start) : rien à installer, réseau d’abord', async () => {
  const caches = makeCaches();
  const server = makeServer({ 'index.html': 'page', 'js/app.js': 'un' });
  const on = {};
  vm.runInNewContext(SRC, { self: { registration: { scope: ORIGIN }, addEventListener: (t, f) => (on[t] = f), skipWaiting() {} }, caches, fetch: server.fetch, location: new URL(ORIGIN), URL, Response, Promise, setTimeout: () => 0 });
  on.install({ waitUntil: () => assert.fail('installation') });
  const get = () => new Promise((ok) => on.fetch({ request: { url: `${ORIGIN}js/app.js`, method: 'GET', mode: 'cors' }, respondWith: ok }));
  assert.equal(await (await get()).text(), 'un');
  server.files['js/app.js'] = 'deux';
  assert.equal(await (await get()).text(), 'deux');
});

// L'Ossuaire : progression gardée avec le profil (js/ossuaire/cloud.js). Fusion pure, puis échanges avec un faux serveur :
// deux appareils, données vides, données plus anciennes, hors ligne, refus, profil qui change de main.
import test from 'node:test';
import assert from 'node:assert/strict';

const setGlobal = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
setGlobal('location', { search: '', pathname: '/' });

/** Un appareil : son localStorage. use() le met en service. */
function device(pid) {
  const m = new Map();
  const ls = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) };
  if (pid) ls.setItem('des-de-taverne.moi.v1', JSON.stringify({ id: pid, name: 'Rom' }));
  return { ls, use() { setGlobal('localStorage', ls); return this; } };
}
device().use();
const { merge, sigOf, sync, resetHold, SYNC_KEY } = await import('../js/ossuaire/cloud.js');
const { defaultMeta } = await import('../js/ossuaire/core/meta.js');

const meta = (over = {}) => ({ ...defaultMeta(), ...over });

/** Serveur : une progression par profil ; calls retient les requêtes. */
function server({ status = 0 } = {}) {
  const srv = { rows: {}, calls: [], status, down: false, lost: false }; // lost : l'envoi arrive, sa réponse non
  setGlobal('fetch', async (url, o) => {
    srv.calls.push({ url, method: o.method, headers: o.headers, body: o.body });
    if (srv.down) throw new TypeError('réseau');
    const reply = (s, data) => ({ ok: s < 400, status: s, json: async () => data });
    if (srv.status) return reply(srv.status, { error: 'x' });
    const pid = decodeURIComponent(url.split('/').pop());
    if (o.method === 'PUT') {
      const b = JSON.parse(o.body);
      srv.rows[pid] = { v: 1, savedAt: b.savedAt, meta: b.meta };
      if (srv.lost) throw new TypeError('réponse perdue');
      return reply(200, { ok: true });
    }
    return srv.rows[pid] ? reply(200, structuredClone(srv.rows[pid])) : reply(404, { error: 'not_found' });
  });
  return srv;
}
/** Synchronise la méta vivante `m` depuis l'appareil `d`. */
const go = (d, m, force = true) => {
  d.use();
  resetHold();
  return sync(() => m, { force, apply: (x) => Object.assign(m, x) });
};
const later = () => new Promise((r) => setTimeout(r, 5));

test('fusion : rien ne se perd, les cendres par écart depuis le dernier accord', () => {
  const a = meta({ cendresBank: 30, unlocked: ['vigueur', 'de_pierre'], runs: 9, wins: 1, bestDepth: 4, bestHit: 100, cercleMax: 1, heritageWins: { fossoyeur: 1 }, seen: { relics: ['clou'], dice: ['os'], enemies: ['goule'] } });
  const b = meta({ cendresBank: 80, unlocked: ['vigueur', 'de_parieur'], runs: 4, wins: 2, bestDepth: 2, bestHit: 900, cercleMax: 0, heritageWins: { fossoyeur: 0, parieur: 2 }, seen: { relics: ['lanterne'], dice: [], enemies: ['goule'] } });
  const m = merge(a, b, 20); // +10 ici, +60 là-bas
  assert.equal(m.cendresBank, 90);
  assert.deepEqual(m.unlocked.sort(), ['de_parieur', 'de_pierre', 'vigueur']);
  assert.deepEqual([m.runs, m.wins, m.bestDepth, m.bestHit, m.cercleMax], [9, 2, 4, 900, 1]);
  assert.deepEqual(m.heritageWins, { fossoyeur: 1, parieur: 2 });
  assert.deepEqual(m.seen, { relics: ['clou', 'lanterne'], dice: ['os'], enemies: ['goule'] });
  assert.equal(merge(a, b, 100).cendresBank, 10, 'dépensé des deux côtés');
  assert.equal(merge(a, b, 200).cendresBank, 0, 'jamais sous zéro');
  assert.equal(merge(a, b).cendresBank, 80, 'aucun accord : la plus grosse');
  assert.equal(sigOf(merge(m, b, 80)), sigOf(m), 'refaite, elle ne change plus rien');
});

test('fusion : données vides ou abîmées d’un côté, l’autre reste entier', () => {
  const a = meta({ cendresBank: 30, unlocked: ['vigueur'], runs: 3 });
  for (const bad of [null, undefined, {}, [], 'x', { unlocked: 7, seen: 'non', cendresBank: -4, heritageWins: [] }]) {
    assert.equal(sigOf(merge(a, bad)), sigOf(a));
    assert.equal(sigOf(merge(bad, a)), sigOf(a));
  }
});

test('deux appareils : le second retrouve tout, un achat ne rend pas ses cendres', async () => {
  const srv = server();
  const [a, b] = [device('p1'), device('p1')];
  const ma = meta({ cendresBank: 60, runs: 5 });
  const mb = meta();
  assert.equal(await go(a, ma), 'ok');
  assert.equal(await go(b, mb), 'ok');
  assert.equal(mb.cendresBank, 60);
  assert.equal(mb.runs, 5);
  await later();
  // achat sur B
  Object.assign(mb, { cendresBank: 20, unlocked: ['vigueur'] });
  assert.equal(await go(b, mb, false), 'ok');
  await later();
  assert.equal(await go(a, ma), 'ok');
  assert.equal(ma.cendresBank, 20);
  assert.deepEqual(ma.unlocked, ['vigueur']);
  assert.equal(sigOf(srv.rows.p1.meta), sigOf(ma));
  assert.ok(srv.calls.every((c) => /^[0-9a-f]{64}$/.test(c.headers['x-dk-key'])), 'clé d’appareil en en-tête, lecture comprise');
  assert.ok(srv.calls.every((c) => c.url === '/api/ossuaire/p1'), 'jamais dans l’adresse');
});

test('appareil resté hors ligne : ses cendres s’ajoutent à celles gagnées ailleurs, ses records restent', async () => {
  server();
  const [a, b] = [device('p1'), device('p1')];
  const ma = meta({ cendresBank: 10, runs: 1 });
  const mb = meta();
  await go(a, ma);
  await go(b, mb);
  await later();
  const srv = server(); // même contenu, serveur coupé pour B
  srv.rows.p1 = { v: 1, savedAt: Date.now(), meta: structuredClone(ma) };
  srv.down = true;
  Object.assign(mb, { cendresBank: 45, bestHit: 7000 });
  assert.equal(await go(b, mb, false), 'offline');
  assert.equal(mb.cendresBank, 45, 'rien de perdu hors ligne');
  srv.down = false;
  await later();
  Object.assign(ma, { cendresBank: 25, runs: 2 });
  assert.equal(await go(a, ma, false), 'ok');
  await go(b, mb);
  assert.equal(mb.cendresBank, 60, '10 + 35 ici + 15 ailleurs');
  assert.equal(mb.runs, 2);
  assert.equal(mb.bestHit, 7000);
  assert.equal(srv.rows.p1.meta.bestHit, 7000);
});

/** Deux appareils d'accord sur la même progression. */
async function pair(over) {
  const srv = server();
  const [a, b] = [device('p1'), device('p1')];
  const ma = meta(over);
  const mb = meta();
  await go(a, ma);
  await go(b, mb);
  return { srv, a, b, ma, mb };
}

test('descente finie sans rien gagner : les cendres gagnées ailleurs restent', async () => {
  const { srv, a, b, ma, mb } = await pair({ cendresBank: 20, runs: 3 });
  Object.assign(mb, { cendresBank: 105, runs: 4 });
  await go(b, mb, false);
  Object.assign(ma, { runs: 4, bestHit: 900 });
  assert.equal(await go(a, ma, false), 'ok');
  assert.equal(srv.rows.p1.meta.cendresBank, 105);
  assert.equal(ma.cendresBank, 105);
  await go(b, mb);
  assert.equal(mb.cendresBank, 105);
});

test('achat : jamais remboursé par un vieux dépôt ni par une horloge en retard, et un dépôt n’efface pas un gain', async () => {
  let { a, b, ma, mb } = await pair({ cendresBank: 60 });
  ma.cendresBank = 61; // déposée chez le Passeur, app fermée avant l'envoi
  Object.assign(mb, { cendresBank: 20, unlocked: ['vigueur'] });
  await go(b, mb, false);
  await go(a, ma);
  assert.deepEqual([ma.cendresBank, ma.unlocked], [21, ['vigueur']]);

  ({ a, b, ma, mb } = await pair({ cendresBank: 60 }));
  ma.cendresBank = 61;
  mb.cendresBank = 145;
  await go(b, mb, false);
  await go(a, ma);
  assert.equal(ma.cendresBank, 146);

  ({ b, mb } = await pair({ cendresBank: 40 }));
  Object.assign(mb, { cendresBank: 0, unlocked: ['vigueur'] });
  const now = Date.now;
  Date.now = () => now() - 180_000;
  try {
    await go(b, mb, false);
    await go(b, mb);
  } finally {
    Date.now = now;
  }
  assert.deepEqual([mb.cendresBank, mb.unlocked], [0, ['vigueur']]);
});

test('réponse perdue ou envoi raté : rien n’est compté deux fois', async () => {
  const { srv, a, b, ma, mb } = await pair({ cendresBank: 20 });
  ma.cendresBank = 50;
  srv.lost = true;
  assert.equal(await go(a, ma, false), 'offline');
  srv.lost = false;
  assert.equal(srv.rows.p1.meta.cendresBank, 50, 'reçu');
  ma.cendresBank = 55; // et 5 de plus avant le prochain passage
  await go(a, ma);
  assert.deepEqual([ma.cendresBank, srv.rows.p1.meta.cendresBank], [55, 55]);

  // lu et fusionné, mais l'envoi n'arrive pas : ce qui vient du serveur est déjà compté
  await go(b, mb);
  mb.cendresBank = 65;
  await go(b, mb, false);
  ma.cendresBank = 58;
  const f = globalThis.fetch;
  setGlobal('fetch', async (u, o) => (o.method === 'PUT' ? Promise.reject(new TypeError('réseau')) : f(u, o)));
  assert.equal(await go(a, ma, false), 'offline');
  assert.equal(ma.cendresBank, 68);
  setGlobal('fetch', f);
  await go(a, ma, false);
  assert.deepEqual([ma.cendresBank, srv.rows.p1.meta.cendresBank], [68, 68]);
});

test('progression d’ici perdue alors que l’accord est gardé : tout revient du serveur, banque comprise', async () => {
  const { srv, a } = await pair({ cendresBank: 160, runs: 3 });
  const vide = meta();
  await go(a, vide);
  assert.deepEqual([vide.cendresBank, vide.runs, srv.rows.p1.meta.cendresBank], [160, 3, 160]);
});

test('progression d’avant la synchronisation : un appareil presque neuf passé en premier ne l’écrase pas', async () => {
  server();
  const [neuf, vieux] = [device('p1'), device('p1')];
  await go(neuf, meta({ cendresBank: 4, runs: 1 }));
  const m = meta({ cendresBank: 140, runs: 30, unlocked: ['vigueur'] });
  await go(vieux, m);
  assert.equal(m.cendresBank, 140);
  assert.equal(m.runs, 30);
});

test('silencieux : sans profil, à jour, refus, réponse étrangère ; rien n’est changé ici', async () => {
  let srv = server();
  const m = meta({ cendresBank: 12, runs: 2 });
  const sig = sigOf(m);
  assert.equal(await go(device(), m), 'skip');
  assert.equal(srv.calls.length, 0);

  const d = device('p1');
  assert.equal(await go(d, m), 'ok');
  const n = srv.calls.length;
  assert.equal(await go(d, m, false), 'idle');
  assert.equal(srv.calls.length, n, 'aucune requête quand rien n’a bougé');

  for (const status of [401, 403, 429]) {
    srv = server({ status });
    assert.equal(await go(device('p1'), m), 'held');
    assert.equal(await sync(() => m, { force: true }), 'held', 'on n’insiste pas');
    assert.equal(srv.calls.length, 1);
  }
  for (const status of [404, 500]) {
    srv = server({ status }); // 404 d'un serveur sans API : surtout pas « progression absente »
    assert.equal(await go(device('p1'), m), 'offline');
    assert.equal(srv.calls.filter((c) => c.method === 'PUT').length, 0);
  }
  assert.equal(sigOf(m), sig);
});

test('rien à garder : une méta vide n’est pas envoyée', async () => {
  const srv = server();
  assert.equal(await go(device('p1'), meta()), 'ok');
  assert.equal(srv.calls.filter((c) => c.method === 'PUT').length, 0);
});

test('l’appareil change de main : la progression ne part pas dans un autre profil', async () => {
  const srv = server();
  const d = device('p1').use();
  const m = meta({ cendresBank: 60, runs: 5 });
  await go(d, m);
  d.ls.setItem('des-de-taverne.moi.v1', JSON.stringify({ id: 'p2', name: 'Ana' }));
  const P = await import('../js/profiles.js');
  d.ls.setItem(P.CACHE_KEY, JSON.stringify({ rev: 1, at: 1, profiles: [{ id: 'p1', name: 'Rom' }, { id: 'p2', name: 'Ana' }], results: {}, feats: [] }));
  P.init({ storage: d.ls, fetch: async () => { throw new TypeError('réseau'); } });
  try {
    assert.equal(await go(d, m), 'skip');
    assert.equal(srv.rows.p2, undefined);
    assert.equal(JSON.parse(d.ls.getItem(SYNC_KEY)).pid, 'p1');
  } finally {
    P.stop();
  }
});

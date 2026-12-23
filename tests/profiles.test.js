import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/profiles.js';

/* localStorage et serveur simulés */

function memStorage(seed = {}) {
  const m = new Map(Object.entries(seed).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    dump: (k) => (m.has(k) ? JSON.parse(m.get(k)) : null),
    raw: m,
  };
}

function fakeServer() {
  const s = { rev: 0, profiles: [], results: new Map(), calls: [], down: false, nextStatus: null };
  s.fetch = async (url, init = {}) => {
    const method = init.method ?? 'GET';
    s.calls.push({ method, url, body: init.body ? JSON.parse(init.body) : undefined });
    if (s.down) throw new TypeError('Failed to fetch');
    const reply = (status, data) => ({ status, ok: status < 400, json: async () => data });
    if (s.nextStatus) {
      const st = s.nextStatus;
      s.nextStatus = null;
      return reply(st, { error: 'x' });
    }
    const u = new URL(url, 'http://x');
    const body = init.body ? JSON.parse(init.body) : null;
    if (u.pathname === '/api/profiles' && method === 'GET') {
      if (u.searchParams.get('rev') === String(s.rev)) return reply(200, { v: 1, rev: s.rev, unchanged: true });
      return reply(200, { v: 1, rev: s.rev, profiles: s.profiles });
    }
    if (u.pathname === '/api/profiles' && method === 'POST') {
      const out = body.names.map((n) => {
        let p = s.profiles.find((q) => q.name.toLowerCase() === n.toLowerCase());
        if (p) return { ...p, existing: true };
        p = { id: `id-${n}`, name: n, crest: 0, trophies: 300, games: 0, wins: 0, updatedAt: 1 };
        s.profiles.push(p);
        s.rev++;
        return { ...p, existing: false };
      });
      return reply(200, { rev: s.rev, profiles: out });
    }
    if (u.pathname.startsWith('/api/profiles/') && method === 'PATCH') {
      const id = decodeURIComponent(u.pathname.split('/').pop());
      const p = s.profiles.find((q) => q.id === id);
      if (!p) return reply(404, { error: 'not_found' });
      const other = s.profiles.find((q) => q.id !== id && q.name.toLowerCase() === body.name?.toLowerCase());
      if (other) return reply(409, { error: 'name_taken', profile: other });
      Object.assign(p, body);
      s.rev++;
      return reply(200, { profile: p, rev: s.rev });
    }
    if (u.pathname === '/api/results' && method === 'POST') {
      if (s.results.has(body.gameId)) return reply(200, { ...s.results.get(body.gameId), duplicate: true, rev: s.rev });
      const deltas = body.players.filter((p) => !p.bot && !p.guest).map((p, i) => ({ pid: null, name: p.name, before: 300, after: i ? 284 : 316, delta: i ? -16 : 16 }));
      const res = { gameId: body.gameId, rated: deltas.length >= 2, deltas: deltas.length >= 2 ? deltas : [] };
      s.results.set(body.gameId, res);
      s.rev++;
      return reply(200, { ...res, duplicate: false, rev: s.rev });
    }
    return reply(404, { error: 'not_found' });
  };
  return s;
}

const overGame = (id = 'g1') => ({
  v: 1,
  id,
  phase: 'over',
  mode: 'classic',
  target: 2000,
  diceCount: 6,
  round: 7,
  players: [
    { name: 'Mahaut', score: 2100, pid: 'id-Mahaut' },
    { name: 'Gauvain', score: 1500 },
    { name: 'Gaspard', score: 1900, bot: 'malin' },
    { name: 'Joueur 4', score: 300, guest: true },
  ],
});

let srv, st, clock, changes;
beforeEach(() => {
  srv = fakeServer();
  st = memStorage();
  clock = 1_000_000;
  changes = [];
  P.init({ fetch: srv.fetch, storage: st, now: () => clock, auto: false, onChange: (k) => changes.push(k) });
});

test('refresh charge les profils, puis demande seulement les changements (rev)', async () => {
  srv.profiles.push({ id: 'a', name: 'Ysolde', crest: 2, trophies: 280, games: 1, wins: 0 }, { id: 'b', name: 'Hélène', crest: 1, trophies: 340, games: 1, wins: 1 });
  srv.rev = 4;
  await P.refresh();
  assert.deepEqual(P.list().map((p) => p.id), ['b', 'a']);
  assert.equal(st.dump(P.CACHE_KEY).rev, 4);
  await P.refresh();
  assert.match(srv.calls.at(-1).url, /\?rev=4$/);
  assert.equal(P.list().length, 2);
  assert.equal(P.byName('  HELENE ').id, 'b');
  assert.equal(P.get('a').name, 'Ysolde');
  assert.equal(P.byName(''), null);
});

test('le cache est relu au démarrage, hors ligne', async () => {
  srv.profiles.push({ id: 'a', name: 'Ysolde', crest: 0, trophies: 300, games: 0, wins: 0 });
  await P.refresh();
  srv.down = true;
  P.init({ fetch: srv.fetch, storage: st, now: () => clock, auto: false });
  assert.equal(P.byName('ysolde').id, 'a');
});

test('ensure crée ou relie par nom ; hors ligne la demande attend en file', async () => {
  const [m] = await P.ensure(['Mahaut']);
  assert.equal(m.id, 'id-Mahaut');
  assert.equal(P.pending(), 0);
  srv.down = true;
  const out = await P.ensure(['Gauvain', 'Mahaut']);
  assert.equal(out[0], null);
  assert.equal(out[1].id, 'id-Mahaut');
  assert.equal(P.pending(), 1);
  assert.deepEqual(st.dump(P.OUTBOX_KEY), [{ op: 'ensure', names: ['Gauvain', 'Mahaut'] }]);
  srv.down = false;
  await P.flush();
  assert.equal(P.pending(), 0);
  assert.equal(P.byName('gauvain').id, 'id-Gauvain');
});

test('patch : 200 met le cache à jour, 409 renvoie le profil qui porte le nom', async () => {
  await P.ensure(['Mahaut', 'Gauvain']);
  const ok = await P.patch('id-Mahaut', { crest: 3 });
  assert.equal(ok.ok, true);
  assert.equal(P.get('id-Mahaut').crest, 3);
  const ko = await P.patch('id-Mahaut', { name: 'gauvain' });
  assert.equal(ko.ok, false);
  assert.equal(ko.status, 409);
  assert.equal(ko.error, 'name_taken');
  assert.equal(ko.profile.id, 'id-Gauvain');
});

test('queueResult : corps construit depuis les joueurs, envoi seulement après le délai d’annulation', async () => {
  assert.equal(P.queueResult({ ...overGame(), phase: 'playing' }), false);
  assert.equal(P.queueResult(overGame()), true);
  const [item] = st.dump(P.OUTBOX_KEY);
  assert.equal(item.op, 'result');
  assert.equal(item.notBefore, clock + P.RESULT_DELAY);
  assert.deepEqual(item.body, {
    v: 1,
    gameId: 'g1',
    endedAt: clock,
    mode: 'classic',
    target: 2000,
    diceCount: 6,
    rounds: 7,
    players: [
      { pid: 'id-Mahaut', name: 'Mahaut', bot: false, score: 2100 },
      { name: 'Gauvain', bot: false, score: 1500 },
      { name: 'Gaspard', bot: true, score: 1900 },
      { name: 'Joueur 4', bot: false, guest: true, score: 300 },
    ],
  });
  await P.flush();
  assert.equal(srv.calls.filter((c) => c.url.includes('/api/results')).length, 0, 'pas avant le délai');
  assert.equal(P.pending(), 1);
  clock += P.RESULT_DELAY + 1;
  await P.flush();
  assert.equal(P.pending(), 0);
  const r = P.resultFor('g1');
  assert.equal(r.rated, true);
  assert.equal(r.duplicate, false);
  assert.deepEqual(r.deltas.map((d) => d.name), ['Mahaut', 'Gauvain']);
  assert.ok(changes.includes('result'));
});

test('flush({force}) envoie tout de suite ; un résultat déjà connu est marqué duplicate', async () => {
  P.queueResult(overGame());
  await P.flush({ force: true });
  assert.equal(P.pending(), 0);
  assert.equal(P.resultFor('g1').duplicate, false);
  // fin rejouée après l'envoi : rien n'est renvoyé, « Trophées déjà comptés »
  assert.equal(P.queueResult(overGame()), false);
  assert.equal(P.pending(), 0);
  assert.equal(P.resultFor('g1').duplicate, true);
});

test('cancelResult retire le résultat tant qu’il n’est pas parti', async () => {
  P.queueResult(overGame());
  assert.equal(P.cancelResult('g1'), true);
  assert.equal(P.pending(), 0);
  assert.deepEqual(st.dump(P.OUTBOX_KEY), []);
  assert.equal(P.cancelResult('g1'), false);
  clock += 120_000;
  await P.flush();
  assert.equal(srv.calls.length, 0);
});

test('la même partie remise en file remplace l’envoi précédent', () => {
  P.queueResult(overGame());
  const g = overGame();
  g.players[1].score = 1800;
  P.queueResult(g);
  const ob = st.dump(P.OUTBOX_KEY);
  assert.equal(ob.length, 1);
  assert.equal(ob[0].body.players[1].score, 1800);
});

test('échec réseau : gardé et retenté ; 4xx : abandonné', async () => {
  P.queueResult(overGame('g1'));
  srv.down = true;
  assert.equal(await P.flush({ force: true }), false);
  assert.equal(P.pending(), 1);
  srv.down = false;
  srv.nextStatus = 503;
  assert.equal(await P.flush({ force: true }), false);
  assert.equal(P.pending(), 1);
  srv.nextStatus = 400;
  const warn = console.warn;
  let warned = 0;
  console.warn = () => warned++;
  try {
    await P.flush({ force: true });
  } finally {
    console.warn = warn;
  }
  assert.equal(P.pending(), 0);
  assert.equal(warned, 1);
  assert.equal(P.resultFor('g1'), null);
});

test('la file survit à un redémarrage et part dans l’ordre', async () => {
  srv.down = true;
  await P.ensure(['Ysolde']);
  P.queueResult(overGame('g2'));
  P.init({ fetch: srv.fetch, storage: st, now: () => clock, auto: false });
  assert.equal(P.pending(), 2);
  srv.down = false;
  await P.flush({ force: true });
  const posts = srv.calls.filter((c) => c.method === 'POST').map((c) => c.url);
  assert.deepEqual(posts.slice(-2), ['/api/profiles', '/api/results']);
  assert.equal(P.pending(), 0);
});

test('migrateRoster : une fois par appareil, liste locale intacte', async () => {
  st.setItem(P.ROSTER_KEY, JSON.stringify(['Mahaut', 'Gauvain', 'mahaut']));
  assert.equal(await P.migrateRoster(), true);
  assert.equal(P.byName('Gauvain').id, 'id-Gauvain');
  assert.deepEqual(st.dump(P.MIGRATED_KEY), { roster: true });
  assert.deepEqual(st.dump(P.ROSTER_KEY), ['Mahaut', 'Gauvain', 'mahaut']);
  const posts = srv.calls.filter((c) => c.method === 'POST').length;
  assert.equal(await P.migrateRoster(), false);
  assert.equal(srv.calls.filter((c) => c.method === 'POST').length, posts);
});

test('migrateRoster hors ligne : mise en file, marquée, envoyée au retour du réseau', async () => {
  srv.down = true;
  assert.equal(await P.migrateRoster(['Ysolde']), true);
  assert.equal(P.pending(), 1);
  assert.equal(await P.migrateRoster(['Ysolde']), false);
  srv.down = false;
  await P.flush();
  assert.equal(P.byName('ysolde').id, 'id-Ysolde');
});

test('les autres clés locales ne sont pas touchées', async () => {
  const keys = ['des-de-taverne.partie.v1', 'des-de-taverne.reglages.v1', 'des-de-taverne.historique.v1', 'des-de-taverne.table.v1'];
  for (const k of keys) st.setItem(k, JSON.stringify({ k }));
  await P.ensure(['A']);
  P.queueResult(overGame());
  await P.flush({ force: true });
  await P.migrateRoster(['B']);
  for (const k of keys) assert.deepEqual(st.dump(k), { k });
  const written = [...st.raw.keys()].filter((k) => !keys.includes(k)).sort();
  assert.deepEqual(written, [P.KEY_KEY, P.OUTBOX_KEY, P.MIGRATED_KEY, P.CACHE_KEY].sort());
});

/* ------------------------------------------------------------------ */
/* Worker : la bannière passe par le vrai chemin cleanLook du Durable Object Profiles (INTEGRATION.md, 6.3).   */
/* worker/ est reconstitué dans un dossier temporaire comme le fait scripts/build.mjs ; SQLite par node:sqlite ; */
/* cloudflare:workers est remplacé par une classe DurableObject minimale.                                      */
/* ------------------------------------------------------------------ */

async function workerProfiles() {
  const { registerHooks } = await import('node:module');
  const { DatabaseSync } = await import('node:sqlite');
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const root = path.resolve(import.meta.dirname, '..');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dicekdc-worker-'));
  // mêmes copies que scripts/build.mjs
  fs.cpSync(path.join(root, 'scripts/worker.js'), path.join(dir, 'index.js'));
  for (const f of ['elo.js', 'stats.js', 'unlocks.js', 'game.js', 'rules.js', 'powers.js', 'valid.js', 'campaign/data.js']) fs.cpSync(path.join(root, 'js', f), path.join(dir, f));
  fs.cpSync(path.join(root, 'scripts/online.js'), path.join(dir, 'online.js'));
  fs.cpSync(path.join(root, 'js/online'), path.join(dir, 'online'), { recursive: true });
  const stub = `data:text/javascript,${encodeURIComponent('export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }')}`;
  registerHooks({ resolve: (spec, ctx, next) => (spec === 'cloudflare:workers' ? { url: stub, shortCircuit: true } : next(spec, ctx)) });
  globalThis.WebSocketRequestResponsePair ??= class {}; // global des Workers, lu au chargement de online.js
  const W = await import(path.join(dir, 'index.js'));
  const db = new DatabaseSync(':memory:');
  let sp = 0;
  const sql = {
    exec(q, ...args) {
      if (!args.length && q.trim().replace(/;\s*$/, '').includes(';')) {
        db.exec(q);
        return { toArray: () => [] };
      }
      const rows = db.prepare(q).all(...args).map((r) => ({ ...r }));
      return { toArray: () => rows };
    },
  };
  const storage = {
    sql,
    transactionSync(fn) {
      const name = `t${sp++}`;
      db.exec(`SAVEPOINT ${name}`);
      try {
        const out = fn();
        db.exec(`RELEASE ${name}`);
        return out;
      } catch (e) {
        db.exec(`ROLLBACK TO ${name}; RELEASE ${name}`);
        throw e;
      }
    },
  };
  const make = () => new W.Profiles({ storage }, {});
  // un seul appareil : chaque profil créé est aussitôt lié à sa clé (sinon ses PATCH seraient refusés)
  const headers = { 'x-dk-key': 'ab'.repeat(32) };
  const call = async (obj, method, url, body) => {
    const res = await obj.fetch(new Request(`http://x${url}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }));
    const data = await res.json();
    if (method === 'POST' && url === '/api/profiles') for (const p of data.profiles) await call(obj, 'POST', `${url}/${p.id}/claim`, { v: 1 });
    return { status: res.status, data };
  };
  const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
  return { W, db, make, call, cleanup };
}

test('Worker : un look v1 complet est migré en v2 par patchProfile (ni 400 ni 403) ; verrouillé 403 ; non-objet 400', async () => {
  const U = await import('../js/unlocks.js');
  const { db, make, call, cleanup } = await workerProfiles();
  try {
    const DO = make();
    const created = await call(DO, 'POST', '/api/profiles', { names: ['Aldric'] });
    assert.equal(created.status, 200);
    const id = created.data.profiles[0].id;
    db.prepare(`UPDATE profiles SET unlocks = ?, wins = 3, games = 7 WHERE id = ?`).run(JSON.stringify(['w1', 'g5', 'b1', 'g50']), id);

    const v1 = { v: 1, shape: 'rond', field: 'chevron', t1: 'azur', t2: 'argent', charge: 'cle', ct: 'argent', frame: 'or', decor: 'dragon', crown: 'ailes', fx: 'flammes', medals: ['w1', 'g5', 'b1'] };
    const ok = await call(DO, 'PATCH', `/api/profiles/${id}`, { look: v1 });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    const want = { v: 2, field: 'plein', t1: 'azur', t2: 'argent', charge: 'cle', ct: 'argent', frame: 'or', fx: 'aucun', prestige: 'auto', medals: ['w1', 'g5'] };
    assert.deepEqual(ok.data.profile.look, want);
    const stored = JSON.parse(db.prepare(`SELECT look FROM profiles WHERE id = ?`).get(id).look);
    assert.deepEqual(stored, want);

    const locked = await call(DO, 'PATCH', `/api/profiles/${id}`, { look: { ...want, frame: 'royal', medals: ['w100'] } });
    assert.equal(locked.status, 403);
    assert.deepEqual(locked.data.locked, ['frame:royal', 'medal:w100']);

    for (const look of ['x', [1], 7]) assert.equal((await call(DO, 'PATCH', `/api/profiles/${id}`, { look })).status, 400);
    assert.equal((await call(DO, 'PATCH', `/api/profiles/${id}`, { look: null })).status, 200); // effacer reste permis

    // profileFor (Lobby) : wins et unlocks en plus
    const prof = DO.profileFor(id);
    assert.equal(prof.wins, 3);
    assert.equal(prof.games, 7);
    assert.deepEqual(prof.unlocks, ['w1', 'g5', 'b1', 'g50']);
    assert.equal(DO.profileFor('inconnu'), null);

    // UNLOCK_RULES relevé : le constructeur recalcule les paliers et note la version
    db.prepare(`UPDATE meta SET v = '1' WHERE k = 'unlocks'`).run();
    make();
    assert.equal(db.prepare(`SELECT v FROM meta WHERE k = 'unlocks'`).get().v, String(U.UNLOCK_RULES));
  } finally {
    cleanup();
  }
});

test('Worker : migration 1 -> 2, droits v1 figés une fois (legacy) ; nouveau profil sans droits ; XP inchangée', async () => {
  const U = await import('../js/unlocks.js');
  const { db, make, call, cleanup } = await workerProfiles();
  try {
    let DO = make();
    const created = await call(DO, 'POST', '/api/profiles', { names: ['Ancien', 'Complet'] });
    const [old, full] = created.data.profiles.map((p) => p.id);
    // base telle qu'avant la v2 : paliers v1 stockés, règles 1, pas de droits figés
    db.prepare(`UPDATE profiles SET unlocks = ?, games = 12, wins = 5 WHERE id = ?`).run(JSON.stringify(['x-clean', 'tr500', 'g5']), old);
    db.prepare(`UPDATE profiles SET unlocks = ? WHERE id = ?`).run(JSON.stringify([...new Set(Object.values(U.LEGACY_NEED))]), full);
    db.prepare(`UPDATE meta SET v = '1' WHERE k = 'unlocks'`).run();
    db.prepare(`DELETE FROM meta WHERE k = 'legacy'`).run();
    const xpBefore = U.xpOf(DO.profileFor(old));
    DO = make();
    assert.equal(db.prepare(`SELECT v FROM meta WHERE k = 'unlocks'`).get().v, String(U.UNLOCK_RULES));
    assert.equal(db.prepare(`SELECT v FROM meta WHERE k = 'legacy'`).get().v, '1');
    const a = DO.profileFor(old);
    assert.deepEqual(a.unlocks, ['x-clean', 'tr500', 'g5']); // paliers intacts
    assert.deepEqual([...a.legacy].sort(), U.legacyOf(['x-clean', 'tr500', 'g5']).sort());
    assert.ok(a.legacy.includes('field:marbre') && a.legacy.includes('head:roi'));
    assert.equal(U.xpOf(a), xpBefore); // XP inchangée
    assert.equal(U.levelOf(a).level, U.levelOf({ ...a, legacy: undefined }).level);
    const list = await call(DO, 'GET', '/api/profiles');
    assert.ok(list.data.profiles.find((p) => p.id === old).legacy.includes('field:marbre')); // transmis avec le profil

    // profil v1 qui avait marbre par x-clean : le garde (200), et le client le voit (lookOf)
    const marbre = { ...U.defaultLook(), field: 'marbre' };
    const okA = await call(DO, 'PATCH', `/api/profiles/${old}`, { look: marbre });
    assert.equal(okA.status, 200, JSON.stringify(okA.data));
    assert.equal(U.lookOf('Ancien', okA.data.profile).field, 'marbre');
    // aucune pièce v1 possédée ne donne 403
    for (const key of Object.keys(U.LEGACY_NEED).filter((k) => !k.startsWith('head:'))) {
      const [kind, id] = key.split(':');
      const lk = { ...U.defaultLook() };
      for (const [k, kd] of Object.entries(U.LOOK_KEYS)) if (kd === kind) { lk[k] = id; break; }
      const r = await call(DO, 'PATCH', `/api/profiles/${full}`, { look: lk });
      assert.equal(r.status, 200, `${key} ${JSON.stringify(r.data)}`);
    }

    // nouveau profil, créé après la migration, qui atteint x-clean : pas de marbre
    const nw = (await call(DO, 'POST', '/api/profiles', { names: ['Nouveau'] })).data.profiles[0].id;
    db.prepare(`UPDATE profiles SET unlocks = ? WHERE id = ?`).run(JSON.stringify(['x-clean', 'tr500']), nw);
    DO = make(); // la migration ne repasse pas
    assert.deepEqual(DO.profileFor(nw).legacy, []);
    const no = await call(DO, 'PATCH', `/api/profiles/${nw}`, { look: marbre });
    assert.equal(no.status, 403);
    assert.deepEqual(no.data.locked, ['field:marbre']);
    // même relevé de règles plus tard : les droits figés ne bougent pas
    db.prepare(`UPDATE meta SET v = '1' WHERE k = 'unlocks'`).run();
    DO = make();
    assert.deepEqual(DO.profileFor(nw).legacy, []);
  } finally {
    cleanup();
  }
});

test('Worker : look v1 d’un client resté en cache sur une bannière v2 : 409 client_outdated, rien d’écrasé ; PATCH v2 : 200', async () => {
  const U = await import('../js/unlocks.js');
  const { db, make, call, cleanup } = await workerProfiles();
  try {
    const DO = make();
    const id = (await call(DO, 'POST', '/api/profiles', { names: ['Bertrand'] })).data.profiles[0].id;
    db.prepare(`UPDATE profiles SET unlocks = ? WHERE id = ?`).run(JSON.stringify(U.RULES.map((r) => r.id)), id);
    const v2 = { ...U.defaultLook(), field: 'gemmes', charge: 'tour', frame: 'royal', fx: 'lueur-3', prestige: 'baron', medals: ['w100', 'tr1000'] };
    const ok = await call(DO, 'PATCH', `/api/profiles/${id}`, { look: v2 });
    assert.equal(ok.status, 200, JSON.stringify(ok.data));
    const stored = () => JSON.parse(db.prepare(`SELECT look FROM profiles WHERE id = ?`).get(id).look);
    assert.deepEqual(stored(), v2);

    const v1 = { v: 1, shape: 'rond', field: 'plein', t1: 'azur', t2: 'or', charge: 'lys', ct: 'or', frame: 'royal', decor: 'aucun', crown: 'aucune', fx: 'aucun', medals: ['w100'] };
    for (const look of [v1, (({ v, ...rest }) => rest)(v1)]) {
      const r = await call(DO, 'PATCH', `/api/profiles/${id}`, { look });
      assert.equal(r.status, 409);
      assert.equal(r.data.error, 'client_outdated');
      assert.deepEqual(stored(), v2); // intact
    }
    // un renommage seul (sans look) passe toujours
    assert.equal((await call(DO, 'PATCH', `/api/profiles/${id}`, { name: 'Bertrande' })).status, 200);
    // PATCH v2 normal : 200
    const next = { ...v2, charge: 'lys' };
    const r2 = await call(DO, 'PATCH', `/api/profiles/${id}`, { look: next });
    assert.equal(r2.status, 200);
    assert.deepEqual(stored(), next);
    // look v1 sur un profil sans bannière v2 enregistrée : toujours migré (200)
    const other = (await call(DO, 'POST', '/api/profiles', { names: ['Clothilde'] })).data.profiles[0].id;
    assert.equal((await call(DO, 'PATCH', `/api/profiles/${other}`, { look: { ...v1, frame: 'parchemin', medals: [] } })).status, 200);
  } finally {
    cleanup();
  }
});

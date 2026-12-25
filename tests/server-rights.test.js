// Droits du serveur (contrat, sections 1 et 2) : clés d'appareil, réclamation, code, appareils, suppression réversible,
// résultats, exploits, campagnes, Ossuaire, freins, administration ; migration d'une base de la version d'avant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { makeServer, makeCtx, Profiles, key } from './server-env.js';
import * as C from '../js/campaign/engine.js';
import { UNLOCK_RULES } from '../js/unlocks.js';

const K1 = key(1), K2 = key(2), K3 = key(3), K4 = key(4), K5 = key(5);
const DAY = 86_400_000;
const AFTER = Date.UTC(2027, 0, 20); // fin de la transition
const BEFORE = AFTER - 1;

const create = async (s, ...names) => (await s.req('POST', '/api/profiles', { names })).data.profiles;
const claim = (s, id, k, code) => s.req('POST', `/api/profiles/${id}/claim`, { v: 1, ...(code ? { code } : {}) }, k);
const list = async (s) => (await s.req('GET', '/api/profiles')).data.profiles;
const is = (r, status, error, what = '') => assert.deepEqual([r.status, r.data?.error], [status, error], `${what} ${r.text}`);
const result = (gameId, players, endedAt) => ({ v: 1, gameId, endedAt, mode: 'classic', players });

/** Base au schéma d'avant (v103 : celui de la prod), avec des profils, une partie, un exploit et une campagne. */
function oldDb({ profiles = 3, at = Date.UTC(2026, 5, 1) } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE profiles(id TEXT PRIMARY KEY, name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE, crest INTEGER NOT NULL DEFAULT 0,
      trophies INTEGER NOT NULL DEFAULT 300, games INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, created_at INTEGER, updated_at INTEGER);
    CREATE TABLE results(game_id TEXT PRIMARY KEY, ended_at INTEGER, rated INTEGER, body TEXT, deltas TEXT, created_at INTEGER);
    CREATE INDEX results_ended ON results(ended_at);
    CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE live_tables(code TEXT PRIMARY KEY, peers INTEGER NOT NULL, info TEXT, updated_at INTEGER NOT NULL);
    ALTER TABLE profiles ADD COLUMN head TEXT; ALTER TABLE profiles ADD COLUMN look TEXT;
    ALTER TABLE profiles ADD COLUMN unlocks TEXT; ALTER TABLE profiles ADD COLUMN legacy TEXT;
    CREATE TABLE feats(pid TEXT NOT NULL, feat TEXT NOT NULL, at INTEGER, PRIMARY KEY(pid, feat));
    CREATE TABLE campaigns(id TEXT PRIMARY KEY, saved_at INTEGER NOT NULL, sum TEXT NOT NULL, game TEXT NOT NULL);
    CREATE TABLE campaign_players(cid TEXT NOT NULL, pid TEXT NOT NULL, PRIMARY KEY(cid, pid));
    INSERT INTO meta VALUES('rev', '41'), ('elo', '2'), ('legacy', '1'), ('unlocks', '2');`);
  const add = db.prepare(`INSERT INTO profiles(id, name, name_key, crest, trophies, games, wins, created_at, updated_at, head, look, unlocks, legacy) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (let i = 0; i < profiles; i++) add.run(`p${i}`, `Joueur${i}`, `joueur${i}`, i % 6, 300 + 10 * i, 1, i === 0 ? 1 : 0, at + i, at + i, 'mage', null, JSON.stringify(['w1', 'tr800', 'g5']), JSON.stringify(['field:rayons']));
  db.prepare(`INSERT INTO results VALUES(?,?,?,?,?,?)`).run('g-old', at, 1, JSON.stringify({ v: 1, gameId: 'g-old', endedAt: at, mode: 'classic', players: [{ pid: 'p0', name: 'Joueur0', score: 2000, st: { t: 5, b: 5, k: 3, pts: 2000, max: 900, ot: 1 } }, { pid: 'p1', name: 'Joueur1', score: 900 }] }), JSON.stringify([{ pid: 'p0', name: 'Joueur0', before: 300, after: 334, delta: 34, xp: 10 }, { pid: 'p1', name: 'Joueur1', before: 300, after: 286, delta: -14, xp: 10 }]), at);
  db.prepare(`INSERT INTO feats VALUES('p0', 's-barde', ?)`).run(at);
  return db;
}

test('migration d’une base d’avant : rien de perdu, colonnes ajoutées, rejouable', async () => {
  const db = oldDb({ profiles: 17 });
  const before = db.prepare(`SELECT id, name, name_key, crest, created_at, head, look, legacy FROM profiles ORDER BY id`).all();
  const old = Object.fromEntries(db.prepare(`SELECT id, trophies FROM profiles`).all().map((p) => [p.id, p.trophies]));
  const results = db.prepare(`SELECT game_id, ended_at, rated, body, created_at FROM results`).all();
  const s = makeServer({ db });
  const all = await list(s);
  assert.equal(all.length, 17);
  assert.ok(all.every((p) => p.claimed === false && !('code' in p) && !('hash' in p) && !('deleted_at' in p)));
  assert.deepEqual(db.prepare(`SELECT id, name, name_key, crest, created_at, head, look, legacy FROM profiles ORDER BY id`).all(), before);
  assert.deepEqual(db.prepare(`SELECT game_id, ended_at, rated, body, created_at FROM results`).all(), results);
  // trophées rejoués avec les règles 3 (js/elo.js), l'ancien classement gardé
  assert.deepEqual(all.filter((p) => ['p0', 'p1', 'p2'].includes(p.id)).map((p) => [p.id, p.trophies, p.games, p.wins, p.duel]).sort(), [['p0', 330, 1, 1, 1000], ['p1', 294, 1, 0, 1000], ['p2', 300, 0, 0, 1000]]);
  assert.deepEqual(JSON.parse(db.prepare(`SELECT v FROM meta WHERE k = 'elo:2'`).get().v), old);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM feats`).get().n, 1);
  // paliers recalculés avec les règles 3, sans rien retirer
  assert.equal(db.prepare(`SELECT v FROM meta WHERE k = 'unlocks'`).get().v, String(UNLOCK_RULES));
  const p0 = all.find((p) => p.id === 'p0');
  for (const id of ['w1', 'tr800', 'g5', 'x-tdb5']) assert.ok(p0.unlocks.includes(id), id);
  assert.deepEqual(p0.legacy, ['field:rayons']);
  assert.deepEqual(p0.seals, ['barde']);
  // l'objet redémarre plus tard : même base, même heure de mise à jour, rien ne bouge
  const dump = () => JSON.stringify(['profiles', 'results', 'feats', 'meta', 'keys', 'campaigns'].map((t) => db.prepare(`SELECT * FROM ${t}`).all()));
  const snap = dump();
  new Profiles(makeCtx(db), { NOW: () => s.clock.now + 5 * DAY });
  assert.equal(dump(), snap);
});

test('réclamer : premier appareil, clé déjà liée, sans clé, profil inconnu', async () => {
  const s = makeServer();
  const [a] = await create(s, 'Ana');
  assert.equal(a.claimed, false);
  is(await claim(s, a.id, null), 401, 'key');
  is(await claim(s, a.id, 'pas-une-cle'), 401, 'key');
  is(await claim(s, 'inconnu', K1), 404, 'not_found');
  is(await s.req('POST', `/api/profiles/${a.id}/claim`, {}, K1), 400, 'v');
  const rev = (await s.req('GET', '/api/profiles')).data.rev;
  assert.deepEqual((await claim(s, a.id, K1)).data, { ok: true, devices: 1 });
  assert.deepEqual((await claim(s, a.id, K1)).data, { ok: true, devices: 1 }, 'deux fois : pareil');
  const now = (await s.req('GET', '/api/profiles')).data;
  assert.equal(now.profiles[0].claimed, true);
  assert.ok(now.rev > rev, 'les autres appareils le voient');
  // la base ne garde que l'empreinte
  const rows = s.profiles().testCtx.db.prepare(`SELECT * FROM keys`).all();
  assert.equal(rows.length, 1);
  assert.match(rows[0].hash, /^[0-9a-f]{64}$/);
  assert.notEqual(rows[0].hash, K1);
  // profil neuf : pas de deuxième appareil sans code, même pendant la transition
  is(await claim(s, a.id, K2), 403, 'claimed');
});

test('réclamer un ancien profil sans code : jusqu’au 20 janvier 2027 et 4 appareils', async () => {
  const s = makeServer({ db: oldDb() });
  for (const [k, n] of [[K1, 1], [K2, 2], [K3, 3], [K4, 4]]) assert.deepEqual((await claim(s, 'p0', k)).data, { ok: true, devices: n });
  is(await claim(s, 'p0', K5), 403, 'claimed', 'cinquième');
  assert.equal((await claim(s, 'p1', K1)).status, 200);
  s.clock.now = BEFORE;
  assert.equal((await claim(s, 'p1', K2)).status, 200, 'juste avant');
  s.clock.now = AFTER;
  is(await claim(s, 'p1', K3), 403, 'claimed', 'le jour dit');
  assert.equal((await claim(s, 'p1', K2)).status, 200, 'appareil déjà lié : toujours');
  assert.equal((await claim(s, 'p2', K3)).status, 200, 'profil jamais réclamé : toujours');
});

test('code : créé par un appareil du profil, remplacé, accepté sous toutes ses formes, freiné à 10 essais par heure', async () => {
  const s = makeServer();
  const [a, b] = await create(s, 'Ana', 'Bert');
  await claim(s, a.id, K1);
  is(await s.req('POST', `/api/profiles/${a.id}/code`), 401, 'key');
  is(await s.req('POST', `/api/profiles/${a.id}/code`, undefined, K2), 403, 'key');
  const one = (await s.req('POST', `/api/profiles/${a.id}/code`, undefined, K1)).data.code;
  const two = (await s.req('POST', `/api/profiles/${a.id}/code`, undefined, K1)).data.code;
  assert.match(one, /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
  is(await claim(s, a.id, K2, one), 403, 'code', 'remplacé');
  assert.deepEqual((await claim(s, a.id, K2, ` ${two.toLowerCase().replace('-', '')} `)).data, { ok: true, devices: 2 });
  assert.equal((await claim(s, a.id, K2, 'nimporte')).status, 200, 'appareil déjà lié');
  assert.ok(!JSON.stringify(s.profiles().testCtx.db.prepare(`SELECT * FROM profiles`).all()).includes(two.replace('-', '')));
  // le code d'un profil ne sert pas à un autre
  await claim(s, b.id, K4);
  is(await claim(s, b.id, K3, two), 403, 'code');
  for (let k = 0; k < 9; k++) is(await claim(s, a.id, K3, 'AAAAA-AAAAA'), 403, 'code');
  is(await claim(s, a.id, K3, two), 429, 'slow', 'dix essais faux : même le bon attend');
  s.clock.now += 3600_000;
  assert.equal((await claim(s, a.id, K3, two)).status, 200, 'une heure plus tard');
});

test('appareils : ne garder que le mien (le code tombe aussi)', async () => {
  const s = makeServer({ db: oldDb() });
  for (const k of [K1, K2, K3]) await claim(s, 'p0', k);
  const { code } = (await s.req('POST', '/api/profiles/p0/code', undefined, K2)).data;
  is(await s.req('POST', '/api/profiles/p0/devices', { v: 1, keep: 'me' }), 401, 'key');
  is(await s.req('POST', '/api/profiles/p0/devices', { v: 1, keep: 'me' }, K5), 403, 'key');
  is(await s.req('POST', '/api/profiles/p0/devices', { v: 1 }, K1), 400, 'keep');
  assert.deepEqual((await s.req('POST', '/api/profiles/p0/devices', { v: 1, keep: 'me' }, K1)).data, { devices: 1 });
  is(await s.req('PATCH', '/api/profiles/p0', { crest: 1 }, K2), 403, 'key');
  assert.equal((await s.req('PATCH', '/api/profiles/p0', { crest: 1 }, K1)).status, 200);
  is(await claim(s, 'p0', K2, code), 403, 'code');
});

test('ancien profil : déconnecter les autres ferme le rattachement sans code ; créer un code non ; release rouvre', async () => {
  const s = makeServer({ db: oldDb(), vars: { ADMIN_KEY: 'x' } });
  await claim(s, 'p0', K1);
  await s.req('POST', '/api/profiles/p0/code', undefined, K1);
  assert.equal((await claim(s, 'p0', K2)).status, 200, 'un code créé ne ferme rien');
  await s.req('POST', '/api/profiles/p0/devices', { v: 1, keep: 'me' }, K1);
  is(await claim(s, 'p0', K2), 403, 'claimed', 'l’appareil détaché ne revient pas seul');
  is(await claim(s, 'p0', K3), 403, 'claimed', 'ni un autre');
  const { code } = (await s.req('POST', '/api/profiles/p0/code', undefined, K1)).data;
  assert.equal((await claim(s, 'p0', K2, code)).status, 200, 'avec un code, si');
  is(await claim(s, 'p0', K3), 403, 'claimed', 'toujours fermé');
  assert.equal((await claim(s, 'p1', K1)).status, 200);
  assert.equal((await claim(s, 'p1', K2)).status, 200, 'les autres profils ne sont pas touchés');
  // suppression puis retour : toujours fermé
  await s.req('DELETE', '/api/profiles/p0', undefined, K1);
  await s.req('POST', '/api/profiles/p0/restore', undefined, K1);
  is(await claim(s, 'p0', K3), 403, 'claimed');
  // remise à zéro par l'administration : comme au premier jour
  await s.req('POST', '/api/admin/release', { pid: 'p0' }, null, { 'x-admin-key': 'x' });
  for (const k of [K3, K4]) assert.equal((await claim(s, 'p0', k)).status, 200);
});

test('PATCH et DELETE : clé du profil, sans exception pendant la transition', async () => {
  const s = makeServer();
  const [a] = await create(s, 'Ana');
  is(await s.req('PATCH', `/api/profiles/${a.id}`, { crest: 2 }), 401, 'key');
  is(await s.req('PATCH', `/api/profiles/${a.id}`, { crest: 2 }, K1), 403, 'key', 'pas encore réclamé');
  is(await s.req('DELETE', `/api/profiles/${a.id}`), 401, 'key');
  is(await s.req('DELETE', `/api/profiles/${a.id}`, undefined, K1), 403, 'key');
  await claim(s, a.id, K1);
  const r = await s.req('PATCH', `/api/profiles/${a.id}`, { crest: 2, head: 'mage' }, K1);
  assert.deepEqual([r.status, r.data.profile.crest, r.data.profile.head, r.data.profile.claimed], [200, 2, 'mage', true]);
  is(await s.req('PATCH', `/api/profiles/${a.id}`, { crest: 3 }, K2), 403, 'key');
  is(await s.req('PATCH', '/api/profiles/inconnu', { crest: 3 }, K1), 404, 'not_found');
});

test('suppression réversible : invisible partout, nom libre, rendue avec tout, purgée après 30 jours', async () => {
  const s = makeServer();
  const [a, b] = await create(s, 'Ana', 'Bert');
  await claim(s, a.id, K1);
  await s.req('POST', '/api/results', result('g1', [{ pid: a.id, name: 'Ana', score: 2000 }, { pid: b.id, name: 'Bert', score: 10 }]), K1);
  await s.req('PUT', `/api/ossuaire/${a.id}`, { v: 1, savedAt: s.clock.now, meta: { cendres: 3 } }, K1);
  const kept = (await list(s)).find((p) => p.id === a.id);
  const camp = C.newCampaign({ names: ['Ana'], pids: [a.id] });
  const put = await s.req('PUT', `/api/campaigns/${camp.campaign.id}`, { v: 1, savedAt: s.clock.now, players: [{ pid: a.id, name: 'Ana' }], sum: C.summary(camp), game: camp }, K1);
  assert.equal(put.status, 200, put.text);
  const del = await s.req('DELETE', `/api/profiles/${a.id}`, undefined, K1);
  assert.deepEqual([del.status, del.data.deleted, del.data.until], [200, a.id, s.clock.now + 30 * DAY]);
  // partout
  assert.deepEqual((await list(s)).map((p) => p.id), [b.id]);
  assert.equal((await s.req('GET', `/api/profiles/${a.id}/stats`)).status, 404);
  assert.equal((await s.req('PATCH', `/api/profiles/${a.id}`, { crest: 1 }, K1)).status, 404);
  assert.equal((await claim(s, a.id, K1)).status, 404);
  assert.equal((await s.req('GET', `/api/ossuaire/${a.id}`, undefined, K1)).status, 404);
  assert.deepEqual((await s.req('GET', `/api/campaigns?pids=${a.id}`)).data.campaigns, []);
  assert.equal(s.profiles().profileFor(a.id), null, 'ni dans la file du duel');
  is(await s.req('DELETE', `/api/campaigns/${camp.campaign.id}`, undefined, K2), 403, 'key', 'sa campagne reste à lui');
  assert.equal(s.profiles().count(), 1);
  // une partie qui porte encore son identifiant ne le recrée pas
  const r = await s.req('POST', '/api/results', result('g2', [{ pid: a.id, name: 'Ana', score: 1 }, { pid: b.id, name: 'Bert', score: 10 }]), K1);
  assert.equal(r.data.rated, false);
  await s.req('POST', '/api/feats', { v: 1, feat: 'c-fight', players: [{ pid: a.id, name: 'Ana' }] }, K1);
  assert.equal((await list(s)).length, 1);
  // rendu
  is(await s.req('POST', `/api/profiles/${a.id}/restore`), 401, 'key');
  is(await s.req('POST', `/api/profiles/${a.id}/restore`, undefined, K2), 403, 'key');
  const back = await s.req('POST', `/api/profiles/${a.id}/restore`, undefined, K1);
  assert.equal(back.status, 200, back.text);
  assert.deepEqual({ ...back.data.profile, updatedAt: 0 }, { ...kept, updatedAt: 0 }, 'trophées, tête, paliers, clé : tout revient');
  assert.equal((await s.req('GET', `/api/campaigns?pids=${a.id}`)).data.campaigns.length, 1);
  assert.equal((await s.req('GET', `/api/ossuaire/${a.id}`, undefined, K1)).data.meta.cendres, 3);
  assert.equal(s.profiles().testCtx.alarm, null, 'plus rien à purger');
  // nom repris entre-temps
  await s.req('DELETE', `/api/profiles/${a.id}`, undefined, K1);
  const [other] = await create(s, 'ANA');
  assert.notEqual(other.id, a.id);
  const taken = await s.req('POST', `/api/profiles/${a.id}/restore`, undefined, K1);
  assert.deepEqual([taken.status, taken.data.error, taken.data.profile.id], [409, 'name_taken', other.id]);
  // purge : l'alarme sonne à 30 jours, pas avant
  const p = s.profiles();
  const due = s.clock.now + 30 * DAY;
  assert.equal(p.testCtx.alarm, due);
  s.clock.now = due - 1;
  await p.alarm();
  assert.ok(p.trashed(a.id));
  s.clock.now = due;
  is(await s.req('POST', `/api/profiles/${a.id}/restore`, undefined, K1), 404, 'not_found', 'trop tard, même avant la purge');
  await p.alarm();
  assert.equal(p.trashed(a.id), null);
  for (const t of ['keys', 'ossuaire', 'campaigns', 'campaign_players']) assert.equal(p.row(`SELECT COUNT(*) AS n FROM ${t}`).n, 0, t);
  assert.equal(p.row(`SELECT COUNT(*) AS n FROM results`).n, 2, 'les parties restent');
  assert.equal(p.testCtx.alarm, null);
  // les trophées de tous se rejouent encore
  p.replayRatings();
});

test('résultats : sans clé jusqu’au 20 janvier, 60 par jour et par appareil, doublons gratuits, dates bornées', async () => {
  const s = makeServer();
  const ps = [{ name: 'Ana', score: 2 }, { name: 'Bert', score: 1 }];
  assert.equal((await s.req('POST', '/api/results', result('sans', ps))).status, 200);
  for (let k = 0; k < 60; k++) assert.equal((await s.req('POST', '/api/results', result(`g${k}`, ps), K1)).status, 200);
  is(await s.req('POST', '/api/results', result('g60', ps), K1), 429, 'slow');
  assert.equal((await s.req('POST', '/api/results', result('g3', ps), K1)).data.duplicate, true);
  assert.equal((await s.req('POST', '/api/results', result('g60', ps), K2)).status, 200, 'un autre appareil');
  s.clock.now += DAY;
  assert.equal((await s.req('POST', '/api/results', result('g61', ps), K1)).status, 200, 'le lendemain');
  // dates
  const now = s.clock.now;
  const cases = { avant: [now - 61 * DAY, now], ok: [now - 59 * DAY, now - 59 * DAY], futur: [now + 6 * 60_000, now], presque: [now + 60_000, now + 60_000], rien: [undefined, now], texte: ['x', now] };
  for (const [id, [sent]] of Object.entries(cases)) await s.req('POST', '/api/results', result(id, ps, sent), K2);
  const got = Object.fromEntries((await s.req('GET', '/api/results?limit=200')).data.results.map((r) => [r.gameId, r]));
  for (const [id, [, want]] of Object.entries(cases)) assert.equal(got[id].endedAt, want, id);
  assert.ok(!JSON.stringify(got).includes('author'), 'l’auteur ne sort pas');
  s.clock.now = BEFORE;
  assert.equal((await s.req('POST', '/api/results', result('tard', ps))).status, 200);
  s.clock.now = AFTER;
  is(await s.req('POST', '/api/results', result('trop-tard', ps)), 401, 'key');
  assert.equal((await s.req('POST', '/api/results', result('avec', ps), K3)).status, 200);
});

test('exploits : mêmes règles, un exploit déjà connu ne compte pas', async () => {
  const s = makeServer();
  const feat = (f, name, k) => s.req('POST', '/api/feats', { v: 1, feat: f, players: [{ name }] }, k);
  assert.equal((await feat('c-fight', 'Ana')).status, 200, 'sans clé, pendant la transition');
  for (let k = 0; k < 60; k++) assert.equal((await feat('c-fight', `J${k}`, K1)).status, 200);
  is(await feat('c-boss', 'Ana', K1), 429, 'slow');
  assert.equal((await feat('c-fight', 'J3', K1)).status, 200, 'déjà connu');
  assert.equal((await feat('c-boss', 'Ana', K2)).status, 200);
  s.clock.now = AFTER;
  is(await feat('c-act', 'Ana'), 401, 'key');
  assert.equal((await feat('c-act', 'Ana', K1)).status, 200);
});

/** Envoi d'une campagne neuve (ou `game`) pour ces profils. */
function sender(s) {
  return (profiles, k, { game, savedAt = s.clock.now } = {}) => {
    const g = game ?? C.newCampaign({ names: profiles.map((p) => p.name), pids: profiles.map((p) => p.id) });
    const id = g.campaign.id;
    return s.req('PUT', `/api/campaigns/${id}`, { v: 1, savedAt, players: profiles.map((p) => ({ pid: p.id, name: p.name })), sum: C.summary(g), game: g }, k).then((r) => ({ ...r, id, game: g }));
  };
}

test('campagnes : clé d’un joueur, ou personne de réclamé ; ensuite les joueurs enregistrés et l’auteur', async () => {
  const s = makeServer();
  const [a, b, c] = await create(s, 'Ana', 'Bert', 'Cid');
  const put = sender(s);
  await claim(s, a.id, K1);
  is(await put([a, b], K2), 403, 'key', 'neuve : clé étrangère');
  const one = await put([a, b], K1);
  assert.equal(one.status, 200, one.text);
  is(await put([a, b], K2, { game: one.game }), 403, 'key');
  is(await s.req('DELETE', `/api/campaigns/${one.id}`, undefined, K2), 403, 'key');
  is(await s.req('DELETE', `/api/campaigns/${one.id}`), 401, 'key');
  // un étranger ne s'invite pas en se déclarant joueur de la campagne d'un autre
  await claim(s, c.id, K3);
  is(await put([c], K3, { game: one.game }), 403, 'key');
  await claim(s, b.id, K2);
  assert.equal((await put([a, b], K2, { game: one.game })).status, 200, 'son autre joueur');
  // personne de réclamé : le premier envoi, puis son auteur seulement
  const [d, e] = await create(s, 'Dun', 'Eve');
  const two = await put([d, e], K4);
  assert.equal(two.status, 200);
  assert.equal((await put([d, e], K4, { game: two.game })).status, 200);
  is(await put([d, e], K5, { game: two.game }), 403, 'key');
  assert.equal((await put([d, e], undefined, { game: two.game })).status, 200, 'vieille version, transition');
  await claim(s, d.id, K5);
  assert.equal((await put([d, e], K5, { game: two.game })).status, 200, 'joueur désormais réclamé');
  assert.equal((await put([d, e], K4, { game: two.game })).status, 200, 'auteur toujours');
  is(await put([d, e], undefined, { game: two.game }), 401, 'key', 'réclamé : plus sans clé');
  assert.equal((await s.req('DELETE', `/api/campaigns/${two.id}`, undefined, K5)).status, 200);
  s.clock.now = AFTER;
  is(await put([e]), 401, 'key', 'sans clé après la transition');
  is(await s.req('DELETE', '/api/campaigns/nimporte'), 401, 'key');
  assert.equal((await put([e], K1)).status, 200);
});

test('campagne d’avant les clés (sans auteur) : écrite comme avant tant qu’aucun joueur n’est réclamé', async () => {
  const db = oldDb();
  const g = C.newCampaign({ names: ['Joueur0', 'Joueur1'], pids: ['p0', 'p1'] });
  const at = Date.UTC(2026, 11, 1);
  db.prepare(`INSERT INTO campaigns VALUES(?,?,?,?)`).run(g.campaign.id, at, JSON.stringify(C.summary(g)), JSON.stringify(g));
  for (const p of ['p0', 'p1']) db.prepare(`INSERT INTO campaign_players VALUES(?,?)`).run(g.campaign.id, p);
  const s = makeServer({ db });
  const put = sender(s);
  const ps = [{ id: 'p0', name: 'Joueur0' }, { id: 'p1', name: 'Joueur1' }];
  assert.equal((await put(ps, K1, { game: g })).status, 200);
  assert.equal((await put(ps, K2, { game: g })).status, 200);
  await claim(s, 'p0', K1);
  is(await put(ps, K2, { game: g }), 403, 'key');
  assert.equal((await put(ps, K1, { game: g })).status, 200);
});

test('campagnes : contenu vérifié, heure bornée, plafond de 20 par profil sans toucher celles des autres', async () => {
  const s = makeServer();
  const [a, b] = await create(s, 'Ana', 'Bert');
  await claim(s, a.id, K1);
  await claim(s, b.id, K2);
  const put = sender(s);
  const g = C.newCampaign({ names: ['Ana'] });
  const send = (over) => s.req('PUT', `/api/campaigns/${g.campaign.id}`, { v: 1, savedAt: s.clock.now, players: [{ pid: a.id, name: 'Ana' }], sum: C.summary(g), game: g, ...over }, K1);
  is(await send({ game: { v: 1, campaign: { id: g.campaign.id } } }), 400, 'game');
  is(await send({ sum: { id: g.campaign.id } }), 400, 'sum');
  is(await send({ game: { ...g, players: [{ ...g.players[0], pid: '"><img>' }] } }), 400, 'game');
  assert.equal((await send({ savedAt: s.clock.now + 365 * DAY })).data.savedAt, s.clock.now + 5 * 60_000);
  s.clock.now += 6 * 60_000;
  assert.equal((await send({})).data.stale, undefined, 'l’heure du futur ne bloque pas la suite');
  assert.equal((await send({ savedAt: s.clock.now - 1000 })).data.stale, true);
  // Bert a une vieille campagne avec Ana ; Ana en envoie 20 : les siennes tournent, celle de Bert reste
  const his = await put([a, b], K2, { savedAt: 1000 });
  for (let k = 0; k < 20; k++) {
    s.clock.now += 60_000;
    assert.equal((await put([a], K1)).status, 200, `n° ${k}`);
  }
  const mine = (await s.req('GET', `/api/campaigns?pids=${a.id}`)).data.campaigns;
  assert.equal(mine.length, 20);
  assert.ok((await s.req('GET', `/api/campaigns?pids=${b.id}`)).data.campaigns.some((c) => c.id === his.id), 'celle de Bert est toujours à lui');
  assert.ok(!mine.some((c) => c.id === g.campaign.id), 'la plus vieille d’Ana est partie');
  // l'auteur n'a rien à céder : refusé, rien n'est écrit
  const [c] = await create(s, 'Cid');
  for (let k = 0; k < 20; k++) await put([c], K3);
  s.clock.now += 60_000;
  const no = await put([c], K4);
  is(no, 409, 'campaign_limit');
  assert.equal((await s.req('GET', `/api/campaigns/${no.id}`)).status, 404);
});

test('vieille app encore ouverte : ses envois sans clé passent pour une campagne sans auteur, même joueur réclamé', async () => {
  const s = makeServer();
  const [a] = await create(s, 'Ana');
  const put = sender(s);
  const old = await put([a]); // vieille app
  assert.equal(old.status, 200);
  await claim(s, a.id, K1); // un autre appareil, à jour
  s.clock.now += 1000;
  assert.equal((await put([a], undefined, { game: old.game })).status, 200, 'la suite de la même partie');
  assert.equal((await put([a])).status, 200, 'une nouvelle, sans auteur');
  assert.equal((await put([a], K1, { game: old.game })).status, 200, 'l’appareil à jour la reprend');
  // rien d'autre ne s'ouvre : suppression, clé étrangère, campagne qui a un auteur, fin de la transition
  is(await s.req('DELETE', `/api/campaigns/${old.id}`), 401, 'key');
  is(await put([a], K2, { game: old.game }), 403, 'key');
  const authored = await put([a], K1);
  is(await put([a], undefined, { game: authored.game }), 401, 'key');
  s.clock.now = AFTER;
  is(await put([a], undefined, { game: old.game }), 401, 'key');
});

test('stockage vidé : au-delà de 20 campagnes, la nouvelle clé fait la place, seul ou à deux, sans rien prendre à l’ami', async () => {
  const s = makeServer();
  const [a, b] = await create(s, 'Ana', 'Bert');
  await claim(s, a.id, K1);
  await claim(s, b.id, K2);
  const put = sender(s);
  const of = async (p) => (await s.req('GET', `/api/campaigns?pids=${p.id}`)).data.campaigns.map((c) => c.id);
  const tick = async (ps, k) => {
    s.clock.now += 60_000;
    const r = await put(ps, k);
    assert.equal(r.status, 200, r.text);
    return r.id;
  };
  const alone = await tick([a], K1);
  const both = [];
  for (let k = 0; k < 19; k++) both.push(await tick([a, b], K1));
  // le téléphone d'Ana est vidé : nouvelle clé, liée par code
  const { code } = (await s.req('POST', `/api/profiles/${a.id}/code`, {}, K1)).data;
  assert.equal((await claim(s, a.id, K3, code)).status, 200);
  const next = [await tick([a, b], K3), await tick([a, b], K3), await tick([a], K3)];
  const mine = await of(a);
  assert.equal(mine.length, 20);
  for (const id of next) assert.ok(mine.includes(id), 'les siennes d’aujourd’hui restent');
  assert.equal((await s.req('GET', `/api/campaigns/${alone}`)).status, 404, 'jouée seule : plus à personne, effacée');
  assert.ok(!mine.includes(both[0]) && !mine.includes(both[1]), 'les plus anciennes d’abord');
  // (la liste envoyée à l'app s'arrête à 20 : on compte dans la base)
  const his = s.profiles().rows(`SELECT cid FROM campaign_players WHERE pid = ?`, b.id).map((x) => x.cid);
  for (const id of both) assert.ok(his.includes(id), 'Bert garde toutes celles jouées ensemble');
  assert.equal((await put([a, b], K2, { game: (await s.req('GET', `/api/campaigns/${both[0]}`)).data.game })).status, 200, 'et peut continuer');
});

test('Ossuaire : clé du profil pour lire et écrire, 64 Ko, heure bornée', async () => {
  const s = makeServer();
  const [a] = await create(s, 'Ana');
  const path = `/api/ossuaire/${a.id}`;
  const meta = { cendres: 12, debloques: ['x'], cercles: 3 };
  const put = (k, o = {}) => s.req('PUT', path, { v: 1, savedAt: s.clock.now, meta, ...o }, k);
  is(await s.req('GET', path), 401, 'key');
  is(await put(null), 401, 'key');
  is(await put(K1), 403, 'key');
  await claim(s, a.id, K1);
  is(await s.req('GET', path, undefined, K1), 404, 'not_found');
  assert.equal((await put(K1)).status, 200);
  assert.deepEqual((await s.req('GET', path, undefined, K1)).data, { v: 1, savedAt: s.clock.now, meta });
  is(await s.req('GET', path, undefined, K2), 403, 'key');
  is(await put(K1, { meta: [] }), 400, 'meta');
  is(await put(K1, { savedAt: 'x' }), 400, 'savedAt');
  is(await put(K1, { v: 2 }), 400, 'v');
  is(await put(K1, { meta: { x: 'é'.repeat(33 * 1024) } }), 413, 'too_large', 'en octets');
  assert.equal((await put(K1, { meta: { x: 'x'.repeat(60 * 1024) } })).status, 200);
  assert.equal((await put(K1, { savedAt: s.clock.now + DAY })).data.savedAt, s.clock.now + 5 * 60_000);
  assert.equal((await s.req('POST', path, {}, K1)).status, 405);
});

test('duel : entrée en file (enter)', async () => {
  const s = makeServer();
  const [a] = await create(s, 'Ana');
  const p = s.profiles();
  assert.equal(p.enter('inconnu', 'h1'), null);
  assert.deepEqual(p.enter(a.id, null), { refused: true });
  assert.equal(p.enter(a.id, 'h1').name, 'Ana');
  assert.equal(p.devices(a.id), 1, 'pas réclamé : lié');
  assert.equal(p.enter(a.id, 'h1').pid, a.id);
  assert.deepEqual(p.enter(a.id, 'h2'), { refused: true });
});

test('freins : 120 écritures par minute, par adresse et par appareil ; les lectures ne comptent pas', async () => {
  const s = makeServer();
  const w = (k, ip) => s.req('POST', '/api/profiles', { names: ['Ana'] }, k, ip ? { 'cf-connecting-ip': ip } : {});
  for (let k = 0; k < 120; k++) assert.equal((await w(null, '1.1.1.1')).status, 200);
  is(await w(null, '1.1.1.1'), 429, 'slow');
  assert.equal((await s.req('GET', '/api/profiles', undefined, null, { 'cf-connecting-ip': '1.1.1.1' })).status, 200);
  assert.equal((await w(null, '2.2.2.2')).status, 200);
  for (let k = 0; k < 120; k++) assert.equal((await w(K1, `9.9.9.${k}`)).status, 200);
  is(await w(K1, '9.9.9.200'), 429, 'slow', 'même appareil, autres adresses');
  s.clock.now += 60_000;
  assert.equal((await w(K1, '1.1.1.1')).status, 200);
});

test('administration : absente sans secret ou sans la bonne clé ; export sans empreintes ; release, restore, cancel-result', async () => {
  const bare = makeServer();
  is(await bare.req('GET', '/api/admin/export', undefined, null, { 'x-admin-key': 'x' }), 404, 'not_found');
  const s = makeServer({ vars: { ADMIN_KEY: 'secret-de-test' } });
  const adm = (method, op, body, k = 'secret-de-test') => s.req(method, `/api/admin/${op}`, body, null, { 'x-admin-key': k });
  is(await s.req('GET', '/api/admin/export'), 404, 'not_found');
  is(await adm('GET', 'export', undefined, 'secret-de-tesT'), 404, 'not_found');
  is(await adm('POST', 'nimporte', {}), 404, 'not_found');
  is(await adm('POST', 'constructor', {}), 404, 'not_found');
  const [a, b] = await create(s, 'Ana', 'Bert');
  await claim(s, a.id, K1);
  await s.req('POST', `/api/profiles/${a.id}/code`, undefined, K1);
  const ps = (x, y) => [{ pid: a.id, name: 'Ana', score: x }, { pid: b.id, name: 'Bert', score: y }];
  await s.req('POST', '/api/results', result('g1', ps(2, 1)), K1);
  const alone = (await list(s)).map((p) => [p.name, p.trophies, p.games, p.wins]);
  s.clock.now += 1000;
  await s.req('POST', '/api/results', result('faux', ps(0, 9)), K1);
  await s.req('POST', '/api/feats', { v: 1, feat: 'c-fight', players: [{ pid: a.id, name: 'Ana' }] }, K1);
  const dump = (await adm('GET', 'export')).data;
  assert.deepEqual([dump.profiles.length, dump.results.length, dump.feats.length, dump.v], [2, 2, 1, 1]);
  assert.equal(dump.profiles.find((p) => p.id === a.id).devices, 1);
  const hashes = s.profiles().rows(`SELECT hash FROM keys`).map((x) => x.hash).concat(s.profiles().rows(`SELECT code FROM profiles WHERE code IS NOT NULL`).map((x) => x.code));
  assert.equal(hashes.length, 2);
  for (const h of hashes) assert.ok(!JSON.stringify(dump).includes(h), 'aucune empreinte');
  // partie retirée : chiffres d'avant, et elle ne revient pas
  assert.equal((await adm('POST', 'cancel-result', { gameId: 'faux' })).data.cancelled, 'faux');
  assert.deepEqual((await list(s)).map((p) => [p.name, p.trophies, p.games, p.wins]), alone);
  const again = await s.req('POST', '/api/results', result('faux', ps(0, 9)), K2);
  assert.deepEqual([again.data.duplicate, again.data.rated, again.data.deltas], [true, false, []]);
  assert.equal((await adm('POST', 'cancel-result', { gameId: 'faux' })).status, 404);
  // détacher : le profil redevient libre
  assert.deepEqual((await adm('POST', 'release', { pid: a.id })).data, { released: 1 });
  is(await s.req('PATCH', `/api/profiles/${a.id}`, { crest: 1 }, K1), 403, 'key');
  assert.equal((await claim(s, a.id, K2)).status, 200);
  // rendre un profil supprimé sans sa clé
  await s.req('DELETE', `/api/profiles/${a.id}`, undefined, K2);
  assert.equal((await adm('POST', 'restore', { pid: a.id })).data.profile.name, 'Ana');
  assert.equal((await adm('POST', 'restore', { pid: 'inconnu' })).status, 404);
});

test('administration : signets et retour en arrière', async (t) => {
  const s = makeServer({ vars: { ADMIN_KEY: 'x' } });
  const adm = (op, body) => s.req('POST', `/api/admin/${op}`, body, null, { 'x-admin-key': 'x' });
  await list(s);
  assert.equal((await adm('bookmark', {})).data.bookmark, 'signet-maintenant');
  const at = s.clock.now - DAY;
  assert.equal((await adm('bookmark', { at })).data.bookmark, `signet-${at}`);
  is(await adm('bookmark', { at: s.clock.now - 31 * DAY }), 400, 'at');
  is(await adm('rewind', {}), 400, 'bookmark');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const ctx = s.profiles().testCtx;
  assert.deepEqual((await adm('rewind', { bookmark: 'signet-x' })).data, { ok: true, to: 'signet-x', undo: 'signet-avant' });
  assert.equal(ctx.restoring, 'signet-x');
  assert.equal(ctx.aborted, undefined, 'la réponse part d’abord');
  t.mock.timers.tick(250);
  assert.equal(ctx.aborted, true);
  // sous wrangler dev : pas de signets
  ctx.storage.getCurrentBookmark = async () => {
    throw new Error('non pris en charge');
  };
  is(await adm('bookmark', {}), 501, 'bookmark');
});

test('santé : simple, puis profonde (Profiles et Lobby)', async () => {
  const s = makeServer();
  assert.deepEqual((await s.req('GET', '/api/health')).data, { ok: true, v: 2 });
  await create(s, 'Ana');
  const r = await s.req('GET', '/api/health?deep=1');
  assert.deepEqual([r.status, r.data.ok, r.data.profiles.ok, r.data.profiles.profiles, r.data.lobby], [200, true, true, 1, { ok: true, queue: 0, playing: 0 }]);
  s.profiles().ping = () => {
    throw new Error('panne');
  };
  const ko = await s.req('GET', '/api/health?deep=1');
  assert.deepEqual([ko.status, ko.data.ok, ko.data.profiles.ok, ko.data.lobby.ok], [503, false, false, true]);
});

test('fiche : adversaires sans les bots, du plus rencontré au moins rencontré, avec leur profil ; « Fion » subi retrouvé', async () => {
  const s = makeServer();
  const [a, b, c] = await create(s, 'Ana', 'Bert', 'Cid');
  const st = (o = {}) => ({ t: 1, b: 1, f: 0, bt: 50, bp: 50, k: 0, lf: 5, h: 0, ...o });
  const play = (id, players) => {
    s.clock.now += 1000;
    return s.req('POST', '/api/results', result(id, players), K1);
  };
  await play('g1', [{ pid: a.id, name: 'Ana', score: 9, st: st() }, { pid: c.id, name: 'Cid', score: 1, st: st() }, { name: 'Gaspard', bot: true, score: 5 }]);
  await play('g2', [{ pid: a.id, name: 'Ana', score: 1 }, { pid: b.id, name: 'Bert', score: 2, st: st({ of: 1 }) }]); // résumé d'Ana perdu : elle a subi un Fion
  await play('g3', [{ pid: a.id, name: 'Ana', score: 3, st: st({ ofs: 2 }) }, { name: 'Bert', score: 2, st: st({ of: 2 }) }]);
  const d = (await s.req('GET', `/api/profiles/${a.id}/stats`)).data;
  assert.deepEqual(d.rivals.map((r) => [r.id, r.games, r.won, r.lost]), [[b.id, 2, 1, 1], [c.id, 1, 1, 0]]);
  assert.equal(d.style.oral.fionHit, 3);
  assert.equal((await s.req('GET', `/api/profiles/${b.id}/stats`)).data.style.oral.fionHit, 0);
});

test('en ligne : la cote bouge, pas les trophées ; à table, l’inverse ; un rejeu donne la même chose', async () => {
  const s = makeServer();
  const [a, b] = await create(s, 'Ana', 'Bert');
  const ps = (x, y) => [{ pid: a.id, name: 'Ana', score: x }, { pid: b.id, name: 'Bert', score: y }];
  s.profiles().postOnline({ ...result('online:m1:1', ps(2, 1), s.clock.now), mode: 'online', end: 'score' });
  const see = async () => (await list(s)).map((p) => [p.name, p.trophies, p.duel, p.duels, p.games]).sort();
  assert.deepEqual(await see(), [['Ana', 300, 1032, 1, 1], ['Bert', 300, 968, 1, 1]]);
  s.clock.now += 1000;
  await s.req('POST', '/api/results', result('g1', ps(2, 1)), K1);
  const both = await see();
  assert.deepEqual(both, [['Ana', 330, 1032, 1, 2], ['Bert', 294, 968, 1, 2]]);
  s.profiles().ctx.storage.transactionSync(() => s.profiles().replayRatings());
  assert.deepEqual(await see(), both);
  const d = (await s.req('GET', `/api/profiles/${a.id}/stats`)).data;
  assert.deepEqual([d.peak, d.history.length, d.online], [330, 1, { games: 1, wins: 1 }]);
});

test('fiche : parties avec et sans pouvoirs comptées à part, seulement si les deux existent', async () => {
  const s = makeServer();
  const [a, b, c] = await create(s, 'Ana', 'Bert', 'Cid');
  const st = (bp) => ({ t: 2, b: 2, f: 0, bt: bp, bp, k: 0, lf: 5, h: 0 });
  const play = (id, mode, x, other, y) => {
    s.clock.now += 1000;
    return s.req('POST', '/api/results', { ...result(id, [{ pid: a.id, name: 'Ana', score: x, st: st(x) }, { pid: other.id, name: other.name, score: y, st: st(y) }]), mode }, K1);
  };
  const get = async (p) => (await s.req('GET', `/api/profiles/${p.id}/stats`)).data;
  await play('g1', 'classic', 1000, b, 500);
  assert.equal((await get(a)).split, undefined);
  await play('g2', 'powers', 9000, b, 9500);
  await play('g3', 'powers', 7000, c, 100);
  const d = await get(a);
  assert.deepEqual([d.games, d.wins, d.bestScore], [3, 2, 9000]);
  assert.deepEqual([d.split.plain.games, d.split.plain.wins, d.split.plain.avgScore, d.split.plain.style.perTurn], [1, 1, 1000, 500]);
  assert.deepEqual([d.split.powers.games, d.split.powers.wins, d.split.powers.avgScore, d.split.powers.form], [2, 1, 8000, ['D', 'V']]);
  assert.deepEqual(d.split.plain.rivals.map((r) => [r.name, r.won, r.lost]), [['Bert', 1, 0]]);
  assert.deepEqual(d.split.powers.rivals.map((r) => [r.name, r.won, r.lost]), [['Bert', 0, 1], ['Cid', 1, 0]]);
  assert.deepEqual(d.modes, { classic: 1, powers: 2, online: 0 });
  assert.equal((await get(c)).split, undefined, 'seulement avec pouvoirs : rien à séparer');
});

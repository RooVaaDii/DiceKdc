// Clé d'appareil et profil réclamé (js/profiles.js), campagnes refusées et campagnes reçues (js/campaign/cloud.js,
// js/campaign/store.js), partie gardée et stockage plein (js/store.js). Serveur et localStorage simulés.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import * as CAMP from '../js/campaign/engine.js';

const mem = new Map();
let quota = Infinity; // taille maximale d'une valeur (stockage plein)
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => {
    if (String(v).length > quota) throw new DOMException('plein', 'QuotaExceededError');
    mem.set(k, String(v));
  },
  removeItem: (k) => mem.delete(k),
};
const put = (k, v) => mem.set(k, JSON.stringify(v));
const get = (k) => JSON.parse(mem.get(k) ?? 'null');

const P = await import('../js/profiles.js');
const S = await import('../js/store.js');
const CSTORE = await import('../js/campaign/store.js');
const CLOUD = await import('../js/campaign/cloud.js');

/** Serveur : routes { 'POST /api/…': (corps, clé) => [statut, données] } ; down : hors ligne. */
const srv = { down: false, calls: [], routes: {}, now: 1_800_000_000_000 };
const fetchFake = async (url, init = {}) => {
  const method = init.method ?? 'GET';
  const key = init.headers?.['x-dk-key'] ?? null;
  const path = String(url).split('?')[0];
  if (srv.down) throw new TypeError('Failed to fetch');
  srv.calls.push({ method, path, key, body: init.body ? JSON.parse(init.body) : undefined, url: String(url) });
  const [status, data] = srv.routes[`${method} ${path}`]?.(init.body ? JSON.parse(init.body) : null, key) ?? [404, { error: 'not_found' }];
  return { status, ok: status < 400, json: async () => data };
};
globalThis.fetch = fetchFake;

const ME = { id: 'pr-1', name: 'Romain', trophies: 400, games: 3, wins: 1 };
const init = () => P.init({ auto: false, fetch: fetchFake, now: () => srv.now });
beforeEach(() => {
  mem.clear();
  quota = Infinity;
  Object.assign(srv, { down: false, calls: [], routes: {}, now: 1_800_000_000_000 });
  put(P.CACHE_KEY, { rev: 1, at: 0, profiles: [ME], results: {} });
  put(P.ME_KEY, { id: 'pr-1', name: 'Romain' });
  init();
});
const claims = () => srv.calls.filter((c) => c.path.endsWith('/claim'));

/* ---------- Clé ---------- */

test('une clé par appareil : 64 caractères hexadécimaux, gardée, dans toute écriture, jamais dans une URL', async () => {
  const { 'x-dk-key': key } = P.keyHeaders();
  assert.match(key, /^[0-9a-f]{64}$/);
  init(); // réouverture
  assert.equal(P.keyHeaders()['x-dk-key'], key);
  await P.ensure(['Mahaut']);
  await P.patch('pr-1', { head: 'moine' });
  P.queueFeat('c-fight', [{ name: 'Romain' }], 'k');
  await P.flush({ force: true });
  await P.stats('pr-1');
  assert.ok(srv.calls.length >= 4);
  for (const c of srv.calls) {
    assert.equal(c.key, c.method === 'GET' ? null : key, `${c.method} ${c.path}`);
    assert.ok(!c.url.includes(key));
    assert.ok(!JSON.stringify(c.body ?? null).includes(key));
  }
});

test('stockage indisponible : la clé vit le temps de la visite', () => {
  quota = 0;
  init();
  assert.equal(P.keyHeaders()['x-dk-key'], P.keyHeaders()['x-dk-key']);
});

test('myProfileId : l’id choisi, sinon le profil qui porte ce nom, sinon rien', () => {
  assert.equal(P.myProfileId(), 'pr-1');
  put(P.ME_KEY, { id: null, name: 'romain' });
  assert.equal(P.myProfileId(), 'pr-1');
  put(P.ME_KEY, { id: null, name: 'Inconnu' });
  assert.equal(P.myProfileId(), null);
  mem.delete(P.ME_KEY);
  assert.equal(P.myProfileId(), null);
});

test('« C’est moi » garde l’id d’un profil supprimé puis recréé : le profil vivant du même nom le remplace', async () => {
  put(P.ME_KEY, { id: 'mort', name: 'romain' });
  assert.equal(P.myProfileId(), 'pr-1');
  assert.deepEqual(get(P.ME_KEY), { id: 'pr-1', name: 'Romain' }, 'réécrit une fois pour toutes');
  srv.routes['POST /api/profiles/pr-1/claim'] = () => [200, { ok: true, devices: 1 }];
  await P.meChanged();
  assert.equal(P.ownership().state, 'mine');
  // personne de ce nom, ou liste pas encore reçue : l'id reste
  put(P.ME_KEY, { id: 'mort', name: 'Inconnu' });
  assert.equal(P.myProfileId(), 'mort');
  mem.delete(P.CACHE_KEY);
  put(P.ME_KEY, { id: 'mort', name: 'Romain' });
  init();
  assert.equal(P.myProfileId(), 'mort');
  assert.equal(get(P.ME_KEY).id, 'mort');
});

/* ---------- Réclamer ---------- */

test('réclamation hors ligne, puis en ligne : une seule, sans rien demander', async () => {
  srv.routes['POST /api/profiles/pr-1/claim'] = () => [200, { ok: true, devices: 2 }];
  srv.down = true;
  await P.claimMine();
  assert.deepEqual(P.ownership(), { state: 'unknown', devices: null });
  srv.down = false;
  await P.claimMine();
  assert.deepEqual(P.ownership(), { state: 'mine', devices: 2 });
  assert.deepEqual(claims().map((c) => c.body), [{ v: 1 }]);
  await P.claimMine();
  assert.equal(claims().length, 1, 'pas à chaque synchronisation');
  init();
  assert.equal(P.ownership().state, 'mine', 'gardé d’une ouverture à l’autre');
});

test('profil d’un autre appareil : verrouillé, puis ouvert par son code ; code faux et trop d’essais se distinguent', async () => {
  srv.routes['POST /api/profiles/pr-1/claim'] = (b) => (!b.code ? [403, { error: 'claimed' }] : b.code === 'ABCDE-FGHJK' ? [200, { ok: true, devices: 2 }] : b.code === 'TROPX-TROPX' ? [429, { error: 'slow' }] : [403, { error: 'code' }]);
  await P.claimMine();
  assert.equal(P.ownership().state, 'other');
  assert.deepEqual(await P.claimProfile('pr-1', 'XXXXX-XXXXX'), { ok: false, status: 403, error: 'code' });
  assert.deepEqual(await P.claimProfile('pr-1', 'TROPX-TROPX'), { ok: false, status: 429, error: 'slow' });
  assert.equal(P.ownership().state, 'other');
  assert.equal((await P.claimProfile('pr-1', 'ABCDE-FGHJK')).ok, true);
  assert.deepEqual(P.ownership(), { state: 'mine', devices: 2 });
});

test('serveur d’avant (pas de réclamation) : on n’insiste pas, rien n’est verrouillé', async () => {
  await P.claimMine();
  await P.claimMine();
  assert.equal(claims().length, 1);
  assert.equal(P.ownership().state, 'unknown');
  srv.now += 11 * 60_000;
  await P.claimMine();
  assert.equal(claims().length, 2);
});

test('clé refusée à une modification (appareil déconnecté ailleurs) : le profil passe verrouillé ; hors ligne : status 0', async () => {
  srv.routes['PATCH /api/profiles/pr-1'] = () => [403, { error: 'key' }];
  const r = await P.patch('pr-1', { name: 'X' });
  assert.deepEqual([r.ok, r.status, r.error], [false, 403, 'key']);
  assert.equal(P.ownership().state, 'other');
  srv.down = true;
  assert.equal((await P.patch('pr-1', { name: 'X' })).status, 0);
});

/* ---------- Supprimer, annuler ---------- */

test('suppression réversible 30 jours', async () => {
  srv.routes['DELETE /api/profiles/pr-1'] = () => [200, { deleted: 'pr-1' }];
  srv.routes['POST /api/profiles/pr-1/restore'] = () => [200, { profile: ME }];
  assert.equal((await P.remove('pr-1')).ok, true);
  assert.equal(P.get('pr-1'), null);
  assert.deepEqual(P.deletedProfiles().map((x) => [x.id, x.name]), [['pr-1', 'Romain']]);
  assert.equal((await P.restore('pr-1')).ok, true);
  assert.equal(P.get('pr-1').name, 'Romain');
  assert.deepEqual(P.deletedProfiles(), []);

  await P.remove('pr-1');
  srv.routes['POST /api/profiles/pr-1/restore'] = () => [409, { error: 'name_taken' }];
  assert.equal((await P.restore('pr-1')).status, 409);
  assert.equal(P.deletedProfiles().length, 1, 'nom repris : on pourra réessayer');
  srv.now += 31 * 24 * 3600_000;
  assert.deepEqual(P.deletedProfiles(), []);
});

test('suppression refusée : le profil reste', async () => {
  srv.routes['DELETE /api/profiles/pr-1'] = () => [403, { error: 'key' }];
  assert.deepEqual(await P.remove('pr-1'), { ok: false, status: 403, error: 'key' });
  assert.equal(P.get('pr-1').name, 'Romain');
  assert.deepEqual(P.deletedProfiles(), []);
});

/* ---------- File d'envoi ---------- */

test('429, 401, 403 : l’envoi reste, les autres passent, et il repart plus tard', async () => {
  for (const status of [429, 401, 403]) {
    mem.delete(P.OUTBOX_KEY);
    init();
    srv.calls = [];
    srv.routes['POST /api/feats'] = () => [status, { error: 'x' }];
    srv.routes['POST /api/profiles'] = () => [200, { rev: 1, profiles: [] }];
    P.queueFeat('c-fight', [{ name: 'Romain' }], `a${status}`);
    P.queueFeat('c-boss', [{ name: 'Romain' }], `b${status}`);
    await P.ensure(['Mahaut']);
    await P.flush({ force: true });
    assert.equal(P.pending(), 2, `${status} : gardés`);
    assert.ok(srv.calls.some((c) => c.path === '/api/profiles'), 'les autres envois passent');
    const n = srv.calls.filter((c) => c.path === '/api/feats').length;
    await P.flush({ force: true });
    assert.equal(srv.calls.filter((c) => c.path === '/api/feats').length, n, 'pas de nouvel essai tout de suite');
    srv.now += 16 * 60_000;
    srv.routes['POST /api/feats'] = () => [200, { rev: 1, profiles: [] }];
    await P.flush();
    assert.equal(P.pending(), 0);
  }
});

/* ---------- Campagnes ---------- */

const camp = (name = 'Romain') => CAMP.newCampaign({ names: [name], pids: ['pr-1'], guests: [false], virtual: true });
const keep = (g, at) => {
  CSTORE.save(g);
  const all = get('dk-campaigns');
  all.find((x) => x.id === g.campaign.id).savedAt = at;
  put('dk-campaigns', all);
};

test('campagne refusée (403) : gardée ici, jamais remplacée par celle du serveur, renvoyée une fois le profil réclamé', async () => {
  const g = camp();
  const id = g.campaign.id;
  keep(g, 1000);
  put('des-de-taverne.camp-envois.v1', [id]);
  srv.routes[`PUT /api/campaigns/${id}`] = () => [403, { error: 'key' }];
  await CLOUD.push();
  assert.deepEqual(get('des-de-taverne.camp-envois.v1'), [id], 'toujours à envoyer');
  assert.ok(srv.calls.at(-1).key, 'la clé accompagne l’envoi');
  await CLOUD.push();
  assert.equal(srv.calls.length, 1, 'pas en boucle');

  const other = structuredClone(g);
  other.campaign.gold = 999;
  srv.routes['GET /api/campaigns'] = () => [200, { campaigns: [{ id, savedAt: 9e12 }] }];
  srv.routes[`GET /api/campaigns/${id}`] = () => [200, { savedAt: 9e12, game: other }];
  assert.equal(await CLOUD.pull(['pr-1']), 0);
  assert.notEqual(CSTORE.get(id).campaign.gold, 999);

  srv.routes[`PUT /api/campaigns/${id}`] = () => [200, { ok: true }];
  CLOUD.release();
  await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(get('des-de-taverne.camp-envois.v1'), []);
});

test('plus de place sur le serveur (409 campaign_limit) : gardée en attente, dit une seule fois', async () => {
  let said = 0;
  CLOUD.init({ onFull: () => said++ });
  const [a, b] = [camp('A'), camp('B')];
  const route = (g) => `PUT /api/campaigns/${g.campaign.id}`;
  const again = async () => (mem.delete('des-de-taverne.camp-refusees.v1'), CLOUD.push()); // délai passé
  for (const g of [a, b]) {
    keep(g, 1000);
    srv.routes[route(g)] = () => [409, { error: 'campaign_limit' }];
  }
  put('des-de-taverne.camp-envois.v1', [a.campaign.id, b.campaign.id]);
  await CLOUD.push();
  await again();
  assert.deepEqual(get('des-de-taverne.camp-envois.v1'), [a.campaign.id, b.campaign.id], 'toujours à envoyer');
  assert.equal(said, 1);
  const n = srv.calls.length;
  await CLOUD.push();
  assert.equal(srv.calls.length, n, 'pas en boucle');
  for (const g of [a, b]) srv.routes[route(g)] = () => [200, { ok: true }];
  await again();
  assert.deepEqual(get('des-de-taverne.camp-envois.v1'), []);
  // un autre 409 reste définitif, comme avant
  put('des-de-taverne.camp-envois.v1', [a.campaign.id]);
  srv.routes[route(a)] = () => [409, { error: 'autre' }];
  await again();
  assert.deepEqual(get('des-de-taverne.camp-envois.v1'), []);
  assert.equal(said, 1);
});

test('campagnes en cours d’ici jamais évincées par des campagnes reçues', async () => {
  const mine = Array.from({ length: 7 }, (_, i) => {
    const g = camp(`J${i}`);
    keep(g, 1000 + i); // plus anciennes que toutes celles qui arrivent
    return g.campaign.id;
  });
  const theirs = Array.from({ length: 5 }, () => camp('Autre'));
  srv.routes['GET /api/campaigns'] = () => [200, { campaigns: theirs.map((g, i) => ({ id: g.campaign.id, savedAt: 5000 + i })) }];
  theirs.forEach((g, i) => (srv.routes[`GET /api/campaigns/${g.campaign.id}`] = () => [200, { savedAt: 5000 + i, game: g }]));
  await CLOUD.pull(['pr-1']);
  const ids = CSTORE.list().map((x) => x.id);
  assert.equal(ids.length, 8);
  for (const id of mine) assert.ok(ids.includes(id));
  assert.ok(ids.includes(theirs[4].campaign.id), 'la plus récente des reçues a pris la place libre');
  // une huitième d'ici : c'est la reçue qui cède
  const g = camp('J8');
  CSTORE.save(g);
  const after = CSTORE.list().map((x) => x.id);
  assert.deepEqual([...after].sort(), [...mine, g.campaign.id].sort());
});

test('campagne piégée ou illisible venue du serveur : elle n’entre pas', async () => {
  const g = camp();
  const id = g.campaign.id;
  const bads = [{ v: 1, campaign: { id } }, { ...structuredClone(g), campaign: { ...structuredClone(g.campaign), gold: '<img src=x onerror=alert(1)>' } }];
  for (const bad of bads) {
    srv.routes['GET /api/campaigns'] = () => [200, { campaigns: [{ id, savedAt: 5000 }] }];
    srv.routes[`GET /api/campaigns/${id}`] = () => [200, { savedAt: 5000, game: bad }];
    assert.equal(await CLOUD.pull(['pr-1']), 0);
    assert.equal(CSTORE.list().length, 0);
  }
  // déjà sur l'appareil : ni montrée ni reprise, mais pas effacée
  put('dk-campaigns', [{ id, savedAt: 1, sum: { id, levels: ['<b>'] }, game: bads[0] }]);
  assert.equal(CSTORE.list().length, 0);
  assert.equal(CSTORE.get(id), null);
  CSTORE.save(camp('Autre'));
  assert.equal(get('dk-campaigns').length, 2);
});

/* ---------- Partie gardée ---------- */

const GAME = 'des-de-taverne.partie.v1';
const ASIDE = 'des-de-taverne.partie-ecartee.v1';
const game = () => G.newGame({ names: ['Romain', 'Mathurin'], starter: 0, target: 2000, virtual: true });

test('état piégé au démarrage : mis de côté tel quel, l’app repart de zéro', () => {
  for (const bad of [{ v: 1 }, { ...game(), players: null }, { ...game(), round: '<img src=x>' }]) {
    const raw = JSON.stringify({ game: bad, history: [] });
    mem.set(GAME, raw);
    assert.equal(S.loadGame(), null);
    assert.equal(mem.has(GAME), false);
    assert.equal(mem.get(ASIDE), raw);
    assert.equal(S.loadGame(), null);
    assert.equal(mem.get(ASIDE), raw, 'un second démarrage ne l’efface pas');
  }
  const g = game();
  const older = { ...g, round: 2 };
  mem.set(GAME, JSON.stringify({ game: g, history: [g, { v: 1 }, older] }));
  assert.deepEqual(S.loadGame().history, JSON.parse(JSON.stringify([older])), 'annulations : jusqu’au premier état illisible');
});

test('50 annulations gardées ; stockage plein : un historique court, puis la partie seule, puis l’échec est dit', () => {
  const g = game();
  const history = Array.from({ length: 300 }, () => g);
  assert.equal(S.saveGame(g, history), true);
  assert.equal(get(GAME).history.length, 50);
  const one = JSON.stringify({ game: g, history: [] }).length;
  quota = one * 8;
  assert.equal(S.saveGame(g, history), true);
  assert.equal(get(GAME).history.length, 5);
  quota = one;
  assert.equal(S.saveGame(g, history), true);
  assert.equal(get(GAME).history.length, 0);
  quota = one - 1;
  assert.equal(S.saveGame(g, history), false);
  assert.equal(S.saveGame(null, []), true);
  assert.equal(mem.has(GAME), false);
});

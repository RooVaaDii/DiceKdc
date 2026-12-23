// Page En ligne (js/ui/online.js) avec les vrais js/core.js et js/profiles.js, contre le vrai serveur (banc
// tests/server-env.js) : refus « clé » (profil d'un autre appareil) puis profil relié, réclamation lente, revanche.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer, worker, key } from './server-env.js';

const s = makeServer({ now: Date.now() });
const mem = new Map();
const nothing = { toggle() {}, add() {}, remove() {} };
Object.assign(globalThis, {
  localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) },
  location: { search: '', hostname: 'test', host: 'test', protocol: 'https:', href: 'https://test/', origin: 'https://test' },
  addEventListener() {},
  removeEventListener() {},
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  document: {
    addEventListener() {},
    removeEventListener() {},
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    visibilityState: 'visible',
    documentElement: { classList: nothing, dataset: {}, style: {} },
    body: { insertAdjacentHTML() {}, dataset: {}, classList: nothing },
  },
});
let slow = 0; // latence du réseau (ms)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
globalThis.fetch = async (u, o = {}) => {
  await wait(slow);
  return worker.fetch(new Request(new URL(u, 'https://test/'), o), s.env);
};
const lobby = s.env.LOBBY.get('global');
globalThis.WebSocket = class {
  readyState = 0;
  constructor() {
    worker.fetch(new Request('https://test/api/lobby', { headers: { upgrade: 'websocket' } }), s.env).then((r) => {
      this.srv = r.webSocket;
      this.readyState = 1;
      this.onopen?.();
    });
  }
  async send(d) {
    const n = this.srv.sent.length;
    await lobby.webSocketMessage(this.srv, d);
    for (const m of this.srv.sent.slice(n)) this.onmessage?.({ data: JSON.stringify(m) });
  }
  close() {
    this.readyState = 3;
  }
};
// minuteries de l'app (synchronisation, pouls) : elles ne doivent pas retenir le processus
const every = globalThis.setInterval;
globalThis.setInterval = (...a) => {
  const t = every(...a);
  t.unref?.();
  return t;
};

const C = await import('../js/core.js');
const page = await import('../js/ui/online.js');
// la bannière demande un vrai navigateur : la fiche du profil est laissée vide
const core = { ...C.core, online: C.online, render() {}, closePane() {}, getGame: () => null, profiles: { ...C.profiles, get: () => null, byName: () => null, list: () => [], stats: async () => null } };
const acts = () => [...page.render(core).matchAll(/data-act="([^"]+)"/g)].map((x) => x[1]);
const until = async (what, ok) => {
  for (let i = 0; i < 150; i++) {
    if (ok()) return;
    await wait(20);
  }
  assert.fail(`jamais : ${what}`);
};
const { online, profiles } = C;

/** Profil neuf déjà lié à un autre appareil (clé 1), choisi sur celui-ci ; old : d'avant les clés, réclamable sans code. */
async function taken(name, { old = false } = {}) {
  const [p] = (await s.req('POST', '/api/profiles', { names: [name] })).data.profiles;
  if (old) s.profiles().sql.exec(`UPDATE profiles SET created_at = 0 WHERE id = ?`, p.id);
  await s.req('POST', `/api/profiles/${p.id}/claim`, { v: 1 }, key(1));
  const { code } = (await s.req('POST', `/api/profiles/${p.id}/code`, { v: 1 }, key(1))).data;
  mem.set('des-de-taverne.moi.v1', JSON.stringify({ id: p.id, name }));
  return { id: p.id, code };
}

test('refus « clé » : « Réessayer » est là, et le profil relié rend « Chercher un adversaire »', async () => {
  const { id, code } = await taken('Ana');
  await C.loadProfiles(() => {});
  page.open(core);
  page.actions['online-search'](null, core);
  await until('refus', () => online.phase === 'error');
  assert.equal(online.error, 'key');
  assert.equal(profiles.ownership().state, 'other');
  assert.ok(acts().includes('online-me-tab'), 'Ouvrir Moi');
  assert.ok(acts().includes('online-search'), 'Réessayer');
  assert.match(page.render(core), /Ce profil est à un autre appareil/);

  assert.equal((await profiles.claimProfile(id, code)).ok, true);
  assert.equal(online.phase, 'idle', 'l’erreur est levée toute seule');
  assert.ok(!acts().includes('online-me-tab'));
  assert.match(page.render(core), /Chercher un adversaire/);
  page.actions['online-search'](null, core);
  await until('en file', () => online.phase === 'searching' && online.count);
  online.cancel();
});

test('détaché depuis un autre appareil, app ouverte : le refus rend le champ du code dans Moi', async () => {
  const { id, code } = await taken('Zoé');
  await C.loadProfiles(() => {});
  assert.equal((await profiles.claimProfile(id, code)).ok, true);
  await s.req('POST', `/api/profiles/${id}/devices`, { v: 1, keep: 'me' }, key(1));
  assert.equal(profiles.ownership().state, 'mine', 'rien ne le dit encore ici');
  page.actions['online-search'](null, core);
  await until('refus', () => online.phase === 'error');
  await until('profil d’un autre appareil', () => profiles.ownership().state === 'other');
  const again = (await s.req('POST', `/api/profiles/${id}/code`, { v: 1 }, key(1))).data.code;
  assert.equal((await profiles.claimProfile(id, again)).ok, true);
  assert.equal(online.phase, 'idle');
});

test('« Chercher » touché pendant la réclamation (réseau lent) : pas de faux refus', async () => {
  await taken('Bert', { old: true });
  slow = 150;
  const errors = [];
  try {
    await C.loadProfiles(() => {});
    assert.notEqual(profiles.ownership().state, 'mine');
    online.count = null;
    page.actions['online-search'](null, core);
    assert.equal(online.phase, 'searching');
    await until('en file', () => (online.phase === 'error' && errors.push(online.error), online.count));
    assert.deepEqual(errors, []);
    assert.equal(profiles.ownership().state, 'mine');
  } finally {
    slow = 0;
    online.cancel();
  }
});

test('revanche : bouton inactif tant que la note n’est pas enregistrée', () => {
  const over = (deltas) => ({ reason: 'score', winner: 0, deltas, rematchUntil: Date.now() + 60_000 });
  const o = { phase: 'over', seat: 0, connected: true, rematchBy: new Set(), foe: { name: 'Mathurin' }, players: [{ name: 'Ana', trophies: 300 }, { name: 'Mathurin', trophies: 300 }] };
  const html = (deltas) => page.overHtml(null, { ...core, online: { ...o, over: over(deltas) } });
  assert.match(html(null), /ol-rematch" type="button" disabled>/);
  assert.match(html([14, -14]), /data-act="online-rematch"/);
});

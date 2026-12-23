// Campagnes du serveur (js/campaign/cloud.js, pull) : une copie d'ici devenue illisible ne barre pas la bonne.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, String(v)), removeItem: (k) => void mem.delete(k) };
globalThis.location ??= { search: '', pathname: '/' };
const CLOUD = await import('../js/campaign/cloud.js');
const CSTORE = await import('../js/campaign/store.js');
const C = await import('../js/campaign/engine.js');

test('copie d’ici injouable et plus récente : celle du serveur la remplace ; jouable, elle reste', async () => {
  let g = C.newCampaign({ names: ['Romain'], pids: ['p1'] });
  g = C.toMap(C.depart(C.chooseClass(g, 0, 'mage')));
  const { id } = g.campaign;
  const good = structuredClone(g);
  good.campaign.gold = 12;
  globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => (url.includes('pids=') ? { campaigns: [{ id, savedAt: 1000 }] } : { savedAt: 1000, game: good }) });

  CSTORE.save(g); // datée de maintenant, donc plus récente
  assert.equal(await CLOUD.pull(['p1']), 0);
  assert.equal(CSTORE.get(id).campaign.gold, g.campaign.gold);

  // une ancienne version a passé la halte sans la connaître : carte au bout de la route, aucun lieu
  const bad = structuredClone(g);
  bad.campaign.step = 99;
  CSTORE.save(bad);
  assert.equal(CSTORE.get(id), null);
  assert.equal(await CLOUD.pull(['p1']), 1);
  assert.equal(CSTORE.get(id).campaign.gold, 12);
});

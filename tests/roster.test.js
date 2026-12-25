// Habitués de l'appareil (js/store.js) : un joueur renommé garde une seule ligne.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const map = new Map();
globalThis.localStorage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
const S = await import('../js/store.js');
const PROFS = [{ id: 'k', name: 'Kirus' }, { id: 's', name: 'Sylvain' }];
const profiles = { get: (id) => PROFS.find((p) => p.id === id) ?? null, byName: (n) => PROFS.find((p) => p.name.toLowerCase() === n.toLowerCase()) ?? null };
const put = (roster, past) => {
  map.set('des-de-taverne.joueurs.v1', JSON.stringify(roster));
  map.set('des-de-taverne.historique.v1', JSON.stringify(past));
};
const game = (id, players, deltas) => ({ id, players, winners: [0], ...(deltas ? { deltas } : {}) });
beforeEach(() => map.clear());

test('renommé : l’ancien nom prend le nouveau, sans doublon', () => {
  put(['Romain', 'Sylvain', 'Kirus'], [game('g', [{ name: 'Romain', pid: 'k' }])]);
  assert.deepEqual([...S.syncRoster(profiles)], [['Romain', 'Kirus']]);
  assert.deepEqual(S.loadRoster(), ['Kirus', 'Sylvain']);
  assert.equal(S.syncRoster(profiles).size, 0, 'rien à refaire');
});

test('renommé : profil retrouvé par les écarts de trophées quand la partie n’a pas de pid', () => {
  put(['Romain'], [game('g', [{ name: 'Romain' }], [{ pid: 'k', name: 'Romain', delta: 5 }])]);
  S.syncRoster(profiles);
  assert.deepEqual(S.loadRoster(), ['Kirus']);
});

test('un invité, un inconnu ou un nouveau joueur au même nom n’est pas confondu', () => {
  put(['Romain', 'Zoé'], [game('g2', [{ name: 'Romain', guest: true }]), game('g1', [{ name: 'Romain', pid: 'k' }])]);
  assert.equal(S.syncRoster(profiles).size, 0);
  put(['Romain'], [game('g', [{ name: 'Romain', pid: 'supprimé' }])]);
  assert.equal(S.syncRoster(profiles).size, 0);
  assert.deepEqual(S.loadRoster(), ['Romain']);
});

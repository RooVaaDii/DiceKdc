// L'Ossuaire : l'entrée d'un biome (js/ui/ossuaire/entry.js), état « entrée vue ». Elle est due au début de chaque
// biome (phase 'map', aucune salle encore), une fois : validée, elle ne revient pas, même après un rechargement ;
// un nouveau biome (Passeur) ou une nouvelle descente la redemandent. Stockage abîmé ou absent : jamais d'exception.

import test from 'node:test';
import assert from 'node:assert/strict';

const KEY = 'des-de-taverne.ossuaire.entry.v1';

function memStore() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    _m: m,
  };
}
const setGlobal = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

const store = memStore();
setGlobal('localStorage', store);

let n = 0;
/** Instance neuve du module : son repli en mémoire repart de zéro (comme un rechargement de la page). */
const fresh = () => import(`../js/ui/ossuaire/entry.js?i=${++n}`);

/** Run minimale : ce que lit l'écran d'entrée. */
const runAt = (o = {}) => ({ seed: 1234, biomeIndex: 0, map: { biome: 'catacombes', nodes: [] }, phase: 'map', currentNodeId: null, ...o });

test('entrée due au début du biome, plus après « Descendre », ni après un rechargement', async () => {
  store.clear();
  const E = await fresh();
  const run = runAt();
  assert.equal(E.STORE_KEY, KEY);
  assert.equal(E.pending(run), true);
  E.markSeen(run);
  assert.equal(E.pending(run), false);
  assert.equal(store.getItem(KEY), E.entryKey(run));
  const again = await fresh();
  assert.equal(again.pending(runAt()), false, 'rechargement : la carte, pas l’entrée');
});

test('entrée non validée : elle revient après un rechargement', async () => {
  store.clear();
  await fresh();
  const E = await fresh();
  assert.equal(E.pending(runAt()), true);
});

test('nouveau biome (Passeur) ou nouvelle descente : l’entrée est redemandée', async () => {
  store.clear();
  const E = await fresh();
  E.markSeen(runAt());
  assert.equal(E.pending(runAt({ biomeIndex: 1, map: { biome: 'egouts', nodes: [] } })), true);
  assert.equal(E.pending(runAt({ seed: 99 })), true);
  E.markSeen(runAt({ biomeIndex: 1, map: { biome: 'egouts', nodes: [] } }));
  assert.equal(E.pending(runAt({ biomeIndex: 1, map: { biome: 'egouts', nodes: [] } })), false);
});

test('hors du début d’un biome, jamais d’entrée', async () => {
  store.clear();
  const E = await fresh();
  assert.equal(E.pending(runAt({ currentNodeId: 'n-0-1' })), false, 'une salle déjà entrée');
  for (const phase of ['combat', 'reward', 'passeur', 'event', 'victory', 'defeat']) assert.equal(E.pending(runAt({ phase })), false, phase);
  assert.equal(E.pending(null), false);
  assert.equal(E.pending({ phase: 'map', currentNodeId: null }), false, 'run sans carte');
});

test('reset : l’entrée redevient due', async () => {
  store.clear();
  const E = await fresh();
  E.markSeen(runAt());
  E.reset();
  assert.equal(store.getItem(KEY), null);
  assert.equal(E.pending(runAt()), true);
});

test('stockage qui refuse : repli en mémoire, aucune exception', async () => {
  const broken = {
    getItem: () => {
      throw new Error('refusé');
    },
    setItem: () => {
      throw new Error('plein');
    },
    removeItem: () => {
      throw new Error('refusé');
    },
  };
  setGlobal('localStorage', broken);
  try {
    const E = await fresh();
    const run = runAt();
    assert.equal(E.pending(run), true);
    assert.doesNotThrow(() => E.markSeen(run));
    assert.equal(E.pending(run), false, 'retenu en mémoire');
    assert.doesNotThrow(() => E.reset());
    assert.equal(E.pending(run), true);
  } finally {
    setGlobal('localStorage', store);
  }
});

test('l’écran : décor, nom, palier, devise, gardien en autocollant, « Descendre » ; le geste valide l’entrée', async () => {
  store.clear();
  const E = await fresh();
  const S = await import('../js/ui/ossuaire/session.js');
  const run = runAt({ map: { biome: 'forteresse', nodes: [{ id: 'b', kind: 'boss', enemyId: 'reine_sel' }] }, biomeIndex: 2 });
  S.state().run = run;
  const core = {
    esc: (x) => String(x ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`),
    renders: 0,
    render() {
      this.renders++;
    },
    closeModal() {},
  };
  const html = E.render({ core, s: S.state() });
  assert.match(html, /data-oss-screen="entry"/);
  assert.match(html, /Forteresse de Sel/);
  assert.match(html, /Palier 3/);
  assert.match(html, /img\/ossuaire\/biomes\/forteresse\.webp/);
  assert.match(html, /oss-pt[^"]*is-sticker/, 'le gardien en autocollant');
  assert.match(html, /img\/ossuaire\/monstres\/reine_sel\.webp/);
  assert.match(html, /data-act="oss-entry-go"/);
  assert.doesNotMatch(html, /undefined|NaN|\[object/);
  assert.equal(E.pending(run), true);
  E.actions['oss-entry-go'](null, core);
  assert.equal(E.pending(run), false);
  assert.equal(core.renders, 1);
  S.state().run = null;
});

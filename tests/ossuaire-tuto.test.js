// L'Ossuaire : tutos (js/ui/ossuaire/tuto.js). Stockage (clé, forme, repli mémoire, données abîmées), tutos coupés,
// remise à zéro, maybe() une seule fois, show() pour revoir, coupure en mode test sauf ?tuto=1, feuilletage et
// boutons, chiffres du moteur dans les textes.

import test from 'node:test';
import assert from 'node:assert/strict';

const KEY = 'des-de-taverne.ossuaire.tuto.v1';

/** localStorage de test (Node peut en exposer un : on le remplace). */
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
setGlobal('location', { search: '' });

let n = 0;
/** Instance neuve du module (son état en mémoire repart de zéro). */
const fresh = () => import(`../js/ui/ossuaire/tuto.js?i=${++n}`);

/** core factice : retient la feuille ouverte. */
function fakeCore({ modal = false } = {}) {
  const core = {
    html: null,
    cls: null,
    opened: 0,
    closed: 0,
    toasts: [],
    modal,
    openModal(html, cls) {
      core.html = html;
      core.cls = cls;
      core.opened++;
      core.modal = true;
    },
    closeModal() {
      core.closed++;
      core.modal = false;
    },
    modalOpen: () => core.modal,
    toast: (msg, opts) => core.toasts.push([msg, opts]),
    ico: (name) => `<svg class="icon" data-i="${name}"></svg>`,
  };
  return core;
}

const SCREEN_KEYS = ['home', 'prerun', 'map', 'reward', 'shop', 'forge', 'event', 'treasure', 'cursed', 'sanctuary', 'gamble', 'passeur', 'chapel', 'codex', 'end'];
const COMBAT_KEYS = ['combat', 'farkle', 'hot', 'poison', 'elite', 'boss', 'phase2', 'rune', 'curse'];

test('KEYS : toutes les clés du contrat, un titre et au moins une carte chacune', async () => {
  const T = await fresh();
  const keys = T.KEYS.map((k) => k.key);
  for (const k of [...SCREEN_KEYS, ...COMBAT_KEYS]) assert.ok(keys.includes(k), `clé manquante : ${k}`);
  assert.equal(new Set(keys).size, keys.length, 'clés en double');
  for (const k of T.KEYS) {
    assert.ok(k.title && typeof k.title === 'string', `titre de ${k.key}`);
    assert.ok(T.cardCount(k.key) >= 1, `cartes de ${k.key}`);
  }
  assert.ok(T.cardCount('combat') >= 5, 'la série du premier combat');
});

test('maybe : une seule fois par clé, et le stockage le retient', async () => {
  store.clear();
  const T = await fresh();
  const core = fakeCore();
  assert.equal(T.isSeen('map'), false);
  assert.equal(T.maybe(core, 'map'), true);
  assert.equal(core.opened, 1);
  assert.match(core.cls, /\boss-tuto-sheet\b/);
  core.modal = false;
  assert.equal(T.maybe(core, 'map'), false, 'deuxième passage');
  assert.equal(core.opened, 1);
  const saved = JSON.parse(store.getItem(KEY));
  assert.deepEqual(saved, { off: false, seen: { map: true } });

  // une autre instance (rechargement de page) relit le stockage
  const T2 = await fresh();
  assert.equal(T2.isSeen('map'), true);
  assert.equal(T2.maybe(fakeCore(), 'map'), false);
  assert.equal(T2.maybe(fakeCore(), 'shop'), true);
});

test('maybe : rien n’est marqué quand une feuille est déjà ouverte, ni pour une clé inconnue', async () => {
  store.clear();
  const T = await fresh();
  const busy = fakeCore({ modal: true });
  assert.equal(T.maybe(busy, 'forge'), false);
  assert.equal(busy.opened, 0);
  assert.equal(T.isSeen('forge'), false);
  assert.equal(T.maybe(fakeCore(), 'forge'), true, 'au moment calme suivant');
  assert.equal(T.maybe(fakeCore(), 'pas-une-cle'), false);
  assert.equal(T.show(fakeCore(), 'pas-une-cle'), false);
});

test('coupés : maybe ne montre plus rien, show montre quand même ; reset rallume et oublie', async () => {
  store.clear();
  const T = await fresh();
  T.setOff(true);
  assert.equal(T.isOff(), true);
  assert.equal(JSON.parse(store.getItem(KEY)).off, true);
  const core = fakeCore();
  assert.equal(T.maybe(core, 'poison'), false);
  assert.equal(T.isSeen('poison'), false, 'pas marqué vu quand coupé');
  assert.equal(T.show(core, 'poison'), true, 'revoir reste possible');
  assert.equal(core.opened, 1);
  assert.equal(T.isSeen('poison'), true);

  T.reset();
  assert.equal(T.isOff(), false);
  assert.equal(T.isSeen('poison'), false);
  assert.deepEqual(JSON.parse(store.getItem(KEY)), { off: false, seen: {} });
  assert.equal(T.maybe(fakeCore(), 'poison'), true);

  T.setOff(false);
  assert.equal(T.isOff(), false);
});

test('mode test : coupés d’office, sauf ?tuto=1', async () => {
  store.clear();
  const T = await fresh();
  try {
    setGlobal('location', { search: '?test=1' });
    assert.equal(T.isOff(), true);
    assert.equal(T.maybe(fakeCore(), 'home'), false);
    assert.equal(T.isSeen('home'), false);
    setGlobal('location', { search: '?test=1&tuto=1' });
    assert.equal(T.isOff(), false);
    assert.equal(T.maybe(fakeCore(), 'home'), true);
  } finally {
    setGlobal('location', { search: '' });
  }
});

test('stockage absent ou abîmé : repli en mémoire, sans erreur', async () => {
  // données abîmées
  store.setItem(KEY, '{pas du json');
  let T = await fresh();
  assert.equal(T.isOff(), false);
  assert.equal(T.maybe(fakeCore(), 'end'), true);
  // forme inattendue : on ne garde que les vrais « vu »
  store.setItem(KEY, JSON.stringify({ off: 'oui', seen: { map: 1, shop: true } }));
  T = await fresh();
  assert.equal(T.isOff(), false);
  assert.equal(T.isSeen('map'), false);
  assert.equal(T.isSeen('shop'), true);

  // localStorage qui refuse tout
  const angry = { getItem() { throw new Error('interdit'); }, setItem() { throw new Error('interdit'); } };
  setGlobal('localStorage', angry);
  try {
    T = await fresh();
    assert.equal(T.maybe(fakeCore(), 'gamble'), true);
    assert.equal(T.maybe(fakeCore(), 'gamble'), false, 'retenu en mémoire');
    T.setOff(true);
    assert.equal(T.isOff(), true);
  } finally {
    setGlobal('localStorage', store);
  }
  // pas de localStorage du tout
  setGlobal('localStorage', undefined);
  try {
    T = await fresh();
    assert.equal(T.maybe(fakeCore(), 'chapel'), true);
    assert.equal(T.maybe(fakeCore(), 'chapel'), false);
  } finally {
    setGlobal('localStorage', store);
  }
});

test('feuilletage : Suivant, Précédent, Compris ; un seul bouton principal ; Ne plus afficher', async () => {
  store.clear();
  const T = await fresh();
  const core = fakeCore();
  T.show(core, 'combat');
  const count = T.cardCount('combat');
  const primaries = (html) => (html.match(/btn-primary/g) ?? []).length;
  for (let i = 0; i < count; i++) {
    assert.match(core.html, new RegExp(`data-page="${i}"`));
    assert.equal(primaries(core.html), 1, `carte ${i + 1} : un seul principal`);
    assert.match(core.html, /data-act="oss-tuto-off"/);
    if (i < count - 1) {
      assert.match(core.html, /data-act="oss-tuto-next"[^>]*>Suivant</);
      assert.match(core.html, /data-act="oss-tuto-done"[^>]*>Passer</);
      T.actions['oss-tuto-next'](null, core);
    } else {
      assert.match(core.html, /data-act="oss-tuto-done"[^>]*>Compris</);
      assert.doesNotMatch(core.html, /Passer/);
    }
    if (i > 0) assert.match(core.html, /data-act="oss-tuto-prev"/);
  }
  T.actions['oss-tuto-prev'](null, core);
  assert.match(core.html, new RegExp(`data-page="${count - 2}"`));
  T.actions['oss-tuto-done'](null, core);
  assert.equal(core.closed, 1);

  T.show(core, 'farkle');
  T.actions['oss-tuto-off'](null, core);
  assert.equal(T.isOff(), true);
  assert.equal(core.closed, 2);
  assert.equal(core.toasts.length, 1);
  T.actions['oss-tuto-show']({ dataset: { k: 'hot' } }, core);
  assert.match(core.html, /data-tuto="hot"/);
});

test('textes : aucune valeur brute, chiffres du moteur', async () => {
  store.clear();
  const T = await fresh();
  const all = {};
  for (const { key } of T.KEYS) {
    const core = fakeCore();
    T.show(core, key);
    const pages = [core.html];
    for (let i = 1; i < T.cardCount(key); i++) {
      T.actions['oss-tuto-next'](null, core);
      pages.push(core.html);
    }
    all[key] = pages.join('\n');
    const text = all[key].replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(text, /undefined|NaN|null|\[object|\{\w+\}/, `texte de ${key}`);
    assert.doesNotMatch(text, /\b[a-z]+_[a-z_]+\b|\b[a-z]+[A-Z][a-zA-Z]+\b/, `identifiant brut dans ${key}`);
  }
  const plain = (k) => all[k].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/\u00a0/g, ' ');
  assert.match(plain('poison'), /1,5 % de ses PV max par charge/);
  assert.match(plain('poison'), /2 000 PV perd 30 PV par charge : avec 4 charges, 120, puis 90, puis 60, puis 30/);
  assert.match(plain('combat'), /600 × 2/);
  assert.match(plain('combat'), /repartent alors de zéro, et le mult de 1/);
  assert.match(plain('map'), /40 % de vos PV max/);
  assert.match(plain('sanctuary'), /30 % de vos PV max/);
  assert.match(plain('gamble'), /600 au premier biome à 7 000 au Puits/);
  assert.match(plain('reward'), /tranche de 5 or gardés \(5 au plus\)/);
  assert.match(plain('forge'), /coûte 5 or/);
});

test('leçons : une carte seule, sans la série ; une série vue les couvre, toutes vues elles font la série', async () => {
  store.clear();
  let T = await fresh();
  const core = fakeCore();
  assert.equal(T.cardCount('combat:2'), 1);
  assert.equal(T.cardCount('combat:99'), 0);
  assert.equal(T.maybe(core, 'combat:2'), true);
  assert.match(core.html, /Points × mult/);
  assert.match(core.html, /data-act="oss-tuto-done"[^>]*>Compris</);
  assert.doesNotMatch(core.html, /carte \d+ sur|oss-tuto-next/, 'ni pagination, ni « Suivant »');
  assert.equal(T.isSeen('combat:2'), true);
  assert.equal(T.isSeen('combat:1'), false);
  assert.equal(T.isSeen('combat'), false);
  for (let i = 0; i < T.cardCount('combat'); i++) T.maybe(fakeCore(), `combat:${i}`);
  assert.equal(T.isSeen('combat'), true);

  // un joueur d'avant les leçons : la série « combat » déjà vue ne revient pas carte par carte
  store.setItem(KEY, JSON.stringify({ off: false, seen: { combat: true, map: true } }));
  T = await fresh();
  assert.equal(T.isSeen('combat:4'), true);
  assert.equal(T.maybe(fakeCore(), 'map:2'), false);
  assert.equal(T.maybe(fakeCore(), 'home:0'), true);
});

test('première descente : la préparation est sautée, avec les deux héritages de base ; plus après', async () => {
  const { availableHeritages, defaultMeta, firstDescent } = await import('../js/ossuaire/core/meta.js');
  const meta = defaultMeta();
  assert.equal(availableHeritages(meta).length, 2);
  assert.ok(firstDescent(meta));
  assert.ok(!firstDescent({ ...meta, runs: 1 }));
  assert.ok(!firstDescent({ ...meta, cercleMax: 1 }));
});

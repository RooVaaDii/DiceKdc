// Ordre des joueurs de l'écran Jouer (js/core.js : moveSetupPlayer) : noms, bots et fanion se déplacent ensemble.
import { test } from 'node:test';
import assert from 'node:assert/strict';

/* core.js s'attend à un navigateur : le strict nécessaire pour l'importer sous node (rien n'est dessiné). */
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
globalThis.location ??= { search: '', hostname: 'test', href: 'http://test/', origin: 'http://test' };
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};
globalThis.document ??= {
  addEventListener() {},
  removeEventListener() {},
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  visibilityState: 'hidden',
  documentElement: { classList: { toggle() {}, add() {}, remove() {} }, dataset: {} },
  body: { dataset: {}, classList: { toggle() {}, add() {}, remove() {} } },
};
globalThis.window ??= globalThis; // écrans importés plus bas (js/ui/setup.js)
globalThis.fetch = async () => {
  throw new TypeError('hors ligne');
};
// la synchro des profils tourne en tâche de fond : elle ne doit pas retenir le processus de test
const every = globalThis.setInterval;
globalThis.setInterval = (...a) => {
  const t = every(...a);
  t.unref?.();
  return t;
};

const { getSetup, setSetup, moveSetupPlayer, core } = await import('../js/core.js');
const SETUP_KEY = 'des-de-taverne.reglages.v1';

const four = () => setSetup({ mode: 'classic', names: ['Aldric', 'Bertille', 'Gauvain', ''], bots: [null, null, null, 'ruse'], starter: 2, target: 3000 });

test('le 1er passe 3e : noms et bots suivent, le fanion reste sur Gauvain', () => {
  four();
  const s = moveSetupPlayer(0, 2);
  assert.deepEqual(s.names, ['Bertille', 'Gauvain', 'Aldric', '']);
  assert.deepEqual(s.bots, [null, null, null, 'ruse']);
  assert.equal(s.starter, 1);
  assert.equal(s.names[s.starter], 'Gauvain');
  assert.equal(s.target, 3000, 'les réglages de la partie ne bougent pas');
  assert.equal(getSetup(), s);
});

test('le bot remonte en tête : son niveau le suit', () => {
  four();
  const s = moveSetupPlayer(3, 0);
  assert.deepEqual(s.names, ['', 'Aldric', 'Bertille', 'Gauvain']);
  assert.deepEqual(s.bots, ['ruse', null, null, null]);
  assert.equal(s.names[s.starter], 'Gauvain');
});

test('le joueur qui commence peut lui-même changer de place', () => {
  four();
  const s = moveSetupPlayer(2, 0);
  assert.deepEqual(s.names, ['Gauvain', 'Aldric', 'Bertille', '']);
  assert.equal(s.starter, 0);
});

test('un cran (flèches) : échange avec le voisin', () => {
  four();
  assert.deepEqual(moveSetupPlayer(1, 2).names, ['Aldric', 'Gauvain', 'Bertille', '']);
  assert.deepEqual(moveSetupPlayer(2, 1).names, ['Aldric', 'Bertille', 'Gauvain', '']);
});

test('enregistré comme le reste du setup', () => {
  four();
  moveSetupPlayer(0, 3);
  const saved = JSON.parse(localStorage.getItem(SETUP_KEY));
  assert.deepEqual(saved.names, ['Bertille', 'Gauvain', '', 'Aldric']);
  assert.deepEqual(saved.bots, [null, null, 'ruse', null]);
  assert.equal(saved.names[saved.starter], 'Gauvain');
});

test('rien ne bouge : même place, hors liste ou index non entier', () => {
  const before = JSON.stringify(four());
  for (const [a, b] of [[1, 1], [-1, 2], [0, 4], [4, 0], [0.5, 1], [Number.NaN, 0], ['0', 1]]) {
    moveSetupPlayer(a, b);
    assert.equal(JSON.stringify(getSetup()), before, `${a} -> ${b}`);
  }
});

test('passé aux vues par l’objet core', () => {
  assert.equal(core.moveSetupPlayer, moveSetupPlayer);
});

const { botSeat, actions, render: setupPage } = await import('../js/ui/setup.js');
const add = () => actions['setup-add-bot'](null, { ...core, render() {} });
const ME = 'des-de-taverne.moi.v1';

test('ajouter un bot : il prend la première place sans nom, jamais celle du joueur de l’appareil', () => {
  assert.equal(botSeat({ names: ['', ''], bots: [null, null] }), 1, 'on ne sait pas qui joue : la première est la sienne');
  assert.equal(botSeat({ names: ['Ana', '', ''], bots: [null, null, null] }, 'Ana'), 1);
  assert.equal(botSeat({ names: ['', 'Ana', ''], bots: [null, null, null] }, 'ana'), 0, 'il est ailleurs : la première est libre');
  assert.equal(botSeat({ names: ['Ana', ''], bots: [null, 'ruse'] }, 'Ana'), -1, 'la place d’un bot n’est pas libre');
  localStorage.setItem(ME, JSON.stringify({ id: null, name: 'Ana' }));
  setSetup({ mode: 'classic', names: ['Ana', ''], bots: [null, null] });
  add();
  assert.deepEqual([getSetup().names, getSetup().bots], [['Ana', ''], [null, 'ruse']], 'pas de joueur fantôme');
  add();
  assert.deepEqual(getSetup().bots, [null, 'ruse', 'ruse'], 'plus de place sans nom : une de plus');
  localStorage.removeItem(ME);
  setSetup({ mode: 'classic', names: ['', ''], bots: [null, null] });
  add();
  assert.deepEqual(getSetup().bots, [null, 'ruse']);
});

test('table pleine : un bot prend encore une place sans nom, puis plus rien', () => {
  setSetup({ mode: 'classic', names: [...'ABCDEFGHI', ''], bots: Array(10).fill(null) });
  add();
  assert.equal(getSetup().bots[9], 'ruse');
  const full = JSON.stringify(getSetup());
  add();
  assert.equal(JSON.stringify(getSetup()), full);
});

test('« Contre un bot » : le joueur de l’appareil face à un bot, dés de l’app, rien de lancé', () => {
  localStorage.setItem(ME, JSON.stringify({ id: null, name: 'Ana' }));
  setSetup({ mode: 'classic', names: ['', 'Ana', ''], bots: [null, null, null], starter: 2, target: 3000 });
  actions['setup-vs-bot'](null, { ...core, render() {}, toast() {} });
  const s = getSetup();
  assert.deepEqual([s.names, s.bots, s.starter, s.roll, s.target], [['Ana', ''], [null, 'ruse'], 0, 'app', 3000]);
  assert.equal(core.getGame(), null);
  localStorage.removeItem(ME);
});

test('réglages : le Novice est gardé, un tempérament inconnu ne l’est pas', () => {
  assert.deepEqual(setSetup({ names: ['A', '', ''], bots: [null, 'novice', 'ogre'] }).bots, [null, 'novice', null]);
});

test('« Contre un bot » : proposé seulement s’il n’efface personne', () => {
  const page = (names, bots = names.map(() => null)) => {
    setSetup({ mode: 'classic', names, bots });
    return /data-act="setup-vs-bot"/.test(setupPage(null, core));
  };
  actions['setup-opt']({ dataset: { key: 'mode', v: 'classic' } }, { ...core, render() {} });
  assert.equal(page(['', '']), true);
  assert.equal(page(['Ana', '']), true);
  assert.equal(page(['Zoé', 'Ana', 'Bert', 'Luc', 'Mia']), false);
  assert.equal(page(['Ana', 'Bert']), false);
  assert.equal(page(['Ana', '', ''], [null, 'ruse', 'hardi']), false, 'deux bots préparés');
  assert.equal(page(['Ana', ''], [null, 'ruse']), false, 'déjà face à un bot');
  localStorage.setItem(ME, JSON.stringify({ id: null, name: 'Ana' }));
  assert.equal(page(['ana', '']), true);
  assert.equal(page(['Zoé', '']), false, 'Zoé serait remplacée par Ana');
  localStorage.removeItem(ME);
});

// Écrans de partie rendus sans navigateur : fenêtre du « Fion » en duel, ligne « Pas de dés ? », fin de partie,
// et aucun HTML venu d'un état de partie (table, sauvegarde).
import test from 'node:test';
import assert from 'node:assert/strict';

/* comme tests/setup-order.test.js : le strict nécessaire d'un navigateur (rien n'est dessiné) */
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
globalThis.window ??= globalThis;
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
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

const G = await import('../js/game.js');
const core = await import('../js/core.js');
const gameView = await import('../js/ui/game.js');
const overView = await import('../js/ui/over.js');
const draftView = await import('../js/ui/draft.js');

const button = (html, id) => html.match(new RegExp(`<button id="${id}"[^>]*>`))?.[0] ?? '';
const open = (html, id) => button(html, id) !== '' && !/ disabled/.test(button(html, id));

/** Duel, 3 dés lancés : vu de la place `seat`, fenêtre ouverte de `from` à `to` ms autour de maintenant. */
function duel(seat, win, { faces = [1, 4, 4], pick = false, last = null } = {}) {
  let g = G.newGame({ names: ['Ana', 'Bert'], virtual: true });
  g = { ...g, id: 'duel', seed: 1, turn: { ...g.turn, points: 300, diceLeft: 3, rolls: 1, aside: [{ dice: [3, 3, 3], pts: 300, colors: [3, 4, 5] }], roll: faces.map((v, c) => ({ c, v })) } };
  if (pick) g = G.toggleRolled(g, 0);
  const now = Date.now();
  g = { ...g, last: last ?? g.last, online: { match: 'm', seat, ...(win ? { fion: { openAt: now + win[0], closeAt: now + win[1] } } : {}) } };
  return gameView.render(g, { ...core, isLocalTurn: () => seat === g.current, online: { active: true, canFion: () => true } });
}

test('duel : le bouton Fion suit la fenêtre du serveur, chez les deux, paire ou non, un dé choisi ou non', () => {
  const shown = (...a) => /data-act="game-fion"/.test(duel(...a));
  for (const seat of [0, 1])
    for (const faces of [[1, 4, 4], [1, 4, 2]])
      for (const pick of [false, true]) {
        assert.equal(shown(seat, [2000, 4000], { faces, pick }), false, 'avant');
        assert.equal(shown(seat, [-500, 1500], { faces, pick }), true, 'pendant');
        assert.equal(shown(seat, [-3000, -1000], { faces, pick }), false, 'après');
        assert.equal(shown(seat, null, { faces, pick }), false, 'pas de fenêtre');
      }
});

test('duel : jusqu’à la fermeture, le lanceur choisit ses dés mais ses boutons attendent', () => {
  for (const win of [[2000, 4000], [-500, 1500]]) {
    const html = duel(0, win, { pick: true });
    assert.equal(open(html, 'btn-roll'), false);
    assert.equal(open(html, 'btn-bank'), false);
    assert.match(html, /après le Fion/);
    assert.match(html, /<button[^>]*data-act="game-toggle"(?![^>]* disabled)/);
  }
  const html = duel(0, [-3000, -1000], { pick: true });
  assert.equal(open(html, 'btn-roll'), true);
  assert.equal(open(html, 'btn-bank'), true);
});

test('duel : touché à tort, le bouton ne revient pas sur ce lancer', () => {
  const wrong = { type: 'fion', wrong: true, by: 1 };
  assert.doesNotMatch(duel(1, [-500, 1500], { faces: [1, 4, 2], last: wrong }), /game-fion/);
  assert.doesNotMatch(duel(1, [-400, 1600], { faces: [1, 4, 2], pick: true }), /game-fion/, 'l’annonce est effacée, le bouton reste retiré');
});

test('vrais dés : « Pas de dés ? » seulement tant que rien n’est joué', () => {
  const g = G.newGame({ names: ['Ana', 'Bert'] });
  const view = { ...core, isLocalTurn: () => true };
  assert.match(gameView.render(g, view), /game-app-dice/);
  assert.doesNotMatch(gameView.render(G.addDie(g, 1), view), /game-app-dice/);
  assert.doesNotMatch(gameView.render(G.useAppDice(g), view), /game-app-dice/);
  assert.doesNotMatch(gameView.render(g, { ...core, isLocalTurn: () => false }), /game-app-dice/);
});

test('fin de partie : « rien ne marque », et la revanche dit qui commence', () => {
  const g = G.newGame({ names: ['Ana', 'Bert'], starter: 0 });
  const over = { ...g, phase: 'over', winners: [1], players: g.players.map((p, i) => ({ ...p, score: i * 2000, farkles: 3 })) };
  const html = overView.render(over, core);
  assert.match(html, /rien ne marque 3 fois/);
  assert.match(html, /Bert commence/);
});

test('aucun HTML venu d’un état de partie : jeu, tirage, fin', () => {
  const bad = '"><img src=x onerror=alert(1)>';
  const app = G.rollDice(G.newGame({ names: [bad, 'B'], bots: [null, 'ruse'], virtual: true }));
  const real = G.addDie(G.newGame({ names: [bad, 'B'] }), 1);
  const powers = G.newGame({ names: [bad, 'B'], mode: 'powers', virtual: true });
  const over = { ...app, phase: 'over', winners: [0] };
  let drawn = 0;
  const check = (what, view, state) => {
    let html;
    try {
      html = view.render(state, core);
    } catch {
      return; // état refusé : rien n'est écrit
    }
    drawn++;
    assert.doesNotMatch(html, /<img src=x/, what);
  };
  for (const [name, view, state] of [['app', gameView, app], ['vrais', gameView, real], ['tirage', draftView, powers], ['fin', overView, over]]) {
    check(name, view, state);
    for (const key of [...Object.keys(state), 'host', 'last']) if (key !== 'phase') check(`${name}.${key}`, view, { ...state, [key]: bad });
    for (const key of [...Object.keys(state.players[0]), 'pid', 'head', 'bot', 'powers']) check(`${name}.players.${key}`, view, { ...state, players: state.players.map((p) => ({ ...p, [key]: bad })) });
    for (const key of Object.keys(state.turn)) check(`${name}.turn.${key}`, view, { ...state, turn: { ...state.turn, [key]: bad } });
  }
  assert.ok(drawn > 60, `${drawn} rendus`);
});

test('lancer de 3 dés : jamais un vol plus long que la fenêtre du Fion ne l’attend, s’il y en a un court', async () => {
  const { pickFlight } = await import('../js/ui/dice3d.js');
  const { T } = await import('../js/online/proto.js');
  const from = (durs) => (k) => (durs[k] == null ? null : { dur: durs[k] });
  assert.equal(pickFlight(3, from([null, 2750, 2300, 1400, 900])).dur, 1400, 'le premier assez court');
  assert.ok(pickFlight(3, from([2000])).dur + 460 <= T.fionIn, 'posé avant l’ouverture');
  assert.equal(pickFlight(3, from([2750, null, 2300, 2600])).dur, 2300, 'à défaut, le plus court');
  assert.equal(pickFlight(6, from([null, 2750, 1400])).dur, 2750, 'autres lancers : comme avant');
  assert.equal(pickFlight(3, () => null), null);
});

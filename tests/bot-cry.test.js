// Écran de jeu, horloge simulée : le cri des bots suit ce qui est à l'écran (dé rendu, Héraut, Plombé, Annuler) ;
// tuto du premier lancer : une fois, même stockage plein, et le focus reste à sa feuille.
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';

/* un navigateur réduit au nécessaire : une feuille, le bouton Lancer, rien d'autre */
const mem = new Map();
let full = false;
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem(k, v) {
    if (full) throw new Error('quota');
    mem.set(k, String(v));
  },
  removeItem: (k) => mem.delete(k),
};
globalThis.location = { search: '', hostname: 'test', href: 'http://test/', origin: 'http://test' };
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.fetch = async () => {
  throw new TypeError('hors ligne');
};
let focus = '';
let tutos = 0;
let html = '';
const el = () => ({ dataset: {}, style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, removeAttribute() {}, append() {}, remove() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], focus() {}, contains: () => false, getContext: () => null });
const sheet = {
  ...el(),
  hidden: true,
  querySelector: (s) => (s === '.sheet-x' ? { focus: () => (focus = 'feuille') } : null),
  get innerHTML() {
    return html;
  },
  set innerHTML(v) {
    html = v;
    if (/oss-tuto/.test(v)) tutos++;
  },
};
const byId = { sheet, pane: { ...el(), hidden: true }, 'btn-roll': { ...el(), focus: () => (focus = 'btn-roll') } };
globalThis.document = { activeElement: null, addEventListener() {}, removeEventListener() {}, getElementById: (id) => byId[id] ?? null, querySelector: () => null, querySelectorAll: () => [], createElement: el, visibilityState: 'visible', documentElement: el(), body: el() };
globalThis.window = globalThis;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.requestAnimationFrame = (f) => setTimeout(() => f(0), 16);
globalThis.cancelAnimationFrame = (t) => clearTimeout(t);

mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1.8e12 });
const tick = (ms) => {
  for (let i = 0; i < ms; i += 10) mock.timers.tick(10);
};

const G = await import('../js/game.js');
const BOT = await import('../js/bot.js');
const core = await import('../js/core.js');
const view = await import('../js/ui/game.js');
const modals = await import('../js/ui/modals.js');
const TUTO = 'des-de-taverne.tuto.v1';
core.configure({
  render() {
    const g = core.getGame();
    if (g?.phase !== 'playing') return;
    view.render(g, core);
    view.after(g, core);
  },
  announce() {},
  onAct: view.onAct,
  onUndo: view.settle,
});

/** Vraie partie (dés tirés par le moteur) : un brelan gardé, puis une relance de 3 dés qui convient à `ok`. */
function find(ok, power = null) {
  for (let seed = 1; seed < 200000; seed++) {
    let g = { ...G.newGame({ names: ['Moi', 'Bot'], bots: [null, 'ruse'], virtual: true }), seed };
    if (power) g = { ...g, mode: 'powers', players: [{ ...g.players[0], powers: [{ id: power, c: 1, used: false }] }, { ...g.players[1], powers: [] }] };
    const by = {};
    for (const d of G.rollDice(g).turn.roll) (by[d.v] ??= []).push(d.c);
    const three = Object.values(by).find((c) => c.length === 3 && !(power && c.includes(1)));
    if (!three) continue;
    const start = G.rollDice(g);
    const r = G.keepAndReroll(three.reduce((s, c) => G.toggleRolled(s, c), start));
    if (r.turn.roll?.length === 3 && ok(r)) return { start, three };
  }
  throw new Error('aucun lancer');
}
let n = 0;
const reroll = ({ three }) => {
  for (const c of three) core.act(G.toggleRolled, c);
  core.act(G.keepAndReroll);
};
function play(found, rerolled = true) {
  view.leave();
  mem.set(TUTO, '1');
  core.resetGame({ ...found.start, id: `p${n++}` });
  tick(4000);
  if (rerolled) reroll(found);
}
/** Temps jusqu'au cri d'un bot, ou null. */
function cry(max = 12000) {
  for (let ms = 0; ms <= max; ms += 10) {
    if (core.getGame().last?.type === 'fion') return ms;
    tick(10);
  }
  return null;
}
const faces = (g) => g.turn.roll.map((d) => d.v);
const PAIR = find((r) => ![null, 1, 5].includes(G.fionFace(r)) && faces(r).includes(1) && BOT.fionCry(r));

test('bot : un dé choisi puis rendu lui redonne tout son temps, jamais un cri dans l’instant', () => {
  for (const wait of [300, 3000, 8000]) {
    play(PAIR);
    tick(1500);
    const bad = core.getGame().turn.roll.find((d) => d.v !== 1).c;
    core.act(G.toggleRolled, bad);
    tick(wait);
    core.act(G.toggleRolled, bad);
    const { ms } = BOT.fionCry(core.getGame());
    const got = cry();
    assert.ok(got >= ms && got < ms + 400, `rendu après ${wait} ms : cri à ${got} ms, prévu ${ms}`);
  }
});

for (const id of ['heraut', 'plombe'])
  test(`bot : la paire faite par ${id === 'heraut' ? 'le Héraut' : 'le Plombé'} se découvre comme un lancer`, () => {
    const pose = (r) => (id === 'plombe' ? r.turn.roll.find((x) => x.c !== 1).v : undefined);
    const found = find((r) => {
      if (G.fionFace(r) != null || !r.turn.roll.some((d) => d.c === 1)) return false;
      const p = G.playPower(r, id, pose(r));
      return p !== r && G.fionFace(p) != null && !!BOT.fionCry(p);
    }, id);
    play(found);
    tick(7000);
    const v = pose(core.getGame());
    modals.actions['menu-power-play']({ dataset: { id, ...(v ? { v: String(v) } : {}) } }, core);
    assert.notEqual(G.fionFace(core.getGame()), null);
    const { ms } = BOT.fionCry(core.getGame());
    const got = cry();
    assert.ok(got >= ms && got < ms + 400, `cri à ${got} ms, prévu ${ms}`);
  });

test('Annuler : le bot laisse passer le lancer rendu, et lui seul', () => {
  play(PAIR);
  assert.ok(cry() != null, 'témoin');
  core.undo();
  assert.equal(G.fionFace(core.getGame()) != null, true, 'le lancer est rendu');
  assert.equal(cry(), null, 'lancer rendu : il se tait');
  // annulation au premier lancer de 6 dés : le lancer de 3 dés qui suit n'est pas concerné
  play(PAIR, false);
  core.act(G.toggleRolled, PAIR.start.turn.roll[0].c);
  tick(200);
  core.undo();
  tick(1000);
  reroll(PAIR);
  assert.ok(cry() != null, 'il crie');
  // relance annulée puis refaite : mêmes dés, tout son temps
  play(PAIR);
  tick(1500);
  core.undo();
  tick(5000);
  core.act(G.keepAndReroll);
  const { ms } = BOT.fionCry(core.getGame());
  assert.ok(cry() >= ms, 'relance refaite');
});

test('« Pas de dés ? » : le tuto s’ouvre, le focus reste à sa feuille ; il ne revient pas, stockage plein compris', () => {
  view.leave();
  mem.delete(TUTO);
  full = true;
  core.resetGame(G.newGame({ names: ['Ana', 'Bert'] }));
  tick(3000);
  focus = '';
  view.actions['game-app-dice'](null, core);
  assert.equal(sheet.hidden, false);
  assert.equal(tutos, 1);
  assert.notEqual(focus, 'btn-roll');
  core.closeModal();
  for (let t = 0; t < 5; t++) {
    core.act(G.rollDice);
    tick(3000);
    core.act(G.farkle);
    tick(3000);
  }
  assert.equal(mem.has(TUTO), false, 'rien n’a pu être gardé');
  assert.equal(tutos, 1, 'une seule ouverture');
  full = false;
});

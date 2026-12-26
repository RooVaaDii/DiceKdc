import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../js/game.js';
import { POWERS } from '../js/powers.js';
import { powerEventsOf, AUTO, fmtPoints, NBSP } from '../js/power-events.js';
import { stylesFor } from '../js/dice-styles.js';

// Partie Pouvoirs en cours : Mahaut (0) contre Ysolde (1). powers = { id: couleur } pour Mahaut.
function game(powers, { virtual = false, scores = [0, 0] } = {}) {
  const g = G.newGame({ names: ['Mahaut', 'Ysolde'], mode: 'powers', virtual, rng: () => 0.3 });
  g.phase = 'playing';
  g.draft = null;
  g.players[0].powers = Object.entries(powers).map(([id, c]) => ({ id, c, used: false }));
  g.players[1].powers = [];
  g.players[0].score = scores[0];
  g.players[1].score = scores[1];
  return g;
}
const sel = (...pairs) => pairs.map(([c, v]) => ({ c, v }));
const withSelection = (g, selection) => {
  g.turn.selection = selection;
  return g;
};
const only = (list, id) => list.filter((e) => e.id === id);

/* ---- Une mise de côté par pouvoir automatique : la table d'étiquettes suit powers.js ---- */

const AUTO_CASES = {
  forgeron: sel([0, 4]),
  alchimiste: sel([0, 2]),
  fou: sel([0, 6]),
  mage: sel([0, 2]),
  jumeau: sel([0, 1]),
  porte: sel([0, 3]),
  prieur: sel([0, 1]),
  percepteur: sel([0, 1]),
  chevalier: sel([0, 2], [1, 2], [2, 2]),
  menestrel: sel([0, 1], [1, 2], [2, 3], [3, 4], [4, 5]),
  seigneur: sel([0, 2], [1, 2], [2, 2]),
  dragon: sel([0, 1]),
};

test('notes : la table couvre tous les pouvoirs automatiques de powers.js (sauf l’Usurier, à l’encaissement)', () => {
  const autos = Object.keys(POWERS).filter((id) => POWERS[id].kind === 'auto' && id !== 'usurier').sort();
  assert.deepEqual(Object.keys(AUTO).sort(), autos);
  assert.deepEqual(Object.keys(AUTO_CASES).sort(), autos);
});

for (const [id, selection] of Object.entries(AUTO_CASES)) {
  test(`notes : ${POWERS[id].name} (auto) à la mise de côté`, () => {
    const g = withSelection(game({ [id]: 0 }), selection);
    assert.ok(G.selectionInfo(g).valid, 'sélection valide');
    const s = G.keepAndReroll(g);
    assert.notEqual(s, g);
    const list = only(powerEventsOf(s.last, s), id);
    assert.equal(list.length, 1, `${id} annoncé une fois : ${JSON.stringify(s.last)}`);
    const e = list[0];
    assert.equal(e.title, POWERS[id].name);
    assert.equal(e.player, 'Mahaut');
    assert.equal(e.seat, 0);
    assert.equal(e.rarity, POWERS[id].rarity);
    assert.equal(e.c, 0);
    assert.ok(e.text.length > 3);
    assert.ok(!/undefined|NaN|\?/.test(e.text), e.text);
  });
}

test('notes : textes des pouvoirs automatiques (valeurs lues dans l’évènement)', () => {
  const text = (id) => {
    const s = G.keepAndReroll(withSelection(game({ [id]: 0 }), AUTO_CASES[id]));
    return only(powerEventsOf(s.last, s), id)[0].text;
  };
  assert.equal(text('forgeron'), 'son 4 compte pour un 5');
  assert.equal(text('fou'), 'joker : son 6 compte pour un 1');
  assert.equal(text('mage'), 'sa face passe de 2 à 1');
  assert.equal(text('prieur'), 'son 1 vaut +200');
  assert.equal(text('dragon'), 'mise doublée : +100'); // 1 seul (100), doublé : +100
  assert.equal(text('seigneur'), 'combinaison doublée : +200');
  assert.equal(text('chevalier'), 'combinaison de 3 dés ou plus : +200');
});

test('notes : pouvoir automatique à l’encaissement aussi, et rien sans pouvoir', () => {
  const s = G.bank(withSelection(game({ dragon: 0 }), sel([0, 1])));
  assert.equal(s.last.type, 'bank');
  assert.equal(only(powerEventsOf(s.last, s), 'dragon').length, 1);
  const plain = G.keepAndReroll(withSelection(game({ dragon: 3 }), sel([0, 1])));
  assert.deepEqual(powerEventsOf(plain.last, plain), []);
  const classic = G.newGame({ names: ['A', 'B'] });
  classic.turn.selection = [1];
  const c = G.keepAndReroll(classic);
  assert.deepEqual(powerEventsOf(c.last, c), []);
});

/* ---- Pouvoirs joués ---- */

test('notes : Usurier à l’encaissement', () => {
  const g = withSelection(game({ usurier: 0 }), sel([0, 1]));
  g.turn.points = 500;
  const s = G.bank(g);
  assert.ok(s.last.bonus > 0);
  const [e] = only(powerEventsOf(s.last, s), 'usurier');
  assert.equal(e.text, `+${s.last.bonus} à l’encaissement`);
});

test('notes : Ange gardien et Mendiant sauvent le tour', () => {
  const g = game({ ange: 0, mendiant: 1 });
  g.turn.points = 600;
  const a = G.rescue(g, 'ange');
  assert.deepEqual(powerEventsOf(a.last, a).map((e) => [e.id, e.text]), [['ange', 'tour sauvé : +600']]);
  const m = G.rescue(g, 'mendiant');
  assert.deepEqual(powerEventsOf(m.last, m).map((e) => [e.id, e.text]), [['mendiant', 'consolation : +300']]);
});

test('notes : Sorcière relance tout', () => {
  const g = game({ sorciere: 0 });
  g.turn.points = 450;
  const s = G.rescue(g, 'sorciere');
  const [e] = powerEventsOf(s.last, s);
  assert.equal(e.id, 'sorciere');
  assert.equal(e.text, 'tous les dés relancés, 450 points gardés');
});

test('notes : Voleur', () => {
  const g = game({ voleur: 2 }, { scores: [100, 900] });
  const s = G.togglePower(g, 'voleur');
  assert.equal(s.last.type, 'steal');
  const [e] = powerEventsOf(s.last, s);
  assert.equal(e.title, 'Le Voleur');
  assert.equal(e.player, 'Mahaut');
  assert.equal(e.text, 'prend 300 points à Ysolde');
  assert.equal(e.c, 2);
});

test('notes : pouvoir coché à la main (vrais dés)', () => {
  const g = game({ plombe: 1, tricheur: 2 });
  const on = G.togglePower(g, 'plombe');
  assert.deepEqual(powerEventsOf(on.last, on).map((e) => e.text), ['utilisé pour la partie']);
  const off = G.togglePower(on, 'plombe');
  assert.deepEqual(powerEventsOf(off.last, off).map((e) => e.text), ['de nouveau disponible']);
  const turn = G.togglePower(g, 'tricheur');
  assert.deepEqual(powerEventsOf(turn.last, turn).map((e) => e.text), ['utilisé pour ce tour']);
});

test('notes : Tricheur, Héraut, Plombé et Dame Fortune sur le lancer de l’app', () => {
  let g = game({ heraut: 0, plombe: 1, fortune: 2 }, { virtual: true });
  g = G.rollDice(g);
  g.turn.roll = [3, 2, 2, 4, 2, 3].map((v, c) => ({ c, v }));
  const h = G.playPower(g, 'heraut');
  const [eh] = powerEventsOf(h.last, h);
  assert.equal(eh.text, 'retourne son dé d’obsidienne : 3 → 4');
  assert.equal(eh.c, 0);
  const p = G.playPower(h, 'plombe', 5);
  const [ep] = powerEventsOf(p.last, p);
  assert.equal(ep.text, 'pose son dé de marbre sur le 5');
  const f = G.playPower(p, 'fortune');
  const [ef] = powerEventsOf(f.last, f);
  assert.equal(ef.text, 'relance tous les dés du lancer');
  assert.equal(ef.c, 2);

  let t = game({ tricheur: 3 }, { virtual: true });
  t = G.rollDice(t);
  const before = t.turn.roll.find((d) => d.c === 3).v;
  const tr = G.playPower(t, 'tricheur');
  const [et] = powerEventsOf(tr.last, tr);
  assert.equal(et.title, 'Le Tricheur');
  assert.match(et.text, new RegExp(`^relance son dé d’(obsidienne|ambre|os)|^relance son dé de marbre`));
  assert.ok(et.text.endsWith(`${before} → ${tr.last.to}`), et.text);
});

test('notes : coup reçu d’une table (état sérialisé) et évènements sans pouvoir', () => {
  const s = G.togglePower(game({ voleur: 0 }, { scores: [0, 500] }), 'voleur');
  const remote = JSON.parse(JSON.stringify(s));
  assert.equal(powerEventsOf(remote.last, remote).length, 1);
  for (const ev of [null, { type: 'roll', player: 0 }, { type: 'farkle', player: 0, points: 0 }, { type: 'draft-next', player: 1 }]) {
    assert.deepEqual(powerEventsOf(ev, s), []);
  }
  assert.deepEqual(powerEventsOf({ type: 'power', id: 'inconnu', player: 0 }, s), []);
  assert.deepEqual(powerEventsOf({ type: 'steal', player: 9 }, s), []);
});

test('notes : un bot est annoncé comme un humain', () => {
  const g = G.newGame({ names: ['Mahaut', ''], bots: [null, 'ruse'], mode: 'powers', rng: () => 0.3 });
  g.phase = 'playing';
  g.draft = null;
  g.current = 1;
  g.players[1].powers = [{ id: 'dragon', c: 4, used: false }];
  g.turn.roll = [2, 3, 4, 6, 5, 2].map((v, c) => ({ c, v }));
  g.turn.selection = sel([4, 5]);
  const s = G.keepAndReroll(g);
  assert.equal(s.last.type, 'keep');
  const [e] = powerEventsOf(s.last, s);
  assert.equal(e.id, 'dragon');
  assert.equal(e.seat, 1);
  assert.equal(e.player, s.players[1].name);
  assert.equal(e.c, 4);
});

/* ---- Chiffres et matière du dé ---- */

test('notes : milliers séparés par une espace insécable (U+00A0), jamais U+202F', () => {
  assert.equal(NBSP, ' ');
  assert.equal(fmtPoints(0), '0');
  assert.equal(fmtPoints(950), '950');
  assert.equal(fmtPoints(1000), '1 000');
  assert.equal(fmtPoints(10000), '10 000');
  assert.equal(fmtPoints(1234567), '1 234 567');
  assert.equal(fmtPoints('2500'), '2 500');
  assert.equal(fmtPoints(undefined), '0');
  const g = game({ ange: 0 });
  g.turn.points = 12500;
  const a = G.rescue(g, 'ange');
  const [e] = powerEventsOf(a.last, a);
  assert.equal(e.text, 'tour sauvé : +12 500');
  assert.ok(!/ /.test(e.text));
});

test('notes : chaque note porte la matière du dé de son pouvoir (anneau du médaillon)', () => {
  const g = game({ voleur: 0, dragon: 4 }, { scores: [0, 900] });
  const s = G.togglePower(g, 'voleur');
  const [e] = powerEventsOf(s.last, s);
  assert.equal(e.style, stylesFor(s, 0)[0]);
  assert.ok(['obsidian', 'marble', 'amber', 'bone'].includes(e.style));
  const k = G.keepAndReroll(withSelection(game({ dragon: 4 }), sel([4, 1])));
  const [d] = only(powerEventsOf(k.last, k), 'dragon');
  assert.equal(d.style, 'amber'); // jaune (4) : affinité ambre
});

test('notes : les 21 pouvoirs ont une note lisible (titre, texte sans trou ni valeur manquante)', () => {
  const seen = new Set();
  const check = (list) => {
    for (const e of list) {
      seen.add(e.id);
      assert.equal(e.title, POWERS[e.id].name);
      assert.ok(e.text.length > 1 && !/undefined|NaN|null| /.test(e.text), `${e.id} : ${e.text}`);
    }
  };
  // automatiques (mise de côté)
  for (const [id, selection] of Object.entries(AUTO_CASES)) {
    const s = G.keepAndReroll(withSelection(game({ [id]: 0 }), selection));
    check(powerEventsOf(s.last, s));
  }
  // à l'encaissement et sauvetages
  const u = withSelection(game({ usurier: 0 }), sel([0, 1]));
  u.turn.points = 9000;
  const ub = G.bank(u);
  check(powerEventsOf(ub.last, ub));
  for (const id of ['ange', 'mendiant', 'sorciere']) {
    const r = game({ [id]: 0 });
    r.turn.points = 4500;
    const s = G.rescue(r, id);
    check(powerEventsOf(s.last, s));
  }
  // joués sur le lancer de l'app
  let v = game({ heraut: 0, plombe: 1, fortune: 2 }, { virtual: true });
  v = G.rollDice(v);
  v.turn.roll = [3, 2, 2, 4, 2, 3].map((x, c) => ({ c, v: x }));
  for (const [id, face] of [['heraut'], ['plombe', 6], ['fortune']]) {
    const s = G.playPower(v, id, face);
    check(powerEventsOf(s.last, s));
  }
  let t = G.rollDice(game({ tricheur: 3 }, { virtual: true }));
  const ts = G.playPower(t, 'tricheur');
  check(powerEventsOf(ts.last, ts));
  // Voleur
  const st = G.togglePower(game({ voleur: 2 }, { scores: [0, 900] }), 'voleur');
  check(powerEventsOf(st.last, st));
  assert.deepEqual([...seen].sort(), Object.keys(POWERS).sort());
});

test('Voleur : sa victime repasse sous l’objectif, le dernier tour est annulé ; s’il l’atteint, il reste', () => {
  const g = game({ voleur: 2 }, { scores: [100, 2100] });
  g.finalRound = { by: 1 };
  const s = G.togglePower(g, 'voleur');
  assert.deepEqual([s.players[1].score, s.finalRound, s.last.undone], [1800, null, true]);
  const h = game({ voleur: 2 }, { scores: [1800, 2100] });
  h.finalRound = { by: 1 };
  assert.deepEqual(G.togglePower(h, 'voleur').finalRound, { by: 0 });
});

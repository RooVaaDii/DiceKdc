import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameAllowed } from '../js/online/names.js';

test('noms refusés, avec ou sans accents, majuscules, espaces', () => {
  for (const n of ['Connard', 'CONNARD', '  connard ', 'Gros con', 'gros   CON', 'Enculé', 'ENCULÉ', 'enfoiré', 'Bâtard', 'Hitler', 'xXhitlerXx', 'p.u.t.a.i.n', 'Sale Nègre', 'fdp', 'Fils de pute', 'Fuck you', 'Mr Fuck']) {
    assert.equal(nameAllowed(n), false, n);
  }
});

test('noms innocents acceptés (pas de faux positif connu)', () => {
  for (const n of ['Romain', 'Constance', 'Monique', 'Salopette', 'Concombre', 'Pascal', 'Cunégonde', 'Bitezé', 'Sextant', 'Ana', 'Jean-Luc', 'Économe', 'Ça va', 'Hermeline', 'Pédro']) {
    assert.equal(nameAllowed(n), true, n);
  }
});

test('nom vide refusé', () => {
  for (const n of ['', '   ', null, undefined]) assert.equal(nameAllowed(n), false, String(n));
});

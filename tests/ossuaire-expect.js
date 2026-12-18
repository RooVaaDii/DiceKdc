/**
 * Adaptateur de test de l'Ossuaire : expose describe / it / expect / beforeEach… au-dessus de
 * node:test et node:assert/strict, pour porter les tests vitest du prototype sans les réécrire.
 * Contrat : mêmes noms et même sémantique que vitest pour les matchers réellement utilisés
 * (toBe, toEqual, toMatchObject, toContain, toHaveLength, toBeNull…), plus `.not`.
 * Pas de logique de jeu ici.
 */
import assert from 'node:assert/strict';
import { describe, it, test, beforeEach, afterEach, before, after } from 'node:test';

export { describe, test, beforeEach, afterEach };

/** `it` de node:test enrichi de `it.each(cas)(nom, fn)` (formatage %s / %d / %i / %j de vitest). */
const itBase = (...a) => it(...a);
itBase.each = (cases) => (name, fn) => {
  for (const c of cases) {
    const args = Array.isArray(c) ? c : [c];
    let i = 0;
    const label = name.replace(/%[sdij]/g, (m) => {
      const v = args[i++];
      return m === '%j' ? JSON.stringify(v) : String(v);
    });
    it(label, () => fn(...args));
  }
};
itBase.skip = it.skip;
itBase.only = it.only;
export { itBase as it };
export const beforeAll = before;
export const afterAll = after;

/** Égalité « toEqual » de vitest : récursive, propriétés undefined ignorées. */
function equals(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Map || a instanceof Set) {
    if (a.constructor !== b.constructor) return false;
    return equals([...a], [...b]);
  }
  const ka = Object.keys(a).filter((k) => a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => b[k] !== undefined);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && equals(a[k], b[k]));
}

/** Sous-ensemble « toMatchObject » : chaque clé de `exp` doit correspondre dans `act`. */
function matches(act, exp) {
  if (exp === null || typeof exp !== 'object') return Object.is(act, exp);
  if (act === null || typeof act !== 'object') return false;
  if (Array.isArray(exp)) return Array.isArray(act) && act.length === exp.length && exp.every((v, i) => matches(act[i], v));
  return Object.keys(exp).every((k) => matches(act[k], exp[k]));
}

function show(v) {
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

function matchers(actual, negate) {
  const check = (ok, msg) => {
    if (negate ? ok : !ok) assert.fail((negate ? 'Attendu : non ' : 'Attendu : ') + msg);
  };
  return {
    toBe: (e) => check(Object.is(actual, e), `${show(actual)} est ${show(e)}`),
    toEqual: (e) => check(equals(actual, e), `${show(actual)} égal à ${show(e)}`),
    toMatchObject: (e) => check(matches(actual, e), `${show(actual)} contient ${show(e)}`),
    toContain: (e) => check(typeof actual === 'string' ? actual.includes(e) : [...actual].includes(e), `${show(actual)} contient ${show(e)}`),
    toHaveLength: (n) => check(actual.length === n, `longueur ${actual.length} égale ${n}`),
    toBeNull: () => check(actual === null, `${show(actual)} est null`),
    toBeDefined: () => check(actual !== undefined, `${show(actual)} est défini`),
    toBeUndefined: () => check(actual === undefined, `${show(actual)} est undefined`),
    toBeTruthy: () => check(Boolean(actual), `${show(actual)} est vrai`),
    toBeFalsy: () => check(!actual, `${show(actual)} est faux`),
    toBeGreaterThan: (n) => check(actual > n, `${show(actual)} > ${n}`),
    toBeGreaterThanOrEqual: (n) => check(actual >= n, `${show(actual)} >= ${n}`),
    toBeLessThan: (n) => check(actual < n, `${show(actual)} < ${n}`),
    toBeLessThanOrEqual: (n) => check(actual <= n, `${show(actual)} <= ${n}`),
    toBeCloseTo: (n, digits = 2) => check(Math.abs(actual - n) < 10 ** -digits / 2, `${actual} proche de ${n}`),
    toMatch: (re) => check(typeof re === 'string' ? actual.includes(re) : re.test(actual), `${show(actual)} correspond à ${re}`),
    toThrow: (re) => {
      let threw = false;
      let msg = '';
      try {
        actual();
      } catch (e) {
        threw = true;
        msg = String(e && e.message !== undefined ? e.message : e);
      }
      const ok = threw && (re === undefined || (typeof re === 'string' ? msg.includes(re) : re.test(msg)));
      check(ok, `la fonction lève une exception${re ? ' ' + re : ''}`);
    },
  };
}

export function expect(actual) {
  const m = matchers(actual, false);
  m.not = matchers(actual, true);
  return m;
}

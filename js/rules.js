// Règles de score — module pur, sans DOM (utilisé par l'app et par les tests).

/** Valeur de N dés identiques (N >= 3) : base, puis chaque dé de plus double le total. */
export function ofAKindPoints(value, count) {
  const base = value === 1 ? 1000 : value * 100;
  return base * 2 ** (count - 3);
}

const STRAIGHTS = [
  { from: 1, to: 6, points: 1500, label: 'Suite 1 à 6' },
  { from: 2, to: 6, points: 750, label: 'Suite 2 à 6' },
  { from: 1, to: 5, points: 500, label: 'Suite 1 à 5' },
];

const KIND_NAMES = { 3: 'Brelan', 4: 'Carré', 5: 'Cinq', 6: 'Six' };

function kindLabel(value, count) {
  const name = KIND_NAMES[count];
  return count <= 4 ? `${name} de ${value}` : `${name} ${value}`;
}

function toCounts(values) {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const v of values) {
    if (!Number.isInteger(v) || v < 1 || v > 6) throw new RangeError(`Valeur de dé invalide : ${v}`);
    counts[v]++;
  }
  return counts;
}

/** Meilleure décomposition : d'abord le plus de dés utilisés, puis le plus de points. */
function best(counts, memo) {
  const key = counts.join('');
  if (memo.has(key)) return memo.get(key);

  let result = { points: 0, used: 0, combos: [] };
  const consider = (combo, used, next) => {
    const sub = best(next, memo);
    const cand = { points: sub.points + combo.points, used: sub.used + used, combos: [combo, ...sub.combos] };
    if (cand.used > result.used || (cand.used === result.used && cand.points > result.points)) result = cand;
  };

  for (const s of STRAIGHTS) {
    let ok = true;
    for (let v = s.from; v <= s.to; v++) if (counts[v] < 1) ok = false;
    if (!ok) continue;
    const next = counts.slice();
    for (let v = s.from; v <= s.to; v++) next[v]--;
    consider({ label: s.label, points: s.points, dice: range(s.from, s.to) }, s.to - s.from + 1, next);
  }

  for (let v = 1; v <= 6; v++) {
    for (let n = 3; n <= counts[v]; n++) {
      const next = counts.slice();
      next[v] -= n;
      consider({ label: kindLabel(v, n), points: ofAKindPoints(v, n), dice: Array(n).fill(v) }, n, next);
    }
  }

  for (const [v, pts] of [[1, 100], [5, 50]]) {
    if (counts[v] < 1) continue;
    const next = counts.slice();
    next[v]--;
    consider({ label: `Un ${v}`, points: pts, dice: [v] }, 1, next);
  }

  memo.set(key, result);
  return result;
}

function range(a, b) {
  const out = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}

/**
 * Évalue des dés mis de côté dans un même lancer.
 * @returns {{points:number, valid:boolean, combos:{label:string,points:number,dice:number[]}[], dead:number[]}}
 *   valid : au moins un dé, et tous les dés marquent.
 *   dead  : valeurs des dés qui ne marquent pas.
 */
export function scoreDice(values) {
  const counts = toCounts(values);
  const res = best(counts, new Map());
  const left = counts.slice();
  for (const c of res.combos) for (const d of c.dice) left[d]--;
  const dead = [];
  for (let v = 1; v <= 6; v++) for (let i = 0; i < left[v]; i++) dead.push(v);
  // Regroupe les « Un 1 » / « Un 5 » répétés pour un affichage lisible.
  const combos = mergeSingles(res.combos);
  return { points: res.points, valid: values.length > 0 && dead.length === 0, combos, dead };
}

function mergeSingles(combos) {
  const out = [];
  for (const c of combos) {
    const isSingle = c.dice.length === 1;
    const prev = out.find((o) => o.single && o.dice[0] === c.dice[0]);
    if (isSingle && prev) {
      prev.dice.push(c.dice[0]);
      prev.points += c.points;
      prev.label = `${prev.dice.length} × ${c.dice[0]}`;
    } else {
      out.push({ ...c, dice: c.dice.slice(), single: isSingle });
    }
  }
  return out.map(({ single, ...c }) => c);
}

/** Un lancer contient-il au moins un dé qui marque ? */
export function hasScoringDie(values) {
  return scoreDice(values).points > 0;
}

/** Barème affiché dans l'aide. */
export const SCORE_TABLE = [
  { what: 'Un 1', points: '100' },
  { what: 'Un 5', points: '50' },
  { what: 'Trois 1', points: '1 000' },
  { what: 'Trois 2 · 3 · 4 · 5 · 6', points: '200 · 300 · 400 · 500 · 600' },
  { what: 'Chaque dé identique en plus', points: 'double' },
  { what: 'Suite 1 à 5', points: '500' },
  { what: 'Suite 2 à 6', points: '750' },
  { what: 'Suite 1 à 6', points: '1 500' },
];

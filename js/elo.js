// Trophées partagés : classement Elo par paires (module pur, utilisé par le Worker et par l'app).
//  - chaque joueur noté affronte chacun des autres joueurs notés de la partie ;
//  - delta = arrondi(K × moyenne des (résultat − attendu)), K = 32 ; départ 300 ; plancher 0 ;
//  - bots et invités ne sont jamais notés (le tri est fait par l'appelant) ;
//  - moins de 2 joueurs notés : aucun changement.

export const K = 32;
export const START = 300;
export const FLOOR = 0;
export const NAME_MAX = 18;

/** Nom de profil nettoyé (espaces resserrés, 18 caractères au plus), comme cleanName de game.js. */
export function cleanProfileName(name) {
  return String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
}

/** Clé de comparaison des noms : sans accents, en minuscules, espaces resserrés. */
export function nameKey(name) {
  return String(name ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Score attendu de i contre j. */
export function expected(ri, rj) {
  return 1 / (1 + 10 ** ((rj - ri) / 400));
}

const roundSym = (x) => {
  const r = Math.sign(x) * Math.round(Math.abs(x));
  return r === 0 ? 0 : r; // pas de -0
};

/**
 * @param {{id:any, rating?:number, score:number}[]} players joueurs notés uniquement
 * @param {number} [k]
 * @returns {{id:any, before:number, after:number, delta:number}[]} delta = after − before (plancher compris)
 */
export function rate(players, k = K) {
  const list = players.map((p) => ({
    id: p.id,
    r: Number.isFinite(p.rating) ? Math.max(FLOOR, Math.round(p.rating)) : START,
    s: Number(p.score) || 0,
  }));
  if (list.length < 2) return list.map((p) => ({ id: p.id, before: p.r, after: p.r, delta: 0 }));
  return list.map((p) => {
    let sum = 0;
    for (const q of list) {
      if (q === p) continue;
      const s = p.s > q.s ? 1 : p.s === q.s ? 0.5 : 0;
      sum += s - expected(p.r, q.r);
    }
    const raw = roundSym((k * sum) / (list.length - 1));
    const after = Math.max(FLOOR, p.r + raw);
    return { id: p.id, before: p.r, after, delta: after - p.r };
  });
}

/** Rangs partagés à partir des scores (1 = meilleur score ; les égalités partagent le rang). */
export function ranks(scores) {
  return scores.map((s) => 1 + scores.filter((t) => t > s).length);
}

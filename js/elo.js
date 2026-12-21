// Trophées partagés : classement Elo par paires (module pur, utilisé par le Worker et par l'app).
//  - chaque joueur noté affronte chacun des autres joueurs notés de la partie ;
//  - delta = arrondi(K × moyenne des (résultat − attendu)), K = 32 ; départ 300 ; plancher 0 ;
//  - quand le nombre de parties déjà jouées est connu (games) :
//      · expérience : + xpBonus(games) à chaque partie, 10 au début puis de moins en moins, 0 dès la 50e
//        (jouer fait progresser, jusqu'à un plafond : au-delà seul le niveau compte, ≈ +280 au total) ;
//      · placement : K × 1,5 pendant les 10 premières parties (le niveau se trouve plus vite) ;
//  - bots et invités ne sont jamais notés (le tri est fait par l'appelant) ;
//  - moins de 2 joueurs notés : aucun changement.

export const K = 32;
export const START = 300;
export const FLOOR = 0;
export const NAME_MAX = 18; // noms acceptés (serveur, rapprochements par nameKey, clients en cache)
export const PSEUDO_MAX = 14; // saisie d'un pseudo (création, renommage) ; les noms plus longs existants sont gardés
export const XP_MAX = 10; // bonus d'expérience de la première partie
export const XP_GAMES = 50; // plus de bonus à partir de cette partie
export const PLACEMENT_GAMES = 10; // parties « de placement » (K × 1,5)

/** Bonus d'expérience d'une partie, selon le nombre de parties déjà jouées (0 si inconnu). */
export function xpBonus(games) {
  if (!Number.isFinite(games)) return 0;
  return Math.max(0, Math.ceil(XP_MAX * (1 - Math.max(0, games) / XP_GAMES)));
}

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
 * @param {{id:any, rating?:number, score:number, games?:number}[]} players joueurs notés uniquement
 *        (games : parties déjà jouées ; absent : ni expérience ni placement, Elo pur)
 * @param {number} [k]
 * @returns {{id:any, before:number, after:number, delta:number, xp:number}[]} delta = after − before (plancher
 *          compris), dont xp points d'expérience
 */
export function rate(players, k = K) {
  const list = players.map((p) => ({
    id: p.id,
    r: Number.isFinite(p.rating) ? Math.max(FLOOR, Math.round(p.rating)) : START,
    s: Number(p.score) || 0,
    g: Number.isFinite(p.games) ? p.games : null,
  }));
  if (list.length < 2) return list.map((p) => ({ id: p.id, before: p.r, after: p.r, delta: 0, xp: 0 }));
  return list.map((p) => {
    let sum = 0;
    for (const q of list) {
      if (q === p) continue;
      const s = p.s > q.s ? 1 : p.s === q.s ? 0.5 : 0;
      sum += s - expected(p.r, q.r);
    }
    const kp = p.g !== null && p.g < PLACEMENT_GAMES ? k * 1.5 : k;
    const raw = roundSym((kp * sum) / (list.length - 1));
    const xp = xpBonus(p.g ?? NaN);
    const after = Math.max(FLOOR, p.r + raw + xp);
    return { id: p.id, before: p.r, after, delta: after - p.r, xp };
  });
}

/** Rangs partagés à partir des scores (1 = meilleur score ; les égalités partagent le rang). */
export function ranks(scores) {
  return scores.map((s) => 1 + scores.filter((t) => t > s).length);
}

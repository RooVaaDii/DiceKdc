// Trophées et cote (module pur, utilisé par le Worker et par l'app). Deux classements séparés :
//
//  À TABLE (rate) : les trophées. On y rejoue souvent avec les mêmes personnes et contre des débutants : un Elo à somme
//  nulle y tourne en rond. Les trophées sont donc une progression :
//   - chaque joueur noté est comparé à chacun des autres, et l'écart est la moyenne de ces duels ;
//   - battre quelqu'un rapporte GAIN × 2 × (1 − attendu), donc GAIN entre égaux ;
//   - perdre coûte GAIN × 2 × attendu × poids(trophées) : 0,3 jusqu'à 300 trophées, 0,6 à 600, 1 à 1 000, 1,5 au plus.
//     Sous 1 000, une victoire rapporte donc plus qu'une défaite entre égaux ; au-dessus, c'est l'inverse ;
//   - le vainqueur seul en tête gagne TABLE de plus par joueur noté au-delà de deux (TABLE_MAX au plus) ;
//   - les EARLY premières parties, les gains comptent × EARLY_GAIN (on quitte vite le départ) ;
//   - départ 300, plancher 0.
//
//  EN LIGNE (rateDuel) : la cote. Adversaires inconnus, appariés par niveau : un vrai Elo, somme nulle entre deux
//  habitués, sans bonus ni défaite amortie. Départ 1 000.
//
//  La part du hasard : l'échelle des échecs (400) promet 85 % de victoires pour 300 points d'écart. Au Farkle, le meilleur
//  bot ne bat le bot débutant que 7 fois sur 10 : l'échelle est de 1 000 (300 points d'écart : 67 %), et le résultat
//  attendu à table ne sort jamais de [35 %, 65 %] : battre un débutant rapporte toujours au moins 14, perdre contre lui
//  ne ruine personne. Même idée que les classements de backgammon.
//
//  Bots et invités ne sont jamais notés (le tri est fait par l'appelant). Moins de 2 joueurs notés : aucun changement.

export const START = 300;
export const FLOOR = 0;
export const GAIN = 20; // victoire entre égaux
export const SCALE = 1000; // écart pour lequel on attend 10 victoires contre 1
export const LUCK = 0.35; // à table, personne n'est attendu sous 35 % (ni au-dessus de 65 %)
export const TABLE = 4; // vainqueur : par joueur au-delà de deux
export const TABLE_MAX = 12;
export const EARLY = 20; // premières parties d'un joueur…
export const EARLY_GAIN = 1.5; // … où ses gains comptent davantage
export const PEAK = 1000; // trophées où une défaite coûte autant qu'une victoire rapporte

export const DUEL_START = 1000;
export const DUEL_K = [[10, 64], [30, 40], [Infinity, 28]]; // [duels déjà joués, K] : la cote se place vite, puis se pose

export const NAME_MAX = 18; // noms acceptés (serveur, rapprochements par nameKey, clients en cache)
export const PSEUDO_MAX = 14; // saisie d'un pseudo (création, renommage) ; les noms plus longs existants sont gardés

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

/** Résultat attendu de i contre j (0 à 1). */
export function expected(ri, rj) {
  return 1 / (1 + 10 ** ((rj - ri) / SCALE));
}

/** Poids d'une défaite à table, selon les trophées de celui qui perd. */
export const lossWeight = (r) => Math.min(1.5, Math.max(0.3, r / PEAK));

const clampLuck = (e) => Math.min(1 - LUCK, Math.max(LUCK, e));
const roundSym = (x) => {
  const r = Math.sign(x) * Math.round(Math.abs(x));
  return r === 0 ? 0 : r; // pas de -0
};
const result = (a, b) => (a > b ? 1 : a === b ? 0.5 : 0);
const rating = (r, start) => (Number.isFinite(r) ? Math.max(FLOOR, Math.round(r)) : start);

/**
 * Trophées d'une partie à table.
 * @param {{id:any, rating?:number, score:number, games?:number}[]} players joueurs notés uniquement (games : parties
 *        notées déjà jouées ; absent : un habitué)
 * @returns {{id:any, before:number, after:number, delta:number}[]} delta = after − before (plancher compris)
 */
export function rate(players) {
  const list = players.map((p) => ({ id: p.id, r: rating(p.rating, START), s: Number(p.score) || 0, up: Number.isFinite(p.games) && p.games < EARLY ? EARLY_GAIN : 1 }));
  if (list.length < 2) return list.map((p) => ({ id: p.id, before: p.r, after: p.r, delta: 0 }));
  const best = Math.max(...list.map((p) => p.s));
  const alone = list.filter((p) => p.s === best).length === 1;
  return list.map((p) => {
    let sum = 0;
    for (const q of list) {
      if (q === p) continue;
      const d = result(p.s, q.s) - clampLuck(expected(p.r, q.r));
      sum += d < 0 ? d * lossWeight(p.r) : d * p.up;
    }
    const table = alone && p.s === best ? Math.min(TABLE_MAX, TABLE * (list.length - 2)) : 0;
    const after = Math.max(FLOOR, p.r + roundSym((2 * GAIN * sum) / (list.length - 1)) + table);
    return { id: p.id, before: p.r, after, delta: after - p.r };
  });
}

/** K d'un joueur en ligne, selon ses duels déjà joués. */
export const duelK = (games) => DUEL_K.find(([n]) => (Number(games) || 0) < n)[1];

/**
 * Cote d'un duel en ligne : comme rate, avec games (duels en ligne déjà joués).
 * @param {{id:any, rating?:number, score:number, games?:number}[]} players
 */
export function rateDuel(players) {
  const list = players.map((p) => ({ id: p.id, r: rating(p.rating, DUEL_START), s: Number(p.score) || 0, k: duelK(p.games) }));
  if (list.length !== 2) return list.map((p) => ({ id: p.id, before: p.r, after: p.r, delta: 0 }));
  return list.map((p, i) => {
    const q = list[1 - i];
    const after = Math.max(FLOOR, p.r + roundSym(p.k * (result(p.s, q.s) - expected(p.r, q.r))));
    return { id: p.id, before: p.r, after, delta: after - p.r };
  });
}

/** Rangs partagés à partir des scores (1 = meilleur score ; les égalités partagent le rang). */
export function ranks(scores) {
  return scores.map((s) => 1 + scores.filter((t) => t > s).length);
}

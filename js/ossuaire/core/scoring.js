// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Détection des combinaisons Farkle. Module PUR (aucun état de jeu, aucun RNG).
 * Règles : docs/DESIGN.md §1. Données des combinaisons : content/combos.ts (COMBOS).
 *
 * Principe : on raisonne sur le multiset des faces (comptes par valeur 1–6).
 * - `partition` cherche, de façon exhaustive, le découpage de TOUS les dés en combinaisons
 *   qui maximise les points (à égalité : le mult). On prend toujours la plus petite face
 *   restante et on essaie chaque combinaison qui la contient : chaque découpage est vu une fois.
 * - Les Jokers (face 0) reçoivent chaque affectation possible (multiset de valeurs 1–6) ;
 *   on garde la meilleure.
 * - v2 (DESIGN §9.3) : Trois paires et Deux brelans consomment exactement 6 dés (tout le reste
 *   du multiset). Trois paires = toutes les faces présentes en nombre pair, au moins deux faces
 *   distinctes (2+2+2 ou carré + paire). Deux brelans = exactement deux faces distinctes à 3 dés.
 *   Six dés identiques restent « Six identiques » (jamais « trois paires » ni « deux brelans »).
 * - Tout est mémoïsé par (niveaux, règles, multiset trié) : bestSelection (63 sous-ensembles)
 *   reste rapide même avec plusieurs Jokers.
 */
import { COMBOS } from '../content/combos.js';
export const DEFAULT_RULES = { disabledSingles: [], noStraights: false };
// ───────────────────────────── Valeurs des combinaisons ─────────────────────────────
const OF_A_KIND = ['triple', 'quad', 'quint', 'sext'];
function basePoints(kind, face) {
    const brelan = face === 1 ? 1000 : (face ?? 0) * 100;
    switch (kind) {
        case 'one': return 100;
        case 'five': return 50;
        case 'triple': return brelan;
        case 'quad': return brelan * 2;
        case 'quint': return brelan * 4;
        case 'sext': return brelan * 8;
        case 'lowStraight': return 500;
        case 'highStraight': return 750;
        case 'fullStraight': return 1500;
        case 'threePairs': return 750;
        case 'twoTriples': return 2500;
    }
}
/** Points et mult d'une occurrence de combinaison, niveaux inclus. */
export function comboValue(kind, face, levels) {
    const def = COMBOS[kind];
    const extra = Math.max(0, (levels[kind] ?? 1) - 1);
    return {
        points: basePoints(kind, face) + extra * def.perLevelPoints,
        mult: def.baseMult + extra * def.perLevelMult,
    };
}
function makeCtx(levels, rules) {
    const lv = Object.keys(levels).sort().map((k) => `${k}${levels[k]}`).join(',');
    const rl = `${[...rules.disabledSingles].sort().join('')}|${rules.noStraights ? 1 : 0}`;
    return { key: `${lv}/${rl}`, levels, rules };
}
/** Cache borné, vidé d'un coup quand il grossit trop (simple et suffisant). */
const MAX_CACHE = 50_000;
const partitionCache = new Map();
const solveCache = new Map();
function remember(cache, key, value) {
    if (cache.size >= MAX_CACHE)
        cache.clear();
    cache.set(key, value);
    return value;
}
/** a est-il strictement meilleur que b ? Points d'abord, puis mult. */
function better(a, b) {
    if (!b)
        return true;
    if (a.points !== b.points)
        return a.points > b.points;
    return a.mult > b.mult;
}
/**
 * Meilleur découpage de `counts` (index 1..6) en combinaisons, ou null s'il reste un dé inutilisable.
 * `counts` est modifié pendant la recherche puis restauré.
 */
function partition(counts, ctx) {
    const key = `${ctx.key}#${counts.join('')}`;
    const hit = partitionCache.get(key);
    if (hit !== undefined)
        return hit;
    let f = 1;
    while (f <= 6 && counts[f] === 0)
        f++;
    if (f > 6)
        return remember(partitionCache, key, { points: 0, mult: 0, combos: [] });
    let best = null;
    const attempt = (kind, face, faces) => {
        for (const x of faces)
            counts[x]--;
        const rest = partition(counts, ctx);
        for (const x of faces)
            counts[x]++;
        if (!rest)
            return;
        const v = comboValue(kind, face, ctx.levels);
        const cand = {
            points: rest.points + v.points,
            mult: rest.mult + v.mult,
            combos: [{ kind, face, faces, points: v.points, mult: v.mult }, ...rest.combos],
        };
        if (better(cand, best))
            best = cand;
    };
    const hasRun = (from, to) => {
        for (let x = from; x <= to; x++)
            if (counts[x] === 0)
                return false;
        return true;
    };
    // Suites contenant la plus petite face restante.
    if (!ctx.rules.noStraights) {
        if (f === 1 && hasRun(1, 6))
            attempt('fullStraight', undefined, [1, 2, 3, 4, 5, 6]);
        if (f === 1 && hasRun(1, 5))
            attempt('lowStraight', undefined, [1, 2, 3, 4, 5]);
        if (f === 2 && hasRun(2, 6))
            attempt('highStraight', undefined, [2, 3, 4, 5, 6]);
    }
    // v2 : combinaisons à six dés (consomment tout le reste, qui contient forcément f).
    let total = 0;
    for (let x = 1; x <= 6; x++)
        total += counts[x];
    if (total === 6) {
        const present = [];
        for (let x = 1; x <= 6; x++)
            if (counts[x] > 0)
                present.push(x);
        const all = present.flatMap((x) => Array(counts[x]).fill(x));
        if (present.length >= 2 && present.every((x) => counts[x] % 2 === 0))
            attempt('threePairs', undefined, all);
        if (present.length === 2 && present.every((x) => counts[x] === 3))
            attempt('twoTriples', undefined, all);
    }
    // Brelan, carré, cinq et six identiques.
    for (let n = 3; n <= Math.min(6, counts[f]); n++) {
        attempt(OF_A_KIND[n - 3], f, Array(n).fill(f));
    }
    // As / Cinq isolés (sauf malédiction).
    if (f === 1 && !ctx.rules.disabledSingles.includes(1))
        attempt('one', 1, [1]);
    if (f === 5 && !ctx.rules.disabledSingles.includes(5))
        attempt('five', 5, [5]);
    return remember(partitionCache, key, best);
}
/** Toutes les affectations (multisets non décroissants) de `n` Jokers sur 1..6. */
function jokerAssignments(n) {
    const out = [];
    const cur = [];
    const gen = (from) => {
        if (cur.length === n) {
            out.push([...cur]);
            return;
        }
        for (let v = from; v <= 6; v++) {
            cur.push(v);
            gen(v);
            cur.pop();
        }
    };
    gen(1);
    return out;
}
/** Meilleure partition d'un multiset trié de faces (Jokers compris). */
function solve(sorted, ctx) {
    const key = `${ctx.key}#${sorted.join('')}`;
    const hit = solveCache.get(key);
    if (hit !== undefined)
        return hit;
    const counts = [0, 0, 0, 0, 0, 0, 0];
    let jokers = 0;
    for (const v of sorted) {
        if (v === 0)
            jokers++;
        else
            counts[v]++;
    }
    let best = null;
    for (const assignment of jokerAssignments(jokers)) {
        const c = [...counts];
        for (const v of assignment)
            c[v]++;
        const p = partition(c, ctx);
        if (p && better(p, best))
            best = p;
    }
    if (!best)
        return remember(solveCache, key, null);
    // Les dés réels d'une face sont consommés d'abord ; les Jokers comblent le reste.
    const real = [...counts];
    const solved = best.combos.map((rc) => ({
        kind: rc.kind,
        face: rc.face,
        points: rc.points,
        mult: rc.mult,
        members: rc.faces.map((x) => {
            if (real[x] > 0) {
                real[x]--;
                return x;
            }
            return 0;
        }),
    }));
    return remember(solveCache, key, solved);
}
// ───────────────────────────── API publique ─────────────────────────────
/**
 * Partitionne TOUTE la sélection en combinaisons, en maximisant les points.
 * Retourne null si au moins un dé ne peut appartenir à aucune combinaison, ou si values est vide.
 * Les faces 0 (Joker) prennent la valeur qui maximise le score.
 * Les indices de ScoredCombo.dice se réfèrent à `values`.
 */
export function findCombos(values, levels, rules = DEFAULT_RULES) {
    if (values.length === 0)
        return null;
    const solved = solve([...values].sort((a, b) => a - b), makeCtx(levels, rules));
    if (!solved)
        return null;
    // Rattache chaque membre à un indice de `values` portant la même valeur d'origine.
    const pools = new Map();
    values.forEach((v, i) => {
        const pool = pools.get(v) ?? [];
        pool.push(i);
        pools.set(v, pool);
    });
    return solved.map((s) => {
        const combo = {
            kind: s.kind,
            dice: s.members.map((m) => pools.get(m).shift()).sort((a, b) => a - b),
            points: s.points,
            mult: s.mult,
        };
        if (s.face !== undefined)
            combo.face = s.face;
        return combo;
    });
}
/** Total points/mult d'une liste de combinaisons. */
export function sumCombos(combos) {
    let points = 0;
    let mult = 0;
    for (const c of combos) {
        points += c.points;
        mult += c.mult;
    }
    return { points, mult };
}
/**
 * true si au moins un sous-ensemble non vide de `values` marque (sinon : Farkle).
 * Il suffit qu'UNE combinaison existe : on teste chaque famille directement.
 */
export function scoringPossible(values, rules = DEFAULT_RULES) {
    if (values.length === 0)
        return false;
    const counts = [0, 0, 0, 0, 0, 0, 0];
    let jokers = 0;
    for (const v of values) {
        if (v === 0)
            jokers++;
        else
            counts[v]++;
    }
    for (const single of [1, 5]) {
        if ((counts[single] > 0 || jokers > 0) && !rules.disabledSingles.includes(single))
            return true;
    }
    for (let f = 1; f <= 6; f++)
        if (counts[f] + jokers >= 3)
            return true;
    if (!rules.noStraights) {
        const missing = (from, to) => {
            let m = 0;
            for (let x = from; x <= to; x++)
                if (counts[x] === 0)
                    m++;
            return m;
        };
        if (missing(1, 5) <= jokers || missing(2, 6) <= jokers)
            return true;
    }
    // v2 : trois paires (sans Joker : un Joker marque déjà seul). Deux brelans contient des brelans.
    if (values.length === 6) {
        const present = counts.filter((n) => n > 0);
        if (present.length >= 2 && present.every((n) => n % 2 === 0))
            return true;
    }
    return false;
}
/**
 * Indices du sous-ensemble qui marque le plus de points (à égalité : celui qui utilise le plus de dés,
 * puis le mult le plus haut). Tableau vide si rien ne marque.
 */
export function bestSelection(values, levels, rules = DEFAULT_RULES) {
    const n = values.length;
    let best = [];
    let bestPoints = -Infinity;
    let bestMult = -Infinity;
    for (let mask = 1; mask < 1 << n; mask++) {
        const idx = [];
        for (let i = 0; i < n; i++)
            if (mask & (1 << i))
                idx.push(i);
        const combos = findCombos(idx.map((i) => values[i]), levels, rules);
        if (!combos)
            continue;
        const { points, mult } = sumCombos(combos);
        const wins = points > bestPoints ||
            (points === bestPoints && idx.length > best.length) ||
            (points === bestPoints && idx.length === best.length && mult > bestMult);
        if (wins) {
            best = idx;
            bestPoints = points;
            bestMult = mult;
        }
    }
    return best;
}
const KIND_NAMES = {
    triple: 'Brelan',
    quad: 'Carré',
    quint: 'Cinq identiques',
    sext: 'Six identiques',
};
/** Libellé français d'une combinaison : « As », « Cinq », « Brelan de 4 », « Carré d’as », « Cinq identiques (4) », « Petite suite »… */
export function comboLabel(combo) {
    switch (combo.kind) {
        case 'one': return 'As';
        case 'five': return 'Cinq';
        case 'lowStraight': return 'Petite suite';
        case 'highStraight': return 'Grande suite';
        case 'fullStraight': return 'Suite royale';
        case 'threePairs': return 'Trois paires';
        case 'twoTriples': return 'Deux brelans';
        default: {
            const name = KIND_NAMES[combo.kind];
            if (combo.face === undefined)
                return name;
            if (combo.kind === 'quint' || combo.kind === 'sext')
                return `${name} (${combo.face === 1 ? 'as' : combo.face})`;
            return combo.face === 1 ? `${name} d’as` : `${name} de ${combo.face}`;
        }
    }
}

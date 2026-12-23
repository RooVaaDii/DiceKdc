// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Méta-progression et sauvegardes (localStorage, protégé si absent — tests Node).
 * Règles : docs/DESIGN.md §5.
 *
 * Stockage : on lit `globalThis.localStorage` à chaque appel (un test peut en installer un faux).
 * S'il est absent ou inutilisable, repli sur un stockage en mémoire pour la durée du processus.
 * Un JSON corrompu ne casse jamais le jeu : on retombe sur les valeurs par défaut.
 *
 * v2 : la méta passe en version 2. Une méta v1 (ou sans version) est migrée par fusion avec les
 * défauts : cercleMax 0, heritageWins {}, codex vide ; ses autres champs sont conservés.
 * bestDepth : 0..3 = biome atteint (index), 4 = victoire. Un ancien 3 (victoire v1, le Puits
 * n'existait pas) reste 3 = « a atteint le 4e biome ».
 * Les clés de stockage gardent leur suffixe .v1 pour relire les sauvegardes existantes.
 */
import { BASIC_DIE_ID, BIOMES, DEFAULT_HERITAGE, DICE, FIRST_BIOME, HERITAGES, MAX_CERCLE, RELICS, RUNES, UNLOCKS } from '../content/index.js';
import { computeMods } from './mods.js';
export const META_KEY = 'des-de-taverne.ossuaire.meta.v1';
export const RUN_KEY = 'des-de-taverne.ossuaire.run.v1';
const memory = new Map();
const memoryStore = {
    getItem: (k) => memory.get(k) ?? null,
    setItem: (k, v) => void memory.set(k, v),
    removeItem: (k) => void memory.delete(k),
};
function store() {
    try {
        const ls = globalThis.localStorage;
        if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function')
            return ls;
    }
    catch {
        // Accès refusé (navigation privée, iframe sandboxée…) : repli en mémoire.
    }
    return memoryStore;
}
/**
 * La copie en mémoire, si elle existe, est la plus récente : elle n'est écrite que lorsque
 * le stockage persistant a refusé l'écriture (ou n'existe pas), et effacée dès qu'une
 * écriture persistante réussit.
 */
function readJson(key) {
    try {
        const raw = memory.has(key) ? memory.get(key) : store().getItem(key);
        return raw == null ? null : JSON.parse(raw);
    }
    catch {
        return null;
    }
}
function writeJson(key, value) {
    const json = JSON.stringify(value);
    const s = store();
    try {
        s.setItem(key, json);
    }
    catch {
        // Quota plein ou stockage indisponible : on garde au moins une copie en mémoire.
        memoryStore.setItem(key, json);
        return;
    }
    if (s !== memoryStore)
        memory.delete(key);
}
/** Vide le stockage de repli en mémoire (tests uniquement). */
export function resetMemoryStore() {
    memory.clear();
}
function remove(key) {
    try {
        store().removeItem(key);
    }
    catch {
        // ignoré
    }
    memoryStore.removeItem(key);
}
// ───────────────────────────── Méta ─────────────────────────────
export function defaultMeta() {
    return {
        version: 2,
        cendresBank: 0,
        unlocked: [],
        runs: 0,
        wins: 0,
        bestDepth: 0,
        bestHit: 0,
        cercleMax: 0,
        heritageWins: {},
        seen: { relics: [], dice: [], enemies: [] },
    };
}
/** Nombre entier positif, sinon valeur de repli. */
function count(v, fallback = 0) {
    return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback;
}
/** Liste de chaînes sans doublon (tout le reste est ignoré). */
function strings(v) {
    return Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string'))] : [];
}
/** Meilleur biome atteint : 0..3, 4 = victoire. */
export const BEST_DEPTH_VICTORY = 4;
/**
 * Reconstruit un MetaState v2 valide à partir de n'importe quoi (JSON lu sur disque).
 * Migration v1 → v2 : les champs absents prennent leur valeur par défaut.
 */
export function sanitizeMeta(raw) {
    const meta = defaultMeta();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
        return meta;
    const o = raw;
    meta.cendresBank = count(o.cendresBank);
    meta.unlocked = strings(o.unlocked);
    meta.runs = count(o.runs);
    meta.wins = count(o.wins);
    meta.bestDepth = Math.min(BEST_DEPTH_VICTORY, count(o.bestDepth));
    meta.bestHit = count(o.bestHit);
    meta.cercleMax = Math.min(MAX_CERCLE, count(o.cercleMax));
    if (o.heritageWins && typeof o.heritageWins === 'object' && !Array.isArray(o.heritageWins)) {
        for (const [id, n] of Object.entries(o.heritageWins)) {
            const c = count(n);
            if (c > 0)
                meta.heritageWins[id] = c;
        }
    }
    if (o.seen && typeof o.seen === 'object' && !Array.isArray(o.seen)) {
        const seen = o.seen;
        meta.seen = { relics: strings(seen.relics), dice: strings(seen.dice), enemies: strings(seen.enemies) };
    }
    return meta;
}
export function loadMeta() {
    return sanitizeMeta(readJson(META_KEY));
}
export function saveMeta(meta) {
    writeJson(META_KEY, meta);
}
export function isUnlocked(meta, unlockId) {
    return meta.unlocked.includes(unlockId);
}
/** Assez de cendres, prérequis remplis, pas déjà acheté. */
export function canBuyUnlock(meta, unlockId) {
    const def = UNLOCKS[unlockId];
    if (!def)
        return false;
    if (isUnlocked(meta, unlockId))
        return false;
    if ((def.requires ?? []).some((req) => !isUnlocked(meta, req)))
        return false;
    return meta.cendresBank >= def.cost;
}
/**
 * Ce que permet la banque : `buyable` (achetables maintenant, le plus cher d'abord) et, si rien ne l'est,
 * `next` { def, missing } : le moins cher dont les prérequis sont remplis. `next` est null quand tout est acquis.
 */
export function unlockGoal(meta) {
    const open = Object.values(UNLOCKS)
        .filter((u) => !isUnlocked(meta, u.id) && (u.requires ?? []).every((r) => isUnlocked(meta, r)))
        .sort((a, b) => a.cost - b.cost);
    const buyable = open.filter((u) => canBuyUnlock(meta, u.id)).reverse();
    const next = !buyable.length && open.length ? { def: open[0], missing: open[0].cost - meta.cendresBank } : null;
    return { buyable, next };
}
/** Achète un déblocage (cendres de la banque) et sauvegarde. false si impossible. */
export function buyUnlock(meta, unlockId) {
    if (!canBuyUnlock(meta, unlockId))
        return false;
    meta.cendresBank -= UNLOCKS[unlockId].cost;
    meta.unlocked.push(unlockId);
    saveMeta(meta);
    return true;
}
/**
 * Ids tirables : défs unlockedByDefault + celles débloquées. Jamais le dé de base.
 * Les déblocages d'héritage et de biome n'entrent pas dans les pools (voir availableHeritages,
 * availableStartBiomes).
 */
export function unlockedPool(meta) {
    const relics = new Set(Object.values(RELICS).filter((d) => d.unlockedByDefault).map((d) => d.id));
    const dice = new Set(Object.values(DICE).filter((d) => d.unlockedByDefault).map((d) => d.id));
    // RuneDef n'a pas de champ unlockedByDefault : une rune est tirable d'office,
    // sauf si un déblocage l'accorde (elle demande alors ce déblocage).
    const lockedRunes = new Set(Object.values(UNLOCKS).flatMap((u) => (u.grants.kind === 'rune' ? [u.grants.id] : [])));
    const runes = new Set(Object.keys(RUNES).filter((id) => !lockedRunes.has(id)));
    for (const id of meta.unlocked) {
        const grant = UNLOCKS[id]?.grants;
        if (!grant)
            continue;
        if (grant.kind === 'relic' && RELICS[grant.id])
            relics.add(grant.id);
        if (grant.kind === 'die' && DICE[grant.id])
            dice.add(grant.id);
        if (grant.kind === 'rune' && RUNES[grant.id])
            runes.add(grant.id);
    }
    dice.delete(BASIC_DIE_ID);
    return { relics: [...relics], dice: [...dice], runes: [...runes] };
}
/**
 * Fin de run : runs++, wins, bestDepth (biomeIndex, 4 si victoire), bestHit, codex ;
 * victoire au cercle n → cercleMax = max(cercleMax, min(8, n + 1)) et heritageWins[héritage] + 1.
 * Sauvegarde ; efface la run sauvegardée.
 */
export function recordRunEnd(meta, run, won) {
    meta.runs += 1;
    meta.bestDepth = Math.max(meta.bestDepth, won ? BEST_DEPTH_VICTORY : Math.min(BEST_DEPTH_VICTORY - 1, run.biomeIndex));
    meta.bestHit = Math.max(meta.bestHit, run.stats.bestHit);
    if (won) {
        meta.wins += 1;
        const cercle = run.cercle ?? 0;
        meta.cercleMax = Math.max(meta.cercleMax ?? 0, Math.min(MAX_CERCLE, cercle + 1));
        const heritage = run.heritage ?? DEFAULT_HERITAGE;
        meta.heritageWins ??= {};
        meta.heritageWins[heritage] = (meta.heritageWins[heritage] ?? 0) + 1;
    }
    recordSeen(meta, run);
    saveMeta(meta);
    saveRun(null);
}
// ───────────────────────────── Run sauvegardée ─────────────────────────────
/** Sauvegarde de la run en cours (null = effacer). */
export function saveRun(run) {
    if (run === null)
        remove(RUN_KEY);
    else
        writeJson(RUN_KEY, run);
}
/** Vérification minimale de forme : on préfère perdre une run abîmée que planter au chargement. */
function looksLikeRun(raw) {
    if (!raw || typeof raw !== 'object')
        return false;
    const r = raw;
    return (typeof r.phase === 'string' &&
        r.phase !== 'victory' &&
        r.phase !== 'defeat' &&
        typeof r.rngState === 'number' &&
        typeof r.hp === 'number' &&
        Array.isArray(r.dice) &&
        Array.isArray(r.relics) &&
        Array.isArray(r.biomePath) &&
        !!r.map &&
        Array.isArray(r.map.nodes) &&
        !!r.pool &&
        !!r.stats);
}
export function loadRun() {
    const raw = readJson(RUN_KEY);
    return looksLikeRun(raw) ? migrateRun(raw) : null;
}
/**
 * v2 : une run sauvegardée en v1 n'a ni héritage, ni cercle, ni mods, ni codex : on complète
 * avec l'héritage par défaut au cercle 0 (le départ v1), sans malédiction de run.
 */
function migrateRun(run) {
    const r = run;
    r.heritage ??= DEFAULT_HERITAGE;
    r.cercle ??= 0;
    if (!r.mods) {
        try {
            r.mods = computeMods(r.heritage, r.cercle);
        }
        catch {
            return null; // mods incalculables : run abandonnée plutôt que corrompue
        }
    }
    r.runCurses ??= [];
    r.cursed ??= null;
    r.sanctuary ??= null;
    r.gamble ??= null;
    r.seen ??= {
        relics: [...new Set(r.relics.map((x) => x.defId))],
        dice: [...new Set(r.dice.map((x) => x.defId))],
        enemies: [],
    };
    if (r.forge && !r.forge.traitOffers)
        r.forge.traitOffers = [];
    return r;
}
// ───────────────────────────── v2 : héritages, biomes d'entrée, codex ─────────────────────────────
/** Ids accordés par les déblocages achetés, pour un type de grant donné. */
function grantedIds(meta, kind) {
    const out = [];
    for (const id of meta.unlocked) {
        const grant = UNLOCKS[id]?.grants;
        if (grant && grant.kind === kind)
            out.push(grant.id);
    }
    return out;
}
/** Héritages jouables : unlockedByDefault + débloqués (grants kind 'heritage'), dans l'ordre du registre. */
export function availableHeritages(meta) {
    const granted = new Set(grantedIds(meta, 'heritage'));
    return Object.values(HERITAGES).filter((h) => h.unlockedByDefault || granted.has(h.id));
}
/** Biomes d'entrée (tier 1) jouables : FIRST_BIOME + débloqués (grants kind 'biome'). */
export function availableStartBiomes(meta) {
    const out = [FIRST_BIOME];
    for (const id of grantedIds(meta, 'biome')) {
        if (BIOMES[id]?.tier === 1 && !out.includes(id))
            out.push(id);
    }
    return out;
}
/** Toute première descente : la préparation est sautée. L'autre héritage ouvert d'office se choisit dès la deuxième. */
export const firstDescent = (meta) => !(meta.runs > 0) && !(meta.cercleMax > 0) && !meta.unlocked.length;
/** Fusionne run.seen dans meta.seen (sans doublon). Tolère une méta ou une run sans codex. */
export function recordSeen(meta, run) {
    meta.seen ??= { relics: [], dice: [], enemies: [] };
    const from = run.seen;
    if (!from)
        return;
    for (const kind of ['relics', 'dice', 'enemies']) {
        const into = (meta.seen[kind] ??= []);
        for (const id of from[kind] ?? [])
            if (!into.includes(id))
                into.push(id);
    }
}

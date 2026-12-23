// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Campagne : création de run, carte, nœuds, récompenses, boutique, forge, évènements, Passeur.
 * Toutes les fonctions mutent `run`. Règles : docs/DESIGN.md §4.
 * Utiliser runRng(run) pour tout tirage aléatoire.
 *
 * Choix documentés :
 * - Relance de boutique : seules les offres NON vendues (hors fiole) sont re-tirées ;
 *   un emplacement déjà acheté reste vide (marqué vendu). On ne peut pas « farmer » un rayon vidé.
 * - Coffre : si plus aucune relique n'est tirable, le coffre contient une page de grimoire.
 * - Stats : combatsWon compte tous les combats gagnés (élites et boss compris) ;
 *   totalDamage, bestHit, busts et hotDice sont tenus par le moteur de combat
 *   (totalDamage est ajouté à chaque encaissement : ne pas le ré-ajouter ici).
 * - Évènements : après apply(), les PV sont bornés à [1, maxHp] et l'or à ≥ 0
 *   (un autel ne tue pas, il n'y a pas d'accès à la méta ici pour enregistrer une défaite).
 */
import { AFFIXES, BASIC_DIE_ID, CERCLES, COMBOS, DEFAULT_HERITAGE, DICE, EVENTS, FIRST_BIOME, HERITAGES, MAX_CERCLE, RELICS, RUNES, RUN_CURSES, TRAITS, UNLOCKS, getBiome, getDie, getEnemy, getEvent, getRelic, getRune, startingComboLevels, } from '../content/index.js';
import { BRUTALITE_MULT, TACTIQUE_GRACES, TACTIQUE_POINTS, startCombat, startWager } from './combat.js';
import { availableHeritages, availableStartBiomes, recordRunEnd, recordSeen, saveMeta, unlockedPool } from './meta.js';
import { computeMods, runCurseValue } from './mods.js';
import { newUid, runRng } from './rng.js';
import { COMBO_KINDS, DIE_TRAITS, } from './types.js';
// ───────────────────────────── Constantes ─────────────────────────────
export const START_HP = 60;
export const START_GOLD = 8;
export const START_FIOLES = 2;
export const START_RELIC_SLOTS = 5;
export const START_RUNE_SLOTS = 2;
export const START_DICE_COUNT = 6;
/** Rangées 0..5 + boss en 6 (biomes des tiers 1 à 3). */
export const MAP_ROWS = 7;
/** v2 : le Puits (tier 4) : rangées 0..2 + boss final en 3. */
export const FINAL_MAP_ROWS = 4;
const BOSS_ROW = MAP_ROWS - 1;
const HALT_ROW = BOSS_ROW - 1;
const MAX_ELITES = 2;
const MAX_TREASURES = 1;
/** v2 : au plus une salle de chaque type par carte (coffre maudit, sanctuaire, tripot). */
const MAX_SPECIAL_ROOMS = 1;
/** v2 : chance qu'un sanctuaire remplace l'autel de la halte quand aucun sanctuaire n'est encore placé. */
const HALT_SANCTUARY_CHANCE = 0.3;
/** v2 : part des PV max rendue par le soin du sanctuaire. */
export const SANCTUARY_HEAL_RATIO = 0.3;
/** v2 : tripot, mises proposées en fraction de l'or détenu (arrondies, min 1, sans doublon). */
export const GAMBLE_STAKE_RATIOS = [0.25, 0.5, 1];
/** v2 : tripot, points × mult à atteindre en un tour, selon le tier du biome. */
export const GAMBLE_TARGETS = { 1: 600, 2: 1500, 3: 3500, 4: 7000 };
/** v2 : prix de repli d'incrustation si un trait n'est pas (encore) dans le registre TRAITS. */
const TRAIT_PRICE_FALLBACK = 10;
/** v2 : hausse du prix d'incrustation à chaque usage de la forge. */
export const FORGE_TRAIT_STEP = 3;
/** Gravures par visite de la forge, une face ou un trait : au-delà, viser les forges écrase toute autre façon de jouer (BALANCE.md). */
export const FORGE_USES = 2;
export const FIOLE_PRICE = 8;
export const SHOP_REROLL_START = 3;
/** Part des PV max rendue par une fiole. */
export const FIOLE_HEAL_RATIO = 0.4;
export const SURVIE_HP = 15;
export const INTEREST_STEP = 5;
export const INTEREST_MAX = 5;
const RARITY_WEIGHTS = { common: 60, uncommon: 30, rare: 10 };
/** Récompense de boss : les raretés hautes sont favorisées. */
const BOSS_RARITY_WEIGHTS = { common: 10, uncommon: 35, rare: 55 };
/** v2 : coffre maudit, la rareté rare est nettement favorisée. */
const CURSED_RARITY_WEIGHTS = { common: 5, uncommon: 30, rare: 65 };
export const SCROLL_KINDS = ['brutalite', 'tactique', 'survie'];
/** Textes des parchemins, pour l'UI. */
export const SCROLL_INFO = {
    brutalite: { name: 'Parchemin de brutalité', desc: `+${BRUTALITE_MULT} mult de départ à chaque tour.` },
    tactique: { name: 'Parchemin de tactique', desc: `+${TACTIQUE_POINTS} points de départ à chaque tour, et +${TACTIQUE_GRACES} Grâce par combat.` },
    survie: { name: 'Parchemin de survie', desc: `+${SURVIE_HP} PV max et soigne ${SURVIE_HP} PV.` },
};
// ───────────────────────────── Utilitaires ─────────────────────────────
/** Crée une instance de dé (faces copiées). Le dé de base a un repli 1–6 si le registre est vide. */
function makeDie(run, defId) {
    const def = defId === BASIC_DIE_ID ? DICE[defId] : getDie(defId);
    const die = {
        uid: newUid(run, 'd'),
        defId,
        faces: def ? [...def.faces] : [1, 2, 3, 4, 5, 6],
    };
    if (def?.trait)
        die.trait = def.trait;
    return die;
}
function addRelic(run, defId) {
    if (run.relics.length >= run.relicSlots)
        return false;
    run.relics.push({ uid: newUid(run, 'r'), defId, counter: 0 });
    return true;
}
/** v2 : codex. Ajoute un id à run.seen (sans doublon). Tolère une run sauvegardée sans `seen`. */
function markSeen(run, kind, id) {
    if (!id)
        return;
    run.seen ??= { relics: [], dice: [], enemies: [] };
    const list = (run.seen[kind] ??= []);
    if (!list.includes(id))
        list.push(id);
}
/**
 * v2 : codex. Note toutes les reliques et tous les dés possédés (appelé après chaque action
 * qui peut en faire gagner : récompense, boutique, coffre, autel…).
 */
function syncSeen(run) {
    for (const r of run.relics)
        markSeen(run, 'relics', r.defId);
    for (const d of run.dice)
        markSeen(run, 'dice', d.defId);
}
/** v2 : mods de la run, avec repli neutre pour une run sauvegardée avant la v2. */
function runMods(run) {
    return run.mods ?? computeMods(DEFAULT_HERITAGE, 0);
}
/** Prix après multiplicateur et remise, arrondi, min 1 (0 reste 0). */
function adjustPrice(base, mult, discount = 0) {
    if (base <= 0)
        return 0;
    const d = Math.min(0.9, Math.max(0, discount));
    return Math.max(1, Math.round(base * mult * (1 - d)));
}
function heal(run, amount) {
    run.hp = Math.min(run.maxHp, run.hp + Math.max(0, amount));
}
/** Tirage pondéré ; null si la liste est vide ou si tous les poids sont nuls. */
function weightedPick(rng, items, weight) {
    const total = items.reduce((s, it) => s + Math.max(0, weight(it)), 0);
    if (total <= 0)
        return null;
    let roll = rng.next() * total;
    for (const it of items) {
        roll -= Math.max(0, weight(it));
        if (roll < 0)
            return it;
    }
    return items[items.length - 1];
}
/** Nœud actuellement occupé (null au début d'un biome). */
export function currentNode(run) {
    if (!run.currentNodeId)
        return null;
    return run.map.nodes.find((n) => n.id === run.currentNodeId) ?? null;
}
/**
 * true si le biome courant est le dernier : le Puits (tier 4). Repli : un biome sans suite
 * est aussi final (une run ne doit jamais rester bloquée chez le Passeur).
 */
export function isFinalBiome(run) {
    const def = getBiome(run.map.biome);
    return def.tier === 4 || def.next.length === 0;
}
// ───────────────────────────── Tirages de contenu ─────────────────────────────
const RARITIES = ['common', 'uncommon', 'rare'];
/**
 * Tirage en deux temps : d'abord la rareté (60/30/10 par défaut, parmi les raretés
 * encore représentées dans les candidats), puis un id uniforme dans cette rareté.
 * Les chances d'une rareté ne dépendent donc pas du nombre d'objets qu'elle contient.
 */
function drawByRarity(rng, candidates, rarityOf, weights) {
    const groups = { common: [], uncommon: [], rare: [] };
    for (const id of candidates)
        groups[rarityOf(id)].push(id);
    const rarity = weightedPick(rng, RARITIES.filter((r) => groups[r].length > 0), (r) => weights[r]);
    return rarity ? rng.pick(groups[rarity]) : null;
}
/** Relique tirable : dans le pool, connue du registre, pas déjà possédée, pas exclue. */
function drawRelic(run, rng, exclude = new Set(), weights = RARITY_WEIGHTS) {
    const owned = new Set(run.relics.map((r) => r.defId));
    const candidates = run.pool.relics.filter((id) => RELICS[id] && !owned.has(id) && !exclude.has(id));
    return drawByRarity(rng, candidates, (id) => RELICS[id].rarity, weights);
}
function drawDie(run, rng, exclude = new Set()) {
    const candidates = run.pool.dice.filter((id) => id !== BASIC_DIE_ID && DICE[id] && !exclude.has(id));
    return drawByRarity(rng, candidates, (id) => DICE[id].rarity, RARITY_WEIGHTS);
}
function drawRune(run, rng, exclude = new Set()) {
    const candidates = run.pool.runes.filter((id) => RUNES[id] && !exclude.has(id));
    return drawByRarity(rng, candidates, (id) => RUNES[id].rarity, RARITY_WEIGHTS);
}
function drawGrimoire(rng, exclude = new Set()) {
    const candidates = COMBO_KINDS.filter((k) => !exclude.has(k));
    return rng.pick(candidates.length > 0 ? candidates : COMBO_KINDS);
}
/** Tire un refId du type demandé (null si épuisé ; le grimoire ne s'épuise jamais). */
function drawOfKind(run, rng, kind, exclude) {
    switch (kind) {
        case 'relic': return drawRelic(run, rng, exclude);
        case 'die': return drawDie(run, rng, exclude);
        case 'rune': return drawRune(run, rng, exclude);
        case 'grimoire': return drawGrimoire(rng, exclude);
    }
}
export function grimoirePrice(run, kind) {
    return 6 + 3 * (run.comboLevels[kind] - 1);
}
/** Prix de base (avant mods de run). */
function basePrice(run, kind, refId) {
    switch (kind) {
        case 'relic': return getRelic(refId).price;
        case 'die': return getDie(refId).price;
        case 'rune': return getRune(refId).price;
        case 'grimoire': return grimoirePrice(run, refId);
        case 'fiole': return FIOLE_PRICE;
        case 'scroll': return 0;
    }
}
/** v2 : prix en boutique = base × mods.shopPriceMult ; les runes ont en plus la remise mods.runeDiscount. */
function offerPrice(run, kind, refId) {
    const mods = runMods(run);
    return adjustPrice(basePrice(run, kind, refId), mods.shopPriceMult, kind === 'rune' ? mods.runeDiscount : 0);
}
function offer(run, kind, refId, priced) {
    return { kind, refId, price: priced ? offerPrice(run, kind, refId) : 0, sold: false };
}
// ───────────────────────────── Nouvelle run ─────────────────────────────
/**
 * Nouvelle run (v2). `opts` : un nombre (graine, compatibilité v1) ou NewRunOpts.
 * - Héritage : opts.heritage s'il est jouable (availableHeritages), sinon DEFAULT_HERITAGE.
 *   Il fixe les 6 dés, les reliques et runes de départ, les écarts de PV / or / fioles.
 * - Bonus de départ des déblocages : appliqués APRÈS l'héritage.
 * - Cercle : borné à [0, meta.cercleMax] ; écart de fioles éventuel via cercleFioleDelta.
 * - mods = computeMods(héritage, cercle), figés pour toute la run.
 * - Biome d'entrée : opts.startBiome s'il est dans availableStartBiomes, sinon FIRST_BIOME.
 * - Codex : run.seen démarre avec les dés et reliques de départ.
 */
export function newRun(meta, opts) {
    const o = typeof opts === 'number' ? { seed: opts } : (opts ?? {});
    const s = o.seed ?? Math.floor(Math.random() * 2 ** 31);
    const heritage = resolveHeritage(meta, o.heritage);
    const heritageId = heritage?.id ?? DEFAULT_HERITAGE;
    const cercle = resolveCercle(meta, o.cercle);
    const startBiome = o.startBiome && availableStartBiomes(meta).includes(o.startBiome) ? o.startBiome : FIRST_BIOME;
    const mods = computeMods(heritageId, cercle);
    const run = {
        seed: s,
        rngState: s,
        uidCounter: 0,
        hp: START_HP,
        maxHp: START_HP,
        gold: START_GOLD,
        cendres: 0,
        fioles: { charges: START_FIOLES, max: START_FIOLES },
        dice: [],
        relics: [],
        relicSlots: START_RELIC_SLOTS,
        runes: [],
        runeSlots: START_RUNE_SLOTS,
        comboLevels: startingComboLevels(),
        scrolls: { brutalite: 0, tactique: 0, survie: 0 },
        biomeIndex: 0,
        biomePath: [startBiome],
        map: { biome: startBiome, nodes: [], rows: MAP_ROWS },
        currentNodeId: null,
        phase: 'map',
        combat: null,
        reward: null,
        shop: null,
        event: null,
        forge: null,
        treasure: null,
        cursed: null,
        sanctuary: null,
        gamble: null,
        heritage: heritageId,
        cercle,
        mods,
        runCurses: [],
        seen: { relics: [], dice: [], enemies: [] },
        stats: { combatsWon: 0, elitesWon: 0, bossesWon: 0, busts: 0, bestHit: 0, totalDamage: 0, hotDice: 0, cendresDeposited: 0, cendresAtEnd: 0 },
        pool: unlockedPool(meta),
    };
    applyHeritage(run, heritage);
    applyStartBonuses(run, meta);
    const fioleMalus = cercleFioleDelta(cercle);
    if (fioleMalus !== 0) {
        run.fioles.max = Math.max(0, run.fioles.max + fioleMalus);
        run.fioles.charges = Math.min(run.fioles.max, Math.max(0, run.fioles.charges + fioleMalus));
    }
    syncSeen(run);
    run.map = generateMap(run, startBiome);
    return run;
}
/** Héritage demandé s'il est jouable, sinon l'héritage par défaut (null si le registre est vide). */
function resolveHeritage(meta, id) {
    const wanted = id ? availableHeritages(meta).find((h) => h.id === id) : undefined;
    return wanted ?? HERITAGES[DEFAULT_HERITAGE] ?? null;
}
/** Cercle demandé, borné à [0, min(meta.cercleMax, cercles définis)]. */
function resolveCercle(meta, wanted) {
    const max = Math.max(0, Math.min(meta.cercleMax ?? 0, MAX_CERCLE, CERCLES.length - 1));
    if (typeof wanted !== 'number' || !Number.isFinite(wanted))
        return 0;
    return Math.max(0, Math.min(max, Math.floor(wanted)));
}
/** Écart de fioles imposé par les cercles 1..cercle (CercleDef.fiolesDelta, cumulé). */
export function cercleFioleDelta(cercle) {
    let delta = 0;
    for (let level = 1; level <= cercle; level++) {
        const d = CERCLES[level]?.fiolesDelta;
        if (typeof d === 'number' && Number.isFinite(d))
            delta += d;
    }
    return delta;
}
/**
 * Kit de l'héritage : 6 dés (un id inconnu devient un Dé d'os), reliques et runes connues,
 * écarts de PV (min 1), d'or (min 0) et de fioles (min 0). Sans héritage : 6 Dés d'os.
 */
function applyHeritage(run, h) {
    const ids = h?.dice ?? [];
    for (let i = 0; i < START_DICE_COUNT; i++) {
        const id = ids[i];
        run.dice.push(makeDie(run, id && (id === BASIC_DIE_ID || DICE[id]) ? id : BASIC_DIE_ID));
    }
    if (!h)
        return;
    for (const id of h.relics)
        if (RELICS[id])
            addRelic(run, id);
    for (const id of h.runes)
        if (RUNES[id] && run.runes.length < run.runeSlots)
            run.runes.push(id);
    run.maxHp = Math.max(1, run.maxHp + (h.hpDelta ?? 0));
    run.hp = run.maxHp;
    run.gold = Math.max(0, run.gold + (h.goldDelta ?? 0));
    const fioles = Math.max(0, run.fioles.max + (h.fiolesDelta ?? 0));
    run.fioles = { charges: fioles, max: fioles };
}
/** Bonus de départ des déblocages achetés (grants.kind 'startBonus'). */
function applyStartBonuses(run, meta) {
    for (const id of meta.unlocked) {
        const grant = UNLOCKS[id]?.grants;
        if (!grant || grant.kind !== 'startBonus')
            continue;
        switch (grant.bonus) {
            case 'fiole':
                run.fioles.max += grant.amount;
                run.fioles.charges += grant.amount;
                break;
            case 'gold':
                run.gold += grant.amount;
                break;
            case 'hp':
                run.maxHp += grant.amount;
                run.hp += grant.amount;
                break;
            case 'startDie': {
                // Remplace `amount` Dés d'os encore présents (plusieurs bonus se cumulent sans s'écraser).
                if (!grant.dieId || !DICE[grant.dieId])
                    break;
                for (let n = 0; n < Math.max(1, grant.amount); n++) {
                    const slot = run.dice.findIndex((d) => d.defId === BASIC_DIE_ID);
                    if (slot < 0)
                        break;
                    run.dice[slot] = makeDie(run, grant.dieId);
                }
                break;
            }
            case 'runeSlot':
                run.runeSlots += grant.amount;
                break;
            case 'relicSlot':
                run.relicSlots += grant.amount;
                break;
        }
    }
}
// ───────────────────────────── Carte ─────────────────────────────
/** Sac de tirage sans remise, re-mélangé quand il est vide (variété sans doublon tant que possible). */
function bag(rng, items) {
    let pile = [];
    return () => {
        if (items.length === 0)
            return undefined;
        if (pile.length === 0)
            pile = rng.shuffle([...items]);
        return pile.pop();
    };
}
/** Colonnes occupées par une rangée de `count` nœuds (2 ou 3) parmi 0..2. */
function rowColumns(rng, count) {
    if (count >= 3)
        return [0, 1, 2];
    return [...rng.pick([[0, 1], [1, 2], [0, 2]])];
}
const MID_WEIGHTS = [
    ['combat', 46],
    ['elite', 12],
    ['event', 16],
    ['shop', 9],
    ['forge', 9],
    ['treasure', 8],
    ['cursed', 5],
    ['sanctuary', 5],
    ['gamble', 5],
];
/** v2 : salles rares, au plus MAX_SPECIAL_ROOMS de chaque par carte. */
const SPECIAL_ROOMS = ['cursed', 'sanctuary', 'gamble'];
/**
 * Génère la carte d'un biome.
 * - Tiers 1–3 : 6 rangées de 2–3 nœuds + rangée boss ; rangée 0 = combats ; rangées 1–4 mélangées
 *   (dont 0–1 coffre maudit, 0–1 sanctuaire, 0–1 tripot) ; rangée 5 = halte (boutique / forge /
 *   autel, un sanctuaire peut remplacer l'autel) ; + mods.extraElites élites en rangées ≥ 2.
 * - Tier 4 (le Puits) : 4 rangées. 0 : combats et une élite ; 1 : sanctuaire + boutique ;
 *   2 : élites ; 3 : boss final.
 * Chaque élite reçoit un affixe tiré dans AFFIXES (MapNode.affix).
 */
export function generateMap(run, biome) {
    const rng = runRng(run);
    const def = getBiome(biome);
    const node = (row, col, kind) => ({
        id: `${biome}-${row}-${col}`,
        row,
        col,
        kind,
        next: [],
        visited: false,
    });
    const rows = def.tier === 4 ? finalRows(rng, node) : standardRows(rng, node, runMods(run).extraElites);
    const rowCount = rows.length;
    // Arêtes entre rangées consécutives.
    for (let r = 0; r < rowCount - 1; r++)
        linkRows(rng, rows[r], rows[r + 1]);
    // Pré-tirage des ennemis, des évènements et des affixes d'élite.
    const normal = bag(rng, def.enemies.normal);
    const elite = bag(rng, def.enemies.elite.length > 0 ? def.enemies.elite : def.enemies.normal);
    const eventIds = Object.keys(EVENTS);
    const events = bag(rng, eventIds);
    const affixIds = Object.keys(AFFIXES);
    const nodes = rows.flat();
    for (const n of nodes) {
        if (n.kind === 'event' && eventIds.length === 0)
            n.kind = 'forge'; // aucun évènement en registre
        if (n.kind === 'combat')
            n.enemyId = normal();
        else if (n.kind === 'elite') {
            n.enemyId = elite();
            if (affixIds.length > 0)
                n.affix = rng.pick(affixIds);
        }
        else if (n.kind === 'boss')
            n.enemyId = def.enemies.boss;
        else if (n.kind === 'event')
            n.eventId = events();
    }
    return { biome, nodes, rows: rowCount };
}
/** Carte des tiers 1–3 (sans arêtes ni pré-tirages). */
function standardRows(rng, node, extraElites) {
    const rows = [];
    // Rangée 0 : uniquement des combats.
    rows.push(rowColumns(rng, rng.int(2, 3)).map((c) => node(0, c, 'combat')));
    // Rangées 1–4 : mélange, combats majoritaires.
    let elites = 0;
    let treasures = 0;
    const specials = new Map();
    for (let r = 1; r < HALT_ROW; r++) {
        const row = [];
        for (const c of rowColumns(rng, rng.int(2, 3))) {
            const inRow = new Set(row.map((n) => n.kind));
            const allowed = MID_WEIGHTS.filter(([kind]) => {
                if (kind === 'elite')
                    return r >= 2 && elites < MAX_ELITES && !inRow.has('elite');
                if (kind === 'treasure')
                    return treasures < MAX_TREASURES;
                if (SPECIAL_ROOMS.includes(kind))
                    return (specials.get(kind) ?? 0) < MAX_SPECIAL_ROOMS && !inRow.has(kind);
                // Pas deux fois le même lieu non-combat dans une rangée.
                return kind === 'combat' || !inRow.has(kind);
            });
            const kind = weightedPick(rng, allowed, ([, w]) => w)?.[0] ?? 'combat';
            if (kind === 'elite')
                elites++;
            if (kind === 'treasure')
                treasures++;
            if (SPECIAL_ROOMS.includes(kind))
                specials.set(kind, (specials.get(kind) ?? 0) + 1);
            row.push(node(r, c, kind));
        }
        rows.push(row);
    }
    enforceMidRules(rng, rows);
    addExtraElites(rng, rows, extraElites);
    // Rangée 5 : halte avant le boss (lieux distincts). Sans sanctuaire sur la carte, il peut remplacer l'autel.
    const hasSanctuary = rows.some((row) => row.some((n) => n.kind === 'sanctuary'));
    const haltPool = ['shop', 'forge', !hasSanctuary && rng.chance(HALT_SANCTUARY_CHANCE) ? 'sanctuary' : 'event'];
    const haltKinds = rng.shuffle(haltPool);
    rows.push(rowColumns(rng, rng.int(2, 3)).map((c, i) => node(HALT_ROW, c, haltKinds[i])));
    // Rangée 6 : le boss, au centre.
    rows.push([node(BOSS_ROW, 1, 'boss')]);
    return rows;
}
/** Carte du Puits (tier 4) : 4 rangées courtes. */
function finalRows(rng, node) {
    const first = rowColumns(rng, rng.int(2, 3));
    const eliteAt = rng.int(0, first.length - 1);
    const pause = rng.shuffle(['sanctuary', 'shop']);
    return [
        first.map((c, i) => node(0, c, i === eliteAt ? 'elite' : 'combat')),
        rowColumns(rng, 2).map((c, i) => node(1, c, pause[i])),
        rowColumns(rng, 2).map((c) => node(2, c, 'elite')),
        [node(FINAL_MAP_ROWS - 1, 1, 'boss')],
    ];
}
/** Rangées 1–4 : au moins une boutique en rangée 2–4, et assez de combats. */
function enforceMidRules(rng, rows) {
    const mids = rows.slice(1, HALT_ROW).flat();
    if (!mids.some((n) => n.row >= 2 && n.kind === 'shop')) {
        const candidates = mids.filter((n) => n.row >= 2 && n.kind !== 'elite' && n.kind !== 'treasure');
        const target = candidates.length > 0 ? rng.pick(candidates) : rng.pick(mids.filter((n) => n.row >= 2));
        target.kind = 'shop';
    }
    // Combats majoritaires : au moins 40 % des nœuds intermédiaires.
    const minCombats = Math.ceil(mids.length * 0.4);
    const guaranteedShop = mids.find((n) => n.row >= 2 && n.kind === 'shop');
    const convertibleKinds = ['event', 'forge', 'shop', 'gamble', 'cursed'];
    while (mids.filter((n) => n.kind === 'combat').length < minCombats) {
        const convertible = mids.filter((n) => convertibleKinds.includes(n.kind) && n !== guaranteedShop);
        if (convertible.length === 0)
            break;
        rng.pick(convertible).kind = 'combat';
    }
}
/**
 * v2 : élites imposées par les cercles (mods.extraElites), en rangées 2–4. On convertit d'abord
 * un combat d'une rangée sans élite, puis n'importe quel combat, puis un lieu (jamais la boutique).
 */
function addExtraElites(rng, rows, extra) {
    for (let k = 0; k < extra; k++) {
        const mids = rows.slice(2, HALT_ROW).flat();
        const eliteRows = new Set(mids.filter((n) => n.kind === 'elite').map((n) => n.row));
        let candidates = mids.filter((n) => n.kind === 'combat' && !eliteRows.has(n.row));
        if (candidates.length === 0)
            candidates = mids.filter((n) => n.kind === 'combat');
        if (candidates.length === 0)
            candidates = mids.filter((n) => n.kind !== 'elite' && n.kind !== 'shop');
        if (candidates.length === 0)
            return;
        rng.pick(candidates).kind = 'elite';
    }
}
/**
 * Relie deux rangées. On énumère tous les ensembles d'arêtes valides (colonnes à ±1,
 * 1–2 sorties par nœud, au moins une entrée par nœud d'arrivée) et on en tire un,
 * en préférant ceux sans croisement. Petits effectifs (≤ 7 arêtes possibles) : 127 cas au plus.
 */
function linkRows(rng, from, to) {
    const pairs = [];
    for (const a of from)
        for (const b of to)
            if (Math.abs(a.col - b.col) <= 1)
                pairs.push([a, b]);
    const plain = [];
    const crossing = [];
    for (let mask = 1; mask < 1 << pairs.length; mask++) {
        const edges = pairs.filter((_, i) => mask & (1 << i));
        const outOk = from.every((a) => {
            const out = edges.filter(([x]) => x === a).length;
            return out >= 1 && out <= 2;
        });
        const inOk = to.every((b) => edges.some(([, y]) => y === b));
        if (!outOk || !inOk)
            continue;
        const crosses = edges.some(([a, b]) => edges.some(([c, d]) => a.col < c.col && b.col > d.col));
        (crosses ? crossing : plain).push(edges);
    }
    const options = plain.length > 0 ? plain : crossing;
    // Toujours non vide : chaque rangée a ≥ 2 nœuds parmi 3 colonnes (ou 1 boss au centre).
    for (const [a, b] of rng.pick(options))
        a.next.push(b.id);
    for (const a of from)
        a.next.sort();
}
/** Nœuds sur lesquels le joueur peut aller maintenant (rangée 0 au départ, sinon `next` du nœud courant). */
export function reachableNodes(run) {
    const cur = currentNode(run);
    if (!cur)
        return run.map.nodes.filter((n) => n.row === 0);
    return run.map.nodes.filter((n) => cur.next.includes(n.id));
}
// ───────────────────────────── Nœuds ─────────────────────────────
/**
 * Entre dans un nœud atteignable : lance le combat, ouvre la boutique, la forge, l'évènement,
 * le coffre, et (v2) le coffre maudit, le sanctuaire ou le tripot.
 */
export function enterNode(run, nodeId) {
    if (run.phase !== 'map')
        return;
    const target = reachableNodes(run).find((n) => n.id === nodeId);
    if (!target)
        return;
    target.visited = true;
    run.currentNodeId = target.id;
    switch (target.kind) {
        case 'combat':
        case 'elite':
        case 'boss': {
            const def = getBiome(run.map.biome);
            const enemyId = target.enemyId ?? (target.kind === 'boss' ? def.enemies.boss : runRng(run).pick(def.enemies.normal));
            markSeen(run, 'enemies', enemyId);
            run.phase = 'combat';
            // L'affixe d'élite est lu par le moteur sur le nœud courant (MapNode.affix).
            run.combat = startCombat(run, enemyId);
            break;
        }
        case 'shop':
            run.shop = { offers: generateShopOffers(run), rerollCost: SHOP_REROLL_START };
            run.phase = 'shop';
            break;
        case 'forge':
            run.forge = { uses: 0, traitOffers: drawTraitOffers(run) };
            run.phase = 'forge';
            break;
        case 'event': {
            const eventId = target.eventId ?? runRng(run).pick(Object.keys(EVENTS));
            run.event = { eventId, result: null };
            run.phase = 'event';
            break;
        }
        case 'treasure': {
            const rng = runRng(run);
            const relic = drawRelic(run, rng);
            run.treasure = relic ? offer(run, 'relic', relic, false) : offer(run, 'grimoire', drawGrimoire(rng), false);
            run.phase = 'treasure';
            break;
        }
        case 'cursed': {
            const rng = runRng(run);
            const relic = drawRelic(run, rng, new Set(), CURSED_RARITY_WEIGHTS);
            const curseIds = Object.keys(RUN_CURSES);
            run.cursed = {
                offer: relic ? offer(run, 'relic', relic, false) : offer(run, 'grimoire', drawGrimoire(rng), false),
                curseId: curseIds.length > 0 ? rng.pick(curseIds) : '',
                taken: null,
            };
            run.phase = 'cursed';
            break;
        }
        case 'sanctuary':
            run.sanctuary = { used: null, result: null };
            run.phase = 'sanctuary';
            break;
        case 'gamble':
            run.gamble = { stakes: gambleStakes(run.gold), target: gambleTarget(run), result: null, lastStake: 0 };
            run.phase = 'gamble';
            break;
    }
}
/** Phases de lieu qu'on quitte par leaveNode. */
const LEAVABLE = ['shop', 'forge', 'event', 'treasure', 'cursed', 'sanctuary', 'gamble'];
/**
 * Quitte boutique / forge / évènement / coffre / coffre maudit / sanctuaire / tripot → carte.
 * Quitter un coffre maudit sans décider vaut refus.
 */
export function leaveNode(run) {
    if (!LEAVABLE.includes(run.phase))
        return;
    run.shop = null;
    run.forge = null;
    run.event = null;
    run.treasure = null;
    run.cursed = null;
    run.sanctuary = null;
    run.gamble = null;
    run.phase = 'map';
}
/** v2 : mises du tripot, en fraction de l'or détenu (arrondies, min 1, sans doublon, croissantes). */
export function gambleStakes(gold) {
    const g = Math.max(0, Math.floor(gold));
    return [...new Set(GAMBLE_STAKE_RATIOS.map((r) => Math.max(1, Math.round(g * r))))].sort((a, b) => a - b);
}
/** v2 : cible du tripot selon le tier du biome courant. */
export function gambleTarget(run) {
    const tier = getBiome(run.map.biome).tier;
    return GAMBLE_TARGETS[tier] ?? GAMBLE_TARGETS[1];
}
/** v2 : 3 traits distincts tirés du registre TRAITS (repli : DIE_TRAITS si le registre est vide). */
function drawTraitOffers(run) {
    const ids = Object.keys(TRAITS);
    const pool = ids.length > 0 ? ids : [...DIE_TRAITS];
    return runRng(run).shuffle([...pool]).slice(0, 3);
}
// ───────────────────────────── Fin de combat, récompenses ─────────────────────────────
/** 3 offres parmi relique / dé / grimoire / rune, dont une relique si possible. */
function rollChoices(run, rng) {
    const used = new Set();
    const out = [];
    const push = (kind, refId) => {
        used.add(`${kind}:${refId}`);
        out.push(offer(run, kind, refId, false));
    };
    const excl = (kind) => new Set([...used].filter((k) => k.startsWith(`${kind}:`)).map((k) => k.slice(kind.length + 1)));
    const firstRelic = drawRelic(run, rng);
    if (firstRelic)
        push('relic', firstRelic);
    const kinds = [
        ['relic', 25],
        ['die', 30],
        ['grimoire', 25],
        ['rune', 20],
    ];
    let guard = 0;
    while (out.length < 3 && guard++ < 50) {
        const kind = weightedPick(rng, kinds, ([, w]) => w)[0];
        const refId = drawOfKind(run, rng, kind, excl(kind));
        if (refId)
            push(kind, refId);
    }
    return out;
}
/** Récompense de boss : 3 reliques, rares favorisées (complétées par des grimoires si le pool est épuisé). */
function rollBossChoices(run, rng) {
    const out = [];
    const taken = new Set();
    for (let i = 0; i < 3; i++) {
        const id = drawRelic(run, rng, taken, BOSS_RARITY_WEIGHTS);
        if (!id)
            break;
        taken.add(id);
        out.push(offer(run, 'relic', id, false));
    }
    const pages = new Set();
    while (out.length < 3) {
        const k = drawGrimoire(rng, pages);
        pages.add(k);
        out.push(offer(run, 'grimoire', k, false));
    }
    return out;
}
/**
 * À appeler quand combat.phase vaut 'won', 'lost' ou (tripot) 'wagerLost'.
 * Tripot (combat.wager) : 'won' → or += 2 × mise ; sinon mise perdue ; retour au tripot
 *   (phase 'gamble'), jamais de défaite de run.
 * won : traits vitrail (bris), onCombatWon, or (÷2 sous halfGold) + intérêts (plafond mods.interestCap),
 *       cendres × mods.cendresMult, malédictions de run décomptées, choix → phase 'reward'.
 *       Boss du biome final (tier 4) → phase 'victory' (+ recordRunEnd).
 * lost : phase 'defeat' (+ recordRunEnd, les cendres portées sont perdues).
 */
export function finishCombat(run, meta) {
    const combat = run.combat;
    if (!combat || (combat.phase !== 'won' && combat.phase !== 'lost' && combat.phase !== 'wagerLost'))
        return;
    if (combat.wager) {
        finishWager(run, combat.phase === 'won', combat.wager.stake);
        return;
    }
    if (combat.phase === 'wagerLost')
        return; // incohérent hors tripot : on ne touche à rien
    if (combat.phase === 'lost') {
        run.stats.cendresAtEnd = run.cendres;
        run.cendres = 0;
        run.phase = 'defeat';
        run.combat = null;
        run.reward = null;
        recordRunEnd(meta, run, false);
        return;
    }
    const rng = runRng(run);
    const mods = runMods(run);
    const def = getEnemy(combat.enemy.defId);
    const node = currentNode(run);
    const kind = node && (node.kind === 'combat' || node.kind === 'elite' || node.kind === 'boss')
        ? node.kind
        : def.tier === 'normal' ? 'combat' : def.tier;
    // 1. Dés vitrail : 1 chance sur 6 de se briser s'ils ont marqué.
    const broken = [];
    for (const slot of new Set(combat.vitrailUsed)) {
        const die = run.dice[slot];
        if (!die || !rng.chance(1 / 6))
            continue;
        broken.push(DICE[die.defId]?.name ?? 'Dé');
        run.dice[slot] = makeDie(run, BASIC_DIE_ID);
    }
    // 2. Reliques « fin de combat gagné ».
    let bonusGold = 0;
    for (const relic of run.relics) {
        const delta = RELICS[relic.defId]?.onCombatWon?.({ run, combat, relic });
        if (!delta)
            continue;
        if (delta.gold)
            bonusGold += delta.gold;
        if (delta.heal)
            heal(run, delta.heal);
    }
    // 3. Or du combat (÷2 sous malédiction halfGold), puis intérêts calculés sur l'or détenu après ajout.
    const baseGold = rng.int(def.gold[0], def.gold[1]);
    let combatGold = baseGold + bonusGold;
    if (runCurseValue(run, 'halfGold') > 0)
        combatGold = Math.floor(combatGold / 2);
    run.gold += combatGold;
    const interest = Math.max(0, Math.min(mods.interestCap, Math.floor(run.gold / INTEREST_STEP)));
    run.gold += interest;
    // 4. Cendres et stats.
    const cendres = Math.round(def.cendres * mods.cendresMult);
    run.cendres += cendres;
    run.stats.combatsWon += 1;
    if (kind === 'elite')
        run.stats.elitesWon += 1;
    if (kind === 'boss')
        run.stats.bossesWon += 1;
    markSeen(run, 'enemies', def.id);
    // 5. Malédictions de run : un combat gagné de plus.
    tickRunCurses(run);
    run.combat = null;
    if (kind === 'boss') {
        run.hp = run.maxHp;
        if (isFinalBiome(run)) {
            // Victoire : les cendres portées sont déposées d'office.
            run.stats.cendresAtEnd = run.cendres;
            meta.cendresBank += run.cendres;
            run.cendres = 0;
            saveMeta(meta);
            run.reward = null;
            run.phase = 'victory';
            recordRunEnd(meta, run, true);
            return;
        }
    }
    const choices = kind === 'boss' ? rollBossChoices(run, rng) : rollChoices(run, rng);
    const scrollChoices = kind === 'combat' ? [] : [...SCROLL_KINDS];
    run.reward = {
        gold: combatGold,
        interest,
        cendres,
        choices,
        scrollChoices,
        choiceDone: choices.length === 0,
        scrollDone: scrollChoices.length === 0,
        broken,
    };
    run.phase = 'reward';
}
/** v2 : fin d'une partie de taverne. Les PV ne descendent jamais sous 1 (pas de défaite au tripot). */
function finishWager(run, won, stake) {
    if (won)
        run.gold += 2 * stake;
    if (run.gamble) {
        run.gamble.result = won ? 'won' : 'lost';
        run.gamble.lastStake = stake;
    }
    run.hp = Math.max(1, run.hp);
    run.combat = null;
    run.phase = run.gamble ? 'gamble' : 'map';
}
/** v2 : chaque malédiction de run perd un combat restant ; retirée à 0. */
function tickRunCurses(run) {
    if (!run.runCurses)
        return;
    for (const c of run.runCurses)
        c.combatsLeft -= 1;
    run.runCurses = run.runCurses.filter((c) => c.combatsLeft > 0);
}
/** Applique une offre (hors dé, qui demande un slot). false si impossible (emplacements pleins…). */
function grantOffer(run, o) {
    switch (o.kind) {
        case 'relic':
            if (!addRelic(run, o.refId))
                return false;
            markSeen(run, 'relics', o.refId);
            return true;
        case 'rune':
            if (run.runes.length >= run.runeSlots)
                return false;
            run.runes.push(o.refId);
            return true;
        case 'grimoire':
            run.comboLevels[o.refId] += 1;
            return true;
        case 'fiole':
            if (run.fioles.charges >= run.fioles.max)
                return false;
            run.fioles.charges += 1;
            return true;
        case 'scroll':
            applyScroll(run, o.refId);
            return true;
        case 'die':
            return false;
    }
}
function applyScroll(run, kind) {
    run.scrolls[kind] += 1;
    if (kind === 'survie') {
        run.maxHp += SURVIE_HP;
        heal(run, SURVIE_HP);
    }
}
/** Prend l'offre `index` de reward.choices. Un dé → reward.pendingDie (voir chooseDieReplacement). Retourne false si impossible (ex. reliques pleines). */
export function pickReward(run, index) {
    const reward = run.reward;
    if (run.phase !== 'reward' || !reward || reward.choiceDone || reward.pendingDie)
        return false;
    const o = reward.choices[index];
    if (!o || o.sold)
        return false;
    if (o.kind === 'die') {
        reward.pendingDie = o;
        return true;
    }
    if (!grantOffer(run, o))
        return false;
    o.sold = true;
    reward.choiceDone = true;
    return true;
}
/** Remplace le dé du slot donné par reward.pendingDie (slot null = annuler et revenir au choix). */
export function chooseDieReplacement(run, slot) {
    const reward = run.reward;
    if (!reward?.pendingDie)
        return;
    if (slot === null) {
        delete reward.pendingDie;
        return;
    }
    if (!Number.isInteger(slot) || slot < 0 || slot >= run.dice.length)
        return;
    const o = reward.pendingDie;
    run.dice[slot] = makeDie(run, o.refId);
    markSeen(run, 'dice', o.refId);
    o.sold = true;
    delete reward.pendingDie;
    reward.choiceDone = true;
}
export function skipReward(run) {
    if (!run.reward)
        return;
    delete run.reward.pendingDie;
    run.reward.choiceDone = true;
}
export function pickScroll(run, kind) {
    const reward = run.reward;
    if (!reward || reward.scrollDone || !reward.scrollChoices.includes(kind))
        return;
    applyScroll(run, kind);
    reward.scrollDone = true;
}
/** Quitte l'écran de récompense : retour carte, ou phase 'passeur' si c'était le boss. */
export function leaveReward(run) {
    if (run.phase !== 'reward')
        return;
    run.reward = null;
    run.phase = currentNode(run)?.kind === 'boss' && !isFinalBiome(run) ? 'passeur' : 'map';
}
// ───────────────────────────── Boutique ─────────────────────────────
/** 2 reliques, 2 dés, 1 rune, 1 page de grimoire, 1 recharge de fiole (si charges < max). */
function generateShopOffers(run) {
    const rng = runRng(run);
    const offers = [];
    const relics = new Set();
    const dice = new Set();
    for (let i = 0; i < 2; i++) {
        const id = drawRelic(run, rng, relics);
        if (id) {
            relics.add(id);
            offers.push(offer(run, 'relic', id, true));
        }
    }
    for (let i = 0; i < 2; i++) {
        const id = drawDie(run, rng, dice);
        if (id) {
            dice.add(id);
            offers.push(offer(run, 'die', id, true));
        }
    }
    const rune = drawRune(run, rng);
    if (rune)
        offers.push(offer(run, 'rune', rune, true));
    offers.push(offer(run, 'grimoire', drawGrimoire(rng), true));
    if (run.fioles.charges < run.fioles.max)
        offers.push(offer(run, 'fiole', 'fiole', true));
    return offers;
}
/** Achète l'offre `index` de la boutique. Pour un dé, replaceSlot est obligatoire. */
export function buyOffer(run, index, replaceSlot) {
    const shop = run.shop;
    if (run.phase !== 'shop' || !shop)
        return false;
    const o = shop.offers[index];
    if (!o || o.sold || run.gold < o.price)
        return false;
    if (o.kind === 'die') {
        if (replaceSlot === undefined || !Number.isInteger(replaceSlot) || replaceSlot < 0 || replaceSlot >= run.dice.length)
            return false;
        run.dice[replaceSlot] = makeDie(run, o.refId);
        markSeen(run, 'dice', o.refId);
    }
    else if (!grantOffer(run, o)) {
        return false;
    }
    run.gold -= o.price;
    o.sold = true;
    return true;
}
/** Relance la boutique : re-tire les offres non vendues (sauf la fiole). Coût 3, puis +1 à chaque relance. */
export function rerollShop(run) {
    const shop = run.shop;
    if (run.phase !== 'shop' || !shop || run.gold < shop.rerollCost)
        return false;
    run.gold -= shop.rerollCost;
    shop.rerollCost += 1;
    const rng = runRng(run);
    // Les offres restantes ne doivent pas se dupliquer entre elles.
    const kept = (kind) => new Set(shop.offers.filter((o) => o.kind === kind && o.sold).map((o) => o.refId));
    const taken = {
        relic: kept('relic'),
        die: kept('die'),
        rune: kept('rune'),
        grimoire: kept('grimoire'),
    };
    shop.offers = shop.offers.map((o) => {
        if (o.sold || o.kind === 'fiole' || o.kind === 'scroll')
            return o;
        const refId = drawOfKind(run, rng, o.kind, taken[o.kind]);
        if (!refId)
            return o; // pool épuisé : on garde l'offre telle quelle
        taken[o.kind].add(refId);
        return offer(run, o.kind, refId, true);
    });
    return true;
}
// ───────────────────────────── Reliques ─────────────────────────────
/** Prix de revente d'une relique (moitié du prix, arrondi bas, min 1). */
export function relicSellPrice(run, uid) {
    const relic = run.relics.find((r) => r.uid === uid);
    if (!relic)
        return 0;
    const def = RELICS[relic.defId];
    return Math.max(1, Math.floor((def?.price ?? 0) / 2));
}
/** Vend une relique (n'importe où hors combat). */
export function sellRelic(run, uid) {
    if (run.phase === 'combat')
        return;
    const i = run.relics.findIndex((r) => r.uid === uid);
    if (i < 0)
        return;
    run.gold += relicSellPrice(run, uid);
    run.relics.splice(i, 1);
}
/** Défausse une relique sans la vendre (pour libérer un emplacement pendant une récompense). */
export function discardRelic(run, uid) {
    if (run.phase === 'combat')
        return;
    run.relics = run.relics.filter((r) => r.uid !== uid);
}
// ───────────────────────────── Forge, évènement, coffre ─────────────────────────────
/** Prix de la prochaine retouche à la forge (monte à chaque usage), remise mods.forgeDiscount incluse. */
export function forgePrice(run) {
    return adjustPrice(5 + 3 * (run.forge?.uses ?? 0), 1, runMods(run).forgeDiscount);
}
/** Gravures encore possibles pendant cette visite. */
export function forgeUsesLeft(run) {
    return Math.max(0, FORGE_USES - (run.forge?.uses ?? 0));
}
/** Forge : remplace une face d'un dé (compte dans FORGE_USES). Valeur 0 (Joker) interdite à la forge. */
export function forgeSetFace(run, slot, faceIndex, value) {
    if (run.phase !== 'forge' || !run.forge || forgeUsesLeft(run) <= 0)
        return false;
    const die = run.dice[slot];
    if (!die || !Number.isInteger(faceIndex) || faceIndex < 0 || faceIndex >= die.faces.length)
        return false;
    if (!Number.isInteger(value) || value < 1 || value > 6)
        return false;
    if (die.faces[faceIndex] === value)
        return false;
    const price = forgePrice(run);
    if (run.gold < price)
        return false;
    run.gold -= price;
    die.faces[faceIndex] = value;
    run.forge.uses += 1;
    return true;
}
/** Évènement : applique le choix (une seule fois), remplit event.result. */
export function resolveEvent(run, choiceIndex) {
    const state = run.event;
    if (run.phase !== 'event' || !state || state.result !== null)
        return;
    const choice = getEvent(state.eventId).choices[choiceIndex];
    if (!choice)
        return;
    if (choice.available && !choice.available(run))
        return;
    state.result = choice.apply(run, runRng(run));
    run.hp = Math.max(1, Math.min(run.maxHp, run.hp));
    run.gold = Math.max(0, run.gold);
    syncSeen(run);
}
/** Coffre : prend la relique révélée (false si emplacements pleins). */
export function takeTreasure(run) {
    const t = run.treasure;
    if (run.phase !== 'treasure' || !t || t.sold)
        return false;
    if (!grantOffer(run, t))
        return false;
    t.sold = true;
    return true;
}
// ───────────────────────────── Passeur ─────────────────────────────
/** Passeur : dépose les cendres portées dans la banque permanente (meta), sauvegarde meta. */
export function depositCendres(run, meta) {
    if (run.cendres <= 0) {
        // Rien à déposer : le codex est quand même fusionné.
        recordSeen(meta, run);
        saveMeta(meta);
        return;
    }
    meta.cendresBank += run.cendres;
    // `?? 0` : une run sauvegardée avant l'ajout de ce compteur n'a pas le champ.
    run.stats.cendresDeposited = (run.stats.cendresDeposited ?? 0) + run.cendres;
    run.cendres = 0;
    recordSeen(meta, run);
    saveMeta(meta);
}
/** Passeur : part vers le biome suivant (doit être dans BIOMES[courant].next), génère sa carte, recharge les fioles. */
export function chooseNextBiome(run, biome) {
    if (run.phase !== 'passeur')
        return;
    if (!getBiome(run.map.biome).next.includes(biome))
        return;
    run.biomePath.push(biome);
    run.biomeIndex += 1;
    run.map = generateMap(run, biome);
    run.currentNodeId = null;
    run.fioles.charges = run.fioles.max;
    run.phase = 'map';
}
// ───────────────────────────── Fioles ─────────────────────────────
/** PV rendus par une fiole. */
export function fioleHeal(run) {
    return Math.ceil(run.maxHp * FIOLE_HEAL_RATIO);
}
/** v2 : false si une malédiction de run « noFiole » est active. */
export function fiolesBlocked(run) {
    return (run.runCurses?.length ?? 0) > 0 && runCurseValue(run, 'noFiole') > 0;
}
/** Boit une fiole (combat ou carte). Refusée sous malédiction de run noFiole. */
export function useFiole(run) {
    if (run.fioles.charges <= 0 || run.hp <= 0 || run.hp >= run.maxHp)
        return false;
    if (fiolesBlocked(run))
        return false;
    if (run.phase === 'victory' || run.phase === 'defeat')
        return false;
    run.fioles.charges -= 1;
    heal(run, fioleHeal(run));
    return true;
}
// ───────────────────────────── Affichage ─────────────────────────────
/** Nom, description, rareté d'une offre, pour l'UI (résout les registres). */
export function offerInfo(offer) {
    switch (offer.kind) {
        case 'relic': {
            const d = getRelic(offer.refId);
            return { name: d.name, desc: d.desc, rarity: d.rarity };
        }
        case 'die': {
            const d = getDie(offer.refId);
            return { name: d.name, desc: d.desc, rarity: d.rarity };
        }
        case 'rune': {
            const d = getRune(offer.refId);
            return { name: d.name, desc: d.desc, rarity: d.rarity };
        }
        case 'grimoire': {
            const c = COMBOS[offer.refId];
            const gains = [
                c.perLevelPoints ? `+${c.perLevelPoints} points` : '',
                c.perLevelMult ? `+${c.perLevelMult} mult` : '',
            ].filter(Boolean).join(' et ');
            return {
                name: `Page de grimoire : ${c.name}`,
                desc: `Niveau suivant : ${gains} à chaque combinaison « ${c.name} » marquée.`,
                rarity: 'common',
            };
        }
        case 'scroll': {
            const s = SCROLL_INFO[offer.refId];
            return { name: s.name, desc: s.desc, rarity: 'uncommon' };
        }
        case 'fiole':
            return { name: 'Recharge de fiole', desc: 'Rend une charge de fiole.', rarity: 'common' };
    }
}
// ───────────────────────────── v2 : forge (traits), coffre maudit, sanctuaire, tripot ─────────────────────────────
/**
 * Prix d'incrustation d'un trait à la forge : TraitDef.forgePrice + FORGE_TRAIT_STEP par usage
 * de cette forge, puis remise mods.forgeDiscount (arrondi, min 1).
 */
export function forgeTraitPrice(run, trait) {
    const base = TRAITS[trait]?.forgePrice ?? TRAIT_PRICE_FALLBACK;
    return adjustPrice(base + FORGE_TRAIT_STEP * (run.forge?.uses ?? 0), 1, runMods(run).forgeDiscount);
}
/** Forge : incruste un trait proposé (forge.traitOffers) sur le dé du slot (remplace un trait existant ; compte dans FORGE_USES). */
export function forgeApplyTrait(run, slot, trait) {
    const forge = run.forge;
    if (run.phase !== 'forge' || !forge || forgeUsesLeft(run) <= 0)
        return false;
    if (!(forge.traitOffers ?? []).includes(trait))
        return false;
    const die = run.dice[slot];
    if (!die || !Number.isInteger(slot) || die.trait === trait)
        return false;
    const price = forgeTraitPrice(run, trait);
    if (run.gold < price)
        return false;
    run.gold -= price;
    die.trait = trait;
    forge.uses += 1;
    return true;
}
/**
 * Coffre maudit : true = prendre la relique et la malédiction de run ; false = refuser.
 * Retourne false si la décision est impossible (déjà prise, emplacements de relique pleins).
 * Reste en phase 'cursed' pour afficher le résultat ; leaveNode ramène à la carte.
 */
export function resolveCursed(run, take) {
    const state = run.cursed;
    if (run.phase !== 'cursed' || !state || state.taken !== null)
        return false;
    if (!take) {
        state.taken = false;
        return true;
    }
    if (!grantOffer(run, state.offer))
        return false;
    state.offer.sold = true;
    const curse = RUN_CURSES[state.curseId];
    if (curse)
        (run.runCurses ??= []).push({ defId: curse.id, combatsLeft: Math.max(1, curse.combats) });
    state.taken = true;
    return true;
}
/**
 * Sanctuaire (un seul choix) : heal (30 % des PV max), purge (retire toutes les malédictions de run ;
 * refusé s'il n'y en a aucune), fiole (+1 fiole max et une charge). Résultat dans sanctuary.result.
 */
export function sanctuaryChoose(run, choice) {
    const state = run.sanctuary;
    if (run.phase !== 'sanctuary' || !state || state.used !== null)
        return false;
    switch (choice) {
        case 'heal': {
            const before = run.hp;
            heal(run, Math.ceil(run.maxHp * SANCTUARY_HEAL_RATIO));
            state.result = `Vous récupérez ${run.hp - before} PV.`;
            break;
        }
        case 'purge': {
            const n = run.runCurses?.length ?? 0;
            if (n === 0)
                return false;
            run.runCurses = [];
            state.result = n === 1 ? 'La malédiction se lève.' : `Les ${n} malédictions se lèvent.`;
            break;
        }
        case 'fiole':
            run.fioles.max += 1;
            run.fioles.charges += 1;
            state.result = `Une fiole de plus : ${run.fioles.charges} / ${run.fioles.max}.`;
            break;
        default:
            return false;
    }
    state.used = choice;
    return true;
}
/**
 * Tripot : paie la mise gamble.stakes[stakeIndex] et lance une partie de taverne (startWager).
 * Une seule partie par tripot. Fin de partie gérée par finishCombat (retour en phase 'gamble').
 */
export function startGamble(run, stakeIndex) {
    const state = run.gamble;
    if (run.phase !== 'gamble' || !state || state.result !== null)
        return false;
    const stake = state.stakes[stakeIndex];
    if (stake === undefined || stake <= 0 || run.gold < stake)
        return false;
    run.gold -= stake;
    state.lastStake = stake;
    run.combat = startWager(run, stake, state.target);
    run.phase = 'combat';
    return true;
}

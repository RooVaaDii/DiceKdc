/**
 * Intégrité du contenu de construction : dés, traits, reliques, runes, héritages, malédictions
 * de run, déblocages. Registres cohérents entre eux (clés, références croisées, déblocages)
 * et hooks qui ne lèvent pas sur un contexte factice.
 *
 * Les ennemis, biomes et évènements (contenu du monde) sont couverts par tests/world.test.ts.
 * Les hooks sont testés sur un RunState construit à la main (indépendant de newRun).
 */
import { describe, expect, it } from './ossuaire-expect.js';
import { BASIC_DIE_ID, COMBOS, CURSES, DEFAULT_HERITAGE, DICE, HERITAGES, RELICS, RUNES, RUN_CURSES, TRAITS, UNLOCKS, startingComboLevels, } from '../js/ossuaire/content/index.js';
import { defaultRunMods } from '../js/ossuaire/core/mods.js';
import { COMBO_KINDS, DIE_TRAITS, } from '../js/ossuaire/core/types.js';
const RARITIES = ['common', 'uncommon', 'rare'];
const RUN_CURSE_KINDS = ['bustDamage', 'enemyStrength', 'noFiole', 'halfGold', 'sealed'];
const BIOME_IDS = ['catacombes', 'carrieres', 'egouts', 'scriptorium', 'jardins', 'clocher', 'forteresse', 'cathedrale', 'puits'];
const DELTA_KEYS = ['points', 'mult', 'xmult', 'gold', 'heal', 'guard', 'poison', 'text'];
function keyMatchesId(reg) {
    return Object.entries(reg)
        .filter(([key, def]) => key !== def.id)
        .map(([key]) => key);
}
// ───────────── Fixtures (RunState / CombatState construits à la main) ─────────────
function makeDie(uid, defId) {
    const def = DICE[defId];
    return { uid: `d${uid}`, defId, faces: [...def.faces], ...(def.trait ? { trait: def.trait } : {}) };
}
/** Run factice : dés variés (traits différents), une malédiction de run, or et PV moyens. */
function fakeRun(diceIds = ['os', 'cigue', 'dime', 'lune', 'cloche', 'vitrail']) {
    return {
        seed: 1,
        rngState: 1,
        uidCounter: 100,
        hp: 40,
        maxHp: 60,
        gold: 25,
        cendres: 0,
        fioles: { charges: 2, max: 2 },
        dice: diceIds.map((id, i) => makeDie(i, id)),
        relics: [],
        relicSlots: 5,
        runes: [],
        runeSlots: 2,
        comboLevels: { ...startingComboLevels(), triple: 3 },
        scrolls: { brutalite: 0, tactique: 0, survie: 0 },
        biomeIndex: 0,
        biomePath: ['catacombes'],
        map: { biome: 'catacombes', nodes: [], rows: 7 },
        currentNodeId: null,
        phase: 'combat',
        combat: null,
        reward: null,
        shop: null,
        event: null,
        forge: null,
        treasure: null,
        cursed: null,
        sanctuary: null,
        gamble: null,
        heritage: DEFAULT_HERITAGE,
        cercle: 0,
        mods: defaultRunMods(),
        runCurses: [{ defId: Object.keys(RUN_CURSES)[0] ?? 'x', combatsLeft: 2 }],
        seen: { relics: [], dice: [], enemies: [] },
        stats: { combatsWon: 0, elitesWon: 0, bossesWon: 0, busts: 0, bestHit: 0, totalDamage: 0, hotDice: 0, cendresDeposited: 0, cendresAtEnd: 0 },
        pool: { relics: [], dice: [], runes: [] },
    };
}
function fakeCombat(run, combos) {
    const dice = run.dice.map((_, slot) => ({
        slot,
        value: slot === 0 ? 0 : ((slot % 6) + 1),
        state: slot < 3 ? 'set' : 'table',
        rollId: 1,
    }));
    const combat = {
        enemy: {
            defId: 'fx',
            hp: 500,
            maxHp: 500,
            shield: 50,
            strength: 3,
            intentIndex: 0,
            poison: 7,
            phase: 1,
            affix: null,
            passive: null,
            turnsPlayed: 1,
        },
        dice,
        phase: 'selecting',
        turn: {
            points: 1200,
            mult: 2,
            xmult: 1,
            combos,
            vitrailScored: [],
            rolls: 4,
            hotDice: 1,
            graceUsed: false,
        },
        turnNumber: 2,
        playerGuard: 0,
        grace: 0,
        activeCurses: [],
        pendingCurses: [],
        lastEvents: [],
        lastDamage: null,
        lastEnemyHit: null,
        log: [],
        vitrailUsed: [],
        totalDamage: 0,
        wager: null,
        banks: 1,
        phaseShift: null,
    };
    run.combat = combat;
    return combat;
}
/** Un exemplaire de chaque combinaison, pour exercer toutes les branches des hooks. */
function sampleCombos() {
    return COMBO_KINDS.map((kind) => ({
        kind,
        face: kind === 'one' ? 1 : kind === 'five' ? 5 : 6,
        dice: [0, 1, 2],
        points: 100,
        mult: COMBOS[kind].baseMult,
    }));
}
/** Appelle tous les hooks d'une relique sur un contexte, dans l'ordre d'un combat. */
function runAllHooks(id, ctx, combos) {
    const def = RELICS[id];
    const out = [];
    out.push(def.onCombatStart?.(ctx));
    out.push(def.onTurnStart?.(ctx));
    for (const combo of combos)
        out.push(def.onCombo?.(ctx, combo, ctx.combat.dice.slice(0, 3)));
    out.push(def.onHotDice?.(ctx));
    out.push(def.onBust?.(ctx));
    out.push(def.onBank?.(ctx));
    out.push(def.onCombatWon?.(ctx));
    return out;
}
function expectValidDeltas(id, results) {
    for (const r of results) {
        if (r === undefined)
            continue;
        expect(typeof r, id).toBe('object');
        for (const [k, v] of Object.entries(r)) {
            expect(DELTA_KEYS, `${id} : clé ${k}`).toContain(k);
            if (typeof v === 'number')
                expect(Number.isFinite(v), `${id}.${k}`).toBe(true);
            if (k === 'xmult')
                expect(v, `${id} xmult`).toBeGreaterThanOrEqual(1);
        }
    }
}
// ───────────── Registres ─────────────
describe('registres : clé = id', () => {
    it.each([
        ['DICE', DICE],
        ['RELICS', RELICS],
        ['RUNES', RUNES],
        ['UNLOCKS', UNLOCKS],
        ['CURSES', CURSES],
        ['TRAITS', TRAITS],
        ['HERITAGES', HERITAGES],
        ['RUN_CURSES', RUN_CURSES],
    ])('%s', (_name, reg) => {
        expect(Object.keys(reg).length).toBeGreaterThan(0);
        expect(keyMatchesId(reg)).toEqual([]);
    });
    it('COMBOS couvre toutes les combinaisons, clé = kind', () => {
        for (const kind of COMBO_KINDS)
            expect(COMBOS[kind]?.kind).toBe(kind);
    });
    it('cibles de volume v2 (DESIGN §9.9)', () => {
        expect(Object.keys(DICE).length).toBeGreaterThanOrEqual(28);
        expect(Object.keys(RELICS).length).toBeGreaterThanOrEqual(42);
        expect(Object.keys(RUNES).length).toBeGreaterThanOrEqual(10);
        expect(Object.keys(HERITAGES)).toHaveLength(6);
        expect(Object.keys(RUN_CURSES).length).toBeGreaterThanOrEqual(6);
        expect(Object.keys(UNLOCKS).length).toBeGreaterThanOrEqual(33);
    });
});
// ───────────── Traits ─────────────
describe('traits', () => {
    it('les 10 traits sont définis, avec nom, description et prix d’incrustation 8–30', () => {
        expect(Object.keys(TRAITS).sort()).toEqual([...DIE_TRAITS].sort());
        for (const t of DIE_TRAITS) {
            const def = TRAITS[t];
            expect(def.id).toBe(t);
            expect(def.name.trim().length, t).toBeGreaterThan(0);
            expect(def.desc.trim().length, t).toBeGreaterThan(0);
            expect(def.forgePrice, t).toBeGreaterThanOrEqual(8);
            // Venin et écorché sont plus chers (docs/BALANCE.md : traits les plus forts mesurés).
            expect(def.forgePrice, t).toBeLessThanOrEqual(30);
        }
    });
    it('chaque trait est porté par au moins un dé disponible d’office', () => {
        const carried = new Set(Object.values(DICE).filter((d) => d.unlockedByDefault).map((d) => d.trait));
        for (const t of DIE_TRAITS)
            expect(carried.has(t), t).toBe(true);
    });
});
// ───────────── Dés ─────────────
describe('dés', () => {
    it('chaque dé a exactement 6 faces entre 0 et 6, une rareté, un prix ≥ 0 et un trait valide', () => {
        for (const die of Object.values(DICE)) {
            expect(die.faces, die.id).toHaveLength(6);
            for (const f of die.faces) {
                expect(Number.isInteger(f), `${die.id} face ${f}`).toBe(true);
                expect(f).toBeGreaterThanOrEqual(0);
                expect(f).toBeLessThanOrEqual(6);
            }
            expect(RARITIES).toContain(die.rarity);
            expect(die.price).toBeGreaterThanOrEqual(0);
            expect(die.name.trim().length).toBeGreaterThan(0);
            if (die.trait)
                expect(DIE_TRAITS, die.id).toContain(die.trait);
        }
    });
    it('chaque description tient en une ou deux phrases, sans répéter les faces ni le trait affichés à côté', () => {
        for (const die of Object.values(DICE)) {
            expect(die.desc.length, die.id).toBeLessThanOrEqual(80);
            expect(die.desc, die.id).not.toMatch(/Faces|Style : /);
        }
    });
    it('pas deux dés identiques (mêmes faces et même trait)', () => {
        const sig = Object.values(DICE).map((d) => `${[...d.faces].sort().join('')}|${d.trait ?? ''}`);
        expect(new Set(sig).size).toBe(sig.length);
    });
    it('le Dé d’os existe, est disponible d’office et vaut 1–6', () => {
        const os = DICE[BASIC_DIE_ID];
        expect(os).toBeDefined();
        expect(os.unlockedByDefault).toBe(true);
        expect([...os.faces].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    });
    it('au moins deux dés Joker et des dés taillés pour les nouvelles combinaisons', () => {
        const jokers = Object.values(DICE).filter((d) => d.faces.includes(0));
        expect(jokers.length).toBeGreaterThanOrEqual(2);
        expect([...DICE.jumeaux.faces].sort()).toEqual([1, 1, 3, 3, 5, 5]);
        expect([...DICE.deux_tours.faces].sort()).toEqual([2, 2, 2, 4, 4, 4]);
    });
});
// ───────────── Héritages ─────────────
describe('héritages', () => {
    it('le Fossoyeur est l’héritage par défaut : 6 Dés d’os, rien d’autre', () => {
        const f = HERITAGES[DEFAULT_HERITAGE];
        expect(f).toBeDefined();
        expect(f.unlockedByDefault).toBe(true);
        expect(f.dice).toEqual(Array(6).fill(BASIC_DIE_ID));
        expect(f.relics).toEqual([]);
        expect(f.runes).toEqual([]);
        expect([f.hpDelta, f.goldDelta, f.fiolesDelta]).toEqual([0, 0, 0]);
        expect(f.mods).toEqual({});
    });
    it('2 héritages jouables d’office, 4 à débloquer', () => {
        const open = Object.values(HERITAGES).filter((h) => h.unlockedByDefault);
        expect(open).toHaveLength(2);
        expect(Object.values(HERITAGES).filter((h) => !h.unlockedByDefault)).toHaveLength(4);
    });
    it.each(Object.keys(HERITAGES))('%s : 6 dés valides, reliques/runes existantes, mods connus', (id) => {
        const h = HERITAGES[id];
        expect(h.dice, id).toHaveLength(6);
        for (const d of h.dice)
            expect(DICE[d], `${id} → dé ${d}`).toBeDefined();
        for (const r of h.relics)
            expect(RELICS[r], `${id} → relique ${r}`).toBeDefined();
        for (const r of h.runes)
            expect(RUNES[r], `${id} → rune ${r}`).toBeDefined();
        expect(h.relics.length).toBeLessThanOrEqual(5);
        expect(h.runes.length).toBeLessThanOrEqual(2);
        expect(h.name.trim().length).toBeGreaterThan(0);
        expect(h.flavor.trim().length).toBeGreaterThan(0);
        expect(h.desc.trim().length).toBeGreaterThan(0);
        const known = Object.keys(defaultRunMods());
        for (const k of Object.keys(h.mods))
            expect(known, `${id} : mod ${k}`).toContain(k);
        // Départ jouable : PV restants > 0, or ≥ 0, au moins une fiole.
        expect(60 + h.hpDelta).toBeGreaterThan(0);
        expect(8 + h.goldDelta).toBeGreaterThanOrEqual(0);
        expect(2 + h.fiolesDelta).toBeGreaterThanOrEqual(1);
    });
});
// ───────────── Malédictions de run ─────────────
describe('malédictions de run', () => {
    it('chaque type est couvert, valeur > 0, levée après 2 à 4 combats', () => {
        const kinds = new Set(Object.values(RUN_CURSES).map((c) => c.kind));
        for (const k of RUN_CURSE_KINDS)
            expect(kinds.has(k), k).toBe(true);
        for (const c of Object.values(RUN_CURSES)) {
            expect(RUN_CURSE_KINDS, c.id).toContain(c.kind);
            expect(c.value, c.id).toBeGreaterThan(0);
            expect(c.combats, c.id).toBeGreaterThanOrEqual(2);
            expect(c.combats, c.id).toBeLessThanOrEqual(4);
            expect(c.name.trim().length).toBeGreaterThan(0);
            expect(c.desc, c.id).toContain(String(c.combats));
        }
    });
});
// ───────────── Déblocages ─────────────
describe('déblocages', () => {
    it('chaque déblocage pointe vers une déf existante, verrouillée par défaut ; coût 15–200', () => {
        for (const u of Object.values(UNLOCKS)) {
            expect(u.cost, u.id).toBeGreaterThanOrEqual(15);
            expect(u.cost, u.id).toBeLessThanOrEqual(200);
            expect(u.name.trim().length, u.id).toBeGreaterThan(0);
            expect(u.desc.trim().length, u.id).toBeGreaterThan(0);
            const g = u.grants;
            if (g.kind === 'relic') {
                expect(RELICS[g.id], u.id).toBeDefined();
                expect(RELICS[g.id].unlockedByDefault, u.id).toBe(false);
            }
            else if (g.kind === 'die') {
                expect(DICE[g.id], u.id).toBeDefined();
                expect(DICE[g.id].unlockedByDefault, u.id).toBe(false);
            }
            else if (g.kind === 'rune') {
                // RuneDef n'a pas d'unlockedByDefault : une rune accordée par un déblocage est verrouillée.
                expect(RUNES[g.id], u.id).toBeDefined();
            }
            else if (g.kind === 'heritage') {
                expect(HERITAGES[g.id], u.id).toBeDefined();
                expect(HERITAGES[g.id].unlockedByDefault, u.id).toBe(false);
            }
            else if (g.kind === 'biome') {
                // L'intégrité des biomes est testée dans world.test.ts : ici, seulement un id du contrat.
                expect(BIOME_IDS, u.id).toContain(g.id);
                expect(g.id, u.id).not.toBe('catacombes');
            }
            else {
                expect(g.amount, u.id).toBeGreaterThan(0);
                if (g.bonus === 'startDie') {
                    expect(g.dieId && DICE[g.dieId], u.id).toBeTruthy();
                    expect(g.dieId).not.toBe(BASIC_DIE_ID);
                }
            }
        }
    });
    it('un seul déblocage par déf accordée', () => {
        const keys = Object.values(UNLOCKS)
            .filter((u) => u.grants.kind !== 'startBonus')
            .map((u) => `${u.grants.kind}:${u.grants.id}`);
        expect(new Set(keys).size).toBe(keys.length);
    });
    it('les prérequis existent, ne forment pas de cycle, arbres courts (profondeur ≤ 3)', () => {
        for (const u of Object.values(UNLOCKS)) {
            for (const req of u.requires ?? [])
                expect(UNLOCKS[req], `${u.id} requiert ${req}`).toBeDefined();
        }
        const depth = new Map();
        const visiting = new Set();
        const visit = (id) => {
            const known = depth.get(id);
            if (known !== undefined)
                return known;
            expect(visiting.has(id), `cycle via ${id}`).toBe(false);
            visiting.add(id);
            const d = 1 + Math.max(0, ...(UNLOCKS[id].requires ?? []).map(visit));
            visiting.delete(id);
            depth.set(id, d);
            return d;
        };
        for (const id of Object.keys(UNLOCKS))
            expect(visit(id), id).toBeLessThanOrEqual(3);
    });
    it('chaque déf verrouillée (dé, relique, héritage) est accordée par un déblocage', () => {
        const granted = (kind) => new Set(Object.values(UNLOCKS).flatMap((u) => (u.grants.kind === kind ? [u.grants.id] : [])));
        const relics = granted('relic');
        const dice = granted('die');
        const heritages = granted('heritage');
        expect(Object.values(RELICS).filter((d) => !d.unlockedByDefault && !relics.has(d.id)).map((d) => d.id)).toEqual([]);
        expect(Object.values(DICE).filter((d) => !d.unlockedByDefault && !dice.has(d.id)).map((d) => d.id)).toEqual([]);
        expect(Object.values(HERITAGES).filter((h) => !h.unlockedByDefault && !heritages.has(h.id)).map((h) => h.id)).toEqual([]);
    });
    it('les Carrières de craie sont accordées par un déblocage', () => {
        const biomes = Object.values(UNLOCKS).flatMap((u) => (u.grants.kind === 'biome' ? [u.grants.id] : []));
        expect(biomes).toContain('carrieres');
    });
    it('coût total échelonné pour ~25–40 runs', () => {
        const total = Object.values(UNLOCKS).reduce((s, u) => s + u.cost, 0);
        expect(total).toBeGreaterThanOrEqual(2000);
        expect(total).toBeLessThanOrEqual(3500);
        // Au moins 4 achats accessibles dès la première run (≤ 40 cendres, sans prérequis).
        const cheap = Object.values(UNLOCKS).filter((u) => u.cost <= 40 && !(u.requires ?? []).length);
        expect(cheap.length).toBeGreaterThanOrEqual(4);
    });
    it('il reste assez de contenu tirable sans aucun déblocage', () => {
        const relics = Object.values(RELICS).filter((d) => d.unlockedByDefault);
        const dice = Object.values(DICE).filter((d) => d.unlockedByDefault && d.id !== BASIC_DIE_ID);
        const lockedRunes = new Set(Object.values(UNLOCKS).flatMap((u) => (u.grants.kind === 'rune' ? [u.grants.id] : [])));
        expect(relics.length).toBeGreaterThanOrEqual(20);
        expect(dice.length).toBeGreaterThanOrEqual(12);
        expect(Object.keys(RUNES).filter((id) => !lockedRunes.has(id)).length).toBeGreaterThanOrEqual(6);
        for (const r of RARITIES)
            expect(relics.some((d) => d.rarity === r), `relique ${r}`).toBe(true);
    });
});
// ───────────── Reliques ─────────────
describe('reliques', () => {
    it('chaque relique : rareté, prix, nom et description valides', () => {
        for (const r of Object.values(RELICS)) {
            expect(RARITIES, r.id).toContain(r.rarity);
            expect(r.price, r.id).toBeGreaterThan(0);
            expect(r.name.trim().length).toBeGreaterThan(0);
            expect(r.desc.trim().length).toBeGreaterThan(0);
        }
    });
    it('répartition des raretés ≈ 20 / 15 / 10 et ~15 verrouillées', () => {
        const by = (r) => Object.values(RELICS).filter((d) => d.rarity === r).length;
        expect(by('common')).toBeGreaterThanOrEqual(18);
        expect(by('uncommon')).toBeGreaterThanOrEqual(13);
        expect(by('rare')).toBeGreaterThanOrEqual(8);
        const locked = Object.values(RELICS).filter((d) => !d.unlockedByDefault).length;
        expect(locked).toBeGreaterThanOrEqual(12);
        expect(locked).toBeLessThanOrEqual(18);
    });
    it('au moins une relique par hook v2 et par famille (poison, trois paires, deux brelans, dés brûlants)', () => {
        const defs = Object.values(RELICS);
        expect(defs.some((r) => r.onHotDice)).toBe(true);
        const run = fakeRun();
        const combat = fakeCombat(run, []);
        const fire = (kind) => defs.filter((r) => {
            const relic = { uid: 'x', defId: r.id, counter: 0 };
            const res = r.onCombo?.({ run, combat, relic }, { kind, dice: [0, 1, 2, 3, 4, 5], points: 750, mult: 3 }, combat.dice);
            return res !== undefined;
        }).length;
        expect(fire('threePairs')).toBeGreaterThanOrEqual(2);
        expect(fire('twoTriples')).toBeGreaterThanOrEqual(2);
        const poison = defs.filter((r) => [r.onBank, r.onCombatStart].some((h) => {
            const res = h?.({ run, combat, relic: { uid: 'x', defId: r.id, counter: 0 } });
            return !!res && (res.poison ?? 0) > 0;
        }));
        expect(poison.length).toBeGreaterThanOrEqual(3);
    });
    it.each(Object.keys(RELICS))('relique %s : hooks appelables, deltas valides, ne mutent que le compteur', (id) => {
        const run = fakeRun();
        const relic = { uid: 'r-test', defId: id, counter: 0 };
        run.relics.push(relic);
        const combos = sampleCombos();
        const combat = fakeCombat(run, combos);
        const ctx = { run, combat, relic };
        const before = JSON.stringify({ ...run, relics: [] });
        let results = [];
        expect(() => {
            results = runAllHooks(id, ctx, combos);
            // Second passage : compteur non nul, PV bas, beaucoup d'or, ennemi sans poison.
            run.hp = 5;
            run.gold = 120;
            combat.enemy.poison = 0;
            results.push(...runAllHooks(id, ctx, combos));
            run.hp = 40;
            run.gold = 25;
            combat.enemy.poison = 7;
        }).not.toThrow();
        expectValidDeltas(id, results);
        expect(Number.isFinite(relic.counter)).toBe(true);
        // Seul ctx.relic.counter a pu bouger.
        expect(JSON.stringify({ ...run, relics: [] }), id).toBe(before);
        expect(Object.keys(relic).sort()).toEqual(['counter', 'defId', 'uid']);
    });
    it.each(Object.keys(RELICS))('relique %s : hooks déterministes', (id) => {
        const play = () => {
            const run = fakeRun();
            const relic = { uid: 'r', defId: id, counter: 0 };
            const combat = fakeCombat(run, sampleCombos());
            return JSON.stringify([runAllHooks(id, { run, combat, relic }, sampleCombos()), relic.counter]);
        };
        expect(play()).toBe(play());
    });
    it('onHotDice : Mèche courte, Tison éternel et Cœur de fournaise', () => {
        const run = fakeRun();
        const combat = fakeCombat(run, []);
        const relic = { uid: 'r', defId: 'tison', counter: 0 };
        expect(RELICS.meche.onHotDice?.({ run, combat, relic })).toEqual({ points: 150 });
        expect(RELICS.fournaise.onHotDice?.({ run, combat, relic })).toEqual({ xmult: 1.5 });
        RELICS.tison.onHotDice?.({ run, combat, relic });
        RELICS.tison.onHotDice?.({ run, combat, relic });
        expect(relic.counter).toBe(2);
        expect(RELICS.tison.onBank?.({ run, combat, relic })).toEqual({ mult: 1 });
    });
    it('reliques à traits : comptent les dés du trait dans run.dice', () => {
        const run = fakeRun(['cigue', 'cigue', 'vipere', 'os', 'os', 'dime']);
        const combat = fakeCombat(run, []);
        const relic = { uid: 'r', defId: 'mortier', counter: 0 };
        expect(RELICS.mortier.onCombatStart?.({ run, combat, relic })).toEqual({ poison: 6 });
        // 4 dés à trait, plafonné à 2 → +1.
        expect(RELICS.soufflet.onBank?.({ run, combat, relic })).toEqual({ mult: 1 });
        // Traits différents : venin, doré → ×1,05² ≈ ×1,1.
        expect(RELICS.ostensoir.onBank?.({ run, combat, relic })).toEqual({ xmult: 1.1 });
        // Sceau du marchand : le dé doré (slot 5) dans la combinaison.
        const inCombo = combat.dice.filter((d) => d.slot === 5 || d.slot === 3);
        expect(RELICS.sceau_marchand.onCombo?.({ run, combat, relic }, { kind: 'one', dice: [3, 5], points: 100, mult: 0 }, inCombo)).toEqual({ gold: 3 });
    });
    it('reliques de malédictions de run et de poison', () => {
        const run = fakeRun();
        const combat = fakeCombat(run, []);
        const relic = { uid: 'r', defId: 'stigmate', counter: 0 };
        expect(RELICS.stigmate.onBank?.({ run, combat, relic })).toEqual({ mult: 5 });
        run.runCurses = [];
        expect(RELICS.stigmate.onBank?.({ run, combat, relic })).toBeUndefined();
        combat.enemy.poison = 9;
        expect(RELICS.calice_noir.onBank?.({ run, combat, relic })).toEqual({ xmult: 1.6 });
        combat.enemy.poison = 2;
        expect(RELICS.calice_noir.onBank?.({ run, combat, relic })).toEqual({ xmult: 1.3 });
        combat.enemy.poison = 0;
        expect(RELICS.calice_noir.onBank?.({ run, combat, relic })).toBeUndefined();
    });
});
// ───────────── Runes ─────────────
describe('runes', () => {
    it('au moins une rune utilisable après un Farkle et disponible d’office', () => {
        const lockedRunes = new Set(Object.values(UNLOCKS).flatMap((u) => (u.grants.kind === 'rune' ? [u.grants.id] : [])));
        const busted = Object.values(RUNES).filter((r) => r.usableIn.includes('busted') && !lockedRunes.has(r.id));
        expect(busted.length).toBeGreaterThanOrEqual(1);
    });
    it.each(Object.keys(RUNES))('rune %s : use() s’exécute dans chaque phase prévue et renvoie un texte', (id) => {
        const def = RUNES[id];
        expect(def.usableIn.length).toBeGreaterThan(0);
        expect(def.price).toBeGreaterThan(0);
        expect(RARITIES).toContain(def.rarity);
        expect(def.desc.trim().length).toBeGreaterThan(0);
        for (const phase of def.usableIn) {
            const run = fakeRun();
            const combat = fakeCombat(run, []);
            combat.phase = phase;
            const text = def.use(run, combat);
            expect(typeof text).toBe('string');
            expect(text.length).toBeGreaterThan(0);
            expect(run.hp).toBeLessThanOrEqual(run.maxHp);
            expect(combat.enemy.poison).toBeGreaterThanOrEqual(0);
            expect(combat.enemy.strength).toBeGreaterThanOrEqual(0);
        }
    });
    it('effets chiffrés des runes v2', () => {
        const run = fakeRun();
        const combat = fakeCombat(run, []);
        RUNES.rune_cigue.use(run, combat);
        expect(combat.enemy.poison).toBe(11);
        RUNES.rune_givre.use(run, combat);
        expect(combat.enemy.strength).toBe(0);
        RUNES.rune_givre.use(run, combat);
        expect(combat.playerGuard).toBe(8);
        RUNES.rune_echo.use(run, combat);
        expect(combat.turn.points).toBe(2400);
        run.hp = 55;
        RUNES.rune_sang.use(run, combat);
        expect(run.hp).toBe(60);
    });
});

/**
 * Contenu du monde v2 (DESIGN.md §9.2, §9.5, §9.6) : biomes, ennemis, affixes d'élite,
 * cercles et évènements. Vérifie l'intégrité des registres et que chaque choix d'évènement
 * s'applique sans exception sur une run factice.
 */
import { describe, expect, it } from './ossuaire-expect.js';
import { AFFIXES, BIOMES, CERCLES, COMBOS, CURSES, DICE, ENEMIES, EVENTS, RELICS, RUN_CURSES } from '../js/ossuaire/content/index.js';
import { startingComboLevels } from '../js/ossuaire/content/combos.js';
import { defaultRunMods } from '../js/ossuaire/core/mods.js';
import { createRng } from '../js/ossuaire/core/rng.js';
import { COMBO_KINDS, } from '../js/ossuaire/core/types.js';
// ───────────── Outils ─────────────
const PASSIVE_KINDS = ['thorns', 'regen', 'armored', 'vampiric', 'hexer', 'evasive'];
/** Liens attendus (DESIGN.md §9.6). */
const EXPECTED = {
    catacombes: { tier: 1, next: ['egouts', 'scriptorium'] },
    carrieres: { tier: 1, next: ['scriptorium', 'jardins'] },
    egouts: { tier: 2, next: ['clocher', 'forteresse'] },
    scriptorium: { tier: 2, next: ['forteresse', 'cathedrale'] },
    jardins: { tier: 2, next: ['cathedrale', 'clocher'] },
    clocher: { tier: 3, next: ['puits'] },
    forteresse: { tier: 3, next: ['puits'] },
    cathedrale: { tier: 3, next: ['puits'] },
    puits: { tier: 4, next: [] },
};
function checkPattern(pattern, where) {
    expect(pattern.length, where).toBeGreaterThan(0);
    for (const intent of pattern) {
        if (intent.kind === 'curse') {
            expect(CURSES[intent.curse], `${where} : malédiction`).toBeDefined();
        }
        else {
            expect(intent.value, `${where} : ${intent.kind}`).toBeGreaterThan(0);
        }
        if (intent.kind === 'multiAttack')
            expect(intent.hits ?? 0, where).toBeGreaterThan(1);
    }
}
function checkPassive(p, where) {
    expect(PASSIVE_KINDS, where).toContain(p.kind);
    expect(Number.isFinite(p.value) && p.value > 0, `${where} : valeur ${p.value}`).toBe(true);
    if (p.kind === 'armored' || p.kind === 'evasive')
        expect(p.value, where).toBeLessThanOrEqual(75);
    if (p.kind === 'regen')
        expect(p.value, where).toBeLessThanOrEqual(10);
    if (p.kind === 'hexer')
        expect(Number.isInteger(p.value) && p.value >= 1, where).toBe(true);
}
function sampleCombo(kind) {
    const size = { one: 1, five: 1, triple: 3, quad: 4, quint: 5, sext: 6, lowStraight: 5, highStraight: 5, fullStraight: 6, threePairs: 6, twoTriples: 6 };
    return {
        kind,
        face: kind === 'one' ? 1 : kind === 'five' ? 5 : 3,
        dice: Array.from({ length: size[kind] }, (_, i) => i),
        points: 100,
        mult: COMBOS[kind].baseMult,
    };
}
const realEnemies = () => Object.values(ENEMIES).filter((e) => e.id !== 'tenancier' && !e.id.startsWith('fx_'));
/** Run factice v2 complète. `rich` = ressources abondantes (pour exercer les choix). */
function fakeRun(rich) {
    const relicIds = Object.keys(RELICS);
    const dice = Array.from({ length: 6 }, (_, i) => ({ uid: `d${i}`, defId: 'os', faces: [...DICE.os.faces] }));
    return {
        seed: 7,
        rngState: 7,
        uidCounter: 0,
        hp: rich ? 60 : 1,
        maxHp: rich ? 60 : 10,
        gold: rich ? 200 : 0,
        cendres: 0,
        fioles: { charges: rich ? 1 : 2, max: 2 },
        dice,
        relics: rich ? relicIds.slice(0, 2).map((id, i) => ({ uid: `r${i}`, defId: id, counter: 0 })) : [],
        relicSlots: 5,
        runes: [],
        runeSlots: 2,
        comboLevels: startingComboLevels(),
        scrolls: { brutalite: 0, tactique: 0, survie: 0 },
        biomeIndex: 0,
        biomePath: ['catacombes'],
        map: { biome: 'catacombes', nodes: [], rows: 0 },
        currentNodeId: null,
        phase: 'event',
        combat: null,
        reward: null,
        shop: null,
        event: null,
        forge: null,
        treasure: null,
        cursed: null,
        sanctuary: null,
        gamble: null,
        heritage: 'fossoyeur',
        cercle: 0,
        mods: defaultRunMods(),
        runCurses: [],
        seen: { relics: [], dice: [], enemies: [] },
        stats: { combatsWon: 0, elitesWon: 0, bossesWon: 0, busts: 0, bestHit: 0, totalDamage: 0, hotDice: 0, cendresDeposited: 0, cendresAtEnd: 0 },
        pool: { relics: relicIds, dice: Object.keys(DICE), runes: [] },
    };
}
// ───────────── Biomes ─────────────
describe('biomes v2', () => {
    it('les 9 biomes existent, clé = id, avec le bon tier et les liens exacts', () => {
        expect(Object.keys(BIOMES).filter((id) => !id.startsWith('fx_')).sort()).toEqual(Object.keys(EXPECTED).sort());
        for (const [id, exp] of Object.entries(EXPECTED)) {
            const b = BIOMES[id];
            expect(b.id).toBe(id);
            expect(b.tier, id).toBe(exp.tier);
            expect(b.next, id).toEqual(exp.next);
        }
    });
    it('les liens mènent au tier suivant ; seul le tier 4 n’a pas de suite', () => {
        for (const id of Object.keys(EXPECTED)) {
            const b = BIOMES[id];
            if (b.tier === 4) {
                expect(b.next).toEqual([]);
                continue;
            }
            expect(b.next.length, id).toBe(b.tier === 3 ? 1 : 2);
            for (const n of b.next)
                expect(BIOMES[n].tier, `${id} → ${n}`).toBe(b.tier + 1);
        }
    });
    it('chaque biome du tier 2–3 est atteint depuis un tier 1, et tout tier 3 mène au Puits', () => {
        const reached = new Set();
        const queue = ['catacombes', 'carrieres'];
        while (queue.length > 0) {
            const id = queue.shift();
            if (reached.has(id))
                continue;
            reached.add(id);
            queue.push(...BIOMES[id].next);
        }
        expect([...reached].sort()).toEqual(Object.keys(EXPECTED).sort());
    });
    it('chaque biome sauf les Catacombes a une règle valide', () => {
        expect(BIOMES.catacombes.rule).toBeUndefined();
        const ruleIds = new Set();
        for (const id of Object.keys(EXPECTED)) {
            if (id === 'catacombes')
                continue;
            const rule = BIOMES[id].rule;
            expect(rule, id).toBeDefined();
            expect(rule.name.trim().length, id).toBeGreaterThan(0);
            expect(rule.desc.trim().length, id).toBeGreaterThan(0);
            expect(ruleIds.has(rule.id), `règle en double : ${rule.id}`).toBe(false);
            ruleIds.add(rule.id);
            if (rule.curse)
                expect(CURSES[rule.curse], id).toBeDefined();
            expect(rule.curse || rule.scoring || rule.onCombo, `${id} : règle sans effet`).toBeTruthy();
            for (const kind of COMBO_KINDS) {
                const delta = rule.onCombo?.(sampleCombo(kind));
                if (delta)
                    for (const v of Object.values(delta))
                        if (typeof v === 'number')
                            expect(Number.isFinite(v), `${id} ${kind}`).toBe(true);
            }
        }
    });
    it('Jardin des gisants favorise les trois paires, Cathédrale engloutie les suites', () => {
        expect(BIOMES.jardins.rule.onCombo(sampleCombo('threePairs'))).toMatchObject({ mult: 4 });
        expect(BIOMES.cathedrale.rule.onCombo(sampleCombo('lowStraight'))).toMatchObject({ xmult: 1.5 });
        expect(BIOMES.cathedrale.rule.onCombo(sampleCombo('triple'))).toBeUndefined();
    });
    it('teintes hexadécimales distinctes', () => {
        const tints = Object.keys(EXPECTED).map((id) => BIOMES[id].tint);
        for (const t of tints)
            expect(t).toMatch(/^#[0-9a-f]{6}$/i);
        expect(new Set(tints).size).toBe(tints.length);
    });
    it('ennemis : 4–5 normaux, 2 élites, 1 boss, existants et du bon rôle', () => {
        for (const id of Object.keys(EXPECTED)) {
            const { normal, elite, boss } = BIOMES[id].enemies;
            expect(normal.length, id).toBeGreaterThanOrEqual(4);
            expect(normal.length, id).toBeLessThanOrEqual(5);
            expect(elite.length, id).toBe(2);
            for (const e of normal)
                expect(ENEMIES[e]?.tier, `${id} → ${e}`).toBe('normal');
            for (const e of elite)
                expect(ENEMIES[e]?.tier, `${id} → ${e}`).toBe('elite');
            expect(ENEMIES[boss]?.tier, `${id} → ${boss}`).toBe('boss');
        }
    });
    it('chaque biome a son propre boss', () => {
        const bosses = Object.keys(EXPECTED).map((id) => BIOMES[id].enemies.boss);
        expect(new Set(bosses).size).toBe(bosses.length);
    });
    it('le Tenancier n’apparaît dans aucun biome ; tout autre ennemi apparaît dans au moins un', () => {
        const used = new Set(Object.keys(EXPECTED).flatMap((id) => {
            const e = BIOMES[id].enemies;
            return [...e.normal, ...e.elite, e.boss];
        }));
        expect(used.has('tenancier')).toBe(false);
        expect(realEnemies().map((e) => e.id).filter((id) => !used.has(id))).toEqual([]);
    });
});
// ───────────── Ennemis ─────────────
describe('ennemis v2', () => {
    it('environ 60 ennemis', () => {
        expect(realEnemies().length).toBeGreaterThanOrEqual(55);
    });
    it('chaque ennemi : clé = id, PV > 0, motif valide, or et cendres cohérents', () => {
        for (const e of realEnemies()) {
            expect(ENEMIES[e.id]).toBe(e);
            expect(e.hp, e.id).toBeGreaterThan(0);
            checkPattern(e.pattern, e.id);
            expect(e.gold[0], e.id).toBeGreaterThanOrEqual(0);
            expect(e.gold[0], e.id).toBeLessThanOrEqual(e.gold[1]);
            expect(e.cendres, e.id).toBeGreaterThanOrEqual(0);
            expect(e.name.trim().length, e.id).toBeGreaterThan(0);
            expect(e.desc.trim().length, e.id).toBeGreaterThan(0);
            expect(e.glyph.trim().length, e.id).toBeGreaterThan(0);
            if (e.tier !== 'boss')
                expect(e.phase2, e.id).toBeUndefined();
        }
    });
    it('passifs valides, sur environ un ennemi sur trois', () => {
        const all = realEnemies();
        const withPassive = all.filter((e) => e.passive);
        for (const e of withPassive)
            checkPassive(e.passive, e.id);
        const ratio = withPassive.length / all.length;
        expect(ratio).toBeGreaterThanOrEqual(0.25);
        expect(ratio).toBeLessThanOrEqual(0.45);
    });
    it('tous les boss ont une phase 2 valide', () => {
        const bosses = realEnemies().filter((e) => e.tier === 'boss');
        expect(bosses.length).toBe(9);
        for (const b of bosses) {
            const p = b.phase2;
            expect(p, b.id).toBeDefined();
            expect(p.atHpPct, b.id).toBeGreaterThan(0);
            expect(p.atHpPct, b.id).toBeLessThan(1);
            expect(p.text.trim().length, b.id).toBeGreaterThan(0);
            checkPattern(p.pattern, `${b.id} phase 2`);
            if (p.curse)
                expect(CURSES[p.curse], b.id).toBeDefined();
            if (p.passive)
                checkPassive(p.passive, `${b.id} phase 2`);
            if (p.shield !== undefined)
                expect(p.shield, b.id).toBeGreaterThan(0);
            expect(p.curse || p.passive || p.shield, `${b.id} : phase 2 sans effet en plus du motif`).toBeTruthy();
        }
    });
    it('le boss du Puits est le plus coriace', () => {
        const final = ENEMIES[BIOMES.puits.enemies.boss];
        for (const b of realEnemies().filter((e) => e.tier === 'boss' && e.id !== final.id)) {
            expect(final.hp, b.id).toBeGreaterThan(b.hp);
        }
    });
    it('l’échelle de PV monte avec le tier', () => {
        const byTier = (tier, role) => {
            const ids = Object.keys(EXPECTED)
                .filter((id) => BIOMES[id].tier === tier)
                .flatMap((id) => BIOMES[id].enemies[role]);
            const hps = ids.map((id) => ENEMIES[id].hp);
            return { min: Math.min(...hps), max: Math.max(...hps) };
        };
        for (const role of ['normal', 'elite']) {
            for (let t = 1; t < 4; t++) {
                expect(byTier(t + 1, role).min, `${role} tier ${t + 1}`).toBeGreaterThan(byTier(t, role).min);
            }
        }
    });
    it('le Tenancier : normal, 1 PV, garde 0, sans or ni cendres', () => {
        const t = ENEMIES.tenancier;
        expect(t).toBeDefined();
        expect(t.tier).toBe('normal');
        expect(t.hp).toBe(1);
        expect(t.pattern).toEqual([{ kind: 'guard', value: 0 }]);
        expect(t.gold).toEqual([0, 0]);
        expect(t.cendres).toBe(0);
    });
});
// ───────────── Affixes ─────────────
describe('affixes d’élite', () => {
    it('les 5 affixes, clé = id, effets conformes', () => {
        expect(Object.keys(AFFIXES).sort()).toEqual(['blinde', 'enrage', 'epineux', 'maudit', 'vampire']);
        for (const [key, a] of Object.entries(AFFIXES)) {
            expect(a.id).toBe(key);
            expect(a.name.trim().length).toBeGreaterThan(0);
            expect(a.desc.trim().length).toBeGreaterThan(0);
        }
        expect(AFFIXES.blinde.hpMult).toBe(1.4);
        expect(AFFIXES.vampire.passive).toEqual({ kind: 'vampiric', value: 50 });
        expect(AFFIXES.epineux.passive).toEqual({ kind: 'thorns', value: 3 });
        expect(AFFIXES.enrage.strengthPerTurn).toBe(1);
        expect(AFFIXES.maudit.curseEveryTurn).toBe(true);
    });
});
// ───────────── Cercles ─────────────
describe('cercles', () => {
    const modKeys = Object.keys(defaultRunMods());
    it('9 entrées, level = index, le cercle 0 sans effet', () => {
        expect(CERCLES).toHaveLength(9);
        CERCLES.forEach((c, i) => {
            expect(c.level).toBe(i);
            expect(c.name.trim().length).toBeGreaterThan(0);
            expect(c.desc.trim().length).toBeGreaterThan(0);
        });
        expect(CERCLES[0].mods).toEqual({});
    });
    it('cercles 1–8 : cendres ×1,15 et une seule contrainte, exprimée avec RunMods', () => {
        for (const c of CERCLES.slice(1)) {
            for (const k of Object.keys(c.mods))
                expect(modKeys, `cercle ${c.level} : ${k}`).toContain(k);
            expect(c.mods.cendresMult, `cercle ${c.level}`).toBe(1.15);
            const constraints = Object.keys(c.mods).filter((k) => k !== 'cendresMult');
            if (c.fiolesDelta)
                constraints.push('fiolesDelta');
            expect(constraints, `cercle ${c.level}`).toHaveLength(1);
            if (c.mods.permanentCurse)
                expect(CURSES[c.mods.permanentCurse]).toBeDefined();
        }
    });
    it('les contraintes rendent la run plus dure', () => {
        for (const c of CERCLES.slice(1)) {
            const m = c.mods;
            if (m.enemyHpMult !== undefined)
                expect(m.enemyHpMult).toBeGreaterThan(1);
            if (m.shopPriceMult !== undefined)
                expect(m.shopPriceMult).toBeGreaterThan(1);
            if (m.interestCap !== undefined)
                expect(m.interestCap).toBeLessThan(defaultRunMods().interestCap);
            if (c.fiolesDelta !== undefined)
                expect(c.fiolesDelta).toBeLessThan(0);
            for (const k of ['extraElites', 'enemyAttackBonus', 'bustDamage']) {
                if (m[k] !== undefined)
                    expect(m[k]).toBeGreaterThan(0);
            }
        }
    });
});
// ───────────── Évènements ─────────────
describe('évènements v2', () => {
    it('au moins 12 évènements, clé = id', () => {
        expect(Object.keys(EVENTS).length).toBeGreaterThanOrEqual(12);
        for (const [key, ev] of Object.entries(EVENTS))
            expect(ev.id).toBe(key);
    });
    it.each(Object.values(EVENTS).map((e) => [e.id, e]))('%s : ≥ 2 choix, un toujours disponible, textes non vides', (_id, ev) => {
        expect(ev.title.trim().length).toBeGreaterThan(0);
        expect(ev.text.trim().length).toBeGreaterThan(0);
        expect(ev.choices.length).toBeGreaterThanOrEqual(2);
        for (const c of ev.choices) {
            expect(c.label.trim().length).toBeGreaterThan(0);
            expect(c.hint.trim().length).toBeGreaterThan(0);
        }
        // Toujours disponible : sans condition, ou disponible même sur une run à sec.
        const poor = fakeRun(false);
        expect(ev.choices.some((c) => !c.available || c.available(poor))).toBe(true);
    });
    it.each(Object.values(EVENTS).map((e) => [e.id, e]))('%s : chaque choix s’applique sans exception', (_id, ev) => {
        for (const [i, choice] of ev.choices.entries()) {
            for (const seed of [1, 2, 3, 4]) {
                for (const rich of [true, false]) {
                    const run = fakeRun(rich);
                    if (choice.available && !choice.available(run))
                        continue;
                    const text = choice.apply(run, createRng(seed * 31 + i));
                    expect(typeof text, `${ev.id} choix ${i}`).toBe('string');
                    expect(text.trim().length).toBeGreaterThan(0);
                    expect(run.hp, `${ev.id} choix ${i}`).toBeGreaterThanOrEqual(1);
                    expect(run.hp).toBeLessThanOrEqual(run.maxHp);
                    expect(run.gold).toBeGreaterThanOrEqual(0);
                    expect(run.relics.length).toBeLessThanOrEqual(run.relicSlots);
                    expect(run.fioles.charges).toBeLessThanOrEqual(run.fioles.max);
                }
            }
        }
    });
    it('un évènement incruste un trait sur un dé', () => {
        const run = fakeRun(true);
        EVENTS.graveur.choices[0].apply(run, createRng(5));
        expect(run.dice.filter((d) => d.trait).length).toBe(1);
    });
    it('un évènement monte une combinaison', () => {
        const run = fakeRun(true);
        EVENTS.chantre.choices[0].apply(run, createRng(5));
        expect(run.comboLevels.lowStraight).toBe(2);
        expect(run.comboLevels.highStraight).toBe(2);
    });
    it('un évènement pose une malédiction de run (si le registre en contient)', () => {
        const run = fakeRun(true);
        const choice = EVENTS.pacte_ombre.choices[1];
        const hasCurses = Object.keys(RUN_CURSES).length > 0;
        expect(choice.available(run)).toBe(hasCurses);
        if (!hasCurses)
            return;
        choice.apply(run, createRng(5));
        expect(run.runCurses).toHaveLength(1);
        const def = RUN_CURSES[run.runCurses[0].defId];
        expect(def).toBeDefined();
        expect(run.runCurses[0].combatsLeft).toBe(def.combats);
        expect(run.gold).toBe(230);
    });
});

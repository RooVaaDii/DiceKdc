/**
 * Fixtures de test du moteur : RunState minimal construit à la main et défs de test injectées
 * dans les registres (ids préfixés fx_ pour ne jamais entrer en collision avec le vrai contenu).
 */
import { AFFIXES, BIOMES, ENEMIES, RELICS, RUNES, RUN_CURSES } from '../js/ossuaire/content/index.js';
import { startingComboLevels } from '../js/ossuaire/content/combos.js';
import { defaultRunMods } from '../js/ossuaire/core/mods.js';
/** Biome neutre (aucune règle). Id volontairement hors de BiomeId. */
export const FX_BIOME = 'fx_neutre';
/** Biome de test : malédiction permanente « Os friables ». */
export const FX_BRITTLE_BIOME = 'fx_friable';
/** Biome de test : pas de suites. */
export const FX_NO_STRAIGHTS_BIOME = 'fx_sel';
/** Affixes de test (ids hors EliteAffixId, injectés dans AFFIXES). */
export const FX_AFFIX = {
    blinde: 'fx_blinde',
    vampire: 'fx_vampire',
    epineux: 'fx_epineux',
    enrage: 'fx_enrage',
    maudit: 'fx_maudit',
};
/** Ennemi de test à passif : 1000 PV, attaque 10 en boucle. */
function passiveEnemy(id, passive) {
    return {
        id,
        name: `Passif ${id}`,
        tier: 'normal',
        hp: 1000,
        pattern: [{ kind: 'attack', value: 10 }],
        gold: [0, 0],
        cendres: 0,
        desc: 'Ennemi de test.',
        glyph: 'p',
        passive,
    };
}
export function installFixtures() {
    const enemies = [
        {
            id: 'fx_cible',
            name: 'La Cible',
            tier: 'normal',
            hp: 100_000,
            pattern: [{ kind: 'attack', value: 7 }],
            gold: [0, 0],
            cendres: 0,
            desc: 'Ennemi de test.',
            glyph: '◎',
        },
        {
            id: 'fx_rongeur',
            name: 'Le Rongeur',
            tier: 'normal',
            hp: 300,
            pattern: [
                { kind: 'attack', value: 7 },
                { kind: 'guard', value: 20 },
                { kind: 'curse', value: 0, curse: 'noFives' },
                { kind: 'enrage', value: 3 },
                { kind: 'multiAttack', value: 4, hits: 3 },
                { kind: 'heal', value: 50 },
            ],
            gold: [0, 0],
            cendres: 0,
            desc: 'Ennemi de test.',
            glyph: 'r',
        },
    ];
    enemies.push(passiveEnemy('fx_epines', { kind: 'thorns', value: 5 }), passiveEnemy('fx_regen', { kind: 'regen', value: 10 }), passiveEnemy('fx_cuirasse', { kind: 'armored', value: 50 }), passiveEnemy('fx_vampirique', { kind: 'vampiric', value: 50 }), passiveEnemy('fx_sorcier', { kind: 'hexer', value: 2 }), passiveEnemy('fx_esquive', { kind: 'evasive', value: 50 }), {
        id: 'fx_boss',
        name: 'Le Boss de test',
        tier: 'boss',
        hp: 1000,
        pattern: [{ kind: 'attack', value: 5 }, { kind: 'guard', value: 30 }],
        gold: [0, 0],
        cendres: 0,
        desc: 'Boss de test.',
        glyph: 'B',
        phase2: {
            atHpPct: 0.5,
            text: 'Le Boss de test se relève.',
            pattern: [{ kind: 'multiAttack', value: 3, hits: 2 }, { kind: 'attack', value: 20 }],
            curse: 'noFives',
            passive: { kind: 'armored', value: 20 },
            shield: 50,
        },
    });
    for (const e of enemies)
        ENEMIES[e.id] = e;
    // Le tripot utilise l'ennemi 'tenancier' du contenu ; repli de test s'il n'existe pas encore.
    if (!ENEMIES['tenancier']) {
        ENEMIES['tenancier'] = {
            id: 'tenancier',
            name: 'Le Tenancier',
            tier: 'normal',
            hp: 1,
            pattern: [],
            gold: [0, 0],
            cendres: 0,
            desc: 'Ennemi de test (repli).',
            glyph: 'T',
        };
    }
    const affixes = [
        { id: FX_AFFIX.blinde, name: 'Blindé (test)', desc: '×1,5 PV.', hpMult: 1.5 },
        { id: FX_AFFIX.vampire, name: 'Vampire (test)', desc: 'Vampirisme 50 %.', passive: { kind: 'vampiric', value: 50 } },
        { id: FX_AFFIX.epineux, name: 'Épineux (test)', desc: 'Épines 3.', passive: { kind: 'thorns', value: 3 } },
        { id: FX_AFFIX.enrage, name: 'Enragé (test)', desc: '+1 force par tour.', strengthPerTurn: 1 },
        { id: FX_AFFIX.maudit, name: 'Maudit (test)', desc: 'Une malédiction par tour.', curseEveryTurn: true },
    ];
    for (const a of affixes)
        AFFIXES[a.id] = a;
    const runCurses = [
        { id: 'fx_rc_farkle', name: 'Farkle sanglant (test)', desc: '', kind: 'bustDamage', value: 4, combats: 3 },
        { id: 'fx_rc_force', name: 'Ennemis forts (test)', desc: '', kind: 'enemyStrength', value: 3, combats: 3 },
        { id: 'fx_rc_sceau', name: 'Sceau (test)', desc: '', kind: 'sealed', value: 1, combats: 3 },
        { id: 'fx_rc_or', name: 'Or terni (test)', desc: '', kind: 'halfGold', value: 1, combats: 3 },
    ];
    for (const rc of runCurses)
        RUN_CURSES[rc.id] = rc;
    const neutral = {
        id: FX_BIOME,
        name: 'Biome de test',
        tier: 1,
        desc: '',
        enemies: { normal: [], elite: [], boss: 'fx_cible' },
        next: [],
        tint: '#000000',
    };
    const ruled = {
        ...neutral,
        id: 'fx_regle',
        rule: {
            id: 'fx_regle',
            name: 'Règle de test',
            desc: '',
            curse: 'noFives',
            onCombo: (combo) => (combo.kind === 'triple' ? { points: 10 } : undefined),
        },
    };
    BIOMES[neutral.id] = neutral;
    BIOMES[ruled.id] = ruled;
    BIOMES[FX_BRITTLE_BIOME] = { ...neutral, id: FX_BRITTLE_BIOME, rule: { id: 'fx_friable', name: 'Friable (test)', desc: '', curse: 'brittle' } };
    BIOMES[FX_NO_STRAIGHTS_BIOME] = {
        ...neutral,
        id: FX_NO_STRAIGHTS_BIOME,
        rule: { id: 'fx_sel', name: 'Sans suites (test)', desc: '', scoring: { noStraights: true } },
    };
    RELICS['fx_relique'] = {
        id: 'fx_relique',
        name: 'Relique de test',
        rarity: 'common',
        price: 0,
        desc: '',
        unlockedByDefault: false,
        onCombo: (ctx, combo) => {
            ctx.relic.counter++;
            return combo.kind === 'triple' ? { mult: 1 } : undefined;
        },
        onBank: () => ({ xmult: 2 }),
        onBust: () => ({ gold: 5 }),
    };
    RELICS['fx_garde'] = {
        id: 'fx_garde',
        name: 'Garde de test',
        rarity: 'common',
        price: 0,
        desc: '',
        unlockedByDefault: false,
        onCombatStart: () => ({ guard: 10 }),
    };
    RELICS['fx_brulante'] = {
        id: 'fx_brulante',
        name: 'Brûlante de test',
        rarity: 'common',
        price: 0,
        desc: '',
        unlockedByDefault: false,
        onHotDice: (ctx) => {
            ctx.relic.counter++;
            return { mult: 2 };
        },
    };
    RELICS['fx_venin'] = {
        id: 'fx_venin',
        name: 'Fiole de venin de test',
        rarity: 'common',
        price: 0,
        desc: '',
        unlockedByDefault: false,
        onBank: () => ({ poison: 2 }),
    };
    RUNES['fx_relance'] = {
        id: 'fx_relance',
        name: 'Rune de relance (test)',
        desc: '',
        price: 0,
        rarity: 'common',
        usableIn: ['busted'],
        use: (_run, combat) => {
            const d = combat.dice.find((x) => x.state === 'table');
            if (d)
                d.value = 1;
            combat.phase = 'selecting';
            return 'Un dé devient un as';
        },
    };
    RUNES['fx_annule'] = {
        id: 'fx_annule',
        name: 'Rune de test',
        desc: '',
        price: 0,
        rarity: 'common',
        usableIn: ['busted'],
        use: (_run, combat) => {
            combat.phase = 'selecting';
            return 'Farkle annulé';
        },
    };
}
let uid = 0;
/** Dé de test. Une face unique = dé « constant » (valeur connue d'avance). */
export function die(faces, trait) {
    const list = Array.isArray(faces) ? faces : Array(6).fill(faces);
    const inst = { uid: `fx_d${++uid}`, defId: 'fx_de', faces: list };
    if (trait)
        inst.trait = trait;
    return inst;
}
/** Six dés constants donnant exactement ces valeurs. */
export function constDice(values) {
    return values.map((v) => die(v));
}
/** RunState minimal, prêt pour startCombat. */
export function makeRun(dice, overrides = {}) {
    return {
        seed: 1,
        rngState: 12345,
        uidCounter: 0,
        hp: 60,
        maxHp: 60,
        gold: 0,
        cendres: 0,
        fioles: { charges: 2, max: 2 },
        dice,
        relics: [],
        relicSlots: 5,
        runes: [],
        runeSlots: 2,
        comboLevels: startingComboLevels(),
        scrolls: { brutalite: 0, tactique: 0, survie: 0 },
        biomeIndex: 0,
        biomePath: [FX_BIOME],
        map: { biome: FX_BIOME, nodes: [], rows: 0 },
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
        heritage: 'fossoyeur',
        cercle: 0,
        mods: defaultRunMods(),
        runCurses: [],
        seen: { relics: [], dice: [], enemies: [] },
        stats: { combatsWon: 0, elitesWon: 0, bossesWon: 0, busts: 0, bestHit: 0, totalDamage: 0, hotDice: 0, cendresDeposited: 0, cendresAtEnd: 0 },
        pool: { relics: [], dice: [], runes: [] },
        ...overrides,
    };
}
/** Met en 'held' les dés des slots donnés. */
export function hold(run, slots) {
    for (const s of slots) {
        const d = run.combat.dice.find((x) => x.slot === s);
        d.state = 'held';
    }
}
/** Carte d'un seul nœud élite courant portant cet affixe (pour startCombat). */
export function affixMap(affix, enemyId) {
    return {
        map: {
            biome: FX_BIOME,
            rows: 1,
            nodes: [{ id: 'fx_n1', row: 0, col: 0, kind: 'elite', next: [], visited: false, enemyId, affix }],
        },
        currentNodeId: 'fx_n1',
    };
}

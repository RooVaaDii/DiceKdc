// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Registre des reliques. Clé = id.
 * Les hooks sont déterministes (aucun hasard) et ne mutent que ctx.relic.counter.
 * {counter} dans la description est remplacé par l'UI par la valeur du compteur.
 *
 * Repères : une commune ≈ +2 à +4 mult ou +100 à +250 points dans son cas ;
 * les ×mult sont réservés aux rares.
 *
 * Familles de build (DESIGN.md §9) : suites, brelans, as et cinq, paires (trois paires,
 * deux brelans), poison, dés brûlants, économie, sang et garde, traits, malédictions de run.
 */
const STRAIGHTS = ['lowStraight', 'highStraight', 'fullStraight'];
const BIG_SETS = ['quad', 'quint', 'sext'];
const SETS = ['triple', 'quad', 'quint', 'sext'];
/** Nombre de vos dés (run.dice) portant ce trait. */
function countTrait(run, trait) {
    return run.dice.filter((d) => d.trait === trait).length;
}
/** Nombre de dés de la combinaison portant ce trait (via leur slot dans run.dice). */
function comboTrait(run, dice, trait) {
    return dice.filter((d) => run.dice[d.slot]?.trait === trait).length;
}
/** Arrondi à 2 décimales (multiplicateurs affichés proprement). */
const round2 = (n) => Math.round(n * 100) / 100;
export const RELICS = {
    // ───────────── Communes ─────────────
    crane_fele: {
        id: 'crane_fele',
        name: 'Crâne fêlé',
        rarity: 'common',
        price: 6,
        desc: '+2 mult si la combinaison est un brelan.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (combo.kind === 'triple' ? { mult: 2 } : undefined),
    },
    chope: {
        id: 'chope',
        name: 'Chope ébréchée',
        rarity: 'common',
        price: 5,
        desc: '+100 points par as isolé.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (combo.kind === 'one' ? { points: 100 } : undefined),
    },
    main_cinq: {
        id: 'main_cinq',
        name: 'Main à cinq doigts',
        rarity: 'common',
        price: 5,
        desc: '+50 points et +1 mult par 5 isolé.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (combo.kind === 'five' ? { points: 50, mult: 1 } : undefined),
    },
    lanterne: {
        id: 'lanterne',
        name: 'Lanterne sourde',
        rarity: 'common',
        price: 6,
        desc: '+6 mult si la combinaison est une suite.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (STRAIGHTS.includes(combo.kind) ? { mult: 6 } : undefined),
    },
    dent_rat: {
        id: 'dent_rat',
        name: 'Dent de rat',
        rarity: 'common',
        price: 5,
        desc: '+200 points pour un brelan de 2 ou de 3.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => combo.kind === 'triple' && (combo.face === 2 || combo.face === 3) ? { points: 200 } : undefined,
    },
    sablier: {
        id: 'sablier',
        name: 'Sablier de cave',
        rarity: 'common',
        price: 6,
        desc: '+2 mult si vous encaissez dès le premier lancer du tour.',
        unlockedByDefault: true,
        onBank: (ctx) => (ctx.combat.turn.rolls === 1 ? { mult: 2 } : undefined),
    },
    corde: {
        id: 'corde',
        name: 'Corde de puits',
        rarity: 'common',
        price: 6,
        desc: '+1 mult par relance effectuée ce tour.',
        unlockedByDefault: true,
        onBank: (ctx) => {
            const rerolls = ctx.combat.turn.rolls - 1;
            return rerolls > 0 ? { mult: rerolls } : undefined;
        },
    },
    osselets: {
        id: 'osselets',
        name: 'Sac d’osselets',
        rarity: 'common',
        price: 5,
        desc: '+40 points par combinaison mise de côté ce tour.',
        unlockedByDefault: true,
        onBank: (ctx) => {
            const n = ctx.combat.turn.combos.length;
            return n > 0 ? { points: 40 * n } : undefined;
        },
    },
    ecu: {
        id: 'ecu',
        name: 'Écu cabossé',
        rarity: 'common',
        price: 6,
        desc: '+3 Garde au début de chaque tour.',
        unlockedByDefault: true,
        onTurnStart: () => ({ guard: 3 }),
    },
    bourse: {
        id: 'bourse',
        name: 'Bourse percée',
        rarity: 'common',
        price: 5,
        desc: '+6 or à chaque combat gagné.',
        unlockedByDefault: true,
        onCombatWon: () => ({ gold: 6 }),
    },
    linceul: {
        id: 'linceul',
        name: 'Linceul propre',
        rarity: 'common',
        price: 5,
        desc: 'Soigne 4 PV à chaque combat gagné.',
        unlockedByDefault: true,
        onCombatWon: () => ({ heal: 4 }),
    },
    // Communes v2
    gants: {
        id: 'gants',
        name: 'Gants dépareillés',
        rarity: 'common',
        price: 6,
        desc: '+4 mult pour trois paires.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (combo.kind === 'threePairs' ? { mult: 4 } : undefined),
    },
    compas: {
        id: 'compas',
        name: 'Compas de maçon',
        rarity: 'common',
        price: 5,
        desc: '+500 points si la combinaison est une suite.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (STRAIGHTS.includes(combo.kind) ? { points: 500 } : undefined),
    },
    clou: {
        id: 'clou',
        name: 'Clou de cercueil',
        rarity: 'common',
        price: 6,
        desc: '+2 mult pour un brelan, un carré, cinq identiques ou six identiques, de 5 ou de 6.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => SETS.includes(combo.kind) && (combo.face === 5 || combo.face === 6) ? { mult: 2 } : undefined,
    },
    escarcelle: {
        id: 'escarcelle',
        name: 'Escarcelle',
        rarity: 'common',
        price: 5,
        desc: '+2 or par as isolé.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (combo.kind === 'one' ? { gold: 2 } : undefined),
    },
    herbier: {
        id: 'herbier',
        name: 'Herbier noir',
        rarity: 'common',
        price: 5,
        desc: '+2 poison sur l’ennemi au début de chaque combat.',
        unlockedByDefault: true,
        onCombatStart: () => ({ poison: 2 }),
    },
    fiole_venin: {
        id: 'fiole_venin',
        name: 'Fiole de venin',
        rarity: 'common',
        price: 6,
        desc: '+1 poison sur l’ennemi au premier encaissement, puis tous les quatre encaissements. Encaissements : {counter}.',
        unlockedByDefault: true,
        onBank: (ctx) => {
            ctx.relic.counter += 1;
            return ctx.relic.counter % 4 === 1 ? { poison: 1 } : undefined;
        },
    },
    meche: {
        id: 'meche',
        name: 'Mèche courte',
        rarity: 'common',
        price: 5,
        desc: '+150 points à chaque dés brûlants.',
        unlockedByDefault: true,
        onHotDice: () => ({ points: 150 }),
    },
    pain_noir: {
        id: 'pain_noir',
        name: 'Pain noir',
        rarity: 'common',
        price: 5,
        desc: 'Soigne 3 PV si vous encaissez 1000 points ou plus.',
        unlockedByDefault: true,
        onBank: (ctx) => (ctx.combat.turn.points >= 1000 ? { heal: 3 } : undefined),
    },
    rondache: {
        id: 'rondache',
        name: 'Rondache de chêne',
        rarity: 'common',
        price: 6,
        desc: '+1 Garde par dé de la combinaison mise de côté.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (combo.dice.length > 0 ? { guard: combo.dice.length } : undefined),
    },
    // ───────────── Peu communes ─────────────
    chapelet: {
        id: 'chapelet',
        name: 'Chapelet de phalanges',
        rarity: 'uncommon',
        price: 8,
        desc: '+1 mult par tranche de huit Farkles subis pendant la descente. Farkles comptés : {counter}.',
        unlockedByDefault: true,
        onBust: (ctx) => {
            ctx.relic.counter += 1;
            return { text: 'Une perle de plus' };
        },
        onBank: (ctx) => (ctx.relic.counter >= 8 ? { mult: Math.floor(ctx.relic.counter / 8) } : undefined),
    },
    braise_atre: {
        id: 'braise_atre',
        name: 'Braise de l’âtre',
        rarity: 'uncommon',
        price: 9,
        desc: '+4 mult par dés brûlants obtenus ce tour.',
        unlockedByDefault: true,
        onBank: (ctx) => {
            const n = ctx.combat.turn.hotDice;
            return n > 0 ? { mult: 4 * n } : undefined;
        },
    },
    clochette: {
        id: 'clochette',
        name: 'Clochette de lépreux',
        rarity: 'uncommon',
        price: 9,
        desc: '+5 mult pour un carré, cinq identiques ou six identiques.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (BIG_SETS.includes(combo.kind) ? { mult: 5 } : undefined),
    },
    registre: {
        id: 'registre',
        name: 'Registre des morts',
        rarity: 'uncommon',
        price: 8,
        desc: 'Gagne +10 points à chaque combat gagné. Actuellement : +{counter} points à chaque encaissement.',
        unlockedByDefault: true,
        onCombatWon: (ctx) => {
            ctx.relic.counter += 10;
            return { text: 'Un nom de plus' };
        },
        onBank: (ctx) => (ctx.relic.counter > 0 ? { points: ctx.relic.counter } : undefined),
    },
    cotte: {
        id: 'cotte',
        name: 'Cotte trouée',
        rarity: 'uncommon',
        price: 8,
        desc: 'Un Farkle vous donne 10 Garde.',
        unlockedByDefault: true,
        onBust: () => ({ guard: 10 }),
    },
    tambour: {
        id: 'tambour',
        name: 'Tambour de peau',
        rarity: 'uncommon',
        price: 9,
        desc: '+0,5 mult par encaissement déjà fait dans ce combat (max +1). Encaissements : {counter}.',
        unlockedByDefault: false,
        // Le compteur repart de zéro à chaque combat.
        onCombatStart: (ctx) => {
            ctx.relic.counter = 0;
        },
        onBank: (ctx) => {
            const bonus = Math.min(2, ctx.relic.counter) / 2;
            ctx.relic.counter += 1;
            return bonus > 0 ? { mult: bonus } : undefined;
        },
    },
    balance: {
        id: 'balance',
        name: 'Balance du changeur',
        rarity: 'uncommon',
        price: 9,
        desc: '+0,5 mult par tranche de 40 or détenus (max +1).',
        unlockedByDefault: false,
        onBank: (ctx) => {
            const bonus = Math.min(2, Math.floor(ctx.run.gold / 40)) / 2;
            return bonus > 0 ? { mult: bonus } : undefined;
        },
    },
    grimoire_ronge: {
        id: 'grimoire_ronge',
        name: 'Grimoire rongé',
        rarity: 'uncommon',
        price: 10,
        desc: '+0,5 mult par niveau de la combinaison au-delà du premier.',
        unlockedByDefault: false,
        onCombo: (ctx, combo) => {
            const extra = (ctx.run.comboLevels[combo.kind] ?? 1) - 1;
            return extra > 0 ? { mult: extra / 2 } : undefined;
        },
    },
    // Peu communes v2
    tison: {
        id: 'tison',
        name: 'Tison éternel',
        rarity: 'uncommon',
        price: 9,
        desc: 'Gagne +0,5 mult pour la descente à chaque dés brûlants (max +1). Dés brûlants comptés : {counter}.',
        unlockedByDefault: true,
        onHotDice: (ctx) => {
            ctx.relic.counter += 1;
            return { text: 'Le tison rougit' };
        },
        onBank: (ctx) => (ctx.relic.counter > 0 ? { mult: Math.min(2, ctx.relic.counter) / 2 } : undefined),
    },
    saignee: {
        id: 'saignee',
        name: 'Lancette de saignée',
        rarity: 'uncommon',
        price: 8,
        desc: '+1 mult par tranche de 35 PV manquants.',
        unlockedByDefault: true,
        onBank: (ctx) => {
            const bonus = Math.floor(Math.max(0, ctx.run.maxHp - ctx.run.hp) / 35);
            return bonus > 0 ? { mult: bonus } : undefined;
        },
    },
    soufflet: {
        id: 'soufflet',
        name: 'Soufflet de forge',
        rarity: 'uncommon',
        price: 9,
        desc: '+0,5 mult par dé à trait parmi vos dés (max +1).',
        unlockedByDefault: false,
        onBank: (ctx) => {
            const n = Math.min(2, ctx.run.dice.filter((d) => d.trait !== undefined).length);
            return n > 0 ? { mult: n / 2 } : undefined;
        },
    },
    mortier: {
        id: 'mortier',
        name: 'Mortier d’apothicaire',
        rarity: 'uncommon',
        price: 8,
        desc: '+2 poison sur l’ennemi au début de chaque combat par dé venin parmi vos dés.',
        unlockedByDefault: false,
        onCombatStart: (ctx) => {
            const n = countTrait(ctx.run, 'venin');
            return n > 0 ? { poison: 2 * n } : undefined;
        },
    },
    chandelier: {
        id: 'chandelier',
        name: 'Chandelier à deux branches',
        rarity: 'uncommon',
        price: 9,
        desc: '+800 points et +8 mult pour deux brelans.',
        unlockedByDefault: false,
        onCombo: (_ctx, combo) => (combo.kind === 'twoTriples' ? { points: 800, mult: 8 } : undefined),
    },
    stigmate: {
        id: 'stigmate',
        name: 'Stigmate',
        rarity: 'uncommon',
        price: 8,
        desc: '+5 mult par malédiction de descente active.',
        unlockedByDefault: false,
        onBank: (ctx) => {
            const n = (ctx.run.runCurses ?? []).length;
            return n > 0 ? { mult: 5 * n } : undefined;
        },
    },
    sceau_marchand: {
        id: 'sceau_marchand',
        name: 'Sceau du marchand',
        rarity: 'uncommon',
        price: 8,
        desc: '+3 or de plus pour chaque dé doré de la combinaison.',
        unlockedByDefault: false,
        onCombo: (ctx, _combo, dice) => {
            const n = comboTrait(ctx.run, dice, 'dore');
            return n > 0 ? { gold: 3 * n } : undefined;
        },
    },
    // ───────────── Rares ─────────────
    suaire: {
        id: 'suaire',
        name: 'Suaire du saint',
        rarity: 'rare',
        price: 12,
        desc: '×2 mult pour chaque suite mise de côté.',
        unlockedByDefault: true,
        onCombo: (_ctx, combo) => (STRAIGHTS.includes(combo.kind) ? { xmult: 2 } : undefined),
    },
    oeil_borgne: {
        id: 'oeil_borgne',
        name: 'Œil du borgne',
        rarity: 'rare',
        price: 14,
        desc: '×2 mult si aucun as ni 5 isolé n’a été mis de côté ce tour.',
        unlockedByDefault: true,
        onBank: (ctx) => {
            const combos = ctx.combat.turn.combos;
            if (combos.length === 0)
                return undefined;
            const hasSingle = combos.some((c) => c.kind === 'one' || c.kind === 'five');
            return hasSingle ? undefined : { xmult: 2 };
        },
    },
    couronne_pendu: {
        id: 'couronne_pendu',
        name: 'Couronne du pendu',
        rarity: 'rare',
        price: 13,
        desc: '×2 mult si vous encaissez au 4e lancer du tour ou plus tard.',
        unlockedByDefault: false,
        onBank: (ctx) => (ctx.combat.turn.rolls >= 4 ? { xmult: 2 } : undefined),
    },
    masque_bouffon: {
        id: 'masque_bouffon',
        name: 'Masque de bouffon',
        rarity: 'rare',
        price: 12,
        desc: '×1,75 mult si un Joker (★) fait partie de la combinaison.',
        unlockedByDefault: false,
        onCombo: (_ctx, _combo, dice) => (dice.some((d) => d.value === 0) ? { xmult: 1.75 } : undefined),
    },
    glas: {
        id: 'glas',
        name: 'Glas',
        rarity: 'rare',
        price: 13,
        desc: '×1,5 mult à l’encaissement si vos PV sont à la moitié ou moins.',
        unlockedByDefault: false,
        onBank: (ctx) => (ctx.run.hp <= ctx.run.maxHp / 2 ? { xmult: 1.5 } : undefined),
    },
    // Rares v2
    calice_noir: {
        id: 'calice_noir',
        name: 'Calice noir',
        rarity: 'rare',
        price: 13,
        desc: '×1,3 mult si l’ennemi est empoisonné, ×1,6 s’il a 8 poison ou plus.',
        unlockedByDefault: true,
        onBank: (ctx) => {
            const poison = ctx.combat.enemy.poison ?? 0;
            if (poison >= 8)
                return { xmult: 1.6 };
            return poison > 0 ? { xmult: 1.3 } : undefined;
        },
    },
    crane_jumeau: {
        id: 'crane_jumeau',
        name: 'Crâne bicéphale',
        rarity: 'rare',
        price: 13,
        desc: '×1,5 mult pour trois paires, ×2 mult pour deux brelans.',
        unlockedByDefault: false,
        onCombo: (_ctx, combo) => {
            if (combo.kind === 'twoTriples')
                return { xmult: 2 };
            return combo.kind === 'threePairs' ? { xmult: 1.5 } : undefined;
        },
    },
    fournaise: {
        id: 'fournaise',
        name: 'Cœur de fournaise',
        rarity: 'rare',
        price: 14,
        desc: '×1,5 mult à chaque dés brûlants (cumulatif dans le tour).',
        unlockedByDefault: false,
        onHotDice: () => ({ xmult: 1.5 }),
    },
    ostensoir: {
        id: 'ostensoir',
        name: 'Ostensoir',
        rarity: 'rare',
        price: 15,
        desc: '×1,05 mult par trait différent parmi vos dés (cumulatif : ×1,1 avec deux, ×1,16 avec trois…).',
        unlockedByDefault: false,
        onBank: (ctx) => {
            const kinds = new Set(ctx.run.dice.flatMap((d) => (d.trait ? [d.trait] : [])));
            return kinds.size > 0 ? { xmult: round2(1.05 ** kinds.size) } : undefined;
        },
    },
    couronne_or: {
        id: 'couronne_or',
        name: 'Couronne d’or fondu',
        rarity: 'rare',
        price: 13,
        desc: '×1,15 mult à l’encaissement si vous détenez 50 or ou plus.',
        unlockedByDefault: false,
        onBank: (ctx) => (ctx.run.gold >= 50 ? { xmult: 1.15 } : undefined),
    },
};

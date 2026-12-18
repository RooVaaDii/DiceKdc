// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
import { runRng } from '../core/rng.js';
/**
 * Registre des runes. Clé = id.
 * Aucune rune ne demande de cible : l'effet porte sur le tour, la garde, l'ennemi
 * ou un dé de la table choisi automatiquement.
 * Verrouillées (accordées par un déblocage, voir unlocks.ts) : rune_revenant, rune_echo.
 */
/**
 * Choisit le dé de la table le moins utile pour le transformer en as,
 * sans casser un brelan déjà présent sur la table :
 * 1. un dé ni 1 ni 5 dont la valeur apparaît moins de 3 fois ;
 * 2. sinon un 5 qui n'appartient pas à un brelan de 5 ;
 * 3. sinon n'importe quel dé qui n'est ni un as ni un Joker.
 * À valeur égale, on prend la plus faible.
 */
function weakestTableDie(combat) {
    const table = combat.dice.filter((d) => d.state === 'table');
    const count = (v) => table.filter((d) => d.value === v).length;
    const byValue = (a, b) => a.value - b.value;
    const candidates = table.filter((d) => d.value !== 0 && d.value !== 1);
    const loose = candidates.filter((d) => d.value !== 5 && count(d.value) < 3).sort(byValue);
    if (loose.length > 0)
        return loose[0];
    const looseFive = candidates.filter((d) => d.value === 5 && count(5) < 3);
    if (looseFive.length > 0)
        return looseFive[0];
    return candidates.sort(byValue)[0] ?? null;
}
export const RUNES = {
    rune_fer: {
        id: 'rune_fer',
        name: 'Rune de fer',
        desc: 'Vous gagnez 12 Garde.',
        price: 4,
        rarity: 'common',
        usableIn: ['selecting'],
        use: (_run, combat) => {
            combat.playerGuard += 12;
            return 'Rune de fer : +12 Garde.';
        },
    },
    rune_sel: {
        id: 'rune_sel',
        name: 'Rune de sel',
        desc: 'Détruit tout le bouclier de l’ennemi.',
        price: 4,
        rarity: 'common',
        usableIn: ['selecting'],
        use: (_run, combat) => {
            const lost = combat.enemy.shield;
            combat.enemy.shield = 0;
            return lost > 0 ? `Rune de sel : bouclier ennemi détruit (−${lost}).` : 'Rune de sel : l’ennemi n’avait pas de bouclier.';
        },
    },
    rune_taille: {
        id: 'rune_taille',
        name: 'Rune du tailleur',
        desc: 'Le dé le moins utile de la table devient un 1.',
        price: 5,
        rarity: 'common',
        usableIn: ['selecting'],
        use: (_run, combat) => {
            const die = weakestTableDie(combat);
            if (!die)
                return 'Rune du tailleur : aucun dé à retailler.';
            const before = die.value;
            die.value = 1;
            return `Rune du tailleur : un ${before} devient un 1.`;
        },
    },
    rune_cuivre: {
        id: 'rune_cuivre',
        name: 'Rune de cuivre',
        desc: 'Ajoute 1d6 × 50 points au tour.',
        price: 4,
        rarity: 'common',
        usableIn: ['selecting'],
        use: (run, combat) => {
            const gain = runRng(run).int(1, 6) * 50;
            combat.turn.points += gain;
            return `Rune de cuivre : +${gain} points.`;
        },
    },
    rune_verre: {
        id: 'rune_verre',
        name: 'Rune de verre',
        desc: '×1,5 mult pour ce tour.',
        price: 7,
        rarity: 'uncommon',
        usableIn: ['selecting'],
        use: (_run, combat) => {
            combat.turn.xmult *= 1.5;
            return 'Rune de verre : ×1,5 mult pour ce tour.';
        },
    },
    rune_revenant: {
        id: 'rune_revenant',
        name: 'Rune du revenant',
        desc: 'Après un Farkle : un dé de la table devient un 1 et le tour continue.',
        price: 7,
        rarity: 'rare',
        usableIn: ['busted'],
        use: (_run, combat) => {
            const die = weakestTableDie(combat) ?? combat.dice.find((d) => d.state === 'table');
            if (!die)
                return 'Rune du revenant : aucun dé sur la table.';
            die.value = 1;
            combat.phase = 'selecting';
            return 'Rune du revenant : un dé se relève en as, le tour est sauvé.';
        },
    },
    rune_braise: {
        id: 'rune_braise',
        name: 'Rune de braise',
        desc: '+3 mult pour ce tour.',
        price: 4,
        rarity: 'common',
        usableIn: ['selecting'],
        use: (_run, combat) => {
            combat.turn.mult += 3;
            return 'Rune de braise : +3 mult pour ce tour.';
        },
    },
    rune_cigue: {
        id: 'rune_cigue',
        name: 'Rune de ciguë',
        desc: '+4 poison sur l’ennemi.',
        price: 5,
        rarity: 'common',
        usableIn: ['selecting'],
        use: (_run, combat) => {
            combat.enemy.poison = (combat.enemy.poison ?? 0) + 4;
            return `Rune de ciguë : +4 poison (${combat.enemy.poison} au total).`;
        },
    },
    rune_sang: {
        id: 'rune_sang',
        name: 'Rune de sang',
        desc: 'Soigne 15 PV.',
        price: 5,
        rarity: 'common',
        usableIn: ['selecting', 'busted'],
        use: (run) => {
            const healed = Math.max(0, Math.min(15, run.maxHp - run.hp));
            run.hp += healed;
            return `Rune de sang : +${healed} PV.`;
        },
    },
    rune_givre: {
        id: 'rune_givre',
        name: 'Rune de givre',
        desc: 'L’ennemi perd toute sa force. S’il n’en avait pas, vous gagnez 8 Garde.',
        price: 6,
        rarity: 'uncommon',
        usableIn: ['selecting'],
        use: (_run, combat) => {
            const lost = combat.enemy.strength;
            if (lost > 0) {
                combat.enemy.strength = 0;
                return `Rune de givre : l’ennemi perd ${lost} de force.`;
            }
            combat.playerGuard += 8;
            return 'Rune de givre : l’ennemi n’avait pas de force, +8 Garde.';
        },
    },
    rune_cendre: {
        id: 'rune_cendre',
        name: 'Rune de cendre',
        desc: 'Après un Farkle : vous gagnez 15 Garde et l’ennemi reçoit 3 poison. Le tour reste perdu.',
        price: 5,
        rarity: 'uncommon',
        usableIn: ['busted'],
        use: (_run, combat) => {
            combat.playerGuard += 15;
            combat.enemy.poison = (combat.enemy.poison ?? 0) + 3;
            return 'Rune de cendre : +15 Garde, +3 poison sur l’ennemi.';
        },
    },
    rune_echo: {
        id: 'rune_echo',
        name: 'Rune d’écho',
        desc: 'Double les points déjà accumulés ce tour.',
        price: 8,
        rarity: 'rare',
        usableIn: ['selecting'],
        use: (_run, combat) => {
            const gain = combat.turn.points;
            combat.turn.points += gain;
            return gain > 0 ? `Rune d’écho : +${gain} points (doublés).` : 'Rune d’écho : aucun point à doubler ce tour.';
        },
    },
};

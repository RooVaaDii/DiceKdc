// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Cercles de difficulté (DESIGN.md §9.2). CERCLES[0] = aucun ; les mods des cercles 1..n se
 * cumulent (voir computeMods dans core/mods.ts). Chaque cercle ajoute UNE contrainte et
 * multiplie les cendres gagnées par 1,15 (cumul multiplicatif : cercle 8 ≈ ×3,06).
 * Toutes les contraintes passent par RunMods, sauf la fiole en moins du cercle 8 (CercleDef.fiolesDelta,
 * appliquée par newRun). Ordre calé par `npm run balance` : chaque cercle coûte ~4 à 9 points de victoire
 * au bot malin (docs/BALANCE.md). « Une élite de plus » a été retirée : mesurée comme un bonus (plus de
 * récompenses), pas comme une contrainte.
 */
const CENDRES = 1.15;
export const CERCLES = [
    { level: 0, name: 'Aucun cercle', desc: 'La descente, sans contrainte.', mods: {} },
    {
        level: 1,
        name: 'Les marchands avides',
        desc: 'Prix de la boutique +20 %. Cendres +15 %.',
        mods: { shopPriceMult: 1.2, cendresMult: CENDRES },
    },
    {
        level: 2,
        name: 'Les chairs épaisses',
        desc: 'Ennemis : +10 % de PV. Cendres +15 %.',
        mods: { enemyHpMult: 1.1, cendresMult: CENDRES },
    },
    {
        level: 3,
        name: 'Les lames affûtées',
        desc: 'Attaques ennemies : +1 dégât par coup. Cendres +15 %.',
        mods: { enemyAttackBonus: 1, cendresMult: CENDRES },
    },
    {
        level: 4,
        name: 'Les os friables',
        desc: 'Chaque Farkle vous coûte 3 PV. Cendres +15 %.',
        mods: { bustDamage: 3, cendresMult: CENDRES },
    },
    {
        level: 5,
        name: 'Les cinq maudits',
        desc: 'Malédiction permanente : les 5 isolés ne marquent pas. Cendres +15 %.',
        mods: { permanentCurse: 'noFives', cendresMult: CENDRES },
    },
    {
        level: 6,
        name: 'Les crocs rouillés',
        desc: 'Attaques ennemies : encore +1 dégât par coup (+2 au total). Cendres +15 %.',
        mods: { enemyAttackBonus: 1, cendresMult: CENDRES },
    },
    {
        level: 7,
        name: 'Les morts tenaces',
        desc: 'Ennemis : encore +5 % de PV. Cendres +15 %.',
        mods: { enemyHpMult: 1.05, cendresMult: CENDRES },
    },
    {
        level: 8,
        name: 'Les fioles fêlées',
        desc: 'Une fiole de moins au départ. Cendres +15 %.',
        mods: { cendresMult: CENDRES },
        fiolesDelta: -1,
    },
];

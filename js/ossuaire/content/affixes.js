// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Affixes d'élite (DESIGN.md §9.5). Tirés à la génération de carte (MapNode.affix),
 * interprétés par le moteur de combat. Clé = id.
 */
export const AFFIXES = {
    blinde: {
        id: 'blinde',
        name: 'Blindé',
        desc: 'PV ×1,4.',
        hpMult: 1.4,
    },
    vampire: {
        id: 'vampire',
        name: 'Vampire',
        desc: 'Récupère en PV 50 % des dégâts qu’il vous inflige.',
        passive: { kind: 'vampiric', value: 50 },
    },
    epineux: {
        id: 'epineux',
        name: 'Épineux',
        desc: 'Chaque encaissement vous coûte 3 PV (la Garde absorbe).',
        passive: { kind: 'thorns', value: 3 },
    },
    enrage: {
        id: 'enrage',
        name: 'Enragé',
        desc: 'Gagne 1 de force à chaque tour.',
        strengthPerTurn: 1,
    },
    maudit: {
        id: 'maudit',
        name: 'Maudit',
        desc: 'Pose une malédiction au hasard à chaque tour, en plus de son intention.',
        curseEveryTurn: true,
    },
};

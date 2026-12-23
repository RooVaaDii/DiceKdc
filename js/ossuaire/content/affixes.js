// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Affixes d'élite (DESIGN.md §9.5). Tirés à la génération de carte (MapNode.affix),
 * interprétés par le moteur de combat. Clé = id.
 */
export const AFFIXES = {
    blinde: {
        id: 'blinde',
        name: 'Blindé',
        desc: '+40 % de PV.',
        hpMult: 1.4,
    },
    vampire: {
        id: 'vampire',
        name: 'Vampire',
        desc: 'Se soigne de la moitié des PV qu’il vous prend.',
        passive: { kind: 'vampiric', value: 50 },
    },
    epineux: {
        id: 'epineux',
        name: 'Épineux',
        desc: 'Vous perdez 3 PV chaque fois que vous encaissez.',
        passive: { kind: 'thorns', value: 3 },
    },
    enrage: {
        id: 'enrage',
        name: 'Enragé',
        desc: 'Gagne 1 de force à la fin de chacun de ses tours.',
        strengthPerTurn: 1,
    },
    maudit: {
        id: 'maudit',
        name: 'Maudit',
        desc: 'Vous maudit à chacun de ses tours, en plus de son action.',
        curseEveryTurn: true,
    },
};

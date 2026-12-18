// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Les 10 traits de dés (DESIGN.md §2 et §9.4). Un trait s'applique quand le dé fait partie
 * d'une combinaison mise de côté. forgePrice = prix d'incrustation à la forge, avant remises.
 * Repères : effet défensif ou économique 8–10, mult 11–14, risque/récompense 16.
 */
export const TRAITS = {
    ardent: {
        id: 'ardent',
        name: 'Ardent',
        desc: '+50 points quand il marque.',
        forgePrice: 8,
    },
    vitrail: {
        id: 'vitrail',
        name: 'Vitrail',
        desc: '×1,5 mult à l’encaissement s’il a marqué ce tour. 1 chance sur 6 de se briser en fin de combat (remplacé par un Dé d’os).',
        forgePrice: 14,
    },
    dore: {
        id: 'dore',
        name: 'Doré',
        desc: '+2 or quand il marque.',
        forgePrice: 9,
    },
    sanglant: {
        id: 'sanglant',
        name: 'Sanglant',
        desc: 'Soigne 2 PV quand il marque.',
        forgePrice: 9,
    },
    pierre: {
        id: 'pierre',
        name: 'Pierre',
        desc: '+3 Garde quand il marque.',
        forgePrice: 8,
    },
    echo: {
        id: 'echo',
        name: 'Écho',
        desc: 'La combinaison qui le contient rapporte +1 mult.',
        forgePrice: 12,
    },
    lunaire: {
        id: 'lunaire',
        name: 'Lunaire',
        desc: '+3 mult si sa mise de côté déclenche des dés brûlants.',
        forgePrice: 11,
    },
    givre: {
        id: 'givre',
        name: 'Givre',
        desc: 'Quand il marque, l’ennemi perd 2 de force (min 0) ; s’il n’en a pas, +2 Garde.',
        forgePrice: 10,
    },
    venin: {
        id: 'venin',
        name: 'Venin',
        desc: 'Quand il marque, +1 poison sur l’ennemi (une fois par tour).',
        forgePrice: 30,
    },
    ecorche: {
        id: 'ecorche',
        name: 'Écorché',
        desc: 'Sa combinaison rapporte ×1,5 points, mais vous perdez 3 PV (sans descendre sous 1 PV).',
        forgePrice: 22,
    },
};

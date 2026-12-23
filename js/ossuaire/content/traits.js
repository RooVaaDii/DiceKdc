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
        desc: '×1,5 mult s’il a marqué ce tour. 1 chance sur 6 de se briser après le combat.',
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
        desc: '+2 PV quand il marque.',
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
        desc: '+1 mult quand il marque.',
        forgePrice: 12,
    },
    lunaire: {
        id: 'lunaire',
        name: 'Lunaire',
        desc: '+3 mult s’il déclenche des dés brûlants.',
        forgePrice: 11,
    },
    givre: {
        id: 'givre',
        name: 'Givre',
        desc: 'Quand il marque, l’ennemi perd 2 de force. S’il n’en a pas : +2 Garde.',
        forgePrice: 10,
    },
    venin: {
        id: 'venin',
        name: 'Venin',
        desc: '+1 charge de poison quand il marque, une fois par tour.',
        forgePrice: 30,
    },
    ecorche: {
        id: 'ecorche',
        name: 'Écorché',
        desc: '×1,5 points sur sa combinaison, mais vous perdez 3 PV.',
        forgePrice: 22,
    },
};

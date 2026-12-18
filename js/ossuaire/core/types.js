// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * OSSUAIRE — contrat partagé.
 *
 * Règle d'or : tout ce qui est dans RunState / MetaState est sérialisable en JSON.
 * Les définitions de contenu (qui peuvent porter des fonctions) sont référencées par id
 * et résolues via les registres de src/content/.
 * Voir docs/DESIGN.md pour les règles.
 */
export const DIE_TRAITS = ['ardent', 'vitrail', 'dore', 'sanglant', 'pierre', 'echo', 'lunaire', 'givre', 'venin', 'ecorche'];
export const COMBO_KINDS = [
    'one',
    'five',
    'triple',
    'quad',
    'quint',
    'sext',
    'lowStraight',
    'highStraight',
    'fullStraight',
    'threePairs',
    'twoTriples',
];

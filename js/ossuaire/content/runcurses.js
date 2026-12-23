// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Malédictions de run des coffres maudits (DESIGN.md §9.7). Clé = id.
 * Active pendant `combats` combats gagnés. `value` selon le type :
 * bustDamage : PV perdus à chaque Farkle ; enemyStrength : force des ennemis au début du combat ;
 * noFiole : fioles inutilisables (1 = active) ; halfGold : or des combats divisé par 2 (1 = active) ;
 * sealed : dés scellés au début de chaque tour.
 */
export const RUN_CURSES = {
    os_friables: {
        id: 'os_friables',
        name: 'Os friables',
        desc: 'Chaque Farkle vous coûte 5 PV. Se lève après 3 combats gagnés.',
        kind: 'bustDamage',
        value: 5,
        combats: 3,
    },
    sang_echauffe: {
        id: 'sang_echauffe',
        name: 'Sang échauffé',
        desc: 'Les ennemis commencent avec 2 de force. Se lève après 3 combats gagnés.',
        kind: 'enemyStrength',
        value: 2,
        combats: 3,
    },
    colere_morts: {
        id: 'colere_morts',
        name: 'Colère des morts',
        desc: 'Les ennemis commencent avec 4 de force. Se lève après 2 combats gagnés.',
        kind: 'enemyStrength',
        value: 4,
        combats: 2,
    },
    fioles_fendues: {
        id: 'fioles_fendues',
        name: 'Fioles fendues',
        desc: 'Vous ne pouvez plus boire de fiole. Se lève après 2 combats gagnés.',
        kind: 'noFiole',
        value: 1,
        combats: 2,
    },
    bourse_trouee: {
        id: 'bourse_trouee',
        name: 'Bourse trouée',
        desc: 'Les combats rapportent moitié moins d’or. Se lève après 4 combats gagnés.',
        kind: 'halfGold',
        value: 1,
        combats: 4,
    },
    main_liee: {
        id: 'main_liee',
        name: 'Main liée',
        desc: 'Un dé est scellé à chaque tour : vous jouez à cinq. Se lève après 2 combats gagnés.',
        kind: 'sealed',
        value: 1,
        combats: 2,
    },
};

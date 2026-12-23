// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Registre des biomes. Clé = id. Voir docs/DESIGN.md §9.6.
 *
 *   Tier 1 : Catacombes | Carrières de craie (à débloquer, choisi au départ)
 *   Tier 2 : Égouts | Scriptorium | Jardin des gisants
 *   Tier 3 : Clocher | Forteresse de sel | Cathédrale engloutie
 *   Tier 4 : Le Puits (final, carte courte)
 *
 * Chaque biome, sauf les Catacombes, a une règle qui change la façon de jouer :
 * malédiction permanente, ajustement des règles de score, ou bonus/malus par combinaison.
 */
const STRAIGHTS = ['lowStraight', 'highStraight', 'fullStraight'];
const SETS = ['triple', 'quad', 'quint', 'sext'];
export const BIOMES = {
    // ═══════════════ Tier 1 ═══════════════
    catacombes: {
        id: 'catacombes',
        name: 'Catacombes',
        tier: 1,
        desc: 'Des galeries d’ossements empilés avec soin. Quelqu’un tient à l’ordre, ici.',
        enemies: {
            normal: ['rat_charnier', 'squelette', 'goule', 'fossoyeur', 'feu_follet'],
            elite: ['gardien_ossuaire', 'pretre_cendre'],
            boss: 'roi_os',
        },
        next: ['egouts', 'scriptorium'],
        tint: '#6b6252',
    },
    carrieres: {
        id: 'carrieres',
        name: 'Carrières de craie',
        tier: 1,
        desc: 'Des galeries blanches taillées à la main. La poussière étouffe tout, même les petits chiffres.',
        rule: {
            id: 'poussiere_craie',
            name: 'Poussière de craie',
            desc: 'Les 5 isolés ne marquent pas. Les as isolés rapportent +1 mult.',
            scoring: { disabledSingles: [5] },
            onCombo: (combo) => (combo.kind === 'one' ? { mult: 1, text: '+1 mult (Poussière de craie)' } : undefined),
        },
        enemies: {
            normal: ['tailleur_craie', 'mineur_aveugle', 'fossile', 'pipistrelles', 'rat_charnier'],
            elite: ['contremaitre', 'colosse_craie'],
            boss: 'dame_craie',
        },
        next: ['scriptorium', 'jardins'],
        tint: '#737a7a',
    },
    // ═══════════════ Tier 2 ═══════════════
    egouts: {
        id: 'egouts',
        name: 'Égouts de la Lèpre',
        tier: 2,
        desc: 'L’eau monte aux chevilles et ne sent rien de bon. Chaque faux pas coûte cher.',
        rule: {
            id: 'miasmes',
            name: 'Miasmes',
            desc: 'Os friables en permanence : chaque Farkle vous coûte 6 PV.',
            curse: 'brittle',
        },
        enemies: {
            normal: ['roi_rats', 'lepreux', 'sangsue', 'chien_noir', 'pleureuse'],
            elite: ['mere_boues', 'grand_vidangeur'],
            boss: 'lepre_mere',
        },
        next: ['clocher', 'forteresse'],
        tint: '#4f5a40',
    },
    scriptorium: {
        id: 'scriptorium',
        name: 'Scriptorium noyé',
        tier: 2,
        desc: 'Des pupitres sous un pied d’eau, des livres qui flottent. L’ordre des choses y est sacré.',
        rule: {
            id: 'encre_delavee',
            name: 'Encre délavée',
            desc: 'Les suites rapportent +3 mult. Les 5 isolés rapportent 25 points de moins.',
            onCombo: (combo) => {
                if (STRAIGHTS.includes(combo.kind))
                    return { mult: 3, text: '+3 mult (Encre délavée)' };
                if (combo.kind === 'five')
                    return { points: -25, text: '−25 points (Encre délavée)' };
                return undefined;
            },
        },
        enemies: {
            normal: ['copiste_noye', 'enlumineur', 'reliure', 'chien_noir', 'pleureuse'],
            elite: ['archiviste', 'censeur'],
            boss: 'abbe_eaux',
        },
        next: ['forteresse', 'cathedrale'],
        tint: '#3f4f5a',
    },
    jardins: {
        id: 'jardins',
        name: 'Jardin des gisants',
        tier: 2,
        desc: 'Des tombes couchées deux par deux sous les rosiers. Ici, rien ne repose seul.',
        rule: {
            id: 'gisants_jumeaux',
            name: 'Gisants jumeaux',
            desc: 'Les trois paires rapportent +300 points et +4 mult. Les carrés rapportent 1 mult de moins.',
            onCombo: (combo) => {
                if (combo.kind === 'threePairs')
                    return { points: 300, mult: 4, text: '+300 points, +4 mult (Gisants jumeaux)' };
                if (combo.kind === 'quad')
                    return { mult: -1, text: '−1 mult (Gisants jumeaux)' };
                return undefined;
            },
        },
        enemies: {
            normal: ['gisant', 'ronces', 'jardinier', 'jumeaux', 'pleureuse'],
            elite: ['veuve_lierre', 'ange_tombes'],
            boss: 'gisante_roses',
        },
        next: ['cathedrale', 'clocher'],
        tint: '#6e5c5a',
    },
    // ═══════════════ Tier 3 ═══════════════
    clocher: {
        id: 'clocher',
        name: 'Clocher des Pendus',
        tier: 3,
        desc: 'Des cordes partout, et pas toutes pour les cloches. Le bourdon couvre les petites voix.',
        rule: {
            id: 'glas_continu',
            name: 'Glas continu',
            desc: 'Brelan, carré, cinq identiques et six identiques rapportent +2 mult. Les as isolés rapportent 50 points de moins.',
            onCombo: (combo) => {
                if (SETS.includes(combo.kind))
                    return { mult: 2, text: '+2 mult (Glas continu)' };
                if (combo.kind === 'one')
                    return { points: -50, text: '−50 points (Glas continu)' };
                return undefined;
            },
        },
        enemies: {
            normal: ['pendu', 'sonneur', 'corbeaux', 'gargouille', 'heretique'],
            elite: ['bourdon', 'carillonneur'],
            boss: 'pere_pendus',
        },
        next: ['puits'],
        tint: '#584a5c',
    },
    forteresse: {
        id: 'forteresse',
        name: 'Forteresse de Sel',
        tier: 3,
        desc: 'Des remparts blancs qui brûlent les yeux. Rien n’y pousse, rien n’y suit son cours.',
        rule: {
            id: 'murs_sel',
            name: 'Murs de sel',
            desc: 'Les suites ne comptent pas. Les 5 isolés rapportent +1 mult.',
            scoring: { noStraights: true },
            onCombo: (combo) => (combo.kind === 'five' ? { mult: 1, text: '+1 mult (Murs de sel)' } : undefined),
        },
        enemies: {
            normal: ['statue_sel', 'arbaletrier', 'garde_saumure', 'gargouille', 'heretique'],
            elite: ['connetable', 'saunier'],
            boss: 'reine_sel',
        },
        next: ['puits'],
        tint: '#857f72',
    },
    cathedrale: {
        id: 'cathedrale',
        name: 'Cathédrale engloutie',
        tier: 3,
        desc: 'La nef est sous l’eau jusqu’aux vitraux. Les fidèles sont restés à leur place.',
        rule: {
            id: 'nef_noyee',
            name: 'Nef noyée',
            desc: 'Cinq maudits en permanence : les 5 isolés ne marquent pas. Chaque suite rapporte ×1,5 mult à l’encaissement.',
            curse: 'noFives',
            onCombo: (combo) => (STRAIGHTS.includes(combo.kind) ? { xmult: 1.5, text: '×1,5 mult (Nef noyée)' } : undefined),
        },
        enemies: {
            normal: ['choriste_noye', 'brochet_nef', 'vitrail_vivant', 'diacre_algues', 'heretique'],
            elite: ['eveque_noye', 'chose_benitier'],
            boss: 'organiste',
        },
        next: ['puits'],
        tint: '#2f5250',
    },
    // ═══════════════ Tier 4 — final ═══════════════
    puits: {
        id: 'puits',
        name: 'Le Puits',
        tier: 4,
        desc: 'Tout ce qui est tombé finit ici. Il n’y a plus de mur, seulement du fond.',
        rule: {
            id: 'fond_du_puits',
            name: 'Fond du puits',
            desc: 'Dés froids en permanence : six dés mis de côté encaissent le tour. Chaque combinaison de 3 dés ou plus rapporte +1 mult.',
            curse: 'noHotDice',
            onCombo: (combo) => (combo.dice.length >= 3 ? { mult: 1, text: '+1 mult (Fond du puits)' } : undefined),
        },
        enemies: {
            normal: ['ombre_fond', 'echo_puits', 'mains_den_bas', 'remonteur'],
            elite: ['sentinelle_fond', 'mere_eaux_mortes'],
            boss: 'celui_den_bas',
        },
        next: [],
        tint: '#3b3633',
    },
};

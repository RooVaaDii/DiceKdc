// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/** Points de base : voir core/scoring.ts (dépendent de la face). Ici : mult et progression par niveau. */
export const COMBOS = {
    one: { kind: 'one', name: 'As', baseMult: 0, perLevelPoints: 50, perLevelMult: 0, desc: 'Un 1 isolé : 100 points.' },
    five: { kind: 'five', name: 'Cinq', baseMult: 0, perLevelPoints: 30, perLevelMult: 0, desc: 'Un 5 isolé : 50 points.' },
    triple: { kind: 'triple', name: 'Brelan', baseMult: 1, perLevelPoints: 100, perLevelMult: 1, desc: 'Trois dés identiques : face × 100 (brelan d’as : 1000).' },
    quad: { kind: 'quad', name: 'Carré', baseMult: 2, perLevelPoints: 200, perLevelMult: 1, desc: 'Quatre dés identiques : brelan × 2.' },
    quint: { kind: 'quint', name: 'Cinq identiques', baseMult: 3, perLevelPoints: 400, perLevelMult: 2, desc: 'Cinq dés identiques : brelan × 4.' },
    sext: { kind: 'sext', name: 'Six identiques', baseMult: 5, perLevelPoints: 800, perLevelMult: 3, desc: 'Six dés identiques : brelan × 8.' },
    lowStraight: { kind: 'lowStraight', name: 'Petite suite', baseMult: 2, perLevelPoints: 150, perLevelMult: 1, desc: '1-2-3-4-5 : 500 points.' },
    highStraight: { kind: 'highStraight', name: 'Grande suite', baseMult: 2, perLevelPoints: 200, perLevelMult: 1, desc: '2-3-4-5-6 : 750 points.' },
    fullStraight: { kind: 'fullStraight', name: 'Suite royale', baseMult: 4, perLevelPoints: 300, perLevelMult: 2, desc: '1-2-3-4-5-6 : 1500 points.' },
    threePairs: { kind: 'threePairs', name: 'Trois paires', baseMult: 3, perLevelPoints: 150, perLevelMult: 1, desc: 'Trois paires sur six dés : 750 points.' },
    twoTriples: { kind: 'twoTriples', name: 'Deux brelans', baseMult: 5, perLevelPoints: 400, perLevelMult: 2, desc: 'Deux brelans sur six dés : 2500 points.' },
};
export function startingComboLevels() {
    return { one: 1, five: 1, triple: 1, quad: 1, quint: 1, sext: 1, lowStraight: 1, highStraight: 1, fullStraight: 1, threePairs: 1, twoTriples: 1 };
}

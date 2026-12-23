import { describe, expect, it } from './ossuaire-expect.js';
import { startingComboLevels } from '../js/ossuaire/content/combos.js';
import { bestSelection, comboLabel, findCombos, scoringPossible, sumCombos } from '../js/ossuaire/core/scoring.js';
const L = startingComboLevels();
const NO_FIVES = { disabledSingles: [5], noStraights: false };
const NO_STRAIGHTS = { disabledSingles: [], noStraights: true };
/** Résumé lisible : total + liste triée des sortes. */
function score(values, rules, levels = L) {
    const combos = findCombos(values, levels, rules);
    if (!combos)
        return null;
    return { ...sumCombos(combos), kinds: combos.map((c) => c.kind).sort() };
}
describe('findCombos : combinaisons de base', () => {
    it('as isolé', () => expect(score([1])).toEqual({ points: 100, mult: 0, kinds: ['one'] }));
    it('cinq isolé', () => expect(score([5])).toEqual({ points: 50, mult: 0, kinds: ['five'] }));
    it('as + cinq', () => expect(score([1, 5])).toEqual({ points: 150, mult: 0, kinds: ['five', 'one'] }));
    it('brelan de 2', () => expect(score([2, 2, 2])).toEqual({ points: 200, mult: 1, kinds: ['triple'] }));
    it('brelan d’as = 1000', () => expect(score([1, 1, 1])).toEqual({ points: 1000, mult: 1, kinds: ['triple'] }));
    it('carré d’as (2000) et non brelan + as', () => expect(score([1, 1, 1, 1])).toEqual({ points: 2000, mult: 2, kinds: ['quad'] }));
    it('carré de 5 plutôt que brelan + cinq', () => expect(score([5, 5, 5, 5])).toEqual({ points: 1000, mult: 2, kinds: ['quad'] }));
    it('cinq identiques, 3 :  brelan × 4', () => expect(score([3, 3, 3, 3, 3])).toEqual({ points: 1200, mult: 3, kinds: ['quint'] }));
    it('six identiques, 6 :  brelan × 8', () => expect(score([6, 6, 6, 6, 6, 6])).toEqual({ points: 4800, mult: 5, kinds: ['sext'] }));
    it('deux brelans sur six dés : la combinaison v2 (2500) bat brelan + brelan (1200)', () => expect(score([1, 1, 1, 2, 2, 2])).toEqual({ points: 2500, mult: 5, kinds: ['twoTriples'] }));
    it('brelan + as sur quatre dés : pas de combinaison à six dés', () => expect(score([2, 2, 2, 1])).toEqual({ points: 300, mult: 1, kinds: ['one', 'triple'] }));
    it('brelan + cinq', () => expect(score([1, 1, 1, 5])).toEqual({ points: 1050, mult: 1, kinds: ['five', 'triple'] }));
});
describe('findCombos : trois paires et deux brelans (v2)', () => {
    it('trois paires simples', () => expect(score([2, 2, 3, 3, 4, 4])).toEqual({ points: 750, mult: 3, kinds: ['threePairs'] }));
    it('trois paires dans le désordre', () => expect(score([6, 3, 2, 6, 2, 3])).toEqual({ points: 750, mult: 3, kinds: ['threePairs'] }));
    it('quatre 2 + deux 5 : trois paires (750) plutôt que carré + deux cinq (500)', () => expect(score([2, 2, 2, 2, 5, 5])).toEqual({ points: 750, mult: 3, kinds: ['threePairs'] }));
    it('carré + paire compte comme trois paires', () => expect(score([4, 4, 4, 4, 6, 6])).toEqual({ points: 750, mult: 3, kinds: ['threePairs'] }));
    it('carré d’as + deux cinq : 2100 bat trois paires', () => expect(score([1, 1, 1, 1, 5, 5])).toEqual({ points: 2100, mult: 2, kinds: ['five', 'five', 'quad'] }));
    it('paires d’as et de cinq : trois paires (750) bat 2 as + 2 cinq (300) et rend le 3 jouable', () => expect(score([1, 1, 5, 5, 3, 3])).toEqual({ points: 750, mult: 3, kinds: ['threePairs'] }));
    it('deux paires seulement (5 dés) : invalide', () => expect(findCombos([2, 2, 3, 3, 4], L)).toBeNull());
    it('deux paires + deux dés seuls : invalide', () => expect(findCombos([2, 2, 3, 3, 4, 6], L)).toBeNull());
    it('six dés identiques : une seule combinaison, jamais trois paires ni deux brelans', () => expect(score([2, 2, 2, 2, 2, 2])).toEqual({ points: 1600, mult: 5, kinds: ['sext'] }));
    it('deux brelans de 3 et 4', () => expect(score([3, 4, 3, 4, 3, 4])).toEqual({ points: 2500, mult: 5, kinds: ['twoTriples'] }));
    it('deux brelans d’as et de cinq : 2500 bat 1000 + 500', () => expect(score([1, 5, 1, 5, 1, 5])).toEqual({ points: 2500, mult: 5, kinds: ['twoTriples'] }));
    it('brelan + paire + dé seul : pas de combinaison à six dés', () => expect(score([2, 2, 2, 3, 3, 1])).toBeNull());
    it('les combinaisons à six dés couvrent tous les indices', () => {
        const combos = findCombos([4, 2, 4, 2, 6, 6], L);
        expect(combos).toHaveLength(1);
        expect(combos[0].kind).toBe('threePairs');
        expect(combos[0].face).toBeUndefined();
        expect(combos[0].dice).toEqual([0, 1, 2, 3, 4, 5]);
    });
    it('niveaux : trois paires niveau 3 = 750 + 2 × 150, mult 3 + 2', () => expect(score([2, 2, 3, 3, 4, 4], undefined, { ...L, threePairs: 3 })).toEqual({ points: 1050, mult: 5, kinds: ['threePairs'] }));
    it('niveaux : deux brelans niveau 2 = 2900, mult 7', () => expect(score([2, 2, 2, 3, 3, 3], undefined, { ...L, twoTriples: 2 })).toEqual({ points: 2900, mult: 7, kinds: ['twoTriples'] }));
    it('noFives n’empêche pas trois paires contenant des 5', () => expect(score([5, 5, 2, 2, 3, 3], NO_FIVES)).toEqual({ points: 750, mult: 3, kinds: ['threePairs'] }));
    it('noStraights n’affecte pas trois paires', () => expect(score([2, 2, 3, 3, 4, 4], NO_STRAIGHTS)?.kinds).toEqual(['threePairs']));
    it('suite royale inchangée', () => expect(score([1, 2, 3, 4, 5, 6])?.kinds).toEqual(['fullStraight']));
});
describe('findCombos : jokers et combinaisons v2', () => {
    it('joker complète trois paires', () => expect(score([0, 2, 2, 3, 3, 4])).toEqual({ points: 750, mult: 3, kinds: ['threePairs'] }));
    it('joker complète deux brelans', () => expect(score([0, 1, 1, 1, 2, 2])).toEqual({ points: 2500, mult: 5, kinds: ['twoTriples'] }));
    it('deux jokers + 4,4,6,6 : deux brelans (2500)', () => expect(score([0, 0, 4, 4, 6, 6])).toEqual({ points: 2500, mult: 5, kinds: ['twoTriples'] }));
    it('le Joker d’une combinaison à six dés garde son indice', () => {
        const combos = findCombos([3, 0, 3, 2, 2, 4], L);
        expect(combos[0]).toMatchObject({ kind: 'threePairs', dice: [0, 1, 2, 3, 4, 5] });
    });
    it('six jokers : six as (8000)', () => expect(score([0, 0, 0, 0, 0, 0])).toEqual({ points: 8000, mult: 5, kinds: ['sext'] }));
});
describe('findCombos : suites', () => {
    it('petite suite 1-5', () => expect(score([3, 1, 4, 5, 2])).toEqual({ points: 500, mult: 2, kinds: ['lowStraight'] }));
    it('grande suite 2-6', () => expect(score([2, 3, 4, 5, 6])).toEqual({ points: 750, mult: 2, kinds: ['highStraight'] }));
    it('suite royale [2,3,4,5,6,1]', () => expect(score([2, 3, 4, 5, 6, 1])).toEqual({ points: 1500, mult: 4, kinds: ['fullStraight'] }));
    it('petite suite + cinq', () => expect(score([1, 2, 3, 4, 5, 5])).toEqual({ points: 550, mult: 2, kinds: ['five', 'lowStraight'] }));
    it('petite suite + as', () => expect(score([1, 2, 3, 4, 5, 1])).toEqual({ points: 600, mult: 2, kinds: ['lowStraight', 'one'] }));
    it('grande suite + cinq', () => expect(score([2, 3, 4, 5, 6, 5])).toEqual({ points: 800, mult: 2, kinds: ['five', 'highStraight'] }));
});
describe('findCombos : sélections invalides', () => {
    it('sélection vide', () => expect(findCombos([], L)).toBeNull());
    it('un 2 seul', () => expect(findCombos([2], L)).toBeNull());
    it('brelan + un dé mort', () => expect(findCombos([2, 2, 2, 3], L)).toBeNull());
    it('paire de 4', () => expect(findCombos([4, 4], L)).toBeNull());
    it('quatre dés d’une suite', () => expect(findCombos([1, 2, 3, 4], L)).toBeNull());
});
describe('findCombos : jokers', () => {
    it('joker seul = as', () => expect(score([0])).toEqual({ points: 100, mult: 0, kinds: ['one'] }));
    it('deux jokers = deux as', () => expect(score([0, 0])).toEqual({ points: 200, mult: 0, kinds: ['one', 'one'] }));
    it('joker complète un brelan d’as', () => expect(score([0, 1, 1])).toEqual({ points: 1000, mult: 1, kinds: ['triple'] }));
    it('joker complète une grande suite plutôt qu’une petite', () => expect(score([0, 2, 3, 4, 5])).toEqual({ points: 750, mult: 2, kinds: ['highStraight'] }));
    it('trois jokers = brelan d’as', () => expect(score([0, 0, 0])).toEqual({ points: 1000, mult: 1, kinds: ['triple'] }));
    it('deux jokers + paire de 6 = carré de 6', () => expect(score([6, 6, 0, 0])).toEqual({ points: 1200, mult: 2, kinds: ['quad'] }));
    it('trois jokers + 2,3,4 = suite royale', () => expect(score([0, 0, 0, 2, 3, 4])).toEqual({ points: 1500, mult: 4, kinds: ['fullStraight'] }));
    it('le joker porte la face jouée', () => {
        const combos = findCombos([0, 4, 4], L);
        expect(combos).toHaveLength(1);
        expect(combos[0]).toMatchObject({ kind: 'triple', face: 4, dice: [0, 1, 2] });
    });
});
describe('findCombos : malédictions et règles', () => {
    it('noFives : un 5 isolé ne marque plus', () => expect(findCombos([5], L, NO_FIVES)).toBeNull());
    it('noFives : as + 5 devient invalide', () => expect(findCombos([1, 5], L, NO_FIVES)).toBeNull());
    it('noFives : un brelan de 5 marque toujours', () => expect(score([5, 5, 5], NO_FIVES)).toEqual({ points: 500, mult: 1, kinds: ['triple'] }));
    it('noFives : petite suite + 5 en trop invalide', () => expect(findCombos([1, 2, 3, 4, 5, 5], L, NO_FIVES)).toBeNull());
    it('noFives : un joker isolé vaut encore un as', () => expect(score([0], NO_FIVES)?.points).toBe(100));
    it('as désactivé : le brelan d’as marque toujours', () => expect(score([1, 1, 1], { disabledSingles: [1], noStraights: false })?.points).toBe(1000));
    it('noStraights : petite suite invalide', () => expect(findCombos([1, 2, 3, 4, 5], L, NO_STRAIGHTS)).toBeNull());
    it('noStraights : suite royale invalide', () => expect(findCombos([1, 2, 3, 4, 5, 6], L, NO_STRAIGHTS)).toBeNull());
    it('noStraights : as + cinq restent valides', () => expect(score([1, 5], NO_STRAIGHTS)?.points).toBe(150));
});
describe('findCombos : niveaux et indices', () => {
    it('brelan niveau 3 : +2 × (100 pts, 1 mult)', () => {
        const levels = { ...L, triple: 3 };
        expect(score([4, 4, 4], undefined, levels)).toEqual({ points: 600, mult: 3, kinds: ['triple'] });
    });
    it('as niveau 2 : 150 pts', () => expect(score([1], undefined, { ...L, one: 2 })?.points).toBe(150));
    it('suite royale niveau 2', () => expect(score([1, 2, 3, 4, 5, 6], undefined, { ...L, fullStraight: 2 })).toEqual({ points: 1800, mult: 6, kinds: ['fullStraight'] }));
    it('les indices se réfèrent au tableau passé', () => {
        const combos = findCombos([3, 1, 3, 3], L);
        const triple = combos.find((c) => c.kind === 'triple');
        const one = combos.find((c) => c.kind === 'one');
        expect(triple.dice).toEqual([0, 2, 3]);
        expect(triple.face).toBe(3);
        expect(one.dice).toEqual([1]);
    });
    it('chaque dé apparaît exactement une fois', () => {
        const combos = findCombos([5, 1, 0, 2, 4, 3], L);
        const all = combos.flatMap((c) => c.dice).sort();
        expect(all).toEqual([0, 1, 2, 3, 4, 5]);
    });
});
describe('scoringPossible', () => {
    it('rien ne marque', () => expect(scoringPossible([2, 3, 4, 6, 6, 2])).toBe(false));
    it('liste vide', () => expect(scoringPossible([])).toBe(false));
    it('un as suffit', () => expect(scoringPossible([2, 3, 1])).toBe(true));
    it('un joker suffit', () => expect(scoringPossible([2, 3, 0])).toBe(true));
    it('brelan', () => expect(scoringPossible([4, 4, 6, 4])).toBe(true));
    it('grande suite sans as ni... avec un 5', () => expect(scoringPossible([2, 3, 4, 6, 6], NO_FIVES)).toBe(false));
    it('noFives : seulement des 5 isolés → Farkle', () => expect(scoringPossible([5, 2, 3], NO_FIVES)).toBe(false));
    it('noFives : grande suite compte encore', () => expect(scoringPossible([2, 3, 4, 5, 6], NO_FIVES)).toBe(true));
    it('noFives + noStraights : grande suite → Farkle', () => expect(scoringPossible([2, 3, 4, 5, 6], { disabledSingles: [5], noStraights: true })).toBe(false));
    it('trois paires sauvent du Farkle', () => expect(scoringPossible([2, 2, 3, 3, 4, 4])).toBe(true));
    it('carré + paire sans 1 ni 5 : le carré suffit déjà', () => expect(scoringPossible([4, 4, 4, 4, 6, 6])).toBe(true));
    it('trois paires de 5 maudits : toujours possible', () => expect(scoringPossible([5, 5, 2, 2, 6, 6], { disabledSingles: [1, 5], noStraights: true })).toBe(true));
    it('deux paires sur cinq dés : Farkle', () => expect(scoringPossible([2, 2, 3, 3, 4])).toBe(false));
    it('deux paires + deux dés seuls : Farkle', () => expect(scoringPossible([2, 2, 3, 3, 4, 6])).toBe(false));
    it('joker + 2 jokers... deux jokers et un 6 = brelan', () => expect(scoringPossible([6, 0, 0], { disabledSingles: [1, 5], noStraights: false })).toBe(true));
});
describe('bestSelection', () => {
    it('garde as + brelan + cinq', () => expect(bestSelection([1, 2, 2, 2, 5, 3], L)).toEqual([0, 1, 2, 3, 4]));
    it('vide si Farkle', () => expect(bestSelection([2, 3, 4, 6, 6, 2], L)).toEqual([]));
    it('prend la suite royale entière', () => expect(bestSelection([6, 5, 4, 3, 2, 1], L)).toEqual([0, 1, 2, 3, 4, 5]));
    it('respecte noFives : le 5 isolé est laissé', () => expect(bestSelection([1, 5, 2, 2, 3, 6], L, NO_FIVES)).toEqual([0]));
    it('sans malédiction : as + cinq', () => expect(bestSelection([1, 5, 2, 2, 3, 6], L)).toEqual([0, 1]));
    it('noFives : la suite royale reste la meilleure (seuls les 5 isolés sont maudits)', () => expect(bestSelection([1, 5, 2, 3, 4, 6], L, NO_FIVES)).toEqual([0, 1, 2, 3, 4, 5]));
    it('prend les trois paires entières', () => expect(bestSelection([2, 3, 2, 3, 6, 6], L)).toEqual([0, 1, 2, 3, 4, 5]));
    it('quatre 2 + deux 5 : les six dés (trois paires)', () => expect(bestSelection([2, 2, 2, 2, 5, 5], L)).toEqual([0, 1, 2, 3, 4, 5]));
    it('deux brelans : les six dés', () => expect(bestSelection([1, 1, 1, 5, 5, 5], L)).toEqual([0, 1, 2, 3, 4, 5]));
    it('reste rapide avec trois jokers', () => {
        const t0 = performance.now();
        const pick = bestSelection([0, 0, 0, 2, 3, 4], L);
        expect(pick).toHaveLength(6);
        expect(performance.now() - t0).toBeLessThan(1000);
    });
});
describe('comboLabel', () => {
    it.each([
        [{ kind: 'one', face: 1 }, 'As'],
        [{ kind: 'five', face: 5 }, 'Cinq'],
        [{ kind: 'triple', face: 4 }, 'Brelan de 4'],
        [{ kind: 'triple', face: 1 }, 'Brelan d’as'],
        [{ kind: 'quad', face: 6 }, 'Carré de 6'],
        [{ kind: 'quint', face: 1 }, 'Cinq identiques (as)'],
        [{ kind: 'sext', face: 2 }, 'Six identiques (2)'],
        [{ kind: 'lowStraight' }, 'Petite suite'],
        [{ kind: 'highStraight' }, 'Grande suite'],
        [{ kind: 'fullStraight' }, 'Suite royale'],
        [{ kind: 'threePairs' }, 'Trois paires'],
        [{ kind: 'twoTriples' }, 'Deux brelans'],
    ])('%o → %s', (combo, label) => expect(comboLabel(combo)).toBe(label));
});

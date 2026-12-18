import { afterAll, beforeAll, describe, expect, it } from './ossuaire-expect.js';
import { CERCLES, HERITAGES } from '../js/ossuaire/content/index.js';
import { computeMods, defaultRunMods, runCurseValue } from '../js/ossuaire/core/mods.js';
import { constDice, installFixtures, makeRun } from './ossuaire-fixtures.js';
/** Cercles de test : remplacent le registre le temps du fichier (chaque fichier de test est isolé). */
const FX_CERCLES = [
    { level: 0, name: 'Aucun', desc: '', mods: {} },
    { level: 1, name: 'C1', desc: '', mods: { extraElites: 1 } },
    { level: 2, name: 'C2', desc: '', mods: { enemyHpMult: 1.15 } },
    { level: 3, name: 'C3', desc: '', mods: { shopPriceMult: 1.2, cendresMult: 1.15 } },
    { level: 4, name: 'C4', desc: '', mods: { enemyAttackBonus: 2, permanentCurse: 'noFives' } },
    { level: 5, name: 'C5', desc: '', mods: { bustDamage: 3, interestCap: 3, forgeDiscount: 0.5 } },
    { level: 6, name: 'C6', desc: '', mods: { enemyHpMult: 1.25, permanentCurse: 'halfMult' } },
];
function heritage(id, mods) {
    return {
        id,
        name: id,
        flavor: '',
        desc: '',
        unlockedByDefault: true,
        dice: ['os', 'os', 'os', 'os', 'os', 'os'],
        relics: [],
        runes: [],
        hpDelta: 0,
        goldDelta: 0,
        fiolesDelta: 0,
        mods,
    };
}
let saved = [];
beforeAll(() => {
    installFixtures();
    saved = CERCLES.splice(0, CERCLES.length, ...FX_CERCLES);
    HERITAGES['fx_neutre'] = heritage('fx_neutre', {});
    HERITAGES['fx_forge'] = heritage('fx_forge', { forgeDiscount: 0.6, runeDiscount: 0.3, interestCap: 8 });
    HERITAGES['fx_sang'] = heritage('fx_sang', { healOnBank: 2, baseMult: 0.5, graceBonus: 1, enemyHpMult: 0.9 });
    HERITAGES['fx_maudit'] = heritage('fx_maudit', { permanentCurse: 'brittle', cendresMult: 2 });
});
afterAll(() => {
    CERCLES.splice(0, CERCLES.length, ...saved);
});
describe('defaultRunMods', () => {
    it('valeurs neutres', () => {
        expect(defaultRunMods()).toEqual({
            forgeDiscount: 0,
            interestCap: 5,
            healOnBank: 0,
            runeDiscount: 0,
            shopPriceMult: 1,
            enemyHpMult: 1,
            enemyAttackBonus: 0,
            extraElites: 0,
            bustDamage: 0,
            permanentCurse: null,
            graceBonus: 0,
            cendresMult: 1,
            baseMult: 0,
        });
    });
    it('nouvel objet à chaque appel', () => expect(defaultRunMods()).not.toBe(defaultRunMods()));
});
describe('computeMods', () => {
    it('héritage neutre, cercle 0 : défauts', () => expect(computeMods('fx_neutre', 0)).toEqual(defaultRunMods()));
    it('héritage inconnu : défauts, sans erreur', () => expect(computeMods('inexistant', 0)).toEqual(defaultRunMods()));
    it('héritage inconnu + cercles : seuls les cercles comptent', () => expect(computeMods('inexistant', 1)).toEqual({ ...defaultRunMods(), extraElites: 1 }));
    it('additions de l’héritage', () => {
        const m = computeMods('fx_sang', 0);
        expect(m).toMatchObject({ healOnBank: 2, baseMult: 0.5, graceBonus: 1, enemyHpMult: 0.9 });
    });
    it('interestCap : la valeur fournie remplace', () => {
        expect(computeMods('fx_forge', 0).interestCap).toBe(8);
        expect(computeMods('fx_forge', 5).interestCap).toBe(3); // le cercle 5 remplace à son tour
    });
    it('cercles cumulatifs 1..n', () => {
        const m = computeMods('fx_neutre', 3);
        expect(m.extraElites).toBe(1);
        expect(m.enemyHpMult).toBeCloseTo(1.15);
        expect(m.shopPriceMult).toBeCloseTo(1.2);
        expect(m.cendresMult).toBeCloseTo(1.15);
        expect(m.enemyAttackBonus).toBe(0);
    });
    it('multiplicateurs multipliés (héritage × cercles)', () => {
        const m = computeMods('fx_sang', 6);
        expect(m.enemyHpMult).toBeCloseTo(0.9 * 1.15 * 1.25);
        expect(computeMods('fx_maudit', 3).cendresMult).toBeCloseTo(2 * 1.15);
    });
    it('remises additionnées puis plafonnées à 0,9', () => {
        const m = computeMods('fx_forge', 5);
        expect(m.forgeDiscount).toBeCloseTo(0.9);
        expect(m.runeDiscount).toBeCloseTo(0.3);
    });
    it('permanentCurse : la dernière non nulle gagne', () => {
        expect(computeMods('fx_maudit', 0).permanentCurse).toBe('brittle');
        expect(computeMods('fx_maudit', 3).permanentCurse).toBe('brittle');
        expect(computeMods('fx_maudit', 4).permanentCurse).toBe('noFives');
        expect(computeMods('fx_maudit', 6).permanentCurse).toBe('halfMult');
    });
    it('additions cumulées', () => {
        const m = computeMods('fx_neutre', 6);
        expect(m).toMatchObject({ extraElites: 1, enemyAttackBonus: 2, bustDamage: 3 });
    });
    it('cercle au-delà du registre : borné au dernier cercle', () => expect(computeMods('fx_neutre', 99)).toEqual(computeMods('fx_neutre', 6)));
    it('cercle négatif ou invalide : aucun cercle', () => {
        expect(computeMods('fx_neutre', -2)).toEqual(defaultRunMods());
        expect(computeMods('fx_neutre', Number.NaN)).toEqual(defaultRunMods());
    });
    it('ne modifie pas les défs de contenu', () => {
        computeMods('fx_sang', 6);
        expect(HERITAGES['fx_sang'].mods).toEqual({ healOnBank: 2, baseMult: 0.5, graceBonus: 1, enemyHpMult: 0.9 });
        expect(FX_CERCLES[2].mods).toEqual({ enemyHpMult: 1.15 });
    });
});
describe('runCurseValue', () => {
    it('aucune malédiction : 0', () => expect(runCurseValue(makeRun(constDice([1, 1, 1, 1, 1, 1])), 'bustDamage')).toBe(0));
    it('somme des valeurs du type demandé', () => {
        const run = makeRun(constDice([1, 1, 1, 1, 1, 1]), {
            runCurses: [
                { defId: 'fx_rc_farkle', combatsLeft: 2 },
                { defId: 'fx_rc_farkle', combatsLeft: 1 },
                { defId: 'fx_rc_force', combatsLeft: 3 },
            ],
        });
        expect(runCurseValue(run, 'bustDamage')).toBe(8);
        expect(runCurseValue(run, 'enemyStrength')).toBe(3);
        expect(runCurseValue(run, 'sealed')).toBe(0);
    });
    it('ignore les malédictions épuisées et les ids inconnus', () => {
        const run = makeRun(constDice([1, 1, 1, 1, 1, 1]), {
            runCurses: [
                { defId: 'fx_rc_farkle', combatsLeft: 0 },
                { defId: 'inconnue', combatsLeft: 2 },
                { defId: 'fx_rc_or', combatsLeft: 1 },
            ],
        });
        expect(runCurseValue(run, 'bustDamage')).toBe(0);
        expect(runCurseValue(run, 'halfGold')).toBe(1);
    });
    it('runCurses absent (vieille sauvegarde) : 0', () => {
        const run = makeRun(constDice([1, 1, 1, 1, 1, 1]));
        delete run.runCurses;
        expect(runCurseValue(run, 'sealed')).toBe(0);
    });
});

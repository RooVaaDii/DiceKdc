import { beforeAll, describe, expect, it } from './ossuaire-expect.js';
import { BRUTALITE_MULT, TACTIQUE_POINTS, acknowledgeBust, bank, canCommit, checkFarkle, currentIntent, currentRules, holdBest, intentLabel, previewHeld, rollAgain, runEnemyTurn, startCombat, startWager, toggleHold, useRune, } from '../js/ossuaire/core/combat.js';
import { defaultRunMods } from '../js/ossuaire/core/mods.js';
import { FX_AFFIX, FX_BRITTLE_BIOME, FX_NO_STRAIGHTS_BIOME, affixMap, constDice, die, hold, installFixtures, makeRun } from './ossuaire-fixtures.js';
beforeAll(installFixtures);
/** Dés constants : as en 0, cinq en 1, rien d'autre ne marque. */
const AS_CINQ = [1, 5, 2, 2, 3, 6];
/** Brelan d'as (0-2), cinq (3), deux dés morts. */
const BRELAN = [1, 1, 1, 5, 2, 3];
/** Aucun sous-ensemble ne marque : Farkle à chaque lancer. */
const FARKLE = [2, 3, 4, 6, 2, 3];
function fight(values, enemyId = 'fx_cible', overrides = {}) {
    const run = makeRun(constDice(values), overrides);
    const c = startCombat(run, enemyId);
    return { run, c };
}
/** Force le tour ennemi sur l'intention d'index donné. */
function enemyPlays(run, intentIndex) {
    const c = run.combat;
    if (intentIndex !== undefined)
        c.enemy.intentIndex = intentIndex;
    c.phase = 'enemyTurn';
    runEnemyTurn(run);
}
describe('startCombat', () => {
    it('prépare le combat et lance le premier tour', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur', { scrolls: { brutalite: 2, tactique: 3, survie: 0 } });
        expect(run.phase).toBe('combat');
        expect(run.combat).toBe(c);
        expect(c.dice.map((d) => d.slot)).toEqual([0, 1, 2, 3, 4, 5]);
        expect(c.dice.map((d) => d.value)).toEqual(AS_CINQ);
        expect(c.dice.every((d) => d.state === 'table' && d.rollId === 1)).toBe(true);
        expect(c.enemy).toEqual({
            defId: 'fx_rongeur',
            hp: 300,
            maxHp: 300,
            shield: 0,
            strength: 0,
            intentIndex: 0,
            poison: 0,
            phase: 1,
            affix: null,
            passive: null,
            turnsPlayed: 0,
        });
        expect(c).toMatchObject({ wager: null, banks: 0, phaseShift: null });
        expect(c.phase).toBe('selecting');
        expect(c.turnNumber).toBe(1);
        expect(c.turn).toMatchObject({ points: 3 * TACTIQUE_POINTS, mult: 1 + 2 * BRUTALITE_MULT, xmult: 1, rolls: 1, hotDice: 0, graceUsed: false });
        expect(c.grace).toBe(3);
    });
    it('les valeurs lancées viennent des faces du dé et sont reproductibles', () => {
        const faces = [2, 4, 4, 6, 6, 6];
        const a = makeRun([die(faces), die(faces), die(faces), die(1), die(1), die(1)]);
        const b = makeRun([die(faces), die(faces), die(faces), die(1), die(1), die(1)]);
        startCombat(a, 'fx_cible');
        startCombat(b, 'fx_cible');
        const va = a.combat.dice.map((d) => d.value);
        expect(va).toEqual(b.combat.dice.map((d) => d.value));
        for (const v of va.slice(0, 3))
            expect(faces).toContain(v);
        expect(a.rngState).toBe(b.rngState);
    });
    it('onCombatStart : la garde des reliques est conservée au premier tour', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', { relics: [{ uid: 'r1', defId: 'fx_garde', counter: 0 }] });
        expect(c.playerGuard).toBe(10);
        expect(c.lastEvents.some((e) => e.kind === 'relic' && e.ref === 'r1')).toBe(true);
        hold(run, [0]);
        bank(run);
        runEnemyTurn(run); // attaque 7, parée
        expect(run.hp).toBe(60);
        expect(c.playerGuard).toBe(0); // nouveau tour : garde à zéro
    });
});
describe('sélection et mise de côté', () => {
    it('rollAgain met de côté puis relance la table', () => {
        const { run, c } = fight(BRELAN);
        hold(run, [0, 1, 2]);
        expect(canCommit(run)).toBe(true);
        rollAgain(run);
        expect(c.turn.points).toBe(1000);
        expect(c.turn.mult).toBe(2);
        expect(c.turn.rolls).toBe(2);
        expect(c.turn.combos).toHaveLength(1);
        expect(c.turn.combos[0]).toMatchObject({ kind: 'triple', face: 1, dice: [0, 1, 2] });
        expect(c.dice.slice(0, 3).every((d) => d.state === 'set' && d.rollId === 1)).toBe(true);
        expect(c.dice.slice(3).every((d) => d.state === 'table' && d.rollId === 2)).toBe(true);
        expect(c.lastEvents[0]).toMatchObject({ source: 'Brelan d’as', kind: 'combo', points: 1000, mult: 1 });
    });
    it('les combos portent des slots, pas des indices de sélection', () => {
        const { run, c } = fight([2, 2, 1, 3, 5, 6]);
        hold(run, [2, 4]);
        rollAgain(run);
        expect(c.turn.combos.map((cb) => cb.dice).sort()).toEqual([[2], [4]]);
    });
    it('sélection invalide : rien ne bouge, dés morts signalés', () => {
        const { run, c } = fight(BRELAN);
        hold(run, [0, 4]);
        expect(canCommit(run)).toBe(false);
        const preview = previewHeld(run);
        expect(preview).toMatchObject({ valid: false, points: 100, deadSlots: [4] });
        rollAgain(run);
        bank(run);
        expect(c.phase).toBe('selecting');
        expect(c.turn.points).toBe(0);
        expect(c.dice[0].state).toBe('held');
    });
    it('rien de sélectionné : impossible d’encaisser', () => {
        const { run, c } = fight(BRELAN);
        bank(run);
        expect(c.phase).toBe('selecting');
    });
    it('toggleHold bascule table/held et vide lastEvents', () => {
        const { run, c } = fight(BRELAN);
        hold(run, [0, 1, 2]);
        rollAgain(run);
        expect(c.lastEvents.length).toBeGreaterThan(0);
        toggleHold(run, 3);
        expect(c.dice[3].state).toBe('held');
        expect(c.lastEvents).toEqual([]);
        toggleHold(run, 3);
        expect(c.dice[3].state).toBe('table');
        toggleHold(run, 0); // dé déjà mis de côté : sans effet
        expect(c.dice[0].state).toBe('set');
    });
    it('holdBest sélectionne la meilleure combinaison de la table', () => {
        const { run, c } = fight(BRELAN);
        holdBest(run);
        expect(c.dice.filter((d) => d.state === 'held').map((d) => d.slot)).toEqual([0, 1, 2, 3]);
        expect(previewHeld(run)).toMatchObject({ valid: true, points: 1050, mult: 1 });
    });
});
describe('dés brûlants', () => {
    it('six dés mis de côté : on relance les six', () => {
        const { run, c } = fight([1, 1, 1, 1, 1, 1]);
        hold(run, [0, 1, 2, 3, 4, 5]);
        rollAgain(run);
        expect(c.turn.points).toBe(8000);
        expect(c.turn.hotDice).toBe(1);
        expect(run.stats.hotDice).toBe(1);
        expect(c.dice.every((d) => d.state === 'table' && d.rollId === 2)).toBe(true);
        expect(c.lastEvents.some((e) => e.source === 'Dés brûlants')).toBe(true);
        expect(c.phase).toBe('selecting');
    });
    it('noHotDice : le tour s’encaisse de force', () => {
        const { run, c } = fight([1, 1, 1, 1, 1, 1]);
        c.activeCurses = ['noHotDice'];
        hold(run, [0, 1, 2, 3, 4, 5]);
        rollAgain(run);
        expect(c.turn.hotDice).toBe(0);
        expect(c.lastDamage).toBe(8000 * 6);
        expect(c.phase).toBe('enemyTurn');
    });
});
describe('Farkle et Grâce', () => {
    it('Farkle sans Grâce : phase busted, puis tour ennemi', () => {
        const { run, c } = fight(FARKLE, 'fx_cible', { relics: [{ uid: 'r1', defId: 'fx_relique', counter: 0 }] });
        expect(c.phase).toBe('busted');
        expect(run.stats.busts).toBe(1);
        expect(run.gold).toBe(5); // onBust de la relique
        expect(c.lastEvents.some((e) => e.kind === 'relic' && e.ref === 'r1')).toBe(true);
        acknowledgeBust(run);
        expect(c.phase).toBe('enemyTurn');
        expect(c.lastEvents).toEqual([]);
        runEnemyTurn(run);
        expect(run.hp).toBe(53);
        expect(c.turnNumber).toBe(2);
        expect(run.stats.busts).toBe(2);
    });
    it('Grâce : le Farkle est rattrapé par une relance', () => {
        const { run, c } = fight([1, 1, 1, 1, 1, 1], 'fx_cible', { scrolls: { brutalite: 0, tactique: 1, survie: 0 } });
        c.dice.forEach((d, i) => (d.value = FARKLE[i]));
        const rollIds = c.dice.map((d) => d.rollId);
        expect(checkFarkle(run)).toBe(false);
        expect(c.grace).toBe(0);
        expect(c.turn.graceUsed).toBe(true);
        expect(c.phase).toBe('selecting');
        expect(c.dice.map((d) => d.value)).toEqual([1, 1, 1, 1, 1, 1]);
        expect(c.dice.map((d) => d.rollId)).toEqual(rollIds.map((r) => r + 1));
    });
    it('Grâce : une seule par tour, et le Farkle tient si la relance rate', () => {
        const { run, c } = fight(FARKLE, 'fx_cible', { scrolls: { brutalite: 0, tactique: 2, survie: 0 } });
        expect(c.grace).toBe(1);
        expect(c.turn.graceUsed).toBe(true);
        expect(c.phase).toBe('busted');
        acknowledgeBust(run);
        runEnemyTurn(run);
        expect(c.grace).toBe(0);
        expect(c.phase).toBe('busted');
    });
    it('le Farkle ne remet pas le tour à zéro ; une rune de relance le sauve', () => {
        const { run, c } = fight([1, 1, 1, 2, 3, 4], 'fx_cible', { runes: ['fx_relance'] });
        // Utilisable seulement en phase busted.
        expect(useRune(run, 0)).toBeNull();
        expect(run.runes).toEqual(['fx_relance']);
        hold(run, [0, 1, 2]);
        rollAgain(run); // 2, 3, 4 : Farkle
        expect(c.phase).toBe('busted');
        expect(c.turn.points).toBe(1000);
        expect(useRune(run, 0)).not.toBeNull();
        expect(run.runes).toEqual([]);
        expect(c.phase).toBe('selecting');
        expect(c.lastEvents.some((e) => e.kind === 'rune')).toBe(true);
        expect(c.dice[3].value).toBe(1);
        holdBest(run);
        bank(run);
        expect(c.lastDamage).toBe(1100 * 2);
    });
    it('rune de test : annule le Farkle (fixture)', () => {
        const { run, c } = fight(FARKLE, 'fx_cible', { runes: ['fx_annule'] });
        expect(useRune(run, 0)).toBe('Farkle annulé');
        expect(c.phase).toBe('selecting');
    });
    it('le tour suivant repart de zéro après un Farkle', () => {
        const { run, c } = fight([1, 1, 1, 2, 3, 4]);
        hold(run, [0, 1, 2]);
        rollAgain(run);
        acknowledgeBust(run);
        runEnemyTurn(run);
        expect(c.turn).toMatchObject({ points: 0, mult: 1, xmult: 1, combos: [], rolls: 1 });
        expect(c.dice.every((d) => d.state === 'table')).toBe(true);
    });
});
describe('encaissement', () => {
    it('dégâts = points × mult × xmult, stats mises à jour', () => {
        const { run, c } = fight(BRELAN);
        hold(run, [0, 1, 2, 3]);
        bank(run);
        expect(c.lastDamage).toBe(2100);
        expect(c.enemy.hp).toBe(100_000 - 2100);
        expect(c.totalDamage).toBe(2100);
        expect(run.stats.totalDamage).toBe(2100);
        expect(run.stats.bestHit).toBe(2100);
        expect(c.phase).toBe('enemyTurn');
        const ev = c.lastEvents.at(-1);
        expect(ev).toMatchObject({ kind: 'bank', points: 1050, mult: 2, xmult: 1 });
    });
    it('le bouclier ennemi absorbe d’abord', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        enemyPlays(run, 1); // garde 20
        expect(c.enemy.shield).toBe(20);
        hold(run, [0, 1]);
        bank(run);
        expect(c.lastDamage).toBe(150);
        expect(c.enemy.shield).toBe(0);
        expect(c.enemy.hp).toBe(300 - 130);
    });
    it('le bouclier ennemi retombe au début de son tour', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        enemyPlays(run, 1);
        enemyPlays(run); // malédiction
        expect(c.enemy.shield).toBe(0);
    });
    it('brutalité et halfMult', () => {
        const plain = fight(AS_CINQ, 'fx_cible', { scrolls: { brutalite: 2, tactique: 0, survie: 0 } });
        hold(plain.run, [0]);
        bank(plain.run);
        expect(plain.c.lastDamage).toBe(100 * (1 + 2 * BRUTALITE_MULT));
        const cursed = fight(AS_CINQ, 'fx_cible', { scrolls: { brutalite: 2, tactique: 0, survie: 0 } });
        cursed.c.activeCurses = ['halfMult'];
        hold(cursed.run, [0]);
        bank(cursed.run);
        expect(cursed.c.lastDamage).toBe(50 * (1 + 2 * BRUTALITE_MULT));
        expect(cursed.c.lastEvents.some((e) => e.kind === 'curse')).toBe(true);
    });
    it('victoire', () => {
        const { run, c } = fight(BRELAN, 'fx_rongeur');
        hold(run, [0, 1, 2, 3]);
        bank(run);
        expect(c.phase).toBe('won');
        expect(c.enemy.hp).toBe(0);
        runEnemyTurn(run); // sans effet
        expect(c.phase).toBe('won');
        expect(run.hp).toBe(60);
    });
});
describe('traits et reliques', () => {
    it('ardent, doré, sanglant, pierre, vitrail', () => {
        const dice = [die(1, 'ardent'), die(1, 'dore'), die(1, 'sanglant'), die(1, 'pierre'), die(1, 'vitrail'), die(2)];
        const run = makeRun(dice, { hp: 50 });
        const c = startCombat(run, 'fx_cible');
        hold(run, [0, 1, 2, 3, 4]);
        bank(run);
        expect(c.turn.points).toBe(4000 + 50);
        expect(c.turn.mult).toBe(1 + 3);
        expect(c.turn.xmult).toBe(1.5);
        expect(run.gold).toBe(2);
        expect(run.hp).toBe(52);
        expect(c.playerGuard).toBe(3);
        expect(c.turn.vitrailScored).toEqual([4]);
        expect(c.vitrailUsed).toEqual([4]);
        const traitEvents = c.lastEvents.filter((e) => e.kind === 'trait');
        expect(traitEvents.slice(0, 5).map((e) => e.ref)).toEqual(dice.slice(0, 5).map((d) => d.uid));
        expect(traitEvents.at(-1)).toMatchObject({ xmult: 1.5, ref: dice[4].uid });
        expect(c.lastDamage).toBe(Math.round(4050 * 4 * 1.5));
    });
    it('sanglant ne dépasse pas les PV max', () => {
        const run = makeRun([die(1, 'sanglant'), ...constDice([2, 2, 3, 3, 4])]);
        startCombat(run, 'fx_cible');
        hold(run, [0]);
        rollAgain(run);
        expect(run.hp).toBe(60);
    });
    it('relique : onCombo (compteur, mult) puis onBank (xmult)', () => {
        const { run, c } = fight(BRELAN, 'fx_cible', { relics: [{ uid: 'r1', defId: 'fx_relique', counter: 0 }] });
        hold(run, [0, 1, 2, 3]);
        bank(run);
        expect(run.relics[0].counter).toBe(2);
        expect(c.lastDamage).toBe(1050 * 3 * 2);
        expect(c.lastEvents.filter((e) => e.kind === 'relic' && e.ref === 'r1')).toHaveLength(2);
    });
});
describe('tour ennemi : intentions', () => {
    it('attaque : la Garde absorbe d’abord', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        c.playerGuard = 3;
        enemyPlays(run, 0);
        expect(run.hp).toBe(56);
        expect(c.lastEnemyHit).toBe(4);
        expect(c.enemy.intentIndex).toBe(1);
        expect(c.phase).toBe('selecting');
        expect(c.turnNumber).toBe(2);
    });
    it('garde : bouclier ennemi', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        enemyPlays(run, 1);
        expect(c.enemy.shield).toBe(20);
        expect(run.hp).toBe(60);
        expect(c.lastEnemyHit).toBeNull();
    });
    it('malédiction : active au prochain tour seulement', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        enemyPlays(run, 2);
        expect(c.activeCurses).toEqual(['noFives']);
        expect(c.pendingCurses).toEqual([]);
        expect(currentRules(run).disabledSingles).toContain(5);
        hold(run, [1]);
        expect(canCommit(run)).toBe(false);
        enemyPlays(run); // rage
        expect(c.activeCurses).toEqual([]);
    });
    it('rage puis attaque multiple : force ajoutée à chaque coup', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        enemyPlays(run, 3);
        expect(c.enemy.strength).toBe(3);
        expect(intentLabel(currentIntent(c))).toBe('3 × 7');
        c.playerGuard = 5;
        enemyPlays(run);
        expect(c.lastEnemyHit).toBe(2 + 7 + 7);
        expect(run.hp).toBe(60 - 16);
    });
    it('attaque simple avec force', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        c.enemy.strength = 3;
        expect(currentIntent(c)).toEqual({ kind: 'attack', value: 10 });
        enemyPlays(run, 0);
        expect(run.hp).toBe(50);
    });
    it('soin : plafonné aux PV max, puis le pattern boucle', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        c.enemy.hp = 100;
        enemyPlays(run, 5);
        expect(c.enemy.hp).toBe(150);
        expect(c.enemy.intentIndex).toBe(0);
        c.enemy.hp = 280;
        enemyPlays(run, 5);
        expect(c.enemy.hp).toBe(300);
    });
    it('libellés d’intention', () => {
        expect(intentLabel({ kind: 'attack', value: 8 })).toBe('Attaque 8');
        expect(intentLabel({ kind: 'guard', value: 20 })).toBe('Garde 20');
        expect(intentLabel({ kind: 'curse', value: 0, curse: 'noFives' })).toBe('Malédiction : Cinq maudits');
        expect(intentLabel({ kind: 'heal', value: 12 })).toBe('Soin 12');
        expect(intentLabel({ kind: 'enrage', value: 2 })).toBe('Rage +2');
    });
});
describe('malédictions', () => {
    it('sealedDie : un dé scellé, hors jeu même sur dés brûlants', () => {
        const { run, c } = fight([1, 1, 1, 1, 1, 1]);
        c.pendingCurses = ['sealedDie'];
        enemyPlays(run);
        const sealed = c.dice.filter((d) => d.state === 'sealed');
        expect(sealed).toHaveLength(1);
        const live = c.dice.filter((d) => d.state === 'table').map((d) => d.slot);
        expect(live).toHaveLength(5);
        hold(run, live);
        rollAgain(run);
        expect(c.turn.hotDice).toBe(1);
        expect(sealed[0].state).toBe('sealed');
        expect(c.dice.filter((d) => d.state === 'table')).toHaveLength(5);
    });
    it('brittle : un Farkle coûte 6 PV', () => {
        const { run, c } = fight(FARKLE, 'fx_cible', { map: { biome: FX_BRITTLE_BIOME, nodes: [], rows: 0 } });
        expect(c.activeCurses).toContain('brittle');
        expect(c.phase).toBe('busted');
        expect(run.hp).toBe(54);
    });
    it('brittle mortel : défaite', () => {
        const { run, c } = fight(FARKLE, 'fx_cible', { hp: 4, map: { biome: FX_BRITTLE_BIOME, nodes: [], rows: 0 } });
        expect(c.phase).toBe('lost');
        expect(run.hp).toBe(0);
        expect(useRune(run, 0)).toBeNull();
    });
    it('règle de biome : malédiction permanente et onCombo', () => {
        const { run, c } = fight(BRELAN, 'fx_cible', { map: { biome: 'fx_regle', nodes: [], rows: 0 } });
        expect(c.activeCurses).toEqual(['noFives']);
        hold(run, [3]);
        expect(canCommit(run)).toBe(false);
        toggleHold(run, 3);
        hold(run, [0, 1, 2]);
        rollAgain(run);
        expect(c.turn.points).toBe(1010);
        expect(c.lastEvents.some((e) => e.kind === 'rule' && e.source === 'Règle de test')).toBe(true);
        c.phase = 'enemyTurn';
        runEnemyTurn(run);
        expect(c.activeCurses).toEqual(['noFives']);
    });
    it('règle de biome : pas de suites', () => {
        const { run } = fight([1, 2, 3, 4, 5, 6], 'fx_cible', { map: { biome: FX_NO_STRAIGHTS_BIOME, nodes: [], rows: 0 } });
        hold(run, [0, 1, 2, 3, 4, 5]);
        const preview = previewHeld(run);
        expect(preview.valid).toBe(false);
        expect(preview.deadSlots).toEqual([1, 2, 3, 5]);
    });
});
describe('défaite', () => {
    it('l’attaque ennemie achève le joueur', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', { hp: 5 });
        enemyPlays(run, 0);
        expect(c.phase).toBe('lost');
        expect(run.hp).toBe(0);
        expect(c.lastEnemyHit).toBe(7);
    });
});
// ───────────────────────────── v2 ─────────────────────────────
/** Dés qui ne marquent pas (complètent une main à six sans former de combinaison avec un as). */
const FILL = [2, 3, 4, 6, 6];
function withMods(mods) {
    return { mods: { ...defaultRunMods(), ...mods } };
}
describe('v2 : traits de dés', () => {
    it('écho : +1 mult à la combinaison qui le contient', () => {
        const run = makeRun([die(1, 'echo'), ...constDice(FILL)]);
        const c = startCombat(run, 'fx_cible');
        hold(run, [0]);
        bank(run);
        expect(c.turn.mult).toBe(2);
        expect(c.lastDamage).toBe(200);
        expect(c.lastEvents.some((e) => e.kind === 'trait' && e.mult === 1 && e.ref === run.dice[0].uid)).toBe(true);
    });
    it('lunaire : +3 mult si sa mise de côté déclenche les dés brûlants ; onHotDice des reliques ensuite', () => {
        const run = makeRun([die(1, 'lunaire'), ...constDice([1, 1, 1, 1, 1])], { relics: [{ uid: 'r1', defId: 'fx_brulante', counter: 0 }] });
        const c = startCombat(run, 'fx_cible');
        hold(run, [0, 1, 2, 3, 4, 5]);
        rollAgain(run);
        expect(c.turn.hotDice).toBe(1);
        expect(c.turn.mult).toBe(1 + 5 + 3 + 2);
        expect(run.relics[0].counter).toBe(1);
        const sources = c.lastEvents.map((e) => e.source);
        const hot = sources.indexOf('Dés brûlants');
        const lunar = c.lastEvents.findIndex((e) => e.kind === 'trait' && e.mult === 3);
        const relic = c.lastEvents.findIndex((e) => e.kind === 'relic' && e.ref === 'r1');
        expect(hot).toBeGreaterThanOrEqual(0);
        expect(lunar).toBeGreaterThan(hot);
        expect(relic).toBeGreaterThan(lunar);
    });
    it('lunaire : rien sans dés brûlants', () => {
        const run = makeRun([die(1, 'lunaire'), ...constDice(FILL)]);
        const c = startCombat(run, 'fx_cible');
        hold(run, [0]);
        bank(run);
        expect(c.turn.mult).toBe(1);
    });
    it('lunaire : rien sous « Dés froids » (le tour s’encaisse)', () => {
        const run = makeRun([die(1, 'lunaire'), ...constDice([1, 1, 1, 1, 1])], { relics: [{ uid: 'r1', defId: 'fx_brulante', counter: 0 }] });
        const c = startCombat(run, 'fx_cible');
        c.activeCurses = ['noHotDice'];
        hold(run, [0, 1, 2, 3, 4, 5]);
        rollAgain(run);
        expect(c.turn.mult).toBe(6);
        expect(run.relics[0].counter).toBe(0);
        expect(c.phase).toBe('enemyTurn');
    });
    it('lunaire : seul le dé mis de côté au moment des dés brûlants compte', () => {
        const run = makeRun([die(1, 'lunaire'), ...constDice([1, 1, 5, 5, 5])]);
        const c = startCombat(run, 'fx_cible');
        hold(run, [0]);
        rollAgain(run); // l'as lunaire est mis de côté sans dés brûlants
        hold(run, [1, 2, 3, 4, 5]);
        rollAgain(run); // dés brûlants déclenchés par les autres dés
        expect(c.turn.hotDice).toBe(1);
        expect(c.lastEvents.some((e) => e.kind === 'trait' && e.mult === 3)).toBe(false);
    });
    it('givre : l’ennemi perd 2 force (min 0)', () => {
        const run = makeRun([die(1, 'givre'), die(1, 'givre'), ...constDice([2, 3, 4, 6])]);
        const c = startCombat(run, 'fx_cible');
        c.enemy.strength = 3;
        hold(run, [0, 1]);
        bank(run);
        expect(c.enemy.strength).toBe(0);
        expect(c.playerGuard).toBe(0);
    });
    it('givre : +2 Garde si l’ennemi n’a pas de force', () => {
        const run = makeRun([die(1, 'givre'), die(1, 'givre'), ...constDice([2, 3, 4, 6])]);
        const c = startCombat(run, 'fx_cible');
        hold(run, [0, 1]);
        bank(run);
        expect(c.playerGuard).toBe(4);
        runEnemyTurn(run); // attaque 7, 4 parés
        expect(run.hp).toBe(57);
    });
    it('venin : +1 poison sur l’ennemi', () => {
        const run = makeRun([die(1, 'venin'), ...constDice(FILL)]);
        const c = startCombat(run, 'fx_rongeur');
        hold(run, [0]);
        bank(run);
        expect(c.enemy.poison).toBe(1);
        expect(c.lastEvents.some((e) => e.kind === 'trait' && e.text === '+1 poison')).toBe(true);
    });
    it('écorché : ×1,5 points de sa combinaison, -3 PV', () => {
        const run = makeRun([die(1, 'ecorche'), ...constDice([1, 1, 2, 3, 4])]);
        const c = startCombat(run, 'fx_cible');
        hold(run, [0, 1, 2]);
        bank(run);
        expect(c.turn.points).toBe(1500);
        expect(run.hp).toBe(57);
        expect(c.lastDamage).toBe(3000);
    });
    it('écorché : deux dés écorchés se cumulent (×2,25), -6 PV', () => {
        const run = makeRun([die(1, 'ecorche'), die(1, 'ecorche'), ...constDice([1, 2, 3, 4])]);
        const c = startCombat(run, 'fx_cible');
        hold(run, [0, 1, 2]);
        bank(run);
        expect(c.turn.points).toBe(2250);
        expect(run.hp).toBe(54);
    });
    it('écorché : ne descend jamais sous 1 PV', () => {
        const run = makeRun([die(1, 'ecorche'), ...constDice(FILL)], { hp: 2 });
        const c = startCombat(run, 'fx_cible');
        hold(run, [0]);
        bank(run);
        expect(run.hp).toBe(1);
        expect(c.turn.points).toBe(150);
        expect(c.phase).toBe('enemyTurn');
    });
    it('ScoreDelta.poison : une relique peut empoisonner', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', { relics: [{ uid: 'r1', defId: 'fx_venin', counter: 0 }] });
        hold(run, [0]);
        bank(run);
        expect(c.enemy.poison).toBe(2);
        expect(c.lastEvents.find((e) => e.ref === 'r1')?.text).toBe('+2 poison');
    });
});
describe('v2 : poison', () => {
    it('1,5 % des PV max par charge au début du tour ennemi, puis -1 charge', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        c.enemy.poison = 3;
        enemyPlays(run, 1);
        expect(c.enemy.hp).toBe(300 - 15);
        expect(c.enemy.poison).toBe(2);
        expect(c.lastEvents.some((e) => e.source === 'Poison')).toBe(true);
    });
    it('minimum 1 PV par charge', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible');
        c.enemy.maxHp = 20;
        c.enemy.hp = 20;
        c.enemy.poison = 3;
        enemyPlays(run);
        expect(c.enemy.hp).toBe(17);
        expect(c.enemy.poison).toBe(2);
    });
    it('le poison peut tuer : victoire, l’ennemi ne joue pas', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur');
        c.enemy.hp = 10;
        c.enemy.poison = 2;
        enemyPlays(run, 0);
        expect(c.phase).toBe('won');
        expect(c.enemy.hp).toBe(0);
        expect(run.hp).toBe(60);
    });
});
describe('v2 : passifs d’ennemis', () => {
    it('épines : chaque encaissement coûte des PV, la Garde absorbe', () => {
        const { run, c } = fight(AS_CINQ, 'fx_epines');
        expect(c.enemy.passive).toEqual({ kind: 'thorns', value: 5 });
        c.playerGuard = 3;
        hold(run, [0]);
        bank(run);
        expect(run.hp).toBe(58);
        expect(c.playerGuard).toBe(0);
        expect(c.phase).toBe('enemyTurn');
    });
    it('épines : peuvent achever le joueur', () => {
        const { run, c } = fight(AS_CINQ, 'fx_epines', { hp: 4 });
        hold(run, [0]);
        bank(run);
        expect(c.phase).toBe('lost');
        expect(run.hp).toBe(0);
    });
    it('épines : rien si l’encaissement tue l’ennemi', () => {
        const { run, c } = fight(AS_CINQ, 'fx_epines');
        c.enemy.hp = 50;
        hold(run, [0]);
        bank(run);
        expect(c.phase).toBe('won');
        expect(run.hp).toBe(60);
    });
    it('régénération : % des PV max au début du tour ennemi, plafonnée', () => {
        const { run, c } = fight(AS_CINQ, 'fx_regen');
        c.enemy.hp = 500;
        enemyPlays(run);
        expect(c.enemy.hp).toBe(600);
        c.enemy.hp = 950;
        enemyPlays(run);
        expect(c.enemy.hp).toBe(1000);
    });
    it('cuirasse : -50 % sur chaque encaissement (exprimé en xmult)', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cuirasse');
        hold(run, [0]);
        bank(run);
        expect(c.lastDamage).toBe(50);
        expect(c.turn.xmult).toBe(0.5);
        expect(c.lastEvents.at(-1)).toMatchObject({ kind: 'bank', xmult: 0.5 });
        enemyPlays(run);
        hold(run, [0]);
        bank(run);
        expect(c.lastDamage).toBe(50);
    });
    it('vampirisme : récupère 50 % des PV perdus par le joueur', () => {
        const { run, c } = fight(AS_CINQ, 'fx_vampirique');
        c.enemy.hp = 500;
        enemyPlays(run);
        expect(run.hp).toBe(50);
        expect(c.enemy.hp).toBe(505);
    });
    it('vampirisme : rien si la Garde pare tout', () => {
        const { run, c } = fight(AS_CINQ, 'fx_vampirique');
        c.enemy.hp = 500;
        c.playerGuard = 10;
        enemyPlays(run);
        expect(run.hp).toBe(60);
        expect(c.enemy.hp).toBe(500);
    });
    it('hexer : une malédiction aléatoire en plus tous les 2 tours ennemis', () => {
        const { run, c } = fight(AS_CINQ, 'fx_sorcier');
        enemyPlays(run);
        expect(c.enemy.turnsPlayed).toBe(1);
        expect(c.activeCurses).toEqual([]);
        enemyPlays(run);
        expect(c.enemy.turnsPlayed).toBe(2);
        expect(c.activeCurses).toHaveLength(1);
        expect(run.hp).toBe(40); // l'intention est jouée en plus
        enemyPlays(run);
        expect(c.activeCurses).toEqual([]);
    });
    it('esquive : -50 % sur le premier encaissement du combat seulement', () => {
        const { run, c } = fight(AS_CINQ, 'fx_esquive');
        hold(run, [0]);
        bank(run);
        expect(c.lastDamage).toBe(50);
        expect(c.banks).toBe(1);
        enemyPlays(run);
        hold(run, [0]);
        bank(run);
        expect(c.lastDamage).toBe(100);
        expect(c.banks).toBe(2);
    });
});
describe('v2 : affixes d’élite', () => {
    it('blindé : PV × hpMult, affixe lu sur le nœud courant', () => {
        const { c } = fight(AS_CINQ, 'fx_rongeur', affixMap(FX_AFFIX.blinde, 'fx_rongeur'));
        expect(c.enemy.affix).toBe(FX_AFFIX.blinde);
        expect(c.enemy.maxHp).toBe(450);
        expect(c.enemy.hp).toBe(450);
    });
    it('blindé et mods.enemyHpMult se multiplient', () => {
        const { c } = fight(AS_CINQ, 'fx_rongeur', { ...affixMap(FX_AFFIX.blinde, 'fx_rongeur'), ...withMods({ enemyHpMult: 2 }) });
        expect(c.enemy.maxHp).toBe(900);
    });
    it('vampire : le passif de l’affixe remplace celui de la déf', () => {
        const { run, c } = fight(AS_CINQ, 'fx_epines', affixMap(FX_AFFIX.vampire, 'fx_epines'));
        expect(c.enemy.passive).toEqual({ kind: 'vampiric', value: 50 });
        hold(run, [0]);
        bank(run);
        expect(run.hp).toBe(60); // plus d'épines
    });
    it('épineux : épines 3', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', affixMap(FX_AFFIX.epineux, 'fx_cible'));
        hold(run, [0]);
        bank(run);
        expect(run.hp).toBe(57);
        expect(c.enemy.passive?.kind).toBe('thorns');
    });
    it('enragé : +1 force après chaque tour ennemi', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', affixMap(FX_AFFIX.enrage, 'fx_cible'));
        enemyPlays(run);
        expect(run.hp).toBe(53);
        expect(c.enemy.strength).toBe(1);
        enemyPlays(run);
        expect(run.hp).toBe(45);
        expect(c.enemy.strength).toBe(2);
    });
    it('maudit : une malédiction aléatoire à chaque tour ennemi', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', affixMap(FX_AFFIX.maudit, 'fx_cible'));
        enemyPlays(run);
        expect(c.activeCurses).toHaveLength(1);
        enemyPlays(run);
        expect(c.activeCurses).toHaveLength(1);
    });
    it('affixe inconnu du registre : aucun effet, aucune erreur', () => {
        const { c } = fight(AS_CINQ, 'fx_rongeur', affixMap('inconnu', 'fx_rongeur'));
        expect(c.enemy.maxHp).toBe(300);
        expect(c.enemy.passive).toBeNull();
    });
    it('pas de nœud courant : pas d’affixe', () => {
        const { c } = fight(AS_CINQ, 'fx_rongeur', { ...affixMap(FX_AFFIX.blinde, 'fx_rongeur'), currentNodeId: null });
        expect(c.enemy.affix).toBeNull();
        expect(c.enemy.maxHp).toBe(300);
    });
});
describe('v2 : boss à deux phases', () => {
    it('bascule sous le seuil après un encaissement', () => {
        const { run, c } = fight(AS_CINQ, 'fx_boss');
        c.enemy.hp = 600;
        c.enemy.intentIndex = 1;
        hold(run, [0]);
        bank(run);
        expect(c.enemy.hp).toBe(500);
        expect(c.enemy.phase).toBe(2);
        expect(c.enemy.intentIndex).toBe(0);
        expect(c.enemy.passive).toEqual({ kind: 'armored', value: 20 });
        expect(c.enemy.shield).toBe(50);
        expect(c.phaseShift).toBe('Le Boss de test se relève.');
        expect(c.phase).toBe('enemyTurn');
        expect(currentIntent(c)).toEqual({ kind: 'multiAttack', value: 3, hits: 2 });
    });
    it('phase 2 : nouveau pattern, bouclier gardé un tour, malédiction permanente', () => {
        const { run, c } = fight(AS_CINQ, 'fx_boss');
        c.enemy.hp = 600;
        hold(run, [0]);
        bank(run);
        runEnemyTurn(run);
        expect(run.hp).toBe(54);
        expect(c.enemy.shield).toBe(50);
        expect(c.enemy.intentIndex).toBe(1);
        expect(c.phaseShift).toBeNull();
        expect(c.activeCurses).toContain('noFives');
        // Cuirasse de phase 2 : 100 → 80, absorbés par le bouclier.
        hold(run, [0]);
        bank(run);
        expect(c.lastDamage).toBe(80);
        expect(c.enemy.shield).toBe(0);
        runEnemyTurn(run);
        expect(run.hp).toBe(34);
        expect(c.activeCurses).toContain('noFives');
    });
    it('une seule bascule', () => {
        const { run, c } = fight(AS_CINQ, 'fx_boss');
        c.enemy.hp = 600;
        hold(run, [0]);
        bank(run);
        runEnemyTurn(run);
        c.enemy.hp = 200;
        c.enemy.shield = 0;
        hold(run, [0]);
        bank(run);
        expect(c.phaseShift).toBeNull();
        expect(c.enemy.phase).toBe(2);
    });
    it('le poison peut déclencher la bascule ; l’intention de phase 2 est jouée aussitôt', () => {
        const { run, c } = fight(AS_CINQ, 'fx_boss');
        c.enemy.hp = 510;
        c.enemy.poison = 1;
        enemyPlays(run);
        expect(c.enemy.hp).toBe(495);
        expect(c.enemy.phase).toBe(2);
        expect(c.phaseShift).toBe('Le Boss de test se relève.');
        expect(run.hp).toBe(54);
        expect(c.enemy.shield).toBe(50);
        expect(c.enemy.intentIndex).toBe(1);
    });
    it('coup fatal au-dessus du seuil : victoire sans bascule', () => {
        const { run, c } = fight(BRELAN, 'fx_boss');
        c.enemy.hp = 600;
        hold(run, [0, 1, 2]);
        bank(run);
        expect(c.phase).toBe('won');
        expect(c.enemy.phase).toBe(1);
        expect(c.phaseShift).toBeNull();
    });
});
describe('v2 : mods de run', () => {
    it('enemyHpMult', () => {
        const { c } = fight(AS_CINQ, 'fx_rongeur', withMods({ enemyHpMult: 1.5 }));
        expect(c.enemy).toMatchObject({ hp: 450, maxHp: 450 });
    });
    it('enemyAttackBonus : par coup, inclus dans currentIntent(c, run)', () => {
        const { run, c } = fight(AS_CINQ, 'fx_rongeur', withMods({ enemyAttackBonus: 2 }));
        expect(currentIntent(c, run)).toEqual({ kind: 'attack', value: 9 });
        expect(currentIntent(c)).toEqual({ kind: 'attack', value: 7 });
        enemyPlays(run, 0);
        expect(run.hp).toBe(51);
        c.enemy.intentIndex = 4;
        expect(currentIntent(c, run)).toEqual({ kind: 'multiAttack', value: 6, hits: 3 });
        enemyPlays(run);
        expect(run.hp).toBe(51 - 18);
    });
    it('bustDamage : chaque Farkle coûte des PV (en plus d’Os friables)', () => {
        const plain = fight(FARKLE, 'fx_cible', withMods({ bustDamage: 3 }));
        expect(plain.run.hp).toBe(57);
        const brittle = fight(FARKLE, 'fx_cible', { ...withMods({ bustDamage: 3 }), map: { biome: FX_BRITTLE_BIOME, nodes: [], rows: 0 } });
        expect(brittle.run.hp).toBe(51);
        expect(brittle.c.lastEvents.filter((e) => e.kind === 'curse')).toHaveLength(2);
    });
    it('permanentCurse : active dès le premier tour et à chaque tour', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', withMods({ permanentCurse: 'noFives' }));
        expect(c.activeCurses).toEqual(['noFives']);
        expect(currentRules(run).disabledSingles).toContain(5);
        enemyPlays(run);
        expect(c.activeCurses).toEqual(['noFives']);
    });
    it('graceBonus s’ajoute à la Tactique', () => {
        const { c } = fight(AS_CINQ, 'fx_cible', { ...withMods({ graceBonus: 2 }), scrolls: { brutalite: 0, tactique: 1, survie: 0 } });
        expect(c.grace).toBe(3);
    });
    it('baseMult s’ajoute au mult de départ de chaque tour', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', withMods({ baseMult: 1.5 }));
        expect(c.turn.mult).toBe(2.5);
        hold(run, [0]);
        bank(run);
        expect(c.lastDamage).toBe(250);
        runEnemyTurn(run);
        expect(c.turn.mult).toBe(2.5);
    });
    it('healOnBank : soin à chaque encaissement', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', { ...withMods({ healOnBank: 4 }), hp: 50 });
        hold(run, [0]);
        bank(run);
        expect(run.hp).toBe(54);
        expect(c.lastEvents.some((e) => e.text === '+4 PV')).toBe(true);
    });
    it('run.mods absent (vieille sauvegarde) : défauts', () => {
        const run = makeRun(constDice(AS_CINQ));
        delete run.mods;
        const c = startCombat(run, 'fx_rongeur');
        expect(c.enemy.maxHp).toBe(300);
        expect(c.turn.mult).toBe(1);
    });
});
describe('v2 : malédictions de run', () => {
    it('enemyStrength : force de départ', () => {
        const { run, c } = fight(AS_CINQ, 'fx_cible', { runCurses: [{ defId: 'fx_rc_force', combatsLeft: 2 }] });
        expect(c.enemy.strength).toBe(3);
        expect(currentIntent(c, run).value).toBe(10);
    });
    it('enemyStrength : une malédiction épuisée ne compte plus', () => {
        const { c } = fight(AS_CINQ, 'fx_cible', { runCurses: [{ defId: 'fx_rc_force', combatsLeft: 0 }] });
        expect(c.enemy.strength).toBe(0);
    });
    it('sealed : un dé scellé à chaque tour', () => {
        const { run, c } = fight([1, 1, 1, 1, 1, 1], 'fx_cible', { runCurses: [{ defId: 'fx_rc_sceau', combatsLeft: 2 }] });
        expect(c.dice.filter((d) => d.state === 'sealed')).toHaveLength(1);
        enemyPlays(run);
        expect(c.dice.filter((d) => d.state === 'sealed')).toHaveLength(1);
    });
    it('sealed + malédiction « Dé scellé » : deux dés scellés', () => {
        const { run, c } = fight([1, 1, 1, 1, 1, 1], 'fx_cible', { runCurses: [{ defId: 'fx_rc_sceau', combatsLeft: 2 }] });
        c.pendingCurses = ['sealedDie'];
        enemyPlays(run);
        expect(c.dice.filter((d) => d.state === 'sealed')).toHaveLength(2);
    });
    it('bustDamage : un Farkle coûte la valeur de la malédiction', () => {
        const { run, c } = fight(FARKLE, 'fx_cible', { runCurses: [{ defId: 'fx_rc_farkle', combatsLeft: 1 }] });
        expect(c.phase).toBe('busted');
        expect(run.hp).toBe(56);
    });
    it('un Farkle mortel par malédiction de run : défaite', () => {
        const { run, c } = fight(FARKLE, 'fx_cible', { hp: 3, runCurses: [{ defId: 'fx_rc_farkle', combatsLeft: 1 }] });
        expect(c.phase).toBe('lost');
        expect(run.hp).toBe(0);
    });
});
describe('v2 : tripot (startWager)', () => {
    it('prépare une partie de taverne', () => {
        const run = makeRun(constDice(BRELAN), withMods({ enemyHpMult: 2 }));
        const c = startWager(run, 10, 1000);
        expect(run.phase).toBe('combat');
        expect(run.combat).toBe(c);
        expect(c.wager).toEqual({ stake: 10, target: 1000 });
        expect(c.enemy).toMatchObject({ defId: 'tenancier', hp: 1000, maxHp: 1000, passive: null, affix: null });
        expect(c.phase).toBe('selecting');
    });
    it('gagné : encaissement ≥ cible', () => {
        const run = makeRun(constDice(BRELAN));
        const c = startWager(run, 10, 1000);
        hold(run, [0, 1, 2]);
        bank(run);
        expect(c.lastDamage).toBe(2000);
        expect(c.phase).toBe('won');
        runEnemyTurn(run);
        expect(c.phase).toBe('won');
        expect(run.stats.totalDamage).toBe(0);
    });
    it('perdu : encaissement sous la cible, aucun tour ennemi', () => {
        const run = makeRun(constDice(BRELAN));
        const c = startWager(run, 10, 1000);
        hold(run, [3]);
        bank(run);
        expect(c.phase).toBe('wagerLost');
        expect(run.hp).toBe(60);
        runEnemyTurn(run);
        expect(c.phase).toBe('wagerLost');
    });
    it('cible atteinte exactement : gagné', () => {
        const run = makeRun(constDice(BRELAN));
        const c = startWager(run, 5, 100);
        hold(run, [0]);
        bank(run);
        expect(c.phase).toBe('won');
    });
    it('Farkle : busted puis wagerLost, sans perte de PV', () => {
        const run = makeRun(constDice(FARKLE), { ...withMods({ bustDamage: 3 }), map: { biome: FX_BRITTLE_BIOME, nodes: [], rows: 0 }, runCurses: [{ defId: 'fx_rc_farkle', combatsLeft: 1 }] });
        const c = startWager(run, 10, 1000);
        expect(c.phase).toBe('busted');
        expect(run.hp).toBe(60);
        acknowledgeBust(run);
        expect(c.phase).toBe('wagerLost');
    });
    it('une rune peut sauver le Farkle au tripot', () => {
        const run = makeRun(constDice(FARKLE), { runes: ['fx_relance'] });
        const c = startWager(run, 10, 100);
        expect(c.phase).toBe('busted');
        expect(useRune(run, 0)).not.toBeNull();
        expect(c.phase).toBe('selecting');
        holdBest(run);
        bank(run);
        expect(c.phase).toBe('won');
    });
    it('la Grâce fonctionne au tripot', () => {
        const run = makeRun(constDice([1, 1, 1, 1, 1, 1]), { scrolls: { brutalite: 0, tactique: 1, survie: 0 } });
        const c = startWager(run, 10, 100);
        expect(c.grace).toBe(1);
        c.dice.forEach((d, i) => (d.value = FARKLE[i]));
        expect(checkFarkle(run)).toBe(false);
        expect(c.grace).toBe(0);
        expect(c.phase).toBe('selecting');
    });
    it('reliques et traits s’appliquent', () => {
        const run = makeRun([die(1, 'ardent'), ...constDice(FILL)], { relics: [{ uid: 'r1', defId: 'fx_relique', counter: 0 }] });
        const c = startWager(run, 10, 300);
        hold(run, [0]);
        bank(run);
        expect(c.lastDamage).toBe(150 * 1 * 2);
        expect(c.phase).toBe('won');
    });
});

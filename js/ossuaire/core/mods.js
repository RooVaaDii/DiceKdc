// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * v2 : modificateurs de run (héritage + cercles) et malédictions de run.
 * Module partagé par combat.ts et run.ts (évite l'import circulaire). Voir docs/DESIGN.md §9.
 */
import { CERCLES, HERITAGES, RUN_CURSES } from '../content/index.js';
/** Plafond des remises cumulées (forge, runes). */
const MAX_DISCOUNT = 0.9;
const MULTIPLIED = ['shopPriceMult', 'enemyHpMult', 'cendresMult'];
const DISCOUNTS = ['forgeDiscount', 'runeDiscount'];
const ADDED = ['healOnBank', 'enemyAttackBonus', 'extraElites', 'bustDamage', 'graceBonus', 'baseMult'];
/** Fusionne `patch` dans `acc` selon les règles de cumul de computeMods. */
function mergeMods(acc, patch) {
    if (!patch)
        return;
    for (const k of MULTIPLIED) {
        const v = patch[k];
        if (typeof v === 'number' && Number.isFinite(v))
            acc[k] *= v;
    }
    for (const k of DISCOUNTS) {
        const v = patch[k];
        if (typeof v === 'number' && Number.isFinite(v))
            acc[k] += v;
    }
    for (const k of ADDED) {
        const v = patch[k];
        if (typeof v === 'number' && Number.isFinite(v))
            acc[k] += v;
    }
    if (typeof patch.interestCap === 'number' && Number.isFinite(patch.interestCap))
        acc.interestCap = patch.interestCap;
    if (patch.permanentCurse)
        acc.permanentCurse = patch.permanentCurse;
}
/** Valeurs neutres. */
export function defaultRunMods() {
    return {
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
    };
}
/**
 * Mods effectifs : défauts, puis héritage, puis cercles 1..cercle cumulés.
 * Règle de cumul : multiplicateurs (shopPriceMult, enemyHpMult, cendresMult) multipliés ;
 * remises (forgeDiscount, runeDiscount) additionnées puis plafonnées à 0.9 ;
 * interestCap : la valeur fournie remplace ; permanentCurse : la dernière non nulle gagne ;
 * le reste additionné.
 */
export function computeMods(heritageId, cercle) {
    const mods = defaultRunMods();
    // Héritage inconnu (sauvegarde ancienne, contenu retiré) : défauts, sans erreur.
    mergeMods(mods, HERITAGES[heritageId]?.mods);
    const top = Math.min(Math.max(0, Math.floor(Number.isFinite(cercle) ? cercle : 0)), CERCLES.length - 1);
    for (let level = 1; level <= top; level++)
        mergeMods(mods, CERCLES[level]?.mods);
    for (const k of DISCOUNTS)
        mods[k] = Math.min(MAX_DISCOUNT, Math.max(0, mods[k]));
    return mods;
}
/** Somme des `value` des malédictions de run actives de ce type (0 si aucune). */
export function runCurseValue(run, kind) {
    let total = 0;
    for (const curse of run.runCurses ?? []) {
        if (curse.combatsLeft <= 0)
            continue;
        const def = RUN_CURSES[curse.defId];
        if (def && def.kind === kind)
            total += def.value;
    }
    return total;
}

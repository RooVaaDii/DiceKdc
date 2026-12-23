// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/**
 * Machine à états du combat. Toutes les fonctions mutent run.combat (et run si besoin).
 * L'UI appelle une action puis re-rend ; elle lit combat.lastEvents pour animer.
 * Règles : docs/DESIGN.md §2–3, v2 : §9.4–9.5 (traits, poison, passifs, affixes, phases de boss,
 * mods de run, malédictions de run, tripot).
 *
 * Cycle : startCombat → (tour joueur : phase 'selecting')
 *   toggleHold* → rollAgain | bank
 *   lancer sans combinaison → Grâce éventuelle, sinon phase 'busted' → acknowledgeBust → 'enemyTurn'
 *   bank → dégâts → 'won' si PV ennemi ≤ 0, sinon 'enemyTurn'
 *   runEnemyTurn → applique l'intention → 'lost' si PV joueur ≤ 0, sinon nouveau tour joueur ('selecting')
 *
 * Conventions :
 * - Dans turn.combos et dans les hooks (biome, reliques), `combo.dice` contient des SLOTS
 *   (indices de run.dice), pas des indices de sélection.
 * - Le tour n'est PAS remis à zéro au moment du Farkle (une rune peut l'annuler en phase
 *   'busted') : il est perdu au début du tour suivant.
 * - v2, tripot (combat.wager non null) : un seul tour, aucun tour ennemi. Encaissement →
 *   'won' (dégâts ≥ cible) ou 'wagerLost' ; Farkle → 'busted' (une rune peut encore le sauver)
 *   puis acknowledgeBust → 'wagerLost'. Aucun PV perdu sur Farkle.
 * - v2, attaques : valeur = base + force de l'ennemi + mods.enemyAttackBonus (par coup).
 *   currentIntent(combat, run) inclut le bonus quand run est fourni.
 */
import { AFFIXES, BIOMES, CURSES, DICE, ENEMIES, RELICS, RUNES, TRAITS, getEnemy } from '../content/index.js';
import { defaultRunMods, runCurseValue } from './mods.js';
import { runRng } from './rng.js';
import { bestSelection, comboLabel, findCombos, scoringPossible, sumCombos } from './scoring.js';
/** Longueur maximale conservée du journal de combat. */
const LOG_MAX = 80;
/** Bonus de mult par point de Brutalité. */
export const BRUTALITE_MULT = 1;
/** Points de départ par parchemin de Tactique, et Grâces par combat. */
export const TACTIQUE_POINTS = 200;
export const TACTIQUE_GRACES = 1;
/** Multiplicateur d'un dé vitrail ayant marqué, à l'encaissement. */
const VITRAIL_XMULT = 1.5;
/** PV perdus sur un Farkle sous la malédiction « Os friables ». */
const BRITTLE_DAMAGE = 6;
/** Poison : fraction des PV max perdue par charge, au début du tour de l'ennemi (min 1 PV par charge). */
export const POISON_PCT = 0.015;
/** Traits v2. */
const ECHO_MULT = 1;
const LUNAIRE_MULT = 3;
const GIVRE_STRENGTH = 2;
const GIVRE_GUARD = 2;
const VENIN_POISON = 1;
const ECORCHE_COST = 3;
/** Écorché : part des points de la combinaison ajoutée (0.5 = ×1,5). */
const ECORCHE_BONUS = 0.5;
/** Id de l'ennemi du tripot (contenu). */
export const WAGER_ENEMY_ID = 'tenancier';
// ───────────────────────────── Formatage ─────────────────────────────
/** Nombre à la française : « 1 250 », « 1,5 ». Espace insécable fine pour les milliers. */
export function fmtNum(n) {
    const rounded = Math.round(n * 100) / 100;
    const [int, dec] = Math.abs(rounded).toString().split('.');
    const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
    return `${rounded < 0 ? '-' : ''}${grouped}${dec ? `,${dec}` : ''}`;
}
/** Texte par défaut d'un ScoreDelta : « +50 pts, +2 mult, ×1,5 mult, +2 or… ». */
export function deltaText(d) {
    const parts = [];
    const signed = (n) => (n >= 0 ? `+${fmtNum(n)}` : fmtNum(n));
    if (d.points)
        parts.push(`${signed(d.points)} pts`);
    if (d.mult)
        parts.push(`${signed(d.mult)} mult`);
    if (d.xmult !== undefined && d.xmult !== 1)
        parts.push(`×${fmtNum(d.xmult)} mult`);
    if (d.gold)
        parts.push(`${signed(d.gold)} or`);
    if (d.heal)
        parts.push(`${signed(d.heal)} PV`);
    if (d.guard)
        parts.push(`${signed(d.guard)} garde`);
    if (d.poison)
        parts.push(`${signed(d.poison)} poison`);
    return parts.join(', ');
}
function isEmptyDelta(d) {
    return !d.points && !d.mult && (d.xmult === undefined || d.xmult === 1) && !d.gold && !d.heal && !d.guard && !d.poison && !d.text;
}
// ───────────────────────────── Accès sûrs ─────────────────────────────
function mustCombat(run) {
    if (!run.combat)
        throw new Error('Aucun combat en cours');
    return run.combat;
}
/** Biome courant, ou undefined si le registre n'est pas (encore) rempli. */
function currentBiome(run) {
    return BIOMES[run.map?.biome];
}
function curseName(id) {
    return CURSES[id]?.name ?? id;
}
/** Mods de la run (défauts si absents : vieille sauvegarde, fixtures). */
function modsOf(run) {
    return run.mods ?? defaultRunMods();
}
const TRAIT_LABELS = {
    ardent: 'Dé ardent',
    vitrail: 'Dé vitrail',
    dore: 'Dé doré',
    sanglant: 'Dé sanglant',
    pierre: 'Dé de pierre',
    echo: 'Dé d’écho',
    lunaire: 'Dé lunaire',
    givre: 'Dé de givre',
    venin: 'Dé venimeux',
    ecorche: 'Dé écorché',
};
function dieLabel(run, slot) {
    const inst = run.dice[slot];
    const def = inst ? DICE[inst.defId] : undefined;
    if (def)
        return def.name;
    if (!inst?.trait)
        return 'Dé';
    return TRAIT_LABELS[inst.trait] ?? TRAITS[inst.trait]?.name ?? 'Dé';
}
function log(c, text, tone = 'neutral') {
    c.log.push({ text, tone });
    if (c.log.length > LOG_MAX)
        c.log.splice(0, c.log.length - LOG_MAX);
}
// ───────────────────────────── Effets ─────────────────────────────
/**
 * Applique un ScoreDelta : points/mult au tour, xmult multiplié, or, soin (plafonné), garde.
 * Pousse un ScoreEvent dans combat.lastEvents. Sans effet si le delta est vide.
 */
export function applyDelta(run, delta, source, kind, ref) {
    if (!delta || isEmptyDelta(delta))
        return;
    const c = mustCombat(run);
    if (delta.points)
        c.turn.points += delta.points;
    if (delta.mult)
        c.turn.mult += delta.mult;
    if (delta.xmult !== undefined)
        c.turn.xmult *= delta.xmult;
    if (delta.gold)
        run.gold = Math.max(0, run.gold + delta.gold);
    if (delta.heal)
        run.hp = Math.max(0, Math.min(run.maxHp, run.hp + delta.heal));
    if (delta.guard)
        c.playerGuard = Math.max(0, c.playerGuard + delta.guard);
    if (delta.poison)
        c.enemy.poison = Math.max(0, (c.enemy.poison ?? 0) + delta.poison);
    const event = { source, kind, text: delta.text ?? deltaText(delta) };
    if (delta.points)
        event.points = delta.points;
    if (delta.mult)
        event.mult = delta.mult;
    if (delta.xmult !== undefined && delta.xmult !== 1)
        event.xmult = delta.xmult;
    if (ref)
        event.ref = ref;
    c.lastEvents.push(event);
}
/** Appelle un hook de chaque relique, dans l'ordre des emplacements, et applique son résultat. */
function runRelicHooks(run, call) {
    const c = mustCombat(run);
    for (const relic of run.relics) {
        const def = RELICS[relic.defId];
        if (!def)
            continue;
        const delta = call(def, { run, combat: c, relic });
        applyDelta(run, delta, def.name, 'relic', relic.uid);
        if (delta && !isEmptyDelta(delta))
            log(c, `${def.name} : ${delta.text ?? deltaText(delta)}`, 'good');
    }
}
// ───────────────────────────── Dés ─────────────────────────────
function freshTurn(run) {
    return {
        points: TACTIQUE_POINTS * (run.scrolls?.tactique ?? 0),
        mult: 1 + BRUTALITE_MULT * (run.scrolls?.brutalite ?? 0) + modsOf(run).baseMult,
        xmult: 1,
        combos: [],
        vitrailScored: [],
        veninScored: [],
        rolls: 0,
        hotDice: 0,
        graceUsed: false,
    };
}
/** Relance les dés des slots donnés (ils reviennent sur la table). */
export function rollSlots(run, slots) {
    const c = mustCombat(run);
    const rng = runRng(run);
    for (const slot of slots) {
        const die = c.dice.find((d) => d.slot === slot);
        if (!die)
            continue;
        die.value = rng.pick(run.dice[slot].faces);
        die.state = 'table';
        die.rollId++;
    }
}
function slotsIn(c, state) {
    return c.dice.filter((d) => d.state === state).map((d) => d.slot);
}
// ───────────────────────────── Règles ─────────────────────────────
/** Règles de score effectives : malédictions actives + règle du biome courant. */
export function currentRules(run) {
    const rules = { disabledSingles: [], noStraights: false };
    const rule = currentBiome(run)?.rule;
    if (rule?.scoring) {
        rules.disabledSingles.push(...(rule.scoring.disabledSingles ?? []));
        rules.noStraights = rule.scoring.noStraights ?? false;
    }
    const permanent = modsOf(run).permanentCurse;
    const curses = run.combat?.activeCurses ?? [...(rule?.curse ? [rule.curse] : []), ...(permanent ? [permanent] : [])];
    if (curses.includes('noFives') && !rules.disabledSingles.includes(5))
        rules.disabledSingles.push(5);
    return rules;
}
/**
 * Malédictions permanentes du combat : règle du biome, mods de run (cercle), phase 2 du boss.
 * Elles valent aussi au tripot (mêmes règles de table).
 */
function permanentCurses(run, c) {
    const out = [];
    const add = (id) => {
        if (id && !out.includes(id))
            out.push(id);
    };
    add(currentBiome(run)?.rule?.curse);
    add(modsOf(run).permanentCurse);
    if (c.enemy.phase === 2)
        add(ENEMIES[c.enemy.defId]?.phase2?.curse);
    return out;
}
// ───────────────────────────── Tour du joueur ─────────────────────────────
/**
 * Début de tour : garde à 0, malédictions, tour remis à zéro, dés sur la table, scellé éventuel,
 * onTurnStart, premier lancer, test de Farkle.
 * `first` : premier tour du combat — le tour et la garde déjà préparés par startCombat
 * (et les bonus onCombatStart) sont conservés.
 */
function startPlayerTurn(run, first = false) {
    const c = mustCombat(run);
    c.turnNumber++;
    if (!first) {
        c.playerGuard = 0;
        c.turn = freshTurn(run);
    }
    const curses = permanentCurses(run, c);
    for (const id of c.pendingCurses) {
        if (!curses.includes(id))
            curses.push(id);
        log(c, `Malédiction active : ${curseName(id)}`, 'bad');
    }
    c.activeCurses = curses;
    c.pendingCurses = [];
    for (const d of c.dice)
        d.state = 'table';
    // Dés scellés : malédiction « Dé scellé » (1) + malédictions de run « sealed » (somme des valeurs).
    // Au moins un dé reste toujours en jeu.
    const wanted = (curses.includes('sealedDie') ? 1 : 0) + Math.max(0, Math.floor(runCurseValue(run, 'sealed')));
    const toSeal = Math.min(wanted, c.dice.length - 1);
    if (toSeal > 0) {
        const order = runRng(run).shuffle([...c.dice]);
        for (const sealed of order.slice(0, toSeal)) {
            sealed.state = 'sealed';
            log(c, `${dieLabel(run, sealed.slot)} est scellé ce tour`, 'bad');
        }
    }
    c.phase = 'selecting';
    runRelicHooks(run, (def, ctx) => def.onTurnStart?.(ctx));
    rollSlots(run, slotsIn(c, 'table'));
    c.turn.rolls = 1;
    checkFarkle(run);
}
/**
 * Teste le Farkle sur les dés de la table. Consomme une Grâce si possible (relance de la table),
 * sinon confirme le Farkle. Retourne true si le Farkle est confirmé.
 */
export function checkFarkle(run) {
    const c = mustCombat(run);
    const rules = currentRules(run);
    for (;;) {
        const values = c.dice.filter((d) => d.state === 'table').map((d) => d.value);
        if (scoringPossible(values, rules))
            return false;
        if (c.grace > 0 && !c.turn.graceUsed) {
            c.grace--;
            c.turn.graceUsed = true;
            log(c, 'Grâce : relance', 'good');
            rollSlots(run, slotsIn(c, 'table'));
            continue;
        }
        bust(run);
        return true;
    }
}
function bust(run) {
    const c = mustCombat(run);
    c.phase = 'busted';
    c.lastDamage = null;
    run.stats.busts++;
    log(c, 'Farkle : le tour est perdu', 'bad');
    runRelicHooks(run, (def, ctx) => def.onBust?.(ctx));
    // Tripot : aucun PV perdu (pas de dégâts subis à la table de jeu).
    if (c.wager)
        return;
    const costs = [];
    if (c.activeCurses.includes('brittle'))
        costs.push([curseName('brittle'), BRITTLE_DAMAGE]);
    const modCost = modsOf(run).bustDamage;
    if (modCost > 0)
        costs.push(['Farkle coûteux', modCost]);
    const curseCost = runCurseValue(run, 'bustDamage');
    if (curseCost > 0)
        costs.push(['Malédiction de descente', curseCost]);
    for (const [source, amount] of costs) {
        run.hp = Math.max(0, run.hp - amount);
        c.lastEvents.push({ source, kind: 'curse', text: `-${fmtNum(amount)} PV` });
        log(c, `${source} : -${fmtNum(amount)} PV`, 'bad');
    }
    if (run.hp <= 0)
        lose(run);
}
function lose(run) {
    const c = mustCombat(run);
    run.hp = 0;
    c.phase = 'lost';
    log(c, 'Vous tombez.', 'bad');
}
/** Sélectionne / désélectionne un dé de la table (slot = DieInPlay.slot). Sans effet hors 'selecting'. */
export function toggleHold(run, slot) {
    const c = run.combat;
    if (!c || c.phase !== 'selecting')
        return;
    const die = c.dice.find((d) => d.slot === slot);
    if (!die)
        return;
    if (die.state === 'table')
        die.state = 'held';
    else if (die.state === 'held')
        die.state = 'table';
    else
        return;
    c.lastEvents = [];
    c.phaseShift = null;
}
/** Aperçu des dés `held`. */
export function previewHeld(run) {
    const c = run.combat;
    const held = c ? c.dice.filter((d) => d.state === 'held') : [];
    if (held.length === 0)
        return { valid: false, combos: [], points: 0, mult: 0, deadSlots: [] };
    const values = held.map((d) => d.value);
    const rules = currentRules(run);
    const combos = findCombos(values, run.comboLevels, rules);
    if (combos) {
        const { points, mult } = sumCombos(combos);
        return { valid: true, combos: combos.map((cb) => toSlots(cb, held)), points, mult, deadSlots: [] };
    }
    // Sélection invalide : on montre ce qui marquerait au mieux et on signale le reste.
    const keep = new Set(bestSelection(values, run.comboLevels, rules));
    const partial = keep.size > 0 ? findCombos([...keep].map((i) => values[i]), run.comboLevels, rules) ?? [] : [];
    const keptDice = held.filter((_, i) => keep.has(i));
    const { points, mult } = sumCombos(partial);
    return {
        valid: false,
        combos: partial.map((cb) => toSlots(cb, keptDice)),
        points,
        mult,
        deadSlots: held.filter((_, i) => !keep.has(i)).map((d) => d.slot),
    };
}
/** Copie d'une combinaison dont `dice` (indices de sélection) devient des slots. */
function toSlots(combo, dice) {
    return { ...combo, dice: combo.dice.map((i) => dice[i].slot) };
}
/** true si la sélection courante est valide (on peut relancer ou encaisser). */
export function canCommit(run) {
    return run.combat?.phase === 'selecting' && previewHeld(run).valid;
}
/**
 * Met de côté les dés held : pour chaque combinaison, points/mult, traits des dés,
 * règle du biome, puis reliques. Retourne false (sans rien changer) si la sélection est invalide.
 */
function commit(run) {
    const c = mustCombat(run);
    const held = c.dice.filter((d) => d.state === 'held');
    const found = findCombos(held.map((d) => d.value), run.comboLevels, currentRules(run));
    if (!found)
        return false;
    const rule = currentBiome(run)?.rule;
    for (const raw of found) {
        const combo = toSlots(raw, held);
        const dice = raw.dice.map((i) => held[i]);
        const label = comboLabel(combo);
        applyDelta(run, { points: combo.points, mult: combo.mult }, label, 'combo');
        log(c, `${label} : ${deltaText({ points: combo.points, mult: combo.mult })}`, 'good');
        // Écorché : chaque dé écorché multiplie les points de la combinaison par 1,5 (cumulatif).
        let comboPoints = combo.points;
        for (const d of dice)
            comboPoints += applyTrait(run, d, comboPoints);
        if (rule?.onCombo)
            applyDelta(run, rule.onCombo(combo), rule.name, 'rule');
        runRelicHooks(run, (def, ctx) => def.onCombo?.(ctx, combo, dice));
        c.turn.combos.push(combo);
    }
    for (const d of held)
        d.state = 'set';
    return true;
}
/**
 * Applique le trait d'un dé qui vient de marquer dans une combinaison.
 * `comboPoints` : points actuels de la combinaison (pour l'écorché). Retourne les points ajoutés
 * à la combinaison par l'écorché (0 sinon). Le lunaire est traité au moment des dés brûlants.
 */
function applyTrait(run, die, comboPoints) {
    const c = mustCombat(run);
    const inst = run.dice[die.slot];
    const trait = inst?.trait;
    if (!trait)
        return 0;
    const source = dieLabel(run, die.slot);
    switch (trait) {
        case 'ardent':
            applyDelta(run, { points: 50 }, source, 'trait', inst.uid);
            break;
        case 'dore':
            applyDelta(run, { gold: 2 }, source, 'trait', inst.uid);
            break;
        case 'sanglant':
            applyDelta(run, { heal: 2 }, source, 'trait', inst.uid);
            break;
        case 'pierre':
            applyDelta(run, { guard: 3 }, source, 'trait', inst.uid);
            break;
        case 'vitrail':
            if (!c.turn.vitrailScored.includes(die.slot))
                c.turn.vitrailScored.push(die.slot);
            if (!c.vitrailUsed.includes(die.slot))
                c.vitrailUsed.push(die.slot);
            c.lastEvents.push({ source, kind: 'trait', text: '×1,5 mult à l’encaissement', ref: inst.uid });
            break;
        case 'echo':
            applyDelta(run, { mult: ECHO_MULT }, source, 'trait', inst.uid);
            break;
        case 'lunaire':
            break;
        case 'givre':
            if (c.enemy.strength > 0) {
                const lost = Math.min(GIVRE_STRENGTH, c.enemy.strength);
                c.enemy.strength -= lost;
                c.lastEvents.push({ source, kind: 'trait', text: `-${fmtNum(lost)} force ennemie`, ref: inst.uid });
                log(c, `${source} : l’ennemi perd ${fmtNum(lost)} force`, 'good');
            }
            else {
                applyDelta(run, { guard: GIVRE_GUARD }, source, 'trait', inst.uid);
            }
            break;
        case 'venin': {
            // Une fois par tour et par dé : sinon le poison (en % des PV max) écrase les boss.
            const done = (c.turn.veninScored ??= []);
            if (done.includes(die.slot))
                break;
            done.push(die.slot);
            applyDelta(run, { poison: VENIN_POISON }, source, 'trait', inst.uid);
            break;
        }
        case 'ecorche': {
            // Jamais mortel : on ne descend pas sous 1 PV.
            const cost = Math.max(0, Math.min(ECORCHE_COST, run.hp - 1));
            run.hp -= cost;
            const bonus = Math.round(comboPoints * ECORCHE_BONUS);
            const text = `×1,5 pts (+${fmtNum(bonus)})${cost > 0 ? `, -${fmtNum(cost)} PV` : ''}`;
            applyDelta(run, { points: bonus, text }, source, 'trait', inst.uid);
            return bonus;
        }
    }
    return 0;
}
/** Met de côté les dés held (combos, traits, reliques → lastEvents) puis relance la table (ou les 6 si dés brûlants). */
export function rollAgain(run) {
    const c = run.combat;
    if (!c || c.phase !== 'selecting')
        return;
    c.lastEvents = [];
    c.phaseShift = null;
    const committed = slotsIn(c, 'held');
    if (!commit(run))
        return;
    const live = c.dice.filter((d) => d.state !== 'sealed');
    if (live.every((d) => d.state === 'set')) {
        if (c.activeCurses.includes('noHotDice')) {
            log(c, `${curseName('noHotDice')} : le tour s’encaisse`, 'bad');
            resolveBank(run);
            return;
        }
        c.turn.hotDice++;
        run.stats.hotDice++;
        c.lastEvents.push({ source: 'Dés brûlants', kind: 'rule', text: 'Tous les dés reviennent' });
        log(c, 'Dés brûlants : tous les dés reviennent', 'good');
        // Lunaire : les dés dont la mise de côté vient de déclencher les dés brûlants.
        for (const slot of committed) {
            const inst = run.dice[slot];
            if (inst?.trait === 'lunaire')
                applyDelta(run, { mult: LUNAIRE_MULT }, dieLabel(run, slot), 'trait', inst.uid);
        }
        runRelicHooks(run, (def, ctx) => def.onHotDice?.(ctx));
        rollSlots(run, live.map((d) => d.slot));
    }
    else {
        rollSlots(run, slotsIn(c, 'table'));
    }
    c.turn.rolls++;
    checkFarkle(run);
}
/** Met de côté les dés held puis encaisse : onBank, xmult, malédictions, dégâts. */
export function bank(run) {
    const c = run.combat;
    if (!c || c.phase !== 'selecting')
        return;
    c.lastEvents = [];
    c.phaseShift = null;
    if (!commit(run))
        return;
    resolveBank(run);
}
/** Calcul des dégâts d'un tour déjà mis de côté. */
function resolveBank(run) {
    const c = mustCombat(run);
    const t = c.turn;
    const mods = modsOf(run);
    const def = enemyDef(c);
    runRelicHooks(run, (rdef, ctx) => rdef.onBank?.(ctx));
    for (const slot of t.vitrailScored) {
        applyDelta(run, { xmult: VITRAIL_XMULT }, dieLabel(run, slot), 'trait', run.dice[slot]?.uid);
    }
    if (c.activeCurses.includes('halfMult')) {
        t.mult /= 2;
        c.lastEvents.push({ source: curseName('halfMult'), kind: 'curse', text: 'Mult ÷2' });
        log(c, `${curseName('halfMult')} : mult ÷2`, 'bad');
    }
    if (mods.healOnBank > 0) {
        applyDelta(run, { heal: mods.healOnBank }, 'Soin à l’encaissement', 'rule');
    }
    // Passifs défensifs : réduction exprimée en xmult (le décompte reste points × mult × xmult).
    const passive = c.enemy.passive;
    if (passive?.kind === 'armored' && passive.value > 0) {
        const factor = Math.max(0, 1 - passive.value / 100);
        applyDelta(run, { xmult: factor, text: `-${fmtNum(passive.value)} % dégâts` }, `${def.name} (cuirasse)`, 'curse');
    }
    if (passive?.kind === 'evasive' && passive.value > 0 && c.banks === 0) {
        const factor = Math.max(0, 1 - passive.value / 100);
        applyDelta(run, { xmult: factor, text: `-${fmtNum(passive.value)} % dégâts (premier encaissement)` }, `${def.name} (esquive)`, 'curse');
    }
    const damage = Math.max(0, Math.round(t.points * t.mult * t.xmult));
    const absorbed = Math.min(c.enemy.shield, damage);
    c.enemy.shield -= absorbed;
    c.enemy.hp = Math.max(0, c.enemy.hp - (damage - absorbed));
    c.banks++;
    c.lastDamage = damage;
    c.lastEnemyHit = null;
    c.totalDamage += damage;
    if (!c.wager) {
        run.stats.totalDamage += damage;
        run.stats.bestHit = Math.max(run.stats.bestHit, damage);
    }
    const formula = `${fmtNum(t.points)} × ${fmtNum(t.mult * t.xmult)}`;
    c.lastEvents.push({ source: 'Encaissement', kind: 'bank', points: t.points, mult: t.mult, xmult: t.xmult, text: `${formula} = ${fmtNum(damage)}` });
    if (c.wager) {
        const won = damage >= c.wager.target;
        c.phase = won ? 'won' : 'wagerLost';
        log(c, `Vous encaissez ${fmtNum(damage)} pour une cible de ${fmtNum(c.wager.target)} : ${won ? 'mise doublée' : 'mise perdue'}.`, won ? 'good' : 'bad');
        return;
    }
    log(c, `Vous infligez ${fmtNum(damage)} dégâts${absorbed > 0 ? ` (${fmtNum(absorbed)} absorbés par le bouclier)` : ''}`, 'good');
    if (c.enemy.hp <= 0) {
        c.phase = 'won';
        log(c, `${def.name} est vaincu.`, 'good');
        return;
    }
    // Épines : chaque encaissement contre un ennemi encore debout coûte des PV (la Garde absorbe).
    if (passive?.kind === 'thorns' && passive.value > 0) {
        const taken = hitPlayer(run, passive.value);
        c.lastEvents.push({ source: `${def.name} (épines)`, kind: 'curse', text: `-${fmtNum(taken)} PV` });
        log(c, `Épines : vous perdez ${fmtNum(taken)} PV`, 'bad');
        if (run.hp <= 0) {
            lose(run);
            return;
        }
    }
    checkPhaseShift(run);
    c.phase = 'enemyTurn';
}
/**
 * Bascule de phase d'un boss (une seule fois) : PV sous phase2.atHpPct × PV max, ennemi vivant.
 * Pattern remplacé (intentIndex 0), passif ajouté/remplacé, bouclier immédiat, annonce dans
 * combat.phaseShift. La malédiction de phase est dérivée de enemy.phase (permanentCurses).
 */
function checkPhaseShift(run) {
    const c = mustCombat(run);
    const e = c.enemy;
    const p2 = ENEMIES[e.defId]?.phase2;
    if (!p2 || e.phase !== 1 || e.hp <= 0 || e.hp > e.maxHp * p2.atHpPct)
        return;
    e.phase = 2;
    e.intentIndex = 0;
    if (p2.passive)
        e.passive = { ...p2.passive };
    if (p2.shield && p2.shield > 0)
        e.shield += p2.shield;
    c.phaseShift = p2.text;
    log(c, p2.text, 'enemy');
    if (p2.curse)
        log(c, `Malédiction permanente : ${curseName(p2.curse)}`, 'bad');
}
/** Après l'affichage du Farkle : passe à 'enemyTurn'. */
export function acknowledgeBust(run) {
    const c = run.combat;
    if (!c || c.phase !== 'busted')
        return;
    c.lastEvents = [];
    if (c.wager) {
        c.phase = 'wagerLost';
        log(c, 'Farkle : la mise est perdue.', 'bad');
        return;
    }
    c.phase = 'enemyTurn';
}
// ───────────────────────────── Tour de l'ennemi ─────────────────────────────
/** Inflige des dégâts au joueur (la Garde absorbe d'abord). Retourne les PV perdus. */
function hitPlayer(run, amount) {
    const c = mustCombat(run);
    const blocked = Math.min(c.playerGuard, Math.max(0, amount));
    c.playerGuard -= blocked;
    const taken = Math.max(0, amount - blocked);
    run.hp = Math.max(0, run.hp - taken);
    return taken;
}
/** Malédiction aléatoire (hexer, affixe maudit) : une que le joueur ne subira pas déjà. */
function randomCurse(run, c) {
    const pool = Object.keys(CURSES).filter((id) => !c.pendingCurses.includes(id));
    return pool.length > 0 ? runRng(run).pick(pool) : null;
}
function addPendingCurse(run, c, source) {
    const id = randomCurse(run, c);
    if (!id)
        return;
    c.pendingCurses.push(id);
    c.lastEvents.push({ source, kind: 'curse', text: `Malédiction : ${curseName(id)}` });
    log(c, `${source} vous maudit : ${curseName(id)}`, 'enemy');
}
/**
 * Tour de l'ennemi :
 * 1. bouclier à 0 (sauf bouclier de phase 2 posé par l'encaissement qui précède) ;
 * 2. poison (peut tuer → 'won', peut déclencher la phase 2), puis régénération ;
 * 3. intention (attaques : + force + mods.enemyAttackBonus par coup ; vampirisme) ;
 * 4. hexer / affixe maudit (malédiction en plus), affixe enragé (+force) ;
 * 5. pattern avancé, turnsPlayed + 1, puis nouveau tour joueur (ou 'lost').
 */
export function runEnemyTurn(run) {
    const c = run.combat;
    if (!c || c.phase !== 'enemyTurn' || c.wager)
        return;
    const shiftedOnBank = c.phaseShift !== null;
    c.lastEvents = [];
    c.lastDamage = null;
    c.lastEnemyHit = null;
    c.phaseShift = null;
    const def = enemyDef(c);
    const e = c.enemy;
    if (!shiftedOnBank)
        e.shield = 0;
    // Poison.
    if (e.poison > 0) {
        const perCharge = Math.max(1, Math.round(e.maxHp * POISON_PCT));
        const loss = Math.min(e.hp, perCharge * e.poison);
        e.hp -= loss;
        c.lastEvents.push({ source: 'Poison', kind: 'rule', text: `-${fmtNum(loss)} PV ennemis` });
        log(c, `Poison : ${def.name} perd ${fmtNum(loss)} PV`, 'good');
        e.poison -= 1;
        if (e.hp <= 0) {
            e.hp = 0;
            c.phase = 'won';
            log(c, `${def.name} succombe au poison.`, 'good');
            return;
        }
        checkPhaseShift(run);
    }
    // Régénération.
    if (e.passive?.kind === 'regen' && e.passive.value > 0 && e.hp < e.maxHp) {
        const before = e.hp;
        e.hp = Math.min(e.maxHp, e.hp + Math.max(1, Math.round((e.maxHp * e.passive.value) / 100)));
        log(c, `${def.name} se régénère : ${fmtNum(e.hp - before)}`, 'enemy');
    }
    const intent = currentIntent(c, run);
    let taken = 0;
    switch (intent.kind) {
        case 'attack': {
            const guardBefore = c.playerGuard;
            taken = hitPlayer(run, intent.value);
            c.lastEnemyHit = taken;
            const parried = guardBefore - c.playerGuard;
            log(c, `${def.name} vous frappe : ${fmtNum(taken)}${parried > 0 ? ` (${fmtNum(parried)} parés)` : ''}`, 'enemy');
            break;
        }
        case 'multiAttack': {
            const hits = Math.max(1, intent.hits ?? 1);
            const guardBefore = c.playerGuard;
            for (let i = 0; i < hits; i++)
                taken += hitPlayer(run, intent.value);
            c.lastEnemyHit = taken;
            const parried = guardBefore - c.playerGuard;
            log(c, `${def.name} frappe ${hits} fois : ${fmtNum(taken)}${parried > 0 ? ` (${fmtNum(parried)} parés)` : ''}`, 'enemy');
            break;
        }
        case 'guard':
            e.shield += intent.value;
            log(c, `${def.name} se protège : bouclier ${fmtNum(intent.value)}`, 'enemy');
            break;
        case 'curse':
            if (intent.curse) {
                if (!c.pendingCurses.includes(intent.curse))
                    c.pendingCurses.push(intent.curse);
                log(c, `${def.name} vous maudit : ${curseName(intent.curse)}`, 'enemy');
            }
            break;
        case 'heal': {
            const before = e.hp;
            e.hp = Math.min(e.maxHp, e.hp + intent.value);
            log(c, `${def.name} se soigne : ${fmtNum(e.hp - before)}`, 'enemy');
            break;
        }
        case 'enrage':
            e.strength += intent.value;
            log(c, `${def.name} enrage : +${fmtNum(intent.value)} force`, 'enemy');
            break;
    }
    // Vampirisme : récupère un % des PV réellement perdus par le joueur.
    if (e.passive?.kind === 'vampiric' && e.passive.value > 0 && taken > 0) {
        const before = e.hp;
        e.hp = Math.min(e.maxHp, e.hp + Math.round((taken * e.passive.value) / 100));
        if (e.hp > before)
            log(c, `${def.name} se repaît : +${fmtNum(e.hp - before)} PV`, 'enemy');
    }
    e.turnsPlayed += 1;
    if (e.passive?.kind === 'hexer' && e.passive.value > 0 && e.turnsPlayed % e.passive.value === 0) {
        addPendingCurse(run, c, def.name);
    }
    const affix = affixDef(e);
    if (affix?.curseEveryTurn)
        addPendingCurse(run, c, `${def.name} (${affix.name})`);
    if (affix?.strengthPerTurn) {
        e.strength += affix.strengthPerTurn;
        log(c, `${def.name} (${affix.name}) : +${fmtNum(affix.strengthPerTurn)} force`, 'enemy');
    }
    const pattern = activePattern(c);
    if (pattern.length > 0)
        e.intentIndex = (e.intentIndex + 1) % pattern.length;
    if (run.hp <= 0)
        lose(run);
    else
        startPlayerTurn(run);
}
// ───────────────────────────── Démarrage ─────────────────────────────
/** Affixe d'élite tiré sur le nœud courant (null si aucun nœud, pas d'affixe). */
function currentNodeAffix(run) {
    if (!run.currentNodeId)
        return null;
    const node = run.map?.nodes?.find((n) => n.id === run.currentNodeId);
    return node?.affix ?? null;
}
/** État initial d'un ennemi : PV × mods.enemyHpMult × hpMult d'affixe, passif (affixe > déf), force de départ. */
function makeEnemyState(run, def) {
    const affix = currentNodeAffix(run);
    const adef = affix ? AFFIXES[affix] : undefined;
    const hpMult = (modsOf(run).enemyHpMult || 1) * (adef?.hpMult ?? 1);
    const hp = Math.max(1, Math.round(def.hp * hpMult));
    const passive = adef?.passive ?? def.passive ?? null;
    return {
        defId: def.id,
        hp,
        maxHp: hp,
        shield: 0,
        strength: Math.max(0, runCurseValue(run, 'enemyStrength')),
        intentIndex: 0,
        poison: 0,
        phase: 1,
        affix,
        passive: passive ? { ...passive } : null,
        turnsPlayed: 0,
    };
}
/** Assemble run.combat, applique onCombatStart et lance le premier tour. */
function beginCombat(run, enemy, wager) {
    const combat = {
        enemy,
        dice: run.dice.map((d, slot) => ({ slot, value: d.faces[0], state: 'table', rollId: 0 })),
        phase: 'selecting',
        turn: freshTurn(run),
        turnNumber: 0,
        playerGuard: 0,
        grace: TACTIQUE_GRACES * (run.scrolls?.tactique ?? 0) + Math.max(0, modsOf(run).graceBonus),
        activeCurses: [],
        pendingCurses: [],
        lastEvents: [],
        lastDamage: null,
        lastEnemyHit: null,
        log: [],
        vitrailUsed: [],
        totalDamage: 0,
        wager,
        banks: 0,
        phaseShift: null,
    };
    run.combat = combat;
    run.phase = 'combat';
    return combat;
}
/** Crée run.combat pour cet ennemi, applique onCombatStart, lance le premier tour. */
export function startCombat(run, enemyId) {
    const def = getEnemy(enemyId);
    const combat = beginCombat(run, makeEnemyState(run, def), null);
    const e = combat.enemy;
    log(combat, `${def.name} vous barre la route (${fmtNum(e.maxHp)} PV).`, 'enemy');
    const adef = affixDef(e);
    if (adef)
        log(combat, `${adef.name} : ${adef.desc}`, 'enemy');
    if (e.strength > 0)
        log(combat, `${def.name} commence avec ${fmtNum(e.strength)} force`, 'bad');
    for (const id of permanentCurses(run, combat))
        log(combat, `Malédiction permanente : ${curseName(id)}`, 'bad');
    // Les bonus d'entrée en combat (garde, points…) sont conservés pour le premier tour.
    runRelicHooks(run, (rdef, ctx) => rdef.onCombatStart?.(ctx));
    startPlayerTurn(run, true);
    return combat;
}
// ───────────────────────────── Runes, aide ─────────────────────────────
/** Utilise la rune à l'index donné de run.runes. Retourne le texte de log, ou null si impossible. */
export function useRune(run, runeIndex) {
    const c = run.combat;
    if (!c)
        return null;
    const id = run.runes[runeIndex];
    const def = id !== undefined ? RUNES[id] : undefined;
    if (!def || !def.usableIn.includes(c.phase))
        return null;
    c.lastEvents = [];
    const text = def.use(run, c);
    run.runes.splice(runeIndex, 1);
    c.lastEvents.push({ source: def.name, kind: 'rune', text });
    log(c, `${def.name} : ${text}`, 'good');
    return text;
}
/** Sélectionne automatiquement la meilleure combinaison de la table (indice / bot). */
export function holdBest(run) {
    const c = run.combat;
    if (!c || c.phase !== 'selecting')
        return;
    c.lastEvents = [];
    for (const d of c.dice)
        if (d.state === 'held')
            d.state = 'table';
    const table = c.dice.filter((d) => d.state === 'table');
    const pick = bestSelection(table.map((d) => d.value), run.comboLevels, currentRules(run));
    for (const i of pick)
        table[i].state = 'held';
}
// ───────────────────────────── Ennemi : lecture ─────────────────────────────
/** Pattern en cours : celui de la phase 2 après la bascule d'un boss, sinon celui de la déf. */
function activePattern(combat) {
    const def = enemyDef(combat);
    if (combat.enemy.phase === 2 && def.phase2)
        return def.phase2.pattern;
    return def.pattern;
}
/** Déf de l'affixe d'élite de l'ennemi (undefined si aucun ou inconnu du registre). */
function affixDef(enemy) {
    return enemy.affix ? AFFIXES[enemy.affix] : undefined;
}
/**
 * Intention actuelle de l'ennemi (pattern de la phase en cours). Pour attack/multiAttack, value
 * inclut la force de l'ennemi et, si `run` est fourni, mods.enemyAttackBonus (par coup).
 * L'UI doit passer `run` pour afficher la valeur exacte.
 */
export function currentIntent(combat, run) {
    const pattern = activePattern(combat);
    if (pattern.length === 0)
        return { kind: 'attack', value: 0 };
    const base = pattern[combat.enemy.intentIndex % pattern.length];
    const intent = { ...base };
    if (intent.kind === 'attack' || intent.kind === 'multiAttack') {
        intent.value += combat.enemy.strength + (run ? modsOf(run).enemyAttackBonus : 0);
    }
    return intent;
}
/** Déf de l'ennemi du combat. */
export function enemyDef(combat) {
    return getEnemy(combat.enemy.defId);
}
/** Texte court d'une intention pour l'UI : « Attaque 8 », « 3 × 4 », « Garde 20 », « Malédiction : Cinq maudits »… */
export function intentLabel(intent) {
    switch (intent.kind) {
        case 'attack': return `Attaque ${fmtNum(intent.value)}`;
        case 'multiAttack': return `${intent.hits ?? 1} × ${fmtNum(intent.value)}`;
        case 'guard': return `Garde ${fmtNum(intent.value)}`;
        case 'curse': return intent.curse ? `Malédiction : ${curseName(intent.curse)}` : 'Malédiction';
        case 'heal': return `Soin ${fmtNum(intent.value)}`;
        case 'enrage': return `Rage +${fmtNum(intent.value)}`;
    }
}
// ───────────────────────────── v2 : tripot ─────────────────────────────
/**
 * Tripot : partie de taverne. Crée run.combat avec l'ennemi spécial 'tenancier' (PV = target),
 * combat.wager = { stake, target }, run.phase = 'combat'. Pas de tour ennemi : après l'encaissement,
 * 'won' si dégâts ≥ target, sinon 'wagerLost' ; un Farkle → 'busted' puis, via acknowledgeBust,
 * 'wagerLost' (une rune utilisable en 'busted' peut encore sauver le tour).
 * Reliques, traits, Grâce et runes s'appliquent ; aucun PV perdu sur Farkle ; ni mods de PV
 * ennemis, ni affixe, ni passif.
 */
export function startWager(run, stake, target) {
    const def = getEnemy(WAGER_ENEMY_ID);
    const hp = Math.max(1, Math.round(target));
    const enemy = {
        defId: def.id,
        hp,
        maxHp: hp,
        shield: 0,
        strength: 0,
        intentIndex: 0,
        poison: 0,
        phase: 1,
        affix: null,
        passive: null,
        turnsPlayed: 0,
    };
    const combat = beginCombat(run, enemy, { stake, target: hp });
    log(combat, `${def.name} pose ${fmtNum(stake)} or sur la table : encaissez ${fmtNum(hp)} en un seul tour.`, 'enemy');
    runRelicHooks(run, (rdef, ctx) => rdef.onCombatStart?.(ctx));
    startPlayerTurn(run, true);
    return combat;
}

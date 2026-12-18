/**
 * Simulateur sans DOM : un bot naïf joue N runs à graines fixes, en n'appelant que les
 * fonctions publiques de core/. Sert à détecter crashs et blocages, et à mesurer l'équilibrage.
 *
 *   npm run simulate            → 300 runs
 *   npm run simulate -- 1000    → 1000 runs
 *   npm run simulate -- --varie → au Passeur, le biome est alterné selon la graine au lieu du
 *                                 premier (pour couvrir Scriptorium et Forteresse ; hors mesures de référence)
 *   npm run simulate -- --heritage=<id>  → joue avec cet héritage (débloqué d'office pour la simulation)
 *   npm run simulate -- --cercle=<n>     → joue au cercle n (0..8, débloqué d'office pour la simulation)
 *
 * Stratégie du bot :
 * - carte : premier nœud atteignable ; fiole sous 40 % des PV (carte et combat) ;
 * - combat : meilleure sélection ; relance tant qu'il restera ≥ 3 dés sur la table et que le
 *   tour vaut moins de 2× les PV restants de l'ennemi, sinon encaisse ;
 * - récompense : première offre possible (sinon passe), premier parchemin ; un dé remplace
 *   le premier Dé d'os (sinon le slot 0) ;
 * - boutique et forge : on repart sans rien faire ; autel : premier choix disponible ;
 *   coffre : on prend ; Passeur : dépôt puis premier biome proposé ;
 * - v2 : coffre maudit : on refuse ; sanctuaire : soin si PV < 60 %, sinon une fiole ;
 *   tripot : on repart sans miser. Le Puits (tier 4) termine la run.
 *
 * Aucune écriture dans un vrai localStorage : un stockage en mémoire est installé avant tout appel.
 */
// ───────────── Stockage factice (avant tout appel à core/meta) ─────────────
const fakeStorage = (() => {
    const m = new Map();
    return {
        getItem: (k) => m.get(k) ?? null,
        setItem: (k, v) => void m.set(k, String(v)),
        removeItem: (k) => void m.delete(k),
        clear: () => m.clear(),
        key: (i) => [...m.keys()][i] ?? null,
        get length() {
            return m.size;
        },
    };
})();
Object.defineProperty(globalThis, 'localStorage', { value: fakeStorage, configurable: true, writable: true });
if (globalThis.localStorage !== fakeStorage) {
    throw new Error('Impossible d’installer le localStorage factice : simulation annulée.');
}
import { HERITAGES, MAX_CERCLE, UNLOCKS, getBiome, getEnemy, getEvent } from '../js/ossuaire/content/index.js';
import { bank, acknowledgeBust, canCommit, holdBest, previewHeld, rollAgain, runEnemyTurn } from '../js/ossuaire/core/combat.js';
import { defaultMeta } from '../js/ossuaire/core/meta.js';
import { chooseDieReplacement, chooseNextBiome, currentNode, depositCendres, enterNode, finishCombat, leaveNode, leaveReward, newRun, pickReward, pickScroll, reachableNodes, resolveCursed, resolveEvent, sanctuaryChoose, skipReward, takeTreasure, useFiole, } from '../js/ossuaire/core/run.js';
// ───────────── Paramètres ─────────────
const argv = (globalThis.process?.argv ?? []).slice(2);
const N = Math.max(1, Number(argv.find((a) => /^\d+$/.test(a)) ?? 300));
const VARIE = argv.includes('--varie');
const optArg = (name) => argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const HERITAGE = optArg('heritage');
const CERCLE = Math.max(0, Math.min(MAX_CERCLE, Math.floor(Number(optArg('cercle') ?? 0)) || 0));
if (HERITAGE !== undefined && !HERITAGES[HERITAGE]) {
    throw new Error(`Héritage inconnu : ${HERITAGE}. Connus : ${Object.keys(HERITAGES).join(', ') || '(aucun)'}`);
}
const SANCTUARY_HEAL_BELOW = 0.6;
const SEED_BASE = 1000;
const MAX_COMBAT_TURNS = 60;
const MAX_RUN_ACTIONS = 400;
const FIOLE_THRESHOLD = 0.4;
// ───────────── Résultats ─────────────
class Blocked extends Error {
}
// ───────────── Bot ─────────────
function maybeDrink(run) {
    if (run.hp > 0 && run.hp < run.maxHp * FIOLE_THRESHOLD)
        useFiole(run);
}
/** Joue le combat en cours jusqu'à 'won' ou 'lost'. Retourne tours et PV perdus. */
function playCombat(run, budget) {
    let hpLost = 0;
    let guard = 0;
    for (;;) {
        const c = run.combat;
        if (!c)
            throw new Blocked('combat disparu avant la fin');
        if (c.phase === 'won' || c.phase === 'lost' || c.phase === 'wagerLost')
            return { turns: c.turnNumber, hpLost };
        if (c.turnNumber > MAX_COMBAT_TURNS)
            throw new Blocked(`combat > ${MAX_COMBAT_TURNS} tours (${c.enemy.defId}, PV ennemi ${c.enemy.hp}/${c.enemy.maxHp})`);
        if (++guard > MAX_COMBAT_TURNS * 40)
            throw new Blocked(`combat : trop d'actions (${c.enemy.defId})`);
        budget.actions++;
        const hpBefore = run.hp;
        const sig = `${c.phase}|${c.turnNumber}|${c.turn.rolls}|${c.enemy.hp}|${run.hp}`;
        maybeDrink(run);
        switch (c.phase) {
            case 'selecting': {
                holdBest(run);
                if (!canCommit(run))
                    throw new Blocked(`aucune sélection valide en phase selecting (${c.enemy.defId})`);
                const p = previewHeld(run);
                const held = c.dice.filter((d) => d.state === 'held').length;
                // Dés qui resteront sur la table après la mise de côté (les held n'en font plus partie).
                const tableAfter = c.dice.filter((d) => d.state === 'table').length;
                const turnValue = (c.turn.points + p.points) * (c.turn.mult + p.mult) * c.turn.xmult;
                const enemyLeft = c.enemy.hp + c.enemy.shield;
                if (held > 0 && tableAfter >= 3 && turnValue < 2 * enemyLeft)
                    rollAgain(run);
                else
                    bank(run);
                break;
            }
            case 'busted':
                acknowledgeBust(run);
                break;
            case 'enemyTurn':
                runEnemyTurn(run);
                break;
        }
        if (run.hp < hpBefore)
            hpLost += hpBefore - run.hp;
        const after = run.combat;
        if (after) {
            const sig2 = `${after.phase}|${after.turnNumber}|${after.turn.rolls}|${after.enemy.hp}|${run.hp}`;
            if (sig2 === sig && after.phase !== 'won' && after.phase !== 'lost' && after.phase !== 'wagerLost') {
                throw new Blocked(`combat sans progrès en phase ${after.phase} (${after.enemy.defId})`);
            }
        }
    }
}
function playReward(run) {
    const r = run.reward;
    if (!r)
        throw new Blocked('phase reward sans reward');
    if (!r.choiceDone) {
        let done = false;
        for (let i = 0; i < r.choices.length && !done; i++) {
            if (!pickReward(run, i))
                continue;
            if (r.pendingDie) {
                const os = run.dice.findIndex((d) => d.defId === 'os');
                chooseDieReplacement(run, os >= 0 ? os : 0);
            }
            done = r.choiceDone;
        }
        if (!r.choiceDone)
            skipReward(run);
    }
    if (!r.scrollDone && r.scrollChoices.length > 0)
        pickScroll(run, r.scrollChoices[0]);
    leaveReward(run);
}
/** Méta de simulation : vierge, sauf l'héritage demandé et le cercle demandé débloqués. */
function simMeta() {
    const meta = defaultMeta();
    meta.cercleMax = CERCLE;
    if (HERITAGE !== undefined && !HERITAGES[HERITAGE].unlockedByDefault) {
        const unlock = Object.values(UNLOCKS).find((u) => u.grants.kind === 'heritage' && u.grants.id === HERITAGE);
        if (unlock)
            meta.unlocked.push(unlock.id);
    }
    return meta;
}
function playSanctuary(run) {
    const choice = run.hp < run.maxHp * SANCTUARY_HEAL_BELOW ? 'heal' : 'fiole';
    if (!sanctuaryChoose(run, choice))
        sanctuaryChoose(run, choice === 'heal' ? 'fiole' : 'heal');
    leaveNode(run);
}
function playRun(seed) {
    const meta = simMeta();
    const run = newRun(meta, { seed, heritage: HERITAGE, cercle: CERCLE });
    if (HERITAGE !== undefined && run.heritage !== HERITAGE)
        throw new Error(`Héritage ${HERITAGE} non appliqué (reçu ${run.heritage}).`);
    if (run.cercle !== CERCLE)
        throw new Error(`Cercle ${CERCLE} non appliqué (reçu ${run.cercle}).`);
    const rec = { seed, outcome: 'defeat', biomeIndex: 0, biome: run.map.biome, path: [], bestHit: 0, combats: [], actions: 0 };
    const budget = { actions: 0 };
    try {
        while (run.phase !== 'victory' && run.phase !== 'defeat') {
            if (++budget.actions > MAX_RUN_ACTIONS)
                throw new Blocked(`run > ${MAX_RUN_ACTIONS} nœuds/actions (phase ${run.phase})`);
            const phaseBefore = run.phase;
            const nodeBefore = run.currentNodeId;
            switch (run.phase) {
                case 'map': {
                    maybeDrink(run);
                    const options = reachableNodes(run);
                    if (options.length === 0)
                        throw new Blocked(`carte sans nœud atteignable (${run.map.biome}, nœud ${run.currentNodeId})`);
                    enterNode(run, options[0].id);
                    break;
                }
                case 'combat': {
                    const node = currentNode(run);
                    const kind = (node?.kind ?? 'combat');
                    const enemy = run.combat?.enemy.defId ?? '?';
                    const { turns, hpLost } = playCombat(run, budget);
                    const won = run.combat?.phase === 'won';
                    rec.combats.push({
                        tier: getBiome(run.map.biome).tier,
                        kind: kind === 'elite' || kind === 'boss' ? kind : 'combat',
                        enemy,
                        turns,
                        hpLost,
                        won,
                    });
                    if (!won)
                        rec.killer = enemy;
                    finishCombat(run, meta);
                    break;
                }
                case 'reward':
                    playReward(run);
                    break;
                case 'shop':
                case 'forge':
                    leaveNode(run);
                    break;
                case 'event': {
                    const ev = run.event;
                    if (!ev)
                        throw new Blocked('phase event sans event');
                    const choices = getEvent(ev.eventId).choices;
                    const idx = choices.findIndex((ch) => !ch.available || ch.available(run));
                    if (idx < 0)
                        throw new Blocked(`évènement sans choix disponible (${ev.eventId})`);
                    resolveEvent(run, idx);
                    if (run.event?.result == null)
                        throw new Blocked(`évènement non résolu (${ev.eventId})`);
                    leaveNode(run);
                    break;
                }
                case 'treasure':
                    takeTreasure(run);
                    leaveNode(run);
                    break;
                case 'cursed':
                    resolveCursed(run, false);
                    leaveNode(run);
                    break;
                case 'sanctuary':
                    playSanctuary(run);
                    break;
                case 'gamble':
                    leaveNode(run);
                    break;
                case 'passeur': {
                    depositCendres(run, meta);
                    const next = getBiome(run.map.biome).next;
                    if (next.length === 0)
                        throw new Blocked('Passeur sans biome suivant');
                    chooseNextBiome(run, VARIE ? next[(seed + run.biomeIndex) % next.length] : next[0]);
                    break;
                }
            }
            if (run.phase === phaseBefore && run.currentNodeId === nodeBefore && run.phase !== 'combat') {
                throw new Blocked(`aucun progrès en phase ${run.phase}`);
            }
        }
        rec.outcome = run.phase === 'victory' ? 'victory' : 'defeat';
    }
    catch (e) {
        if (e instanceof Blocked) {
            rec.outcome = 'blocked';
            rec.error = e.message;
        }
        else {
            rec.outcome = 'crash';
            rec.error = e instanceof Error ? (e.stack ?? e.message) : String(e);
        }
    }
    rec.biomeIndex = run.biomeIndex;
    rec.biome = run.map.biome;
    rec.path = [...run.biomePath];
    rec.bestHit = run.stats.bestHit;
    rec.actions = budget.actions;
    return rec;
}
// ───────────── Rapport ─────────────
const pct = (n, d) => (d === 0 ? '—' : `${((100 * n) / d).toFixed(1)} %`);
const avg = (xs) => (xs.length === 0 ? NaN : xs.reduce((a, b) => a + b, 0) / xs.length);
const f1 = (x) => (Number.isNaN(x) ? '—' : x.toFixed(1));
const t0 = Date.now();
const records = [];
for (let i = 0; i < N; i++)
    records.push(playRun(SEED_BASE + i));
const ms = Date.now() - t0;
const crashes = records.filter((r) => r.outcome === 'crash');
const blocked = records.filter((r) => r.outcome === 'blocked');
const wins = records.filter((r) => r.outcome === 'victory');
const finished = records.filter((r) => r.outcome === 'victory' || r.outcome === 'defeat');
const out = [];
out.push(`OSSUAIRE — simulation de ${N} runs (graines ${SEED_BASE}…${SEED_BASE + N - 1})${VARIE ? ', biomes alternés' : ''}` +
    `, héritage ${HERITAGE ?? 'par défaut'}, cercle ${CERCLE}, ${ms} ms`);
out.push('');
out.push(`Crashs    : ${crashes.length}`);
for (const r of crashes.slice(0, 5))
    out.push(`  graine ${r.seed} (${r.biome}) :\n    ${r.error?.split('\n').join('\n    ')}`);
out.push(`Blocages  : ${blocked.length}`);
for (const r of blocked.slice(0, 10))
    out.push(`  graine ${r.seed} (${r.biome}) : ${r.error}`);
out.push('');
out.push(`Victoires : ${wins.length} / ${finished.length} (${pct(wins.length, finished.length)})`);
const reach2 = finished.filter((r) => r.biomeIndex >= 1).length;
const reach3 = finished.filter((r) => r.biomeIndex >= 2).length;
const reach4 = finished.filter((r) => r.biomeIndex >= 3).length;
out.push(`Atteint le biome 2 : ${pct(reach2, finished.length)}   le biome 3 : ${pct(reach3, finished.length)}   le Puits : ${pct(reach4, finished.length)}`);
out.push('');
out.push('Fin de run par biome :');
const byBiome = new Map();
for (const r of finished) {
    const k = `${getBiome(r.biome).tier}. ${r.biome}`;
    const e = byBiome.get(k) ?? { defeat: 0, victory: 0 };
    e[r.outcome]++;
    byBiome.set(k, e);
}
for (const [k, e] of [...byBiome].sort()) {
    const id = k.slice(3);
    const arrived = finished.filter((r) => r.path.includes(id)).length;
    out.push(`  ${k.padEnd(16)} arrivées ${String(arrived).padStart(4)}   morts ${String(e.defeat).padStart(4)} (${pct(e.defeat, arrived)})${e.victory ? `   victoires ${e.victory}` : ''}`);
}
const killers = new Map();
for (const r of finished)
    if (r.killer)
        killers.set(r.killer, (killers.get(r.killer) ?? 0) + 1);
out.push('');
out.push('Tueurs principaux : ' + [...killers].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${getEnemy(k).name} ${n}`).join(', '));
out.push('');
out.push('Combats (tous, gagnés ou perdus) :');
out.push('  tier  type     n      tours moy  PV perdus moy  taux de mort');
const all = records.flatMap((r) => r.combats);
for (const tier of [1, 2, 3, 4]) {
    for (const kind of ['combat', 'elite', 'boss']) {
        const cs = all.filter((c) => c.tier === tier && c.kind === kind);
        if (cs.length === 0)
            continue;
        out.push(`  ${tier}     ${kind.padEnd(7)}  ${String(cs.length).padStart(5)}  ${f1(avg(cs.map((c) => c.turns))).padStart(9)}  ${f1(avg(cs.map((c) => c.hpLost))).padStart(13)}  ${pct(cs.filter((c) => !c.won).length, cs.length).padStart(12)}`);
    }
}
out.push(`PV moyens perdus par combat (tous) : ${f1(avg(all.map((c) => c.hpLost)))}`);
const best = records.reduce((a, r) => (r.bestHit > a.bestHit ? r : a), records[0]);
out.push(`Plus gros coup : ${best.bestHit} (graine ${best.seed})`);
out.push(`Actions moyennes par run : ${f1(avg(records.map((r) => r.actions)))}`);
console.log(out.join('\n'));
if (crashes.length > 0 || blocked.length > 0) {
    const p = globalThis.process;
    if (p)
        p.exitCode = 1;
}

/**
 * Campagne : carte, nouvelle run, boutique, récompenses, Passeur, fin de run.
 * v2 : héritages, cercles, biome d'entrée, Puits (tier 4), coffre maudit, sanctuaire, tripot,
 * forge à traits, économie modifiée par les mods et les malédictions de run, codex.
 * Le vrai contenu et le vrai moteur de combat sont utilisés ; les fins de combat sont
 * forcées en posant combat.phase à 'won' / 'lost' / 'wagerLost'.
 */
import { beforeEach, describe, expect, it } from './ossuaire-expect.js';
import { AFFIXES, BIOMES, DICE, ENEMIES, EVENTS, HERITAGES, RELICS, RUNES, RUN_CURSES, TRAITS, UNLOCKS } from '../js/ossuaire/content/index.js';
import { CERCLES } from '../js/ossuaire/content/cercles.js';
import { defaultMeta } from '../js/ossuaire/core/meta.js';
import { computeMods } from '../js/ossuaire/core/mods.js';
import { FINAL_MAP_ROWS, FIOLE_PRICE, FORGE_TRAIT_STEP, GAMBLE_TARGETS, MAP_ROWS, START_GOLD, START_HP, SHOP_REROLL_START, SURVIE_HP, buyOffer, chooseDieReplacement, chooseNextBiome, depositCendres, enterNode, finishCombat, fioleHeal, FORGE_USES, forgeApplyTrait, forgePrice, forgeSetFace, forgeTraitPrice, forgeUsesLeft, gambleStakes, generateMap, leaveNode, leaveReward, newRun, offerInfo, pickReward, pickScroll, reachableNodes, rerollShop, resolveCursed, sanctuaryChoose, skipReward, startGamble, useFiole, } from '../js/ossuaire/core/run.js';
let meta;
beforeEach(() => {
    meta = defaultMeta();
});
// ───────────── Outils ─────────────
/** Place le joueur juste avant `node` puis y entre (tout nœud de rangée ≥ 1 a un prédécesseur). */
function goTo(run, node) {
    run.phase = 'map';
    run.shop = null;
    run.reward = null;
    run.combat = null;
    const pred = run.map.nodes.find((n) => n.next.includes(node.id));
    run.currentNodeId = node.row === 0 ? null : pred.id;
    enterNode(run, node.id);
}
function findNode(run, kind) {
    const n = run.map.nodes.find((x) => x.kind === kind);
    if (!n)
        throw new Error(`pas de nœud ${kind}`);
    return n;
}
/** Run dont la carte contient au moins un nœud du type demandé. */
function runWith(kind, from = 1) {
    for (let seed = from; seed < from + 500; seed++) {
        const run = newRun(meta, seed);
        if (run.map.nodes.some((n) => n.kind === kind))
            return run;
    }
    throw new Error(`aucune graine avec un nœud ${kind}`);
}
/** Place la run sur la carte d'un biome donné (biomePath cohérent). */
function moveTo(run, path) {
    run.biomePath = [...path];
    run.biomeIndex = path.length - 1;
    run.map = generateMap(run, path[path.length - 1]);
    run.currentNodeId = null;
    run.phase = 'map';
}
/** Id d'une malédiction de run du type demandé (contenu réel). */
function curseOfKind(kind) {
    const def = Object.values(RUN_CURSES).find((c) => c.kind === kind);
    if (!def)
        throw new Error(`aucune malédiction de run ${kind}`);
    return def.id;
}
const SPECIALS = ['cursed', 'sanctuary', 'gamble'];
/** Entre dans un combat du type donné et le gagne d'office. */
function winFight(run, kind) {
    goTo(run, findNode(run, kind));
    expect(run.phase).toBe('combat');
    run.combat.enemy.hp = 0;
    run.combat.phase = 'won';
    finishCombat(run, meta);
}
function rowsOf(run) {
    const rows = [];
    for (const n of run.map.nodes)
        (rows[n.row] ??= []).push(n);
    return rows;
}
// ───────────── Carte ─────────────
describe('generateMap', () => {
    const biomes = Object.keys(BIOMES).filter((b) => BIOMES[b].tier !== 4);
    const seeds = Array.from({ length: 120 }, (_, i) => i * 7919 + 3);
    it.each(biomes)('%s : structure valide sur 120 graines', (biome) => {
        const def = BIOMES[biome];
        for (const seed of seeds) {
            const run = newRun(meta, seed);
            const map = generateMap(run, biome);
            run.map = map;
            const ctx = `${biome} graine ${seed}`;
            expect(map.biome).toBe(biome);
            expect(map.rows).toBe(MAP_ROWS);
            const rows = rowsOf(run);
            expect(rows).toHaveLength(7);
            const byId = new Map(map.nodes.map((n) => [n.id, n]));
            expect(byId.size, `${ctx} : ids uniques`).toBe(map.nodes.length);
            // Rangées 0–5 : 2–3 nœuds sur des colonnes distinctes 0..2.
            for (let r = 0; r < 6; r++) {
                expect(rows[r].length, ctx).toBeGreaterThanOrEqual(2);
                expect(rows[r].length, ctx).toBeLessThanOrEqual(3);
                const cols = rows[r].map((n) => n.col);
                expect(new Set(cols).size, ctx).toBe(cols.length);
                for (const c of cols)
                    expect([0, 1, 2]).toContain(c);
            }
            // Rangée 0 : combats uniquement.
            expect(rows[0].every((n) => n.kind === 'combat'), ctx).toBe(true);
            // Élites : rangées ≥ 2, au plus 2 (sans cercle), chacune avec un affixe connu.
            const elites = map.nodes.filter((n) => n.kind === 'elite');
            expect(elites.length, ctx).toBeLessThanOrEqual(2);
            expect(elites.every((n) => n.row >= 2), ctx).toBe(true);
            for (const e of elites)
                expect(AFFIXES[e.affix], `${ctx} affixe ${e.id}`).toBeDefined();
            expect(map.nodes.filter((n) => n.kind !== 'elite').every((n) => n.affix === undefined), ctx).toBe(true);
            // v2 : 0–1 coffre maudit, 0–1 sanctuaire, 0–1 tripot, en rangées 1–5.
            for (const k of SPECIALS) {
                const rooms = map.nodes.filter((n) => n.kind === k);
                expect(rooms.length, `${ctx} ${k}`).toBeLessThanOrEqual(1);
                for (const n of rooms)
                    expect(n.row >= 1 && n.row <= 5, `${ctx} ${k} rangée ${n.row}`).toBe(true);
            }
            // Au moins une boutique en rangées 2–4.
            expect(map.nodes.some((n) => n.kind === 'shop' && n.row >= 2 && n.row <= 4), ctx).toBe(true);
            // Pas de boss ailleurs qu'en rangée 6.
            expect(map.nodes.filter((n) => n.kind === 'boss')).toHaveLength(1);
            // Rangée 5 : halte shop/forge/event (un sanctuaire peut remplacer l'autel), lieux distincts.
            const halt = rows[5].map((n) => n.kind);
            for (const k of halt)
                expect(['shop', 'forge', 'event', 'sanctuary'], ctx).toContain(k);
            expect(halt.includes('event') && halt.includes('sanctuary'), ctx).toBe(false);
            expect(new Set(halt).size, ctx).toBe(halt.length);
            // Rangée 6 : boss unique en colonne 1, relié à toute la rangée 5.
            expect(rows[6]).toHaveLength(1);
            const boss = rows[6][0];
            expect(boss.kind).toBe('boss');
            expect(boss.col).toBe(1);
            expect(boss.next).toEqual([]);
            expect(boss.enemyId).toBe(def.enemies.boss);
            for (const n of rows[5])
                expect(n.next, ctx).toEqual([boss.id]);
            // Arêtes : vers la rangée suivante, colonnes à ±1, au moins une sortie.
            for (const n of map.nodes) {
                if (n.row === 6)
                    continue;
                expect(n.next.length, `${ctx} ${n.id} sans sortie`).toBeGreaterThanOrEqual(1);
                for (const id of n.next) {
                    const t = byId.get(id);
                    expect(t, `${ctx} arête vers ${id}`).toBeDefined();
                    expect(t.row).toBe(n.row + 1);
                    expect(Math.abs(t.col - n.col), `${ctx} ${n.id}→${id}`).toBeLessThanOrEqual(1);
                }
            }
            // Chaque nœud des rangées 1+ a une arête entrante.
            for (const n of map.nodes) {
                if (n.row === 0)
                    continue;
                expect(map.nodes.some((m) => m.next.includes(n.id)), `${ctx} ${n.id} sans entrée`).toBe(true);
            }
            // Pré-tirages : ennemis du biome et du bon tier, évènements existants.
            for (const n of map.nodes) {
                if (n.kind === 'combat')
                    expect(def.enemies.normal, ctx).toContain(n.enemyId);
                if (n.kind === 'elite') {
                    const pool = def.enemies.elite.length > 0 ? def.enemies.elite : def.enemies.normal;
                    expect(pool, ctx).toContain(n.enemyId);
                }
                if (n.kind === 'event')
                    expect(EVENTS[n.eventId], ctx).toBeDefined();
                if (n.enemyId)
                    expect(ENEMIES[n.enemyId], ctx).toBeDefined();
                expect(n.visited).toBe(false);
            }
        }
    });
    it('est déterministe pour une même graine', () => {
        const a = newRun(meta, 1234);
        const b = newRun(meta, 1234);
        expect(a.map).toEqual(b.map);
        expect(a.rngState).toBe(b.rngState);
    });
    it('chaque nœud est atteignable depuis la rangée 0 et le boss est atteignable de partout', () => {
        for (let seed = 1; seed <= 40; seed++) {
            const run = newRun(meta, seed);
            const byId = new Map(run.map.nodes.map((n) => [n.id, n]));
            const seen = new Set();
            const stack = run.map.nodes.filter((n) => n.row === 0);
            while (stack.length > 0) {
                const n = stack.pop();
                if (seen.has(n.id))
                    continue;
                seen.add(n.id);
                for (const id of n.next)
                    stack.push(byId.get(id));
            }
            expect(seen.size).toBe(run.map.nodes.length);
        }
    });
});
describe('reachableNodes / enterNode', () => {
    it('au départ : la rangée 0 ; ensuite : les successeurs du nœud courant', () => {
        const run = newRun(meta, 42);
        const start = reachableNodes(run);
        expect(start.every((n) => n.row === 0)).toBe(true);
        expect(start.length).toBe(run.map.nodes.filter((n) => n.row === 0).length);
        enterNode(run, start[0].id);
        expect(run.phase).toBe('combat');
        expect(run.combat?.enemy.defId).toBe(start[0].enemyId);
        expect(start[0].visited).toBe(true);
        run.phase = 'map';
        run.combat = null;
        expect(reachableNodes(run).map((n) => n.id).sort()).toEqual([...start[0].next].sort());
    });
    it('refuse un nœud inaccessible ou hors phase carte', () => {
        const run = newRun(meta, 42);
        const far = run.map.nodes.find((n) => n.row === 3);
        enterNode(run, far.id);
        expect(run.phase).toBe('map');
        expect(run.currentNodeId).toBeNull();
        run.phase = 'shop';
        enterNode(run, reachableNodes(run)[0].id);
        expect(run.currentNodeId).toBeNull();
    });
});
// ───────────── Nouvelle run ─────────────
describe('newRun', () => {
    it('valeurs de départ par défaut', () => {
        const run = newRun(meta, 99);
        expect(run.seed).toBe(99);
        expect(run.hp).toBe(START_HP);
        expect(run.hp).toBe(60);
        expect(run.maxHp).toBe(60);
        expect(run.gold).toBe(START_GOLD);
        expect(run.gold).toBe(8);
        expect(run.cendres).toBe(0);
        expect(run.fioles).toEqual({ charges: 2, max: 2 });
        expect(run.dice).toHaveLength(6);
        expect(run.dice.every((d) => d.defId === 'os')).toBe(true);
        expect(new Set(run.dice.map((d) => d.uid)).size).toBe(6);
        expect(run.relics).toEqual([]);
        expect(run.relicSlots).toBe(5);
        expect(run.runeSlots).toBe(2);
        expect(run.biomePath).toEqual(['catacombes']);
        expect(run.biomeIndex).toBe(0);
        expect(run.map.biome).toBe('catacombes');
        expect(run.phase).toBe('map');
        expect(run.currentNodeId).toBeNull();
        expect(Object.values(run.comboLevels).every((l) => l === 1)).toBe(true);
        // État sérialisable JSON.
        expect(JSON.parse(JSON.stringify(run))).toEqual(run);
    });
    it('le pool ne contient que le contenu disponible d’office', () => {
        const run = newRun(meta, 1);
        expect(run.pool.dice).not.toContain('os');
        for (const id of run.pool.relics)
            expect(RELICS[id].unlockedByDefault).toBe(true);
        for (const id of run.pool.dice)
            expect(DICE[id].unlockedByDefault).toBe(true);
        expect(run.pool.relics).not.toContain('tambour');
        expect(run.pool.runes).not.toContain('rune_revenant');
    });
    it('applique tous les bonus de départ et élargit le pool', () => {
        meta.unlocked = Object.keys(UNLOCKS);
        const run = newRun(meta, 3);
        const sum = (bonus) => Object.values(UNLOCKS).reduce((s, u) => s + (u.grants.kind === 'startBonus' && u.grants.bonus === bonus ? u.grants.amount : 0), 0);
        expect(run.heritage).toBe('fossoyeur');
        expect(run.gold).toBe(8 + sum('gold'));
        expect(run.maxHp).toBe(60 + sum('hp'));
        expect(run.hp).toBe(run.maxHp);
        expect(run.fioles).toEqual({ charges: 2 + sum('fiole'), max: 2 + sum('fiole') });
        expect(run.runeSlots).toBe(2 + sum('runeSlot'));
        expect(run.relicSlots).toBe(5 + sum('relicSlot'));
        const startDice = Object.values(UNLOCKS).flatMap((u) => u.grants.kind === 'startBonus' && u.grants.bonus === 'startDie' ? [u.grants.dieId] : []);
        expect(run.dice.filter((d) => d.defId === 'braise')).toHaveLength(startDice.filter((id) => id === 'braise').length);
        expect(run.dice.filter((d) => d.defId === 'os')).toHaveLength(6 - startDice.length);
        expect(run.dice.find((d) => d.defId === 'braise')?.trait).toBe('ardent');
        expect(run.pool.relics).toContain('tambour');
        expect(run.pool.relics).toContain('masque_bouffon');
        expect(run.pool.dice).toContain('bouffon');
        expect(run.pool.runes).toContain('rune_revenant');
    });
    it('ignore un déblocage inconnu', () => {
        meta.unlocked = ['nexiste_pas'];
        const run = newRun(meta, 3);
        expect(run.gold).toBe(8);
    });
});
// ───────────── Boutique ─────────────
describe('boutique', () => {
    function openShop(seed = 1) {
        const run = runWith('shop', seed);
        goTo(run, findNode(run, 'shop'));
        expect(run.phase).toBe('shop');
        return run;
    }
    it('propose 2 reliques, 2 dés, 1 rune, 1 page ; fiole seulement si une charge manque', () => {
        const run = openShop();
        const kinds = run.shop.offers.map((o) => o.kind);
        expect(kinds.filter((k) => k === 'relic')).toHaveLength(2);
        expect(kinds.filter((k) => k === 'die')).toHaveLength(2);
        expect(kinds.filter((k) => k === 'rune')).toHaveLength(1);
        expect(kinds.filter((k) => k === 'grimoire')).toHaveLength(1);
        expect(kinds).not.toContain('fiole');
        expect(run.shop.rerollCost).toBe(SHOP_REROLL_START);
        for (const o of run.shop.offers) {
            expect(o.price).toBeGreaterThan(0);
            expect(o.sold).toBe(false);
        }
        const relics = run.shop.offers.filter((o) => o.kind === 'relic').map((o) => o.refId);
        expect(new Set(relics).size).toBe(2);
        for (const id of relics)
            expect(run.pool.relics).toContain(id);
        leaveNode(run);
        run.fioles.charges = 0;
        goTo(run, findNode(run, 'shop'));
        const fiole = run.shop.offers.find((o) => o.kind === 'fiole');
        expect(fiole?.price).toBe(FIOLE_PRICE);
    });
    it('ne propose pas une relique déjà possédée', () => {
        const run = runWith('shop', 1);
        run.relics = run.pool.relics.slice(0, -2).map((defId, i) => ({ uid: `x${i}`, defId, counter: 0 }));
        goTo(run, findNode(run, 'shop'));
        const offered = run.shop.offers.filter((o) => o.kind === 'relic').map((o) => o.refId);
        expect(offered.sort()).toEqual(run.pool.relics.slice(-2).sort());
    });
    it('achat d’une relique avec assez d’or', () => {
        const run = openShop();
        const i = run.shop.offers.findIndex((o) => o.kind === 'relic');
        const o = run.shop.offers[i];
        run.gold = o.price + 3;
        expect(buyOffer(run, i)).toBe(true);
        expect(run.gold).toBe(3);
        expect(o.sold).toBe(true);
        expect(run.relics.map((r) => r.defId)).toContain(o.refId);
        // Déjà vendue.
        run.gold = 100;
        expect(buyOffer(run, i)).toBe(false);
        expect(run.gold).toBe(100);
    });
    it('or insuffisant : rien ne change', () => {
        const run = openShop();
        const i = run.shop.offers.findIndex((o) => o.kind === 'relic');
        run.gold = run.shop.offers[i].price - 1;
        const before = JSON.stringify(run);
        expect(buyOffer(run, i)).toBe(false);
        expect(JSON.stringify(run)).toBe(before);
    });
    it('achat d’un dé : emplacement obligatoire, puis remplacement', () => {
        const run = openShop();
        const i = run.shop.offers.findIndex((o) => o.kind === 'die');
        const o = run.shop.offers[i];
        run.gold = 50;
        expect(buyOffer(run, i)).toBe(false);
        expect(buyOffer(run, i, 9)).toBe(false);
        expect(run.gold).toBe(50);
        expect(buyOffer(run, i, 2)).toBe(true);
        expect(run.dice[2].defId).toBe(o.refId);
        expect(run.dice[2].faces).toEqual(DICE[o.refId].faces);
        expect(run.dice[2].faces).not.toBe(DICE[o.refId].faces);
        expect(run.gold).toBe(50 - o.price);
    });
    it('achat d’une page de grimoire : niveau +1', () => {
        const run = openShop();
        const i = run.shop.offers.findIndex((o) => o.kind === 'grimoire');
        const kind = run.shop.offers[i].refId;
        run.gold = 50;
        expect(buyOffer(run, i)).toBe(true);
        expect(run.comboLevels[kind]).toBe(2);
    });
    it('reliques pleines : achat refusé, or conservé', () => {
        const run = openShop();
        run.relics = Array.from({ length: run.relicSlots }, (_, k) => ({ uid: `f${k}`, defId: 'chope', counter: 0 }));
        const i = run.shop.offers.findIndex((o) => o.kind === 'relic');
        run.gold = 50;
        expect(buyOffer(run, i)).toBe(false);
        expect(run.gold).toBe(50);
    });
    it('relance : coût croissant, offres vendues conservées, refus sans or', () => {
        const run = openShop();
        run.gold = 100;
        const soldIndex = run.shop.offers.findIndex((o) => o.kind === 'grimoire');
        expect(buyOffer(run, soldIndex)).toBe(true);
        const sold = run.shop.offers[soldIndex];
        const goldBefore = run.gold;
        expect(rerollShop(run)).toBe(true);
        expect(run.gold).toBe(goldBefore - SHOP_REROLL_START);
        expect(run.shop.rerollCost).toBe(SHOP_REROLL_START + 1);
        expect(run.shop.offers[soldIndex]).toEqual(sold);
        expect(run.shop.offers).toHaveLength(6);
        const relics = run.shop.offers.filter((o) => o.kind === 'relic').map((o) => o.refId);
        expect(new Set(relics).size).toBe(relics.length);
        expect(rerollShop(run)).toBe(true);
        expect(run.gold).toBe(goldBefore - SHOP_REROLL_START - (SHOP_REROLL_START + 1));
        run.gold = run.shop.rerollCost - 1;
        expect(rerollShop(run)).toBe(false);
        expect(run.gold).toBe(run.shop.rerollCost - 1);
    });
    it('tirage par rareté ≈ 60/30/10, indépendant du nombre de reliques par rareté', () => {
        const run = openShop(3);
        const node = run.map.nodes.find((n) => n.id === run.currentNodeId);
        const counts = { common: 0, uncommon: 0, rare: 0 };
        const N = 600;
        for (let k = 0; k < N; k++) {
            leaveNode(run);
            goTo(run, node);
            const first = run.shop.offers.find((o) => o.kind === 'relic');
            counts[RELICS[first.refId].rarity] += 1;
        }
        expect(counts.common / N).toBeGreaterThan(0.5);
        expect(counts.common / N).toBeLessThan(0.7);
        expect(counts.uncommon / N).toBeGreaterThan(0.22);
        expect(counts.uncommon / N).toBeLessThan(0.38);
        expect(counts.rare / N).toBeGreaterThan(0.05);
        expect(counts.rare / N).toBeLessThan(0.16);
    });
});
// ───────────── Récompenses ─────────────
describe('finishCombat : victoire en combat normal', () => {
    it('or + intérêts, 3 choix, pas de parchemin', () => {
        const run = newRun(meta, 21);
        run.gold = 12;
        const node = findNode(run, 'combat');
        goTo(run, node);
        const def = ENEMIES[node.enemyId];
        run.combat.enemy.hp = 0;
        run.combat.phase = 'won';
        finishCombat(run, meta);
        expect(run.phase).toBe('reward');
        expect(run.combat).toBeNull();
        const r = run.reward;
        expect(r.gold).toBeGreaterThanOrEqual(def.gold[0]);
        expect(r.gold).toBeLessThanOrEqual(def.gold[1]);
        expect(r.interest).toBe(Math.min(5, Math.floor((12 + r.gold) / 5)));
        expect(run.gold).toBe(12 + r.gold + r.interest);
        expect(r.cendres).toBe(def.cendres);
        expect(run.cendres).toBe(def.cendres);
        expect(r.choices).toHaveLength(3);
        expect(r.choices.some((c) => c.kind === 'relic')).toBe(true);
        expect(new Set(r.choices.map((c) => `${c.kind}:${c.refId}`)).size).toBe(3);
        for (const c of r.choices)
            expect(['relic', 'die', 'rune', 'grimoire']).toContain(c.kind);
        expect(r.scrollChoices).toEqual([]);
        expect(r.scrollDone).toBe(true);
        expect(r.choiceDone).toBe(false);
        expect(run.stats.combatsWon).toBe(1);
    });
    it('intérêts plafonnés à 5', () => {
        const run = newRun(meta, 22);
        run.gold = 200;
        winFight(run, 'combat');
        expect(run.reward.interest).toBe(5);
    });
    it('onCombatWon : or bonus et soin', () => {
        const run = newRun(meta, 23);
        run.relics.push({ uid: 'b', defId: 'bourse', counter: 0 }, { uid: 'l', defId: 'linceul', counter: 0 });
        run.hp = 30;
        winFight(run, 'combat');
        expect(run.hp).toBe(34);
        const def = ENEMIES[run.map.nodes.find((n) => n.id === run.currentNodeId).enemyId];
        expect(run.reward.gold).toBeGreaterThanOrEqual(def.gold[0] + 4);
    });
    it('les choix de relique excluent les reliques possédées', () => {
        for (let seed = 1; seed <= 30; seed++) {
            const run = newRun(meta, seed);
            run.relics = run.pool.relics.slice(0, 5).map((defId, i) => ({ uid: `o${i}`, defId, counter: 0 }));
            winFight(run, 'combat');
            const owned = new Set(run.relics.map((r) => r.defId));
            for (const c of run.reward.choices)
                if (c.kind === 'relic')
                    expect(owned.has(c.refId)).toBe(false);
        }
    });
    it('dés vitrail : environ 1 bris sur 6, remplacés par un Dé d’os', () => {
        let broken = 0;
        let trials = 0;
        for (let seed = 1; seed <= 80; seed++) {
            const run = newRun(meta, seed);
            run.dice = run.dice.map((d, i) => ({ ...d, uid: `v${i}`, defId: 'vitrail', trait: 'vitrail' }));
            goTo(run, findNode(run, 'combat'));
            run.combat.vitrailUsed = [0, 1, 2, 3, 4, 5, 0];
            run.combat.phase = 'won';
            finishCombat(run, meta);
            const os = run.dice.filter((d) => d.defId === 'os');
            expect(run.reward.broken).toHaveLength(os.length);
            for (const d of os)
                expect(d.trait).toBeUndefined();
            broken += os.length;
            trials += 6;
        }
        expect(broken / trials).toBeGreaterThan(0.09);
        expect(broken / trials).toBeLessThan(0.26);
    });
    it('un dé vitrail qui n’a pas marqué ne se brise jamais', () => {
        for (let seed = 1; seed <= 20; seed++) {
            const run = newRun(meta, seed);
            run.dice = run.dice.map((d, i) => ({ ...d, uid: `v${i}`, defId: 'vitrail', trait: 'vitrail' }));
            winFight(run, 'combat');
            expect(run.reward.broken).toEqual([]);
        }
    });
    it('ne fait rien si le combat n’est pas terminé', () => {
        const run = newRun(meta, 24);
        goTo(run, findNode(run, 'combat'));
        finishCombat(run, meta);
        expect(run.phase).toBe('combat');
        expect(run.reward).toBeNull();
    });
});
describe('choix de récompense', () => {
    function rewardRun(seed = 30) {
        const run = newRun(meta, seed);
        winFight(run, 'combat');
        return run;
    }
    const dieOffer = () => ({ kind: 'die', refId: 'braise', price: 0, sold: false });
    it('relique : ajoutée, choix clos', () => {
        const run = rewardRun();
        const i = run.reward.choices.findIndex((c) => c.kind === 'relic');
        expect(pickReward(run, i)).toBe(true);
        expect(run.relics.map((r) => r.defId)).toContain(run.reward.choices[i].refId);
        expect(run.reward.choiceDone).toBe(true);
        expect(pickReward(run, (i + 1) % 3)).toBe(false);
    });
    it('relique avec emplacements pleins : refusée', () => {
        const run = rewardRun();
        run.relics = Array.from({ length: run.relicSlots }, (_, k) => ({ uid: `f${k}`, defId: 'chope', counter: 0 }));
        const i = run.reward.choices.findIndex((c) => c.kind === 'relic');
        expect(pickReward(run, i)).toBe(false);
        expect(run.reward.choiceDone).toBe(false);
    });
    it('dé : en attente, annulation, puis remplacement du slot choisi', () => {
        const run = rewardRun();
        run.reward.choices[1] = dieOffer();
        expect(pickReward(run, 1)).toBe(true);
        expect(run.reward.pendingDie?.refId).toBe('braise');
        expect(run.reward.choiceDone).toBe(false);
        // Pas d'autre choix tant qu'un dé est en attente.
        expect(pickReward(run, 0)).toBe(false);
        chooseDieReplacement(run, null);
        expect(run.reward.pendingDie).toBeUndefined();
        expect(run.dice.every((d) => d.defId === 'os')).toBe(true);
        expect(pickReward(run, 1)).toBe(true);
        chooseDieReplacement(run, 99);
        expect(run.reward.pendingDie).toBeDefined();
        chooseDieReplacement(run, 4);
        expect(run.dice[4].defId).toBe('braise');
        expect(run.dice[4].trait).toBe('ardent');
        expect(run.reward.pendingDie).toBeUndefined();
        expect(run.reward.choiceDone).toBe(true);
        expect(run.reward.choices[1].sold).toBe(true);
    });
    it('passer la récompense puis revenir à la carte', () => {
        const run = rewardRun();
        skipReward(run);
        expect(run.reward.choiceDone).toBe(true);
        leaveReward(run);
        expect(run.phase).toBe('map');
        expect(run.reward).toBeNull();
    });
});
describe('finishCombat : élite et boss', () => {
    it('élite : choix + parchemins, cendres, stats', () => {
        const run = runWith('elite');
        const node = findNode(run, 'elite');
        winFight(run, 'elite');
        const r = run.reward;
        expect(r.choices).toHaveLength(3);
        expect(r.scrollChoices.sort()).toEqual(['brutalite', 'survie', 'tactique']);
        expect(r.scrollDone).toBe(false);
        expect(run.cendres).toBe(ENEMIES[node.enemyId].cendres);
        expect(run.cendres).toBeGreaterThan(0);
        expect(run.stats.elitesWon).toBe(1);
        const maxHp = run.maxHp;
        const hp = (run.hp = 20);
        pickScroll(run, 'survie');
        expect(run.scrolls.survie).toBe(1);
        expect(run.maxHp).toBe(maxHp + SURVIE_HP);
        expect(run.hp).toBe(hp + SURVIE_HP);
        pickScroll(run, 'brutalite');
        expect(run.scrolls.brutalite).toBe(0);
    });
    it('boss (non final) : 3 reliques, soin complet, parchemins, puis le Passeur', () => {
        const run = newRun(meta, 40);
        run.hp = 5;
        winFight(run, 'boss');
        const r = run.reward;
        expect(run.hp).toBe(run.maxHp);
        expect(r.choices).toHaveLength(3);
        expect(r.choices.every((c) => c.kind === 'relic')).toBe(true);
        expect(new Set(r.choices.map((c) => c.refId)).size).toBe(3);
        expect(r.scrollChoices).toHaveLength(3);
        expect(run.cendres).toBe(ENEMIES[BIOMES.catacombes.enemies.boss].cendres);
        expect(run.stats.bossesWon).toBe(1);
        leaveReward(run);
        expect(run.phase).toBe('passeur');
    });
    it('boss : complété par des pages si le pool de reliques est épuisé', () => {
        const run = newRun(meta, 41);
        run.pool.relics = ['chope'];
        winFight(run, 'boss');
        const kinds = run.reward.choices.map((c) => c.kind);
        expect(kinds).toEqual(['relic', 'grimoire', 'grimoire']);
        expect(run.reward.choices[1].refId).not.toBe(run.reward.choices[2].refId);
    });
    it('boss du tier 3 : récompense puis le Passeur, qui mène au Puits', () => {
        const run = newRun(meta, 50);
        moveTo(run, ['catacombes', 'egouts', 'clocher']);
        winFight(run, 'boss');
        expect(run.phase).toBe('reward');
        expect(meta.wins).toBe(0);
        leaveReward(run);
        expect(run.phase).toBe('passeur');
        chooseNextBiome(run, 'puits');
        expect(run.phase).toBe('map');
        expect(run.map.biome).toBe('puits');
        expect(run.map.rows).toBe(FINAL_MAP_ROWS);
        expect(run.biomeIndex).toBe(3);
    });
    it('boss du Puits (tier 4) : victoire, cendres déposées d’office, méta enregistrée', () => {
        const run = newRun(meta, 50);
        moveTo(run, ['catacombes', 'egouts', 'clocher', 'puits']);
        run.cendres = 17;
        run.stats.bestHit = 4321;
        meta.cendresBank = 5;
        winFight(run, 'boss');
        const bossCendres = ENEMIES[BIOMES.puits.enemies.boss].cendres;
        expect(run.phase).toBe('victory');
        expect(run.reward).toBeNull();
        expect(run.cendres).toBe(0);
        expect(meta.cendresBank).toBe(5 + 17 + bossCendres);
        expect(run.stats.cendresAtEnd).toBe(17 + bossCendres);
        expect(meta.wins).toBe(1);
        expect(meta.runs).toBe(1);
        expect(meta.bestDepth).toBe(4);
        expect(meta.bestHit).toBe(4321);
        expect(meta.cercleMax).toBe(1);
        expect(meta.heritageWins).toEqual({ fossoyeur: 1 });
        expect(meta.seen.enemies).toContain(BIOMES.puits.enemies.boss);
    });
});
describe('défaite', () => {
    it('cendres portées perdues, banque intacte, méta enregistrée', () => {
        const run = newRun(meta, 60);
        run.cendres = 25;
        meta.cendresBank = 10;
        goTo(run, findNode(run, 'combat'));
        run.combat.phase = 'lost';
        run.combat.totalDamage = 300;
        finishCombat(run, meta);
        expect(run.phase).toBe('defeat');
        expect(run.cendres).toBe(0);
        expect(run.combat).toBeNull();
        expect(meta.cendresBank).toBe(10);
        expect(run.stats.cendresAtEnd).toBe(25);
        expect(meta.runs).toBe(1);
        expect(meta.wins).toBe(0);
        expect(meta.bestDepth).toBe(0);
        // Le moteur ajoute les dégâts à chaque encaissement : finishCombat ne doit pas les recompter.
        expect(run.stats.totalDamage).toBe(0);
        expect(useFiole(run)).toBe(false);
    });
});
// ───────────── Passeur ─────────────
describe('Passeur', () => {
    function atPasseur() {
        const run = newRun(meta, 70);
        winFight(run, 'boss');
        leaveReward(run);
        expect(run.phase).toBe('passeur');
        return run;
    }
    it('dépôt des cendres dans la banque', () => {
        const run = atPasseur();
        const carried = run.cendres;
        expect(carried).toBeGreaterThan(0);
        meta.cendresBank = 3;
        depositCendres(run, meta);
        expect(meta.cendresBank).toBe(3 + carried);
        expect(run.cendres).toBe(0);
        expect(run.stats.cendresDeposited).toBe(carried);
        depositCendres(run, meta);
        expect(meta.cendresBank).toBe(3 + carried);
        expect(run.stats.cendresDeposited).toBe(carried);
    });
    it('refuse un biome hors des choix proposés', () => {
        const run = atPasseur();
        chooseNextBiome(run, 'clocher');
        expect(run.phase).toBe('passeur');
        expect(run.biomeIndex).toBe(0);
    });
    it('biome suivant : nouvelle carte, fioles rechargées, retour carte', () => {
        const run = atPasseur();
        run.fioles.charges = 0;
        chooseNextBiome(run, 'scriptorium');
        expect(run.phase).toBe('map');
        expect(run.biomeIndex).toBe(1);
        expect(run.biomePath).toEqual(['catacombes', 'scriptorium']);
        expect(run.map.biome).toBe('scriptorium');
        expect(run.currentNodeId).toBeNull();
        expect(run.fioles.charges).toBe(run.fioles.max);
        const boss = run.map.nodes.find((n) => n.kind === 'boss');
        expect(boss.enemyId).toBe(BIOMES.scriptorium.enemies.boss);
    });
    it('défaite au biome 2 : bestDepth = 1', () => {
        const run = atPasseur();
        chooseNextBiome(run, 'egouts');
        goTo(run, findNode(run, 'combat'));
        run.combat.phase = 'lost';
        finishCombat(run, meta);
        expect(meta.bestDepth).toBe(1);
    });
});
// ───────────── Fioles, affichage ─────────────
describe('useFiole', () => {
    it('soigne 40 % des PV max, borné au max, consomme une charge', () => {
        const run = newRun(meta, 80);
        run.hp = 10;
        expect(fioleHeal(run)).toBe(24);
        expect(useFiole(run)).toBe(true);
        expect(run.hp).toBe(34);
        expect(run.fioles.charges).toBe(1);
        run.hp = 55;
        expect(useFiole(run)).toBe(true);
        expect(run.hp).toBe(60);
        expect(run.fioles.charges).toBe(0);
        run.hp = 10;
        expect(useFiole(run)).toBe(false);
        expect(run.hp).toBe(10);
    });
    it('refusée à PV pleins', () => {
        const run = newRun(meta, 81);
        expect(useFiole(run)).toBe(false);
        expect(run.fioles.charges).toBe(2);
    });
    it('utilisable en combat', () => {
        const run = newRun(meta, 82);
        goTo(run, findNode(run, 'combat'));
        run.hp = 20;
        expect(useFiole(run)).toBe(true);
        expect(run.hp).toBe(44);
    });
});
describe('offerInfo', () => {
    it('résout chaque type d’offre en nom et description', () => {
        const offers = [
            { kind: 'relic', refId: 'chope', price: 5, sold: false },
            { kind: 'die', refId: 'plombe', price: 5, sold: false },
            { kind: 'rune', refId: 'rune_fer', price: 4, sold: false },
            { kind: 'grimoire', refId: 'triple', price: 6, sold: false },
            { kind: 'scroll', refId: 'tactique', price: 0, sold: false },
            { kind: 'fiole', refId: 'fiole', price: 8, sold: false },
        ];
        for (const o of offers) {
            const info = offerInfo(o);
            expect(info.name.length, o.kind).toBeGreaterThan(0);
            expect(info.desc.length, o.kind).toBeGreaterThan(0);
            expect(['common', 'uncommon', 'rare']).toContain(info.rarity);
        }
        expect(offerInfo(offers[3]).desc).toContain('+100 points');
    });
});
// ───────────── v2 : le Puits (tier 4) ─────────────
describe('generateMap : le Puits', () => {
    it('4 rangées : combats et une élite, sanctuaire + boutique, élites, boss final', () => {
        const def = BIOMES.puits;
        expect(def.tier).toBe(4);
        for (let seed = 1; seed <= 120; seed++) {
            const run = newRun(meta, seed);
            const map = generateMap(run, 'puits');
            run.map = map;
            const ctx = `puits graine ${seed}`;
            expect(map.rows, ctx).toBe(FINAL_MAP_ROWS);
            const rows = rowsOf(run);
            expect(rows, ctx).toHaveLength(4);
            expect(rows[0].length, ctx).toBeGreaterThanOrEqual(2);
            expect(rows[0].filter((n) => n.kind === 'elite'), ctx).toHaveLength(1);
            expect(rows[0].every((n) => n.kind === 'combat' || n.kind === 'elite'), ctx).toBe(true);
            expect(rows[1].map((n) => n.kind).sort(), ctx).toEqual(['sanctuary', 'shop']);
            expect(rows[2].length, ctx).toBe(2);
            expect(rows[2].every((n) => n.kind === 'elite'), ctx).toBe(true);
            expect(rows[3], ctx).toHaveLength(1);
            expect(rows[3][0].kind).toBe('boss');
            expect(rows[3][0].col).toBe(1);
            expect(rows[3][0].enemyId).toBe(def.enemies.boss);
            const byId = new Map(map.nodes.map((n) => [n.id, n]));
            for (const n of map.nodes) {
                if (n.kind === 'elite') {
                    expect(AFFIXES[n.affix], ctx).toBeDefined();
                    const pool = def.enemies.elite.length > 0 ? def.enemies.elite : def.enemies.normal;
                    expect(pool, ctx).toContain(n.enemyId);
                }
                if (n.kind === 'combat')
                    expect(def.enemies.normal, ctx).toContain(n.enemyId);
                if (n.row < 3)
                    expect(n.next.length, ctx).toBeGreaterThanOrEqual(1);
                for (const id of n.next) {
                    const t = byId.get(id);
                    expect(t.row, ctx).toBe(n.row + 1);
                    expect(Math.abs(t.col - n.col), ctx).toBeLessThanOrEqual(1);
                }
                if (n.row > 0)
                    expect(map.nodes.some((m) => m.next.includes(n.id)), `${ctx} ${n.id} sans entrée`).toBe(true);
            }
        }
    });
    it('le boss du Puits est la fin : pas de Passeur après lui', () => {
        const run = newRun(meta, 7);
        moveTo(run, ['catacombes', 'scriptorium', 'cathedrale', 'puits']);
        winFight(run, 'boss');
        expect(run.phase).toBe('victory');
        leaveReward(run);
        expect(run.phase).toBe('victory');
    });
});
describe('generateMap : salles v2 et élites', () => {
    it('coffre maudit, sanctuaire et tripot apparaissent sur une partie des cartes', () => {
        const counts = { cursed: 0, sanctuary: 0, gamble: 0 };
        const N = 200;
        for (let seed = 1; seed <= N; seed++) {
            const run = newRun(meta, seed);
            for (const k of SPECIALS)
                if (run.map.nodes.some((n) => n.kind === k))
                    counts[k] += 1;
        }
        for (const k of SPECIALS) {
            expect(counts[k], k).toBeGreaterThan(N * 0.1);
            expect(counts[k], k).toBeLessThan(N * 0.95);
        }
    });
    it('mods.extraElites ajoute des élites en rangées 2–4', () => {
        for (let seed = 1; seed <= 60; seed++) {
            const run = newRun(meta, seed);
            run.mods.extraElites = 2;
            const map = generateMap(run, 'egouts');
            const elites = map.nodes.filter((n) => n.kind === 'elite');
            expect(elites.length, `graine ${seed}`).toBeGreaterThanOrEqual(2);
            expect(elites.every((n) => n.row >= 2 && n.row <= 4)).toBe(true);
            expect(elites.every((n) => AFFIXES[n.affix] !== undefined)).toBe(true);
            // La boutique garantie n'est jamais sacrifiée.
            expect(map.nodes.some((n) => n.kind === 'shop' && n.row >= 2 && n.row <= 4)).toBe(true);
        }
    });
    it('extraElites : une élite de plus en moyenne (cercle de test)', () => {
        // Aucun cercle livré n'utilise extraElites (mesuré comme un bonus, docs/BALANCE.md) : on en injecte un le temps du test.
        const saved = CERCLES[1];
        CERCLES[1] = { level: 1, name: 'Test', desc: 'Test', mods: { extraElites: 1, cendresMult: 1.15 } };
        try {
            const base = defaultMeta();
            const hard = defaultMeta();
            hard.cercleMax = 1;
            let a = 0;
            let b = 0;
            for (let seed = 1; seed <= 100; seed++) {
                a += newRun(base, seed).map.nodes.filter((n) => n.kind === 'elite').length;
                const run = newRun(hard, { seed, cercle: 1 });
                expect(run.mods.extraElites).toBe(1);
                expect(run.map.nodes.filter((n) => n.kind === 'elite').length).toBeGreaterThanOrEqual(1);
                b += run.map.nodes.filter((n) => n.kind === 'elite').length;
            }
            expect(b / 100 - a / 100).toBeGreaterThan(0.6);
        }
        finally {
            CERCLES[1] = saved;
        }
    });
    it('l’affixe du nœud d’élite passe au combat', () => {
        const run = runWith('elite');
        const node = findNode(run, 'elite');
        goTo(run, node);
        expect(run.combat.enemy.affix).toBe(node.affix);
    });
});
// ───────────── v2 : newRun (héritage, cercle, biome d'entrée) ─────────────
describe('newRun v2', () => {
    it('valeurs v2 par défaut : fossoyeur, cercle 0, mods neutres, codex des dés de départ', () => {
        const run = newRun(meta, 5);
        expect(run.heritage).toBe('fossoyeur');
        expect(run.cercle).toBe(0);
        expect(run.mods).toEqual(computeMods('fossoyeur', 0));
        expect(run.runCurses).toEqual([]);
        expect(run.cursed).toBeNull();
        expect(run.sanctuary).toBeNull();
        expect(run.gamble).toBeNull();
        expect(run.seen).toEqual({ relics: [], dice: ['os'], enemies: [] });
        // Graine en nombre ou en options : même run.
        expect(newRun(meta, { seed: 5 })).toEqual(run);
    });
    it('héritage jouable d’office : dés, reliques, runes, écarts de PV / or / fioles', () => {
        const h = HERITAGES.apothicaire;
        expect(h.unlockedByDefault).toBe(true);
        const run = newRun(meta, { seed: 9, heritage: 'apothicaire' });
        expect(run.heritage).toBe('apothicaire');
        expect(run.dice.map((d) => d.defId)).toEqual(h.dice);
        for (const d of run.dice)
            expect(d.faces).toEqual(DICE[d.defId].faces);
        expect(run.relics.map((r) => r.defId)).toEqual(h.relics);
        expect(run.runes).toEqual(h.runes);
        expect(run.maxHp).toBe(60 + h.hpDelta);
        expect(run.hp).toBe(run.maxHp);
        expect(run.gold).toBe(8 + h.goldDelta);
        expect(run.fioles.max).toBe(2 + h.fiolesDelta);
        expect(run.mods).toEqual(computeMods('apothicaire', 0));
        expect(run.seen.dice.sort()).toEqual([...new Set(h.dice)].sort());
        expect(run.seen.relics).toEqual(h.relics);
    });
    it('héritage verrouillé ou inconnu : repli sur l’héritage par défaut', () => {
        expect(HERITAGES.parieur.unlockedByDefault).toBe(false);
        expect(newRun(meta, { seed: 1, heritage: 'parieur' }).heritage).toBe('fossoyeur');
        expect(newRun(meta, { seed: 1, heritage: 'nexiste_pas' }).heritage).toBe('fossoyeur');
        meta.unlocked = ['her_parieur'];
        const run = newRun(meta, { seed: 1, heritage: 'parieur' });
        expect(run.heritage).toBe('parieur');
        expect(run.mods.bustDamage).toBe(HERITAGES.parieur.mods.bustDamage);
        expect(run.dice.map((d) => d.defId)).toEqual(HERITAGES.parieur.dice);
    });
    it('les bonus de départ s’appliquent après l’héritage', () => {
        meta.unlocked = ['her_usurier', 'bourse_depart', 'her_flagellant', 'vigueur'];
        const gold = UNLOCKS.bourse_depart.grants.kind === 'startBonus' ? UNLOCKS.bourse_depart.grants.amount : 0;
        const hp = UNLOCKS.vigueur.grants.kind === 'startBonus' ? UNLOCKS.vigueur.grants.amount : 0;
        const u = newRun(meta, { seed: 2, heritage: 'usurier' });
        expect(u.gold).toBe(8 + HERITAGES.usurier.goldDelta + gold);
        expect(u.maxHp).toBe(60 + HERITAGES.usurier.hpDelta + hp);
        expect(u.mods.interestCap).toBe(HERITAGES.usurier.mods.interestCap);
        const f = newRun(meta, { seed: 2, heritage: 'flagellant' });
        expect(f.maxHp).toBe(60 + HERITAGES.flagellant.hpDelta + hp);
        expect(f.hp).toBe(f.maxHp);
        expect(f.mods.healOnBank).toBe(HERITAGES.flagellant.mods.healOnBank);
    });
    it('cercle borné à [0, meta.cercleMax], mods cumulés', () => {
        expect(newRun(meta, { seed: 1, cercle: 3 }).cercle).toBe(0);
        meta.cercleMax = 2;
        expect(newRun(meta, { seed: 1, cercle: 5 }).cercle).toBe(2);
        expect(newRun(meta, { seed: 1, cercle: -4 }).cercle).toBe(0);
        expect(newRun(meta, { seed: 1, cercle: Number.NaN }).cercle).toBe(0);
        const run = newRun(meta, { seed: 1, cercle: 2 });
        expect(run.mods).toEqual(computeMods('fossoyeur', 2));
        expect(run.mods.enemyHpMult).toBeGreaterThan(1);
        meta.cercleMax = 8;
        expect(newRun(meta, { seed: 1, cercle: 8 }).mods).toEqual(computeMods('fossoyeur', 8));
    });
    it('cercle 8 : une fiole de moins au départ ; le plafond d’intérêts de l’héritage reste intact', () => {
        meta.cercleMax = 8;
        expect(newRun(meta, { seed: 1, cercle: 7 }).fioles).toEqual({ charges: 2, max: 2 });
        expect(newRun(meta, { seed: 1, cercle: 8 }).fioles).toEqual({ charges: 1, max: 1 });
        expect(computeMods('usurier', 8).interestCap).toBe(HERITAGES.usurier.mods.interestCap);
    });
    it('biome d’entrée : seulement s’il est débloqué', () => {
        const locked = newRun(meta, { seed: 4, startBiome: 'carrieres' });
        expect(locked.map.biome).toBe('catacombes');
        expect(locked.biomePath).toEqual(['catacombes']);
        meta.unlocked = ['carrieres'];
        const run = newRun(meta, { seed: 4, startBiome: 'carrieres' });
        expect(run.map.biome).toBe('carrieres');
        expect(run.biomePath).toEqual(['carrieres']);
        expect(run.map.rows).toBe(MAP_ROWS);
        // Un biome qui n'est pas d'entrée est refusé, même s'il existe.
        expect(newRun(meta, { seed: 4, startBiome: 'clocher' }).map.biome).toBe('catacombes');
    });
});
// ───────────── v2 : coffre maudit ─────────────
describe('coffre maudit', () => {
    function openCursed(seed = 1) {
        const run = runWith('cursed', seed);
        goTo(run, findNode(run, 'cursed'));
        expect(run.phase).toBe('cursed');
        return run;
    }
    it('révèle une relique et une malédiction de run', () => {
        const run = openCursed();
        const c = run.cursed;
        expect(c.taken).toBeNull();
        expect(c.offer.kind).toBe('relic');
        expect(run.pool.relics).toContain(c.offer.refId);
        expect(RUN_CURSES[c.curseId]).toBeDefined();
    });
    it('prendre : relique, malédiction active pour N combats, codex', () => {
        const run = openCursed();
        const { offer, curseId } = run.cursed;
        expect(resolveCursed(run, true)).toBe(true);
        expect(run.relics.map((r) => r.defId)).toContain(offer.refId);
        expect(run.runCurses).toEqual([{ defId: curseId, combatsLeft: RUN_CURSES[curseId].combats }]);
        expect(run.cursed.taken).toBe(true);
        expect(run.seen.relics).toContain(offer.refId);
        // Une seule décision.
        expect(resolveCursed(run, true)).toBe(false);
        expect(run.relics).toHaveLength(1);
        leaveNode(run);
        expect(run.phase).toBe('map');
        expect(run.cursed).toBeNull();
    });
    it('refuser : rien ne change', () => {
        const run = openCursed();
        expect(resolveCursed(run, false)).toBe(true);
        expect(run.cursed.taken).toBe(false);
        expect(run.relics).toEqual([]);
        expect(run.runCurses).toEqual([]);
        expect(resolveCursed(run, true)).toBe(false);
    });
    it('reliques pleines : prise refusée, sans malédiction', () => {
        const run = openCursed();
        run.relics = Array.from({ length: run.relicSlots }, (_, k) => ({ uid: `f${k}`, defId: 'chope', counter: 0 }));
        expect(resolveCursed(run, true)).toBe(false);
        expect(run.runCurses).toEqual([]);
        expect(run.cursed.taken).toBeNull();
    });
    it('les reliques rares sont favorisées', () => {
        const run = openCursed(2);
        const node = run.map.nodes.find((n) => n.id === run.currentNodeId);
        let rare = 0;
        const N = 300;
        for (let k = 0; k < N; k++) {
            leaveNode(run);
            goTo(run, node);
            if (RELICS[run.cursed.offer.refId]?.rarity === 'rare')
                rare += 1;
        }
        expect(rare / N).toBeGreaterThan(0.45);
    });
});
// ───────────── v2 : sanctuaire ─────────────
describe('sanctuaire', () => {
    function openSanctuary() {
        const run = runWith('sanctuary');
        goTo(run, findNode(run, 'sanctuary'));
        expect(run.phase).toBe('sanctuary');
        expect(run.sanctuary).toEqual({ used: null, result: null });
        return run;
    }
    it('soin : 30 % des PV max, une seule fois', () => {
        const run = openSanctuary();
        run.hp = 10;
        expect(sanctuaryChoose(run, 'heal')).toBe(true);
        expect(run.hp).toBe(10 + Math.ceil(run.maxHp * 0.3));
        expect(run.sanctuary.used).toBe('heal');
        expect(run.sanctuary.result).toContain('PV');
        expect(sanctuaryChoose(run, 'fiole')).toBe(false);
        expect(run.fioles.max).toBe(2);
    });
    it('purification : refusée sans malédiction, sinon toutes levées', () => {
        const run = openSanctuary();
        expect(sanctuaryChoose(run, 'purge')).toBe(false);
        expect(run.sanctuary.used).toBeNull();
        run.runCurses = [
            { defId: curseOfKind('halfGold'), combatsLeft: 3 },
            { defId: curseOfKind('noFiole'), combatsLeft: 1 },
        ];
        expect(sanctuaryChoose(run, 'purge')).toBe(true);
        expect(run.runCurses).toEqual([]);
    });
    it('fiole : +1 max et +1 charge', () => {
        const run = openSanctuary();
        run.fioles = { charges: 1, max: 2 };
        expect(sanctuaryChoose(run, 'fiole')).toBe(true);
        expect(run.fioles).toEqual({ charges: 2, max: 3 });
        leaveNode(run);
        expect(run.phase).toBe('map');
        expect(run.sanctuary).toBeNull();
    });
});
// ───────────── v2 : tripot ─────────────
describe('tripot', () => {
    function openGamble(gold = 40) {
        const run = runWith('gamble');
        run.gold = gold;
        goTo(run, findNode(run, 'gamble'));
        expect(run.phase).toBe('gamble');
        return run;
    }
    it('mises selon l’or détenu, cible selon le tier', () => {
        expect(gambleStakes(40)).toEqual([10, 20, 40]);
        expect(gambleStakes(2)).toEqual([1, 2]);
        expect(gambleStakes(0)).toEqual([1]);
        expect(gambleStakes(7)).toEqual([2, 4, 7]);
        const run = openGamble(40);
        expect(run.gamble).toEqual({ stakes: [10, 20, 40], target: GAMBLE_TARGETS[1], result: null, lastStake: 0 });
    });
    it('partie gagnée : 2 × la mise, retour au tripot, aucune stat de combat', () => {
        const run = openGamble(40);
        run.runCurses = [{ defId: curseOfKind('halfGold'), combatsLeft: 2 }];
        expect(startGamble(run, 1)).toBe(true);
        expect(run.gold).toBe(20);
        expect(run.phase).toBe('combat');
        expect(run.combat.wager).toEqual({ stake: 20, target: GAMBLE_TARGETS[1] });
        run.combat.phase = 'won';
        finishCombat(run, meta);
        expect(run.gold).toBe(20 + 40);
        expect(run.phase).toBe('gamble');
        expect(run.combat).toBeNull();
        expect(run.reward).toBeNull();
        expect(run.gamble.result).toBe('won');
        expect(run.gamble.lastStake).toBe(20);
        expect(run.stats.combatsWon).toBe(0);
        expect(run.runCurses[0].combatsLeft).toBe(2);
        // Une seule partie par tripot.
        expect(startGamble(run, 0)).toBe(false);
        leaveNode(run);
        expect(run.phase).toBe('map');
        expect(run.gamble).toBeNull();
    });
    it('partie perdue : mise perdue, jamais de défaite', () => {
        const run = openGamble(40);
        expect(startGamble(run, 2)).toBe(true);
        expect(run.gold).toBe(0);
        run.combat.phase = 'wagerLost';
        finishCombat(run, meta);
        expect(run.phase).toBe('gamble');
        expect(run.gamble.result).toBe('lost');
        expect(run.gold).toBe(0);
        expect(meta.runs).toBe(0);
        const other = openGamble(40);
        startGamble(other, 0);
        other.hp = 0;
        other.combat.phase = 'lost';
        finishCombat(other, meta);
        expect(other.phase).toBe('gamble');
        expect(other.hp).toBe(1);
        expect(other.gamble.result).toBe('lost');
        expect(meta.runs).toBe(0);
    });
    it('mise invalide ou trop chère : refusée', () => {
        const run = openGamble(0);
        expect(run.gamble.stakes).toEqual([1]);
        expect(startGamble(run, 0)).toBe(false);
        expect(startGamble(run, 5)).toBe(false);
        expect(run.phase).toBe('gamble');
        expect(run.combat).toBeNull();
    });
});
// ───────────── v2 : forge à traits ─────────────
describe('forge : incrustation de traits', () => {
    function openForge() {
        const run = runWith('forge');
        goTo(run, findNode(run, 'forge'));
        expect(run.phase).toBe('forge');
        return run;
    }
    it('3 traits distincts du registre', () => {
        const run = openForge();
        const offers = run.forge.traitOffers;
        expect(offers).toHaveLength(3);
        expect(new Set(offers).size).toBe(3);
        for (const t of offers)
            expect(TRAITS[t]).toBeDefined();
        expect(run.forge.uses).toBe(0);
    });
    it('prix : base du trait, +3 par usage de la forge', () => {
        const run = openForge();
        const t = run.forge.traitOffers[0];
        expect(forgeTraitPrice(run, t)).toBe(TRAITS[t].forgePrice);
        run.forge.uses = 2;
        expect(forgeTraitPrice(run, t)).toBe(TRAITS[t].forgePrice + 2 * FORGE_TRAIT_STEP);
    });
    it('incruste un trait proposé, remplace l’ancien, refuse sinon', () => {
        const run = openForge();
        const [t, u] = run.forge.traitOffers;
        const notOffered = Object.keys(TRAITS).find((x) => !run.forge.traitOffers.includes(x));
        run.gold = 0;
        expect(forgeApplyTrait(run, 0, t)).toBe(false);
        run.gold = 200;
        expect(forgeApplyTrait(run, 0, notOffered)).toBe(false);
        expect(forgeApplyTrait(run, 9, t)).toBe(false);
        const price = forgeTraitPrice(run, t);
        expect(forgeApplyTrait(run, 0, t)).toBe(true);
        expect(run.dice[0].trait).toBe(t);
        expect(run.gold).toBe(200 - price);
        expect(run.forge.uses).toBe(1);
        // Même trait : refusé. Autre trait : remplace.
        expect(forgeApplyTrait(run, 0, t)).toBe(false);
        expect(forgeApplyTrait(run, 0, u)).toBe(true);
        expect(run.dice[0].trait).toBe(u);
        expect(run.forge.uses).toBe(2);
    });
    it('FORGE_USES gravures par visite, faces et traits confondus', () => {
        const run = openForge();
        const [t, u] = run.forge.traitOffers;
        run.gold = 500;
        expect(forgeUsesLeft(run)).toBe(FORGE_USES);
        expect(forgeSetFace(run, 0, 1, 1)).toBe(true);
        expect(forgeUsesLeft(run)).toBe(FORGE_USES - 1);
        expect(forgeApplyTrait(run, 0, t)).toBe(true);
        for (let i = 2; i < FORGE_USES; i++)
            expect(forgeSetFace(run, 0, i, 1)).toBe(true);
        expect(forgeUsesLeft(run)).toBe(0);
        const before = JSON.stringify(run);
        expect(forgeSetFace(run, 1, 1, 1)).toBe(false);
        expect(forgeApplyTrait(run, 1, u)).toBe(false);
        expect(JSON.stringify(run)).toBe(before);
    });
    it('descente ouverte dans une forge d’avant la limite : plus de gravure, et la sortie marche', () => {
        const run = openForge();
        run.gold = 500;
        run.forge.uses = 5;
        const old = JSON.parse(JSON.stringify(run));
        expect(forgeUsesLeft(old) <= 0).toBe(true);
        expect(forgeSetFace(old, 0, 1, 1)).toBe(false);
        leaveNode(old);
        expect(old.phase).toBe('map');
    });
    it('remise de forge (mods.forgeDiscount) sur la retaille et l’incrustation', () => {
        const run = openForge();
        const t = run.forge.traitOffers[0];
        run.mods.forgeDiscount = 0.3;
        expect(forgePrice(run)).toBe(Math.round(5 * 0.7));
        expect(forgeTraitPrice(run, t)).toBe(Math.max(1, Math.round(TRAITS[t].forgePrice * 0.7)));
    });
});
// ───────────── v2 : économie modifiée ─────────────
describe('économie v2', () => {
    function openShopWith(patch) {
        const run = runWith('shop');
        Object.assign(run.mods, patch);
        goTo(run, findNode(run, 'shop'));
        return run;
    }
    it('prix de boutique × shopPriceMult, runes avec remise', () => {
        const run = openShopWith({ shopPriceMult: 1.2, runeDiscount: 0.5 });
        for (const o of run.shop.offers) {
            if (o.kind === 'relic')
                expect(o.price).toBe(Math.max(1, Math.round(RELICS[o.refId].price * 1.2)));
            if (o.kind === 'die')
                expect(o.price).toBe(Math.max(1, Math.round(DICE[o.refId].price * 1.2)));
            if (o.kind === 'rune')
                expect(o.price).toBe(Math.max(1, Math.round(RUNES[o.refId].price * 1.2 * 0.5)));
        }
    });
    it('intérêts plafonnés à mods.interestCap', () => {
        const rich = newRun(meta, 22);
        rich.gold = 200;
        rich.mods.interestCap = 10;
        winFight(rich, 'combat');
        expect(rich.reward.interest).toBe(10);
        const poor = newRun(meta, 22);
        poor.gold = 200;
        poor.mods.interestCap = 3;
        winFight(poor, 'combat');
        expect(poor.reward.interest).toBe(3);
    });
    it('cendres × mods.cendresMult', () => {
        const run = runWith('elite');
        const node = findNode(run, 'elite');
        run.mods.cendresMult = 2;
        winFight(run, 'elite');
        expect(run.cendres).toBe(Math.round(ENEMIES[node.enemyId].cendres * 2));
        expect(run.reward.cendres).toBe(run.cendres);
    });
    it('malédiction halfGold : or du combat ÷2, puis décompte', () => {
        const plain = newRun(meta, 31);
        plain.gold = 0;
        winFight(plain, 'combat');
        const cursed = newRun(meta, 31);
        cursed.gold = 0;
        cursed.runCurses = [{ defId: curseOfKind('halfGold'), combatsLeft: 2 }];
        winFight(cursed, 'combat');
        expect(cursed.reward.gold).toBe(Math.floor(plain.reward.gold / 2));
        expect(cursed.runCurses).toEqual([{ defId: curseOfKind('halfGold'), combatsLeft: 1 }]);
    });
    it('malédictions de run : retirées à 0 combat restant', () => {
        const run = newRun(meta, 32);
        run.runCurses = [
            { defId: curseOfKind('noFiole'), combatsLeft: 1 },
            { defId: curseOfKind('bustDamage'), combatsLeft: 3 },
        ];
        run.hp = 10;
        expect(useFiole(run)).toBe(false);
        winFight(run, 'combat');
        expect(run.runCurses).toEqual([{ defId: curseOfKind('bustDamage'), combatsLeft: 2 }]);
        leaveReward(run);
        expect(useFiole(run)).toBe(true);
    });
});
// ───────────── v2 : codex de la run ─────────────
describe('codex (run.seen)', () => {
    it('ennemis affrontés, reliques et dés obtenus', () => {
        const run = newRun(meta, 30);
        const node = findNode(run, 'combat');
        winFight(run, 'combat');
        expect(run.seen.enemies).toContain(node.enemyId);
        run.reward.choices[0] = { kind: 'die', refId: 'braise', price: 0, sold: false };
        pickReward(run, 0);
        chooseDieReplacement(run, 3);
        expect(run.seen.dice).toContain('braise');
    });
    it('relique de récompense et dé de boutique', () => {
        const run = newRun(meta, 33);
        winFight(run, 'combat');
        const i = run.reward.choices.findIndex((c) => c.kind === 'relic');
        pickReward(run, i);
        expect(run.seen.relics).toContain(run.reward.choices[i].refId);
        const shopRun = runWith('shop', 3);
        goTo(shopRun, findNode(shopRun, 'shop'));
        const d = shopRun.shop.offers.findIndex((o) => o.kind === 'die');
        shopRun.gold = 100;
        expect(buyOffer(shopRun, d, 0)).toBe(true);
        expect(shopRun.seen.dice).toContain(shopRun.shop.offers[d].refId);
    });
    it('le Passeur fusionne le codex dans la méta', () => {
        const run = newRun(meta, 70);
        winFight(run, 'boss');
        leaveReward(run);
        depositCendres(run, meta);
        expect(meta.seen.enemies).toContain(BIOMES.catacombes.enemies.boss);
        expect(meta.seen.dice).toContain('os');
    });
});

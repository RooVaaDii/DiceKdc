/**
 * Méta-progression : déblocages (coût, prérequis), pool tirable, persistance localStorage
 * (faux stockage installé sur globalThis), JSON corrompu, repli mémoire.
 * v2 : migration v1 → v2, cercleMax, heritageWins, codex, héritages et biomes d'entrée.
 */
import { afterEach, beforeEach, describe, expect, it } from './ossuaire-expect.js';
import { HERITAGES, RELICS, UNLOCKS } from '../js/ossuaire/content/index.js';
import { META_KEY, RUN_KEY, availableHeritages, availableStartBiomes, buyUnlock, canBuyUnlock, defaultMeta, isUnlocked, loadMeta, loadRun, recordRunEnd, recordSeen, resetMemoryStore, saveMeta, saveRun, unlockedPool, } from '../js/ossuaire/core/meta.js';
import { newRun } from '../js/ossuaire/core/run.js';
// ───────────── Faux localStorage ─────────────
class FakeStorage {
    data = new Map();
    writes = 0;
    getItem(k) {
        return this.data.get(k) ?? null;
    }
    setItem(k, v) {
        this.writes += 1;
        this.data.set(k, String(v));
    }
    removeItem(k) {
        this.data.delete(k);
    }
}
const g = globalThis;
let original;
let storage;
function install(value) {
    Object.defineProperty(globalThis, 'localStorage', { value, configurable: true, writable: true });
}
beforeEach(() => {
    original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    storage = new FakeStorage();
    install(storage);
    resetMemoryStore();
});
afterEach(() => {
    if (original)
        Object.defineProperty(globalThis, 'localStorage', original);
    else
        delete g.localStorage;
});
// ───────────── Déblocages ─────────────
describe('déblocages', () => {
    it('achat : cendres débitées, déblocage enregistré et sauvegardé', () => {
        const meta = defaultMeta();
        meta.cendresBank = 30;
        expect(canBuyUnlock(meta, 'bourse_depart')).toBe(true);
        expect(buyUnlock(meta, 'bourse_depart')).toBe(true);
        expect(meta.cendresBank).toBe(30 - UNLOCKS.bourse_depart.cost);
        expect(isUnlocked(meta, 'bourse_depart')).toBe(true);
        expect(loadMeta().unlocked).toEqual(['bourse_depart']);
        expect(loadMeta().cendresBank).toBe(meta.cendresBank);
    });
    it('refus : cendres insuffisantes, déjà acheté, id inconnu', () => {
        const meta = defaultMeta();
        meta.cendresBank = UNLOCKS.vigueur.cost - 1;
        expect(buyUnlock(meta, 'vigueur')).toBe(false);
        expect(meta.cendresBank).toBe(UNLOCKS.vigueur.cost - 1);
        expect(storage.writes).toBe(0);
        meta.cendresBank = 1000;
        expect(buyUnlock(meta, 'vigueur')).toBe(true);
        const after = meta.cendresBank;
        expect(buyUnlock(meta, 'vigueur')).toBe(false);
        expect(meta.cendresBank).toBe(after);
        expect(meta.unlocked.filter((id) => id === 'vigueur')).toHaveLength(1);
        expect(canBuyUnlock(meta, 'nexiste_pas')).toBe(false);
        expect(buyUnlock(meta, 'nexiste_pas')).toBe(false);
    });
    it('prérequis : bloqué tant que le déblocage requis n’est pas acheté', () => {
        const meta = defaultMeta();
        meta.cendresBank = 1000;
        expect(UNLOCKS.fiole_sup.requires).toContain('vigueur');
        expect(canBuyUnlock(meta, 'fiole_sup')).toBe(false);
        expect(buyUnlock(meta, 'fiole_sup')).toBe(false);
        expect(meta.cendresBank).toBe(1000);
        expect(buyUnlock(meta, 'vigueur')).toBe(true);
        expect(canBuyUnlock(meta, 'fiole_sup')).toBe(true);
        expect(buyUnlock(meta, 'fiole_sup')).toBe(true);
        // Chaîne à deux niveaux.
        expect(buyUnlock(meta, 'ceinture')).toBe(true);
    });
    it('tous les déblocages peuvent être achetés dans un ordre qui respecte les prérequis', () => {
        const meta = defaultMeta();
        meta.cendresBank = Object.values(UNLOCKS).reduce((s, u) => s + u.cost, 0);
        let progress = true;
        while (progress) {
            progress = false;
            for (const id of Object.keys(UNLOCKS))
                if (buyUnlock(meta, id))
                    progress = true;
        }
        expect(meta.unlocked.sort()).toEqual(Object.keys(UNLOCKS).sort());
        expect(meta.cendresBank).toBe(0);
    });
});
describe('unlockedPool', () => {
    it('sans déblocage : uniquement le contenu disponible d’office, jamais le Dé d’os', () => {
        const pool = unlockedPool(defaultMeta());
        expect(pool.dice).not.toContain('os');
        expect(pool.dice).not.toContain('bouffon');
        expect(pool.relics).not.toContain('glas');
        expect(pool.runes).not.toContain('rune_revenant');
        expect(pool.runes).toContain('rune_fer');
        expect(pool.relics.sort()).toEqual(Object.values(RELICS).filter((r) => r.unlockedByDefault).map((r) => r.id).sort());
    });
    it('un déblocage ajoute sa déf au pool', () => {
        const meta = defaultMeta();
        meta.unlocked = ['rel_glas', 'de_bouffon', 'rune_revenant', 'nexiste_pas'];
        const pool = unlockedPool(meta);
        expect(pool.relics).toContain('glas');
        expect(pool.dice).toContain('bouffon');
        expect(pool.runes).toContain('rune_revenant');
        expect(new Set(pool.relics).size).toBe(pool.relics.length);
    });
});
// ───────────── Persistance ─────────────
describe('persistance', () => {
    it('sans sauvegarde : valeurs par défaut', () => {
        expect(loadMeta()).toEqual(defaultMeta());
        expect(loadRun()).toBeNull();
    });
    it('aller-retour de la méta via localStorage', () => {
        const meta = { ...defaultMeta(), cendresBank: 42, unlocked: ['vigueur'], runs: 3, wins: 1, bestDepth: 2, bestHit: 9001 };
        saveMeta(meta);
        expect(storage.data.has(META_KEY)).toBe(true);
        expect(loadMeta()).toEqual(meta);
    });
    it('JSON corrompu : retour aux valeurs par défaut, sans lever', () => {
        storage.data.set(META_KEY, '{"cendresBank": 12, "unlo');
        expect(() => loadMeta()).not.toThrow();
        expect(loadMeta()).toEqual(defaultMeta());
        storage.data.set(RUN_KEY, 'pas du json');
        expect(loadRun()).toBeNull();
    });
    it('JSON valide mais mal formé : champs nettoyés', () => {
        storage.data.set(META_KEY, JSON.stringify({ cendresBank: -5, unlocked: ['vigueur', 3, 'vigueur', null], runs: 'beaucoup', wins: 2.7, bestDepth: 99 }));
        const meta = loadMeta();
        expect(meta.version).toBe(2);
        expect(meta.cendresBank).toBe(0);
        expect(meta.unlocked).toEqual(['vigueur']);
        expect(meta.runs).toBe(0);
        expect(meta.wins).toBe(2);
        expect(meta.bestDepth).toBe(4);
        expect(meta.bestHit).toBe(0);
        storage.data.set(META_KEY, JSON.stringify([1, 2, 3]));
        expect(loadMeta()).toEqual(defaultMeta());
        storage.data.set(META_KEY, 'null');
        expect(loadMeta()).toEqual(defaultMeta());
    });
    it('localStorage qui lève : pas d’exception, repli en mémoire', () => {
        install({
            getItem: () => {
                throw new Error('refusé');
            },
            setItem: () => {
                throw new Error('quota');
            },
            removeItem: () => {
                throw new Error('refusé');
            },
        });
        const meta = { ...defaultMeta(), cendresBank: 7 };
        expect(() => saveMeta(meta)).not.toThrow();
        expect(() => loadMeta()).not.toThrow();
        // La copie de secours en mémoire est relue : rien n'est perdu pendant la session.
        expect(loadMeta()).toEqual(meta);
        expect(() => saveRun(null)).not.toThrow();
        // Le stockage revient : une écriture réussie remplace la copie de secours.
        install(storage);
        saveMeta({ ...meta, cendresBank: 9 });
        expect(loadMeta().cendresBank).toBe(9);
        expect(JSON.parse(storage.data.get(META_KEY)).cendresBank).toBe(9);
    });
    it('localStorage absent : repli en mémoire pour la durée du processus', () => {
        install(undefined);
        const meta = { ...defaultMeta(), cendresBank: 11, unlocked: ['bourse_depart'] };
        saveMeta(meta);
        expect(loadMeta()).toEqual(meta);
    });
    it('run sauvegardée : aller-retour, effacement, runs terminées ignorées', () => {
        const run = newRun(defaultMeta(), 5);
        saveRun(run);
        expect(loadRun()).toEqual(run);
        saveRun(null);
        expect(loadRun()).toBeNull();
        saveRun({ ...run, phase: 'defeat' });
        expect(loadRun()).toBeNull();
        storage.data.set(RUN_KEY, JSON.stringify({ phase: 'map' }));
        expect(loadRun()).toBeNull();
    });
    it('recordRunEnd : compteurs, meilleurs scores, run effacée', () => {
        const meta = defaultMeta();
        meta.bestDepth = 2;
        meta.bestHit = 500;
        const run = newRun(meta, 6);
        run.biomeIndex = 1;
        run.stats.bestHit = 800;
        saveRun(run);
        recordRunEnd(meta, run, false);
        expect(meta.runs).toBe(1);
        expect(meta.wins).toBe(0);
        expect(meta.bestDepth).toBe(2);
        expect(meta.bestHit).toBe(800);
        expect(loadRun()).toBeNull();
        expect(loadMeta()).toEqual(meta);
        recordRunEnd(meta, run, true);
        expect(meta.runs).toBe(2);
        expect(meta.wins).toBe(1);
        expect(meta.bestDepth).toBe(4);
    });
});
// ───────────── v2 ─────────────
describe('méta v2 : migration', () => {
    it('défauts v2', () => {
        expect(defaultMeta()).toEqual({
            version: 2,
            cendresBank: 0,
            unlocked: [],
            runs: 0,
            wins: 0,
            bestDepth: 0,
            bestHit: 0,
            cercleMax: 0,
            heritageWins: {},
            seen: { relics: [], dice: [], enemies: [] },
        });
    });
    it('une méta v1 est fusionnée avec les défauts v2, ses champs conservés', () => {
        const v1 = { version: 1, cendresBank: 42, unlocked: ['vigueur', 'rel_glas'], runs: 7, wins: 2, bestDepth: 3, bestHit: 9001 };
        storage.data.set(META_KEY, JSON.stringify(v1));
        const meta = loadMeta();
        expect(meta).toEqual({
            ...v1,
            version: 2,
            cercleMax: 0,
            heritageWins: {},
            seen: { relics: [], dice: [], enemies: [] },
        });
        // Ré-écrite en v2 à la prochaine sauvegarde.
        saveMeta(meta);
        expect(JSON.parse(storage.data.get(META_KEY)).version).toBe(2);
    });
    it('champs v2 mal formés : nettoyés', () => {
        storage.data.set(META_KEY, JSON.stringify({
            version: 2,
            cercleMax: 99,
            heritageWins: { fossoyeur: 2, parieur: 'x', usurier: -1, forgeron: 1.8 },
            seen: { relics: ['chope', 'chope', 4], dice: 'os', enemies: null },
        }));
        const meta = loadMeta();
        expect(meta.cercleMax).toBe(8);
        expect(meta.heritageWins).toEqual({ fossoyeur: 2, forgeron: 1 });
        expect(meta.seen).toEqual({ relics: ['chope'], dice: [], enemies: [] });
        storage.data.set(META_KEY, JSON.stringify({ heritageWins: [1, 2], seen: [] }));
        expect(loadMeta().heritageWins).toEqual({});
        expect(loadMeta().seen).toEqual({ relics: [], dice: [], enemies: [] });
    });
    it('aller-retour d’une méta v2 complète', () => {
        const meta = {
            ...defaultMeta(),
            cercleMax: 3,
            heritageWins: { apothicaire: 2 },
            seen: { relics: ['chope'], dice: ['os', 'braise'], enemies: ['roi_os'] },
        };
        saveMeta(meta);
        expect(loadMeta()).toEqual(meta);
    });
    it('une run sauvegardée en v1 est complétée au chargement', () => {
        const run = newRun(defaultMeta(), 12);
        delete run.heritage;
        delete run.cercle;
        delete run.mods;
        delete run.runCurses;
        delete run.seen;
        delete run.cursed;
        delete run.sanctuary;
        delete run.gamble;
        storage.data.set(RUN_KEY, JSON.stringify(run));
        const loaded = loadRun();
        expect(loaded).not.toBeNull();
        expect(loaded.heritage).toBe('fossoyeur');
        expect(loaded.cercle).toBe(0);
        expect(loaded.mods).toEqual(newRun(defaultMeta(), 12).mods);
        expect(loaded.runCurses).toEqual([]);
        expect(loaded.cursed).toBeNull();
        expect(loaded.gamble).toBeNull();
        expect(loaded.seen.dice).toEqual(['os']);
    });
});
describe('méta v2 : fin de run', () => {
    function wonRun(cercle, heritage = 'fossoyeur') {
        const meta = defaultMeta();
        meta.cercleMax = 8;
        meta.unlocked = Object.keys(UNLOCKS);
        const run = newRun(meta, { seed: 3, cercle, heritage });
        expect(run.cercle).toBe(cercle);
        return run;
    }
    it('victoire au cercle n : cercleMax = max(cercleMax, min(8, n + 1))', () => {
        const meta = defaultMeta();
        recordRunEnd(meta, wonRun(0), true);
        expect(meta.cercleMax).toBe(1);
        recordRunEnd(meta, wonRun(3), true);
        expect(meta.cercleMax).toBe(4);
        // Une victoire à un cercle plus bas ne fait pas reculer.
        recordRunEnd(meta, wonRun(1), true);
        expect(meta.cercleMax).toBe(4);
        recordRunEnd(meta, wonRun(8), true);
        expect(meta.cercleMax).toBe(8);
        // Une défaite ne débloque rien.
        const other = defaultMeta();
        recordRunEnd(other, wonRun(5), false);
        expect(other.cercleMax).toBe(0);
        expect(other.heritageWins).toEqual({});
    });
    it('heritageWins compte les victoires par héritage', () => {
        const meta = defaultMeta();
        recordRunEnd(meta, wonRun(0, 'apothicaire'), true);
        recordRunEnd(meta, wonRun(0, 'apothicaire'), true);
        recordRunEnd(meta, wonRun(0, 'parieur'), true);
        recordRunEnd(meta, wonRun(0, 'parieur'), false);
        expect(meta.heritageWins).toEqual({ apothicaire: 2, parieur: 1 });
    });
    it('bestDepth : index du biome atteint, 4 pour une victoire', () => {
        const meta = defaultMeta();
        const run = wonRun(0);
        run.biomeIndex = 3;
        recordRunEnd(meta, run, false);
        expect(meta.bestDepth).toBe(3);
        recordRunEnd(meta, run, true);
        expect(meta.bestDepth).toBe(4);
    });
    it('le codex de la run est fusionné, sans doublon', () => {
        const meta = defaultMeta();
        meta.seen.dice = ['os'];
        const run = wonRun(0);
        run.seen = { relics: ['chope'], dice: ['os', 'braise'], enemies: ['roi_os'] };
        recordRunEnd(meta, run, false);
        expect(meta.seen).toEqual({ relics: ['chope'], dice: ['os', 'braise'], enemies: ['roi_os'] });
        recordSeen(meta, run);
        expect(meta.seen).toEqual({ relics: ['chope'], dice: ['os', 'braise'], enemies: ['roi_os'] });
        expect(loadMeta().seen).toEqual(meta.seen);
    });
});
describe('méta v2 : héritages et biomes d’entrée', () => {
    it('héritages jouables : ceux d’office, puis les débloqués', () => {
        const meta = defaultMeta();
        const base = availableHeritages(meta).map((h) => h.id);
        expect(base.sort()).toEqual(Object.values(HERITAGES).filter((h) => h.unlockedByDefault).map((h) => h.id).sort());
        expect(base).toContain('fossoyeur');
        meta.unlocked = ['her_parieur'];
        expect(availableHeritages(meta).map((h) => h.id)).toContain('parieur');
        meta.unlocked = Object.keys(UNLOCKS);
        expect(availableHeritages(meta)).toHaveLength(Object.keys(HERITAGES).length);
    });
    it('biomes d’entrée : les Catacombes, puis les Carrières une fois débloquées', () => {
        const meta = defaultMeta();
        expect(availableStartBiomes(meta)).toEqual(['catacombes']);
        meta.unlocked = ['carrieres'];
        expect(availableStartBiomes(meta)).toEqual(['catacombes', 'carrieres']);
    });
    it('les déblocages d’héritage et de biome n’entrent pas dans les pools', () => {
        const meta = defaultMeta();
        const before = unlockedPool(meta);
        meta.unlocked = Object.values(UNLOCKS)
            .filter((u) => u.grants.kind === 'heritage' || u.grants.kind === 'biome')
            .map((u) => u.id);
        expect(meta.unlocked.length).toBeGreaterThan(0);
        expect(unlockedPool(meta)).toEqual(before);
    });
});

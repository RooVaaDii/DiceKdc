/**
 * Bots de mesure de l'Ossuaire (sans DOM), utilisés par scripts/balance-ossuaire.mjs.
 *
 * - « naif » : premier nœud, meilleure sélection, relance tant qu'il reste ≥ 3 dés et que le tour vaut
 *   moins de 2× les PV ennemis, première récompense, jamais de boutique ni de forge.
 * - « malin » : garde, relance ou encaisse selon l'espérance (Farkle des dés restants, PV, malédictions),
 *   achète, forge et choisit son chemin selon une valeur estimée.
 * - « moyen » (STRAT.combat = 'humain') : les choix de campagne du malin, mais une main de joueur moyen :
 *   il garde tout ce qui marque, relance à 4 dés ou plus, encaisse sinon.
 *
 * STRAT change une seule habitude à la fois (parchemin, forge, chemin…) pour en mesurer le poids.
 * Les bots n'appellent que les fonctions publiques de js/ossuaire/core. Leur hasard propre est à part : il ne
 * consomme jamais celui de la descente. Appeler installFakeStorage() avant tout : aucune vraie sauvegarde touchée.
 */
import {
  BIOMES,
  DICE,
  HERITAGES,
  RELICS,
  RUN_CURSES,
  UNLOCKS,
  getBiome,
  getEvent,
  startingComboLevels,
} from '../js/ossuaire/content/index.js';
import {
  acknowledgeBust,
  bank,
  canCommit,
  currentIntent,
  currentRules,
  holdBest,
  previewHeld,
  rollAgain,
  runEnemyTurn,
  toggleHold,
  useRune,
  POISON_PCT,
} from '../js/ossuaire/core/combat.js';
import { defaultMeta } from '../js/ossuaire/core/meta.js';
import { createRng } from '../js/ossuaire/core/rng.js';
import {
  buyOffer,
  chooseDieReplacement,
  chooseNextBiome,
  currentNode,
  depositCendres,
  enterNode,
  finishCombat,
  fioleHeal,
  fiolesBlocked,
  forgeApplyTrait,
  forgePrice,
  forgeSetFace,
  forgeTraitPrice,
  leaveNode,
  leaveReward,
  newRun,
  pickReward,
  pickScroll,
  reachableNodes,
  rerollShop,
  resolveCursed,
  resolveEvent,
  sanctuaryChoose,
  sellRelic,
  skipReward,
  startGamble,
  takeTreasure,
  useFiole,
} from '../js/ossuaire/core/run.js';
import { bestSelection, findCombos, scoringPossible } from '../js/ossuaire/core/scoring.js';

// ───────────────────────────── Stockage factice ─────────────────────────────

/** Installe un localStorage en mémoire (aucune écriture réelle). À appeler avant tout appel à core/meta. */
export function installFakeStorage() {
  const m = new Map();
  const fake = {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, String(v)),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true, writable: true });
  if (globalThis.localStorage !== fake) {
    throw new Error('Impossible d’installer le localStorage factice : simulation annulée.');
  }
}

export class Blocked extends Error {}

/** Méta de simulation : vierge, avec cercleMax et l'héritage demandé débloqués d'office. */
export function simMeta(cercle = 0, heritage) {
  const meta = defaultMeta();
  meta.cercleMax = cercle;
  if (heritage !== undefined && HERITAGES[heritage] && !HERITAGES[heritage].unlockedByDefault) {
    const unlock = Object.values(UNLOCKS).find((u) => u.grants.kind === 'heritage' && u.grants.id === heritage);
    if (unlock) meta.unlocked.push(unlock.id);
  }
  return meta;
}

// ───────────────────────────── Constantes ─────────────────────────────

/**
 * Habitudes du bot malin (undefined = son jeu normal) :
 * combat 'humain' | 'naif' ; reward 'naif' | 'skip' ; scroll 'survie' | 'brutalite' | 'tactique', ou une liste alternée ;
 * shop, cursed 'non' ; forge 'non' | 'as' (que des 1) | 'sansretaille' | 'sanstrait' ;
 * path 'premier' | 'hasard' | 'elite' | 'sanselite' | 'vise-<salle>' ; biome [ids préférés].
 */
export const STRAT = { biome: [] };
/** Compteurs de la série en cours : forges visitées, faces gravées. */
export const TEL = { forges: 0, faces: 0 };
const MAX_COMBAT_TURNS = 60;
const MAX_RUN_ACTIONS = 600;
const NAIVE_FIOLE_THRESHOLD = 0.4;
const NAIVE_SANCTUARY_HEAL_BELOW = 0.6;

// ───────────────────────────── RNG du bot ─────────────────────────────

/** RNG propre au bot (mulberry32), jamais celui de la run. */
function botRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────────────────────────── Score mis en cache (bot) ─────────────────────────────

/**
 * findCombos recalcule sa clé de contexte à chaque appel ; le bot l'appelle des milliers de fois
 * par run. On garde donc notre propre cache, indexé par les valeurs TRIÉES : les indices des
 * combinaisons renvoyées se réfèrent au tableau trié.
 */
const comboCache = new Map();
const bestCache = new Map();

function levelsKey(levels) {
  let k = '';
  for (const kind of Object.keys(levels).sort()) k += levels[kind];
  return k;
}

function cachedCombos(sorted, levels, lk, rules, rk) {
  const key = `${lk}/${rk}/${sorted.join('')}`;
  let hit = comboCache.get(key);
  if (hit === undefined) {
    if (comboCache.size > 200_000) comboCache.clear();
    hit = findCombos(sorted, levels, rules);
    comboCache.set(key, hit);
  }
  return hit;
}

/** Points/mult de la meilleure sélection d'un lancer (niveaux de base), cache par multiset. */
function bestPM(values, rules, rk) {
  const sorted = [...values].sort((a, b) => a - b);
  const key = `${rk}/${sorted.join('')}`;
  const hit = bestCache.get(key);
  if (hit) return hit;
  const sel = bestSelection(sorted, BASE_LEVELS, rules);
  const combos =
    findCombos(
      sel.map((i) => sorted[i]),
      BASE_LEVELS,
      rules,
    ) ?? [];
  const res = { points: 0, mult: 0 };
  for (const c of combos) {
    res.points += c.points;
    res.mult += c.mult;
  }
  bestCache.set(key, res);
  return res;
}

// ───────────────────────────── Statistiques de lancer (cache) ─────────────────────────────

const BASE_LEVELS = startingComboLevels();
const statsCache = new Map();

/** Graine dérivée de la clé : une estimation ne dépend que de la clé, jamais de l'ordre des appels. */
function hashKey(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rulesKey(rules) {
  return `${[...rules.disabledSingles].sort().join('')}|${rules.noStraights ? 1 : 0}`;
}

/** Probabilité de marquer et gain moyen d'un lancer de ces dés (faces), cache global. */
export function rollStats(unordered, rules) {
  if (unordered.length === 0) return { p: 0, pts: 0, mult: 0 };
  // Ordre canonique : la clé ET l'échantillonnage ne dépendent pas de l'ordre des dés.
  const faces = [...unordered].sort((a, b) => (a.join('') < b.join('') ? -1 : a.join('') > b.join('') ? 1 : 0));
  const rk = rulesKey(rules);
  const key = `${faces
    .map((f) => f.join(''))
    .sort()
    .join(',')}#${rk}`;
  const hit = statsCache.get(key);
  if (hit) return hit;

  const n = faces.length;
  let ok = 0;
  let total = 0;
  let sumPts = 0;
  let sumMult = 0;
  const evalRoll = (values) => {
    total++;
    if (!scoringPossible(values, rules)) return;
    ok++;
    const b = bestPM(values, rules, rk);
    sumPts += b.points;
    sumMult += b.mult;
  };
  if (n <= 4) {
    const idx = new Array(n).fill(0);
    for (;;) {
      evalRoll(idx.map((j, d) => faces[d][j]));
      let d = 0;
      while (d < n && ++idx[d] === 6) idx[d++] = 0;
      if (d === n) break;
    }
  } else {
    const samples = n === 5 ? 500 : 400;
    const rand = botRng(hashKey(key));
    for (let s = 0; s < samples; s++) evalRoll(faces.map((f) => f[Math.floor(rand() * 6)]));
  }
  const res = { p: ok / total, pts: ok ? sumPts / ok : 0, mult: ok ? sumMult / ok : 0 };
  statsCache.set(key, res);
  return res;
}

// ───────────────────────────── Estimation d'un encaissement ─────────────────────────────

const ECHO_MULT = 1;
const VITRAIL_XMULT = 1.5;

function addDelta(acc, d) {
  if (!d) return;
  if (d.points) acc.points += d.points;
  if (d.mult) acc.mult += d.mult;
  if (d.xmult !== undefined) acc.xmult *= d.xmult;
}

/** Copie du compteur de relique : les hooks peuvent le muter, l'estimation ne doit rien changer. */
function relicCopy(r) {
  return { ...r };
}

/**
 * Reproduit commit() + resolveBank() sans rien muter : points, mult, xmult après la mise de
 * côté des dés `slots`, et dégâts si l'on encaisse tout de suite.
 */
function estimateHold(run, c, slots, rules, lk, rk) {
  const held = slots.map((s) => c.dice.find((d) => d.slot === s)).sort((a, b) => a.value - b.value);
  const found = cachedCombos(
    held.map((d) => d.value),
    run.comboLevels,
    lk,
    rules,
    rk,
  );
  if (!found) return null;
  const acc = { points: c.turn.points, mult: c.turn.mult, xmult: c.turn.xmult };
  const vitrail = new Set(c.turn.vitrailScored);
  const rule = BIOMES[run.map.biome]?.rule;
  const combos = [...c.turn.combos];
  for (const raw of found) {
    const dice = raw.dice.map((i) => held[i]);
    const combo = { ...raw, dice: dice.map((d) => d.slot) };
    acc.points += combo.points;
    acc.mult += combo.mult;
    let comboPoints = combo.points;
    for (const d of dice) {
      const t = run.dice[d.slot]?.trait;
      if (t === 'ardent') acc.points += 50;
      else if (t === 'echo') acc.mult += ECHO_MULT;
      else if (t === 'vitrail') vitrail.add(d.slot);
      else if (t === 'ecorche') {
        acc.points += comboPoints;
        comboPoints *= 2;
      }
    }
    if (rule?.onCombo) addDelta(acc, rule.onCombo(combo));
    for (const r of run.relics) {
      const def = RELICS[r.defId];
      if (def?.onCombo) addDelta(acc, def.onCombo({ run, combat: c, relic: relicCopy(r) }, combo, dice));
    }
    combos.push(combo);
  }
  const after = { points: acc.points, mult: acc.mult, xmult: acc.xmult };

  // Encaissement hypothétique.
  const turn = { ...c.turn, points: acc.points, mult: acc.mult, xmult: acc.xmult, combos, vitrailScored: [...vitrail] };
  const view = { ...c, turn };
  for (const r of run.relics) {
    const def = RELICS[r.defId];
    if (def?.onBank) addDelta(acc, def.onBank({ run, combat: view, relic: relicCopy(r) }));
  }
  acc.xmult *= VITRAIL_XMULT ** vitrail.size;
  if (c.activeCurses.includes('halfMult')) acc.mult /= 2;
  const passive = c.enemy.passive;
  if (passive?.kind === 'armored') acc.xmult *= Math.max(0, 1 - passive.value / 100);
  if (passive?.kind === 'evasive' && c.banks === 0) acc.xmult *= Math.max(0, 1 - passive.value / 100);
  return { ...after, damage: Math.max(0, Math.round(acc.points * acc.mult * acc.xmult)) };
}

// ───────────────────────────── Décision de tour (bot malin) ─────────────────────────────

/** PV ennemis effectivement à abattre maintenant (le poison frappera au début de son tour). */
function enemyCap(c) {
  const e = c.enemy;
  const tick = e.poison > 0 ? Math.max(1, Math.round(e.maxHp * POISON_PCT)) * e.poison : 0;
  return Math.max(1, e.hp - tick) + e.shield;
}

/** Dégâts attendus de la prochaine intention ennemie (attaques uniquement), garde déduite. */
function incomingDamage(run, c) {
  const it = currentIntent(c, run);
  let dmg = 0;
  if (it.kind === 'attack') dmg = it.value;
  else if (it.kind === 'multiAttack') dmg = it.value * Math.max(1, it.hits ?? 1);
  if (c.enemy.passive?.kind === 'thorns') dmg += c.enemy.passive.value;
  return Math.max(0, dmg - c.playerGuard);
}

function bustHpCost(run, c) {
  if (c.wager) return 0;
  let cost = run.mods?.bustDamage ?? 0;
  if (c.activeCurses.includes('brittle')) cost += 6;
  for (const rc of run.runCurses ?? []) if (RUN_CURSES[rc.defId]?.kind === 'bustDamage') cost += RUN_CURSES[rc.defId].value;
  return cost;
}

/**
 * Choisit les dés à garder et l'action. Énumère toutes les sélections valides de la table ;
 * pour chacune : valeur si l'on encaisse, et valeur espérée d'une relance (un coup d'avance),
 * plafonnée aux PV ennemis restants.
 */
export function decideTurn(run, mode, wagerTarget = Infinity) {
  const c = run.combat;
  const rules = currentRules(run);
  const lk = levelsKey(run.comboLevels);
  const rk = rulesKey(rules);
  const table = c.dice.filter((d) => d.state === 'table');
  const live = c.dice.filter((d) => d.state !== 'sealed');
  const cap = mode === 'combat' ? enemyCap(c) : mode === 'wager' ? wagerTarget : Infinity;
  const graceLeft = c.grace > 0 && !c.turn.graceUsed;
  const noHot = c.activeCurses.includes('noHotDice');

  // Danger : la prochaine attaque nous tue (pas de fiole possible) → seul un coup fatal compte vraiment.
  let danger = false;
  let bustCost = 0;
  if (mode === 'combat') {
    bustCost = bustHpCost(run, c);
    const canDrink = run.fioles.charges > 0 && !fiolesBlocked(run);
    danger = !canDrink && incomingDamage(run, c) >= run.hp;
  }
  const util = (dmg) => {
    if (mode === 'wager') return dmg >= cap ? 1 : 0;
    if (mode === 'turn') return dmg;
    const v = Math.min(dmg, cap);
    if (danger) return dmg >= cap ? cap : v * 0.15;
    return v;
  };

  let best = null;
  const n = table.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    const slots = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) slots.push(table[i].slot);
    const est = estimateHold(run, c, slots, rules, lk, rk);
    if (!est) continue;

    // Encaisser.
    const bankValue = util(est.damage);
    if (!best || bankValue > best.value || (bankValue === best.value && best.action === 'roll')) {
      best = { slots, action: 'bank', damage: est.damage, value: bankValue };
    }
    if (mode === 'combat' && est.damage >= cap) continue; // tue : rien à gagner à relancer

    // Relancer.
    const remaining = n - slots.length;
    if (remaining === 0 && noHot) continue; // encaissement forcé
    const next = remaining === 0 ? live : table.filter((d) => !slots.includes(d.slot));
    const st = rollStats(
      next.map((d) => run.dice[d.slot].faces),
      rules,
    );
    let p = st.p;
    if (graceLeft) p = 1 - (1 - p) * (1 - p);
    const basePM = Math.max(1, est.points) * Math.max(0.5, est.mult);
    const nextPM = (est.points + st.pts) * (est.mult + st.mult);
    const nextDamage = est.damage > 0 ? est.damage * (nextPM / basePM) : nextPM * est.xmult;
    let rollValue;
    if (mode === 'wager') {
      // Un coup d'avance ne suffit pas toujours : on espère encore si l'on ne touche pas la cible.
      rollValue = p * (nextDamage >= cap ? 1 : 0.5 * Math.min(1, nextDamage / cap));
    } else {
      rollValue = p * util(nextDamage);
      if (mode === 'combat' && bustCost > 0) {
        if (bustCost >= run.hp) rollValue = -1;
        else rollValue -= (1 - p) * cap * (bustCost / Math.max(1, run.hp)) * 0.5;
      }
    }
    // Relancer avec beaucoup de dés a une valeur au-delà d'un coup d'avance (léger bonus).
    if (mode !== 'wager') rollValue *= 1 + 0.03 * next.length;
    if (rollValue > best.value) best = { slots, action: 'roll', damage: est.damage, value: rollValue };
  }
  return best;
}

// ───────────────────────────── Valeurs (bot malin) ─────────────────────────────

const FACE_W = { 0: 1.3, 1: 1.0, 2: 0.2, 3: 0.25, 4: 0.3, 5: 0.55, 6: 0.35 };
const TRAIT_W = {
  ardent: 0.15,
  vitrail: 0.4,
  dore: 0.12,
  sanglant: 0.12,
  pierre: 0.12,
  echo: 0.3,
  lunaire: 0.08,
  givre: 0.1,
  venin: 0.2,
  ecorche: 0.25,
};

/** Note d'un dé (faces + trait), ~0.44 pour un Dé d'os. */
export function dieScore(faces, trait) {
  let s = faces.reduce((a, f) => a + FACE_W[f], 0) / 6;
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const f of faces) counts[f]++;
  for (let f = 2; f <= 6; f++) if (f !== 5 && counts[f] >= 3) s += 0.08 * (counts[f] - 2);
  return s + (trait ? TRAIT_W[trait] : 0);
}

const instScore = (d) => dieScore(d.faces, d.trait);

const FAM = {
  straight: ['lanterne', 'compas', 'suaire'],
  sets: ['crane_fele', 'clou', 'clochette', 'dent_rat'],
  pairs: ['gants', 'chandelier', 'crane_jumeau'],
  singles: ['chope', 'main_cinq'],
  poison: ['herbier', 'fiole_venin', 'mortier', 'calice_noir'],
  hot: ['meche', 'braise_atre', 'tison', 'fournaise'],
  eco: ['bourse', 'escarcelle', 'sceau_marchand', 'balance', 'couronne_or'],
  sustain: ['linceul', 'pain_noir', 'ecu', 'rondache', 'cotte'],
};

function familyOf(id) {
  for (const [f, ids] of Object.entries(FAM)) if (ids.includes(id)) return f;
  return 'generic';
}

function countDiceWith(run, pred) {
  return run.dice.filter(pred).length;
}

/** Valeur d'une relique pour cette run, en « or ». */
export function relicValue(run, id) {
  const def = RELICS[id];
  if (!def) return 0;
  const base = def.rarity === 'rare' ? 16 : def.rarity === 'uncommon' ? 11 : 8;
  const fam = familyOf(id);
  const owned = run.relics.filter((r) => r.defId !== id && familyOf(r.defId) === fam).length;
  const venin = countDiceWith(run, (d) => d.trait === 'venin');
  const traits = countDiceWith(run, (d) => d.trait !== undefined);
  const jokers = countDiceWith(run, (d) => d.faces.includes(0));
  const late = run.biomeIndex >= 2;
  let fit = 1;
  switch (fam) {
    case 'straight': {
      const straighty = countDiceWith(run, (d) => ['echelle', 'arpenteur', 'devin'].includes(d.defId));
      fit = 0.55 + 0.25 * straighty + 0.25 * owned;
      if (run.map.biome === 'forteresse') fit *= 0.3;
      break;
    }
    case 'pairs': {
      const pairy = countDiceWith(run, (d) => ['jumeaux', 'charognard', 'deux_tours', 'fou'].includes(d.defId));
      fit = 0.6 + 0.25 * pairy + 0.2 * owned;
      break;
    }
    case 'poison':
      fit = 0.7 + 0.3 * venin + 0.25 * owned;
      if (id === 'mortier' && venin === 0) fit = 0.1;
      break;
    case 'hot':
      fit = 0.8 + 0.2 * owned;
      break;
    case 'eco':
      fit = late ? 0.3 : run.biomeIndex === 1 ? 0.6 : 0.9;
      if (id === 'sceau_marchand') fit = 0.2 + 0.3 * countDiceWith(run, (d) => d.trait === 'dore');
      if (id === 'balance' || id === 'couronne_or') fit = run.gold >= 30 ? 1.1 : 0.6;
      break;
    case 'sustain':
      fit = 0.75;
      break;
    case 'sets':
      fit = 1.0 + 0.1 * owned;
      if (id === 'clochette') fit = 0.8 + 0.2 * countDiceWith(run, (d) => ['parieur', 'bourreau', 'deux_tours', 'supplicie'].includes(d.defId));
      break;
    case 'singles':
      fit = 1.0;
      break;
    default:
      fit = 1.0;
      if (id === 'soufflet') fit = 0.3 + 0.25 * traits;
      if (id === 'ostensoir') fit = 0.3 + 0.3 * new Set(run.dice.flatMap((d) => (d.trait ? [d.trait] : []))).size;
      if (id === 'masque_bouffon') fit = jokers > 0 ? 0.8 + 0.3 * jokers : 0.1;
      if (id === 'stigmate') fit = 0.3 + 0.5 * (run.runCurses?.length ?? 0);
      if (id === 'grimoire_ronge') fit = 0.5 + 0.2 * Object.values(run.comboLevels).reduce((a, l) => a + (l - 1), 0);
      if (id === 'glas' || id === 'saignee') fit = run.maxHp <= 50 ? 1.1 : 0.8;
      if (id === 'couronne_pendu') fit = 0.8;
      break;
  }
  return base * fit;
}

/** Préfixe des reliques données par l'outil d'équilibrage : le bot ne les vend jamais (mesure « relique gardée toute la run »). */
export const GIFT_PREFIX = 'gift-';

function weakestRelic(run) {
  let worst = null;
  for (const r of run.relics) {
    if (r.uid.startsWith(GIFT_PREFIX)) continue;
    const v = relicValue(run, r.defId);
    if (!worst || v < worst.value) worst = { uid: r.uid, value: v };
  }
  return worst;
}

/** Remplacement : slot du dé le plus faible et le gain de note. */
function bestDieSlot(run, faces, trait) {
  let slot = 0;
  let worst = Infinity;
  run.dice.forEach((d, i) => {
    const s = instScore(d);
    if (s < worst) {
      worst = s;
      slot = i;
    }
  });
  return { slot, gain: dieScore(faces, trait) - worst };
}

const DIE_GOLD = 45;

/** Combinaisons jouées pendant la run (pour les pages de grimoire), mises à jour par le bot. */

function grimoireValue(use, kind) {
  const total = Object.values(use).reduce((a, n) => a + (n ?? 0), 0);
  if (total < 5) return kind === 'triple' ? 7 : kind === 'one' ? 5 : 2;
  const share = (use[kind] ?? 0) / total;
  const weight = { one: 18, five: 10, triple: 30, quad: 35, threePairs: 30, lowStraight: 30, highStraight: 30, fullStraight: 30 };
  return share * (weight[kind] ?? 25);
}

const RUNE_VALUE = {
  rune_fer: 4,
  rune_sel: 3,
  rune_taille: 4,
  rune_cuivre: 3,
  rune_verre: 6,
  rune_revenant: 6,
  rune_braise: 4,
  rune_cigue: 4,
  rune_sang: 5,
  rune_givre: 4,
  rune_cendre: 4,
  rune_echo: 6,
};

function offerValue(run, o, mem) {
  switch (o.kind) {
    case 'relic': {
      const v = relicValue(run, o.refId);
      if (run.relics.length < run.relicSlots) return v;
      const w = weakestRelic(run);
      return w ? v - w.value - 2 : 0;
    }
    case 'die': {
      const def = DICE[o.refId];
      return def ? bestDieSlot(run, def.faces, def.trait).gain * DIE_GOLD : 0;
    }
    case 'grimoire':
      return grimoireValue(mem.use, o.refId);
    case 'rune':
      return run.runes.length < run.runeSlots ? (RUNE_VALUE[o.refId] ?? 3) : 0;
    case 'fiole':
      return run.fioles.charges < run.fioles.max ? (run.hp < run.maxHp * 0.6 ? 12 : 5) : 0;
    case 'scroll':
      return 8;
  }
}

/** Libère un emplacement de relique en vendant la plus faible. */
function freeRelicSlot(run) {
  const w = weakestRelic(run);
  if (w) sellRelic(run, w.uid);
}

/** Valeur grossière d'un état de run (pour les évènements). */
function stateValue(run, mem) {
  const hpRatio = run.hp / Math.max(1, run.maxHp);
  const hpV = run.hp * (hpRatio < 0.5 ? 1.2 : 0.6) + run.maxHp * 0.35;
  const relics = run.relics.reduce((a, r) => a + relicValue(run, r.defId), 0);
  const dice = run.dice.reduce((a, d) => a + instScore(d), 0) * DIE_GOLD;
  const levels = Object.keys(run.comboLevels).reduce((a, k) => a + (run.comboLevels[k] - 1) * Math.max(2, grimoireValue(mem.use, k)), 0);
  const curses = (run.runCurses ?? []).reduce((a, c) => a + 5 * c.combatsLeft, 0);
  const scrolls = run.scrolls.brutalite * 12 + run.scrolls.tactique * 6;
  return hpV + run.gold + relics + dice + levels + run.fioles.charges * 9 + run.fioles.max * 4 + run.runes.length * 4 - curses + scrolls + run.cendres * 0.3;
}

// ───────────────────────────── Moteur commun ─────────────────────────────

/** Joue une run complète avec le bot choisi. */
export function playRun(bot, setup) {
  const meta = setup.meta ?? simMeta(setup.cercle ?? 0, setup.heritage);
  const opts = { seed: setup.seed, heritage: setup.heritage, cercle: setup.cercle ?? 0, startBiome: setup.startBiome };
  const run = newRun(meta, opts);
  if (setup.heritage !== undefined && run.heritage !== setup.heritage) throw new Error(`Héritage ${setup.heritage} non appliqué (reçu ${run.heritage}).`);
  setup.tweak?.(run);
  const rec = {
    seed: setup.seed,
    outcome: 'defeat',
    biomeIndex: 0,
    biome: run.map.biome,
    path: [],
    bestHit: 0,
    combats: [],
    actions: 0,
    cendresBanked: 0,
    gambles: { won: 0, lost: 0 },
  };
  const ctx = { run, meta, rec, budget: { actions: 0 }, bot, setup, mem: { use: {} } };
  const bank0 = meta.cendresBank;

  try {
    while (run.phase !== 'victory' && run.phase !== 'defeat') {
      if (++ctx.budget.actions > MAX_RUN_ACTIONS) throw new Blocked(`run > ${MAX_RUN_ACTIONS} actions (phase ${run.phase})`);
      const phaseBefore = run.phase;
      const nodeBefore = run.currentNodeId;
      step(ctx);
      if (run.phase === phaseBefore && run.currentNodeId === nodeBefore && run.phase !== 'combat') {
        throw new Blocked(`aucun progrès en phase ${run.phase}`);
      }
    }
    rec.outcome = run.phase === 'victory' ? 'victory' : 'defeat';
  } catch (e) {
    if (e instanceof Blocked) {
      rec.outcome = 'blocked';
      rec.error = e.message;
    } else {
      rec.outcome = 'crash';
      rec.error = e instanceof Error ? (e.stack ?? e.message) : String(e);
    }
  }
  rec.biomeIndex = run.biomeIndex;
  rec.biome = run.map.biome;
  rec.path = [...run.biomePath];
  rec.bestHit = run.stats.bestHit;
  rec.actions = ctx.budget.actions;
  rec.cendresBanked = meta.cendresBank - bank0;
  return rec;
}

function step(ctx) {
  const { run, meta } = ctx;
  const malin = ctx.bot === 'malin';
  switch (run.phase) {
    case 'map': {
      if (malin) mapDrink(run);
      else naiveDrink(run);
      const options = reachableNodes(run);
      if (options.length === 0) throw new Blocked(`carte sans nœud atteignable (${run.map.biome}, nœud ${run.currentNodeId})`);
      const picked =
        !malin || STRAT.path === 'premier'
          ? options[0]
          : STRAT.path === 'hasard'
            ? options[(run.seed * 7 + run.stats.combatsWon * 13 + (options[0].row ?? 0) * 31) % options.length]
            : choosePath(run, options);
      if (picked.kind === 'forge') TEL.forges++;
      enterNode(run, picked.id);
      break;
    }
    case 'combat': {
      const node = currentNode(run);
      const kind = node?.kind ?? 'combat';
      const enemy = run.combat?.enemy.defId ?? '?';
      const isWager = !!run.combat?.wager;
      const { turns, hpLost, poisonStacks } = playCombat(ctx);
      const won = run.combat?.phase === 'won';
      if (isWager) {
        finishCombat(run, meta);
        break;
      }
      ctx.rec.combats.push({
        tier: getBiome(run.map.biome).tier,
        kind: kind === 'elite' || kind === 'boss' ? kind : 'combat',
        enemy,
        biome: run.map.biome,
        turns,
        hpLost,
        won,
        poisonStacks,
      });
      if (!won) ctx.rec.killer = enemy;
      finishCombat(run, meta);
      break;
    }
    case 'reward':
      if (malin && STRAT.reward === 'naif') naiveReward(run);
      else if (malin && STRAT.reward === 'skip') {
        if (!run.reward.choiceDone) skipReward(run);
        if (!run.reward.scrollDone && run.reward.scrollChoices.length) smartScroll(run);
        leaveReward(run);
      } else if (malin) smartReward(ctx);
      else naiveReward(run);
      break;
    case 'shop':
      if (malin && STRAT.shop !== 'non') smartShop(ctx);
      leaveNode(run);
      break;
    case 'forge':
      if (malin && STRAT.forge !== 'non') smartForge(run);
      leaveNode(run);
      break;
    case 'event': {
      const ev = run.event;
      if (!ev) throw new Blocked('phase event sans event');
      const choices = getEvent(ev.eventId).choices;
      const idx = malin ? smartEventChoice(ctx) : choices.findIndex((ch) => !ch.available || ch.available(run));
      if (idx < 0) throw new Blocked(`évènement sans choix disponible (${ev.eventId})`);
      resolveEvent(run, idx);
      if (run.event?.result == null) throw new Blocked(`évènement non résolu (${ev.eventId})`);
      leaveNode(run);
      break;
    }
    case 'treasure':
      if (malin && run.relics.length >= run.relicSlots && run.treasure?.kind === 'relic') {
        const w = weakestRelic(run);
        if (w && relicValue(run, run.treasure.refId) > w.value) sellRelic(run, w.uid);
      }
      takeTreasure(run);
      leaveNode(run);
      break;
    case 'cursed':
      resolveCursed(run, malin && STRAT.cursed !== 'non' ? smartCursed(run) : false);
      leaveNode(run);
      break;
    case 'sanctuary':
      if (malin) smartSanctuary(run);
      else {
        const choice = run.hp < run.maxHp * NAIVE_SANCTUARY_HEAL_BELOW ? 'heal' : 'fiole';
        if (!sanctuaryChoose(run, choice)) sanctuaryChoose(run, choice === 'heal' ? 'fiole' : 'heal');
      }
      leaveNode(run);
      break;
    case 'gamble':
      if (malin && run.gamble?.result === null) {
        const idx = chooseStake(ctx);
        if (idx >= 0 && startGamble(run, idx)) return; // phase 'combat' : la partie se joue au pas suivant
      }
      leaveNode(run);
      break;
    case 'passeur': {
      depositCendres(run, meta);
      const next = getBiome(run.map.biome).next;
      if (next.length === 0) throw new Blocked('Passeur sans biome suivant');
      const pick = malin ? chooseBiome(run, next) : ctx.setup.varie ? next[(ctx.setup.seed + run.biomeIndex) % next.length] : next[0];
      chooseNextBiome(run, pick);
      break;
    }
  }
}

// ───────────────────────────── Combat ─────────────────────────────

function playCombat(ctx) {
  const { run } = ctx;
  let hpLost = 0;
  let poisonStacks = 0;
  let guard = 0;
  const malin = ctx.bot === 'malin';
  for (;;) {
    const c = run.combat;
    if (!c) throw new Blocked('combat disparu avant la fin');
    if (c.phase === 'won' || c.phase === 'lost' || c.phase === 'wagerLost') {
      if (c.wager) {
        if (c.phase === 'won') ctx.rec.gambles.won++;
        else ctx.rec.gambles.lost++;
      }
      return { turns: c.turnNumber, hpLost, poisonStacks };
    }
    if (c.turnNumber > MAX_COMBAT_TURNS) throw new Blocked(`combat > ${MAX_COMBAT_TURNS} tours (${c.enemy.defId}, PV ennemi ${c.enemy.hp}/${c.enemy.maxHp})`);
    if (++guard > MAX_COMBAT_TURNS * 40) throw new Blocked(`combat : trop d'actions (${c.enemy.defId})`);
    ctx.budget.actions++;

    const hpBefore = run.hp;
    const sig = `${c.phase}|${c.turnNumber}|${c.turn.rolls}|${c.enemy.hp}|${run.hp}|${run.runes.length}`;
    if (!malin) naiveDrink(run);

    switch (c.phase) {
      case 'selecting':
        if (malin && STRAT.combat === 'naif') {
          combatDrink(run, c);
          naiveSelecting(run, c);
        } else if (malin && STRAT.combat === 'humain') humanSelecting(ctx, c);
        else if (malin) smartSelecting(ctx, c);
        else naiveSelecting(run, c);
        break;
      case 'busted':
        if (malin) smartBusted(run, c);
        if (run.combat?.phase === 'busted') acknowledgeBust(run);
        break;
      case 'enemyTurn':
        poisonStacks += c.enemy.poison;
        runEnemyTurn(run);
        break;
    }

    if (run.hp < hpBefore) hpLost += hpBefore - run.hp;
    const after = run.combat;
    if (after) {
      const sig2 = `${after.phase}|${after.turnNumber}|${after.turn.rolls}|${after.enemy.hp}|${run.hp}|${run.runes.length}`;
      if (sig2 === sig && after.phase !== 'won' && after.phase !== 'lost' && after.phase !== 'wagerLost') {
        throw new Blocked(`combat sans progrès en phase ${after.phase} (${after.enemy.defId})`);
      }
    }
  }
}

// ── naïf ──

function naiveDrink(run) {
  if (run.hp > 0 && run.hp < run.maxHp * NAIVE_FIOLE_THRESHOLD) useFiole(run);
}

function naiveSelecting(run, c) {
  holdBest(run);
  if (!canCommit(run)) throw new Blocked(`aucune sélection valide en phase selecting (${c.enemy.defId})`);
  const p = previewHeld(run);
  const held = c.dice.filter((d) => d.state === 'held').length;
  const tableAfter = c.dice.filter((d) => d.state === 'table').length;
  const turnValue = (c.turn.points + p.points) * (c.turn.mult + p.mult) * c.turn.xmult;
  const enemyLeft = c.enemy.hp + c.enemy.shield;
  if (held > 0 && tableAfter >= 3 && turnValue < 2 * enemyLeft) rollAgain(run);
  else bank(run);
}

function humanSelecting(ctx, c) {
  const { run } = ctx;
  if (!c.wager) combatDrink(run, c);
  holdBest(run);
  if (!canCommit(run)) throw new Blocked(`aucune sélection valide (${c.enemy.defId})`);
  const p = previewHeld(run);
  const dmg = (c.turn.points + p.points) * (c.turn.mult + p.mult) * c.turn.xmult;
  const left = c.dice.filter((d) => d.state === 'table').length;
  const live = c.dice.filter((d) => d.state !== 'sealed').length;
  const next = left === 0 ? live : left;
  const cap = c.wager ? c.wager.target : enemyCap(c);
  const lethal = incomingDamage(run, c) >= run.hp;
  if (dmg >= cap) {
    bank(run);
    return;
  }
  if (c.wager || lethal || next >= 4 || (next === 3 && dmg < cap * 0.15)) {
    rollAgain(run);
    return;
  }
  bank(run);
}

function naiveReward(run) {
  const r = run.reward;
  if (!r) throw new Blocked('phase reward sans reward');
  if (!r.choiceDone) {
    let done = false;
    for (let i = 0; i < r.choices.length && !done; i++) {
      if (!pickReward(run, i)) continue;
      if (r.pendingDie) {
        const os = run.dice.findIndex((d) => d.defId === 'os');
        chooseDieReplacement(run, os >= 0 ? os : 0);
      }
      done = r.choiceDone;
    }
    if (!r.choiceDone) skipReward(run);
  }
  if (!r.scrollDone && r.scrollChoices.length > 0) pickScroll(run, r.scrollChoices[0]);
  leaveReward(run);
}

// ── malin ──

function isBigFight(run) {
  const k = currentNode(run)?.kind;
  return k === 'elite' || k === 'boss';
}

function runeIndex(run, id) {
  return run.runes.indexOf(id);
}

function tryRune(run, id) {
  const i = runeIndex(run, id);
  return i >= 0 && useRune(run, i) !== null;
}

function combatDrink(run, c) {
  if (run.fioles.charges <= 0 || fiolesBlocked(run) || run.hp >= run.maxHp) return;
  const incoming = incomingDamage(run, c) + bustHpCost(run, c);
  const missing = run.maxHp - run.hp;
  if (run.hp <= incoming + 2 || (run.hp < run.maxHp * 0.35 && missing >= fioleHeal(run) * 0.8)) useFiole(run);
}

function smartSelecting(ctx, c) {
  const { run } = ctx;
  const wager = c.wager;
  if (!wager) {
    combatDrink(run, c);
    // Runes utilitaires.
    if (c.turn.rolls === 1 && c.turnNumber === 1 && (isBigFight(run) || c.enemy.maxHp >= 8000)) tryRune(run, 'rune_cigue');
    if (c.enemy.strength >= 3) tryRune(run, 'rune_givre');
    if (c.turn.rolls === 1) {
      const inc = incomingDamage(run, c);
      if (inc >= 12 && run.hp - inc < run.maxHp * 0.5) tryRune(run, 'rune_fer');
    }
    if (run.hp < run.maxHp * 0.4) tryRune(run, 'rune_sang');
  }
  // Rune du tailleur : premier lancer pauvre.
  if (c.turn.rolls === 1 && runeIndex(run, 'rune_taille') >= 0) {
    const table = c.dice.filter((d) => d.state === 'table');
    const rules = currentRules(run);
    const sel = bestSelection(
      table.map((d) => d.value),
      run.comboLevels,
      rules,
    );
    const combos =
      findCombos(
        sel.map((i) => table[i].value),
        run.comboLevels,
        rules,
      ) ?? [];
    if (table.length >= 4 && combos.reduce((a, x) => a + x.points, 0) <= 100) tryRune(run, 'rune_taille');
  }

  const mode = wager ? 'wager' : 'combat';
  const d = decideTurn(run, mode, wager?.target ?? Infinity);
  if (!d) {
    holdBest(run);
    if (!canCommit(run)) throw new Blocked(`aucune sélection valide en phase selecting (${c.enemy.defId})`);
    bank(run);
    return;
  }
  if (d.action === 'bank') boostBank(run, c, d, mode);

  for (const die of c.dice) if (die.state === 'held') toggleHold(run, die.slot);
  for (const s of d.slots) toggleHold(run, s);
  if (!canCommit(run)) {
    holdBest(run);
    if (!canCommit(run)) throw new Blocked(`aucune sélection valide en phase selecting (${c.enemy.defId})`);
  }
  if (d.action === 'roll') rollAgain(run);
  else {
    // Compte les combinaisons jouées (pour les pages de grimoire).
    const p = previewHeld(run);
    for (const cb of [...c.turn.combos, ...p.combos]) ctx.mem.use[cb.kind] = (ctx.mem.use[cb.kind] ?? 0) + 1;
    bank(run);
  }
}

/** Runes de dégâts juste avant un encaissement : si elles permettent de tuer, ou en élite/boss. */
function boostBank(run, c, d, mode) {
  if (mode === 'turn') return;
  const cap = mode === 'wager' ? (c.wager?.target ?? Infinity) : enemyCap(c);
  if (d.damage >= cap) return;
  const big = mode === 'combat' && isBigFight(run);
  const order = [
    ['rune_verre', 1.5],
    ['rune_echo', c.turn.points > 0 ? 1 + c.turn.points / Math.max(1, d.damage ? c.turn.points + 300 : 1) : 1],
    ['rune_braise', 1 + 3 / Math.max(1, c.turn.mult + 2)],
    ['rune_cuivre', 1.25],
  ];
  for (const [id, factor] of order) {
    if (runeIndex(run, id) < 0) continue;
    const enables = d.damage * factor >= cap;
    if (enables || (big && d.damage >= cap * 0.25)) tryRune(run, id);
  }
}

function smartBusted(run, c) {
  const valuable = c.turn.points >= 300 || c.wager !== null;
  if (valuable && tryRune(run, 'rune_revenant')) return;
  if (!c.wager && (isBigFight(run) || run.hp < run.maxHp * 0.5)) tryRune(run, 'rune_cendre');
  if (!c.wager && run.hp < run.maxHp * 0.3) tryRune(run, 'rune_sang');
}

// ───────────────────────────── Carte (malin) ─────────────────────────────

function mapDrink(run) {
  if (run.fioles.charges <= 0 || fiolesBlocked(run)) return;
  const heal = fioleHeal(run);
  const missing = run.maxHp - run.hp;
  const nextIsBoss = reachableNodes(run).some((n) => n.kind === 'boss');
  const final = getBiome(run.map.biome).tier === 4;
  // Les fioles se rechargent chez le Passeur : on ne les garde que pour le boss.
  if (nextIsBoss && run.hp < run.maxHp * 0.85 && missing >= heal * 0.5) useFiole(run);
  else if (!final && run.fioles.charges > 1 && missing >= heal) useFiole(run);
  else if (run.hp < run.maxHp * 0.35) useFiole(run);
}

function nodeValue(n, hpRatio, gold) {
  if (STRAT.path?.startsWith('vise-')) return n.kind === STRAT.path.slice(5) ? 10 : 1;
  switch (n.kind) {
    case 'combat':
      return hpRatio > 0.35 ? 4 : 1;
    case 'elite':
      if (STRAT.path === 'sanselite') return -50;
      if (STRAT.path === 'elite') return 30;
      return hpRatio >= 0.75 ? 8 : hpRatio >= 0.55 ? 3 : -8;
    case 'treasure':
      return 7;
    case 'shop':
      return gold >= 12 ? 3 + gold / 8 : 0.5;
    case 'forge':
      return gold >= 10 ? 3 : 0.5;
    case 'event':
      return 2.5;
    case 'cursed':
      return hpRatio > 0.6 ? 3 : 0.5;
    case 'sanctuary':
      return hpRatio < 0.6 ? 8 : 3;
    case 'gamble':
      return gold >= 20 ? 2 : 0.5;
    case 'boss':
      return 0;
  }
}

/** Meilleur prochain nœud : énumère les chemins jusqu'au boss, avec PV et or estimés en route. */
function choosePath(run, options) {
  const byId = new Map(run.map.nodes.map((n) => [n.id, n]));
  const tier = getBiome(run.map.biome).tier;
  const lossCombat = 0.1 + 0.02 * tier;
  const lossElite = 0.25 + 0.03 * tier;
  const best = (n, hp, gold, depth) => {
    let v = nodeValue(n, hp, gold) * (1 - depth * 0.04);
    let h = hp;
    let g = gold;
    if (n.kind === 'combat') {
      h -= lossCombat;
      g += 9;
    } else if (n.kind === 'elite') {
      h -= lossElite;
      g += 18;
    } else if (n.kind === 'sanctuary' && hp < 0.6) h += 0.3;
    else if (n.kind === 'shop' || n.kind === 'forge') g = Math.max(0, g - 15);
    h = Math.min(1, h);
    if (h <= 0.05) v -= 30;
    let next = 0;
    let first = true;
    for (const id of n.next) {
      const m = byId.get(id);
      if (!m) continue;
      const nv = best(m, h, g, depth + 1);
      if (first || nv > next) next = nv;
      first = false;
    }
    return v + next;
  };
  const hpRatio = run.hp / Math.max(1, run.maxHp);
  let pick = options[0];
  let bestV = -Infinity;
  for (const o of options) {
    const v = best(o, hpRatio, run.gold, 0);
    if (v > bestV) {
      bestV = v;
      pick = o;
    }
  }
  return pick;
}

function chooseBiome(run, next) {
  for (const b of STRAT.biome) if (next.includes(b)) return b;
  const straight = run.relics.filter((r) => FAM.straight.includes(r.defId)).length;
  const fives = run.relics.filter((r) => r.defId === 'main_cinq').length + run.dice.filter((d) => d.faces.filter((f) => f === 5).length >= 2).length;
  const pairs = run.relics.filter((r) => FAM.pairs.includes(r.defId)).length;
  const score = (b) => {
    let s = 0;
    if (b === 'forteresse') s -= 2 * straight;
    if (b === 'scriptorium' || b === 'cathedrale') s += straight;
    if (b === 'cathedrale' || b === 'carrieres') s -= fives;
    if (b === 'jardins') s += pairs;
    if (b === 'egouts' && (run.mods?.bustDamage ?? 0) > 0) s -= 1;
    return s;
  };
  let pick = next[(run.seed + run.biomeIndex) % next.length];
  let bestS = score(pick);
  for (const b of next) {
    const s = score(b);
    if (s > bestS) {
      bestS = s;
      pick = b;
    }
  }
  return pick;
}

// ───────────────────────────── Récompenses, boutique, forge (malin) ─────────────────────────────

function smartScroll(run) {
  const r = run.reward;
  // Par défaut les trois tour à tour (le moins pris d'abord) : depuis que leurs forces sont proches, c'est le meilleur jeu.
  const wants = (STRAT.scroll ?? 'survie,brutalite,tactique').split(',');
  const want = wants.reduce((a, b) => (run.scrolls[b] < run.scrolls[a] ? b : a));
  pickScroll(run, r.scrollChoices.includes(want) ? want : r.scrollChoices[0]);
}
function smartReward(ctx) {
  const { run, mem } = ctx;
  const r = run.reward;
  if (!r) throw new Blocked('phase reward sans reward');
  if (!r.choiceDone) {
    let bestI = -1;
    let bestV = 0.5;
    r.choices.forEach((o, i) => {
      const v = offerValue(run, o, mem);
      if (v > bestV) {
        bestV = v;
        bestI = i;
      }
    });
    if (bestI >= 0) {
      const o = r.choices[bestI];
      if (o.kind === 'relic' && run.relics.length >= run.relicSlots) freeRelicSlot(run);
      if (pickReward(run, bestI) && r.pendingDie) {
        const def = DICE[o.refId];
        chooseDieReplacement(run, bestDieSlot(run, def.faces, def.trait).slot);
      }
    }
    if (!r.choiceDone) skipReward(run);
  }
  if (!r.scrollDone && r.scrollChoices.length > 0) {
    // Mesuré (docs/BALANCE.md) : Survie (+15 PV max, soin 15) bat nettement Brutalité et Tactique.
    smartScroll(run);
  }
  leaveReward(run);
}

function smartShop(ctx) {
  const { run, mem } = ctx;
  let rerolls = 0;
  for (let guard = 0; guard < 12; guard++) {
    const shop = run.shop;
    if (!shop) return;
    let bestI = -1;
    let bestScore = 0;
    shop.offers.forEach((o, i) => {
      if (o.sold || o.price > run.gold) return;
      const v = offerValue(run, o, mem);
      const score = v - o.price * 0.85;
      if (v > 0 && score > bestScore) {
        bestScore = score;
        bestI = i;
      }
    });
    if (bestI >= 0) {
      const o = shop.offers[bestI];
      if (o.kind === 'relic' && run.relics.length >= run.relicSlots) freeRelicSlot(run);
      const slot = o.kind === 'die' ? bestDieSlot(run, DICE[o.refId].faces, DICE[o.refId].trait).slot : undefined;
      if (!buyOffer(run, bestI, slot)) return;
      continue;
    }
    if (rerolls < 2 && run.gold >= shop.rerollCost + 14) {
      if (!rerollShop(run)) return;
      rerolls++;
      continue;
    }
    return;
  }
}

/** « Viser les forges » : que des 1, sur le dé qui en a déjà le plus, tant que la forge et l'or le permettent. */
function onesForge(run) {
  for (;;) {
    let best = null;
    run.dice.forEach((d, slot) => {
      const ones = d.faces.filter((f) => f === 1 || f === 0).length;
      if (ones >= 6 || (best && ones <= best.ones)) return;
      const weak = d.faces.findIndex((f) => f !== 1 && f !== 0 && f !== 5);
      best = { ones, slot, face: weak >= 0 ? weak : d.faces.findIndex((f) => f !== 1 && f !== 0) };
    });
    if (!best || !forgeSetFace(run, best.slot, best.face, 1)) return;
    TEL.faces++;
  }
}

function smartForge(run) {
  if (STRAT.forge === 'as') return onesForge(run);
  // 1. Incrustation d'un trait utile sur le meilleur dé sans trait.
  const offers = run.forge?.traitOffers ?? [];
  const ranked = [...offers].sort((a, b) => TRAIT_W[b] - TRAIT_W[a]);
  for (const t of STRAT.forge === 'sanstrait' ? [] : ranked) {
    if (TRAIT_W[t] < 0.15) break;
    if (t === 'ecorche' && run.maxHp < 50) continue;
    const price = forgeTraitPrice(run, t);
    if (run.gold < price + 3) continue;
    let slot = -1;
    let bestS = -1;
    run.dice.forEach((d, i) => {
      if (d.trait) return;
      const s = dieScore(d.faces);
      if (s > bestS) {
        bestS = s;
        slot = i;
      }
    });
    if (slot >= 0 && forgeApplyTrait(run, slot, t)) break;
  }
  if (STRAT.forge === 'sansretaille') return;
  // 2. Retailles : une face faible vers 1 (ou 5 si le dé a déjà trois as).
  for (let k = 0; k < 3; k++) {
    if (run.gold < forgePrice(run) + 4) return;
    let pick = null;
    run.dice.forEach((d, slot) => {
      const ones = d.faces.filter((f) => f === 1).length;
      const target = ones >= 3 ? 5 : 1;
      d.faces.forEach((f, face) => {
        if (f === 0 || f === 1 || f === target) return;
        const gain = FACE_W[target] - FACE_W[f];
        if (gain > 0 && (!pick || gain > pick.gain)) pick = { slot, face, value: target, gain };
      });
    });
    if (!pick) return;
    const p = pick;
    if (!forgeSetFace(run, p.slot, p.face, p.value)) return;
    TEL.faces++;
  }
}

function smartEventChoice(ctx) {
  const { run, mem } = ctx;
  const ev = getEvent(run.event.eventId);
  let bestI = -1;
  let bestV = -Infinity;
  ev.choices.forEach((ch, i) => {
    if (ch.available && !ch.available(run)) return;
    let sum = 0;
    const samples = 6;
    for (let s = 0; s < samples; s++) {
      const clone = structuredClone(run);
      try {
        ch.apply(clone, createRng((run.seed * 31 + s * 7919 + i) >>> 0));
      } catch {
        sum -= 1000;
        continue;
      }
      clone.hp = Math.max(1, Math.min(clone.maxHp, clone.hp));
      clone.gold = Math.max(0, clone.gold);
      sum += stateValue(clone, mem);
    }
    const v = sum / samples;
    if (v > bestV + 0.01) {
      bestV = v;
      bestI = i;
    }
  });
  return bestI;
}

const CURSE_COST = { bustDamage: 3, enemyStrength: 3.5, noFiole: 4, halfGold: 1.5, sealed: 5 };

function smartCursed(run) {
  const st = run.cursed;
  if (!st) return false;
  const def = RUN_CURSES[st.curseId];
  const curseCost = def ? CURSE_COST[def.kind] * def.value * def.combats * (def.kind === 'noFiole' || def.kind === 'sealed' ? 1 : 0.5) : 0;
  let v = st.offer.kind === 'relic' ? relicValue(run, st.offer.refId) : 6;
  if (st.offer.kind === 'relic' && run.relics.length >= run.relicSlots) {
    const w = weakestRelic(run);
    v -= w ? w.value + 2 : 99;
  }
  const hpOk = run.hp >= run.maxHp * 0.55;
  const take = hpOk && v - curseCost > 2;
  if (take && st.offer.kind === 'relic' && run.relics.length >= run.relicSlots) freeRelicSlot(run);
  return take;
}

function smartSanctuary(run) {
  const curses = run.runCurses?.length ?? 0;
  if (run.hp < run.maxHp * 0.6 && sanctuaryChoose(run, 'heal')) return;
  if (curses > 0 && sanctuaryChoose(run, 'purge')) return;
  if (!sanctuaryChoose(run, 'fiole')) sanctuaryChoose(run, 'heal');
}

/** Tripot : estime la chance de gagner par quelques parties jouées sur des copies, puis mise. */
function chooseStake(ctx) {
  const { run } = ctx;
  const g = run.gamble;
  if (!g || g.stakes.length === 0 || run.gold < 8) return -1;
  const samples = 10;
  let wins = 0;
  for (let s = 0; s < samples; s++) {
    const clone = structuredClone(run);
    clone.rngState = (run.rngState ^ (0x9e3779b9 * (s + 1))) >>> 0;
    if (!startGamble(clone, 0)) return -1;
    const sub = { ...ctx, run: clone, rec: { ...ctx.rec, combats: [], gambles: { won: 0, lost: 0 } }, budget: { actions: 0 } };
    try {
      playCombat(sub);
    } catch {
      return -1;
    }
    if (clone.combat?.phase === 'won') wins++;
  }
  const p = wins / samples;
  if (p >= 0.75) return g.stakes.length - 1;
  if (p >= 0.55) return Math.min(1, g.stakes.length - 1);
  return -1;
}

// ───────────────────────────── Tour isolé (analyse des dés) ─────────────────────────────

/**
 * Joue UN tour isolé (sans ennemi, sans malédiction, Catacombes) avec ces dés, politique du bot
 * malin en mode « tour » (espérance pure, sans plafond). Utilise la partie de taverne avec une
 * cible infinie : pas de tour ennemi, Farkle = tour perdu.
 */
export function isolatedTurn(dice, seed) {
  const meta = simMeta(0);
  const run = newRun(meta, { seed });
  run.dice = dice.map((d, i) => ({ ...d, uid: `iso${i}`, faces: [...d.faces] }));
  run.gold = 1;
  run.gamble = { stakes: [1], target: Number.MAX_SAFE_INTEGER, result: null, lastStake: 0 };
  run.phase = 'gamble';
  if (!startGamble(run, 0)) throw new Error('tour isolé : partie impossible');
  let firstRollBust = false;
  let guard = 0;
  for (;;) {
    const c = run.combat;
    if (guard++ > 200) throw new Blocked('tour isolé interminable');
    if (c.phase === 'busted') {
      if (c.turn.rolls === 1) firstRollBust = true;
      return { points: 0, mult: 0, damage: 0, bust: true, firstRollBust, combos: c.turn.combos.map((x) => x.kind) };
    }
    if (c.phase !== 'selecting') {
      const ev = c.lastEvents.find((e) => e.kind === 'bank');
      return {
        points: ev?.points ?? c.turn.points,
        mult: (ev?.mult ?? c.turn.mult) * (ev?.xmult ?? c.turn.xmult),
        damage: c.lastDamage ?? 0,
        bust: false,
        firstRollBust,
        combos: c.turn.combos.map((x) => x.kind),
      };
    }
    const d = decideTurn(run, 'turn');
    if (!d) throw new Blocked('tour isolé sans sélection');
    for (const die of c.dice) if (die.state === 'held') toggleHold(run, die.slot);
    for (const s of d.slots) toggleHold(run, s);
    if (d.action === 'roll') rollAgain(run);
    else bank(run);
  }
}

/** Instance de dé à partir d'une déf (ou Dé d'os), trait optionnel imposé. */
export function dieInstance(defId, trait, uid = 'x') {
  const def = DICE[defId] ?? DICE.os;
  const inst = { uid, defId: def.id, faces: [...def.faces] };
  const t = trait ?? def.trait;
  if (t) inst.trait = t;
  return inst;
}

/** Remplace le premier Dé d'os de la run (sinon le slot 0) par ce dé. */
export function giveDie(run, defId, trait) {
  const slot = Math.max(
    0,
    run.dice.findIndex((d) => d.defId === 'os'),
  );
  run.dice[slot] = dieInstance(defId, trait, `gift-${defId}-${trait ?? ''}`);
}

/**
 * Ajoute une relique de départ dans un emplacement supplémentaire : on mesure la valeur propre de la relique,
 * pas le coût d'opportunité d'un emplacement. Elle n'est jamais vendue (GIFT_PREFIX).
 */
export function giveRelic(run, relicId) {
  run.relicSlots += 1;
  run.relics.push({ uid: `${GIFT_PREFIX}${relicId}`, defId: relicId, counter: 0 });
}

// Mode Aventure (prototype, pré-prod) : 2 à 4 joueurs, ensemble, contre des boss qui s'enchaînent.
// Module pur (sans DOM). La partie est un état du moteur (js/game.js, dés de l'app, mode Pouvoirs) avec un
// champ `adventure` ; les règles du Farkle ne changent pas.
//  - Combat : chaque point encaissé (par n'importe quel joueur) blesse le boss ; il faut l'abattre avant la fin
//    de sa dernière manche. Chaque boss a sa règle (armure, bouclier, rage, régénération).
//  - Boss vaincu : récompense. Chaque joueur, à son tour, choisit un dé pipé parmi 3 et remplace l'un de ses
//    6 dés (ou garde les siens). Le niveau de l'équipe monte.
//  - Boss suivant : scores remis à zéro, pouvoirs « 1× par partie » de nouveau disponibles.
//  - Défaite : manches épuisées. Victoire : tous les boss vaincus.
// Tout est dérivé du journal du combat (log) : « Annuler » reste juste.
import * as G from './game.js';
import { POWERS, POWER_IDS, drawPowers, powerColor } from './powers.js';

export const MIN = 2;
export const MAX = 4;
export const OFFERS = 3; // dés pipés proposés à chaque joueur après une victoire

/**
 * Les boss, dans l'ordre. hp : points de vie pour 2 joueurs (× joueurs / 2) ; rounds : manches pour l'abattre.
 * rule : armor (chaque encaissement −n), shield (un encaissement sous n ne blesse pas), rage (« rien ne
 * marque » le soigne de n), regen (il regagne n PV à chaque nouvelle manche).
 */
export const BOSSES = [
  { id: 'rat', name: 'Le Rat des caves', hp: 1500, rounds: 5, rules: [] },
  { id: 'bandit', name: 'Le Bandit de grand chemin', hp: 2000, rounds: 5, rules: [{ type: 'rage', n: 150 }] },
  { id: 'chevalier', name: 'Le Chevalier noir', hp: 2500, rounds: 5, rules: [{ type: 'armor', n: 50 }] },
  { id: 'sorciere', name: 'La Sorcière des marais', hp: 3000, rounds: 5, rules: [{ type: 'regen', n: 200 }] },
  { id: 'troll', name: 'Le Troll du pont', hp: 3500, rounds: 5, rules: [{ type: 'shield', n: 300 }] },
  { id: 'dragon', name: 'Le Dragon', hp: 4500, rounds: 6, rules: [{ type: 'armor', n: 100 }, { type: 'rage', n: 200 }] },
];

/** Texte d'une règle de boss. */
export function ruleText(r) {
  switch (r.type) {
    case 'armor':
      return `Armure : chaque encaissement −${r.n}`;
    case 'shield':
      return `Bouclier : un encaissement sous ${r.n} ne blesse pas`;
    case 'rage':
      return `Rage : « rien ne marque » le soigne de ${r.n}`;
    case 'regen':
      return `Régénération : +${r.n} PV à chaque manche`;
    default:
      return '';
  }
}

/** Pouvoirs qui ont un sens en coopération (le Voleur vole un équipier : exclu). */
export const POOL = POWER_IDS.filter((id) => POWERS[id].kind !== 'steal');

export const isAdventure = (g) => !!g?.adventure;

function clone(x) {
  return JSON.parse(JSON.stringify(x));
}

/** Boss du combat en cours, PV ajustés au nombre de joueurs. */
export function bossOf(state) {
  const a = state.adventure;
  const b = BOSSES[a.stage];
  if (!b) return null;
  return { ...b, maxHp: Math.round((b.hp * state.players.length) / 2 / 50) * 50 };
}

/** Dégâts d'un encaissement de pts points, règles du boss appliquées. */
function hit(boss, pts) {
  let d = pts;
  for (const r of boss.rules) {
    if (r.type === 'shield' && pts < r.n) d = 0;
    if (r.type === 'armor') d -= r.n;
  }
  return Math.max(0, d);
}

/** État du combat : PV restants, dégâts et soins, rejoués dans l'ordre du journal (les soins ne dépassent pas le max). */
export function fightOf(state) {
  const boss = bossOf(state);
  if (!boss) return null;
  const rage = boss.rules.filter((r) => r.type === 'rage').reduce((t, r) => t + r.n, 0);
  const regen = boss.rules.filter((r) => r.type === 'regen').reduce((t, r) => t + r.n, 0);
  let hp = boss.maxHp;
  let dealt = 0;
  let healed = 0;
  let r = 1;
  const heal = (n) => {
    const h = Math.min(n, boss.maxHp - hp);
    hp += h;
    healed += h;
  };
  const upTo = (round) => {
    for (; r < Math.min(round, boss.rounds); r++) if (regen && hp > 0) heal(regen);
  };
  for (const e of state.log ?? []) {
    upTo(e.r);
    if (hp <= 0) break;
    if (e.t === 'bank' || (e.t === 'tdb' && e.pts)) {
      const d = Math.min(hp, hit(boss, e.pts));
      hp -= d;
      dealt += d;
    } else if (e.t === 'farkle' && rage) heal(rage);
  }
  if (hp > 0) upTo(state.round);
  return { boss, hp, dealt, healed, round: Math.min(state.round, boss.rounds), roundsLeft: Math.max(0, boss.rounds - state.round + 1) };
}

/** Dés pipés de chaque joueur, gardés d'un combat à l'autre : [{ id, c }]. */
function partyDice(state) {
  return state.players.map((p) => (p.powers ?? []).map(({ id, c }) => ({ id, c })));
}

/** Nouveau combat : contre le boss `stage`, scores et tours à zéro, dés pipés de l'équipe remis. */
function fight(state, stage) {
  const s = clone(state);
  const dice = partyDice(state);
  s.adventure.stage = stage;
  s.adventure.phase = 'fight';
  s.adventure.reward = null;
  s.phase = 'playing';
  s.round = 1;
  s.current = s.starter;
  s.finalRound = null;
  s.winners = null;
  s.log = [];
  s.turn = { points: 0, diceLeft: s.diceCount, selection: [], rolls: 0, hotDice: 0, aside: [], scored: [], used: [] };
  s.players.forEach((p, i) => {
    p.score = 0;
    p.powers = dice[i].map((d) => ({ ...d, used: false }));
  });
  s.last = { type: 'boss', stage, player: s.current };
  return s;
}

/**
 * Nouvelle aventure. names : 2 à 4 joueurs humains.
 * @returns {object} état du moteur, phase 'playing', premier boss
 */
export function newAdventure({ names, pids = [], guests = [], virtual = true, rng = Math.random }) {
  if (names.length < MIN || names.length > MAX) throw new RangeError(`L'aventure se joue de ${MIN} à ${MAX}.`);
  const base = G.newGame({ names, mode: 'classic', virtual, pids, guests, rng });
  base.mode = 'powers';
  base.target = 1e9; // pas d'objectif : le combat finit quand le boss tombe
  base.players.forEach((p) => (p.powers = []));
  base.adventure = { v: 1, stage: 0, level: 1, phase: 'fight', reward: null, won: [] };
  return fight(base, 0);
}

/** Offres de dés pipés pour un joueur (hors pouvoirs qu'il a déjà). */
function offersFor(state, player, rng) {
  const have = (state.players[player].powers ?? []).map((p) => p.id);
  const exclude = [...POWER_IDS.filter((id) => !POOL.includes(id)), ...have];
  return drawPowers(OFFERS, exclude, rng);
}

/**
 * Après chaque coup (core.act) : boss abattu -> récompenses ; manches épuisées -> défaite. Sinon inchangé.
 * Le moteur ne connaît pas l'objectif (target très haut) : la fin du combat se décide ici.
 */
export function advance(state, rng = Math.random) {
  if (!isAdventure(state) || state.adventure.phase !== 'fight' || state.phase !== 'playing') return state;
  const f = fightOf(state);
  if (!f) return state;
  if (f.hp <= 0) {
    const s = clone(state);
    const a = s.adventure;
    a.won.push({ stage: a.stage, round: s.round, at: Date.now() });
    a.level = a.stage + 2;
    if (a.stage + 1 >= BOSSES.length) {
      a.phase = 'done';
      s.phase = 'over';
      s.winners = s.players.map((_, i) => i);
      s.last = { ...(state.last ?? {}), victory: true };
      return s;
    }
    a.phase = 'reward';
    a.reward = { player: s.starter, offers: offersFor(s, s.starter, rng), pick: null, done: [] };
    s.phase = 'reward';
    s.last = { ...(state.last ?? {}), slain: a.stage };
    return s;
  }
  if (state.round > f.boss.rounds) {
    const s = clone(state);
    s.adventure.phase = 'lost';
    s.phase = 'over';
    s.winners = [];
    s.last = { ...(state.last ?? {}), defeat: true };
    return s;
  }
  return state;
}

/** Récompense : le joueur en cours prend l'une des offres (puis choisit le dé à remplacer). */
export function rewardPick(state, id) {
  const r = state.adventure?.reward;
  if (state.phase !== 'reward' || !r || !r.offers.includes(id)) return state;
  const s = clone(state);
  s.adventure.reward.pick = s.adventure.reward.pick === id ? null : id;
  s.last = null;
  return s;
}

/**
 * Dé imposé pour un dé pipé : avec les vrais dés, chaque pouvoir va sur le dé de sa matière (noir
 * d'obsidienne, gris de marbre, jaune d'ambre), comme dans le mode Pouvoirs. Dés de l'app : libre (null).
 */
export function slotFor(state, id) {
  return state.virtual ? null : powerColor(id) ?? null;
}

/** Récompense : le dé pipé choisi remplace le dé c du joueur (un pouvoir déjà là est remplacé). */
export function rewardPlace(state, c, rng = Math.random) {
  const r = state.adventure?.reward;
  if (state.phase !== 'reward' || !r?.pick || !Number.isInteger(c) || c < 0 || c >= state.diceCount) return state;
  const forced = slotFor(state, r.pick);
  if (forced != null && c !== forced) return state;
  const s = clone(state);
  const p = s.players[r.player];
  const old = (p.powers ?? []).find((x) => x.c === c)?.id ?? null;
  p.powers = [...(p.powers ?? []).filter((x) => x.c !== c), { id: r.pick, c, used: false }].sort((a, b) => a.c - b.c);
  s.last = { type: 'reward', player: r.player, id: r.pick, c, replaced: old };
  return nextReward(s, rng);
}

/** Récompense : le joueur garde ses dés. */
export function rewardSkip(state, rng = Math.random) {
  if (state.phase !== 'reward' || !state.adventure?.reward) return state;
  const s = clone(state);
  s.last = { type: 'reward', player: s.adventure.reward.player, id: null };
  return nextReward(s, rng);
}

function nextReward(s, rng) {
  const r = s.adventure.reward;
  r.done.push(r.player);
  const next = (r.player + 1) % s.players.length;
  if (r.done.includes(next)) return fight(s, s.adventure.stage + 1);
  r.player = next;
  r.offers = offersFor(s, next, rng);
  r.pick = null;
  return s;
}

/** Même équipe, aventure recommencée au premier boss, dés ordinaires. */
export function restart(state, rng = Math.random) {
  return newAdventure({ names: state.players.map((p) => p.name), pids: state.players.map((p) => p.pid ?? null), guests: state.players.map((p) => !!p.guest), virtual: !!state.virtual, rng });
}

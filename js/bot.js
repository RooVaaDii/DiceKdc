// Joueurs de l'app (bots) : décident, un geste à la fois, ce qu'un joueur ferait. Module pur (sans DOM).
// Chaque appel à nextMove rend le prochain geste : { fn, args } (nom d'une fonction de game.js), ou null.
import * as G from './game.js';
import { scoreDice } from './rules.js';
import { POWERS, KEEP, RARITY_ORDER, STEAL, scorePowered } from './powers.js';

/** Tempéraments : « risk » multiplie les seuils où le bot encaisse. */
export const BOT_LEVELS = {
  prudent: { label: 'Prudent', risk: 0.6 },
  ruse: { label: 'Rusé', risk: 1 },
  hardi: { label: 'Téméraire', risk: 1.7 },
};
export const BOT_LEVEL_IDS = Object.keys(BOT_LEVELS);
export const BOT_NAMES = ['Gaspard', 'Anselme', 'Hermeline', 'Guillaume', 'Mathurin', 'Perrine', 'Jehan'];

/** Joueur qui doit agir (tirage des pouvoirs ou partie). */
export function actor(state) {
  if (!state) return -1;
  if (state.phase === 'draft') return state.draft?.player ?? -1;
  if (state.phase === 'playing') return state.current;
  return -1;
}

/** Tempérament du bot qui doit jouer, ou null (un humain, ou partie finie). */
export function botToPlay(state) {
  const i = actor(state);
  return i >= 0 ? state.players[i]?.bot ?? null : null;
}

// Points d'un choix de dés (mêmes règles que la partie, pouvoirs compris).
function scoreOf(state, dice) {
  if (G.isPowers(state)) return scorePowered(dice, (c) => G.powerOf(state, state.current, c)?.id ?? null);
  return scoreDice(dice.map((d) => d.v));
}

// Seuils où l'on encaisse plutôt que de relancer n dés (jeu « raisonnable » au Farkle).
const BANK_AT = { 1: 300, 2: 300, 3: 400, 4: 1000, 5: 2500, 6: Infinity };
// Valeur espérée de garder des dés pour relancer : plus il en reste, mieux c'est.
const REROLL_WORTH = { 1: 60, 2: 75, 3: 120, 4: 190, 5: 300, 6: 520 };

/** Choix des dés à garder et décision : encaisser ou relancer. */
export function plan(state) {
  const t = state.turn;
  const roll = t.roll ?? [];
  const n = roll.length;
  let bestKeep = null; // meilleur choix pour relancer
  let bestBank = null; // meilleur choix pour encaisser (le plus de points)
  for (let m = 1; m < 1 << n; m++) {
    const dice = roll.filter((_, i) => m & (1 << i));
    const r = scoreOf(state, dice);
    if (!r.valid) continue;
    const left = t.diceLeft - dice.length;
    const next = left === 0 ? state.diceCount : left;
    const keepVal = r.points + REROLL_WORTH[next];
    if (!bestKeep || keepVal > bestKeep.val) bestKeep = { dice, pts: r.points, next, val: keepVal };
    if (!bestBank || r.points > bestBank.pts || (r.points === bestBank.pts && dice.length > bestBank.dice.length)) bestBank = { dice, pts: r.points, next };
  }
  if (!bestKeep) return null;

  const me = state.players[state.current];
  const level = BOT_LEVELS[me.bot] ?? BOT_LEVELS.ruse;
  const others = state.players.filter((_, i) => i !== state.current).map((p) => p.score);
  const top = Math.max(0, ...others);
  const bankTotal = t.points + bestBank.pts;
  const keepTotal = t.points + bestKeep.pts;
  let bank;
  if (state.finalRound) {
    // dernier tour : il faut dépasser le meneur, sinon autant tout risquer
    bank = me.score + bankTotal > top;
  } else if (me.score + bankTotal >= state.target) {
    bank = true; // atteindre l'objectif
  } else {
    // en retard sur un meneur proche du but : on prend plus de risques
    const behind = Math.max(0, top - me.score) / state.target;
    const urgency = top >= state.target * 0.7 ? 1 + Math.min(0.8, behind * 1.5) : 1;
    bank = keepTotal >= BANK_AT[bestKeep.next] * level.risk * urgency;
  }
  const choice = bank ? bestBank : bestKeep;
  return { colors: choice.dice.map((d) => d.c).sort((a, b) => a - b), bank };
}

/** Prochain geste du bot qui doit jouer (null si ce n'est pas à un bot). */
export function nextMove(state) {
  if (!botToPlay(state)) return null;
  if (state.phase === 'draft') return draftMove(state);
  const me = state.players[state.current];
  const t = state.turn;

  // Voleur : dès qu'un adversaire a de quoi être volé
  if (G.isPowers(state)) {
    const thief = me.powers?.find((p) => POWERS[p.id].kind === 'steal' && !p.used);
    const victim = G.stealTarget(state);
    if (thief && victim >= 0 && state.players[victim].score >= STEAL) return { fn: 'togglePower', args: [thief.id] };
  }
  if (!t.roll) return { fn: 'rollDice', args: [] };

  if (!G.rollScores(state)) {
    // rien ne marque : un pouvoir qui change le lancer, puis un pouvoir qui sauve, sinon tant pis
    const fix = fixingPower(state);
    if (fix) return fix;
    const res = G.rescues(state);
    const pick = res.find((p) => p.id === 'sorciere') ?? res.find((p) => p.id === 'ange' && p.save >= 300) ?? res.find((p) => p.id === 'mendiant') ?? res.find((p) => p.id === 'ange');
    if (pick) return { fn: 'rescue', args: [pick.id] };
    return { fn: 'farkle', args: [] };
  }

  const p = plan(state);
  const want = new Set(p.colors);
  const have = G.selectionColors(state);
  const extra = have.find((c) => !want.has(c));
  if (extra !== undefined) return { fn: 'toggleRolled', args: [extra] };
  const missing = p.colors.find((c) => !have.includes(c));
  if (missing !== undefined) return { fn: 'toggleRolled', args: [missing] };
  return p.bank ? { fn: 'bank', args: [] } : { fn: 'keepAndReroll', args: [] };
}

// Pouvoirs qui transforment un lancer perdu : Plombé (face 1), Héraut (6 → 1, 2 → 5), Tricheur, Dame Fortune.
function fixingPower(state) {
  const me = state.players[state.current];
  const ok = (id) => me.powers?.some((p) => p.id === id) && !G.powerSpent(state, state.current, id);
  if (ok('plombe') && G.rolledDieOf(state, 'plombe')) return { fn: 'playPower', args: ['plombe', 1] };
  const her = ok('heraut') && G.rolledDieOf(state, 'heraut');
  if (her && (her.v === 6 || her.v === 2)) return { fn: 'playPower', args: ['heraut'] };
  if (ok('tricheur') && G.rolledDieOf(state, 'tricheur')) return { fn: 'playPower', args: ['tricheur'] };
  if (ok('fortune')) return { fn: 'playPower', args: ['fortune'] };
  return null;
}

// Tirage : garde les 3 pouvoirs les plus rares, puis valide.
function draftMove(state) {
  const d = state.draft;
  if (d.marks.length < KEEP) {
    const rank = (id) => RARITY_ORDER.indexOf(POWERS[id].rarity);
    const best = d.hand.filter((id) => !d.marks.includes(id) && !G.draftClash(state, id)).sort((a, b) => rank(b) - rank(a))[0];
    return { fn: 'draftToggle', args: [best] };
  }
  return { fn: 'draftConfirm', args: [] };
}

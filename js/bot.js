// Joueurs de l'app (bots) : décident, un geste à la fois, ce qu'un joueur ferait. Module pur (sans DOM).
// Chaque appel à nextMove rend le prochain geste : { fn, args } (nom d'une fonction de game.js), ou null.
import * as G from './game.js';
import { scoreDice } from './rules.js';
import { POWERS, KEEP, RARITY_ORDER, STEAL, scorePowered } from './powers.js';

/**
 * Tempéraments, du plus facile au plus joueur.
 *   risk    multiplie les seuils où le bot encaisse ; first : il encaisse dès ce total, sans calculer (Novice)
 *   fion    cri « Fion » (dés de l'app) : réaction entre `from` et `to` ms après l'arrêt des dés, part des paires
 *           qu'il laisse passer (`miss`) et des lancers sans paire où il crie quand même (`wrong`)
 * Un état enregistré peut porter un tempérament inconnu ici (autre version) : il joue alors comme le Rusé.
 */
export const BOT_LEVELS = {
  novice: { label: 'Novice', risk: 1, first: 200, fion: { from: 1900, to: 2500, miss: 0.7, wrong: 0 } },
  prudent: { label: 'Prudent', risk: 0.6, fion: { from: 1200, to: 2300, miss: 0.08, wrong: 0 } },
  ruse: { label: 'Rusé', risk: 1, fion: { from: 1150, to: 2200, miss: 0.06, wrong: 0 } },
  hardi: { label: 'Téméraire', risk: 1.7, fion: { from: 1150, to: 2200, miss: 0.14, wrong: 0.03 } },
};
const levelOf = (p) => BOT_LEVELS[p?.bot] ?? BOT_LEVELS.ruse;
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
/**
 * Seuil pour n dés. À 3 dés de l'app, « Fion » se joue : 5 lancers sur 12 font une paire, qui rapporte un brelan au
 * lanceur s'il la crie le premier et lui coûte le tour sinon. Plus il y a d'autres joueurs, plus on encaisse tôt.
 */
const bankAt = (state, n) => (n === 3 && state.virtual && !state.campaign ? FION_BANK_AT[state.players.length > 2 ? 1 : 0] : BANK_AT[n]);
const FION_BANK_AT = [450, 350]; // à deux, à plusieurs (400 sans Fion)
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
  const level = levelOf(me);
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
  } else if (level.first) {
    bank = bankTotal >= level.first;
  } else {
    // en retard sur un meneur proche du but : on prend plus de risques
    const behind = Math.max(0, top - me.score) / state.target;
    const urgency = top >= state.target * 0.7 ? 1 + Math.min(0.8, behind * 1.5) : 1;
    bank = keepTotal >= bankAt(state, bestKeep.next) * level.risk * urgency;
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

/* ------------------------------------------------------------------ */
/* « Fion » : le cri des bots                                          */
/* ------------------------------------------------------------------ */

/** Dés arrêtés, il en reste 3 : temps laissé à toute la table pour crier avant qu'un bot ne joue. Le même avec ou
 *  sans paire : l'attente ne dit rien du lancer. */
export const FION_WAIT = 2600;

/** Temps à ajouter après l'arrêt des dés avant le geste du bot qui joue : FION_WAIT quand on peut crier, sinon 0. */
export function fionWait(state) {
  return state?.virtual && G.canCallFion(state) ? FION_WAIT : 0;
}

/** Hasard (0 … 1) d'un joueur pour un lancer, tiré de la graine de la partie : le même à chaque redessin. */
function drawOf(state, i, salt) {
  let h = Math.imul((state.seed ^ 0x9e3779b9) + i * 0x5bd1e995 + salt * 0x27d4eb2f, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13), 0x2545f491);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** Joueurs déjà punis d'un cri à tort pendant ce tour : ils se taisent. */
function hushed(state) {
  const out = new Set();
  for (let k = (state.log?.length ?? 0) - 1; k >= 0; k--) {
    const e = state.log[k];
    if (e.t === 'fion-wrong') out.add(e.p);
    else if (e.t === 'bank' || e.t === 'farkle' || e.t === 'tdb') break;
  }
  return out;
}

/**
 * Le premier bot qui criera « Fion » sur ce lancer : { by, ms } (ms après l'arrêt des dés), ou null si aucun ne crie.
 * À jouer par G.fion(state, by) si le lancer est toujours là, rien de choisi, une fois ce temps passé.
 */
export function fionCry(state) {
  if (!state?.virtual || !G.canCallFion(state)) return null;
  const pair = G.fionFace(state) != null;
  const quiet = hushed(state);
  let first = null;
  state.players.forEach((p, i) => {
    if (!p.bot || quiet.has(i)) return;
    const f = levelOf(p).fion;
    // sans paire : seul un autre joueur se trompe (−500), jamais le lanceur sur son propre tour
    if (pair ? drawOf(state, i, 1) < f.miss : i === state.current || drawOf(state, i, 1) >= f.wrong) return;
    const ms = Math.round(f.from + drawOf(state, i, 2) * (f.to - f.from));
    if (!first || ms < first.ms) first = { by: i, ms };
  });
  return first;
}

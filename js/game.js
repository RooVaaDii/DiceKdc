// Logique de partie — fonctions pures : (état, …) -> nouvel état. Aucune dépendance au DOM.
import { scoreDice } from './rules.js';

export const TARGETS = [1500, 2000, 3000, 4000];
export const DICE_COUNTS = [5, 6];
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

const clone = (o) => JSON.parse(JSON.stringify(o));

function freshTurn(diceCount) {
  return { points: 0, diceLeft: diceCount, selection: [], rolls: 0, hotDice: 0, aside: [] };
}

/**
 * @param {{names:string[], starter:number, target:number, diceCount:number}} cfg
 */
export function newGame({ names, starter = 0, target = 2000, diceCount = 6 }) {
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) throw new RangeError('Il faut de 2 à 6 joueurs.');
  if (!TARGETS.includes(target)) throw new RangeError('Objectif invalide.');
  if (!DICE_COUNTS.includes(diceCount)) throw new RangeError('Nombre de dés invalide.');
  if (starter < 0 || starter >= names.length) throw new RangeError('Premier joueur invalide.');
  return {
    v: 1,
    id: newId(),
    startedAt: Date.now(),
    phase: 'playing',
    target,
    diceCount,
    players: names.map((name, i) => ({
      name: cleanName(name, i),
      score: 0,
      turns: 0,
      farkles: 0,
      bestTurn: 0,
    })),
    starter,
    current: starter,
    round: 1,
    finalRound: null, // { by: index du joueur qui a atteint l'objectif }
    turn: freshTurn(diceCount),
    last: null, // dernier évènement, pour l'affichage { type, player, points }
    winners: null,
    log: [], // journal des tours : { r: manche, p: joueur, t: 'bank'|'farkle', pts, total }
  };
}

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function cleanName(name, i) {
  const n = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 18);
  return n || `Joueur ${i + 1}`;
}

export function selectionInfo(state) {
  return scoreDice(state.turn.selection);
}

export function canAddDie(state) {
  return state.phase === 'playing' && state.turn.selection.length < state.turn.diceLeft;
}

export function addDie(state, value) {
  if (!canAddDie(state)) return state;
  const s = clone(state);
  s.turn.selection.push(value);
  s.turn.selection.sort((a, b) => a - b);
  s.last = null;
  return s;
}

export function removeDie(state, index) {
  if (state.phase !== 'playing' || index < 0 || index >= state.turn.selection.length) return state;
  const s = clone(state);
  s.turn.selection.splice(index, 1);
  s.last = null;
  return s;
}

export function clearSelection(state) {
  if (state.phase !== 'playing' || state.turn.selection.length === 0) return state;
  const s = clone(state);
  s.turn.selection = [];
  s.last = null;
  return s;
}

/** Points du tour si le joueur encaisse maintenant (sélection comprise). */
export function pendingPoints(state) {
  const info = selectionInfo(state);
  return state.turn.points + (info.valid ? info.points : 0);
}

/** Nombre de dés à relancer si le joueur continue avec la sélection actuelle. */
export function diceAfterKeep(state) {
  const left = state.turn.diceLeft - state.turn.selection.length;
  return left === 0 ? state.diceCount : left;
}

export function canContinue(state) {
  return state.phase === 'playing' && selectionInfo(state).valid;
}

export const canBank = canContinue;

/** Met de côté la sélection et relance les dés restants (ou tous, si tous ont marqué). */
export function keepAndReroll(state) {
  if (!canContinue(state)) return state;
  const s = clone(state);
  const info = selectionInfo(state);
  s.turn.points += info.points;
  s.turn.diceLeft -= s.turn.selection.length;
  s.turn.rolls++;
  // dés mis de côté, posés sur le tapis (reprennent tous la main si tous ont marqué)
  s.turn.aside = [...(s.turn.aside ?? []), { dice: s.turn.selection.slice(), pts: info.points }];
  if (s.turn.diceLeft === 0) {
    s.turn.diceLeft = s.diceCount;
    s.turn.hotDice++;
    s.turn.aside = [];
  }
  s.turn.selection = [];
  s.last = {
    type: s.turn.diceLeft === s.diceCount ? 'hot' : 'keep',
    player: s.current,
    points: info.points,
    dice: state.turn.selection.slice(),
    combos: info.combos.map(({ label, points, dice }) => ({ label, points, dice })),
  };
  return s;
}

/** Encaisse les points du tour (sélection comprise) et passe au joueur suivant. */
export function bank(state) {
  if (!canBank(state)) return state;
  const s = clone(state);
  const gained = pendingPoints(state);
  const info = selectionInfo(state);
  const p = s.players[s.current];
  p.score += gained;
  p.turns++;
  p.bestTurn = Math.max(p.bestTurn, gained);
  s.last = {
    type: 'bank',
    player: s.current,
    points: gained,
    dice: state.turn.selection.slice(),
    combos: info.combos.map(({ label, points, dice }) => ({ label, points, dice })),
  };
  (s.log ??= []).push({ r: s.round, p: s.current, t: 'bank', pts: gained, total: p.score });
  if (!s.finalRound && p.score >= s.target) {
    s.finalRound = { by: s.current };
    s.last.reached = true;
  }
  return endTurn(s);
}

/** Rien ne marque : les points du tour sont perdus. */
export function farkle(state) {
  if (state.phase !== 'playing') return state;
  const s = clone(state);
  const p = s.players[s.current];
  p.turns++;
  p.farkles++;
  s.last = { type: 'farkle', player: s.current, points: s.turn.points };
  (s.log ??= []).push({ r: s.round, p: s.current, t: 'farkle', pts: s.turn.points, total: p.score });
  return endTurn(s);
}

function endTurn(s) {
  const n = s.players.length;
  const next = (s.current + 1) % n;
  if (s.finalRound && next === s.starter) {
    s.phase = 'over';
    s.winners = computeWinners(s.players);
    s.turn = freshTurn(s.diceCount);
    return s;
  }
  if (next === s.starter) s.round++;
  s.current = next;
  s.turn = freshTurn(s.diceCount);
  return s;
}

export function computeWinners(players) {
  const top = Math.max(...players.map((p) => p.score));
  return players.map((p, i) => (p.score === top ? i : -1)).filter((i) => i >= 0);
}

/** Joueurs qui doivent encore jouer leur dernier tour (vide hors dernier tour). */
export function lastTurnQueue(state) {
  if (!state.finalRound || state.phase !== 'playing') return [];
  const out = [];
  for (let i = state.current; i !== state.starter; i = (i + 1) % state.players.length) out.push(i);
  return out;
}

/** Classement : score décroissant, rang partagé en cas d'égalité. */
export function ranking(players) {
  const order = players.map((p, i) => ({ ...p, index: i })).sort((a, b) => b.score - a.score || a.index - b.index);
  let rank = 0;
  let prev = null;
  order.forEach((p, k) => {
    if (p.score !== prev) rank = k + 1;
    prev = p.score;
    p.rank = rank;
  });
  return order;
}

/** Revanche : mêmes joueurs et réglages, le joueur suivant commence. */
export function rematch(state) {
  return newGame({
    names: state.players.map((p) => p.name),
    starter: (state.starter + 1) % state.players.length,
    target: state.target,
    diceCount: state.diceCount,
  });
}

/** Moyenne de points par tour joué (0 si aucun tour). */
export function average(p) {
  return p.turns ? Math.round(p.score / p.turns) : 0;
}

// Logique de partie — fonctions pures : (état, …) -> nouvel état. Aucune dépendance au DOM.
import { scoreDice } from './rules.js';
import { POWERS, HAND, KEEP, REROLLS, STEAL, BEGGAR, drawPowers, scorePowered, angelSave, usuryBonus } from './powers.js';

export const TARGETS = [1500, 2000, 3000, 4000, 6000, 10000];
export const DICE_COUNTS = [5, 6];
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const MODES = ['classic', 'powers'];

const clone = (o) => JSON.parse(JSON.stringify(o));

function freshTurn(diceCount) {
  // selection : valeurs (classique) ou { c: couleur, v: valeur } (pouvoirs)
  // scored : couleurs ayant marqué pendant le tour ; used : pouvoirs « 1× par tour » déjà utilisés
  return { points: 0, diceLeft: diceCount, selection: [], rolls: 0, hotDice: 0, aside: [], scored: [], used: [] };
}

/**
 * @param {{names:string[], starter:number, target:number, diceCount:number}} cfg
 */
export function newGame({ names, starter = 0, target = 2000, diceCount = 6, mode = 'classic', rng = Math.random }) {
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) throw new RangeError('Il faut de 2 à 6 joueurs.');
  if (!TARGETS.includes(target)) throw new RangeError('Objectif invalide.');
  if (!DICE_COUNTS.includes(diceCount)) throw new RangeError('Nombre de dés invalide.');
  if (starter < 0 || starter >= names.length) throw new RangeError('Premier joueur invalide.');
  if (!MODES.includes(mode)) throw new RangeError('Mode de jeu invalide.');
  const powers = mode === 'powers';
  return {
    v: 1,
    id: newId(),
    startedAt: Date.now(),
    phase: powers ? 'draft' : 'playing',
    mode,
    draft: powers ? draftFor(starter, rng) : null,
    target,
    diceCount,
    players: names.map((name, i) => ({
      name: cleanName(name, i),
      score: 0,
      turns: 0,
      farkles: 0,
      bestTurn: 0,
      ...(powers ? { powers: [] } : {}),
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

export const isPowers = (state) => state.mode === 'powers';

/** Valeurs des dés de la sélection (quel que soit le mode). */
export const selectionValues = (state) => state.turn.selection.map((d) => (typeof d === 'number' ? d : d.v));
/** Couleurs des dés de la sélection (mode pouvoirs). */
export const selectionColors = (state) => (isPowers(state) ? state.turn.selection.map((d) => d.c) : []);

/** Pouvoir attaché à une couleur de dé, pour un joueur. */
export function powerOf(state, player, color) {
  return state.players[player]?.powers?.find((p) => p.c === color) ?? null;
}

export function selectionInfo(state) {
  if (!isPowers(state)) return { ...scoreDice(state.turn.selection), tags: [] };
  return scorePowered(state.turn.selection, (c) => powerOf(state, state.current, c)?.id ?? null);
}

/** Couleurs des dés encore en main (pas mis de côté pendant ce tour). */
export function handColors(state) {
  const aside = new Set((state.turn.aside ?? []).flatMap((g) => g.colors ?? []));
  return Array.from({ length: state.diceCount }, (_, c) => c).filter((c) => !aside.has(c));
}

/** Dé de couleur qu'on peut encore ajouter à la sélection. */
export function colorFree(state, c) {
  return canAddDie(state) && handColors(state).includes(c) && !selectionColors(state).includes(c);
}

export function canAddDie(state) {
  return state.phase === 'playing' && state.turn.selection.length < state.turn.diceLeft;
}

export function addDie(state, value, color) {
  if (!canAddDie(state) || !Number.isInteger(value) || value < 1 || value > 6) return state;
  if (isPowers(state) && !colorFree(state, color)) return state;
  const s = clone(state);
  if (isPowers(state)) {
    s.turn.selection.push({ c: color, v: value });
    s.turn.selection.sort((a, b) => a.v - b.v || a.c - b.c);
  } else {
    s.turn.selection.push(value);
    s.turn.selection.sort((a, b) => a - b);
  }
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

/** Points du tour si le joueur encaisse maintenant (sélection comprise, bonus de l'Usurier compris). */
export function pendingPoints(state) {
  return bankGain(state).total;
}

/** Détail de l'encaissement : { total, bonus } (bonus : Usurier). */
export function bankGain(state) {
  const info = selectionInfo(state);
  const base = state.turn.points + (info.valid ? info.points : 0);
  let bonus = 0;
  if (isPowers(state) && info.valid) {
    const usurer = state.players[state.current].powers?.find((p) => p.id === 'usurier');
    const scored = new Set([...(state.turn.scored ?? []), ...selectionColors(state)]);
    if (usurer && scored.has(usurer.c)) bonus = usuryBonus(base);
  }
  return { total: base + bonus, bonus };
}

/** Résumé d'une mise de côté pour l'affichage (animations). */
function keptSummary(state, info) {
  return {
    dice: selectionValues(state),
    colors: isPowers(state) ? selectionColors(state) : null,
    combos: info.combos.map(({ label, points, dice }) => ({ label, points, dice })),
    tags: info.tags ?? [],
  };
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
  const group = { dice: selectionValues(state), pts: info.points };
  if (isPowers(state)) {
    group.colors = selectionColors(state);
    s.turn.scored = [...new Set([...(s.turn.scored ?? []), ...group.colors])];
  }
  s.turn.aside = [...(s.turn.aside ?? []), group];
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
    ...keptSummary(state, info),
  };
  return s;
}

/** Encaisse les points du tour (sélection comprise) et passe au joueur suivant. */
export function bank(state) {
  if (!canBank(state)) return state;
  const s = clone(state);
  const { total: gained, bonus } = bankGain(state);
  const info = selectionInfo(state);
  const p = s.players[s.current];
  p.score += gained;
  p.turns++;
  p.bestTurn = Math.max(p.bestTurn, gained);
  s.last = {
    type: 'bank',
    player: s.current,
    points: gained,
    ...keptSummary(state, info),
    ...(bonus ? { bonus } : {}),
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
export function rematch(state, rng = Math.random) {
  return newGame({
    names: state.players.map((p) => p.name),
    starter: (state.starter + 1) % state.players.length,
    target: state.target,
    diceCount: state.diceCount,
    mode: state.mode ?? 'classic',
    rng,
  });
}

/** Moyenne de points par tour joué (0 si aucun tour). */
export function average(p) {
  return p.turns ? Math.round(p.score / p.turns) : 0;
}

/* ------------------------------------------------------------------ */
/* Mode « Pouvoirs » : tirage en début de partie                       */
/* ------------------------------------------------------------------ */

function draftFor(player, rng) {
  return { player, hand: drawPowers(HAND, [], rng), marks: [], colors: {}, rerolls: 0 };
}

function freeColor(state, exceptId, rng, from = null) {
  const d = state.draft;
  const taken = new Set(Object.entries(d.colors).filter(([id]) => id !== exceptId).map(([, c]) => c));
  const free = Array.from({ length: state.diceCount }, (_, c) => c).filter((c) => !taken.has(c));
  if (!free.length) return null;
  if (from === null) return free[Math.floor(rng() * free.length)];
  for (let k = 1; k <= state.diceCount; k++) {
    const c = (from + k) % state.diceCount;
    if (free.includes(c)) return c;
  }
  return from;
}

/** Garde / rend un pouvoir du tirage (3 au plus). Un pouvoir gardé reçoit un dé de couleur libre. */
export function draftToggle(state, id, rng = Math.random) {
  const d = state.draft;
  if (state.phase !== 'draft' || !d.hand.includes(id)) return state;
  const s = clone(state);
  const sd = s.draft;
  if (sd.marks.includes(id)) {
    sd.marks = sd.marks.filter((m) => m !== id);
    delete sd.colors[id];
  } else {
    if (sd.marks.length >= KEEP) return state;
    sd.marks.push(id);
    sd.colors[id] = freeColor(s, id, rng);
  }
  s.last = null;
  return s;
}

/** Passe le pouvoir gardé au dé de couleur libre suivant. */
export function draftColor(state, id) {
  const d = state.draft;
  if (state.phase !== 'draft' || !d.marks.includes(id)) return state;
  const s = clone(state);
  s.draft.colors[id] = freeColor(s, id, Math.random, d.colors[id]);
  s.last = null;
  return s;
}

export function canDraftReroll(state) {
  const d = state.draft;
  return state.phase === 'draft' && rerollsLeft(state) > 0 && d.marks.length >= 1 && d.marks.length <= KEEP - 1;
}

/** Relances du tirage encore permises (anciennes parties : « rerolled » booléen). */
export function rerollsLeft(state) {
  const d = state.draft;
  if (!d) return 0;
  return REROLLS - (d.rerolls ?? (d.rerolled ? REROLLS : 0));
}

/** Relance (2 fois au plus) les pouvoirs non gardés : il faut en avoir verrouillé 1 ou 2. */
export function draftReroll(state, rng = Math.random) {
  if (!canDraftReroll(state)) return state;
  const s = clone(state);
  const d = s.draft;
  const fresh = drawPowers(HAND - d.marks.length, d.hand, rng);
  d.hand = d.hand.map((id) => (d.marks.includes(id) ? id : fresh.shift() ?? id));
  d.rerolls = (d.rerolls ?? 0) + 1;
  s.last = { type: 'draft-reroll', player: d.player };
  return s;
}

/** Valide les 3 pouvoirs du joueur ; au suivant, ou début de la partie. */
export function draftConfirm(state, rng = Math.random) {
  const d = state.draft;
  if (state.phase !== 'draft' || d.marks.length !== KEEP) return state;
  const s = clone(state);
  s.players[d.player].powers = d.marks.map((id) => ({ id, c: d.colors[id], used: false }));
  const next = (d.player + 1) % s.players.length;
  if (next === s.starter) {
    s.phase = 'playing';
    s.draft = null;
    s.last = { type: 'draft-done', player: s.current };
  } else {
    s.draft = draftFor(next, rng);
    s.last = { type: 'draft-next', player: next };
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Mode « Pouvoirs » : en jeu                                          */
/* ------------------------------------------------------------------ */

/** Pouvoirs qui peuvent sauver le tour quand rien ne marque. */
export function rescues(state) {
  if (!isPowers(state) || state.phase !== 'playing') return [];
  const hand = handColors(state);
  return (state.players[state.current].powers ?? [])
    .filter((p) => POWERS[p.id].kind === 'rescue' && !powerSpent(state, state.current, p.id))
    .filter((p) => p.id === 'mendiant' || hand.includes(p.c))
    .filter((p) => p.id !== 'ange' || angelSave(state.turn.points) > 0)
    .map((p) => ({ ...p, save: p.id === 'ange' ? angelSave(state.turn.points) : p.id === 'mendiant' ? BEGGAR : 0 }));
}

/** Rien ne marque, mais l'Ange gardien ou la Sorcière intervient. */
export function rescue(state, id) {
  const r = rescues(state).find((p) => p.id === id);
  if (!r) return state;
  const s = clone(state);
  const p = s.players[s.current];
  if (POWERS[id].perTurn) s.turn.used = [...(s.turn.used ?? []), id];
  else p.powers.find((x) => x.id === id).used = true;
  if (id === 'sorciere') {
    s.turn.selection = [];
    s.turn.aside = [];
    s.turn.diceLeft = s.diceCount;
    s.turn.rolls++;
    s.last = { type: 'rescue', id, player: s.current, points: s.turn.points };
    return s;
  }
  // Ange gardien (tout le tour) ou Mendiant : encaissé.
  p.score += r.save;
  p.turns++;
  p.bestTurn = Math.max(p.bestTurn, r.save);
  s.last = { type: 'bank', player: s.current, points: r.save, rescue: id, dice: [], colors: null, combos: [], tags: [] };
  (s.log ??= []).push({ r: s.round, p: s.current, t: 'bank', pts: r.save, total: p.score, save: id });
  if (!s.finalRound && p.score >= s.target) {
    s.finalRound = { by: s.current };
    s.last.reached = true;
  }
  return endTurn(s);
}

/** Pouvoir à usage limité (Tricheur, Plombé) : marque comme utilisé, ou rend disponible. */
export function togglePower(state, id) {
  if (!isPowers(state) || state.phase !== 'playing') return state;
  const pw = state.players[state.current].powers?.find((p) => p.id === id);
  if (!pw) return state;
  const kind = POWERS[id].kind;
  const s = clone(state);
  let on;
  if (kind === 'turn') {
    const used = s.turn.used ?? [];
    on = !used.includes(id);
    s.turn.used = on ? [...used, id] : used.filter((u) => u !== id);
  } else if (kind === 'game') {
    const p = s.players[s.current].powers.find((x) => x.id === id);
    on = !p.used;
    p.used = on;
  } else if (kind === 'steal') {
    const p = s.players[s.current].powers.find((x) => x.id === id);
    const victim = stealTarget(state);
    if (p.used || victim < 0) return state;
    const pts = Math.min(STEAL, s.players[victim].score);
    p.used = true;
    s.players[victim].score -= pts;
    const me = s.players[s.current];
    me.score += pts;
    (s.log ??= []).push({ r: s.round, p: s.current, t: 'steal', from: victim, pts, total: me.score });
    s.last = { type: 'steal', id, player: s.current, from: victim, points: pts };
    if (!s.finalRound && me.score >= s.target) {
      s.finalRound = { by: s.current };
      s.last.reached = true;
    }
    return s;
  } else return state;
  s.last = { type: 'power', id, on, player: s.current };
  return s;
}

/** Victime du Voleur : le meneur parmi les autres joueurs (-1 si personne n'a de points). */
export function stealTarget(state) {
  let best = -1;
  state.players.forEach((p, i) => {
    if (i !== state.current && p.score > 0 && (best < 0 || p.score > state.players[best].score)) best = i;
  });
  return best;
}

/** Un pouvoir est-il épuisé (pour ce tour ou la partie) ? */
export function powerSpent(state, player, id) {
  const pw = state.players[player]?.powers?.find((p) => p.id === id);
  if (!pw) return false;
  const kind = POWERS[id].kind;
  if (kind === 'turn' || POWERS[id].perTurn) return player === state.current && (state.turn.used ?? []).includes(id);
  return (kind === 'game' || kind === 'rescue' || kind === 'steal') && pw.used;
}

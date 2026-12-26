// Logique de partie — fonctions pures : (état, …) -> nouvel état. Aucune dépendance au DOM.
import { scoreDice } from './rules.js';
import { POWERS, HAND, KEEP, REROLLS, STEAL, BEGGAR, drawHand, DIE_STYLES, POWER_DIE, powerColor, scorePowered, angelSave, usuryBonus } from './powers.js';

export const TARGETS = [1500, 2000, 3000, 4000, 6000, 10000];
export const DICE_COUNTS = [5, 6];
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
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
export function newGame({ names, starter = 0, target = 2000, diceCount = 6, mode = 'classic', virtual = false, bots = [], pids = [], guests = [], heads = [], rng = Math.random }) {
  if (names.length < MIN_PLAYERS || names.length > MAX_PLAYERS) throw new RangeError('Il faut de 2 à 10 joueurs.');
  if (!TARGETS.includes(target)) throw new RangeError('Objectif invalide.');
  if (!DICE_COUNTS.includes(diceCount)) throw new RangeError('Nombre de dés invalide.');
  if (starter < 0 || starter >= names.length) throw new RangeError('Premier joueur invalide.');
  if (!MODES.includes(mode)) throw new RangeError('Mode de jeu invalide.');
  const powers = mode === 'powers';
  if (bots.some(Boolean)) virtual = true; // les bots lancent les dés de l'app
  return {
    v: 1,
    id: newId(),
    startedAt: Date.now(),
    phase: powers ? 'draft' : 'playing',
    mode,
    // virtual : l'app lance les dés (sinon on joue avec de vrais dés). seed : hasard des lancers, gardé dans
    // l'état pour qu'« Annuler » ne permette pas de relancer autrement.
    ...(virtual ? { virtual: true, seed: Math.floor(rng() * 2 ** 32) >>> 0 } : {}),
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
      ...(bots[i] ? { bot: bots[i] } : {}), // joueur de l'app : son tempérament
      // profil partagé (trophées) : identifiant connu, ou invité sans profil (nom laissé vide)
      ...(!bots[i] && typeof pids[i] === 'string' && pids[i] ? { pid: pids[i] } : {}),
      ...(!bots[i] && guests[i] ? { guest: true } : {}),
      // tête de joueur (img/heads/<id>.webp) : partagée avec la table
      ...(typeof heads[i] === 'string' && /^[a-z]{2,16}$/.test(heads[i]) ? { head: heads[i] } : {}),
    })),
    starter,
    current: starter,
    round: 1,
    finalRound: null, // { by: index du joueur qui a atteint l'objectif }
    turn: freshTurn(diceCount),
    last: null, // dernier évènement, pour l'affichage { type, player, points }
    winners: null,
    log: [], // journal des tours : { r: manche, p: joueur, t: 'bank'|'farkle'|'steal'|'tdb'|'fion'|'fion-wrong', pts, total }
  };
}

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function cleanName(name, i) {
  const n = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 18);
  return n || `Joueur ${i + 1}`;
}

/* État reçu d'une table : il peut contenir n'importe quoi. Les écrans l'affichent à travers tidy : hors des noms (échappés
   à l'affichage), plus aucune chaîne ne porte de quoi sortir d'un texte ou d'un attribut HTML. */
const RISKY = /[<>&"'`]/;
const RISKY_ALL = /[<>&"'`]/g;
const tidied = new WeakMap(); // état -> version sûre (les états ne sont jamais modifiés sur place)

function tidyValue(v, key) {
  if (typeof v === 'string') return key === 'name' || !RISKY.test(v) ? v : v.replace(RISKY_ALL, '');
  if (!v || typeof v !== 'object') return v;
  let out = null;
  for (const k of Object.keys(v)) {
    const safeKey = RISKY.test(k) ? k.replace(RISKY_ALL, '') : k;
    const next = tidyValue(v[k], Array.isArray(v) ? key : k);
    if (next === v[k] && safeKey === k) continue;
    out ??= Array.isArray(v) ? v.slice() : { ...v };
    if (safeKey !== k) delete out[k];
    out[safeKey] = next;
  }
  return out ?? v;
}

/** État sûr à écrire dans du HTML ; le même objet s'il l'est déjà. */
export function tidy(state) {
  if (!state || typeof state !== 'object') return state;
  let t = tidied.get(state);
  if (!t) tidied.set(state, (t = tidyValue(state, '')));
  return t;
}

export const isPowers = (state) => state.mode === 'powers';

/** Valeurs des dés de la sélection (quel que soit le mode). */
export const selectionValues = (state) => state.turn.selection.map((d) => (typeof d === 'number' ? d : d.v));
/** Couleurs des dés de la sélection (mode pouvoirs, ou dés de l'app). */
export const selectionColors = (state) => state.turn.selection.filter((d) => typeof d === 'object').map((d) => d.c);
/** Chaque dé est suivi individuellement (sa couleur) : mode pouvoirs, ou dés lancés par l'app. */
export const tracked = (state) => isPowers(state) || !!state.virtual;

/** Pouvoir attaché à une couleur de dé, pour un joueur. */
export function powerOf(state, player, color) {
  return state.players[player]?.powers?.find((p) => p.c === color) ?? null;
}

export function selectionInfo(state) {
  if (!isPowers(state)) return { ...scoreDice(selectionValues(state)), tags: [] };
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
    colors: tracked(state) ? selectionColors(state) : null,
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
  if (state.virtual && !state.turn.roll) return state;
  const s = clone(state);
  const info = selectionInfo(state);
  s.turn.points += info.points;
  s.turn.diceLeft -= s.turn.selection.length;
  s.turn.rolls++;
  // dés mis de côté, posés sur le tapis (reprennent tous la main si tous ont marqué)
  const group = { dice: selectionValues(state), pts: info.points };
  if (tracked(state)) {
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
  if (s.virtual) throwDice(s);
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
  // k : relances du tour ; left : dés qui restaient à lancer ; hot : mains pleines (statistiques de style, js/stats.js)
  const left = state.turn.diceLeft - state.turn.selection.length;
  (s.log ??= []).push({ r: s.round, p: s.current, t: 'bank', pts: gained, total: p.score, k: state.turn.rolls, left: left > 0 ? left : state.diceCount, hot: state.turn.hotDice + (left > 0 ? 0 : 1) });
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
  (s.log ??= []).push({ r: s.round, p: s.current, t: 'farkle', pts: s.turn.points, total: p.score, k: state.turn.rolls, hot: state.turn.hotDice });
  return endTurn(s);
}

/* ------------------------------------------------------------------ */
/* « Trou de bite » : 2-2, 4-4, 6-6 au premier lancer des 6 dés         */
/* ------------------------------------------------------------------ */
// À la table, le premier qui le crie gagne. Le lanceur : il rejoue (ce lancer ne marque rien).
// Un autre joueur : +250 à son score, et le tour du lanceur s'arrête (rien ne marque).

export const TDB_BONUS = 250;
const TDB_FACES = '224466';

/**
 * La règle peut-elle jouer maintenant ? Premier lancer du tour, 6 dés, rien de gardé.
 * Dés de l'app : le lancer est exactement 2, 2, 4, 4, 6, 6. Vrais dés : l'app ne voit pas le lancer,
 * on la propose tant que rien n'est gardé au premier lancer.
 */
export function canTdb(state) {
  if (state?.phase !== 'playing' || state.diceCount !== 6) return false;
  const t = state.turn;
  if (t.rolls !== 0 || t.aside.length || t.hotDice || t.points) return false;
  if (!state.virtual) return t.selection.length === 0;
  if (!t.roll || t.roll.length !== 6) return false;
  return t.roll.map((d) => d.v).sort((a, b) => a - b).join('') === TDB_FACES;
}

/** Applique la règle : `by` est le joueur qui l'a dit en premier. */
export function tdb(state, by) {
  if (!canTdb(state) || !Number.isInteger(by) || by < 0 || by >= state.players.length) return state;
  const s = clone(state);
  const roller = s.current;
  if (by === roller) {
    // le lanceur rejoue : nouveau premier lancer (les pouvoirs déjà joués ce tour le restent)
    s.turn = { ...freshTurn(s.diceCount), used: s.turn.used ?? [] };
    if (s.virtual) throwDice(s);
    s.last = { type: 'tdb', player: roller, by, reroll: true };
    (s.log ??= []).push({ r: s.round, p: roller, t: 'tdb', by, pts: 0, total: s.players[roller].score });
    return s;
  }
  const w = s.players[by];
  w.score += TDB_BONUS;
  const p = s.players[roller];
  p.turns++;
  p.farkles++;
  s.last = { type: 'tdb', player: roller, by, points: TDB_BONUS };
  (s.log ??= []).push({ r: s.round, p: by, t: 'tdb', by, from: roller, pts: TDB_BONUS, total: w.score });
  if (!s.finalRound && w.score >= s.target) {
    s.finalRound = { by };
    s.last.reached = true;
  }
  return endTurn(s);
}

/* ------------------------------------------------------------------ */
/* « Fion » : il reste 3 dés, le lancer fait une paire                 */
/* ------------------------------------------------------------------ */
// Règle orale. Le premier qui le crie : le lanceur change le 3e dé pour faire un brelan (main chaude) ;
// un autre joueur : tout est perdu pour le lanceur (comme « rien ne marque »).

/** Face de la paire d'un lancer de 3 dés (2 dés pareils, le 3e différent), sinon null. */
function pairOf(roll) {
  const v = roll.map((d) => d.v).sort((a, b) => a - b);
  if (v.length !== 3 || (v[0] === v[1] && v[1] === v[2])) return null;
  return v[0] === v[1] ? v[0] : v[1] === v[2] ? v[1] : null;
}

/**
 * La règle peut-elle jouer ? Il reste 3 dés en main (des dés ont déjà été mis de côté), rien de choisi.
 * Dés de l'app : le lancer fait une paire. Vrais dés : l'app ne voit pas le lancer, on la propose.
 */
export function canFion(state) {
  if (state?.phase !== 'playing') return false;
  const t = state.turn;
  if (t.diceLeft !== 3 || state.diceCount <= 3 || t.selection.length) return false;
  if (!t.rolls && !t.hotDice) return false;
  if (!state.virtual) return true;
  return !!t.roll && t.roll.length === 3 && pairOf(t.roll) != null;
}

/**
 * Peut-on crier « Fion » (même à tort) ? Il reste 3 dés après un lancer, rien de choisi. Hors campagne.
 * Dés de l'app : vrai aussi sans paire (crier à tort est puni, voir fionWrong).
 */
export function canCallFion(state) {
  if (state?.phase !== 'playing' || state.campaign) return false;
  const t = state.turn;
  if (t.diceLeft !== 3 || state.diceCount <= 3 || t.selection.length) return false;
  if (!t.rolls && !t.hotDice) return false;
  return !state.virtual || (!!t.roll && t.roll.length === 3);
}

/** Pénalité d'un autre joueur qui crie « Fion » sans paire. */
export const FION_WRONG = 500;

/**
 * « Fion » crié sans paire (dés de l'app : vérifié ; vrais dés : la table le dit). Tous ceux qui l'ont crié sont punis :
 * chaque autre joueur perd 500 points (pas sous 0) ; le lanceur, rien ne marque, son tour est perdu (sinon il continue).
 * @param {number|number[]} by celui, ou ceux, qui ont crié
 */
export function fionWrong(state, by) {
  if (!canCallFion(state)) return state;
  const all = [...new Set([].concat(by))];
  if (!all.length || all.some((i) => !Number.isInteger(i) || i < 0 || i >= state.players.length)) return state;
  if (state.virtual && pairOf(state.turn.roll) != null) return state;
  const roller = state.current;
  const s = clone(state);
  const fined = all
    .filter((i) => i !== roller)
    .map((i) => {
      const w = s.players[i];
      const lost = Math.min(FION_WRONG, w.score);
      w.score -= lost;
      (s.log ??= []).push({ r: s.round, p: i, t: 'fion-wrong', pts: lost, total: w.score });
      return { p: i, pts: lost };
    });
  s.last = { type: 'fion', player: roller, by: all.includes(roller) ? roller : fined[0].p, wrong: true, ...(all.length > 1 ? { all: fined } : {}) };
  recheckFinal(s);
  if (!all.includes(roller)) {
    s.last.penalty = fined[0].pts;
    return s;
  }
  const p = s.players[roller];
  p.turns++;
  p.farkles++;
  s.last.points = s.turn.points;
  (s.log ??= []).push({ r: s.round, p: roller, t: 'farkle', fion: roller, wrong: true, pts: s.turn.points, total: p.score, k: state.turn.rolls, hot: state.turn.hotDice });
  return endTurn(s);
}

/** Face de la paire à compléter (dés de l'app), sinon null. */
export const fionFace = (state) => (state.virtual && state.turn.roll ? pairOf(state.turn.roll) : null);

/**
 * Applique la règle : `by` l'a dit en premier. Vrais dés et lanceur : `face` est la face de la paire.
 */
export function fion(state, by, face) {
  if (state?.virtual && !state.campaign && canCallFion(state) && pairOf(state.turn.roll) == null) return fionWrong(state, by);
  if (!canFion(state) || !Number.isInteger(by) || by < 0 || by >= state.players.length) return state;
  const roller = state.current;
  if (by === roller) {
    const v = state.virtual ? pairOf(state.turn.roll) : face;
    if (!Number.isInteger(v) || v < 1 || v > 6) return state;
    const s = clone(state);
    // les 3 dés font un brelan, gardés : main chaude, on relance tout
    if (s.virtual) s.turn.roll = s.turn.roll.map((d) => ({ ...d, v }));
    const colors = handColors(s);
    s.turn.selection = tracked(s) ? colors.map((c) => ({ c, v })) : [v, v, v];
    const next = keepAndReroll(s);
    if (next === s) return state;
    next.last = { ...next.last, type: 'fion', player: roller, by, face: v, hot: next.turn.diceLeft === next.diceCount };
    (next.log ??= []).push({ r: next.round, p: roller, t: 'fion', by, face: v, pts: 0, total: next.players[roller].score });
    return next;
  }
  const s = clone(state);
  const p = s.players[roller];
  p.turns++;
  p.farkles++;
  s.last = { type: 'fion', player: roller, by, points: s.turn.points };
  (s.log ??= []).push({ r: s.round, p: roller, t: 'farkle', fion: by, pts: s.turn.points, total: p.score, k: state.turn.rolls, hot: state.turn.hotDice });
  return endTurn(s);
}

/** Campagne : le joueur passe son tour sans jouer (héros à terre). Pas de statistiques. */
export function passTurn(state) {
  if (state.phase !== 'playing') return state;
  const s = clone(state);
  s.last = { type: 'pass', player: s.current };
  return endTurn(s);
}

/**
 * Des points viennent d'être perdus (« Fion » à tort, Voleur) : plus personne à l'objectif, le dernier tour est annulé et
 * la partie continue (`last.undone`). Un autre joueur y est encore : le dernier tour reste, à son nom.
 */
function recheckFinal(s) {
  if (!s.finalRound || s.players[s.finalRound.by].score >= s.target) return;
  const by = s.players.findIndex((p) => p.score >= s.target);
  s.finalRound = by < 0 ? null : { by };
  if (by < 0) s.last.undone = true;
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

/**
 * Qui commence la revanche : le gagnant (commencer est un handicap, les autres jouent leur dernier tour en sachant
 * le score à battre). Égalité, ou partie arrêtée sans gagnant : le joueur suivant, comme avant.
 */
export function rematchStarter(state) {
  const w = state.winners ?? [];
  const n = state.players.length;
  return w.length === 1 && Number.isInteger(w[0]) && w[0] >= 0 && w[0] < n ? w[0] : (state.starter + 1) % n;
}

/** Revanche : mêmes joueurs et réglages (Classique, Pouvoirs et duel) ; rematchStarter dit qui commence. */
export function rematch(state, rng = Math.random) {
  return newGame({
    names: state.players.map((p) => p.name),
    starter: rematchStarter(state),
    target: state.target,
    diceCount: state.diceCount,
    mode: state.mode ?? 'classic',
    virtual: !!state.virtual,
    bots: state.players.map((p) => p.bot ?? null),
    pids: state.players.map((p) => p.pid ?? null),
    guests: state.players.map((p) => !!p.guest),
    heads: state.players.map((p) => p.head ?? null),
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
  return { player, hand: drawHand(HAND, [], DIE_STYLES, rng), marks: [], colors: {}, rerolls: 0 };
}

// Couleurs préférées au tirage : noir (0), gris (1), jaune (4), les dés spéciaux de la table.
export const PREFERRED_COLORS = [0, 1, 4];

function freeColor(state, exceptId, rng, from = null) {
  const d = state.draft;
  const taken = new Set(Object.entries(d.colors).filter(([id]) => id !== exceptId).map(([, c]) => c));
  const free = Array.from({ length: state.diceCount }, (_, c) => c).filter((c) => !taken.has(c));
  if (!free.length) return null;
  if (from === null) {
    const pref = free.filter((c) => PREFERRED_COLORS.includes(c));
    const pool = pref.length ? pref : free;
    return pool[Math.floor(rng() * pool.length)];
  }
  for (let k = 1; k <= state.diceCount; k++) {
    const c = (from + k) % state.diceCount;
    if (free.includes(c)) return c;
  }
  return from;
}

/** Le pouvoir ne peut pas être gardé : son dé (sa matière) porte déjà un pouvoir gardé. Une main d'avant
 *  cette règle, où l'on ne pourrait plus finir, reste permise (dé libre). */
export function draftClash(state, id) {
  const d = state?.draft;
  if (!d || d.marks.includes(id) || !POWER_DIE[id]) return false;
  const taken = new Set(d.marks.map((m) => POWER_DIE[m]));
  if (!taken.has(POWER_DIE[id])) return false;
  const open = new Set(d.hand.filter((h) => !d.marks.includes(h) && POWER_DIE[h] && !taken.has(POWER_DIE[h])).map((h) => POWER_DIE[h]));
  return open.size >= KEEP - d.marks.length;
}

/** Garde / rend un pouvoir du tirage (3 au plus). Un pouvoir gardé va sur son dé (POWER_DIE) : un par dé. */
export function draftToggle(state, id, rng = Math.random) {
  const d = state.draft;
  if (state.phase !== 'draft' || !d.hand.includes(id)) return state;
  const s = clone(state);
  const sd = s.draft;
  if (sd.marks.includes(id)) {
    sd.marks = sd.marks.filter((m) => m !== id);
    delete sd.colors[id];
  } else {
    if (sd.marks.length >= KEEP || draftClash(state, id)) return state;
    sd.marks.push(id);
    const c = powerColor(id);
    sd.colors[id] = Number.isInteger(c) && c < s.diceCount && !Object.values(sd.colors).includes(c) ? c : freeColor(s, id, rng);
  }
  s.last = null;
  return s;
}

/** Passe le pouvoir gardé au dé de couleur libre suivant (anciennes mains seulement : sinon chaque pouvoir a son dé). */
export function draftColor(state, id) {
  const d = state.draft;
  if (state.phase !== 'draft' || !d.marks.includes(id)) return state;
  if (d.colors[id] === powerColor(id)) return state;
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
  const taken = new Set(d.marks.map((m) => POWER_DIE[m]));
  const fresh = drawHand(HAND - d.marks.length, d.hand, DIE_STYLES.filter((x) => !taken.has(x)), rng);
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
    if (s.virtual) throwDice(s);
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
    if (s.finalRound) recheckFinal(s);
    else if (me.score >= s.target) {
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

/* ------------------------------------------------------------------ */
/* Dés de l'app (sans dés physiques)                                   */
/* ------------------------------------------------------------------ */

/** Hasard des lancers, tiré de l'état (mulberry32) : rejouable à l'identique après « Annuler ». */
function nextRandom(s) {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const d6 = (s) => 1 + Math.floor(nextRandom(s) * 6);

/** Lance tous les dés en main (mutation d'un état déjà cloné). */
function throwDice(s) {
  s.turn.roll = handColors(s).map((c) => ({ c, v: d6(s) }));
  s.turn.selection = [];
}

/** Dés de l'app : lance les dés en main (début du tour). */
export function rollDice(state) {
  if (!state.virtual || state.phase !== 'playing' || state.turn.roll) return state;
  const s = clone(state);
  throwDice(s);
  s.last = { type: 'roll', player: s.current };
  return s;
}

/** Vrais dés, rien n'est encore joué (ni dé saisi, ni tour) : la partie peut passer aux dés de l'app. */
export function canUseAppDice(state) {
  if (state?.phase !== 'playing' || state.virtual || state.campaign) return false;
  const t = state.turn;
  return !(state.log ?? []).length && !t.rolls && !t.points && !t.hotDice && !t.selection.length && !(t.aside ?? []).length && state.players.every((p) => !p.turns && !p.score);
}

/** Passe la partie aux dés de l'app : joueurs, réglages et pouvoirs gardés. */
export function useAppDice(state, rng = Math.random) {
  if (!canUseAppDice(state)) return state;
  const s = clone(state);
  s.virtual = true;
  s.seed = Math.floor(rng() * 2 ** 32) >>> 0;
  s.last = null;
  return s;
}

/** Dés de l'app : garde / rend un dé du lancer. */
export function toggleRolled(state, c) {
  const roll = state.turn.roll;
  if (!state.virtual || state.phase !== 'playing' || !roll) return state;
  const s = clone(state);
  const i = s.turn.selection.findIndex((d) => d.c === c);
  if (i >= 0) s.turn.selection.splice(i, 1);
  else {
    const d = roll.find((x) => x.c === c);
    if (!d) return state;
    s.turn.selection.push({ c, v: d.v });
    s.turn.selection.sort((a, b) => a.v - b.v || a.c - b.c);
  }
  s.last = null;
  return s;
}

/** Dés de l'app : le lancer contient-il au moins un dé (ou une combinaison) qui marque ? */
export function rollScores(state) {
  const roll = state.turn.roll;
  if (!roll) return true;
  const n = roll.length;
  for (let m = 1; m < 1 << n; m++) {
    const sel = roll.filter((_, i) => m & (1 << i));
    const r = isPowers(state)
      ? scorePowered(sel, (c) => powerOf(state, state.current, c)?.id ?? null)
      : scoreDice(sel.map((d) => d.v));
    if (r.valid) return true;
  }
  return false;
}

/** Dé du lancer qui porte ce pouvoir (et n'est pas déjà gardé), ou null. */
export function rolledDieOf(state, id) {
  const pw = state.players[state.current]?.powers?.find((p) => p.id === id);
  if (!pw || !state.turn.roll) return null;
  if (selectionColors(state).includes(pw.c)) return null;
  return state.turn.roll.find((d) => d.c === pw.c) ?? null;
}

/**
 * Dés de l'app : joue un pouvoir sur le lancer. Tricheur (relance son dé), Héraut (face opposée),
 * Plombé (face au choix : face), Dame Fortune (relance tout le lancer).
 */
export function playPower(state, id, face) {
  if (!state.virtual || state.phase !== 'playing' || !state.turn.roll || powerSpent(state, state.current, id)) return state;
  const kind = POWERS[id]?.kind;
  if (id === 'fortune') {
    if (!state.players[state.current].powers?.some((p) => p.id === id)) return state;
  } else if (!rolledDieOf(state, id)) return state;
  const s = clone(state);
  const pw = s.players[s.current].powers.find((p) => p.id === id);
  const die = s.turn.roll.find((d) => d.c === pw.c);
  const before = die ? die.v : null;
  if (id === 'tricheur') die.v = d6(s);
  else if (id === 'heraut') die.v = 7 - die.v;
  else if (id === 'plombe') {
    if (!Number.isInteger(face) || face < 1 || face > 6) return state;
    die.v = face;
  } else if (id === 'fortune') throwDice(s);
  else return state;
  if (kind === 'turn') s.turn.used = [...(s.turn.used ?? []), id];
  else pw.used = true;
  if (id !== 'fortune') s.turn.selection = s.turn.selection.filter((d) => d.c !== pw.c);
  s.last = { type: 'power', id, on: true, player: s.current, c: pw.c, from: before, to: die ? die.v : null };
  return s;
}

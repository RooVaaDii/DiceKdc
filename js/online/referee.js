// Duel en ligne : l'arbitre. Module pur (sans DOM, sans horloge ni hasard propres : `now` et `rnd` sont passés),
// utilisé par l'objet Match (scripts/online.js) et testé sous Node (tests/online-referee.test.js).
// Plan : docs/plan-matchmaking.md, 2.2, 2.4, 2.5, 2.7. Contrat : js/online/proto.js.
//
// Le duel (`m`) garde l'état complet de la partie, graine comprise. Avant toute action qui lance des dés, la graine
// est remplacée par 32 bits frais (`rnd`, crypto.getRandomValues côté serveur) : le moteur tire ses dés de cette
// valeur, que personne d'autre ne connaît. Les clients ne reçoivent que la vue publique (publicGame : sans `seed`).
//
// Chaque fonction rend un nouveau duel, sans toucher à celui reçu.
import * as G from '../game.js';
import { gameStats } from '../stats.js';
import { PROTO, PLAYERS, TARGET, T, ACTIONS, ANYONE, TAUNTS, MATCH, END, resultId } from './proto.js';

/** Dés d'un duel (D2). */
export const DICE = 6;

const clone = (o) => JSON.parse(JSON.stringify(o));
const both = (f) => Array.from({ length: PLAYERS }, (_, i) => f(i));

/**
 * Nouveau duel, en attente des deux « prêt ».
 * @param {{ id:string, now:number, seats:{pid:string, name:string, head?:string|null, look?:object|null,
 *          trophies:number, ticket:string, since?:number}[] }} o
 */
export function createMatch({ id, now, seats }, t = T) {
  if (!Array.isArray(seats) || seats.length !== PLAYERS) throw new RangeError('Il faut deux places.');
  return {
    v: 1,
    proto: PROTO, // protocole du duel (absent : créé avant PROTO 3), voir outdated
    id,
    created: now,
    phase: MATCH.ready,
    rev: 0,
    n: 0, // manche en cours (1 : première partie, puis revanches)
    seats: seats.map((s) => ({
      pid: s.pid,
      name: s.name,
      head: s.head ?? null,
      look: s.look ?? null,
      trophies: s.trophies,
      level: Number.isFinite(s.level) && s.level >= 1 ? s.level : null, // niveau donné par le Lobby (bannière)
      ticket: s.ticket,
      since: s.since ?? now,
      ready: false,
    })),
    game: null,
    deadline: null,
    fion: null, // fenêtre du « Fion » : { openAt, closeAt, rev, wrong: [false, false] } (voir openFion)
    strikes: both(() => 0),
    gone: both(() => null),
    readyBy: now + t.ready,
    over: null, // { reason, winner, loser, deltas, rematchUntil }
    rematch: both(() => false),
    endedAt: null,
    sweepAt: null,
  };
}

/** Place tenue par ce jeton, ou -1. */
export function seatOf(m, ticket) {
  if (!m || typeof ticket !== 'string' || !ticket) return -1;
  return m.seats.findIndex((s) => s.ticket === ticket);
}

/** État de la partie tel que les clients le voient : tout, sauf la graine des dés. */
export function publicGame(game) {
  if (!game) return null;
  const { seed, ...pub } = game; // eslint-disable-line no-unused-vars
  return pub;
}

/** Fiche publique d'une place (jamais le jeton). */
const pubSeat = (s) => ({ pid: s.pid, name: s.name, head: s.head ?? null, look: s.look ?? null, trophies: s.trophies, level: s.level ?? null });

/** Fenêtre du « Fion » vue d'un client : { in, for } en ms à partir de `now`, ou null (aucune, ou refermée). */
export function fionMsg(m, now) {
  const f = m.phase === MATCH.playing ? m.fion : null;
  if (!f || now >= f.closeAt) return null;
  return { in: Math.max(0, f.openAt - now), for: f.closeAt - Math.max(now, f.openAt) };
}

/** Message `state` pour la place `seat` (null : spectateur, inutilisé en V1). */
export function stateMsg(m, seat, now) {
  const fion = fionMsg(m, now);
  return {
    t: 'state',
    rev: m.rev,
    phase: m.phase,
    game: publicGame(m.game),
    you: seat,
    players: m.seats.map(pubSeat),
    deadline: m.phase === MATCH.playing ? m.deadline : null,
    now,
    gone: [...m.gone],
    strikes: [...m.strikes],
    ...(fion ? { fion } : {}),
  };
}

/** Message `over` (fin de manche ou duel annulé). */
export function overMsg(m) {
  const o = m.over ?? {};
  return {
    t: 'over',
    game: publicGame(m.game),
    reason: o.reason ?? null,
    winner: o.winner ?? null,
    deltas: o.deltas ?? null,
    rematchUntil: o.rematchUntil ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Début, fin                                                          */
/* ------------------------------------------------------------------ */

const rngOf = (rnd) => () => rnd() / 2 ** 32;

function start(m, now, rnd, t) {
  m.n = 1;
  m.game = G.newGame({
    names: m.seats.map((s) => s.name),
    starter: rnd() % PLAYERS, // qui commence : tiré au sort par le serveur
    target: TARGET,
    diceCount: DICE,
    mode: 'classic',
    virtual: true,
    pids: m.seats.map((s) => s.pid),
    heads: m.seats.map((s) => s.head ?? null),
    rng: rngOf(rnd),
  });
  play(m, now, t);
}

// Une manche commence (première partie ou revanche).
function play(m, now, t) {
  m.phase = MATCH.playing;
  m.deadline = now + t.decide;
  m.fion = null;
  m.strikes = both(() => 0);
  m.over = null;
  m.rematch = both(() => false);
  m.endedAt = null;
  m.sweepAt = null;
}

/** Fin de manche. `winner` : place gagnante ou null ; `loser` : place qui perd par forfait (sinon null). */
function end(m, reason, winner, now, t, loser = null) {
  const cancel = reason === END.cancel;
  m.phase = cancel ? MATCH.cancelled : MATCH.over;
  m.deadline = null;
  m.fion = null;
  m.over = {
    reason,
    winner,
    loser,
    deltas: cancel ? both(() => 0) : null, // rempli quand Profiles a noté la manche
    rematchUntil: cancel ? null : now + t.rematch,
  };
  m.rematch = both(() => false);
  m.endedAt = now;
  m.sweepAt = now + (cancel ? 0 : t.rematch) + t.sweep;
  // la note part aussitôt ; si l'objet s'arrête avant la réponse, l'alarme la renvoie (noted efface cette heure)
  if (!cancel) m.retryAt = now + t.retry;
  m.rev++;
}

/**
 * Une app de protocole `proto` revient dans ce duel, commencé avec elle avant une mise à jour du serveur : elle ne peut
 * plus y jouer (« update »). Seulement si le duel est lui-même de ce protocole : sinon, se dire vieux suffirait à
 * annuler un duel mal engagé.
 */
export const outdated = (m, proto) => (m.phase === MATCH.ready || m.phase === MATCH.playing) && proto < PROTO && proto === (m.proto ?? 2);

/** Duel annulé par une mise à jour (outdated) : personne ne perd, rien n'est noté. */
export function cancel(m, now, t = T) {
  const x = clone(m);
  end(x, END.cancel, null, now, t);
  return x;
}

// Fin par le score (le moteur a fini la partie) : un seul gagnant, ou égalité (null).
function endByScore(m, now, t) {
  const w = m.game.winners ?? [];
  end(m, END.score, w.length === 1 ? w[0] : null, now, t);
}

/** Forfait de la place `loser` (abandon, délais, absence) : l'autre gagne, noté 1 contre 0. */
function forfeit(m, loser, reason, now, t) {
  end(m, reason, (loser + 1) % PLAYERS, now, t, loser);
}

/* ------------------------------------------------------------------ */
/* Messages des joueurs                                                */
/* ------------------------------------------------------------------ */

/** `ready` : la place est prête ; les deux prêtes, la partie commence. */
export function ready(m, seat, now, rnd, t = T) {
  if (m.phase !== MATCH.ready || m.seats[seat]?.ready) return { m, changed: false, started: false };
  const x = clone(m);
  x.seats[seat].ready = true;
  x.rev++;
  const go = x.seats.every((s) => s.ready);
  if (go) start(x, now, rnd, t);
  return { m: x, changed: true, started: go };
}

const no = (m, why) => ({ ok: false, m, why });

/**
 * Fenêtre du « Fion » après un lancer de 3 dés, paire ou non (sinon null). `rev` : celui des clients qui ont vu ce
 * lancer ; un cri envoyé avec un rev de là jusqu'à l'actuel est recevable (le lanceur a pu choisir un dé entre-temps).
 */
function openFion(m, now, t) {
  const turn = m.game.turn;
  if (turn.diceLeft !== 3 || turn.roll?.length !== 3) return null;
  return { openAt: now + t.fionIn, closeAt: now + t.fionIn + t.fionFor, rev: m.rev, wrong: both(() => false) };
}

/** La partie sans les dés choisis : le moteur juge un « Fion » comme si rien n'avait été touché. */
const untouched = (g) => (g.turn.selection.length ? { ...g, turn: { ...g.turn, selection: [] } } : g);

/**
 * `do` : une intention du joueur. Refusée si ce n'est pas sa partie, son tour (sauf ANYONE : « Fion », permis aux deux
 * places), le bon `rev`, une action connue, ou si le moteur ne bouge pas (coup illégal). `ended` : la partie vient de
 * finir au score.
 *
 * « Fion » (PROTO 3) : recevable seulement pendant la fenêtre ouverte par un lancer de 3 dés (openFion, ANYONE dans
 * js/online/proto.js) ; le moteur tranche (G.fion). Le premier cri reçu passe : juste, il ferme la fenêtre ; à tort,
 * son auteur ne peut plus crier, et un cri de l'autre parti avant d'en voir le résultat est refusé ('rev').
 */
export function act(m, seat, msg, now, rnd, t = T) {
  if (m.phase !== MATCH.playing || !m.game) return no(m, 'phase');
  const a = msg?.a;
  if (seat !== m.game.current && !ANYONE.includes(a)) return no(m, 'turn');
  const f = m.fion ?? null; // (duel créé avant PROTO 3 : pas de champ)
  const late = a === 'fion' && f && Number.isInteger(msg.rev) && msg.rev >= f.rev && msg.rev < m.rev;
  if (!msg || (msg.rev !== m.rev && !late)) return no(m, 'rev');
  if (!ACTIONS.includes(a)) return no(m, 'action');
  if (f && now < f.closeAt && (a === 'keep' || a === 'bank' || a === 'farkle')) return no(m, 'fion-wait');
  const g = m.game;
  let from = g;
  let next;
  if (a === 'roll' || a === 'keep') {
    from = { ...g, seed: rnd() >>> 0 }; // graine fraîche : le lancer ne dépend d'aucune valeur connue du client
    next = a === 'roll' ? G.rollDice(from) : G.keepAndReroll(from);
  } else if (a === 'fion') {
    if (!f || now < f.openAt || now >= f.closeAt || f.wrong[seat] || !G.canCallFion(untouched(g))) return no(m, 'fion');
    // graine fraîche dans tous les cas : le lanceur qui a raison relance tous les dés (main chaude)
    from = { ...untouched(g), seed: rnd() >>> 0 };
    next = G.fion(from, seat);
  } else if (a === 'toggle') {
    if (!Number.isInteger(msg.c)) return no(m, 'die');
    next = G.toggleRolled(g, msg.c);
  } else if (a === 'bank') next = G.bank(g);
  else {
    // « Rien ne marque » : le moteur ne le vérifie pas, l'arbitre si (D9)
    if (!g.turn.roll) return no(m, 'noroll');
    if (G.rollScores(g)) return no(m, 'scores');
    next = G.farkle(g);
  }
  if (next === from) return no(m, 'illegal');
  const x = clone(m);
  x.game = next;
  x.rev++;
  // Seul le joueur dont c'est le tour remet sa série de délais à 0. Un « Fion » de l'adversaire ne touche à aucune
  // série : ni celle du lanceur, ni la sienne (sinon, crier « Fion » entre deux tours laissés filer éviterait le forfait).
  if (seat === g.current) x.strikes[seat] = 0;
  // L'horloge repart quand des dés sont lancés (lancer, relance, « Fion » juste du lanceur : main chaude) ou que le
  // tour change. « Fion » à tort de l'adversaire (−500, le lanceur continue) : l'échéance du lanceur ne bouge pas.
  const threw = a === 'roll' || a === 'keep' || (a === 'fion' && next.turn.rolls !== g.turn.rolls);
  if (threw || next.current !== g.current) {
    x.fion = threw ? openFion(x, now, t) : null;
    // l'attente du « Fion » ne prend rien sur le temps de décision : il commence à la fermeture de la fenêtre
    x.deadline = (x.fion?.closeAt ?? now) + t.decide;
  } else if (a === 'fion') {
    // crié à tort par l'adversaire : le lanceur garde ses dés choisis, la fenêtre reste ouverte pour lui
    x.game.turn.selection = clone(g.turn.selection);
    x.fion.wrong[seat] = true;
    x.fion.rev = x.rev;
  }
  if (next.phase === 'over') {
    endByScore(x, now, t);
    return { ok: true, m: x, ended: true };
  }
  return { ok: true, m: x, ended: false };
}

/**
 * Provocation (PROTO 2) de la place `seat` : passe-t-elle ? `last` : heure de la dernière provocation acceptée de
 * cette place (null ou undefined : aucune). Il faut un id connu (TAUNTS), une partie en cours ou finie (ni l'attente
 * « prêt », ni un duel annulé) et au moins `t.taunt` depuis la dernière. Ne touche pas au duel : une provocation n'est
 * ni stockée ni comptée dans `rev` ; l'objet Match garde `last` lui-même (attachement de la connexion).
 */
export function taunt(m, seat, id, now, last, t = T) {
  if (!m || (m.phase !== MATCH.playing && m.phase !== MATCH.over)) return { ok: false, why: 'phase' };
  if (!Number.isInteger(seat) || !m.seats[seat]) return { ok: false, why: 'seat' };
  if (typeof id !== 'string' || !TAUNTS.includes(id)) return { ok: false, why: 'id' };
  if (Number.isFinite(last) && now - last < t.taunt) return { ok: false, why: 'soon' };
  return { ok: true };
}

/**
 * `resign` : abandon. Avant que les deux soient prêts, le duel est annulé (rien n'est compté, D11) ;
 * pendant la partie, défaite par forfait. Sans effet après la fin.
 */
export function resign(m, seat, now, t = T) {
  if (m.phase === MATCH.ready) {
    const x = clone(m);
    end(x, END.cancel, null, now, t);
    return { m: x, changed: true, ended: true };
  }
  if (m.phase !== MATCH.playing) return { m, changed: false, ended: false };
  const x = clone(m);
  forfeit(x, seat, END.resign, now, t);
  return { m: x, changed: true, ended: true };
}

/**
 * `rematch` : la place demande la revanche (dans le délai, après une manche jouée). Les deux l'ont demandée :
 * nouvelle partie, le gagnant commence (égalité : l'autre joueur, G.rematchStarter), trophées affichés à jour.
 */
export function askRematch(m, seat, now, rnd, t = T) {
  const o = m.over;
  // la manche précédente doit être notée (deltas) avant d'en commencer une autre
  if (m.phase !== MATCH.over || !o || !o.deltas || !(now <= o.rematchUntil) || m.rematch[seat]) return { m, asked: false, started: false };
  const x = clone(m);
  x.rematch[seat] = true;
  if (!x.rematch.every(Boolean)) return { m: x, asked: true, started: false };
  x.n++;
  // le gagnant du duel commence, forfait et délai dépassé compris (le moteur, lui, n'y voit pas de gagnant)
  x.game = G.rematch({ ...x.game, winners: Number.isInteger(o.winner) ? [o.winner] : [] }, rngOf(rnd));
  play(x, now, t);
  x.rev++;
  return { m: x, asked: true, started: true };
}

/* ------------------------------------------------------------------ */
/* Présence et horloge                                                 */
/* ------------------------------------------------------------------ */

/** La place a une connexion (après `join`) : elle n'est plus absente. */
export function connect(m, seat) {
  if (m.gone[seat] === null) return m;
  const x = clone(m);
  x.gone[seat] = null;
  return x;
}

/** La place n'a plus de connexion : l'absence compte à partir de `now` (si elle ne comptait pas déjà). */
export function disconnect(m, seat, now) {
  if (m.gone[seat] !== null) return m;
  const x = clone(m);
  x.gone[seat] = now;
  return x;
}
// La présence ne fait pas monter `rev` : seules les modifications de la partie le font (une intention envoyée
// pendant qu'un adversaire se reconnecte n'est pas refusée pour ça).

/** Délai dépassé : tour perdu (comme « rien ne marque », last.type 'timeout'), ou forfait au 2e de suite. */
function timeout(m, now, t) {
  const seat = m.game.current;
  m.strikes[seat]++;
  if (m.strikes[seat] >= t.strikes) {
    forfeit(m, seat, END.timeout, now, t);
    return true;
  }
  const g = G.farkle(m.game);
  g.last = { ...g.last, type: 'timeout' };
  m.game = g;
  m.rev++;
  m.fion = null;
  m.deadline = now + t.decide;
  if (g.phase === 'over') {
    endByScore(m, now, t);
    return true;
  }
  return false;
}

/**
 * Échéances arrivées à `now` (appelé par l'alarme) : duel annulé si les deux ne sont pas prêts à temps,
 * forfait d'une place absente depuis T.gone (la première échue), délai de décision dépassé.
 * `ended` : la manche vient de finir (résultat à poster) ou le duel est annulé.
 */
export function tick(m, now, t = T) {
  if (m.phase === MATCH.ready) {
    if (now < m.readyBy) return { m, changed: false, ended: false };
    const x = clone(m);
    end(x, END.cancel, null, now, t);
    return { m: x, changed: true, ended: true };
  }
  if (m.phase !== MATCH.playing) return { m, changed: false, ended: false };
  const due = m.gone
    .map((at, seat) => ({ at, seat }))
    .filter((g) => g.at !== null && g.at + t.gone <= now)
    .sort((a, b) => a.at - b.at || (a.seat === m.game.current ? -1 : b.seat === m.game.current ? 1 : a.seat - b.seat));
  if (due.length) {
    const x = clone(m);
    forfeit(x, due[0].seat, END.gone, now, t);
    return { m: x, changed: true, ended: true };
  }
  if (m.deadline !== null && now >= m.deadline) {
    const x = clone(m);
    const ended = timeout(x, now, t);
    return { m: x, changed: true, ended };
  }
  return { m, changed: false, ended: false };
}

/** La manche est finie, mais Profiles n'a pas encore enregistré son résultat. */
export const unsaved = (m) => m?.phase === MATCH.over && !!m.over && !m.over.deltas;

/** Heure du ménage (null : pas de fin) : un résultat pas encore enregistré garde le duel T.keep après la fin. */
export function sweepDue(m, t = T) {
  if (!m || (m.phase !== MATCH.over && m.phase !== MATCH.cancelled) || m.sweepAt === null) return null;
  return unsaved(m) ? Math.max(m.sweepAt, m.endedAt + t.keep) : m.sweepAt;
}

/** Enregistrement raté à `now` : heure du prochain essai, de plus en plus espacé. */
export function retryLater(m, now, t = T) {
  const tries = (m.tries ?? 0) + 1;
  return { ...m, tries, retryAt: now + Math.min(t.retryMax, t.retry * 2 ** Math.min(20, tries - 1)) };
}

/** Prochaine échéance du duel (ms), pour l'unique alarme de l'objet ; null : aucune. */
export function nextDue(m, t = T) {
  if (!m) return null;
  const at = [];
  if (m.phase === MATCH.ready) at.push(m.readyBy);
  if (m.phase === MATCH.playing) {
    if (m.deadline !== null) at.push(m.deadline);
    for (const g of m.gone) if (g !== null) at.push(g + t.gone);
  }
  const sweep = sweepDue(m, t);
  if (sweep !== null) at.push(sweep);
  return at.length ? Math.min(...at) : null;
}

/* ------------------------------------------------------------------ */
/* Résultat                                                            */
/* ------------------------------------------------------------------ */

/** Scores utilisés pour la note : ceux de la partie, ou 1 (présent) contre 0 (forfait), quels que soient les scores. */
export function ratingScores(m) {
  const loser = m.over?.loser;
  if (Number.isInteger(loser)) return m.seats.map((_, i) => (i === loser ? 0 : 1));
  return m.game.players.map((p) => p.score);
}

/**
 * Corps du résultat de la manche, pour Profiles.postOnline (même forme que POST /api/results, mode 'online').
 * Forfait : `score` porte les scores de la note (1 et 0, rejoués tels quels par replayRatings) et `real` les vrais.
 */
export function resultBody(m) {
  const rs = ratingScores(m);
  const forfeit = Number.isInteger(m.over?.loser);
  return {
    v: 1,
    gameId: resultId(m.id, m.n),
    endedAt: m.endedAt,
    mode: 'online',
    end: m.over?.reason ?? END.score,
    target: m.game.target,
    diceCount: m.game.diceCount,
    rounds: m.game.round,
    players: m.seats.map((s, i) => {
      const st = gameStats(m.game, i);
      return {
        pid: s.pid,
        name: s.name,
        bot: false,
        score: rs[i],
        ...(forfeit ? { real: m.game.players[i].score } : {}),
        ...(st ? { st } : {}),
      };
    }),
  };
}

/** Écarts de trophées par place, d'après la réponse de Profiles (deltas par pid) ; 0 pour une place non notée. */
export function deltasBySeat(m, deltas) {
  return m.seats.map((s) => (Array.isArray(deltas) ? deltas.find((d) => d.pid === s.pid)?.delta ?? 0 : 0));
}

/** Note reçue : écarts rangés dans `over`, trophées des places mis à jour (revanche) ; plus d'essai à refaire. */
export function noted(m, deltas) {
  const x = clone(m);
  delete x.retryAt;
  delete x.tries;
  if (x.over) x.over.deltas = deltasBySeat(m, deltas);
  for (const s of x.seats) {
    const d = Array.isArray(deltas) ? deltas.find((y) => y.pid === s.pid) : null;
    if (d && Number.isFinite(d.after)) s.trophies = d.after;
  }
  return x;
}

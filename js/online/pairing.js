// Duel en ligne : appariement de la file d'attente (plan 2.3). Module pur, utilisé par le Lobby (scripts/online.js).
//
//   écart = |trophées A − trophées B|
//   fenêtre(t) = base + step × floor(t / every)     t = attente du plus ancien des deux
//   fenêtre = illimitée dès que t ≥ open
//   appariés si écart ≤ fenêtre
//
// On sert d'abord le joueur qui attend depuis le plus longtemps, avec le candidat le plus proche en trophées
// (à égalité, le plus ancien). Un même profil (pid) n'est jamais apparié avec lui-même.
import { PAIR } from './proto.js';

/** Écart de trophées accepté après une attente de `wait` ms. */
export function windowFor(wait, cfg = PAIR) {
  const t = Math.max(0, wait);
  if (t >= cfg.open) return Infinity;
  return cfg.base + cfg.step * Math.floor(t / cfg.every);
}

/** Les deux joueurs peuvent-ils être appariés à l'instant `now` ? */
export function compatible(a, b, now, cfg = PAIR) {
  if (!a || !b || a.pid === b.pid) return false;
  const gap = Math.abs((a.trophies ?? 0) - (b.trophies ?? 0));
  return gap <= windowFor(now - Math.min(a.since, b.since), cfg);
}

// Ordre de service : le plus ancien d'abord (à égalité, l'ordre de la file).
const byAge = (queue) =>
  queue.map((p, i) => ({ p, i })).sort((x, y) => x.p.since - y.p.since || x.i - y.i);

/**
 * Paires à former maintenant.
 * @param {{pid:string, trophies:number, since:number}[]} queue joueurs en file
 * @param {number} now heure serveur (ms)
 * @returns {[number, number][]} indices dans `queue` : [plus ancien, adversaire]
 */
export function pair(queue, now, cfg = PAIR) {
  const order = byAge(queue);
  const taken = new Set();
  const out = [];
  for (const { p, i } of order) {
    if (taken.has(i)) continue;
    let best = null;
    for (const { p: q, i: j } of order) {
      if (j === i || taken.has(j) || !compatible(p, q, now, cfg)) continue;
      const gap = Math.abs(p.trophies - q.trophies);
      if (!best || gap < best.gap) best = { j, gap }; // à égalité, le premier vu est le plus ancien
    }
    if (best) {
      taken.add(i);
      taken.add(best.j);
      out.push([i, best.j]);
    }
  }
  return out;
}

/** Instant (ms) où la paire a, b devient possible (dès maintenant si elle l'est déjà ; null : jamais, même pid). */
export function openAt(a, b, cfg = PAIR) {
  if (a.pid === b.pid) return null;
  const gap = Math.abs(a.trophies - b.trophies);
  const since = Math.min(a.since, b.since);
  if (gap <= cfg.base) return since;
  const steps = Math.ceil((gap - cfg.base) / cfg.step);
  return since + Math.min(steps * cfg.every, cfg.open);
}

/**
 * Prochaine alarme du Lobby : l'instant exact où la première paire encore impossible le devient.
 * À appeler sur la file restante après `pair`. null : moins de 2 joueurs (ou aucune paire possible), pas d'alarme.
 */
export function nextAlarm(queue, now, cfg = PAIR) {
  let next = null;
  for (let i = 0; i < queue.length; i++) {
    for (let j = i + 1; j < queue.length; j++) {
      const t = openAt(queue[i], queue[j], cfg);
      if (t === null) continue;
      const at = Math.max(t, now);
      if (next === null || at < next) next = at;
    }
  }
  return next;
}

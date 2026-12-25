// Statistiques de jeu d'un profil (module pur, utilisé par l'app et par le Worker, copié en worker/stats.js).
//  - gameStats(game, i) : résumé compact d'un joueur dans une partie, envoyé avec le résultat (st) ;
//  - summarize(rows) : agrégat de plusieurs parties (moyennes, taux) et style de jeu.
// Champs de st (tous des entiers) :
//   t tours, b tours encaissés, f tours à vide, bt meilleur tour, bp points encaissés,
//   k relances (tous tours), lf dés restants au moment d'encaisser (somme), h mains pleines ;
//   règles orales (facultatifs, absents des anciens résultats) : ot « Trou de bite » dit le premier,
//   os subi sur son lancer, of « Fion » dit le premier, ofs subi, ofw crié à tort.

const KEYS = ['t', 'b', 'f', 'bt', 'bp', 'k', 'lf', 'h'];
const ORAL = ['ot', 'os', 'of', 'ofs', 'ofw'];
const MAX = 1e6;

/** Résumé d'un joueur dans une partie, d'après le journal des tours (null si le journal n'a pas ces données). */
export function gameStats(game, i) {
  const log = (game?.log ?? []).filter((e) => e.p === i && (e.t === 'bank' || e.t === 'farkle'));
  // (un tour perdu sur un « Fion » n'avait pas ses relances, k, avant le 26/12/2026 : il compte quand même)
  if (!log.length || log.some((e) => !Number.isFinite(e.k) && e.fion == null)) return null;
  const st = { t: 0, b: 0, f: 0, bt: 0, bp: 0, k: 0, lf: 0, h: 0 };
  for (const e of log) {
    st.t++;
    st.k += e.k | 0;
    st.h += e.hot | 0;
    if (e.t === 'bank') {
      st.b++;
      st.bp += e.pts | 0;
      st.bt = Math.max(st.bt, e.pts | 0);
      st.lf += e.left | 0;
    } else st.f++;
  }
  const o = { ot: 0, os: 0, of: 0, ofs: 0, ofw: 0 };
  for (const e of game.log) {
    if (e.t === 'tdb') {
      if (e.by === i) o.ot++;
      if (e.from === i) o.os++;
    } else if (e.t === 'fion' && e.by === i) o.of++;
    else if (e.t === 'fion-wrong' && e.p === i) o.ofw++;
    else if (e.t === 'farkle' && e.fion != null) {
      if (e.wrong) {
        if (e.fion === i) o.ofw++;
      } else if (e.fion === i && e.p !== i) o.of++;
      else if (e.p === i && e.fion !== i) o.ofs++;
    }
  }
  for (const k of ORAL) if (o[k]) st[k] = o[k];
  return st;
}

/**
 * « Fion » subi retrouvé dans une partie enregistrée avant le 26/12/2026 : le résumé de la victime y était perdu (null),
 * alors que celui des autres joueurs y est. Un au moins : on en compte un.
 * @param {{st?:object|null, bot?:boolean, guest?:boolean}[]} players joueurs du résultat ; @param {number} i
 */
export const lostFion = (players, i) =>
  !players[i].st && players.some((p, j) => j !== i && p.st?.of > 0) ? 1 : 0;

/** st reçu d'un client : entiers bornés, cohérents ; sinon null. */
export function cleanStats(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  const out = {};
  for (const k of KEYS) {
    const v = st[k];
    if (!Number.isInteger(v) || v < 0 || v > MAX) return null;
    out[k] = v;
  }
  if (out.b + out.f !== out.t || out.t === 0) return null;
  for (const k of ORAL) {
    const v = st[k];
    if (v === undefined) continue;
    if (!Number.isInteger(v) || v < 0 || v > 1000) return null;
    if (v) out[k] = v;
  }
  return out;
}

/**
 * Étiquettes de la manière de jouer : quand on l'a (on), ce qu'elle dit (text), le chiffre qui la donne (value, brut ;
 * unit : 'pct' pour une part) et son seuil. Les étiquettes sont envoyées par leur nom (label).
 */
export const TAGS = [
  { label: 'Joue avec le feu', on: (a) => a.farkleRate >= 0.42, text: 'Beaucoup de tours finissent les mains vides : les dés repartent quand d’autres encaissent.', what: 'de tours à vide', goal: '42 % ou plus', unit: 'pct', value: (a) => a.farkleRate },
  { label: 'Rarement à vide', on: (a) => a.farkleRate <= 0.2, text: 'Presque tous les tours rapportent quelque chose : la main s’arrête avant le lancer de trop.', what: 'de tours à vide', goal: '20 % ou moins', unit: 'pct', value: (a) => a.farkleRate },
  { label: 'Main chaude', on: (a) => a.hotPerGame >= 1, text: 'Fait souvent marquer les six dés, puis les relance tous.', what: 'mains pleines par partie', goal: '1 ou plus', value: (a) => a.hotPerGame },
  { label: 'Gros encaisseur', on: (a) => a.avgBank >= 700, text: 'Laisse grossir la mise : quand ça encaisse, c’est une belle bourse.', what: 'points par encaissement', goal: '700 ou plus', value: (a) => a.avgBank },
];

/** Style de jeu d'après les moyennes : prise de risque (dés restants en encaissant, relances), réussite. */
export function styleOf(a) {
  if (!a || a.turns < 8) return null;
  let label;
  let line;
  if (a.leftAtBank <= 1.8 || a.rerollsPerTurn >= 2.6) {
    label = 'Téméraire';
    line = 'Relance tant qu’il reste des dés : gros tours, mais souvent les mains vides.';
  } else if (a.leftAtBank >= 3.2 || a.rerollsPerTurn <= 1.2) {
    label = 'Prudent';
    line = 'Encaisse tôt, avec encore beaucoup de dés en main : peu de tours perdus.';
  } else {
    label = 'Équilibré';
    line = 'Sait s’arrêter au bon moment, sans trop risquer ni trop se retenir.';
  }
  return { label, line, tags: TAGS.filter((t) => t.on(a)).map((t) => t.label) };
}

/** Agrégat de plusieurs st (null s'il n'y en a aucun). */
export function summarize(list) {
  const rows = list.filter(Boolean);
  if (!rows.length) return null;
  const s = Object.fromEntries(KEYS.map((k) => [k, 0]));
  let best = 0;
  for (const r of rows) {
    for (const k of KEYS) if (k !== 'bt') s[k] += r[k];
    best = Math.max(best, r.bt);
  }
  const a = {
    games: rows.length,
    turns: s.t,
    perTurn: s.t ? Math.round((s.bp) / s.t) : 0, // points encaissés par tour joué (tours à vide compris)
    avgBank: s.b ? Math.round(s.bp / s.b) : 0, // un encaissement moyen
    bestTurn: best,
    farkleRate: s.t ? s.f / s.t : 0,
    rerollsPerTurn: s.t ? s.k / s.t : 0,
    leftAtBank: s.b ? s.lf / s.b : 0,
    hotPerGame: s.h / rows.length,
  };
  const oral = (k) => rows.reduce((n, r) => n + (r[k] | 0), 0);
  a.oral = { tdb: oral('ot'), tdbHit: oral('os'), fion: oral('of'), fionHit: oral('ofs'), fionWrong: oral('ofw') };
  a.style = styleOf(a);
  return a;
}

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
  if (!log.length || log.some((e) => !Number.isFinite(e.k))) return null;
  const st = { t: 0, b: 0, f: 0, bt: 0, bp: 0, k: 0, lf: 0, h: 0 };
  for (const e of log) {
    st.t++;
    st.k += e.k;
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

/** Style de jeu d'après les moyennes : prise de risque (dés restants en encaissant, relances), réussite. */
export function styleOf(a) {
  if (!a || a.turns < 8) return null;
  const tags = [];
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
  if (a.farkleRate >= 0.42) tags.push('Joue avec le feu');
  if (a.farkleRate <= 0.2) tags.push('Rarement à vide');
  if (a.hotPerGame >= 1) tags.push('Main chaude');
  if (a.avgBank >= 700) tags.push('Gros encaisseur');
  return { label, line, tags };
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

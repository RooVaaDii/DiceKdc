// Simulation Monte-Carlo du mode Pouvoirs : un joueur avec pouvoir(s) contre un joueur (2 joueurs, 6 dés).
// Stratégie simple et identique pour tous : meilleure mise de côté, encaissement selon des seuils.
// Usage : node scripts/simulate-powers.mjs <parties> <pouvoirs,…|none> [adversaire,…|none] [objectif] [graine]
//         node scripts/simulate-powers.mjs 20000 all   → classement de tous les pouvoirs
import * as P from '../js/powers.js';
const { scorePowered, usuryBonus } = P;
const { STEAL, BEGGAR, angelSave } = P;
const perTurn = (id) => !!P.POWERS[id].perTurn;

let seed = Number(process.argv[6] ?? 12345) >>> 0;
const rng = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const d6 = () => 1 + Math.floor(rng() * 6);

const N = 6;
const C = [400, 25, 50, 90, 160, 260, 400]; // valeur d'avoir n dés à relancer (0 => tous)
const T = [0, 300, 300, 350, 500, 1200, 3000]; // encaisser si total >= T[n dés suivants]

const memo = new Map();
function scoreSel(sel, pow) {
  const key = sel
    .map((d) => (pow[d.c] ?? '-') + d.v)
    .sort()
    .join(',');
  let r = memo.get(key);
  if (!r) {
    r = scorePowered(sel, (c) => pow[c] ?? null);
    r = { points: r.points, valid: r.valid };
    memo.set(key, r);
  }
  return r;
}

/** Meilleure mise de côté : { value, pts, keep(mask), left } ou null si rien ne marque. */
function bestKeep(roll, pow, turnPts) {
  const n = roll.length;
  let best = null;
  for (let m = 1; m < 1 << n; m++) {
    const sel = [];
    for (let i = 0; i < n; i++) if (m & (1 << i)) sel.push(roll[i]);
    const r = scoreSel(sel, pow);
    if (!r.valid) continue;
    const left = n - sel.length;
    const value = turnPts + r.points + C[left];
    if (!best || value > best.value) best = { value, pts: r.points, mask: m, left };
  }
  return best;
}
const val = (b) => (b ? b.value : 0);

function newPlayer(ids) {
  const pow = {};
  const pw = {};
  ids.forEach((id, i) => {
    pow[i] = id;
    pw[id] = { c: i, used: false };
  });
  return { pow, pw, score: 0, turns: 0, gained: 0 };
}

/** Joue un tour ; renvoie les points encaissés. need : score à dépasser (dernier tour) ou null. */
function playTurn(me, opp, target, need) {
  const { pow, pw } = me;
  if (pw.voleur && !pw.voleur.used && opp.score > me.score && opp.score >= STEAL) {
    pw.voleur.used = true;
    opp.score -= STEAL;
    me.score += STEAL;
    me.stolen = (me.stolen ?? 0) + STEAL;
  }
  let hand = Array.from({ length: N }, (_, c) => c);
  let turn = 0;
  const usedTurn = new Set();
  let scoredColors = new Set();
  for (;;) {
    let roll = hand.map((c) => ({ c, v: d6() }));
    let b = bestKeep(roll, pow, turn);
    // Héraut : retourne son dé si c'est mieux
    if (pw.heraut && !usedTurn.has('heraut') && hand.includes(pw.heraut.c)) {
      const i = roll.findIndex((d) => d.c === pw.heraut.c);
      const alt = roll.slice();
      alt[i] = { c: alt[i].c, v: 7 - alt[i].v };
      const b2 = bestKeep(alt, pow, turn);
      if (val(b2) > val(b) + (b ? 60 : 0)) {
        [roll, b] = [alt, b2];
        usedTurn.add('heraut');
      }
    }
    // Tricheur : relance son dé seul si l'espérance est meilleure
    if (pw.tricheur && !usedTurn.has('tricheur') && hand.includes(pw.tricheur.c)) {
      const i = roll.findIndex((d) => d.c === pw.tricheur.c);
      let ev = 0;
      for (let f = 1; f <= 6; f++) {
        const alt = roll.slice();
        alt[i] = { c: alt[i].c, v: f };
        ev += val(bestKeep(alt, pow, turn)) / 6;
      }
      if (ev > val(b) + (b ? 60 : 0)) {
        usedTurn.add('tricheur');
        roll = roll.slice();
        roll[i] = { c: roll[i].c, v: d6() };
        b = bestKeep(roll, pow, turn);
      }
    }
    // Plombé : 1× par partie, face au choix
    if (pw.plombe && !pw.plombe.used && hand.includes(pw.plombe.c)) {
      const i = roll.findIndex((d) => d.c === pw.plombe.c);
      let bb = null;
      let alt0 = null;
      for (let f = 1; f <= 6; f++) {
        const alt = roll.slice();
        alt[i] = { c: alt[i].c, v: f };
        const b2 = bestKeep(alt, pow, turn);
        if (val(b2) > val(bb)) [bb, alt0] = [b2, alt];
      }
      if ((!b && turn >= 200) || val(bb) - val(b) >= 500) {
        pw.plombe.used = true;
        [roll, b] = [alt0, bb];
      }
    }
    // Dame Fortune : 1× par partie, relance tout le lancer
    if (!b && pw.fortune && !pw.fortune.used && turn >= 250) {
      pw.fortune.used = true;
      roll = hand.map((c) => ({ c, v: d6() }));
      b = bestKeep(roll, pow, turn);
    }
    if (!b) {
      // Rien ne marque : secours
      const avail = (id) => pw[id] && (perTurn(id) ? !usedTurn.has(id) : !pw[id].used);
      const inHand = (id) => avail(id) && hand.includes(pw[id].c);
      if (inHand('sorciere') && (perTurn('sorciere') || turn >= 200)) {
        if (perTurn('sorciere')) usedTurn.add('sorciere');
        else pw.sorciere.used = true;
        hand = Array.from({ length: N }, (_, c) => c);
        continue;
      }
      if (inHand('ange') && angelSave(turn) >= 200) {
        pw.ange.used = true;
        return angelSave(turn);
      }
      if (pw.mendiant && !pw.mendiant.used) {
        pw.mendiant.used = true;
        return BEGGAR;
      }
      return 0;
    }
    turn += b.pts;
    const kept = roll.filter((_, i) => b.mask & (1 << i)).map((d) => d.c);
    kept.forEach((c) => scoredColors.add(c));
    hand = hand.filter((c) => !kept.includes(c));
    if (!hand.length) hand = Array.from({ length: N }, (_, c) => c);
    const bonus = pw.usurier && scoredColors.has(pw.usurier.c) ? usuryBonus(turn) : 0;
    const total = turn + bonus;
    const next = hand.length;
    if (need !== null) {
      if (me.score + total > need) return total;
      continue;
    }
    // un filet (Ange, Sorcière en main) : on prend plus de risques
    const safe = ['ange', 'sorciere'].some((id) => pw[id] && (perTurn(id) ? !usedTurn.has(id) : !pw[id].used) && hand.includes(pw[id].c));
    const k = safe ? 2 : 1;
    if (me.score + total >= target || total >= T[next] * k) return total;
  }
}

function game(idsA, idsB, target, startA) {
  const A = newPlayer(idsA);
  const B = newPlayer(idsB);
  const order = startA ? [A, B] : [B, A];
  let k = 0;
  let final = null;
  for (let guard = 0; guard < 400; guard++) {
    const me = order[k % 2];
    const opp = order[(k + 1) % 2];
    if (final && final === me) break;
    const need = final ? opp.score : null;
    const g = playTurn(me, opp, target, need);
    me.score += g;
    me.gained += g;
    me.turns++;
    if (!final && me.score >= target) final = me;
    k++;
  }
  return { winA: A.score > B.score ? 1 : A.score === B.score ? 0.5 : 0, A, B };
}

function run(games, ids, opp, target) {
  let w = 0;
  let pts = 0;
  let turns = 0;
  for (let i = 0; i < games; i++) {
    const r = game(ids, opp, target, i % 2 === 0);
    w += r.winA;
    pts += r.A.gained;
    turns += r.A.turns;
  }
  return { win: w / games, ppt: pts / turns };
}

const games = Number(process.argv[2] ?? 2000);
const list = (x) => (x && x !== 'none' ? x.split(',') : []);
const target = Number(process.argv[5] ?? 4000);
if (process.argv[3] === 'all') {
  const rows = P.POWER_IDS.map((id) => ({ id, rarity: P.POWERS[id].rarity, ...run(games, [id], [], target) }));
  rows.sort((a, b) => b.win - a.win);
  for (const r of rows) console.log(`${r.id.padEnd(11)} ${r.rarity.padEnd(7)} ${(r.win * 100).toFixed(1).padStart(5)} %  ${r.ppt.toFixed(0)} pts/tour`);
} else {
  const r = run(games, list(process.argv[3]), list(process.argv[4]), target);
  console.log(JSON.stringify({ ids: process.argv[3] ?? 'none', win: +r.win.toFixed(4), ppt: +r.ppt.toFixed(1) }));
}

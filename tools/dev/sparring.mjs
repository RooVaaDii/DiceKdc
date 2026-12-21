#!/usr/bin/env node
// Adversaire d'entraînement pour essayer le duel en ligne seul, contre un serveur LOCAL (wrangler dev).
//
//   node tools/dev/sparring.mjs [http://127.0.0.1:9051] [--name Mathurin]
//
// Il entre en file, joue comme le bot de l'app (js/bot.js) à un rythme humain, crie « Fion » (souvent à raison,
// parfois à tort), envoie des provocations, demande la revanche, puis retourne en file. Ctrl-C pour l'arrêter.
// Écrit un profil de test sur le serveur : serveur local uniquement.
import * as G from '../../js/game.js';
import { plan } from '../../js/bot.js';
import { PROTO, MATCH, TAUNTS, T } from '../../js/online/proto.js';

const args = process.argv.slice(2);
const BASE = (args.find((a) => /^https?:/.test(a)) || 'http://127.0.0.1:9051').replace(/\/$/, '');
const NAME = args.includes('--name') ? args[args.indexOf('--name') + 1] : 'Mathurin';
if (!/^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(BASE)) {
  console.error('Refus : cet adversaire écrit un profil de test. Serveur local uniquement.');
  process.exit(2);
}
const WS = BASE.replace(/^http/, 'ws');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const between = (a, b) => a + Math.random() * (b - a);
const chance = (p) => Math.random() < p;
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
const say = (...x) => console.log(new Date().toLocaleTimeString('fr-FR'), ...x);

async function me() {
  const all = await (await fetch(`${BASE}/api/profiles`)).json();
  const found = all.profiles.find((p) => p.name === NAME);
  if (found) return found;
  const r = await fetch(`${BASE}/api/profiles`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: NAME }) });
  const d = await r.json();
  const p = d.profiles?.find((x) => x.name === NAME) ?? d.profiles?.[0];
  if (!p) throw new Error(`profil « ${NAME} » refusé : ${JSON.stringify(d).slice(0, 200)}`);
  return p;
}

function open(path, onMsg) {
  const ws = new WebSocket(WS + path);
  ws.onmessage = (ev) => {
    let m;
    try {
      m = JSON.parse(ev.data);
    } catch {
      return;
    }
    onMsg(m);
  };
  const ping = setInterval(() => ws.readyState === 1 && ws.send('{"type":"ping"}'), 20_000);
  const closed = new Promise((r) => (ws.onclose = () => (clearInterval(ping), r())));
  const opened = new Promise((r, j) => ((ws.onopen = r), (ws.onerror = () => j(new Error('connexion impossible')))));
  return { ws, closed, opened, send: (o) => ws.readyState === 1 && ws.send(JSON.stringify(o)) };
}

/** Coup suivant (comme l'app : moteur pur et bot de l'app). */
function move(g) {
  if (!g.turn.roll) return { a: 'roll' };
  if (!G.rollScores(g)) return { a: 'farkle' };
  const p = plan(g);
  const have = G.selectionColors(g);
  const extra = have.find((c) => !p.colors.includes(c));
  if (extra !== undefined) return { a: 'toggle', c: extra };
  const missing = p.colors.find((c) => !have.includes(c));
  if (missing !== undefined) return { a: 'toggle', c: missing };
  return { a: p.bank ? 'bank' : 'keep' };
}

/** Un lancer s'identifie par la manche, le joueur et le nombre de lancers du tour. */
const rollKey = (g) => `${g.round}:${g.current}:${g.turn.rolls}:${g.turn.hotDice ?? 0}:${(g.turn.roll ?? []).map((d) => d.v).join('')}`;

async function duel(pid) {
  // file d'attente
  let found = null;
  const lobby = open('/api/lobby', (m) => {
    if (m.t === 'queued') say(`en file (${m.online?.queue ?? '?'} en file, ${m.online?.playing ?? '?'} en duel)`);
    else if (m.t === 'found') found = m;
    else if (m.t === 'error') say('erreur file :', m.code);
  });
  await lobby.opened;
  lobby.send({ t: 'hello', proto: PROTO, pid });
  await lobby.closed;
  if (!found) {
    await sleep(3000);
    return;
  }
  say(`adversaire trouvé : ${found.foe?.name} (place ${found.seat})`);

  const seat = found.seat;
  let st = null;
  let timer = 0;
  let lastTaunt = 0;
  const decided = new Set(); // lancers déjà jugés pour le Fion
  let rematchAsked = false;
  let over = false;

  const taunt = (ids, p = 1) => {
    if (!chance(p) || Date.now() - lastTaunt < T.taunt + 500) return;
    lastTaunt = Date.now();
    const id = pick(ids.filter((x) => TAUNTS.includes(x)));
    setTimeout(() => m.send({ t: 'taunt', id }), between(500, 1500));
    say('provocation :', id);
  };

  const schedule = (ms, fn) => {
    clearTimeout(timer);
    timer = setTimeout(fn, ms);
  };

  const onState = (s) => {
    const prev = st;
    st = s;
    if (s.phase !== MATCH.playing || !s.game) return;
    const g = s.game;
    const mine = g.current === seat;
    const last = g.last;
    // réactions au coup qui vient d'être joué
    if (prev?.game && JSON.stringify(prev.game.last) !== JSON.stringify(last) && last) {
      const foeTurn = last.player !== seat;
      if (last.type === 'fion') {
        say(`Fion : ${last.by === seat ? 'moi' : 'lui'}${last.wrong ? ' (à tort)' : ''}`);
        if (last.by !== seat && last.wrong) taunt(['rire', 'poule'], 0.6);
        else if (last.by === seat && !last.wrong) taunt(['tremble', 'rire'], 0.5);
      } else if (last.type === 'farkle' && foeTurn) taunt(['rire', 'vielle', 'poule'], 0.45);
      else if (last.type === 'bank' && foeTurn && (last.points ?? 0) >= 1000) taunt(['veine', 'salut'], 0.5);
      else if (last.type === 'bank' && !foeTurn && (last.points ?? 0) >= 500) taunt(['tremble', 'sante'], 0.35);
    }
    // Fion : il reste 3 dés lancés, rien de choisi
    if (G.canCallFion(g)) {
      const key = rollKey(g);
      if (!decided.has(key)) {
        decided.add(key);
        const pair = G.fionFace(g) != null;
        const go = mine ? pair && chance(0.85) : pair ? chance(0.6) : chance(0.08);
        if (go) {
          // laisser les dés se poser chez l'adversaire (~1,7 s), puis le temps de réagir
          const wait = mine ? between(2000, 3200) : between(2300, 4200);
          setTimeout(() => {
            if (st?.rev === s.rev && G.canCallFion(st.game)) {
              say(`je crie Fion${pair ? '' : ' (sans paire)'}`);
              m.send({ t: 'do', rev: st.rev, a: 'fion' });
            }
          }, wait);
          if (mine) return; // le coup suivant attend le verdict
        }
      }
    }
    if (!mine) return;
    const mv = move(g);
    // rythme humain : laisser rouler les dés, puis choisir dé par dé ; en Fion possible, laisser le temps de crier
    const base = mv.a === 'roll' ? between(900, 1600) : mv.a === 'toggle' ? (g.turn.selection.length ? between(350, 700) : between(2000, 2800)) : between(700, 1300);
    const extra = G.canCallFion(g) ? 2500 : 0;
    schedule(base + extra, () => {
      if (st?.rev !== s.rev) return; // l'état a bougé entre-temps
      m.send({ t: 'do', rev: s.rev, ...mv });
    });
  };

  const m = open(`/api/match/${found.match}`, (msg) => {
    if (msg.t === 'state') {
      if (msg.phase === MATCH.ready && !msg.players?.[seat]?.ready) setTimeout(() => m.send({ t: 'ready' }), 1500);
      if (msg.phase === MATCH.playing && over) {
        over = false;
        rematchAsked = false;
        say('revanche !');
      }
      onState(msg);
    } else if (msg.t === 'over') {
      clearTimeout(timer);
      if (!over) say(`fin : ${msg.winner === seat ? 'gagné' : msg.winner == null ? 'égalité ou annulé' : 'perdu'} (${msg.reason})`);
      over = true;
      if (msg.winner != null && msg.winner !== seat) taunt(['salut'], 0.7);
      else if (msg.winner === seat) taunt(['sante', 'vielle'], 0.7);
      if (!rematchAsked && msg.deltas && msg.rematchUntil) {
        rematchAsked = true;
        setTimeout(() => m.send({ t: 'rematch' }), between(2500, 5000));
        // pas de revanche dans le délai : retour en file
        setTimeout(() => over && m.ws.close(), T.rematch + 2000);
      } else if (msg.reason === 'cancel') m.ws.close();
    } else if (msg.t === 'taunt' && msg.seat !== seat) {
      say('provocation reçue :', msg.id);
      setTimeout(() => taunt(['rire', 'sante', 'tremble', 'bailler'], 0.3), 1500);
    } else if (msg.t === 'rematch' && msg.by !== seat) say('il demande la revanche');
    else if (msg.t === 'no') say('refusé :', msg.why);
    else if (msg.t === 'error') {
      say('erreur duel :', msg.code);
      m.ws.close();
    }
  });
  await m.opened;
  m.send({ t: 'join', proto: PROTO, ticket: found.ticket });
  await m.closed;
  clearTimeout(timer);
  say('duel quitté');
}

const p = await me();
say(`${NAME} (${p.id}) contre ${BASE}`);
for (;;) {
  try {
    await duel(p.id);
  } catch (e) {
    say('incident :', e.message);
    await sleep(3000);
  }
}

#!/usr/bin/env node
// Fumée du duel en ligne : de vrais clients WebSocket Node contre un serveur local (wrangler dev), délais réduits.
//
//   npm run build
//   wrangler dev --port 9051 --ip 127.0.0.1 --persist-to <dossier temporaire> --var ONLINE_DEV_SCALE:0.1
//   node tools/check/online-smoke.mjs http://127.0.0.1:9051 --scale 0.1
//
// Écrit des profils et des résultats de test (noms préfixés « zz ») : serveur local uniquement.
// Sans dépendance : fetch et WebSocket de Node (≥ 22). Le moteur (js/game.js) et le bot (js/bot.js) décident des
// coups à partir de l'état public reçu, comme le ferait l'app.
import { randomBytes } from 'node:crypto';
import * as G from '../../js/game.js';
import { plan } from '../../js/bot.js';
import { PROTO, T, ERR, END, MATCH, CLOSE_REPLACED, TAUNTS, resultId } from '../../js/online/proto.js';

const BASE = (process.argv[2] || 'http://127.0.0.1:9051').replace(/\/$/, '');
const SCALE = Number(process.argv[process.argv.indexOf('--scale') + 1]) || 0.1;
if (!/^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(BASE)) {
  console.error('Refus : ce script écrit des données de test. Serveur local uniquement.');
  process.exit(2);
}
const WS = BASE.replace(/^http/, 'ws');
const TT = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, k === 'strikes' ? v : Math.round(v * SCALE)]));
TT.ready = Math.max(TT.ready, T.foundScreen + 2_000); // comme timesFor (scripts/online.js) : l'app attend T.foundScreen

let pass = 0;
let fail = 0;
const ok = (cond, label, extra) => {
  if (cond) pass++;
  else fail++;
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && extra !== undefined ? ` — ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  return cond;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body !== undefined ? { 'content-type': 'application/json' } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* pas du JSON */
  }
  return { status: res.status, data, text };
}

/** Un client WebSocket : garde tout ce qu'il reçoit, attend un message qui répond à une condition. */
class Client {
  constructor(name, path) {
    this.name = name;
    this.log = [];
    this.sent = 0;
    this.mark = 0;
    this.waiters = [];
    this.ws = new WebSocket(WS + path);
    this.closed = new Promise((resolve) => {
      this.ws.onclose = (ev) => {
        this.closeCode = ev.code;
        resolve(ev.code);
      };
    });
    this.opened = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = (e) => reject(new Error(`${name} : ${e.message || 'erreur WebSocket'}`));
    });
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      this.log.push(msg);
      for (const w of [...this.waiters]) w();
    };
  }
  send(msg) {
    this.sent++;
    this.ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }
  /** Premier message reçu après la marque qui répond à `pred` (la marque avance après lui). */
  wait(pred, ms = 4000, label = 'message') {
    return new Promise((resolve, reject) => {
      const check = () => {
        for (let i = this.mark; i < this.log.length; i++) {
          if (pred(this.log[i])) {
            this.mark = i + 1;
            done();
            resolve(this.log[i]);
            return true;
          }
        }
        return false;
      };
      const timer = setTimeout(() => {
        done();
        reject(new Error(`${this.name} : pas de ${label} en ${ms} ms (reçu : ${JSON.stringify(this.log.slice(-3)).slice(0, 400)})`));
      }, ms);
      const done = () => {
        clearTimeout(timer);
        this.waiters = this.waiters.filter((w) => w !== check);
      };
      if (!check()) this.waiters.push(check);
    });
  }
  /** Rien de reçu après la marque pendant `ms` ? */
  async silent(ms = 400) {
    const n = this.log.length;
    await sleep(ms);
    return this.log.length === n;
  }
  lastState() {
    for (let i = this.log.length - 1; i >= 0; i--) if (this.log[i].t === 'state') return this.log[i];
    return null;
  }
  close() {
    try {
      this.ws.close();
    } catch {
      /* déjà fermée */
    }
    return this.closed;
  }
}

const run = Date.now().toString(36).slice(-5);
const keys = new Map(); // pid -> clé de l'appareil qui le joue (PROTO 3)
const newKey = () => randomBytes(32).toString('hex');
async function profile(tag) {
  const r = await req('POST', '/api/profiles', { name: `zz${tag}${run}` });
  const p = r.data.profiles[0];
  keys.set(p.id, newKey());
  return p;
}
/** Valeur en jeu d'un duel : la cote en ligne. */
async function trophiesOf(id) {
  const r = await req('GET', '/api/profiles');
  return r.data.profiles.find((p) => p.id === id)?.duel;
}

/** Entre en file (key : la clé de l'appareil de ce profil, sauf demande contraire ; null : sans clé). */
async function queue(name, pid, key = keys.get(pid) ?? newKey()) {
  const c = new Client(name, '/api/lobby');
  await c.opened;
  c.send({ t: 'hello', proto: PROTO, pid, ...(key ? { key } : {}) });
  return c;
}

/** Deux joueurs en file, appariés, connectés au duel ; `ready` : les deux prêts. */
async function duel(pa, pb, { ready = true } = {}) {
  const la = await queue('lobbyA', pa.id);
  await la.wait((m) => m.t === 'queued', 4000, 'queued');
  const lb = await queue('lobbyB', pb.id);
  const fa = await la.wait((m) => m.t === 'found', 4000, 'found');
  const fb = await lb.wait((m) => m.t === 'found', 4000, 'found');
  const a = new Client('A', `/api/match/${fa.match}`);
  const b = new Client('B', `/api/match/${fb.match}`);
  await Promise.all([a.opened, b.opened]);
  // place 0 : le plus ancien en file (A)
  const byseat = fa.seat === 0 ? [a, b] : [b, a];
  a.send({ t: 'join', proto: PROTO, ticket: fa.ticket });
  b.send({ t: 'join', proto: PROTO, ticket: fb.ticket });
  await a.wait((m) => m.t === 'state', 4000, 'state (join)');
  await b.wait((m) => m.t === 'state', 4000, 'state (join)');
  if (ready) {
    a.send({ t: 'ready' });
    b.send({ t: 'ready' });
    await a.wait((m) => m.t === 'state' && m.phase === MATCH.playing, 4000, 'state playing');
    await b.wait((m) => m.t === 'state' && m.phase === MATCH.playing, 4000, 'state playing');
  }
  return { la, lb, fa, fb, a, b, byseat, match: fa.match };
}

/** Coup suivant à partir de l'état public (comme l'app : moteur pur, et le bot pour décider). */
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

/** Joue jusqu'à la fin de la manche ; `hook(state)` peut tenter des tricheries en route. */
async function playOut(d, hook, pick = move) {
  const { a, byseat } = d;
  let st = a.lastState();
  let moves = 0;
  while (st.phase === MATCH.playing) {
    if (hook) await hook(st);
    st = a.lastState();
    const mv = pick(st.game);
    // fenêtre du Fion : le lanceur choisit, mais ne garde, n'encaisse ni ne rend la main avant sa fermeture
    if (st.fion && ['keep', 'bank', 'farkle'].includes(mv.a)) await sleep(st.fion.in + st.fion.for + 25);
    byseat[st.game.current].send({ t: 'do', rev: st.rev, ...mv });
    moves++;
    const rev = st.rev;
    st = await a.wait((m) => m.t === 'state' && m.rev > rev, 4000, `state après ${mv.a}`);
    if (moves > 2000) throw new Error('partie sans fin');
  }
  return { st, moves };
}

async function main() {
  console.log(`Serveur : ${BASE} · délais × ${SCALE} (décision ${TT.decide} ms, absence ${TT.gone} ms, prêt ${TT.ready} ms)`);

  /* ---------- HTTP ---------- */
  ok((await req('GET', '/api/health')).status === 200, '/api/health → 200');
  ok((await req('GET', '/api/lobby')).status === 426, '/api/lobby sans Upgrade → 426');
  ok((await req('GET', '/api/match/xxx')).status === 400, '/api/match/xxx (identifiant invalide) → 400');
  ok((await req('GET', '/api/match/0123456789abcdef01234567')).status === 426, '/api/match/<id valide> sans Upgrade → 426');
  const on0 = await req('GET', '/api/online');
  ok(on0.status === 200 && Number.isInteger(on0.data?.queue) && Number.isInteger(on0.data?.playing), '/api/online → 200 { queue, playing }', on0.text);
  const fake = { v: 1, gameId: 'online:x', endedAt: Date.now(), mode: 'classic', players: [{ name: 'zzA', score: 1 }, { name: 'zzB', score: 0 }] };
  const r1 = await req('POST', '/api/results', fake);
  ok(r1.status === 400 && r1.data?.error === 'gameId', 'POST /api/results gameId "online:x" → 400', r1.text);
  const r2 = await req('POST', '/api/results', { ...fake, gameId: `zz-${run}`, mode: 'online' });
  ok(r2.status === 400 && r2.data?.error === 'mode', 'POST /api/results mode "online" → 400', r2.text);
  const r3 = await req('POST', '/api/results?dry=1', { ...fake, gameId: `zz-${run}` });
  ok(r3.status === 200, 'POST /api/results ordinaire (dry) → 200 comme avant', r3.text);

  /* ---------- Table entre amis inchangée ---------- */
  {
    const code = 'ZZ' + 'ABCDEFGHJK'[Date.now() % 10] + 'Q' + 'XY'[Date.now() % 2];
    const t1 = new Client('table1', `/api/table/${code}`);
    const t2 = new Client('table2', `/api/table/${code}`);
    await Promise.all([t1.opened, t2.opened]);
    const s1 = await t1.wait((m) => m.type === 'state', 4000, 'state de la table');
    ok(typeof s1.rev === 'number' && 'game' in s1 && 'canUndo' in s1 && 'peers' in s1, `table ${code} : état à la connexion (rev, game, canUndo, peers)`);
    await t2.wait((m) => m.type === 'state', 4000, 'state de la table');
    const game = G.newGame({ names: ['zzA', 'zzB'] });
    t1.send({ type: 'reset', rev: s1.rev, by: 'zz1', game });
    const s2 = await t2.wait((m) => m.type === 'state' && m.op === 'reset', 4000, 'state reset');
    ok(s2.ack === null, 'table : opération sans id (vieille app) → ack null', s2.ack);
    const op = { type: 'act', id: `op-${run}`, rev: s2.rev, by: 'zz2', game: G.addDie(game, 1) };
    t2.send(op);
    const s3 = await t1.wait((m) => m.type === 'state' && m.op === 'act', 4000, 'state act');
    ok(s3.rev === s2.rev + 1 && s3.game.turn.selection.length === 1 && s3.by === 'zz2', 'table : act → state diffusé (rev + 1, état reçu tel quel)');
    ok(s3.ack?.by === 'zz2' && s3.ack.id === op.id, 'table : ack { by, id } de l\'opération acceptée', s3.ack);
    await t2.wait((m) => m.type === 'state' && m.op === 'act', 4000, 'state act');
    t2.send(op);
    const twice = await t2.wait((m) => m.type === 'state', 4000, 'state renvoi');
    ok(twice.rev === s3.rev && !twice.rejected && twice.ack.id === op.id, 'table : même opération renvoyée → état et ack, pas rejouée', twice);
    t1.send({ type: 'act', rev: s2.rev, by: 'zz1', game });
    const s4 = await t1.wait((m) => m.type === 'state' && m.rejected, 4000, 'state rejected');
    ok(s4.rev === s3.rev, 'table : rev périmé → rejected:true, comme avant');
    t1.send({ type: 'act', rev: s3.rev, by: 'zz1', game: { ...game, players: [] } });
    const s5 = await t1.wait((m) => m.type === 'state' && m.rejected, 4000, 'state injouable');
    ok(s5.rev === s3.rev && s5.game.players.length === 2, 'table : état injouable → rejected:true, partie intacte');
    t1.send({ type: 'reset', rev: s3.rev, by: 'zz1', game: null });
    const s6 = await t1.wait((m) => m.type === 'state' && m.op === 'reset' && m.rev === s3.rev + 1, 4000, 'state reset null');
    t1.send({ type: 'undo', rev: s6.rev, by: 'zz1' });
    const s7 = await t1.wait((m) => m.type === 'state' && m.op === 'undo', 4000, 'state undo');
    ok(s6.game === null && s6.canUndo && s7.game?.id === game.id, 'table : remise à zéro annulable, la partie revient');
    t1.send('{"type":"ping"}');
    const pong = await t1.wait((m) => m.type === 'pong', 4000, 'pong');
    ok(!!pong, 'table : ping → pong (réponse automatique)');
    await Promise.all([t1.close(), t2.close()]);
  }

  /* ---------- File : refus ---------- */
  const [pa, pb, pc, pd, pe, pf, pg, ph] = await Promise.all(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(profile));
  const bad = await profile('connard');
  {
    const c = await queue('old', pa.id);
    c.ws.send(JSON.stringify({ t: 'hello', proto: PROTO - 1, pid: pa.id })); // ignoré : déjà dit hello
    const c2 = new Client('proto', '/api/lobby');
    await c2.opened;
    c2.send({ t: 'hello', proto: PROTO + 99, pid: pa.id });
    ok((await c2.wait((m) => m.t === 'error')).code === ERR.update, 'hello avec un protocole inconnu → error update');
    const c3 = await queue('nopid', 'pas-un-profil');
    ok((await c3.wait((m) => m.t === 'error')).code === ERR.profile, 'hello avec un profil inconnu → error profile');
    const c4 = await queue('badname', bad.id);
    ok((await c4.wait((m) => m.t === 'error')).code === ERR.name, `hello d'un profil au nom refusé (« ${bad.name} ») → error name`);
    await c.wait((m) => m.t === 'queued');
    const c5 = await queue('sanscle', pa.id, null);
    ok((await c5.wait((m) => m.t === 'error')).code === ERR.key, 'hello sans clé → error key');
    const c6 = await queue('autrecle', pa.id, newKey());
    ok((await c6.wait((m) => m.t === 'error')).code === ERR.key, 'hello avec la clé d\'un autre appareil → error key');
    ok((await req('GET', '/api/profiles')).data.profiles.find((p) => p.id === pa.id).claimed === true, 'entrer en file lie la clé au profil (claimed)');
    // doublon : le même profil en file sur une deuxième connexion remplace la première
    const again = await queue('again', pa.id);
    const q2 = await again.wait((m) => m.t === 'queued');
    ok((await c.wait((m) => m.t === 'error')).code === ERR.busy, 'même profil en file deux fois : l\'ancienne connexion reçoit error busy');
    ok((await c.closed) === 1000, 'et elle est fermée');
    ok(q2.online && q2.online.queue >= 1, `queued porte online { queue, playing } : ${JSON.stringify(q2.online)}`);
    const on1 = await req('GET', '/api/online');
    ok(on1.data.queue === 1, `/api/online : 1 en file (${JSON.stringify(on1.data)})`);
    again.send({ t: 'cancel' });
    ok((await again.closed) === 1000, 'cancel : la file ferme la connexion');
    await sleep(100);
    ok((await req('GET', '/api/online')).data.queue === 0, '/api/online : 0 en file après cancel');
  }

  /* ---------- Partie entière par intentions ---------- */
  let dA;
  let tauntB = 0;
  {
    const before = { a: await trophiesOf(pa.id), b: await trophiesOf(pb.id) };
    dA = await duel(pa, pb);
    const { a, b, fa, fb, byseat, match } = dA;
    ok(fa.foe.name === pb.name && fb.foe.name === pa.name, 'found : la fiche de l\'adversaire vient de Profiles (nom)');
    ok(fa.foe.trophies === before.b && fb.foe.trophies === before.a, 'found : trophées de l\'adversaire = valeur du serveur');
    ok(fa.target === 3000 && fa.seat !== fb.seat && fa.ticket !== fb.ticket && /^[0-9a-f]{32}$/.test(fa.ticket), 'found : objectif 3 000, places et jetons distincts');
    ok((await dA.la.closed) === 1000 && (await dA.lb.closed) === 1000, 'found : connexions de file fermées (1000)');
    const st0 = a.lastState();
    ok(st0.game && !('seed' in st0.game) && st0.game.virtual && st0.game.diceCount === 6, 'state : vue publique sans graine, dés de l\'app, 6 dés');
    ok(Number.isFinite(st0.deadline) && Number.isFinite(st0.now) && st0.deadline - st0.now <= TT.decide + 50, 'state : deadline et heure serveur');
    const on2 = await req('GET', '/api/online');
    ok(on2.data.playing >= 2, `/api/online : ${on2.data.playing} en duel`);
    // triche : intrus, mauvais jeton, format de la table
    const intr = new Client('intrus', `/api/match/${match}`);
    await intr.opened;
    intr.send({ t: 'join', proto: PROTO, ticket: '0'.repeat(32) });
    ok((await intr.wait((m) => m.t === 'error')).code === ERR.ticket, 'join avec un mauvais jeton → error ticket');
    ok((await intr.closed) === 1000, 'et la connexion est fermée');
    const old = new Client('ancien', `/api/match/${match}`);
    await old.opened;
    old.send({ t: 'join', proto: PROTO - 1, ticket: fa.ticket });
    ok((await old.wait((m) => m.t === 'error')).code === ERR.update, `join avec PROTO ${PROTO - 1} (bon jeton) → error update`);
    ok((await old.closed) === 1000, 'et la connexion est fermée');
    // provocations (PROTO 2) : renvoyées aux deux places, délai par place, jamais dans rev
    a.send({ t: 'taunt', id: TAUNTS[0] });
    const ta = await a.wait((m) => m.t === 'taunt', 4000, 'taunt');
    const tb = await b.wait((m) => m.t === 'taunt', 4000, 'taunt');
    ok(ta.seat === fa.seat && ta.id === TAUNTS[0] && tb.seat === fa.seat && tb.id === TAUNTS[0], 'taunt → { t: taunt, seat, id } reçu par les deux places, émetteur compris');
    a.send({ t: 'taunt', id: TAUNTS[1] }); // trop tôt
    a.send({ t: 'taunt', id: 'inconnu' });
    b.send({ t: 'taunt', id: TAUNTS[2] }); // l'autre place a son propre délai
    tauntB = Date.now();
    const tb2 = await a.wait((m) => m.t === 'taunt', 4000, 'taunt de B');
    ok(tb2.seat === fb.seat && tb2.id === TAUNTS[2], 'taunt de l\'autre place aussitôt après : accepté');
    await sleep(300);
    ok(![...a.log, ...b.log].some((m) => m.t === 'taunt' && (m.id === TAUNTS[1] || m.id === 'inconnu')), 'taunt trop tôt ou id inconnu → ignoré');
    ok(![...a.log, ...b.log].some((m) => m.t === 'no'), 'taunt refusé : aucun no');
    ok(a.lastState().rev === st0.rev, 'les provocations ne font pas monter rev');
    const intr2 = new Client('intrus2', `/api/match/${match}`);
    await intr2.opened;
    intr2.send({ t: 'do', rev: st0.rev, a: 'roll' });
    ok(await intr2.silent(300), 'intention sans place (pas de join) → ignorée');
    intr2.close();
    // reprise depuis la file
    const lr = await queue('resume', pa.id);
    const res = await lr.wait((m) => m.t === 'resume' || m.t === 'queued');
    ok(res.t === 'resume' && res.match === match, 'hello pendant un duel → resume { match }', res);
    let cheats = 0;
    let fions = 0;
    // « Fion » (PROTO 3) : au premier lancer de 3 dés, les deux places le crient au même rev dans la fenêtre
    const race = async (st) => {
      fions++;
      const me = byseat[st.game.current];
      const other = byseat[1 - st.game.current];
      ok(st.fion && st.fion.in > 0 && st.fion.in <= TT.fionIn && st.fion.for === TT.fionFor, `lancer de 3 dés : fion { in, for } dans state (${JSON.stringify(st.fion)})`);
      const opens = Date.now() + st.fion.in;
      other.send({ t: 'do', rev: st.rev, a: 'fion' });
      ok((await other.wait((m) => m.t === 'no')).why === 'fion', 'Fion avant l\'ouverture → no (fion)');
      me.send({ t: 'do', rev: st.rev, a: 'farkle' });
      ok((await me.wait((m) => m.t === 'no')).why === 'fion-wait', 'le lanceur avant la fermeture → no (fion-wait)');
      await sleep(Math.max(0, opens + 30 - Date.now()));
      const [n1, n2] = [me.log.length, other.log.length];
      me.send({ t: 'do', rev: st.rev, a: 'fion' });
      other.send({ t: 'do', rev: st.rev, a: 'fion' });
      const next = await a.wait((m) => m.t === 'state' && m.rev > st.rev, 4000, 'state après Fion');
      await sleep(300);
      const nos = [...me.log.slice(n1), ...other.log.slice(n2)].filter((m) => m.t === 'no');
      const l = next.game.last ?? {};
      ok(next.rev === st.rev + 1 && l.type === 'fion', `Fion crié par les deux au même rev : un seul appliqué (par ${l.by === st.game.current ? 'le lanceur' : 'l\'adversaire'}, ${l.wrong ? 'à tort' : 'juste'})`, l);
      ok(nos.length === 1 && nos[0].why === 'rev', 'le second Fion → no (rev)', nos);
      const after = a.log.filter((m) => m.t === 'state' && m.rev > st.rev + 1);
      ok(after.length === 0, 'rien d\'autre n\'a été appliqué', after.length);
      for (const c of [me, other]) c.mark = c.log.length; // le no et les state de la course sont lus
    };
    const hook = async (st) => {
      const g = st.game;
      if (!fions && st.fion && G.canCallFion(g) && !g.finalRound) return race(st);
      if (cheats || st.fion || !g.turn.roll || !G.rollScores(g) || g.turn.selection.length) return;
      cheats++;
      const me = byseat[g.current];
      const other = byseat[1 - g.current];
      const n0 = st.rev;
      other.send({ t: 'do', rev: st.rev, a: 'roll' });
      const n1 = await other.wait((m) => m.t === 'no');
      ok(n1.why === 'turn', 'do hors tour → no (turn)', n1);
      me.send({ t: 'do', rev: st.rev - 1, a: 'bank' });
      ok((await me.wait((m) => m.t === 'no')).why === 'rev', 'do avec un rev périmé → no (rev)');
      me.send({ t: 'do', rev: st.rev, a: 'farkle' });
      ok((await me.wait((m) => m.t === 'no')).why === 'scores', '« rien ne marque » alors que le lancer marque → no (scores)');
      for (const a2 of ['tdb', 'undo']) {
        me.send({ t: 'do', rev: st.rev, a: a2 });
        ok((await me.wait((m) => m.t === 'no')).why === 'action', `do ${a2} → no (action)`);
      }
      if (!G.canCallFion(g)) {
        me.send({ t: 'do', rev: st.rev, a: 'fion' });
        ok((await me.wait((m) => m.t === 'no')).why === 'fion', `do fion sans 3 dés lancés (${g.turn.diceLeft} en main) → no (fion)`);
        other.send({ t: 'do', rev: st.rev, a: 'fion' });
        ok((await other.wait((m) => m.t === 'no')).why === 'fion', 'do fion de l\'adversaire, hors de son tour, sans 3 dés → no (fion), pas (turn)');
      }
      me.send({ t: 'do', rev: st.rev, a: 'toggle', c: 42 });
      ok((await me.wait((m) => m.t === 'no')).why === 'illegal', 'toggle d\'un dé absent → no (illegal)');
      const st1 = await me.wait((m) => m.t === 'state');
      ok(st1.rev === n0, 'après un refus : state à jour, rev inchangé');
      me.send({ type: 'act', rev: st.rev, by: 'x', game: { ...g, players: g.players.map((p) => ({ ...p, score: 9999 })) } });
      me.send({ type: 'reset', rev: st.rev, by: 'x', game: null });
      ok(await me.silent(300), 'messages au format de la table (act, reset) → ignorés');
      ok(a.lastState().game.players.every((p) => p.score < 9999), 'le score n\'a pas bougé');
    };
    const t0 = Date.now();
    const sentBefore = a.sent + b.sent;
    // jusqu'à la course au Fion : garder un seul 1 ou 5 à la fois, pour arriver vite à 3 dés en main
    const steer = (g) => {
      if (fions || !g.turn.roll || !G.rollScores(g) || g.turn.diceLeft <= 3) return move(g);
      const one = g.turn.roll.find((d) => d.v === 1 || d.v === 5);
      const have = G.selectionColors(g);
      if (!one) return move(g);
      if (!have.length) return { a: 'toggle', c: one.c };
      if (have.length === 1 && have[0] === one.c) return { a: 'keep' };
      return move(g);
    };
    const { st, moves } = await playOut(dA, hook, steer);
    ok(st.phase === MATCH.over && Math.max(...st.game.players.map((p) => p.score)) >= 3000, `partie finie au score en ${moves} intentions (${Date.now() - t0} ms) : ${st.game.players.map((p) => p.score).join(' – ')}`);
    ok(cheats === 1, 'tricheries tentées en cours de partie');
    ok(fions === 1, 'course au Fion jouée en cours de partie');
    const ov = await a.wait((m) => m.t === 'over', 6000, 'over');
    await b.wait((m) => m.t === 'over', 6000, 'over');
    ok(ov.reason === END.score && Array.isArray(ov.deltas) && ov.deltas.length === 2, `over : reason score, deltas ${JSON.stringify(ov.deltas)}`);
    const top = Math.max(...ov.game.players.map((p) => p.score));
    const winners = ov.game.players.map((p, i) => (p.score === top ? i : -1)).filter((i) => i >= 0);
    ok(winners.length === 1 ? ov.winner === winners[0] : ov.winner === null, `over : winner ${ov.winner}`);
    ok(![...a.log, ...b.log].some((m) => JSON.stringify(m).includes('"seed"')), `aucun des ${a.log.length + b.log.length} messages reçus du duel ne contient la graine`);
    const seatA = fa.seat;
    const after = { a: await trophiesOf(pa.id), b: await trophiesOf(pb.id) };
    ok(after.a === before.a + ov.deltas[seatA] && after.b === before.b + ov.deltas[1 - seatA], `trophées enregistrés : A ${before.a} → ${after.a}, B ${before.b} → ${after.b}`);
    const results = (await req('GET', '/api/results?limit=20')).data.results;
    const r = results.find((x) => x.gameId === resultId(match, 1));
    ok(r && r.mode === 'online' && r.end === END.score && r.rated, `GET /api/results : résultat ${resultId(match, 1)} (mode online, end score)`, r);
    // doublon : un second envoi du même duel ne compte pas
    a.send({ t: 'dev', op: 'repost' });
    const dup = await a.wait((m) => m.t === 'dev');
    ok(dup.duplicate === true && JSON.stringify(dup.deltas) === JSON.stringify(ov.deltas), 'second postOnline du même duel → doublon, mêmes écarts');
    ok((await trophiesOf(pa.id)) === after.a, 'trophées inchangés après le doublon');
    const forged = await req('POST', '/api/results', { v: 1, gameId: resultId(match, 2), endedAt: Date.now(), players: [{ pid: pa.id, name: pa.name, score: 5000 }, { pid: pb.id, name: pb.name, score: 0 }] });
    ok(forged.status === 400, `POST /api/results d'un faux ${resultId(match, 2)} → 400`);
    console.log(`     comptage : ${a.sent + b.sent - sentBefore} messages envoyés par les clients pendant la partie (${moves} intentions + tricheries), ${a.log.length} messages reçus par A`);
    // stats du profil
    const stats = (await req('GET', `/api/profiles/${pa.id}/stats`)).data;
    ok(stats.online?.games === 1 && stats.modes?.online === 1 && stats.modes?.classic === 0, `profileStats : online ${JSON.stringify(stats.online)}, modes ${JSON.stringify(stats.modes)}`);
  }

  /* ---------- Revanche ---------- */
  {
    const { a, b, byseat, match } = dA;
    const starter = G.rematchStarter(a.lastState().game);
    a.send({ t: 'rematch' });
    const rq = await b.wait((m) => m.t === 'rematch');
    ok(rq.by === dA.fa.seat, 'rematch d\'un joueur → l\'autre reçoit rematch { by }');
    b.send({ t: 'rematch' });
    const st = await a.wait((m) => m.t === 'state' && m.phase === MATCH.playing, 4000, 'state revanche');
    ok(st.game.starter === starter && st.game.players.every((p) => p.score === 0), `revanche : nouvelle partie, place ${st.game.starter} commence (règle : ${starter})`);
    ok(st.players[0].trophies === (await trophiesOf(st.players[0].pid)), 'revanche : trophées affichés à jour');
    // une intention puis abandon de la place qui ne joue pas
    const loser = 1 - st.game.current;
    byseat[st.game.current].send({ t: 'do', rev: st.rev, a: 'roll' });
    await a.wait((m) => m.t === 'state' && m.rev > st.rev);
    byseat[loser].send({ t: 'resign' });
    const ov = await a.wait((m) => m.t === 'over', 6000, 'over (abandon)');
    ok(ov.reason === END.resign && ov.winner === 1 - loser, `abandon : over reason resign, winner ${ov.winner}`);
    ok(ov.deltas[loser] < 0 || ov.deltas[loser] === 0, `abandon : écart du perdant ${ov.deltas[loser]}`);
    const r = (await req('GET', '/api/results?limit=20')).data.results.find((x) => x.gameId === resultId(match, 2));
    ok(r && r.end === END.resign && r.players[loser].score === 0 && r.players[1 - loser].score === 1 && Number.isInteger(r.players[loser].real), 'résultat de forfait : scores de la note 1 et 0, vrais scores à part (real)', r?.players);
    // provocation sur l'écran de fin (après la revanche : attendre T.taunt plus tôt ferait passer son délai)
    await sleep(Math.max(0, tauntB + T.taunt + 200 - Date.now()));
    b.send({ t: 'taunt', id: TAUNTS[3] });
    const tov = await a.wait((m) => m.t === 'taunt', 4000, 'taunt (fin)');
    ok(tov.seat === dA.fb.seat && tov.id === TAUNTS[3], `taunt sur l'écran de fin (après ${T.taunt} ms) → accepté`);
    await Promise.all([a.close(), b.close()]);
  }

  /* ---------- Coupure et reprise, connexion remplacée, abandon pour absence ---------- */
  {
    const d = await duel(pc, pd);
    const { a, b, fa, match } = d;
    a.close();
    const gone = await b.wait((m) => m.t === 'state' && m.gone[fa.seat] !== null, 4000, 'state gone');
    ok(Number.isFinite(gone.gone[fa.seat]), 'coupure : l\'adversaire voit gone[place] (heure de la coupure)');
    await sleep(Math.round(TT.gone / 6));
    const a2 = new Client('A2', `/api/match/${match}`);
    await a2.opened;
    a2.send({ t: 'join', proto: PROTO, ticket: fa.ticket });
    const back = await a2.wait((m) => m.t === 'state');
    ok(back.phase === MATCH.playing && back.game && back.you === fa.seat && back.gone[fa.seat] === null, 'reprise avant le délai : state complet, place retrouvée');
    const seen = await b.wait((m) => m.t === 'state' && m.gone[fa.seat] === null, 4000, 'state retour');
    ok(!!seen, 'l\'adversaire voit le retour');
    // la partie continue
    const cur = back.game.current;
    const actor = cur === fa.seat ? a2 : b;
    actor.send({ t: 'do', rev: back.rev, a: 'roll' });
    const moved = await a2.wait((m) => m.t === 'state' && m.rev === back.rev + 1, 4000, 'state après reprise');
    ok(!!moved.game.turn.roll, 'la partie se poursuit après la reprise');
    // une troisième connexion avec le même jeton remplace la précédente
    a2.send({ t: 'taunt', id: TAUNTS[4] });
    await b.wait((m) => m.t === 'taunt' && m.id === TAUNTS[4], 4000, 'taunt avant remplacement');
    const a3 = new Client('A3', `/api/match/${match}`);
    await a3.opened;
    a3.send({ t: 'join', proto: PROTO, ticket: fa.ticket });
    await a3.wait((m) => m.t === 'state');
    ok((await a2.closed) === CLOSE_REPLACED, `même place rejointe ailleurs : l'ancienne connexion est fermée (${CLOSE_REPLACED})`);
    a3.send({ t: 'taunt', id: TAUNTS[5] });
    await sleep(300);
    ok(!b.log.some((m) => m.t === 'taunt' && m.id === TAUNTS[5]), 'connexion remplacée : le délai des provocations est repris (trop tôt → ignoré)');
    // absence : A part et ne revient pas
    const t0 = Date.now();
    a3.close();
    const ov = await b.wait((m) => m.t === 'over', TT.gone + 6000, 'over (absence)');
    ok(ov.reason === END.gone && ov.winner === 1 - fa.seat, `absent ${Date.now() - t0} ms (délai ${TT.gone}) : over reason gone, le présent gagne`);
    await b.close();
  }

  /* ---------- Délais dépassés ---------- */
  {
    const d = await duel(pe, pf);
    const { a, b } = d;
    const st = a.lastState();
    const first = st.game.current;
    const t1 = await a.wait((m) => m.t === 'state' && m.game?.last?.type === 'timeout', TT.decide + 3000, 'délai dépassé');
    ok(t1.game.current === 1 - first && t1.strikes[first] === 1, `délai dépassé (${TT.decide} ms) : tour perdu, strikes ${JSON.stringify(t1.strikes)}`);
    const ov = await a.wait((m) => m.t === 'over', 3 * TT.decide + 4000, 'over (délais)');
    ok(ov.reason === END.timeout && ov.winner === 1 - first, `deux délais de suite pour la même place → over reason timeout, winner ${ov.winner}`);
    await Promise.all([a.close(), b.close()]);
  }

  /* ---------- Annulation si l'un n'est pas prêt ---------- */
  {
    const d = await duel(pg, ph, { ready: false });
    const { a, b, fa, fb } = d;
    const sinceA = (d.la.log.find((m) => m.t === 'queued') || {}).since;
    a.send({ t: 'taunt', id: TAUNTS[0] });
    await sleep(300);
    ok(![...a.log, ...b.log].some((m) => m.t === 'taunt'), 'taunt pendant l\'attente « prêt » → ignoré');
    a.send({ t: 'ready' });
    const ov = await a.wait((m) => m.t === 'over', TT.ready + 4000, 'over (annulé)');
    ok(ov.reason === END.cancel && ov.winner === null && JSON.stringify(ov.deltas) === '[0,0]', 'un seul prêt : duel annulé, rien de compté');
    const st = await b.wait((m) => m.t === 'state' && m.phase === MATCH.cancelled, 4000, 'state cancelled');
    ok(!!st, 'state phase cancelled');
    ok((await trophiesOf(pg.id)) === (await trophiesOf(ph.id)), 'trophées inchangés');
    // le joueur prêt retourne en file avec son ancienneté
    const back = await queue('retour', pg.id);
    const q = await back.wait((m) => m.t === 'queued');
    ok(q.since === sinceA, `retour en file : ancienneté gardée (since ${q.since} = ${sinceA})`);
    const other = await queue('retour2', ph.id);
    const q2 = await other.wait((m) => m.t === 'queued' || m.t === 'found');
    ok(q2.t === 'found' || q2.since > sinceA, 'celui qui n\'était pas prêt repart de zéro');
    await Promise.all([a.close(), b.close(), back.close(), other.close()]);
    void fa;
    void fb;
  }

  console.log(`\n${pass} ok, ${fail} échec(s)`);
  process.exit(fail ? 1 : 0);
}

main().catch((e) => {
  console.error('ARRÊT :', e.message);
  console.log(`\n${pass} ok, ${fail + 1} échec(s)`);
  process.exit(1);
});

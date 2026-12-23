// Tables et duels côté serveur (contrat, sections 4 et 5) : accusé de réception, remise à zéro annulable, états refusés,
// ménage à 30 jours, liste sans HTML ; clé à l'entrée en file, résultat de duel gardé tant que Profiles est en panne.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeServer, worker, key } from './server-env.js';
import * as G from '../js/game.js';
import { PROTO, T, MATCH, END, ERR } from '../js/online/proto.js';

const DAY = 86_400_000;
const UP = { upgrade: 'websocket' };
const game = (names = ['Ana', 'Bert']) => G.newGame({ names, target: 3000 });

/** Un appareil à la table `code` : say(message) envoie et rend la dernière réponse d'état. */
async function sit(s, code = 'ABCDE') {
  const res = await worker.fetch(new Request(`https://test.local/api/table/${code}`, { headers: UP }), s.env);
  const ws = res.webSocket;
  const table = s.table(code);
  return {
    ws,
    table,
    async say(msg) {
      await table.webSocketMessage(ws, JSON.stringify(msg));
      return ws.last('state');
    },
  };
}

test('table : ack de la dernière opération acceptée ; la même renvoyée n’est pas rejouée', async () => {
  const s = makeServer();
  const a = await sit(s);
  const b = await sit(s);
  assert.equal(a.ws.last('state').ack, null, 'table neuve');
  const g = game();
  let st = await a.say({ type: 'reset', id: 'o1', by: 'A', rev: 0, game: g });
  assert.deepEqual([st.rev, st.ack, st.by, st.op], [1, { by: 'A', id: 'o1' }, 'A', 'reset']);
  assert.deepEqual(b.ws.last('state').ack, { by: 'A', id: 'o1' }, 'dans tous les états, pour tous');
  const g2 = G.addDie(g, 1);
  st = await a.say({ type: 'act', id: 'o2', by: 'A', rev: 1, game: g2 });
  assert.deepEqual([st.rev, st.ack.id], [2, 'o2']);
  // réponse perdue : l'app renvoie, avec l'ancien rev
  const seen = b.ws.sent.length;
  st = await a.say({ type: 'act', id: 'o2', by: 'A', rev: 1, game: g2 });
  assert.deepEqual([st.rev, st.ack.id, st.rejected, st.game.turn.selection.length], [2, 'o2', undefined, 1]);
  assert.equal(b.ws.sent.length, seen, 'personne d’autre n’est dérangé');
  // le même id d'un autre appareil n'est pas le sien
  st = await b.say({ type: 'act', id: 'o2', by: 'B', rev: 1, game: g2 });
  assert.equal(st.rejected, true);
  // nouvelle connexion : l'ack est dans le premier état
  assert.deepEqual((await sit(s)).ws.last('state').ack, { by: 'A', id: 'o2' });
  // vieille app, sans id : acceptée, plus d'ack
  st = await b.say({ type: 'act', by: 'B', rev: 2, game: g2 });
  assert.deepEqual([st.rev, st.ack], [3, null]);
});

test('table : reset annulable, y compris « plus de partie » ; undo comme avant', async () => {
  const s = makeServer();
  const a = await sit(s);
  const [g1, g2] = [game(), game(['Cid', 'Dun'])];
  let st = await a.say({ type: 'reset', id: '1', by: 'A', rev: 0, game: g1 });
  assert.equal(st.canUndo, false, 'première partie d’une table neuve : rien à annuler');
  st = await a.say({ type: 'act', id: '2', by: 'A', rev: 1, game: G.addDie(g1, 1) });
  st = await a.say({ type: 'reset', id: '3', by: 'A', rev: 2, game: g2 });
  assert.deepEqual([st.game.id, st.canUndo], [g2.id, true]);
  st = await a.say({ type: 'undo', id: '4', by: 'A', rev: 3 });
  assert.deepEqual([st.game.id, st.game.turn.selection.length, st.ack.id], [g1.id, 1, '4'], 'la partie d’avant revient');
  st = await a.say({ type: 'undo', id: '5', by: 'A', rev: 4 });
  assert.deepEqual([st.game.turn.selection.length, st.canUndo], [0, false]);
  st = await a.say({ type: 'undo', id: '6', by: 'A', rev: 5 });
  assert.equal(st.rejected, true);
  st = await a.say({ type: 'reset', id: '7', by: 'A', rev: 5, game: null });
  assert.deepEqual([st.game, st.canUndo], [null, true]);
  st = await a.say({ type: 'undo', id: '8', by: 'A', rev: 6 });
  assert.equal(st.game.id, g1.id);
});

test('table : une table vide ne s’empile pas ; annuler après une nouvelle partie ne la fait jamais disparaître', async () => {
  const s = makeServer();
  const a = await sit(s);
  const [g1, g2] = [game(), game(['Cid', 'Dun'])];
  let st = await a.say({ type: 'act', by: 'A', rev: 0, game: g1 });
  assert.equal(st.canUndo, false, 'premier coup sur une table neuve');
  await a.say({ type: 'reset', by: 'A', rev: 1, game: null }); // retour à l'accueil
  await a.say({ type: 'reset', by: 'A', rev: 2, game: g2 });
  st = await a.say({ type: 'act', by: 'A', rev: 3, game: G.addDie(g2, 1) });
  st = await a.say({ type: 'undo', by: 'A', rev: 4 });
  assert.deepEqual([st.game.id, st.game.turn.selection.length], [g2.id, 0]);
  st = await a.say({ type: 'undo', by: 'A', rev: 5 });
  assert.deepEqual([st.game.id, st.canUndo], [g1.id, false], 'la partie d’avant, pas une table vide');
});

test('table : annuler au-delà de l’ouverture (`then`) recule d’un cran à chaque fois', async () => {
  const s = makeServer();
  const a = await sit(s);
  const b = await sit(s);
  const steps = [game()];
  for (const v of [1, 5, 1]) steps.push(G.addDie(steps.at(-1), v));
  await a.say({ type: 'reset', by: 'A', rev: 0, game: steps[2] }); // deux dés déjà saisis à l'ouverture
  await a.say({ type: 'act', by: 'A', rev: 1, game: steps[3] });
  const seen = [];
  for (const [k, then] of [steps[2], steps[1], steps[0]].entries()) {
    const st = await a.say({ type: 'undo', id: `u${k}`, by: 'A', rev: 2 + k, then });
    assert.equal(st.rejected, undefined);
    assert.equal(st.canUndo, false);
    seen.push(b.ws.last('state').game.turn.selection.length);
  }
  assert.deepEqual(seen, [2, 1, 0], 'les autres appareils aussi');
  // sans `then` (vieille app), ou injouable : refusé, la partie reste
  for (const then of [undefined, null, { ...steps[1], current: 9 }]) {
    const st = await a.say({ type: 'undo', by: 'A', rev: 5, then });
    assert.deepEqual([st.rejected, st.rev, st.game.id], [true, 5, steps[0].id]);
  }
  // `then` ne prend jamais le pas sur l'historique de la table
  await a.say({ type: 'act', by: 'A', rev: 5, game: steps[1] });
  assert.equal((await a.say({ type: 'undo', by: 'A', rev: 6, then: steps[3] })).game.turn.selection.length, 0);
});

test('table : un état que l’app ne saurait pas jouer est refusé, la partie reste', async () => {
  const s = makeServer();
  const a = await sit(s);
  const g = game();
  await a.say({ type: 'reset', by: 'A', rev: 0, game: g });
  const evil = [
    { ...g, players: [{ ...g.players[0], color: '"><img src=x>' }, g.players[1]] },
    { ...g, phase: 'draft' },
    { ...g, current: 9 },
    {},
    [],
    'x',
  ];
  for (const type of ['act', 'reset'])
    for (const bad of evil) {
      const st = await a.say({ type, id: 'x', by: 'A', rev: 1, game: bad });
      assert.deepEqual([st.rejected, st.rev, st.game.id], [true, 1, g.id], JSON.stringify(bad).slice(0, 80));
    }
  assert.equal((await a.say({ type: 'act', id: 'n', by: 'A', rev: 1, game: null })).rejected, true, 'act sans partie');
});

test('table : historique borné à 200, une seule alarme quel que soit le nombre de coups', async () => {
  const s = makeServer();
  const a = await sit(s);
  const g = game();
  await a.say({ type: 'reset', by: 'A', rev: 0, game: g });
  for (let rev = 1; rev <= 230; rev++) await a.say({ type: 'act', id: `n${rev}`, by: 'A', rev, game: g });
  const ctx = a.table.testCtx;
  assert.equal([...ctx.kv.keys()].filter((k) => k.startsWith('h:')).length, 200);
  await sit(s);
  assert.equal(ctx.alarms, 1);
});

test('table : effacée 30 jours après la dernière activité, pas avant', async () => {
  const s = makeServer();
  const a = await sit(s);
  const ctx = a.table.testCtx;
  const t0 = s.clock.now;
  assert.equal(ctx.alarm, t0 + 30 * DAY);
  await a.say({ type: 'reset', by: 'A', rev: 0, game: game() });
  s.clock.now = t0 + 10 * DAY;
  await a.say({ type: 'act', by: 'A', rev: 1, game: game() });
  a.ws.close(1000);
  s.clock.now = t0 + 30 * DAY;
  ctx.alarm = null;
  await a.table.alarm();
  assert.equal(ctx.alarm, t0 + 40 * DAY, 'jouée au dixième jour : repoussée');
  assert.ok(ctx.kv.has('meta'));
  // une visite sans jouer compte aussi
  s.clock.now = t0 + 35 * DAY;
  const v = await sit(s);
  s.clock.now = t0 + 40 * DAY;
  await a.table.alarm();
  assert.equal(ctx.alarm, t0 + 41 * DAY, 'un appareil est connecté : jamais effacée sous ses yeux');
  v.ws.close(1000);
  s.clock.now = t0 + 41 * DAY;
  await a.table.alarm();
  assert.equal(ctx.alarm, t0 + 65 * DAY);
  s.clock.now = t0 + 65 * DAY;
  await a.table.alarm();
  assert.equal(ctx.kv.size, 0);
  assert.equal(ctx.alarm, null);
  // le code sert de nouveau, table neuve
  const again = await sit(s);
  assert.deepEqual([again.ws.last('state').rev, again.ws.last('state').game], [0, null]);
});

test('liste des tables : ni balise ni valeur inconnue', async () => {
  const s = makeServer();
  const a = await sit(s);
  const g = game(['<b>Ana"', 'Bert']);
  g.players[1].head = 'mage';
  assert.equal((await a.say({ type: 'reset', by: 'A', rev: 0, game: g })).rejected, undefined);
  const { tables } = (await s.req('GET', '/api/tables')).data;
  assert.equal(tables.length, 1);
  assert.ok(!/[<>]|\\"/.test(JSON.stringify(tables)), JSON.stringify(tables));
  assert.deepEqual([tables[0].phase, tables[0].mode, tables[0].players[1].head], ['playing', 'classic', 'mage']);
  // état d'avant la validation, déjà gardé par une table
  const m = a.table.testCtx.kv.get('meta');
  Object.assign(m.game, { phase: '<img src=x>', mode: '<b>', players: [{ name: 'x<script>', score: '<i>', head: '"><img>' }] });
  await a.table.note(null, true);
  const t = (await s.req('GET', '/api/tables')).data.tables[0];
  assert.ok(!/[<>]/.test(JSON.stringify(t)), JSON.stringify(t));
});

/* ---------- Duel ---------- */

async function lobby(s, msg) {
  const { webSocket: ws } = await worker.fetch(new Request('https://test.local/api/lobby', { headers: UP }), s.env);
  await s.env.LOBBY.get('global').webSocketMessage(ws, JSON.stringify({ t: 'hello', proto: PROTO, ...msg }));
  return ws;
}

test('file du duel : la clé dit que le profil est à cet appareil', async () => {
  const s = makeServer();
  const [a] = (await s.req('POST', '/api/profiles', { names: ['Ana'] })).data.profiles;
  const code = async (msg) => (await lobby(s, msg)).sent[0];
  assert.deepEqual(await code({ pid: a.id }), { t: 'error', code: ERR.key }, 'sans clé');
  assert.deepEqual(await code({ pid: a.id, key: 'courte' }), { t: 'error', code: ERR.key });
  assert.deepEqual(await code({ pid: 'inconnu', key: key(1) }), { t: 'error', code: ERR.profile });
  assert.deepEqual(await code({ pid: a.id, key: key(1), proto: 2 }), { t: 'error', code: ERR.update });
  const ws = await lobby(s, { pid: a.id, key: key(1) });
  assert.equal(ws.sent[0].t, 'queued', 'pas réclamé : la clé est liée');
  assert.ok(!JSON.stringify(ws.att).includes(key(1)), 'la clé ne reste nulle part');
  assert.equal((await s.req('PATCH', `/api/profiles/${a.id}`, { crest: 1 }, key(1))).status, 200);
  assert.deepEqual(await code({ pid: a.id, key: key(2) }), { t: 'error', code: ERR.key });
});

test('duel : Profiles en panne 23 h, le résultat attend et finit par compter une fois', async (t) => {
  const t0 = Date.UTC(2026, 11, 24);
  t.mock.timers.enable({ apis: ['Date'], now: t0 });
  t.mock.method(console, 'error', () => {});
  const s = makeServer({ now: t0 });
  const at = (ms) => {
    t.mock.timers.setTime(ms);
    s.clock.now = ms;
  };
  const ps = (await s.req('POST', '/api/profiles', { names: ['Ana', 'Bert'] })).data.profiles;
  const m = s.env.MATCHES.get('m1');
  await m.setup({ id: 'm1', seats: ps.map((p, k) => ({ pid: p.id, name: p.name, trophies: 300, since: 0, ticket: `t${k}` })) });
  const ws = [];
  for (const k of [0, 1]) {
    const { webSocket } = await m.fetch(new Request('https://test.local/', { headers: UP }));
    await m.webSocketMessage(webSocket, JSON.stringify({ t: 'join', proto: PROTO, ticket: `t${k}` }));
    await m.webSocketMessage(webSocket, JSON.stringify({ t: 'ready' }));
    ws.push(webSocket);
  }
  assert.equal(ws[0].last('state').phase, MATCH.playing);
  const profiles = s.profiles();
  const real = profiles.postOnline.bind(profiles);
  let calls = 0;
  let down = true;
  profiles.postOnline = (r) => {
    calls++;
    if (down) throw new Error('panne');
    return real(r);
  };
  await m.webSocketMessage(ws[1], JSON.stringify({ t: 'resign' }));
  assert.equal(ws[0].last('over').reason, END.resign);
  assert.equal(ws[0].last('over').deltas, null, 'écarts pas encore connus');
  const ctx = m.testCtx;
  while (ctx.alarm < t0 + 23 * 3600_000) {
    at(ctx.alarm);
    await m.alarm();
    assert.ok(ctx.kv.has('m'), `gardé après ${(ctx.alarm - t0) / 60_000} min`);
  }
  assert.ok(calls > 10 && calls < 70, `essais espacés (${calls})`);
  assert.equal(ws[0].sent.filter((x) => x.t === 'over').length, 1, 'les essais ratés ne redisent rien aux joueurs');
  down = false;
  at(ctx.alarm);
  await m.alarm();
  assert.equal(ws[0].last('over').deltas.length, 2);
  const list = (await s.req('GET', '/api/profiles')).data.profiles;
  assert.deepEqual(list.map((p) => [p.name, p.games, p.wins]).sort(), [['Ana', 1, 1], ['Bert', 1, 0]]);
  // puis le ménage ordinaire
  at(ctx.alarm);
  await m.alarm();
  assert.equal(ctx.kv.has('m'), false);
  assert.ok(T.keep > 0);
});

/** Un duel commencé entre deux profils neufs ; `old` : créé avant PROTO 3. enter(place, proto) : (re)connexion. */
async function fight(t, { old = false } = {}) {
  const t0 = Date.UTC(2026, 11, 24);
  t.mock.timers.enable({ apis: ['Date'], now: t0 });
  t.mock.method(console, 'error', () => {});
  const s = makeServer({ now: t0 });
  const ps = (await s.req('POST', '/api/profiles', { names: ['Ana', 'Bert'] })).data.profiles;
  const m = s.env.MATCHES.get('m1');
  await m.setup({ id: 'm1', seats: ps.map((p, k) => ({ pid: p.id, name: p.name, trophies: 300, since: 0, ticket: `t${k}` })) });
  await s.env.LOBBY.get('global').duel({ match: 'm1', pids: ps.map((p) => p.id), live: true });
  const enter = async (seat, proto = PROTO, o = m) => {
    const { webSocket: ws } = await o.fetch(new Request('https://test.local/', { headers: UP }));
    await o.webSocketMessage(ws, JSON.stringify({ t: 'join', proto, ticket: `t${seat}` }));
    return ws;
  };
  const ws = [await enter(0), await enter(1)];
  for (const w of ws) await m.webSocketMessage(w, JSON.stringify({ t: 'ready' }));
  if (old) for (const k of ['proto', 'fion']) delete m.m[k];
  const scores = async () => (await s.req('GET', '/api/profiles')).data.profiles.map((p) => [p.name, p.trophies, p.games]).sort();
  return { s, m, ws, enter, scores, t0 };
}

test('duel commencé avant une mise à jour du protocole : l’ancienne app revient, il est annulé, rien n’est noté', async (t) => {
  const { s, m, enter, scores } = await fight(t, { old: true });
  assert.equal(m.m.phase, MATCH.playing);
  const online = async () => (await s.req('GET', '/api/online')).data.playing;
  assert.equal(await online(), 2);
  const bad = await enter(7, 2); // mauvais jeton : rien ne bouge
  assert.deepEqual([bad.sent[0].code, m.m.phase], [ERR.update, MATCH.playing]);
  const first = await enter(0, 2);
  assert.deepEqual(first.sent.at(-1), { t: 'error', code: ERR.update });
  assert.equal(m.m.phase, MATCH.cancelled);
  assert.equal((await enter(1, 2)).sent.at(-1).code, ERR.update);
  assert.equal(await online(), 0, 'le Lobby est prévenu');
  assert.deepEqual(await scores(), [['Ana', 300, 0], ['Bert', 300, 0]]);
});

test('duel d’aujourd’hui : se dire d’un vieux protocole n’annule rien', async (t) => {
  const { m, ws, enter } = await fight(t);
  assert.equal((await enter(1, PROTO - 1)).sent.at(-1).code, ERR.update);
  assert.equal(m.m.phase, MATCH.playing);
  assert.equal(ws[0].last('over'), undefined);
});

test('objet Match arrêté entre la fin et la réponse de Profiles : l’alarme renvoie la note, une seule fois', async (t) => {
  for (const before of [true, false]) {
    // before : arrêté avant que Profiles ait écrit ; sinon juste après
    const { s, m, ws, enter, scores } = await fight(t);
    const profiles = s.profiles();
    const real = profiles.postOnline.bind(profiles);
    let reached;
    const asked = new Promise((r) => (reached = r));
    profiles.postOnline = (r) => {
      if (!before) real(r);
      reached();
      return new Promise(() => {}); // la réponse ne vient jamais
    };
    void m.webSocketMessage(ws[1], JSON.stringify({ t: 'resign' }));
    await asked;
    profiles.postOnline = real;
    const ctx = m.testCtx;
    assert.equal(ctx.alarm, Date.now() + T.retry, 'l’alarme est déjà posée');
    const again = new m.constructor(ctx, s.env); // nouvel objet, même stockage
    t.mock.timers.setTime(ctx.alarm);
    s.clock.now = ctx.alarm;
    await again.alarm();
    assert.deepEqual(ws[0].last('over').deltas.length, 2);
    assert.deepEqual((await scores()).map((x) => x[2]), [1, 1]);
    assert.equal(ctx.kv.get('m').retryAt, undefined);
    // duel arrêté ainsi avec l'ancien code (pas d'heure d'essai) : la reconnexion suffit
    const m2 = ctx.kv.get('m');
    ctx.kv.set('m', { ...m2, over: { ...m2.over, deltas: null } });
    const back = await enter(0, PROTO, new m.constructor(ctx, s.env));
    assert.equal(back.last('over').deltas.length, 2);
    assert.deepEqual((await scores()).map((x) => x[2]), [1, 1], 'pas compté deux fois');
    t.mock.timers.reset();
    t.mock.restoreAll();
  }
});

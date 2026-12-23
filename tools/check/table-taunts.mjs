#!/usr/bin/env node
// Fumée des provocations aux tables (scripts/worker.js, objet Table) : de vrais clients WebSocket Node contre un
// serveur local (wrangler dev). Trois appareils sur une table neuve, une partie posée par `act`, un joueur choisi par
// appareil, puis les provocations : reçues par tous avec le bon nom, délai par appareil (et conservé après un nouveau
// `seat`), id inconnu, appareil sans joueur et appareil « * » ignorés, rev inchangé.
//
//   npm run build
//   wrangler dev --env="" --port <port> --ip 127.0.0.1 --persist-to <dossier temporaire>
//   node tools/check/table-taunts.mjs http://127.0.0.1:<port>
//
// Ouvre une table de test (code au hasard) : serveur local uniquement.
// Sans dépendance : WebSocket de Node (≥ 22).
import * as G from '../../js/game.js';
import { T } from '../../js/online/proto.js';

const BASE = (process.argv[2] || 'http://127.0.0.1:8787').replace(/\/$/, '');
if (!/^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(BASE)) {
  console.error('Refus : ce script ouvre une table de test. Serveur local uniquement.');
  process.exit(2);
}
const WS = BASE.replace(/^http/, 'ws');
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE = Array.from({ length: 5 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
const QUIET = 700; // « rien reçu » : silence de la table pendant ce temps

let pass = 0;
let fail = 0;
const ok = (cond, label, extra) => {
  if (cond) pass++;
  else fail++;
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && extra !== undefined ? ` — ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  return cond;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Un appareil : sa connexion, ses messages reçus, de quoi attendre le prochain qui convient. */
function device(by) {
  const ws = new WebSocket(`${WS}/api/table/${CODE}`);
  const d = { by, ws, got: [], waiters: [] };
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data);
    d.got.push(msg);
    for (const w of [...d.waiters]) if (w.pred(msg)) {
      d.waiters.splice(d.waiters.indexOf(w), 1);
      w.done(msg);
    }
  });
  d.open = new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', () => rej(new Error(`connexion refusée (${by})`)), { once: true });
  });
  /** Prochain message (à partir de maintenant) qui satisfait pred, ou null après ms. */
  d.next = (pred, ms = 3000) =>
    new Promise((res) => {
      const w = { pred, done: (m) => (clearTimeout(w.t), res(m)) };
      w.t = setTimeout(() => {
        d.waiters.splice(d.waiters.indexOf(w), 1);
        res(null);
      }, ms);
      d.waiters.push(w);
    });
  d.send = (msg) => ws.send(JSON.stringify(msg));
  return d;
}

const isTaunt = (m) => m.type === 'taunt';
/** Envoie une provocation depuis `from` ; rend ce que chaque appareil a reçu (message ou null). */
async function taunt(from, all, id, ms = 3000) {
  const waits = all.map((d) => d.next(isTaunt, ms));
  from.send({ type: 'taunt', id });
  return Promise.all(waits);
}

async function main() {
  console.log(`table ${CODE} sur ${BASE}`);
  const health = await fetch(`${BASE}/api/health`).then((r) => r.json()).catch(() => null);
  if (!ok(health?.ok === true, 'serveur local joignable (/api/health)', health)) return;

  const A = device('zz-appareil-A');
  const B = device('zz-appareil-B');
  const C = device('zz-appareil-C');
  const all = [A, B, C];
  const firstState = all.map((d) => d.next((m) => m.type === 'state', 5000));
  await Promise.all(all.map((d) => d.open));
  const s0 = await Promise.all(firstState);
  ok(s0.every((s) => s && s.rev === 0 && s.game === null), 'trois appareils connectés, table neuve (rev 0, pas de partie)', s0.map((s) => s?.rev));

  // pas encore de partie : même avec un joueur choisi, rien ne part
  const seatA = A.next((m) => m.type === 'peers' && m.seats?.some((x) => x.by === A.by));
  A.send({ type: 'seat', by: A.by, name: 'Romain' });
  await seatA;
  let r = await taunt(A, all, 'poule', QUIET);
  ok(r.every((m) => m === null), 'sans partie : provocation ignorée');

  // une partie posée par `act`
  const game = G.newGame({ names: ['Romain', 'Mathurin', 'Gaspard'], target: 3000, virtual: true });
  const acts = all.map((d) => d.next((m) => m.type === 'state' && m.op === 'act'));
  A.send({ type: 'act', rev: 0, game, by: A.by });
  const s1 = await Promise.all(acts);
  ok(s1.every((s) => s?.rev === 1 && s.game?.id === game.id && s.game.phase === 'playing'), 'partie posée par act (rev 1, phase playing)', s1.map((s) => s?.rev));

  // B choisit Mathurin ; C rien pour l'instant
  const seatB = C.next((m) => m.type === 'peers' && m.seats?.some((x) => x.by === B.by && x.name === 'Mathurin'));
  B.send({ type: 'seat', by: B.by, name: 'Mathurin' });
  const peers = await seatB;
  ok(!!peers && peers.seats.every((x) => Object.keys(x).sort().join() === 'by,name'), 'peers : seats sans champ de plus (format inchangé)', peers?.seats);

  // A provoque : les trois la reçoivent, avec le nom de A
  const tA = Date.now();
  r = await taunt(A, all, 'poule');
  ok(r.every((m) => m && m.name === 'Romain' && m.id === 'poule' && m.by === A.by), 'provocation de A reçue par les trois (nom Romain, by A, émetteur compris)', r);
  ok(r.every((m) => m && Object.keys(m).sort().join() === 'by,id,name,type'), 'message { type, name, id, by }', r[0]);

  // trop tôt pour A ; B, lui, peut (délai par appareil)
  r = await taunt(A, all, 'rire', QUIET);
  ok(r.every((m) => m === null), 'A une seconde fois tout de suite : ignorée (délai)');
  r = await taunt(B, all, 'salut');
  ok(r.every((m) => m && m.name === 'Mathurin' && m.id === 'salut'), 'B juste après A : reçue par les trois (délai propre à chaque appareil)', r);

  // C sans joueur choisi, puis avec « * »
  r = await taunt(C, all, 'veine', QUIET);
  ok(r.every((m) => m === null), 'C sans joueur choisi : ignorée');
  const seatC = A.next((m) => m.type === 'peers' && m.seats?.some((x) => x.by === C.by && x.name === '*'));
  C.send({ type: 'seat', by: C.by, name: '*' });
  await seatC;
  r = await taunt(C, all, 'veine', QUIET);
  ok(r.every((m) => m === null), 'C avec « * » : ignorée');

  // délai conservé après un nouveau `seat` (même nom, puis un autre)
  const reseat = B.next((m) => m.type === 'peers');
  A.send({ type: 'seat', by: A.by, name: 'Romain' });
  await reseat;
  r = await taunt(A, all, 'rire', QUIET);
  ok(r.every((m) => m === null), 'A après un nouveau seat (même joueur) : toujours dans le délai, ignorée');
  const reseat2 = B.next((m) => m.type === 'peers' && m.seats?.some((x) => x.by === A.by && x.name === 'Gaspard'));
  A.send({ type: 'seat', by: A.by, name: 'Gaspard' });
  await reseat2;
  r = await taunt(A, all, 'rire', QUIET);
  ok(r.every((m) => m === null), 'A après un seat vers un autre joueur : toujours dans le délai, ignorée');

  // id inconnu : ignoré même une fois le délai passé
  await sleep(Math.max(0, tA + T.taunt + 150 - Date.now()));
  r = await taunt(A, all, 'inconnu', QUIET);
  ok(r.every((m) => m === null), 'id inconnu (délai passé) : ignorée');
  const tA2 = Date.now();
  r = await taunt(A, all, 'rire');
  ok(r.every((m) => m && m.name === 'Gaspard' && m.id === 'rire'), 'A après le délai : reçue par les trois, sous son nouveau nom (Gaspard)', r);

  // rien n'a touché la partie : rev toujours 1 (un nouvel appareil le voit, un coup en rev 1 passe)
  const D = device('zz-appareil-D');
  const sD = await D.next((m) => m.type === 'state', 5000);
  ok(sD?.rev === 1 && sD.game?.id === game.id && sD.canUndo === false, 'rev inchangé après les provocations (snapshot rev 1)', { rev: sD?.rev, canUndo: sD?.canUndo });
  const over = { ...game, phase: 'over', winners: [0] };
  const s2 = B.next((m) => m.type === 'state' && m.op === 'act');
  A.send({ type: 'act', rev: 1, game: over, by: A.by });
  const s2m = await s2;
  ok(s2m?.rev === 2 && !s2m.rejected, 'coup suivant attendu en rev 1 : accepté (rev 2)', s2m && { rev: s2m.rev, rejected: s2m.rejected });

  // écran de fin (phase over) : permise ; D (sans joueur) la reçoit aussi
  r = await taunt(B, [...all, D], 'vielle');
  ok(r.every((m) => m && m.name === 'Mathurin' && m.id === 'vielle'), 'phase over : provocation de B reçue par tous (dont un appareil sans joueur)', r);

  // partie retirée (reset à null) : plus rien
  const s3 = B.next((m) => m.type === 'state' && m.op === 'reset');
  A.send({ type: 'reset', rev: 2, game: null, by: A.by });
  await s3;
  await sleep(Math.max(0, tA2 + T.taunt + 300 - Date.now())); // le délai n'est pas la raison du refus
  r = await taunt(A, all, 'tremble', QUIET);
  ok(r.every((m) => m === null), 'plus de partie (reset) : ignorée');
  const s4 = B.next((m) => m.type === 'state' && m.op === 'act');
  A.send({ type: 'act', rev: 3, game: G.newGame({ names: ['Romain', 'Mathurin'], mode: 'powers', target: 3000 }), by: A.by });
  const s4m = await s4;
  ok(s4m?.game?.phase === 'draft' && !s4m.rejected, 'partie Pouvoirs posée (phase draft)', s4m && { phase: s4m.game?.phase, rejected: s4m.rejected });
  r = await taunt(A, all, 'tremble', QUIET);
  ok(r.every((m) => m === null), 'phase draft : ignorée');

  for (const d of [...all, D]) d.ws.close(1000);
}

try {
  await main();
} catch (e) {
  fail++;
  console.log(`FAIL exception — ${e?.stack ?? e}`);
}
console.log(`\n${pass} ok, ${fail} échec(s)`);
process.exit(fail ? 1 : 0);

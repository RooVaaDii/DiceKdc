#!/usr/bin/env node
// Vérifications de l'API et du service des fichiers, contre un serveur local (wrangler dev).
//   node tools/check/api.cjs http://127.0.0.1:8799
// Écrit des profils et des résultats de test (noms préfixés « zz ») : ne pas lancer contre la production.
// Sans dépendance : fetch et WebSocket de Node (≥ 22).
'use strict';

const BASE = (process.argv[2] || 'http://127.0.0.1:8799').replace(/\/$/, '');
if (/workers\.dev|romain-vadillo/.test(BASE) && !process.argv.includes('--i-know')) {
  console.error('Refus : ce script écrit des données de test. Serveur local uniquement.');
  process.exit(2);
}

let pass = 0;
let fail = 0;
const ok = (cond, label, extra) => {
  if (cond) pass++;
  else fail++;
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && extra !== undefined ? ` — ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
};

async function req(method, path, body, headers = {}) {
  const res = await fetch(BASE + path, {
    method,
    redirect: 'manual',
    headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* pas du JSON */
  }
  return { status: res.status, headers: res.headers, text, data };
}

const run = Date.now().toString(36);
const nm = (s) => `zz${s}${run}`.slice(0, 18);

function wsFirstMessage(path, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(BASE.replace(/^http/, 'ws') + path);
    const t = setTimeout(() => {
      ws.close();
      reject(new Error('timeout'));
    }, timeout);
    ws.onmessage = (ev) => {
      clearTimeout(t);
      ws.close();
      resolve(JSON.parse(ev.data));
    };
    ws.onerror = (e) => {
      clearTimeout(t);
      reject(new Error(e.message || 'erreur WebSocket'));
    };
  });
}

async function main() {
  // --- santé
  let r = await req('GET', '/api/health');
  ok(r.status === 200 && r.data?.ok === true && r.data?.v === 2, 'GET /api/health → {ok:true, v:2}', r.text);
  ok(/application\/json/.test(r.headers.get('content-type') || ''), 'health : content-type JSON');
  r = await req('GET', '/api/nope');
  ok(r.status === 404 && r.data?.error, '/api/nope → 404 JSON', r.status);

  // --- profils : création et liaison par nom
  const A = nm('Ana'), B = nm('Bérénice'), C = nm('Cid'), D = nm('Dun');
  r = await req('GET', '/api/profiles');
  ok(r.status === 200 && r.data?.v === 1 && Number.isInteger(r.data?.rev) && Array.isArray(r.data?.profiles), 'GET /api/profiles', r.text);
  const rev0 = r.data.rev;
  r = await req('GET', `/api/profiles?rev=${rev0}`);
  ok(r.data?.unchanged === true && r.data?.rev === rev0 && !r.data.profiles, 'GET ?rev=courant → unchanged', r.text);

  r = await req('POST', '/api/profiles', { names: [A, B] });
  ok(r.status === 200 && r.data?.profiles?.length === 2 && r.data.profiles.every((p) => p.existing === false && p.trophies === 300 && p.games === 0), 'POST {names} crée 2 profils à 300', r.text);
  const pA = r.data.profiles[0], pB = r.data.profiles[1];
  ok(r.data.rev > rev0, 'rev augmente après création');
  r = await req('POST', '/api/profiles', { name: `  ${A.toUpperCase()}  `, crest: 4 });
  ok(r.status === 200 && r.data.profiles[0].id === pA.id && r.data.profiles[0].existing === true, 'POST {name} : même nom (casse, espaces) = même profil', r.text);
  const accentless = B.normalize('NFKD').replace(/[̀-ͯ]/g, '');
  r = await req('POST', '/api/profiles', { names: [accentless] });
  ok(r.data?.profiles?.[0]?.id === pB.id && r.data.profiles[0].existing === true, 'nom sans accents = même profil', r.text);
  r = await req('POST', '/api/profiles', { name: C, crest: 2 });
  ok(r.status === 200 && r.data.profiles[0].crest === 2 && r.data.profiles[0].existing === false, 'POST {name, crest}', r.text);
  const pC = r.data.profiles[0];
  r = await req('POST', '/api/profiles', { name: '   ' });
  ok(r.status === 400, 'nom vide → 400', r.status);
  r = await req('POST', '/api/profiles', { name: D, crest: 9 });
  ok(r.status === 400, 'écu hors bornes → 400', r.status);
  r = await req('POST', '/api/profiles', '{pas du json');
  ok(r.status === 400, 'JSON invalide → 400', r.status);
  r = await req('POST', '/api/profiles', JSON.stringify({ names: ['x'], pad: 'x'.repeat(17000) }));
  ok(r.status === 413, 'corps > 16 Ko → 413', r.status);
  r = await req('DELETE', '/api/profiles');
  ok(r.status === 405, 'DELETE /api/profiles → 405', r.status);

  // --- PATCH
  r = await req('PATCH', `/api/profiles/${pA.id}`, { crest: 5 });
  ok(r.status === 200 && r.data.profile.crest === 5 && Number.isInteger(r.data.rev), 'PATCH écu → 200', r.text);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { head: 'pirate' });
  ok(r.status === 200 && r.data.profile.head === 'pirate' && r.data.profile.crest === 5, 'PATCH tête → 200', r.text);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { head: '../x' });
  ok(r.status === 400, 'PATCH tête invalide → 400', r.status);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { name: B.toLowerCase() });
  ok(r.status === 409 && r.data.error === 'name_taken' && r.data.profile?.id === pB.id, 'PATCH nom pris → 409 name_taken + profil', r.text);
  const A2 = nm('Anaïs');
  r = await req('PATCH', `/api/profiles/${pA.id}`, { name: A2 });
  ok(r.status === 200 && r.data.profile.name === A2, 'PATCH renommage → 200', r.text);
  r = await req('PATCH', '/api/profiles/inconnu', { crest: 1 });
  ok(r.status === 404, 'PATCH id inconnu → 404', r.status);

  // --- tables ouvertes
  r = await req('GET', '/api/tables');
  ok(r.status === 200 && Array.isArray(r.data?.tables), 'GET /api/tables → 200 {tables}', r.text);

  // --- résultats
  const gid = `check-${run}`;
  const body = (id, players) => ({ v: 1, gameId: id, endedAt: Date.now(), mode: 'classic', target: 2000, diceCount: 6, rounds: 5, players });
  const players = [
    { pid: pA.id, name: A2, bot: false, score: 2100 },
    { name: B, bot: false, score: 1500 },
    { name: 'Gaspard', bot: 'malin', score: 5000 },
    { name: 'Joueur 4', bot: false, guest: true, score: 9000 },
  ];
  let before = (await req('GET', '/api/profiles')).data;
  r = await req('POST', '/api/results?dry=1', body(gid, players));
  ok(r.status === 200 && r.data.rated === true && r.data.duplicate === false && r.data.deltas.length === 2, 'dry=1 calcule les deltas', r.text);
  const dryDeltas = r.data.deltas;
  let after = (await req('GET', '/api/profiles')).data;
  ok(after.rev === before.rev && JSON.stringify(after.profiles) === JSON.stringify(before.profiles), 'dry=1 : rien n’est écrit (profils et rev identiques)');
  r = await req('GET', '/api/results?limit=200');
  ok(!r.data.results.some((x) => x.gameId === gid), 'dry=1 : aucun résultat enregistré');

  r = await req('POST', '/api/results', body(gid, players));
  ok(r.status === 200 && r.data.rated === true && r.data.duplicate === false, 'POST /api/results → noté', r.text);
  const first = r.data;
  ok(JSON.stringify(first.deltas) === JSON.stringify(dryDeltas), 'le vrai envoi donne les deltas du dry-run');
  const dA = first.deltas.find((d) => d.pid === pA.id), dB = first.deltas.find((d) => d.pid === pB.id);
  // règles js/elo.js : première partie = placement (K × 1,5 : ±24) + 10 d'expérience
  ok(dA && dA.before === 300 && dA.delta === 34 && dA.xp === 10 && dA.after === 334, 'gagnant à égalité (1re partie) : +24 +10 xp', dA);
  ok(dB && dB.delta === -14 && dB.after === 286 && dB.name === B, 'perdant résolu par nom : −24 +10 xp', dB);
  ok(!first.deltas.some((d) => d.name === 'Gaspard' || d.name === 'Joueur 4'), 'bot et invité non notés');
  after = (await req('GET', '/api/profiles')).data;
  const gA = after.profiles.find((p) => p.id === pA.id), gB = after.profiles.find((p) => p.id === pB.id);
  ok(gA.trophies === 334 && gA.games === 1 && gA.wins === 1, 'profil gagnant : 334, 1 partie, 1 victoire', gA);
  ok(gB.trophies === 286 && gB.games === 1 && gB.wins === 0, 'profil perdant : 286, 1 partie, 0 victoire', gB);
  ok(!after.profiles.some((p) => p.name === 'Gaspard'), 'aucun profil créé pour le bot');

  r = await req('POST', '/api/results', { ...body(gid, players), players: players.map((p) => ({ ...p, score: 0 })) });
  ok(r.data.duplicate === true && JSON.stringify(r.data.deltas) === JSON.stringify(first.deltas) && r.data.rated === true, 'doublon (même gameId) → mêmes deltas, duplicate:true', r.text);
  const again = (await req('GET', '/api/profiles')).data;
  ok(again.profiles.find((p) => p.id === pA.id).trophies === 334 && again.profiles.find((p) => p.id === pA.id).games === 1, 'doublon : rien n’est recompté');

  // envois concurrents de la même partie (plusieurs appareils en direct)
  const gid2 = `check2-${run}`;
  const p2 = [{ name: C, bot: false, score: 100 }, { name: D, bot: false, score: 100 }];
  const many = await Promise.all([1, 2, 3].map(() => req('POST', '/api/results', body(gid2, p2))));
  ok(many.filter((x) => x.data.duplicate === false).length === 1 && many.every((x) => JSON.stringify(x.data.deltas) === JSON.stringify(many[0].data.deltas)), '3 envois simultanés : un seul compté, mêmes deltas', many.map((x) => x.data));
  ok(many[0].data.deltas.every((d) => d.delta === d.xp && d.xp === 10), 'égalité de score entre égaux : seulement l’expérience', many[0].data.deltas);
  const pD = (await req('GET', '/api/profiles')).data.profiles.find((p) => p.name === D);
  ok(pD && pD.games === 1, 'profil créé au moment du résultat (nom inconnu)', pD);

  // humain + bot : non noté
  const gid3 = `check3-${run}`;
  const cBefore = (await req('GET', '/api/profiles')).data.profiles.find((p) => p.id === pC.id);
  r = await req('POST', '/api/results', body(gid3, [{ pid: pC.id, name: C, bot: false, score: 2000 }, { name: 'Gaspard', bot: 'rusé', score: 100 }]));
  ok(r.data.rated === false && r.data.deltas.length === 0, 'humain + bot → rated:false', r.text);
  const cAfter = (await req('GET', '/api/profiles')).data.profiles.find((p) => p.id === pC.id);
  ok(cAfter.trophies === cBefore.trophies && cAfter.games === cBefore.games, 'humain + bot : trophées et parties inchangés', { cBefore, cAfter });

  r = await req('POST', '/api/results', { v: 1, gameId: 'x', players: [{ name: 'a', score: 1 }] });
  ok(r.status === 400, 'résultat à 1 joueur → 400', r.status);
  r = await req('POST', '/api/results', body(`bad-${run}`, [{ name: 'a', score: -1 }, { name: 'b', score: 1 }]));
  ok(r.status === 400, 'score négatif → 400', r.status);
  r = await req('GET', '/api/results?limit=2');
  ok(r.status === 200 && r.data.results.length === 2 && r.data.results[0].players && r.data.results[0].deltas, 'GET /api/results?limit=2', r.text);

  // --- armoiries et paliers
  const prof = (await req('GET', '/api/profiles')).data.profiles.find((p) => p.id === pC.id);
  ok(Array.isArray(prof.unlocks) && prof.unlocks.includes('w1'), 'profil : paliers calculés (w1)', prof.unlocks);
  const look = { v: 1, shape: 'classique', field: 'cercle', t1: 'azur', t2: 'or', charge: 'lys', ct: 'or', frame: 'parchemin', decor: 'chateau', crown: 'aucun', fx: 'aucun', medals: ['w1'] };
  r = await req('PATCH', `/api/profiles/${pC.id}`, { look });
  ok(r.status === 200 && r.data.profile.look?.field === 'cercle', 'PATCH look débloqué → 200', r.text);
  r = await req('PATCH', `/api/profiles/${pC.id}`, { look: { ...look, frame: 'royal' } });
  ok(r.status === 403 && r.data.error === 'locked', 'PATCH look verrouillé → 403 locked', r.text);
  r = await req('PATCH', `/api/profiles/${pC.id}`, { look: { ...look, frame: 'diamant' } });
  ok(r.status === 400, 'PATCH look invalide → 400', r.status);
  r = await req('POST', '/api/feats', { v: 1, feat: 'c-fight', players: [{ pid: pC.id, name: C }] });
  const fp = r.data?.profiles?.find((p) => p.id === pC.id);
  ok(r.status === 200 && fp?.unlocks?.includes('c-fight'), 'POST /api/feats c-fight → palier atteint', r.text);
  r = await req('POST', '/api/feats', { v: 1, feat: 'triche', players: [{ pid: pC.id, name: C }] });
  ok(r.status === 400, 'POST /api/feats inconnu → 400', r.status);

  // --- table en direct (inchangée)
  r = await req('GET', '/api/table/ABCDE');
  ok(r.status === 426, '/api/table/ABCDE sans upgrade → 426', r.status);
  r = await req('GET', '/api/table/x');
  ok(r.status === 400, '/api/table/x → 400', r.status);
  try {
    const msg = await wsFirstMessage('/api/table/ZZZZ9');
    ok(msg.type === 'state' && 'rev' in msg && 'peers' in msg, 'WebSocket /api/table/ZZZZ9 → {type:"state"}', msg);
  } catch (e) {
    ok(false, 'WebSocket /api/table/ZZZZ9 → {type:"state"}', e.message);
  }

  // --- fichiers statiques
  const types = [
    ['/', /^text\/html/],
    ['/sw.js', /javascript/],
    ['/js/elo.js', /javascript/],
    ['/manifest.webmanifest', /manifest\+json|application\/json/],
    ['/css/app.css', /text\/css/],
    ['/icons/icon-192-v6.png', /image\/png/],
  ];
  for (const [p, re] of types) {
    r = await req('GET', p);
    ok(r.status === 200 && re.test(r.headers.get('content-type') || ''), `${p} → 200 ${re}`, `${r.status} ${r.headers.get('content-type')}`);
  }
  // html_handling "none" : pas de redirection /index.html → / (le service worker met « index.html » en cache)
  r = await req('GET', '/index.html');
  ok(r.status === 200 && /^text\/html/.test(r.headers.get('content-type') || ''), '/index.html → 200 sans redirection', `${r.status} ${r.headers.get('location') || ''}`);
  r = await req('GET', '/?t=ABCDE');
  ok(r.status === 200 && /<html/i.test(r.text), '/?t=CODE → index.html', r.status);
  r = await req('GET', '/une/page/inconnue', undefined, { accept: 'text/html' });
  ok(r.status === 200 && /<html/i.test(r.text) && /^text\/html/.test(r.headers.get('content-type') || ''), 'chemin inconnu → index.html (SPA)', `${r.status}`);
  r = await req('GET', '/worker/index.js');
  ok(!/DurableObject/.test(r.text), 'le code du Worker n’est pas servi');
  r = await req('GET', '/_headers');
  ok(!/Cache-Control/.test(r.text), '_headers n’est pas servi');

  // --- en-têtes de cache
  const long = /max-age=2592000/;
  for (const p of ['/icons/icon-192-v6.png', '/js/vendor/qrcode.mjs']) {
    r = await req('GET', p);
    ok(long.test(r.headers.get('cache-control') || ''), `${p} : cache long`, r.headers.get('cache-control'));
  }
  const img = await findImage();
  if (img) {
    r = await req('GET', img);
    ok(r.status === 200 && long.test(r.headers.get('cache-control') || ''), `${img} : cache long`, `${r.status} ${r.headers.get('cache-control')}`);
  }
  for (const p of ['/', '/sw.js', '/js/elo.js']) {
    r = await req('GET', p);
    ok(!long.test(r.headers.get('cache-control') || ''), `${p} : pas de cache long (${r.headers.get('cache-control')})`);
  }
  r = await req('GET', '/sw.js');
  ok(r.headers.get('x-content-type-options') === 'nosniff', 'nosniff sur les fichiers', r.headers.get('x-content-type-options'));
  r = await req('GET', '/api/health');
  ok(/no-store/.test(r.headers.get('cache-control') || ''), 'API : cache-control no-store', r.headers.get('cache-control'));

  console.log(`\n${pass} ok, ${fail} échec(s)`);
  process.exit(fail ? 1 : 0);
}

async function findImage() {
  // une image réellement présente dans dist/ (le dossier img/ change pendant le portage)
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..', '..', 'dist', 'img');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  try {
    const f = walk(root).find((x) => /\.(webp|png|jpg|svg)$/.test(x));
    return f ? '/img/' + path.relative(root, f).split(path.sep).join('/') : null;
  } catch {
    return null;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

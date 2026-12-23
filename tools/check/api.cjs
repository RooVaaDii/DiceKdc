#!/usr/bin/env node
// Vérifications de l'API et du service des fichiers, contre un serveur local (wrangler dev).
//   node tools/check/api.cjs http://127.0.0.1:8799
// Avec ADMIN_KEY dans l'environnement (la même que `wrangler dev --var ADMIN_KEY:…`), contrôle aussi l'administration.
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

// Clés d'appareil de test (js/core.js en crée une par appareil, envoyée dans x-dk-key).
const newKey = () => require('node:crypto').randomBytes(32).toString('hex');
const K1 = newKey(), K2 = newKey(), K3 = newKey();
const as = (key) => ({ 'x-dk-key': key });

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
  r = await req('GET', '/api/health?deep=1');
  ok(r.status === 200 && r.data?.ok === true && r.data.profiles?.ok && r.data.lobby?.ok, 'GET /api/health?deep=1 → Profiles et Lobby répondent', r.text);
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

  // --- clés d'appareil : réclamer, code, appareils
  const claim = (id, key, code) => req('POST', `/api/profiles/${id}/claim`, { v: 1, ...(code ? { code } : {}) }, key ? as(key) : {});
  ok(pA.claimed === false, 'profil neuf : claimed false', pA);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { crest: 5 });
  ok(r.status === 401 && r.data.error === 'key', 'PATCH sans clé → 401 key', r.text);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { crest: 5 }, as(K1));
  ok(r.status === 403 && r.data.error === 'key', 'PATCH, clé pas encore liée → 403 key', r.text);
  r = await claim(pA.id);
  ok(r.status === 401 && r.data.error === 'key', 'claim sans clé → 401 key', r.text);
  r = await claim(pA.id, K1);
  ok(r.status === 200 && r.data.ok === true && r.data.devices === 1, 'claim → 200 {ok, devices:1}', r.text);
  r = await claim(pA.id, K2);
  ok(r.status === 403 && r.data.error === 'claimed', 'claim d’un autre appareil sans code → 403 claimed', r.text);
  r = await req('POST', `/api/profiles/${pA.id}/code`, {}, as(K1));
  const code = r.data?.code;
  ok(r.status === 200 && /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/.test(code), 'code de rattachement XXXXX-XXXXX', r.text);
  r = await claim(pA.id, K2, 'AAAAA-AAAAA');
  ok(r.status === 403 && r.data.error === 'code', 'claim avec un mauvais code → 403 code', r.text);
  r = await claim(pA.id, K2, code);
  ok(r.status === 200 && r.data.devices === 2, 'claim avec le code → 2 appareils', r.text);
  r = await req('POST', `/api/profiles/${pA.id}/devices`, { v: 1, keep: 'me' }, as(K1));
  ok(r.status === 200 && r.data.devices === 1, 'devices keep:me → 1 appareil', r.text);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { crest: 5 }, as(K2));
  ok(r.status === 403, 'appareil détaché : PATCH → 403', r.status);
  await claim(pC.id, K1);
  r = await req('GET', '/api/profiles');
  ok(r.data.profiles.find((p) => p.id === pA.id).claimed === true && !r.text.includes(K1), 'liste : claimed true, aucune clé', '');

  // --- PATCH
  r = await req('PATCH', `/api/profiles/${pA.id}`, { crest: 5 }, as(K1));
  ok(r.status === 200 && r.data.profile.crest === 5 && Number.isInteger(r.data.rev), 'PATCH écu → 200', r.text);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { head: 'pirate' }, as(K1));
  ok(r.status === 200 && r.data.profile.head === 'pirate' && r.data.profile.crest === 5, 'PATCH tête → 200', r.text);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { head: '../x' }, as(K1));
  ok(r.status === 400, 'PATCH tête invalide → 400', r.status);
  r = await req('PATCH', `/api/profiles/${pA.id}`, { name: B.toLowerCase() }, as(K1));
  ok(r.status === 409 && r.data.error === 'name_taken' && r.data.profile?.id === pB.id, 'PATCH nom pris → 409 name_taken + profil', r.text);
  const A2 = nm('Anaïs');
  r = await req('PATCH', `/api/profiles/${pA.id}`, { name: A2 }, as(K1));
  ok(r.status === 200 && r.data.profile.name === A2, 'PATCH renommage → 200', r.text);
  r = await req('PATCH', '/api/profiles/inconnu', { crest: 1 }, as(K1));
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
  const { DEFAULT_LOOK, PARTS } = await import('../../js/unlocks.js');
  const look = { ...DEFAULT_LOOK, medals: ['w1'] };
  r = await req('PATCH', `/api/profiles/${pC.id}`, { look }, as(K1));
  ok(r.status === 200 && r.data.profile.look?.field === look.field && r.data.profile.look?.v === 2, 'PATCH look débloqué → 200', r.text);
  r = await req('PATCH', `/api/profiles/${pC.id}`, { look: { ...look, frame: PARTS.frame.findLast((x) => x.need).id } }, as(K1));
  ok(r.status === 403 && r.data.error === 'locked', 'PATCH look verrouillé → 403 locked', r.text);
  r = await req('PATCH', `/api/profiles/${pC.id}`, { look: { ...look, frame: 'pas-un-cadre' } }, as(K1));
  ok(r.status === 200 && r.data.profile.look?.frame === DEFAULT_LOOK.frame, 'PATCH look, pièce inconnue → celle par défaut', r.text);
  r = await req('PATCH', `/api/profiles/${pC.id}`, { look: 'x' }, as(K1));
  ok(r.status === 400, 'PATCH look invalide → 400', r.status);
  r = await req('POST', '/api/feats', { v: 1, feat: 'c-fight', players: [{ pid: pC.id, name: C }] });
  const fp = r.data?.profiles?.find((p) => p.id === pC.id);
  ok(r.status === 200 && fp?.unlocks?.includes('c-fight'), 'POST /api/feats c-fight → palier atteint', r.text);
  r = await req('POST', '/api/feats', { v: 1, feat: 'triche', players: [{ pid: pC.id, name: C }] });
  ok(r.status === 400, 'POST /api/feats inconnu → 400', r.status);

  // --- Ossuaire : progression gardée par profil
  const oss = `/api/ossuaire/${pA.id}`;
  r = await req('GET', oss);
  ok(r.status === 401 && r.data.error === 'key', 'GET ossuaire sans clé → 401 key', r.text);
  r = await req('GET', oss, undefined, as(K1));
  ok(r.status === 404, 'GET ossuaire, rien de gardé → 404', r.status);
  const saved = { v: 1, savedAt: Date.now(), meta: { cendres: 7, reliques: ['a'] } };
  r = await req('PUT', oss, saved, as(K2));
  ok(r.status === 403 && r.data.error === 'key', 'PUT ossuaire avec une autre clé → 403 key', r.text);
  r = await req('PUT', oss, saved, as(K1));
  ok(r.status === 200 && r.data.ok === true, 'PUT ossuaire → 200', r.text);
  r = await req('GET', oss, undefined, as(K1));
  ok(JSON.stringify(r.data) === JSON.stringify(saved), 'GET ossuaire → ce qui a été envoyé', r.text);
  r = await req('PUT', oss, { ...saved, meta: { x: 'x'.repeat(65 * 1024) } }, as(K1));
  ok(r.status === 413, 'PUT ossuaire > 64 Ko → 413', r.status);

  // --- campagnes : état vérifié, droits
  const Camp = await import('../../js/campaign/engine.js');
  const camp = Camp.newCampaign({ names: [A2], pids: [pA.id] });
  const cpath = `/api/campaigns/${camp.campaign.id}`;
  const cbody = { v: 1, savedAt: Date.now(), players: [{ pid: pA.id, name: A2 }], sum: Camp.summary(camp), game: camp };
  r = await req('PUT', cpath, cbody, as(K2));
  ok(r.status === 403 && r.data.error === 'key', 'PUT campagne d’un profil réclamé, autre clé → 403 key', r.text);
  r = await req('PUT', cpath, { ...cbody, game: { ...camp, players: [] } }, as(K1));
  ok(r.status === 400 && r.data.error === 'game', 'PUT campagne injouable → 400 game', r.text);
  r = await req('PUT', cpath, cbody, as(K1));
  ok(r.status === 200, 'PUT campagne → 200', r.text);
  r = await req('GET', `/api/campaigns?pids=${pA.id}`);
  ok(r.data?.campaigns?.some((c) => c.id === camp.campaign.id), 'GET /api/campaigns?pids → la campagne', r.text);
  r = await req('DELETE', cpath, undefined, as(K2));
  ok(r.status === 403, 'DELETE campagne, autre clé → 403', r.status);
  r = await req('DELETE', cpath, undefined, as(K1));
  ok(r.status === 200, 'DELETE campagne → 200', r.text);

  // --- suppression réversible
  r = await req('DELETE', `/api/profiles/${pC.id}`, undefined, as(K2));
  ok(r.status === 403, 'DELETE profil, autre clé → 403', r.status);
  r = await req('DELETE', `/api/profiles/${pC.id}`, undefined, as(K1));
  ok(r.status === 200 && r.data.deleted === pC.id, 'DELETE profil → 200', r.text);
  r = await req('GET', '/api/profiles');
  ok(!r.data.profiles.some((p) => p.id === pC.id), 'profil supprimé : hors de la liste');
  r = await req('POST', `/api/profiles/${pC.id}/restore`, {}, as(K1));
  ok(r.status === 200 && r.data.profile.name === C && r.data.profile.games === cAfter.games, 'restore → le profil revient avec ses parties', r.text);

  // --- administration
  const ADMIN = process.env.ADMIN_KEY;
  r = await req('GET', '/api/admin/export', undefined, { 'x-admin-key': 'mauvaise' });
  ok(r.status === 404, '/api/admin/export sans la bonne clé → 404', r.status);
  if (ADMIN) {
    const adm = { 'x-admin-key': ADMIN };
    r = await req('GET', '/api/admin/export', undefined, adm);
    ok(r.status === 200 && r.data.profiles.some((p) => p.id === pA.id && p.devices === 1) && !/"(hash|code|author)"/.test(r.text), 'admin export : tout, sans empreintes', r.status);
    r = await req('POST', '/api/admin/cancel-result', { gameId: gid }, adm);
    ok(r.status === 200 && r.data.cancelled === gid, 'admin cancel-result → partie retirée', r.text);
    r = await req('GET', '/api/profiles');
    ok(r.data.profiles.find((p) => p.id === pA.id).games === 0, 'cancel-result : trophées et parties rejoués');
    r = await req('POST', '/api/admin/release', { pid: pA.id }, adm);
    ok(r.status === 200 && r.data.released === 1, 'admin release → appareils détachés', r.text);
    r = await req('POST', '/api/admin/bookmark', {}, adm);
    ok((r.status === 200 && typeof r.data.bookmark === 'string') || (r.status === 501 && r.data.error === 'bookmark'), `admin bookmark → signet, ou 501 sous wrangler dev (${r.status})`, r.text);
  } else console.log('     (ADMIN_KEY absente : administration non contrôlée)');

  // --- table en direct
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
  // scripts et styles : regroupés, nommés d'après leur contenu (scripts/build.mjs), donc lus dans la page
  const page = (await req('GET', '/')).text;
  const script = `/${/src="(js\/[^"]+\.js)"/.exec(page)?.[1]}`;
  const style = `/${/href="(css\/[^"]+\.css)"/.exec(page)?.[1]}`;
  const types = [
    ['/', /^text\/html/],
    ['/sw.js', /javascript/],
    [script, /javascript/],
    ['/manifest.webmanifest', /manifest\+json|application\/json/],
    [style, /text\/css/],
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
  for (const p of ['/icons/icon-192-v6.png']) {
    r = await req('GET', p);
    ok(long.test(r.headers.get('cache-control') || ''), `${p} : cache long`, r.headers.get('cache-control'));
  }
  const img = await findImage();
  if (img) {
    r = await req('GET', img);
    ok(r.status === 200 && long.test(r.headers.get('cache-control') || ''), `${img} : cache long`, `${r.status} ${r.headers.get('cache-control')}`);
  }
  for (const p of ['/', '/sw.js', script]) {
    r = await req('GET', p);
    ok(!long.test(r.headers.get('cache-control') || ''), `${p} : pas de cache long (${r.headers.get('cache-control')})`);
  }
  r = await req('GET', '/sw.js');
  ok(r.headers.get('x-content-type-options') === 'nosniff', 'nosniff sur les fichiers', r.headers.get('x-content-type-options'));
  r = await req('GET', '/api/health');
  ok(/no-store/.test(r.headers.get('cache-control') || ''), 'API : cache-control no-store', r.headers.get('cache-control'));

  // --- freins, en dernier : cet appareil (et cette adresse) est ensuite refusé jusqu'à une minute
  const burst = await Promise.all(Array.from({ length: 130 }, () => req('POST', '/api/profiles', { name: A2 }, as(K3))));
  ok(burst.some((x) => x.status === 429 && x.data.error === 'slow'), 'plus de 120 écritures par minute → 429 slow', burst.map((x) => x.status).join());
  ok((await req('GET', '/api/profiles')).status === 200, 'les lectures passent toujours');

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

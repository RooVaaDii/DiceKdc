#!/usr/bin/env node
// Contrôles dans Chrome, sans fenêtre, l'un après l'autre (npm run check) :
//
//   npm run check                     tous (sauf ossuaire) ; construit d'abord dist/, sert dist/ et les sources sur des ports libres
//   npm run check flows 3 ui wide     seulement ceux-là (flows : numéros de scénarios à la suite)
//
//   flows   parcours de bout en bout, sur dist/ (tools/check/flows.cjs), un scénario par processus
//   ui      mise en page à cinq formats, sur dist/ (ui.cjs)
//   wide    grand écran, sur les sources (wide.cjs)
//   refs    fichiers cités et chargés, sur les sources (refs.cjs)
//   camp    écrans de la Campagne (camp.cjs)
//   ossuaire  L'Ossuaire (ossuaire.cjs), sur les sources : une dizaine de minutes, seulement s'il est demandé
//
// Chrome : PW_CHROME, sinon le chrome-headless-shell de Playwright déjà sur le Mac. Pilote : playwright-core, cherché dans
// node_modules, NODE_PATH, puis les projets voisins (il n'est pas dans package.json). Rien ne part vers la production.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir, tmpdir } from 'node:os';
import { join, resolve, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const at = (f) => join(ROOT, 'tools/check', f);
const ls = (d) => (existsSync(d) ? readdirSync(d) : []);
const stop = (msg) => {
  console.error(msg);
  process.exit(1);
};

function findChrome() {
  if (process.env.PW_CHROME) return process.env.PW_CHROME;
  for (const base of [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')])
    for (const v of ls(base).filter((d) => d.startsWith('chromium_headless_shell-')).sort((a, b) => b.localeCompare(a, 'en', { numeric: true })))
      for (const d of ls(join(base, v))) for (const f of ['chrome-headless-shell', 'headless_shell']) if (existsSync(join(base, v, d, f))) return join(base, v, d, f);
  return null;
}
function findDriver() {
  const dirs = [join(ROOT, 'node_modules'), ...(process.env.NODE_PATH ?? '').split(delimiter), ...ls(join(ROOT, '..')).map((p) => join(ROOT, '..', p, 'node_modules'))];
  return dirs.find((d) => d && existsSync(join(d, 'playwright-core/package.json')));
}
const chrome = findChrome() ?? stop('Chrome headless introuvable : « npx playwright install chromium-headless-shell », ou PW_CHROME=/chemin/vers/le/binaire.');
const modules = findDriver() ?? stop('playwright-core introuvable : « npm install --no-save playwright-core », ou NODE_PATH=/chemin/vers/node_modules.');
const env = { ...process.env, PW_CHROME: chrome, NODE_PATH: modules };

const asked = process.argv.slice(2);
const names = asked.filter((a) => !/^\d+$/.test(a));
const scenes = asked.filter((a) => /^\d+$/.test(a));
const want = (n) => !names.length || names.includes(n);

const freePort = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const servers = [];
async function serve(dir) {
  const port = await freePort();
  const p = spawn(process.execPath, [at('serve.mjs'), String(port), join(ROOT, dir)], { stdio: ['ignore', 'pipe', 'inherit'] });
  servers.push(p);
  await new Promise((ok) => p.stdout.once('data', ok));
  return `http://127.0.0.1:${port}`;
}

const tmp = mkdtempSync(join(tmpdir(), 'dicekdc-check-'));
const clean = () => {
  servers.forEach((p) => p.kill());
  rmSync(tmp, { recursive: true, force: true });
};
process.on('exit', clean);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

const build = spawnSync(process.execPath, [join(ROOT, 'scripts/build.mjs')], { cwd: ROOT, stdio: 'inherit' });
if (build.status) process.exit(1);
const dist = await serve('dist');
const src = await serve('.');
const noApi = join(tmp, 'api.json'); // aucune réponse d'API : tout reçoit 503, rien n'est relayé à la prod
writeFileSync(noApi, '{}');

const jobs = [
  ...(want('flows') ? (scenes.length ? scenes : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']).map((n) => [`flows ${n}`, 'flows.cjs', dist, n]) : []),
  ...(want('ui') ? ['393x852', '375x667', '430x932', '844x390', '1440x900'].map((v) => [`ui ${v}`, 'ui.cjs', dist, `--vp=${v}`]) : []),
  ...(want('wide') ? ['390x844', '844x390', '820x1180', '1280x800', '1440x900'].map((v) => [`wide ${v}`, 'wide.cjs', `--api=${noApi}`, `--vp=${v}`]) : []),
  ...(want('refs') ? [['refs', 'refs.cjs', src]] : []),
  ...(want('camp') ? [['camp', 'camp.cjs', src]] : []),
  ...(names.includes('ossuaire') ? [['ossuaire', 'ossuaire.cjs', src]] : []),
];
const done = [];
for (const [name, file, ...args] of jobs) {
  console.log(`\n== ${name}`);
  const t = Date.now();
  const code = await new Promise((ok) => spawn(process.execPath, [at(file), ...args], { env, stdio: 'inherit' }).on('exit', (c) => ok(c ?? 1)));
  done.push([name, code, Math.round((Date.now() - t) / 1000)]);
}
console.log('\nBilan');
for (const [n, c, s] of done) console.log(`  ${c ? 'ÉCHEC' : 'ok   '}  ${n} (${s} s)`);
process.exit(done.some(([, c]) => c) ? 1 : 0);

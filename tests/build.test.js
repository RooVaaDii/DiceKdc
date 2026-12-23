// Construction (scripts/build.mjs) dans un dossier temporaire, puis son contrôle (tools/check/dist.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, readdirSync, readFileSync, writeFileSync, cpSync, mkdirSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const run = (...args) => spawnSync(process.execPath, args, { encoding: 'utf8' });
const build = (out) => run(join(ROOT, 'scripts/build.mjs'), out);
const control = (out) => run(join(ROOT, 'tools/check/dist.mjs'), out);
const js = (out) => readdirSync(join(out, 'dist/js')).filter((f) => f.endsWith('.js'));
const cacheOf = (out) => /\bCACHE\s*=\s*"([^"]+)"/.exec(readFileSync(join(out, 'dist/sw.js'), 'utf8'))[1];

const tmp = mkdtempSync(join(tmpdir(), 'dicekdc-build-'));
test.after(() => rmSync(tmp, { recursive: true, force: true }));
const A = join(tmp, 'a');

test('le build passe, son contrôle aussi ; deux builds des mêmes sources font la même version', () => {
  const r = build(A);
  assert.equal(r.status, 0, r.stderr);
  const c = control(A);
  assert.equal(c.status, 0, c.stderr);
  assert.equal(build(join(tmp, 'b')).status, 0);
  assert.equal(cacheOf(join(tmp, 'b')), cacheOf(A));
});

test('L’Ossuaire n’est pas dans le paquet de départ, la Campagne si', () => {
  const html = readFileSync(join(A, 'dist/index.html'), 'utf8');
  const start = [...html.matchAll(/(?:src|href)="(js\/[^"]+)"/g)].map((m) => readFileSync(join(A, 'dist', m[1]), 'utf8')).join('');
  assert.ok(start.includes('Compagnie des Dés'));
  assert.ok(!start.includes('heritages/'), 'art de L’Ossuaire dans le départ');
  assert.ok(js(A).some((f) => f.startsWith('ossuaire-')));
});

test('le service worker télécharge d’abord les images des premiers écrans, puis le reste', () => {
  const list = JSON.parse(/\bMAY\s*=\s*(\{[^}]*\})/.exec(readFileSync(join(A, 'dist/sw.js'), 'utf8'))[1].replace(/([{,])([\w$]+):/g, '$1"$2":'));
  const dirs = Object.keys(list).filter((f) => f.startsWith('img/')).map((f) => f.split('/')[1]);
  assert.deepEqual([...new Set(dirs)], ['modes', 'heads', 'bank', 'taunts', 'camp']);
});

test('le Worker reçoit tout ce qu’il importe', () => {
  for (const f of ['index.js', 'online.js', 'valid.js', 'campaign/data.js', 'online/referee.js']) assert.ok(readFileSync(join(A, 'worker', f), 'utf8').length, f);
});

test('le contrôle refuse un paquet abîmé, un fichier en trop, un module du Worker absent', () => {
  const B = join(tmp, 'c');
  cpSync(A, B, { recursive: true });
  writeFileSync(join(B, 'dist/js', js(B)[0]), 'abîmé');
  writeFileSync(join(B, 'dist/img/intrus.webp'), 'x');
  rmSync(join(B, 'worker/valid.js'));
  const c = control(B);
  assert.equal(c.status, 1);
  for (const re of [/autre empreinte/, /intrus\.webp : ni installé/, /valid\.js, absent/]) assert.match(c.stderr, re);
});

test('sans esbuild, le build s’arrête et le dit', () => {
  const S = join(tmp, 'sans');
  mkdirSync(join(S, 'scripts'), { recursive: true });
  cpSync(join(ROOT, 'scripts/build.mjs'), join(S, 'scripts/build.mjs'));
  symlinkSync(join(ROOT, 'js'), join(S, 'js'));
  const r = run(join(S, 'scripts/build.mjs'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /esbuild absent.*npm install/);
});

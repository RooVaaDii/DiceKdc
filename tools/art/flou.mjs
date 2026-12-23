// Fond d'attente des décors et des lieux de L'Ossuaire : chaque image réduite à 9 × 6 points (PNG sans palette, en
// base64), étirée floue derrière l'image le temps qu'elle arrive. Écrit js/ui/ossuaire/flou.js. macOS (sips).
//   node tools/art/flou.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { deflateSync, crc32 } from 'node:zlib';

const ROOT = join(import.meta.dirname, '../..');
const W = 9;
const H = 6;
const tmp = mkdtempSync(join(tmpdir(), 'flou-'));

function pixels(file) {
  const out = join(tmp, 'x.bmp');
  execFileSync('sips', ['-s', 'format', 'bmp', '-z', String(H), String(W), file, '--out', out], { stdio: 'ignore' });
  const b = readFileSync(out);
  const at = b.readUInt32LE(10);
  const w = b.readInt32LE(18);
  const h = b.readInt32LE(22);
  const px = b.readUInt16LE(28) / 8;
  if (w !== W || Math.abs(h) !== H) throw new Error(`${file} : ${w} × ${h}`);
  const row = Math.ceil((w * px) / 4) * 4;
  const raw = Buffer.alloc(H * (1 + W * 3)); // chaque ligne commence par son filtre (0 : aucun)
  for (let y = 0; y < H; y++) {
    const from = at + (h > 0 ? H - 1 - y : y) * row;
    for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) raw[y * (1 + W * 3) + 1 + x * 3 + c] = b[from + x * px + 2 - c] & 0xf8;
  }
  return raw;
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const n = Buffer.alloc(4);
  const crc = Buffer.alloc(4);
  n.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([n, body, crc]);
}
function png(raw) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0);
  head.writeUInt32BE(H, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}

const lines = [];
for (const [dir, keep] of [['biomes', (f) => !f.endsWith('-sm.webp')], ['scenes', () => true]]) {
  const from = join(ROOT, 'img/ossuaire', dir);
  for (const f of readdirSync(from).filter((x) => x.endsWith('.webp') && keep(x)).sort()) lines.push(`  '${basename(f, '.webp')}': '${png(pixels(join(from, f)))}',`);
}
rmSync(tmp, { recursive: true });
writeFileSync(join(ROOT, 'js/ui/ossuaire/flou.js'), `// Écrit par tools/art/flou.mjs : ne pas modifier. Fond d'attente (PNG 9 × 6, base64) des décors et des lieux peints.
export const FLOU = {
${lines.join('\n')}
};
`);

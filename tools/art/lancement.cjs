#!/usr/bin/env node
// Images de lancement de l'app installée sur iPhone (apple-touch-startup-image) : ce qu'iOS montre avant même la page.
// C'est l'écran de chargement d'index.html, dessiné tel quel (même style, même dessin) sur un canvas de Chrome sans
// fenêtre, à la taille exacte de chaque iPhone, en PNG à palette (≈ 10 Ko l'une).
//
//   NODE_PATH=…/node_modules [PW_CHROME=…] node tools/art/lancement.cjs
//
// Écrit icons/lancement/*.png et le bloc de liens d'index.html (entre lancement:start et lancement:end). À relancer si
// l'écran de chargement change. Hors du précache : le système les garde à l'ajout sur l'écran d'accueil.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { chromium } = require('playwright-core');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'icons', 'lancement');
const CHROME = process.env.PW_CHROME || '/Users/vadillo_r/Library/Caches/ms-playwright/chromium_headless_shell-1208/chrome-headless-shell-mac-arm64/chrome-headless-shell';
// largeur, hauteur (points), densité, barre d'état (points)
const PHONES = [
  [375, 667, 2, 20], // SE 2 et 3, 8
  [414, 896, 2, 48], // XR, 11
  [375, 812, 3, 47], // X, XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 3, 44], // XS Max, 11 Pro Max
  [390, 844, 3, 47], // 12, 13, 14, 16e
  [428, 926, 3, 47], // 12 et 13 Pro Max, 14 Plus
  [393, 852, 3, 59], // 14 Pro, 15, 15 Pro, 16
  [430, 932, 3, 59], // 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  [402, 874, 3, 62], // 16 Pro, 17, 17 Pro
  [420, 912, 3, 68], // Air
  [440, 956, 3, 62], // 16 Pro Max, 17 Pro Max
];

/* ---------- PNG à palette ---------- */

const chunk = (type, data) => {
  const b = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(b.length + 8);
  out.writeUInt32BE(data.length, 0);
  b.copy(out, 4);
  out.writeUInt32BE(zlib.crc32(b), b.length + 4);
  return out;
};
function png(rgba, w, h) {
  const count = new Map();
  const at = (i) => (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
  for (let i = 0; i < rgba.length; i += 4) count.set(at(i), (count.get(at(i)) ?? 0) + 1);
  const palette = [...count].sort((a, b) => b[1] - a[1]).slice(0, 256).map(([c]) => c);
  const near = new Map(palette.map((c, i) => [c, i]));
  const index = (c) => {
    if (near.has(c)) return near.get(c);
    let best = 0;
    let d = Infinity;
    palette.forEach((p, i) => {
      const e = ((p >> 16) - (c >> 16)) ** 2 + (((p >> 8) & 255) - ((c >> 8) & 255)) ** 2 + ((p & 255) - (c & 255)) ** 2;
      if (e < d) [d, best] = [e, i];
    });
    near.set(c, best);
    return best;
  };
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = index(at((y * w + x) * 4));
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('PLTE', Buffer.from(palette.flatMap((c) => [c >> 16, (c >> 8) & 255, c & 255]))),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- Dessin ---------- */

(async () => {
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const style = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
  const splash = /<div id="splash"[\s\S]*?<\/noscript>\s*<\/div>\s*<\/div>/.exec(html)[0].replace(/<noscript>[\s\S]*?<\/noscript>|<!--[\s\S]*?-->/g, '').replace(/<div class="sp-help"[\s\S]*?<\/div>/, '');
  const browser = await chromium.launch({ executablePath: CHROME });
  const links = [];
  let total = 0;
  try {
    const page = await browser.newPage();
    fs.rmSync(OUT, { recursive: true, force: true });
    fs.mkdirSync(OUT, { recursive: true });
    for (const [w, h, dpr, bar] of PHONES) {
      const data = await page.evaluate(
        async ({ splash, style, w, h, dpr, bar }) => {
          const root = new DOMParser().parseFromString(splash, 'text/html').getElementById('splash');
          const css = `${style.replace(/env\(safe-area-inset-top, 0px\)/, `${bar}px`)} #splash { width: ${w}px; height: ${h}px; } .sp-light { animation: none !important; opacity: 0.2 !important; }`;
          const body = `<div xmlns="http://www.w3.org/1999/xhtml"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${new XMLSerializer().serializeToString(root)}</div>`;
          const img = new Image();
          img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * dpr}" height="${h * dpr}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}">${body}</foreignObject></svg>`)}`;
          await img.decode();
          const c = Object.assign(document.createElement('canvas'), { width: w * dpr, height: h * dpr });
          const x = c.getContext('2d');
          x.fillStyle = '#f6ecdc';
          x.fillRect(0, 0, c.width, c.height);
          x.drawImage(img, 0, 0);
          const px = x.getImageData(0, 0, c.width, c.height).data;
          let s = '';
          for (let i = 0; i < px.length; i += 32768) s += String.fromCharCode(...px.subarray(i, i + 32768));
          return btoa(s);
        },
        { splash, style, w, h, dpr, bar }
      );
      const file = `icons/lancement/iphone-${w * dpr}x${h * dpr}.png`;
      const buf = png(Buffer.from(data, 'base64'), w * dpr, h * dpr);
      fs.writeFileSync(path.join(ROOT, file), buf);
      total += buf.length;
      links.push(`  <link rel="apple-touch-startup-image" href="${file}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)">\n`);
      console.log(`${file} : ${(buf.length / 1024).toFixed(1)} Ko`);
    }
  } finally {
    await browser.close();
  }
  html = html.replace(/(<!-- lancement:start[^>]*-->\n)[\s\S]*?(  <!-- lancement:end -->)/, (_, a, b) => a + links.join('') + b);
  fs.writeFileSync(path.join(ROOT, 'index.html'), html);
  console.log(`${links.length} images, ${(total / 1024).toFixed(0)} Ko en tout ; index.html à jour`);
})();

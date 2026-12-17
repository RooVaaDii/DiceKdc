// Icône de l'app (v5, DA crème et rouille) : un dé crème cerné d'encre sur fond rouille,
// la fleur de lys à la place du point central. Écrit icons/icon-v5.svg et, via Chromium,
// les PNG (192, 512, maskable 512, apple-touch 180).
// Usage : NODE_PATH=… node tools/art/app-icon.cjs  (PW_CHROME facultatif)
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(ROOT, 'js/ui/art.js'), 'utf8');
const LYS = src.match(/export const LYS =\s*'([^']+)'/)[1];
const RUST = '#a8341f', DEEP = '#7e2313', CREAM = '#fdf6ea', INK = '#3b1a12';

/** @param {{rounded?: boolean, scale?: number}} o */
function svg({ rounded = false, scale = 1 } = {}) {
  const s = 300 * scale, x = (512 - s) / 2, r = 54 * scale, sw = 14 * scale;
  const off = 78 * scale, pr = 27 * scale, c = 256;
  const pips = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `<circle cx="${c + a * off}" cy="${c + b * off}" r="${pr}" fill="${INK}"/>`).join('');
  const ls = 112 * scale;
  const bg = rounded ? `<rect width="512" height="512" rx="112" fill="${RUST}"/>` : `<rect width="512" height="512" fill="${RUST}"/>`;
  const ring = rounded ? `<rect x="22" y="22" width="468" height="468" rx="92" fill="none" stroke="${CREAM}" stroke-opacity=".55" stroke-width="5"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}${ring}` +
    `<rect x="${x}" y="${x + 14 * scale}" width="${s}" height="${s}" rx="${r}" fill="${DEEP}"/>` +
    `<rect x="${x}" y="${x}" width="${s}" height="${s}" rx="${r}" fill="${CREAM}" stroke="${INK}" stroke-width="${sw}"/>` +
    pips + `<svg x="${c - ls / 2}" y="${c - ls / 2}" width="${ls}" height="${ls}" viewBox="0 0 100 100"><path d="${LYS}" fill="${RUST}"/></svg></svg>`;
}

(async () => {
  fs.writeFileSync(path.join(ROOT, 'icons/icon-v5.svg'), svg({ rounded: true, scale: 1.05 }));
  const { chromium } = require('playwright');
  const b = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
  const out = [['icon-192-v5.png', 192, svg({ scale: 1.15 })], ['icon-512-v5.png', 512, svg({ scale: 1.15 })], ['icon-maskable-512-v5.png', 512, svg({ scale: 0.9 })], ['apple-touch-icon-v5.png', 180, svg({ scale: 1.15 })]];
  for (const [name, size, s] of out) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<html><body style="margin:0">${s.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await p.screenshot({ path: path.join(ROOT, 'icons', name), omitBackground: false });
    await p.close();
  }
  await b.close();
  console.log('icônes v5 écrites');
})();

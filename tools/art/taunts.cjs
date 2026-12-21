// Usage : CHROME_EXE=… NODE_PATH=…/node_modules node tools/art/taunts.cjs
// Découpe de art-source/taunts/planche-provocations.png (4 × 2, fond blanc) en img/taunts/<id>.webp (256 px, alpha).
// Détourage : le blanc relié au bord de chaque case devient transparent (le blanc enfermé dans un contour reste) ;
// bande de 2 px au contour : alpha déduit du mélange encre / blanc. Cadrage : buste posé en bas au centre.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const SRC = path.join(ROOT, 'art-source/taunts/planche-provocations.png');
const OUT = path.join(ROOT, 'img/taunts');
const IDS = ['tremble', 'rire', 'sante', 'salut', 'bailler', 'poule', 'veine', 'vielle'];
const EXE = process.env.CHROME_EXE; // chrome-headless-shell (Playwright) ; NODE_PATH vers un node_modules avec playwright-core

(async () => {
  const b64 = fs.readFileSync(SRC).toString('base64');
  const browser = await chromium.launch({ ...(EXE ? { executablePath: EXE } : {}), headless: true });
  const page = await browser.newPage();
  await page.setContent('<html><body></body></html>');
  const res = await page.evaluate(async ({ b64, IDS }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const W = img.width, H = img.height, COLS = 4, ROWS = 2, cw = W / COLS, ch = H / ROWS;
    const out = [];
    // planche entière : détourage depuis les bords de la planche
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, W, H), p = d.data;
    const mn = (i) => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);
    const WHITE = 228, N = W * H;
    const bg = new Uint8Array(N);
    let st = [];
    for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
    while (st.length) {
      const i = st.pop();
      if (bg[i] || mn(i) < WHITE) continue;
      bg[i] = 1;
      const x = i % W, y = (i / W) | 0;
      if (x > 0) st.push(i - 1);
      if (x < W - 1) st.push(i + 1);
      if (y > 0) st.push(i - W);
      if (y < H - 1) st.push(i + W);
    }
    const INK = [59, 26, 18];
    for (let i = 0; i < N; i++) {
      const j = i * 4;
      if (bg[i]) { p[j + 3] = 0; continue; }
      const x = i % W, y = (i / W) | 0;
      let edge = false;
      for (let dy = -2; dy <= 2 && !edge; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < W && yy < H && bg[yy * W + xx]) { edge = true; break; }
        }
      if (!edge) continue;
      const a = Math.max(0, Math.min(1, (255 - p[j + 2]) / (255 - INK[2])));
      if (a < 0.04) { p[j + 3] = 0; bg[i] = 1; continue; }
      for (let q = 0; q < 3; q++) p[j + q] = Math.max(0, Math.min(255, Math.round((p[j + q] - (1 - a) * 255) / a)));
      p[j + 3] = Math.round(a * 255);
    }
    g.putImageData(d, 0, 0);
    // morceaux (8-connexes) : chacun va à la case de son centre
    const lab = new Int32Array(N).fill(-1);
    const cellOf = [];
    const boxes = IDS.map(() => [W, H, -1, -1, 0]);
    let nl = 0;
    for (let s0 = 0; s0 < N; s0++) {
      if (bg[s0] || lab[s0] >= 0 || p[s0 * 4 + 3] <= 24) continue;
      const pix = [];
      st = [s0];
      lab[s0] = nl;
      let sx = 0, sy = 0, bx0 = W, by0 = H, bx1 = -1, by1 = -1;
      while (st.length) {
        const i = st.pop();
        pix.push(i);
        const x = i % W, y = (i / W) | 0;
        sx += x; sy += y;
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            const q = yy * W + xx;
            if (lab[q] < 0 && !bg[q] && p[q * 4 + 3] > 24) { lab[q] = nl; st.push(q); }
          }
      }
      const cx = sx / pix.length, cy = sy / pix.length;
      const cell = Math.min(ROWS - 1, Math.floor(cy / ch)) * COLS + Math.min(COLS - 1, Math.floor(cx / cw));
      cellOf[nl] = pix.length < 12 ? -1 : cell; // poussières : ignorées
      if (cellOf[nl] >= 0) {
        const b = boxes[cell];
        b[0] = Math.min(b[0], bx0); b[1] = Math.min(b[1], by0); b[2] = Math.max(b[2], bx1); b[3] = Math.max(b[3], by1); b[4]++;
      }
      nl++;
    }
    for (let k = 0; k < IDS.length; k++) {
      const [minX, minY, maxX, maxY, parts] = boxes[k];
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      // calque de la case : seulement ses morceaux
      const t = document.createElement('canvas');
      t.width = bw; t.height = bh;
      const tg = t.getContext('2d');
      const td = tg.createImageData(bw, bh);
      for (let y = 0; y < bh; y++)
        for (let x = 0; x < bw; x++) {
          const i = (minY + y) * W + minX + x;
          const L = lab[i];
          if (L < 0 || cellOf[L] !== k) continue;
          const j = i * 4, o = (y * bw + x) * 4;
          td.data[o] = p[j]; td.data[o + 1] = p[j + 1]; td.data[o + 2] = p[j + 2]; td.data[o + 3] = p[j + 3];
        }
      tg.putImageData(td, 0, 0);
      const S = 256, M = Math.round(S * 0.04);
      const sc = Math.min((S - 2 * M) / bw, (S - M) / bh);
      const o = document.createElement('canvas');
      o.width = S; o.height = S;
      const og = o.getContext('2d');
      og.imageSmoothingQuality = 'high';
      const dw = bw * sc, dh = bh * sc;
      og.drawImage(t, 0, 0, bw, bh, (S - dw) / 2, S - dh, dw, dh);
      const od = og.getImageData(0, 0, S, S).data;
      let opaque = 0;
      for (let i = 3; i < od.length; i += 4) if (od[i] > 128) opaque++;
      out.push({ id: IDS[k], url: o.toDataURL('image/webp', 0.9), parts, bbox: [minX, minY, bw, bh], scale: +sc.toFixed(3), opaque: +(opaque / (S * S)).toFixed(3) });
    }
    return out;
  }, { b64, IDS });
  await browser.close();
  fs.mkdirSync(OUT, { recursive: true });
  for (const r of res) {
    if (!r.url.startsWith('data:image/webp')) throw new Error('webp non pris en charge');
    fs.writeFileSync(path.join(OUT, r.id + '.webp'), Buffer.from(r.url.split(',')[1], 'base64'));
    const { url, ...info } = r;
    console.log(JSON.stringify(info), fs.statSync(path.join(OUT, r.id + '.webp')).size, 'octets');
  }
})();

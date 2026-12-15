// Étape 2 de `npm run art` : rend tools/art/out/svg/*.svg en PNG ×2 (Chromium de Playwright),
// puis convert.py les passe en WebP dans img/cab/.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'out');
fs.mkdirSync(path.join(dir, 'png'), { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2 });
  for (const f of fs.readdirSync(path.join(dir, 'svg'))) {
    const s = fs.readFileSync(path.join(dir, 'svg', f), 'utf8');
    await p.setContent(`<style>body{margin:0;background:transparent}</style><div id="x" style="display:inline-block;line-height:0">${s}</div>`);
    await (await p.$('#x')).screenshot({ path: path.join(dir, 'png', f.replace('.svg', '.png')), omitBackground: true });
  }
  await b.close();
})();

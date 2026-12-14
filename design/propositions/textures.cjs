// Génère les textures (tuiles sans raccord) : on dessine 3×3 tuiles, bruit « stitché » répété par feTile,
// et on ne garde que la tuile du centre.
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, 'tex');
require('fs').mkdirSync(OUT, { recursive: true });

// hasard reproductible
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (r, g, b) => '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
const jitter = (base, amt, r) => {
  const [R, G, B] = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16));
  const k = (r() - 0.5) * 2 * amt;
  const w = (r() - 0.5) * amt * 0.5;
  return hex(R + k + w, G + k, B + k - w);
};

/** bruit périodique (période T) répété sur toute la zone */
const noise = (T, freq, oct, seed, type = 'fractalNoise', res = 'n') =>
  `<feTurbulence type="${type}" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}" stitchTiles="stitch" x="0" y="0" width="${T}" height="${T}" result="${res}0"/>
   <feTile in="${res}0" result="${res}"/>`;
const r2a = (inp, res) => `<feColorMatrix in="${inp}" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="${res}"/>`;

/** Appareil de pierres (taille T), dupliqué sur les bords pour le raccord. */
function masonry(T, kind, base, seed) {
  const r = rng(seed);
  const out = [];
  let y = 0;
  const rows = [];
  if (kind === 'ashlar') {
    const n = 6;
    for (let i = 0; i < n; i++) rows.push(T / n);
  } else {
    // moellons : assises irrégulières
    let left = T;
    while (left > 0) {
      let h = 52 + r() * 40;
      if (left - h < 40) h = left;
      rows.push(h);
      left -= h;
    }
  }
  rows.forEach((h, i) => {
    let x = kind === 'ashlar' ? (i % 2 ? -T / 6 : 0) : -r() * 80;
    const startX = x;
    while (x < startX + T) {
      let w = kind === 'ashlar' ? T / 3 : 70 + r() * 110;
      if (x + w > startX + T) w = startX + T - x;
      const g = kind === 'ashlar' ? 5 : 7;
      const fill = jitter(base, kind === 'ashlar' ? 16 : 26, r);
      const rx = kind === 'ashlar' ? 4 : 16 + r() * 14;
      for (const dx of [-T, 0, T]) {
        for (const dy of [-T, 0, T]) {
          out.push(`<rect x="${x + dx + g / 2}" y="${y + dy + g / 2}" width="${w - g}" height="${h - g}" rx="${rx}" fill="${fill}"/>`);
        }
      }
      x += w;
    }
    y += h;
  });
  return out.join('');
}

/** Motifs peints (période T). */
function paintMotif(T, which) {
  const out = [];
  if (which === 'stars') {
    const s = 96;
    const star = (cx, cy, R) => {
      let d = '';
      for (let k = 0; k < 16; k++) {
        const a = (Math.PI / 8) * k - Math.PI / 2;
        const rr = k % 2 ? R * 0.42 : R;
        d += `${k ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
      }
      return `<path d="${d}Z" fill="#d9a63c" stroke="#7a4f12" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="${R * 0.18}" fill="#f2d27a"/>`;
    };
    for (let y = 0; y < T + s; y += s) for (let x = 0; x < T + s; x += s) {
      const ox = (y / s) % 2 ? s / 2 : 0;
      for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) {
        out.push(star(x + ox + dx, y + dy, 15));
        out.push(`<circle cx="${x + ox + s / 2 + dx}" cy="${y + s / 2 + dy}" r="2.6" fill="#d9a63c"/>`);
      }
    }
    return `<rect x="${-T}" y="${-T}" width="${3 * T}" height="${3 * T}" fill="#28467a"/>${out.join('')}`;
  }
  if (which === 'diaper') {
    const s = 96;
    for (let k = -T * 2; k < T * 3; k += s) {
      out.push(`<line x1="${k}" y1="${-T}" x2="${k + 3 * T}" y2="${2 * T}" stroke="#ead9b0" stroke-width="4"/>`);
      out.push(`<line x1="${k}" y1="${2 * T}" x2="${k + 3 * T}" y2="${-T}" stroke="#ead9b0" stroke-width="4"/>`);
    }
    for (let y = -T; y < 2 * T; y += s / 2) for (let x = -T; x < 2 * T; x += s / 2) {
      const on = (Math.round(x / (s / 2)) + Math.round(y / (s / 2))) % 2 === 0;
      if (on) out.push(`<circle cx="${x}" cy="${y}" r="5" fill="#d9a63c" stroke="#6b3a10" stroke-width="1.2"/>`);
      else {
        // quatre-feuilles au centre des losanges
        for (const [ax, ay] of [[0, -7], [7, 0], [0, 7], [-7, 0]]) out.push(`<circle cx="${x + ax}" cy="${y + ay}" r="4.6" fill="#f3e6c6"/>`);
        out.push(`<circle cx="${x}" cy="${y}" r="3.2" fill="#d9a63c"/>`);
      }
    }
    return `<rect x="${-T}" y="${-T}" width="${3 * T}" height="${3 * T}" fill="#9a3420"/>${out.join('')}`;
  }
  if (which === 'fleurs') {
    const s = 128;
    const lys = (x, y) =>
      `<g transform="translate(${x},${y}) scale(0.55)" fill="#c99a3a" stroke="#4a3010" stroke-width="2.2">
        <path d="M0,-38 C12,-24 12,-8 0,6 C-12,-8 -12,-24 0,-38Z"/>
        <path d="M-6,4 C-20,-6 -36,-4 -40,10 C-36,4 -26,6 -20,14 C-16,22 -8,22 -6,14Z"/>
        <path d="M6,4 C20,-6 36,-4 40,10 C36,4 26,6 20,14 C16,22 8,22 6,14Z"/>
        <rect x="-16" y="10" width="32" height="7" rx="2"/>
        <path d="M-5,17 L5,17 L3,34 L-3,34Z"/>
      </g>`;
    for (let y = 0; y < T + s; y += s) for (let x = 0; x < T + s; x += s) {
      const ox = (y / s) % 2 ? s / 2 : 0;
      for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) {
        out.push(lys(x + ox + dx, y + dy));
        out.push(`<circle cx="${x + ox + s / 2 + dx}" cy="${y + s / 2 + dy}" r="3" fill="#a8792c"/>`);
      }
    }
    return `<rect x="${-T}" y="${-T}" width="${3 * T}" height="${3 * T}" fill="#22402f"/>${out.join('')}`;
  }
  return '';
}

/** Mur : pierre + peinture écaillée. */
function wall({ T, kind, stone, mortar, motif, cover, seed, grime }) {
  const W = 3 * T;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="${-T} ${-T} ${W} ${W}" style="display:block">
  <defs>
    <filter id="stoneF" filterUnits="userSpaceOnUse" x="${-T}" y="${-T}" width="${W}" height="${W}" color-interpolation-filters="sRGB">
      ${noise(T, kind === 'ashlar' ? 0.04 : 0.03, 4, seed)}
      <feDisplacementMap in="SourceGraphic" in2="n" scale="${kind === 'ashlar' ? 9 : 22}" xChannelSelector="R" yChannelSelector="G" result="blk"/>
      ${noise(T, 0.09, 5, seed + 1, 'fractalNoise', 'g')}
      ${r2a('g', 'ga')}
      <feDiffuseLighting in="ga" surfaceScale="${kind === 'ashlar' ? 2.2 : 3}" diffuseConstant="1.05" lighting-color="#fff" result="grain"><feDistantLight azimuth="235" elevation="55"/></feDiffuseLighting>
      <feGaussianBlur in="blk" stdDeviation="${kind === 'ashlar' ? 2.2 : 4}" result="soft"/>
      ${r2a('soft', 'bump0')}
      <feColorMatrix in="blk" type="luminanceToAlpha" result="lum"/>
      <feGaussianBlur in="lum" stdDeviation="${kind === 'ashlar' ? 2.5 : 5}" result="bump"/>
      <feDiffuseLighting in="bump" surfaceScale="${kind === 'ashlar' ? 9 : 14}" diffuseConstant="1" lighting-color="#fff" result="bevel"><feDistantLight azimuth="235" elevation="38"/></feDiffuseLighting>
      <feComposite in="blk" in2="grain" operator="arithmetic" k1="1.25" k2="0" k3="0" k4="0" result="t1"/>
      <feComposite in="t1" in2="bevel" operator="arithmetic" k1="1.25" k2="0" k3="0" k4="-0.02" result="t2"/>
      ${noise(T, 0.006, 3, seed + 2, 'fractalNoise', 'm')}
      <feColorMatrix in="m" type="matrix" values="0 0 0 0 ${grime[0]}  0 0 0 0 ${grime[1]}  0 0 0 0 ${grime[2]}  1.6 0 0 0 -0.75" result="mott"/>
      <feComposite in="mott" in2="t2" operator="atop" result="out"/>
    </filter>
    <filter id="grimeF" filterUnits="userSpaceOnUse" x="${-T}" y="${-T}" width="${W}" height="${W}" color-interpolation-filters="sRGB">
      ${noise(T, 0.005, 4, seed + 30, 'fractalNoise', 'q')}
      <feColorMatrix in="q" type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.1  0 0 0 0 0.05  1.9 0 0 0 -0.72"/>
    </filter>
    <filter id="paintF" filterUnits="userSpaceOnUse" x="${-T}" y="${-T}" width="${W}" height="${W}" color-interpolation-filters="sRGB">
      ${noise(T, 0.0075, 3, seed + 10, 'fractalNoise', 'c')}
      ${noise(T, 0.045, 5, seed + 14, 'fractalNoise', 'd')}
      <feComposite in="c" in2="d" operator="arithmetic" k1="0" k2="0.72" k3="0.28" k4="0" result="cd"/>
      ${r2a('cd', 'ca')}
      <feComponentTransfer in="ca" result="mask0"><feFuncA type="linear" slope="-40" intercept="${(40 * cover).toFixed(2)}"/></feComponentTransfer>
      ${noise(T, 0.11, 2, seed + 15, 'fractalNoise', 'e')}
      ${r2a('e', 'ea')}
      <feComponentTransfer in="ea" result="specks"><feFuncA type="linear" slope="30" intercept="-21.9"/></feComponentTransfer>
      <feComposite in="mask0" in2="specks" operator="out" result="mask"/>
      ${noise(T, 0.016, 3, seed + 11, 'turbulence', 'k')}
      ${r2a('k', 'ka')}
      <feComponentTransfer in="ka" result="cr"><feFuncA type="linear" slope="-22" intercept="1.25"/></feComponentTransfer>
      <feFlood flood-color="#2a1a10" flood-opacity="0.55"/>
      <feComposite in2="cr" operator="in" result="crack"/>
      ${noise(T, 0.13, 4, seed + 12, 'fractalNoise', 'p')}
      ${r2a('p', 'pa')}
      <feDiffuseLighting in="pa" surfaceScale="2.4" diffuseConstant="1.1" lighting-color="#fff" result="ptex"><feDistantLight azimuth="235" elevation="60"/></feDiffuseLighting>
      <feComposite in="SourceGraphic" in2="ptex" operator="arithmetic" k1="1.12" k2="0" k3="0" k4="0" result="pt"/>
      ${noise(T, 0.004, 3, seed + 13, 'fractalNoise', 'f')}
      <feColorMatrix in="f" type="matrix" values="0 0 0 0 0.9  0 0 0 0 0.85  0 0 0 0 0.72  1.5 0 0 0 -0.88" result="fade"/>
      <feComposite in="fade" in2="pt" operator="atop" result="faded"/>
      <feMerge result="pc"><feMergeNode in="faded"/><feMergeNode in="crack"/></feMerge>
      <feComposite in="pc" in2="mask" operator="in" result="painted"/>
      <feMorphology in="mask" operator="erode" radius="1.2" result="er"/>
      <feComposite in="mask" in2="er" operator="out" result="edge"/>
      <feFlood flood-color="#f6ead0" flood-opacity="0.55"/>
      <feComposite in2="edge" operator="in" result="rim"/>
      <feGaussianBlur in="mask" stdDeviation="1.6" result="mb"/>
      <feOffset in="mb" dx="1.6" dy="2.2" result="mo"/>
      <feFlood flood-color="#120804" flood-opacity="0.6"/>
      <feComposite in2="mo" operator="in" result="shadow"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="painted"/><feMergeNode in="rim"/></feMerge>
    </filter>
  </defs>
  <g filter="url(#stoneF)"><rect x="${-T}" y="${-T}" width="${W}" height="${W}" fill="${mortar}"/>${masonry(T, kind, stone, seed)}</g>
  <g filter="url(#paintF)">${paintMotif(T, motif)}</g>
  <rect x="${-T}" y="${-T}" width="${W}" height="${W}" filter="url(#grimeF)"/>
</svg>`;
}

/** Vélin / parchemin. */
function vellum({ T, base, seed, stain }) {
  const W = 3 * T;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="${-T} ${-T} ${W} ${W}" style="display:block">
  <defs><filter id="v" filterUnits="userSpaceOnUse" x="${-T}" y="${-T}" width="${W}" height="${W}" color-interpolation-filters="sRGB">
    ${noise(T, '0.012 0.035', 4, seed, 'fractalNoise', 'fib')}
    <feColorMatrix in="fib" type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0.9 0 0 0 -0.42" result="fibers"/>
    ${noise(T, 0.008, 4, seed + 1, 'fractalNoise', 'st')}
    <feColorMatrix in="st" type="matrix" values="0 0 0 0 ${stain[0]}  0 0 0 0 ${stain[1]}  0 0 0 0 ${stain[2]}  1.7 0 0 0 -0.92" result="stains"/>
    ${noise(T, 0.6, 2, seed + 2, 'fractalNoise', 'sp')}
    <feColorMatrix in="sp" type="matrix" values="0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 0 0.12  3 0 0 0 -1.75" result="speck"/>
    ${noise(T, 0.05, 4, seed + 3, 'fractalNoise', 'h')}
    ${r2a('h', 'ha')}
    <feDiffuseLighting in="ha" surfaceScale="0.9" diffuseConstant="1.04" lighting-color="#fff" result="relief"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting>
    <feMerge result="m"><feMergeNode in="SourceGraphic"/><feMergeNode in="stains"/><feMergeNode in="fibers"/><feMergeNode in="speck"/></feMerge>
    <feComposite in="m" in2="relief" operator="arithmetic" k1="1.05" k2="0" k3="0" k4="0"/>
  </filter></defs>
  <rect x="${-T}" y="${-T}" width="${W}" height="${W}" fill="${base}" filter="url(#v)"/>
</svg>`;
}

/** Feuille d'or bruni, avec craquelures et l'assiette rouge qui apparaît par endroits. */
function gold({ T, seed }) {
  const W = 3 * T;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="${-T} ${-T} ${W} ${W}" style="display:block">
  <defs><filter id="g" filterUnits="userSpaceOnUse" x="${-T}" y="${-T}" width="${W}" height="${W}" color-interpolation-filters="sRGB">
    ${noise(T, 0.012, 3, seed, 'fractalNoise', 'b')}
    <feColorMatrix in="b" type="matrix" values="0.85 0 0 0 0.26  0.72 0 0 0 0.12  0.3 0 0 0 0  0 0 0 0 1" result="burn"/>
    ${noise(T, 0.07, 4, seed + 1, 'fractalNoise', 'h')}
    ${r2a('h', 'ha')}
    <feSpecularLighting in="ha" surfaceScale="1.4" specularConstant="0.7" specularExponent="18" lighting-color="#fff6d0" result="spec"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting>
    <feComposite in="burn" in2="spec" operator="arithmetic" k1="0" k2="1" k3="0.4" k4="0" result="lit"/>
    ${noise(T, 0.03, 3, seed + 2, 'turbulence', 'k')}
    ${r2a('k', 'ka')}
    <feComponentTransfer in="ka" result="cr"><feFuncA type="linear" slope="-34" intercept="1.15"/></feComponentTransfer>
    <feFlood flood-color="#6e2a14" flood-opacity="0.85"/>
    <feComposite in2="cr" operator="in" result="bole"/>
    <feMerge><feMergeNode in="lit"/><feMergeNode in="bole"/></feMerge>
  </filter></defs>
  <rect x="${-T}" y="${-T}" width="${W}" height="${W}" fill="#c9a24a" filter="url(#g)"/>
</svg>`;
}

/** Marbre gris veiné : lignes de niveau d'un bruit étiré = veines fines et sinueuses. */
function marble({ T, seed }) {
  const W = 3 * T;
  const dip = (n, lo, w) => Array.from({ length: n }, (_, i) => {
    const x = i / (n - 1);
    const d = Math.min(...[0.32, 0.5, 0.68].map((c) => Math.abs(x - c)));
    return (1 - (1 - lo) * Math.exp(-((d / w) ** 2))).toFixed(3);
  }).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="${-T} ${-T} ${W} ${W}" style="display:block">
  <defs><filter id="m" filterUnits="userSpaceOnUse" x="${-T}" y="${-T}" width="${W}" height="${W}" color-interpolation-filters="sRGB">
    ${noise(T, '0.0026 0.0078', 3, seed, 'fractalNoise', 'a')}
    <feColorMatrix in="a" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="ag"/>
    <feComponentTransfer in="ag" result="veins">
      <feFuncR type="table" tableValues="${dip(160, 0.42, 0.007)}"/>
      <feFuncG type="table" tableValues="${dip(160, 0.42, 0.007)}"/>
      <feFuncB type="table" tableValues="${dip(160, 0.44, 0.007)}"/>
    </feComponentTransfer>
    ${noise(T, '0.0052 0.0156', 3, seed + 5, 'fractalNoise', 'b')}
    <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="bg"/>
    <feComponentTransfer in="bg" result="fine">
      <feFuncR type="table" tableValues="${dip(200, 0.72, 0.004)}"/>
      <feFuncG type="table" tableValues="${dip(200, 0.72, 0.004)}"/>
      <feFuncB type="table" tableValues="${dip(200, 0.74, 0.004)}"/>
    </feComponentTransfer>
    <feComposite in="veins" in2="fine" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="v2"/>
    ${noise(T, 0.012, 3, seed + 7, 'fractalNoise', 'c')}
    <feColorMatrix in="c" type="matrix" values="0.14 0 0 0 0.76  0.14 0 0 0 0.76  0.14 0 0 0 0.775  0 0 0 0 1" result="cloud"/>
    <feComposite in="v2" in2="cloud" operator="arithmetic" k1="1.12" k2="0" k3="0" k4="0"/>
  </filter></defs>
  <rect x="${-T}" y="${-T}" width="${W}" height="${W}" fill="#ddd" filter="url(#m)"/>
</svg>`;
}

const jobs = [
  ['wall-a', 768, wall({ T: 768, kind: 'ashlar', stone: '#c7b18a', mortar: '#8d7a5c', motif: 'stars', cover: 0.6, seed: 11, grime: [0.42, 0.33, 0.22] })],
  ['wall-b', 768, wall({ T: 768, kind: 'ashlar', stone: '#9a978f', mortar: '#5c5952', motif: 'diaper', cover: 0.6, seed: 23, grime: [0.25, 0.24, 0.22] })],
  ['wall-c', 768, wall({ T: 768, kind: 'rubble', stone: '#6a6258', mortar: '#2c2621', motif: 'fleurs', cover: 0.58, seed: 37, grime: [0.1, 0.08, 0.06] })],
  ['vellum-a', 512, vellum({ T: 512, base: '#f1e5c8', seed: 5, stain: [0.62, 0.48, 0.28] })],
  ['vellum-b', 512, vellum({ T: 512, base: '#f4ead3', seed: 9, stain: [0.58, 0.47, 0.33] })],
  ['vellum-c', 512, vellum({ T: 512, base: '#dcc79c', seed: 13, stain: [0.45, 0.3, 0.16] })],
  ['gold', 256, gold({ T: 256, seed: 3 })],
  ['marble', 256, marble({ T: 256, seed: 8 })],
];

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 2400, height: 2400 } });
  for (const [name, T, svg] of jobs) {
    await p.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    await p.waitForTimeout(100);
    const file = path.join(OUT, `${name}.png`);
    await p.screenshot({ path: file, clip: { x: T, y: T, width: T, height: T } });
    console.log(name);
  }
  await b.close();
})();

// Fonds riches des armoiries : damassé, feuille d'or, gemmes serties, vitrail, ciel étoilé, marbre veiné d'or.
// Un même dessin sert à l'écu (boîte 100 × 120) et à la bannière (boîte 300 × 80) : richField(id, a, b, W, H)
// rend le contenu SVG (motifs, reflets animés en SMIL, discrets) pour une boîte W × H aux couleurs a et b (hex).

export const RICH = new Set(['damas', 'dore', 'gemmes', 'vitrail', 'etoiles', 'marbre']);

let uid = 0;
const r1 = (n) => Math.round(n * 10) / 10;
const ARGENT = '#f4ecdc';

function rgb(h) {
  return [0, 1, 2].map((i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16));
}
/** Mélange de deux couleurs hex (k = part de c). */
function mix(h, c, k) {
  if (!/^#[0-9a-f]{6}$/i.test(h) || !/^#[0-9a-f]{6}$/i.test(c)) return h;
  const A = rgb(h);
  const B = rgb(c);
  return `#${A.map((v, i) => Math.round(v * (1 - k) + B[i] * k).toString(16).padStart(2, '0')).join('')}`;
}
const lum = (h) => {
  const [r, g, b] = rgb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
/** Petit hasard reproductible (même dessin à chaque rendu). */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const METALS = {
  or: ['#fff3c0', '#f0cc6a', '#c9952e', '#e8bd55', '#9a6a18'],
  argent: ['#ffffff', '#e4e6ea', '#aeb2ba', '#d6d8de', '#7d818a'],
};
const metalOf = (a, b) => (b === ARGENT || (b !== '#d9a73a' && a === ARGENT) ? METALS.argent : METALS.or);
const linear = (id, stops, x2 = 1, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map((c, i) => `<stop offset="${r1(i / (stops.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;
/** Reflet : une bande de lumière qui traverse le fond de temps en temps. */
function sheen(id, W, H, { dur = 7, op = 0.42, delay = 0 } = {}) {
  const w = Math.max(W, H) * 0.5;
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${r1(w)}" y2="${r1(w * 0.35)}">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${op}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      <animateTransform attributeName="gradientTransform" type="translate" values="${r1(-w * 1.2)} 0;${r1(W + w * 0.2)} 0;${r1(W + w * 0.2)} 0" keyTimes="0;.45;1" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/></linearGradient>`;
}
/** Étincelle à quatre branches qui s'allume puis s'éteint. */
const glint = (x, y, s, begin, dur = 4.2, color = '#fff') =>
  `<g transform="translate(${r1(x)} ${r1(y)})"><path d="M0 ${-s}Q${r1(s * 0.14)} ${r1(-s * 0.14)} ${s} 0Q${r1(s * 0.14)} ${r1(s * 0.14)} 0 ${s}Q${r1(-s * 0.14)} ${r1(s * 0.14)} ${-s} 0Q${r1(-s * 0.14)} ${r1(-s * 0.14)} 0 ${-s}Z" fill="${color}" opacity="0">
    <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.5;.58;.7;1" dur="${dur}s" begin="${r1(begin)}s" repeatCount="indefinite"/>
    <animateTransform attributeName="transform" type="scale" values=".2;.2;1;.3;.2" keyTimes="0;.5;.58;.7;1" dur="${dur}s" begin="${r1(begin)}s" repeatCount="indefinite"/></path></g>`;

const DRAW = {
  /** Damassé : motif d'ogives et de fleurons ton sur ton, reflet de soie. */
  damas(a, b, W, H, id) {
    const light = mix(a, lum(a) > 0.6 ? '#3b1a12' : b, lum(a) > 0.6 ? 0.12 : 0.3);
    const s = 22;
    const t = s * 1.3;
    const tile = `<pattern id="${id}p" width="${s}" height="${r1(t)}" patternUnits="userSpaceOnUse">
      <path d="M${s / 2} 1.5C${s * 0.82} ${r1(t * 0.22)} ${s * 0.9} ${r1(t * 0.4)} ${s / 2} ${r1(t - 1.5)}C${s * 0.1} ${r1(t * 0.4)} ${s * 0.18} ${r1(t * 0.22)} ${s / 2} 1.5Z" fill="none" stroke="${light}" stroke-width="1.1"/>
      <g transform="translate(${s / 2} ${r1(t * 0.46)})" fill="${light}">
        <path d="M0 -5.6C1.8 -3 1.8 -1.2 0 0C-1.8 -1.2 -1.8 -3 0 -5.6Z"/><path d="M0 5C1.4 3 1.4 1.4 0 0C-1.4 1.4 -1.4 3 0 5Z"/>
        <path d="M-4.6 -.6C-2.6 -2 -1 -1.6 0 0C-1.6 1 -3 1 -4.6 -.6Z"/><path d="M4.6 -.6C2.6 -2 1 -1.6 0 0C1.6 1 3 1 4.6 -.6Z"/><circle r="1" fill="${a}"/></g>
      <g fill="${light}"><path d="M0 -2.4L2.4 0L0 2.4L-2.4 0Z"/><path d="M${s} -2.4L${s + 2.4} 0L${s} 2.4L${s - 2.4} 0Z"/><path d="M0 ${r1(t - 2.4)}L2.4 ${r1(t)}L0 ${r1(t + 2.4)}L-2.4 ${r1(t)}Z"/><path d="M${s} ${r1(t - 2.4)}L${s + 2.4} ${r1(t)}L${s} ${r1(t + 2.4)}L${s - 2.4} ${r1(t)}Z"/></g></pattern>
      ${sheen(`${id}s`, W, H, { op: 0.28, dur: 8 })}`;
    return `<defs>${tile}</defs><rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="${a}"/>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}p)"/>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}s)" style="mix-blend-mode:soft-light"/>`;
  },

  /** Feuille d'or (ou d'argent) : carrés de feuille posés à la main, coutures, reflet qui passe. */
  dore(a, b, W, H, id) {
    const M = metalOf(a, b);
    const r = rng(7);
    const s = 16;
    let leaves = '';
    for (let y = -2; y < H + 2; y += s - 1.5)
      for (let x = -2; x < W + 2; x += s - 1.5) {
        const dx = (r() - 0.5) * 1.6;
        const dy = (r() - 0.5) * 1.6;
        const k = r();
        leaves += `<rect x="${r1(x + dx)}" y="${r1(y + dy)}" width="${s}" height="${s}" fill="${k > 0.5 ? '#fff' : '#3b1a12'}" fill-opacity="${Math.round((0.03 + Math.abs(k - 0.5) * 0.18) * 100) / 100}" stroke="#5a3a10" stroke-opacity=".18" stroke-width=".45"/>`;
      }
    let cracks = '';
    for (let i = 0; i < Math.round((W * H) / 900); i++) {
      const x = r() * W;
      const y = r() * H;
      cracks += `<path d="M${r1(x)} ${r1(y)}l${r1(2 + r() * 3)} ${r1(r() * 2 - 1)}l${r1(1 + r() * 2)} ${r1(r() * 2)}" fill="none" stroke="#5a3a10" stroke-opacity=".22" stroke-width=".35"/>`;
    }
    return `<defs>${linear(`${id}g`, M, 0.4, 1)}${sheen(`${id}s`, W, H, { op: 0.75, dur: 5.5 })}</defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}g)"/>${leaves}${cracks}
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}s)" style="mix-blend-mode:overlay"/>`;
  },

  /** Gemmes serties : treillis de métal, une pierre taillée à chaque nœud, des éclats qui s'allument. */
  gemmes(a, b, W, H, id) {
    const M = metalOf(a, b);
    const metal = b === ARGENT || b === '#d9a73a';
    const stone = metal ? (a === ARGENT || a === '#d9a73a' ? '#a8341f' : mix(a, '#ffffff', 0.15)) : b;
    const ground = mix(metal ? a : a, '#1a0b06', 0.45);
    const s = 20;
    const r = rng(11);
    let lines = '';
    let gems = '';
    let glints = '';
    const pts = [];
    for (let j = -1; j * (s / 2) < H + s; j++) for (let i = -1; i * s < W + s; i++) pts.push([i * s + (j % 2 ? s / 2 : 0), j * (s / 2)]);
    for (const [x, y] of pts) lines += `M${r1(x)} ${r1(y)}L${r1(x + s / 2)} ${r1(y + s / 2)}M${r1(x)} ${r1(y)}L${r1(x - s / 2)} ${r1(y + s / 2)}`;
    pts.forEach(([x, y], k) => {
      if (x < -4 || y < -4 || x > W + 4 || y > H + 4) return;
      gems += `<g transform="translate(${r1(x)} ${r1(y)})"><circle r="4.4" fill="url(#${id}m)" stroke="#2a1208" stroke-width=".5"/>
        <path d="M-2.9 -1.2L-1.2 -2.9H1.2L2.9 -1.2V1.2L1.2 2.9H-1.2L-2.9 1.2Z" fill="url(#${id}j)" stroke="#000" stroke-opacity=".35" stroke-width=".35"/>
        <path d="M-1.2 -1.2H1.2V1.2H-1.2Z" fill="#fff" fill-opacity=".22"/><path d="M-1.2 -2.9L-.4 -1.2M1.2 -2.9L.4 -1.2M-2.9 -1.2L-1.2 -.4" stroke="#fff" stroke-opacity=".45" stroke-width=".3"/></g>`;
      if (r() < 0.22) glints += glint(x - 1, y - 1.4, 3.4, r() * 5, 5.2);
    });
    return `<defs>${linear(`${id}m`, M, 0.3, 1)}
      <radialGradient id="${id}j" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${mix(stone, '#ffffff', 0.55)}"/><stop offset=".5" stop-color="${stone}"/><stop offset="1" stop-color="${mix(stone, '#000000', 0.6)}"/></radialGradient></defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="${ground}"/>
      <path d="${lines}" stroke="url(#${id}m)" stroke-width="1.5" fill="none"/><path d="${lines}" stroke="#000" stroke-opacity=".3" stroke-width=".4" fill="none" transform="translate(0 .7)"/>
      ${gems}${glints}`;
  },

  /** Vitrail : verres sertis de plomb, la lumière passe derrière. */
  vitrail(a, b, W, H, id) {
    const r = rng(23);
    const s = 17;
    const cols = Math.ceil(W / s) + 1;
    const rows = Math.ceil(H / s) + 1;
    const P = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const edge = i === 0 || j === 0 || i === cols || j === rows;
        P.push([i * s - 2 + (edge ? 0 : (r() - 0.5) * s * 0.55), j * s - 2 + (edge ? 0 : (r() - 0.5) * s * 0.55)]);
      }
    const at = (i, j) => P[j * (cols + 1) + i];
    const pal = [a, b, mix(a, b, 0.5), mix(a, '#ffffff', 0.28), mix(b, '#ffffff', 0.3), mix(a, '#000000', 0.25)];
    let panes = '';
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const d = `M${q.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`;
        panes += `<path d="${d}" fill="${pal[Math.floor(r() * pal.length)]}"/><path d="${d}" fill="url(#${id}v)"/>`;
      }
    let lead = '';
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        lead += `M${q.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`;
      }
    return `<defs><radialGradient id="${id}v" cx=".3" cy=".25" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>
      <radialGradient id="${id}l" cx=".3" cy="0" r=".9"><stop offset="0" stop-color="#fff6d8" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient></defs>
      ${panes}<rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}l)" style="mix-blend-mode:screen"><animate attributeName="opacity" values=".55;1;.55" dur="6s" repeatCount="indefinite"/></rect>
      <path d="${lead}" fill="none" stroke="#24140c" stroke-width="1.7" stroke-linejoin="round"/><path d="${lead}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".4" transform="translate(-.4 -.4)"/>`;
  },

  /** Ciel étoilé : nuit à la teinte des armoiries, étoiles qui scintillent, une étoile filante de temps en temps. */
  etoiles(a, b, W, H, id) {
    const r = rng(5);
    const top = mix(a, '#0b0d22', 0.62);
    const bot = mix(a, '#020208', 0.82);
    let stars = '';
    const n = Math.round((W * H) / 110);
    for (let i = 0; i < n; i++) stars += `<circle cx="${r1(r() * W)}" cy="${r1(r() * H)}" r="${r1(0.25 + r() * r() * 0.8)}" fill="${r() > 0.8 ? '#ffe7a3' : '#fff'}" fill-opacity="${r1(0.35 + r() * 0.6)}"/>`;
    let tw = '';
    for (let i = 0; i < Math.round(n / 9); i++) tw += glint(r() * W, r() * H, 1.6 + r() * 1.8, r() * 4, 3.6, i % 3 ? '#fff' : '#ffe7a3');
    const fx = W * 0.75;
    const fy = H * 0.15;
    return `<defs>${linear(`${id}n`, [top, bot], 0, 1)}
      <radialGradient id="${id}m" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${mix(b, '#ffffff', 0.5)}" stop-opacity=".22"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>
      <linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}n)"/>
      <ellipse cx="${r1(W * 0.5)}" cy="${r1(H * 0.5)}" rx="${r1(W * 0.7)}" ry="${r1(H * 0.18)}" transform="rotate(-18 ${r1(W / 2)} ${r1(H / 2)})" fill="url(#${id}m)"/>
      ${stars}${tw}
      <g transform="translate(${r1(fx)} ${r1(fy)}) rotate(160)"><rect x="0" y="-.35" width="18" height=".7" rx=".35" fill="url(#${id}f)" opacity="0">
        <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;.86;.9;.96" dur="9s" repeatCount="indefinite"/>
        <animateTransform attributeName="transform" type="translate" values="0 0;0 0;-${r1(W * 0.45)} 0;-${r1(W * 0.45)} 0" keyTimes="0;.86;.96;1" dur="9s" repeatCount="indefinite"/></rect></g>`;
  },

  /** Marbre veiné d'or : veines grises et filons d'or où court un reflet. */
  marbre(a, b, W, H, id) {
    const M = metalOf(a, b);
    const r = rng(3);
    const light = lum(a) > 0.5;
    const base = light ? a : mix(a, '#000000', 0.35);
    const vein = (n) => {
      let x = -4;
      let y = r() * H;
      let d = `M${r1(x)} ${r1(y)}`;
      const dy = (r() - 0.5) * 1.2;
      for (let i = 0; i < n; i++) {
        const nx = x + W / n + (r() - 0.5) * 4;
        const ny = y + dy * (W / n) + (r() - 0.5) * 9;
        d += `Q${r1((x + nx) / 2 + (r() - 0.5) * 8)} ${r1((y + ny) / 2 + (r() - 0.5) * 10)} ${r1(nx)} ${r1(ny)}`;
        x = nx;
        y = ny;
      }
      return d;
    };
    let grey = '';
    for (let i = 0; i < 7; i++) grey += `<path d="${vein(6)}" fill="none" stroke="${light ? '#5a4a40' : '#ffffff'}" stroke-opacity="${r1(0.08 + r() * 0.14)}" stroke-width="${r1(0.4 + r() * 1.4)}"/>`;
    let gold = '';
    for (let i = 0; i < 3; i++) {
      const d = vein(5);
      gold += `<path d="${d}" fill="none" stroke="url(#${id}g)" stroke-width="${r1(1 + r() * 0.8)}" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="#fffbe8" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="10 600" stroke-dashoffset="0">
          <animate attributeName="stroke-dashoffset" values="40;-${r1(W * 1.6)}" dur="${r1(5 + i * 1.3)}s" begin="${r1(i * 1.7)}s" repeatCount="indefinite"/></path>`;
    }
    return `<defs>${linear(`${id}b`, [mix(base, '#ffffff', 0.18), base, mix(base, '#000000', 0.12)], 0.5, 1)}${linear(`${id}g`, M, 1, 0.2)}</defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}b)"/>${grey}${gold}`;
  },
};

/** Contenu SVG du fond riche `field` dans une boîte W × H ; '' si ce n'est pas un fond riche. */
export function richField(field, a, b, W, H) {
  const f = DRAW[field];
  return f ? f(a, b, W, H, `rf${++uid}`) : '';
}

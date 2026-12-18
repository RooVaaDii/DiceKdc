// Fonds riches des armoiries : damassé, feuille d'or, gemmes serties, vitrail, ciel étoilé, marbre veiné d'or.
// Un même dessin sert à l'écu (boîte 100 × 120) et à la bannière (boîte 300 × 80) : richField(id, a, b, W, H)
// rend le contenu SVG (motifs, reflets animés en SMIL, discrets) pour une boîte W × H aux couleurs a et b (hex).

export const RICH = new Set(['damas', 'dore', 'gemmes', 'vitrail', 'etoiles', 'constellations', 'firmament', 'marbre']);

/**
 * Ciels étoilés, du plus courant au plus rare, de plus en plus brillants : densité de la poussière d'étoiles (une
 * pour dust unités²), petites étoiles qui scintillent (une pour tw), grandes étoiles à branches (une pour big, taille
 * z0 + aléa z1), éclat de la voie lactée, lignes de constellation, nuées colorées, étoiles filantes.
 */
const SKIES = {
  etoiles: { tier: 0, dust: 110, tw: 1000, big: 4000, z0: 2.6, z1: 2.4, milky: 0.22, lines: false, neb: false, shoots: 1 },
  constellations: { tier: 1, dust: 80, tw: 650, big: 2400, z0: 3.1, z1: 2.8, milky: 0.34, lines: true, neb: false, shoots: 2 },
  firmament: { tier: 2, dust: 55, tw: 420, big: 1600, z0: 3.6, z1: 3.4, milky: 0.48, lines: true, neb: true, shoots: 3 },
};
export const SKY_FIELDS = Object.keys(SKIES);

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

const starTint = (r) => (r() > 0.82 ? '#ffe7a3' : r() > 0.85 ? '#cfe0ff' : '#fff');
const ray = (s, w) => `M0 ${r1(-s)}Q${r1(s * w)} ${r1(-s * w)} ${r1(s)} 0Q${r1(s * w)} ${r1(s * w)} 0 ${r1(s)}Q${r1(-s * w)} ${r1(s * w)} ${r1(-s)} 0Q${r1(-s * w)} ${r1(-s * w)} 0 ${r1(-s)}Z`;
/**
 * Étoiles qui scintillent, réparties en deux groupes (un par calque) : petites étoiles nettes et quelques grandes
 * étoiles à quatre branches avec leur halo. Même tirage à chaque rendu.
 */
function twinkleStars(W, H, sky = SKIES.etoiles) {
  const r = rng(29);
  const out = ['', ''];
  out.pts = [];
  const nt = Math.round((W * H) / sky.tw);
  for (let i = 0; i < nt; i++)
    out[i % 2] += `<circle cx="${r1(r() * W)}" cy="${r1(r() * H)}" r="${r1(0.6 + r() * 0.75)}" fill="${starTint(r)}"/>`;
  const ns = Math.max(2, Math.round((W * H) / sky.big));
  for (let i = 0; i < ns; i++) {
    const x = r1(((i + 0.2 + r() * 0.6) / ns) * W);
    const y = r1((0.12 + r() * 0.76) * H);
    const z = sky.z0 + r() * sky.z1;
    const col = i % 3 === 1 ? '#ffe7a3' : '#ffffff';
    out.pts.push([x, y]);
    out[i % 2] += `<g transform="translate(${x} ${y}) rotate(${r1(r() * 30)})"><circle r="${r1(z * 0.6)}" fill="${col}" fill-opacity=".28"/><path d="${ray(z, 0.12)}" fill="${col}"/><path d="${ray(z * 0.5, 0.18)}" transform="rotate(45)" fill="${col}" fill-opacity=".8"/><circle r="${r1(z * 0.16)}" fill="#fff"/></g>`;
  }
  return out;
}

/** Reflets des fonds damassé et feuille d'or : force, durée d'un passage, fusion. */
const SHEEN = { damas: { op: 0.28, dur: 8, blend: 'soft-light' }, dore: { op: 0.75, dur: 5.5, blend: 'overlay' } };
const sheenStops = (op) => `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${op}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>`;
/** Lumière qui passe derrière le vitrail. */
const glassLight = (id) => `<radialGradient id="${id}" cx=".3" cy="0" r=".9"><stop offset="0" stop-color="#fff6d8" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>`;

/** Gemmes serties : nœuds du treillis, et les éclats (même tirage à chaque rendu). */
const GEM_STEP = 20;
function gemPoints(W, H) {
  const s = GEM_STEP;
  const pts = [];
  for (let j = -1; j * (s / 2) < H + s; j++) for (let i = -1; i * s < W + s; i++) pts.push([i * s + (j % 2 ? s / 2 : 0), j * (s / 2)]);
  return pts;
}
function gemGlints(W, H) {
  const r = rng(11);
  const out = [];
  for (const [x, y] of gemPoints(W, H)) {
    if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
    if (r() < 0.22) out.push({ x: x - 1, y: y - 1.4, s: 3.4, begin: r() * 5, dur: 5.2 });
  }
  return out;
}
const glintPath = (s) =>
  `M0 ${-s}Q${r1(s * 0.14)} ${r1(-s * 0.14)} ${s} 0Q${r1(s * 0.14)} ${r1(s * 0.14)} 0 ${s}Q${r1(-s * 0.14)} ${r1(s * 0.14)} ${-s} 0Q${r1(-s * 0.14)} ${r1(-s * 0.14)} 0 ${-s}Z`;

/** Marbre : veines grises et filons d'or (même tirage à chaque rendu). */
function marbleVeins(W, H) {
  const r = rng(3);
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
  const grey = [];
  for (let i = 0; i < 7; i++) {
    const d = vein(6);
    grey.push({ d, op: r1(0.08 + r() * 0.14), sw: r1(0.4 + r() * 1.4) });
  }
  const gold = [];
  for (let i = 0; i < 3; i++) {
    const d = vein(5);
    gold.push({ d, sw: r1(1 + r() * 0.8) });
  }
  return { grey, gold };
}

/**
 * Ciel étoilé (fond fixe) : nuit à la teinte des armoiries, voie lactée, poussière d'étoiles de tailles variées ;
 * selon le palier, lignes de constellation et nuées colorées. Sur la bannière, les étoiles qui scintillent et les
 * étoiles filantes sont des calques à part (richLayers) ; sur l'écu, elles sont posées à mi-éclat, sans animation.
 */
function skyField(sky, a, b, W, H, id, mode) {
  const still = mode !== 'layered';
  const r = rng(5);
  const top = mix(a, '#0b0d22', 0.62 - sky.tier * 0.04);
  const bot = mix(a, '#020208', 0.82 - sky.tier * 0.04);
  let stars = '';
  // vignette (mode mini : aperçus des récompenses, plusieurs dizaines par page) : un ciel trois fois plus léger
  const mini = mode === 'mini';
  const n = Math.round(((W * H) / sky.dust) * (mini ? 0.15 : 1));
  for (let i = 0; i < n; i++) {
    const k = r();
    stars += `<circle cx="${r1(r() * W)}" cy="${r1(r() * H)}" r="${r1(0.22 + k * k * k * (1.05 + sky.tier * 0.25))}" fill="${starTint(r)}" fill-opacity="${r1(0.3 + sky.tier * 0.1 + r() * (0.65 - sky.tier * 0.05))}"/>`;
  }
  const tw = twinkleStars(W, H, sky);
  let lines = '';
  if (sky.lines) {
    // relie les grandes étoiles voisines, de gauche à droite : un tracé de constellation, fin et discret
    const pts = [...tw.pts].sort((p, q) => p[0] - q[0]);
    lines = `<path d="M${pts.map(([x, y]) => `${x} ${y}`).join('L')}" fill="none" stroke="#dfe8ff" stroke-opacity="${0.28 + sky.tier * 0.08}" stroke-width=".45" stroke-dasharray="${sky.tier > 1 ? 'none' : '2 1.4'}"/>`;
  }
  const neb = sky.neb
    ? `<radialGradient id="${id}a" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${mix(b, '#ff9ad6', 0.55)}" stop-opacity=".42"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>
       <radialGradient id="${id}b" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${mix(a, '#6fe0ff', 0.6)}" stop-opacity=".36"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>`
    : '';
  const clouds = sky.neb
    ? `<ellipse cx="${r1(W * 0.26)}" cy="${r1(H * 0.38)}" rx="${r1(W * 0.3)}" ry="${r1(H * 0.42)}" fill="url(#${id}a)"/>
       <ellipse cx="${r1(W * 0.74)}" cy="${r1(H * 0.64)}" rx="${r1(W * 0.32)}" ry="${r1(H * 0.4)}" fill="url(#${id}b)"/>`
    : '';
  return `<defs>${linear(`${id}n`, [top, bot], 0, 1)}
      <radialGradient id="${id}m" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${mix(b, '#ffffff', 0.5)}" stop-opacity="${sky.milky}"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>${neb}</defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}n)"/>${clouds}
      <ellipse cx="${r1(W * 0.5)}" cy="${r1(H * 0.5)}" rx="${r1(W * 0.7)}" ry="${r1(H * (0.18 + sky.tier * 0.04))}" transform="rotate(-18 ${r1(W / 2)} ${r1(H / 2)})" fill="url(#${id}m)"/>
      ${stars}${lines}${still ? `<g opacity="${0.6 + sky.tier * 0.15}">${(mini ? tw.slice(0, Math.ceil(tw.length / 4)) : tw).join('')}</g>` : ''}`;
}

const DRAW = {
  /** Damassé : motif d'ogives et de fleurons ton sur ton, reflet de soie. */
  damas(a, b, W, H, id, mode) {
    const light = mix(a, lum(a) > 0.6 ? '#3b1a12' : b, lum(a) > 0.6 ? 0.12 : 0.3);
    const s = 22;
    const t = s * 1.3;
    const tile = `<pattern id="${id}p" width="${s}" height="${r1(t)}" patternUnits="userSpaceOnUse">
      <path d="M${s / 2} 1.5C${s * 0.82} ${r1(t * 0.22)} ${s * 0.9} ${r1(t * 0.4)} ${s / 2} ${r1(t - 1.5)}C${s * 0.1} ${r1(t * 0.4)} ${s * 0.18} ${r1(t * 0.22)} ${s / 2} 1.5Z" fill="none" stroke="${light}" stroke-width="1.1"/>
      <g transform="translate(${s / 2} ${r1(t * 0.46)})" fill="${light}">
        <path d="M0 -5.6C1.8 -3 1.8 -1.2 0 0C-1.8 -1.2 -1.8 -3 0 -5.6Z"/><path d="M0 5C1.4 3 1.4 1.4 0 0C-1.4 1.4 -1.4 3 0 5Z"/>
        <path d="M-4.6 -.6C-2.6 -2 -1 -1.6 0 0C-1.6 1 -3 1 -4.6 -.6Z"/><path d="M4.6 -.6C2.6 -2 1 -1.6 0 0C1.6 1 3 1 4.6 -.6Z"/><circle r="1" fill="${a}"/></g>
      <g fill="${light}"><path d="M0 -2.4L2.4 0L0 2.4L-2.4 0Z"/><path d="M${s} -2.4L${s + 2.4} 0L${s} 2.4L${s - 2.4} 0Z"/><path d="M0 ${r1(t - 2.4)}L2.4 ${r1(t)}L0 ${r1(t + 2.4)}L-2.4 ${r1(t)}Z"/><path d="M${s} ${r1(t - 2.4)}L${s + 2.4} ${r1(t)}L${s} ${r1(t + 2.4)}L${s - 2.4} ${r1(t)}Z"/></g></pattern>
      ${mode === 'live' ? sheen(`${id}s`, W, H, SHEEN.damas) : ''}`;
    return `<defs>${tile}</defs><rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="${a}"/>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}p)"/>
      ${mode === 'live' ? `<rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}s)" style="mix-blend-mode:${SHEEN.damas.blend}"/>` : ''}`;
  },

  /** Feuille d'or (ou d'argent) : carrés de feuille posés à la main, coutures, reflet qui passe. */
  dore(a, b, W, H, id, mode) {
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
    return `<defs>${linear(`${id}g`, M, 0.4, 1)}${mode === 'live' ? sheen(`${id}s`, W, H, SHEEN.dore) : ''}</defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}g)"/>${leaves}${cracks}
      ${mode === 'live' ? `<rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}s)" style="mix-blend-mode:${SHEEN.dore.blend}"/>` : ''}`;
  },

  /** Gemmes serties : treillis de métal, une pierre taillée à chaque nœud, des éclats qui s'allument. */
  gemmes(a, b, W, H, id, mode) {
    const M = metalOf(a, b);
    const metal = b === ARGENT || b === '#d9a73a';
    const stone = metal ? (a === ARGENT || a === '#d9a73a' ? '#a8341f' : mix(a, '#ffffff', 0.15)) : b;
    const ground = mix(metal ? a : a, '#1a0b06', 0.45);
    const s = GEM_STEP;
    let lines = '';
    let gems = '';
    const pts = gemPoints(W, H);
    const glints = mode === 'live' ? gemGlints(W, H).map((g) => glint(g.x, g.y, g.s, g.begin, g.dur)).join('') : '';
    for (const [x, y] of pts) lines += `M${r1(x)} ${r1(y)}L${r1(x + s / 2)} ${r1(y + s / 2)}M${r1(x)} ${r1(y)}L${r1(x - s / 2)} ${r1(y + s / 2)}`;
    pts.forEach(([x, y], k) => {
      if (x < -4 || y < -4 || x > W + 4 || y > H + 4) return;
      gems += `<g transform="translate(${r1(x)} ${r1(y)})"><circle r="4.4" fill="url(#${id}m)" stroke="#2a1208" stroke-width=".5"/>
        <path d="M-2.9 -1.2L-1.2 -2.9H1.2L2.9 -1.2V1.2L1.2 2.9H-1.2L-2.9 1.2Z" fill="url(#${id}j)" stroke="#000" stroke-opacity=".35" stroke-width=".35"/>
        <path d="M-1.2 -1.2H1.2V1.2H-1.2Z" fill="#fff" fill-opacity=".22"/><path d="M-1.2 -2.9L-.4 -1.2M1.2 -2.9L.4 -1.2M-2.9 -1.2L-1.2 -.4" stroke="#fff" stroke-opacity=".45" stroke-width=".3"/></g>`;
    });
    return `<defs>${linear(`${id}m`, M, 0.3, 1)}
      <radialGradient id="${id}j" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${mix(stone, '#ffffff', 0.55)}"/><stop offset=".5" stop-color="${stone}"/><stop offset="1" stop-color="${mix(stone, '#000000', 0.6)}"/></radialGradient></defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="${ground}"/>
      <path d="${lines}" stroke="url(#${id}m)" stroke-width="1.5" fill="none"/><path d="${lines}" stroke="#000" stroke-opacity=".3" stroke-width=".4" fill="none" transform="translate(0 .7)"/>
      ${gems}${glints}`;
  },

  /** Vitrail : verres sertis de plomb, la lumière passe derrière. */
  vitrail(a, b, W, H, id, mode) {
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
      ${glassLight(`${id}l`)}</defs>
      ${panes}${mode === 'layered' ? '' : `<rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}l)" style="mix-blend-mode:screen"${mode === 'still' ? ' opacity=".78"/>' : '><animate attributeName="opacity" values=".55;1;.55" dur="6s" repeatCount="indefinite"/></rect>'}`}
      <path d="${lead}" fill="none" stroke="#24140c" stroke-width="1.7" stroke-linejoin="round"/><path d="${lead}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".4" transform="translate(-.4 -.4)"/>`;
  },

  /**
   * Ciel étoilé (fond fixe) : nuit à la teinte des armoiries, voie lactée, poussière d'étoiles de tailles variées.
   * Sur la bannière, les étoiles qui scintillent et l'étoile filante sont des calques à part (richLayers) ;
   * sur l'écu, elles sont posées à mi-éclat, sans animation.
   */
  etoiles(a, b, W, H, id, mode) {
    return skyField(SKIES.etoiles, a, b, W, H, id, mode);
  },
  /** Constellations : ciel plus dense et plus vif, grandes étoiles reliées par des traits fins. */
  constellations(a, b, W, H, id, mode) {
    return skyField(SKIES.constellations, a, b, W, H, id, mode);
  },
  /** Firmament : le plus rare ; nuées colorées, voie lactée éclatante, étoiles d'or, constellations. */
  firmament(a, b, W, H, id, mode) {
    return skyField(SKIES.firmament, a, b, W, H, id, mode);
  },

  /** Marbre veiné d'or : veines grises et filons d'or où court un reflet. */
  marbre(a, b, W, H, id, mode) {
    const M = metalOf(a, b);
    const light = lum(a) > 0.5;
    const base = light ? a : mix(a, '#000000', 0.35);
    const V = marbleVeins(W, H);
    const grey = V.grey.map((v) => `<path d="${v.d}" fill="none" stroke="${light ? '#5a4a40' : '#ffffff'}" stroke-opacity="${v.op}" stroke-width="${v.sw}"/>`).join('');
    let gold = '';
    V.gold.forEach((v, i) => {
      gold += `<path d="${v.d}" fill="none" stroke="url(#${id}g)" stroke-width="${v.sw}" stroke-linecap="round"/>`;
      if (mode === 'live')
        gold += `<path d="${v.d}" fill="none" stroke="#fffbe8" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="10 600" stroke-dashoffset="0">
          <animate attributeName="stroke-dashoffset" values="40;-${r1(W * 1.6)}" dur="${r1(5 + i * 1.3)}s" begin="${r1(i * 1.7)}s" repeatCount="indefinite"/></path>`;
    });
    return `<defs>${linear(`${id}b`, [mix(base, '#ffffff', 0.18), base, mix(base, '#000000', 0.12)], 0.5, 1)}${linear(`${id}g`, M, 1, 0.2)}</defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}b)"/>${grey}${gold}`;
  },
};

/**
 * Contenu SVG du fond riche `field` dans une boîte W × H ; '' si ce n'est pas un fond riche.
 * layered : ce qui s'anime est rendu à part par richLayers (bannière) ; sinon tout est posé dans ce SVG (écu).
 */
export function richField(field, a, b, W, H, mode = 'live') {
  const f = DRAW[field];
  if (mode === true) mode = 'layered';
  else if (mode === false) mode = 'live';
  return f ? f(a, b, W, H, `rf${++uid}`, mode) : '';
}

/**
 * Calques animés d'un fond riche (bannière), posés au-dessus du fond fixe : chacun est un <svg> entier qui ne
 * s'anime qu'en opacité ou en déplacement (css/profile.css : .rf-layer), sans rien animer à l'intérieur, pour que
 * le fond lui-même ne soit jamais redessiné. [{ cls, svg, style, box }] : box = viewBox du calque (défaut 0 0 W H).
 */
/** Fond découpé exactement comme le fond riche (largeur pleine, centré en hauteur) : y poser des éléments en %. */
const box = (W, H, inner) => `<span class="rf-box" style="aspect-ratio:${W} / ${H}">${inner}</span>`;
const pc1 = (n, of) => `${r1((n / of) * 1000) / 10}%`;
/** Image SVG en ligne pour un masque CSS (aucune apostrophe dans le SVG). */
const maskUrl = (W, H, body) => `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${body}</svg>`)}')`;

export function richLayers(field, W, H) {
  if (field === 'damas' || field === 'dore') {
    // reflet : la bande de lumière, fixe dans son calque, et c'est le calque entier qui traverse le fond
    const { op, dur, blend } = SHEEN[field];
    const w = Math.max(W, H) * 0.5;
    const id = `rfr${++uid}`;
    return [
      {
        cls: 'rf-sheen',
        style: `--t:${dur}s;--x0:${pc1(-w * 1.2, W)};--x1:${pc1(W + w * 0.2, W)};mix-blend-mode:${blend}`,
        svg: `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${r1(w)}" y2="${r1(w * 0.35)}">${sheenStops(op)}</linearGradient></defs>
          <rect x="${r1(-H * 0.35 - 2)}" y="-2" width="${r1(w + H * 0.35 + 4)}" height="${H + 4}" fill="url(#${id})"/>`,
      },
    ];
  }
  if (field === 'vitrail') {
    const id = `rfl${++uid}`;
    return [{ cls: 'rf-breathe', style: 'mix-blend-mode:screen', svg: `<defs>${glassLight(id)}</defs><rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id})"/>` }];
  }
  if (field === 'gemmes') {
    // un élément par éclat : il s'allume et grandit seul (opacité, échelle), au même rythme qu'avant
    const glints = gemGlints(W, H)
      .map((g) => `<i class="rf-glint" style="left:${pc1(g.x - g.s, W)};top:${pc1(g.y - g.s, H)};width:${pc1(g.s * 2, W)};--t:${g.dur}s;--d:${r1(g.begin)}s"><svg viewBox="${-g.s} ${-g.s} ${g.s * 2} ${g.s * 2}"><path d="${glintPath(g.s)}" fill="#fff"/></svg></i>`)
      .join('');
    return [{ html: box(W, H, glints) }];
  }
  if (field === 'marbre') {
    // le reflet court dans les filons d'or : chaque filon est un masque, une lueur glisse derrière
    const veins = marbleVeins(W, H)
      .gold.map((v, i) => {
        const m = maskUrl(W, H, `<path d="${v.d}" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round"/>`);
        return `<span class="rf-vein" style="-webkit-mask-image:${m};mask-image:${m};--t:${r1(5 + i * 1.3)}s;--d:${r1(i * 1.7)}s"><i></i></span>`;
      })
      .join('');
    return [{ html: box(W, H, veins) }];
  }
  const sky = SKIES[field];
  if (!sky) return [];
  const tw = twinkleStars(W, H, sky);
  // étoiles filantes : un petit calque (la traînée, tête en 0 0, queue vers le haut à droite) posé au départ, qui
  // glisse vers le bas à gauche ; positions en % du fond, déplacement en cqw (300 unités = 100cqw). Plus le ciel est
  // rare, plus elles sont nombreuses (décalées dans le temps) et longues.
  const L = 20 + sky.tier * 6;
  const ex = r1(L * 0.94 + 2);
  const ey = r1(L * 0.34 + 2);
  const pc = (n, of) => `${r1((n / of) * 1000) / 10}%`;
  const START = [[0.75, 0.15], [0.42, 0.1], [0.95, 0.35]];
  const shoots = START.slice(0, sky.shoots).map(([fx, fy], i) => {
    const hx = W * fx;
    const hy = H * fy;
    return {
      cls: 'rf-shoot',
      box: `-1 ${-r1(L * 0.34 + 1)} ${ex} ${ey}`,
      style: `left:${pc(hx - 1, W)};top:${pc(hy - L * 0.34 - 1, H)};width:${pc(ex, W)};height:${pc(ey, H)};--sx:${r1((-0.94 * W * 0.42) / 3)}cqw;--sy:${r1((0.34 * W * 0.42) / 3)}cqw;animation-delay:${-r1(i * 3.1)}s`,
      svg: `<defs><linearGradient id="rfs${++uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
        <rect x="0" y="-.4" width="${L}" height="${r1(0.8 + sky.tier * 0.2)}" rx=".4" fill="url(#rfs${uid})" transform="rotate(-20)"/>`,
    };
  });
  return [
    { cls: `rf-tw rf-tw-1${sky.tier ? ` rf-tw-hi${sky.tier}` : ''}`, svg: tw[0] },
    { cls: `rf-tw rf-tw-2${sky.tier ? ` rf-tw-hi${sky.tier}` : ''}`, svg: tw[1] },
    ...shoots,
  ];
}


// Fonds riches des armoiries : damassé, feuille d'or, gemmes serties, vitrail, ciels de nuit, marbre veiné d'or.
// Un même dessin sert à l'écu (boîte 100 × 120) et à la bannière (boîte 300 × 80) : richField(id, a, b, W, H)
// rend le contenu SVG (motifs, reflets animés en SMIL, discrets) pour une boîte W × H aux couleurs a et b (hex).
// Les deux ciels (Ciel étoilé, Constellations) forment une famille : nightSky(lv, a, b, W, H, { mini }), lv = SKY_LV.

export const RICH = new Set(['damas', 'dore', 'gemmes', 'vitrail', 'etoiles', 'constellations', 'marbre']);
/** Ciels de nuit : un seul ciel, deux degrés (0 : Ciel étoilé, le plus courant ; 1 : Constellations, le plus rare). */
export const SKY_LV = { etoiles: 0, constellations: 1 };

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
/**
 * Éclats des gemmes sur la bannière, en GLINT_GROUPS groupes entrelacés (chaque éclat rejoint le groupe le plus proche
 * de son heure, à un quart de boucle près) : un groupe s'allume d'un bloc. L'éclat grandissait en s'allumant
 * (échelle animée, propre à chaque éclat) ; un calque de groupe ne peut que se fondre, donc chaque groupe a deux
 * calques, l'étoile à GLINT_SMALL de sa taille puis l'étoile entière, fondus l'un dans l'autre (css/plate.css,
 * pl-glint-s et pl-glint-b). Quatre groupes, huit animations au lieu d'une par éclat (28 à 32).
 * --sb : image figée du mouvement réduit, le premier groupe au plus fort.
 */
const GLINT_GROUPS = 4;
const GLINT_SMALL = 0.6;
function gemGlintLayers(W, H) {
  const r3 = (n) => Math.round(n * 1000) / 1000;
  const groups = Array.from({ length: GLINT_GROUPS }, () => ['', '']);
  // l'étoile de chaque taille écrite une fois (defs du premier calque), reprise par <use> (id en lettres : plateKey)
  const shapes = new Map();
  let dur = 5.2;
  for (const g of gemGlints(W, H)) {
    dur = g.dur;
    // même place et même taille que l'ancien élément par éclat (positions en % arrondies au millième)
    const left = (r1(((g.x - g.s) / W) * 1000) / 10 / 100) * W;
    const top = (r1(((g.y - g.s) / H) * 1000) / 10 / 100) * H;
    const size = (r1(((g.s * 2) / W) * 1000) / 10 / 100) * W;
    const k = size / (2 * g.s);
    const at = `translate(${r3(left + size / 2)} ${r3(top + size / 2)})`;
    const q = Math.round((r1(g.begin) / g.dur) * GLINT_GROUPS) % GLINT_GROUPS;
    if (!shapes.has(g.s)) shapes.set(g.s, `rfg${++uid}${'abcdefghij'[shapes.size % 10]}`);
    const ref = shapes.get(g.s);
    groups[q][0] += `<use href="#${ref}" transform="${at} scale(${r3(k * GLINT_SMALL)})"/>`;
    groups[q][1] += `<use href="#${ref}" transform="${at} scale(${r3(k)})"/>`;
  }
  const defs = `<defs>${[...shapes].map(([s, ref]) => `<path id="${ref}" d="${glintPath(s)}"/>`).join('')}</defs>`;
  const peak = dur * 1.58; // le groupe 0 au sommet (58 % de la boucle), une boucle plus loin
  let first = true;
  return groups
    .map(([small, big], q) => {
      if (!big) return '';
      const style = `--t:${dur}s;--d:${r3((q * dur) / GLINT_GROUPS)}s;--sb:${r3((q * dur) / GLINT_GROUPS - peak)}s`;
      const svg = (cls, inner) => `<svg class="rf-glints ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" fill="#fff" style="${style}">${inner}</svg>`;
      const out = svg('rf-gl-s', (first ? defs : '') + small) + svg('rf-gl-b', big);
      first = false;
      return out;
    })
    .join('');
}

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

/* ------------------------------------------------------------------ */
/* Ciels de nuit (Ciel étoilé, Constellations)                         */
/* ------------------------------------------------------------------ */
/*
 * Un seul ciel, deux degrés. Même dégradé de nuit, même poussière (même graine : le Ciel étoilé en est le début),
 * mêmes étoiles (nightStar), même scintillement (opacité seulement, figé en mouvement réduit).
 *  - Ciel étoilé (niveau 0, le moins rare) : poussière fine, 14 étoiles, 4 qui scintillent doucement.
 *  - Constellations (niveau 1, le plus rare) : le même ciel, deux fois plus de poussière, une voie lactée discrète,
 *    cinq figures (Cassiopée, Grande Ourse, Orion, Cygne, Lyre) reliées par des traits fins, un éclat doré sur les
 *    étoiles principales, et un scintillement plus présent (plus d'étoiles, plus ample, plus vif).
 */
const SKY = {
  top: '#03051a', topK: 0.8, bot: '#010104', botK: 0.9, // dégradé : la teinte du fond, plongée dans la nuit
  stars: ['#ffffff', '#d6e4ff'], gold: '#ffd98a', line: '#e3ecff',
  dust: [0.55, 1.1], // poussière, par niveau (× surface / 70)
  zField: [1.3, 2.1], zMain: 2.6,
};
const CST_FIGS = [
  { pts: [[0.2, 0.24], [0.235, 0.1], [0.27, 0.26], [0.305, 0.12], [0.34, 0.27]], e: [[0, 1], [1, 2], [2, 3], [3, 4]], tw: [1, 3] },
  { pts: [[0.4, 0.62], [0.47, 0.6], [0.475, 0.82], [0.405, 0.86], [0.53, 0.52], [0.585, 0.47], [0.64, 0.36]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 5], [5, 6]], tw: [6] },
  { pts: [[0.7, 0.14], [0.785, 0.12], [0.722, 0.46], [0.745, 0.43], [0.768, 0.4], [0.69, 0.82], [0.8, 0.78]], e: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]], tw: [0, 6] },
  { pts: [[0.915, 0.1], [0.895, 0.4], [0.875, 0.7], [0.83, 0.32], [0.96, 0.46]], e: [[0, 1], [1, 2], [3, 1], [1, 4]], tw: [0] },
  { pts: [[0.55, 0.1], [0.565, 0.24], [0.6, 0.2], [0.585, 0.33]], e: [[0, 1], [0, 2], [1, 3], [2, 3]], tw: [0] },
];
/** Mélange de deux couleurs hex (k = part de c) ; teinte inconnue : c. */
const hexMix = (h, c, k) => (/^#[0-9a-f]{6}$/i.test(h) ? mix(h, c, k) : c);
const skySpark = (s) => `M0 ${r1(-s)}Q${r1(s * 0.14)} ${r1(-s * 0.14)} ${r1(s)} 0Q${r1(s * 0.14)} ${r1(s * 0.14)} 0 ${r1(s)}Q${r1(-s * 0.14)} ${r1(s * 0.14)} ${r1(-s)} 0Q${r1(-s * 0.14)} ${r1(-s * 0.14)} 0 ${r1(-s)}Z`;
/** Une étoile de la famille : halo, rayons fins, cœur blanc ; halo doré pour les étoiles principales des figures. */
const nightStar = (x, y, z, col, gold = false) =>
  `<g transform="translate(${r1(x)} ${r1(y)})">${gold ? `<circle r="${r1(z * 1.25)}" fill="${SKY.gold}" fill-opacity=".3"/>` : ''}<circle r="${r1(z * 0.75)}" fill="${col}" fill-opacity=".22"/><path d="${skySpark(z)}" fill="${col}"/><circle r="${r1(z * 0.22)}" fill="#fff"/></g>`;
const twinkle = (live, delay, star) => `<g class="plate-sky-tw ${live ? 'plate-sky-live' : 'plate-sky-soft'}" style="animation-delay:${r1(delay)}s">${star}</g>`;
/**
 * Ciel de nuit (boîte W × H) au niveau lv (0 Ciel étoilé, 1 Constellations) : { base, tw }.
 * base : le ciel fixe ; tw : les étoiles qui scintillent (calque à part sur la bannière). mini : vignette fixe, plus
 * légère, les étoiles qui scintillent posées dans base, sans animation.
 */
export function nightSky(lv, a, b, W, H, { mini = false } = {}) {
  const id = `sk${++uid}`;
  const top = hexMix(a, SKY.top, SKY.topK);
  const bot = hexMix(a, SKY.bot, SKY.botK);
  const k = Math.min(W / 300, H / 80) || 1;
  const r = rng(7);
  // poussière : un point par grain (trait nul à bout rond, du diamètre du grain), regroupés par taille et par éclat
  // dans un seul tracé chacun ; même tirage et même dessin que des cercles, cinq fois moins de texte
  const grains = new Map();
  const n = Math.round(((W * H) / 70) * SKY.dust[lv] * (mini ? 0.3 : 1));
  for (let i = 0; i < n; i++) {
    const q = r();
    const [x, y] = [r1(r() * W), r1(r() * H)];
    const key = `${r1((0.18 + q * q * 0.45) * Math.max(0.8, k))}|${r1(0.22 + r() * 0.45)}`;
    grains.set(key, `${grains.get(key) ?? ''}M${x} ${y}h0`);
  }
  let dust = '';
  for (const [key, d] of grains) {
    const [rad, op] = key.split('|');
    dust += `<path d="${d}" stroke="#fff" stroke-opacity="${op}" stroke-width="${r1(rad * 2)}" stroke-linecap="round"/>`;
  }
  // les 14 étoiles du Ciel étoilé, les mêmes aux deux niveaux (graine à part)
  const rs = rng(31);
  let stars = '';
  let tw = '';
  for (let i = 0; i < 14; i++) {
    const [x, y, q, c] = [rs() * W, rs() * H, rs(), rs()];
    const z = (SKY.zField[0] + q * (SKY.zField[1] - SKY.zField[0])) * Math.max(0.9, k);
    const st = nightStar(x, y, z, SKY.stars[c < 0.3 ? 1 : 0]);
    if (i % 4 === 1 && !mini) tw += twinkle(lv > 0, -i * 1.1, st);
    else stars += st;
  }
  let lines = '';
  let milky = '';
  if (lv > 0) {
    milky = `<ellipse cx="${r1(W * 0.55)}" cy="${r1(H * 0.5)}" rx="${r1(W * 0.62)}" ry="${r1(H * 0.2)}" transform="rotate(-14 ${r1(W / 2)} ${r1(H / 2)})" fill="url(#${id}m)"/>
      <ellipse cx="${r1(W * 0.5)}" cy="${r1(H * 0.52)}" rx="${r1(W * 0.34)}" ry="${r1(H * 0.07)}" transform="rotate(-14 ${r1(W / 2)} ${r1(H / 2)})" fill="url(#${id}m)" opacity=".8"/>`;
    CST_FIGS.forEach((F, fi) => {
      const P = F.pts.map(([x, y]) => [x * W, y * H]);
      lines += F.e.map(([i, j]) => `M${r1(P[i][0])} ${r1(P[i][1])}L${r1(P[j][0])} ${r1(P[j][1])}`).join('');
      P.forEach(([x, y], pi) => {
        const main = pi === 0 || F.tw.includes(pi);
        const z = (main ? SKY.zMain : SKY.zField[1]) * Math.max(0.9, k * 1.1);
        const st = nightStar(x, y, z, SKY.stars[(fi + pi) % 5 === 2 ? 1 : 0], main);
        if (F.tw.includes(pi) && !mini) tw += twinkle(true, -(fi * 1.3 + pi * 0.7), st);
        else stars += st;
      });
    });
  }
  const base = `<defs><linearGradient id="${id}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>
      <radialGradient id="${id}m" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${hexMix(b, '#ffffff', 0.6)}" stop-opacity=".16"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient></defs>
    <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="url(#${id}n)"/>${milky}
    ${dust}${lines ? `<path d="${lines}" fill="none" stroke="${SKY.line}" stroke-opacity=".62" stroke-width="${r1(0.55 * Math.max(1, k))}" stroke-linecap="round"/>` : ''}${stars}`;
  return { base, tw };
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
    // une pierre dessinée une fois (defs), reprise à chaque nœud du treillis : même rendu, cinq fois moins de texte.
    // Les rangées paires et impaires (décalées d'une demi-maille) sont posées une fois chacune (defs, id en lettres :
    // js/core.js, plateKey), puis reprises à chaque hauteur : mêmes places (simples translations), six fois moins de nœuds.
    const kept = pts.filter(([x, y]) => !(x < -4 || y < -4 || x > W + 4 || y > H + 4));
    const ys = [...new Set(kept.map(([, y]) => y))];
    const odd = (y) => Math.round(y / (s / 2)) % 2 !== 0; // rangée décalée (gemPoints : j impair)
    const row = [false, true].map((o) => kept.filter(([, y]) => y === ys.find((yy) => odd(yy) === o)).map(([x]) => `<use href="#${id}p" x="${r1(x)}"/>`).join(''));
    gems = ys.map((y) => `<use href="#${id}r${odd(y) ? 'b' : 'a'}" y="${r1(y)}"/>`).join('');
    // le treillis, écrit une fois (defs) et tracé deux fois par <use> (métal, puis ombre décalée) : même rendu, moitié moins de texte
    return `<defs>${linear(`${id}m`, M, 0.3, 1)}<path id="${id}t" d="${lines}"/><g id="${id}ra">${row[0]}</g><g id="${id}rb">${row[1]}</g>
      <radialGradient id="${id}j" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${mix(stone, '#ffffff', 0.55)}"/><stop offset=".5" stop-color="${stone}"/><stop offset="1" stop-color="${mix(stone, '#000000', 0.6)}"/></radialGradient>
      <g id="${id}p"><circle r="4.4" fill="url(#${id}m)" stroke="#2a1208" stroke-width=".5"/>
        <path d="M-2.9 -1.2L-1.2 -2.9H1.2L2.9 -1.2V1.2L1.2 2.9H-1.2L-2.9 1.2Z" fill="url(#${id}j)" stroke="#000" stroke-opacity=".35" stroke-width=".35"/>
        <path d="M-1.2 -1.2H1.2V1.2H-1.2Z" fill="#fff" fill-opacity=".22"/><path d="M-1.2 -2.9L-.4 -1.2M1.2 -2.9L.4 -1.2M-2.9 -1.2L-1.2 -.4" stroke="#fff" stroke-opacity=".45" stroke-width=".3"/></g></defs>
      <rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="${ground}"/>
      <use href="#${id}t" stroke="url(#${id}m)" stroke-width="1.5" fill="none"/><use href="#${id}t" stroke="#000" stroke-opacity=".3" stroke-width=".4" fill="none" transform="translate(0 .7)"/>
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

  /** Ciels de nuit (écu, vignettes) : le ciel fixe, étoiles posées sans animation ; la bannière appelle nightSky. */
  etoiles(a, b, W, H, id, mode) {
    return nightSky(SKY_LV.etoiles, a, b, W, H, { mini: mode !== 'layered' }).base;
  },
  constellations(a, b, W, H, id, mode) {
    return nightSky(SKY_LV.constellations, a, b, W, H, { mini: mode !== 'layered' }).base;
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
  if (field === 'gemmes') return [{ html: box(W, H, gemGlintLayers(W, H)) }];
  if (field === 'marbre') {
    // le reflet court dans les filons d'or : chaque filon est un masque, une lueur glisse derrière
    // --sb : image figée du mouvement réduit, la lueur posée au quart, à la moitié et aux trois quarts de la largeur
    const veins = marbleVeins(W, H)
      .gold.map((v, i) => {
        const m = maskUrl(W, H, `<path d="${v.d}" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round"/>`);
        const t = r1(5 + i * 1.3);
        return `<span class="rf-vein" style="-webkit-mask-image:${m};mask-image:${m};--t:${t}s;--d:${r1(i * 1.7)}s;--sb:${-r1(t * (0.12 + 0.18 * i))}s"><i></i></span>`;
      })
      .join('');
    return [{ html: box(W, H, veins) }];
  }
  // ciels de nuit : leurs étoiles qui scintillent viennent de nightSky (js/ui/plate.js)
  return [];
}


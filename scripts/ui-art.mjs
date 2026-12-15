// Génère les formes peintes de l'interface (img/ui/*.svg) : boutons en bannière, arche, écu, sceau,
// phylactère, médaillon ; bords de vélin et de cuir pour les cadres en 9 parts (border-image / mask-box-image).
// Les bords sont tremblés à la main (hasard reproductible) : rien n'est tout à fait droit.
// Usage : node scripts/ui-art.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'img', 'ui');
mkdirSync(OUT, { recursive: true });

const INK = '#1c140e';
const C = {
  verm: ['#c04a2c', '#a9341f', '#7f2413'],
  azur: ['#3d64a6', '#2b4f8c', '#1d3766'],
  gold: ['#f3d98a', '#d2a947', '#9c7424'],
  vert: ['#4f8a6a', '#3a6e52', '#234836'],
  velin: ['#fbf4e2', '#f1e5c8', '#dccba3'],
  cire: ['#c2432c', '#9d2a19', '#5e150b'],
  ink: ['#4a4038', '#2e2620', '#16100b'],
};

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => +n.toFixed(2);

/** Polyligne -> points rééchantillonnés tous les `step`, poussés de ±amp perpendiculairement (trait tremblé). */
function wobble(pts, { step = 6, amp = 0.8, seed = 1, closed = true } = {}) {
  const r = rng(seed);
  const out = [];
  const n = pts.length;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const k = Math.max(1, Math.round(len / step));
    const nx = -(y2 - y1) / (len || 1);
    const ny = (x2 - x1) / (len || 1);
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const d = j === 0 ? 0 : (r() - 0.5) * 2 * amp;
      out.push([x1 + (x2 - x1) * t + nx * d, y1 + (y2 - y1) * t + ny * d]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** Courbe lisse (Catmull-Rom -> Bézier) passant par les points. */
function smooth(p, closed = true) {
  const n = p.length;
  const at = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

/** Points d'un arc (pour composer les formes). */
function arc(cx, cy, rx, ry, a0, a1, n = 8) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return out;
}
/** Courbe de Bézier quadratique échantillonnée. */
function quad(p0, c, p1, n = 8) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
  }
  return out;
}
const dedupe = (pts) => pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.01);

/** Contour réduit vers l'intérieur (pour le filet d'or) : homothétie qui laisse `d` unités de chaque côté. */
function insetPts(pts, W, H, d) {
  const sx = (W - 2 * d) / W;
  const sy = (H - 2 * d) / H;
  return pts.map(([x, y]) => [W / 2 + (x - W / 2) * sx, H / 2 + (y - H / 2) * sy]);
}

/** Bouton peint : aplat dégradé discret, filet clair intérieur, contour à l'encre tremblé. */
function paintedShape({ W, H, pts, color, line = 'rgba(255,240,200,.55)', inset = 5, seed = 1, extra = '', stretch = true, amp = 0.7 }) {
  const [hi, mid, lo] = C[color];
  const outer = smooth(wobble(dedupe(pts), { amp, seed, step: 7 }));
  const inner = smooth(wobble(insetPts(dedupe(pts), W, H, inset), { amp: amp * 0.8, seed: seed + 50, step: 7 }));
  const nss = stretch ? ' vector-effect="non-scaling-stroke"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${W + 4} ${H + 4}"${stretch ? ' preserveAspectRatio="none"' : ''}>
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
<filter id="p" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035 .06" numOctaves="3" seed="${seed}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.9 .5"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
<path d="${outer}" fill="url(#g)"/>
<path d="${outer}" fill="#000" opacity="${color === 'velin' || color === 'gold' ? 0.12 : 0.22}" filter="url(#p)"/>
${extra}
<path d="${inner}" fill="none" stroke="${line}" stroke-width="1.3"${nss}/>
<path d="${outer}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"${nss}/>
</svg>`;
}

const shapes = {};

/* Plaque : coins rentrés en quart de cercle (cartouche) */
function plaquePts(W, H, r = 7) {
  return [
    ...arc(0, 0, r, r, Math.PI / 2, 0, 4).map(([x, y]) => [x, y]).reverse().reverse(),
    ...arc(W, 0, r, r, Math.PI, Math.PI / 2, 4),
    ...arc(W, H, r, r, (3 * Math.PI) / 2, Math.PI, 4),
    ...arc(0, H, r, r, 0, -Math.PI / 2, 4),
  ];
}
// coins rentrés : on parcourt dans le sens horaire
function cartouche(W, H, r) {
  return [
    ...arc(0, 0, r, r, Math.PI / 2, 0, 5),
    ...arc(W, 0, r, r, Math.PI, Math.PI / 2, 5),
    ...arc(W, H, r, r, (3 * Math.PI) / 2, Math.PI, 5),
    ...arc(0, H, r, r, 0, -Math.PI / 2, 5),
  ];
}
void plaquePts;

/* Bannière à queue d'aronde (encaisser) : le tissu ondule un peu */
function bannerPts(W, H, notch = 22) {
  return [
    [0, 4],
    ...quad([0, 4], [W * 0.3, -3], [W * 0.55, 3], 6).slice(1),
    ...quad([W * 0.55, 3], [W * 0.8, 8], [W, 0], 6).slice(1),
    [W - notch, H / 2],
    [W, H],
    ...quad([W, H], [W * 0.8, H + 4], [W * 0.55, H - 3], 6).slice(1),
    ...quad([W * 0.55, H - 3], [W * 0.3, H - 9], [0, H - 3], 6).slice(1),
    ...quad([0, H - 3], [6, H / 2], [0, 4], 4).slice(1, -1),
  ];
}

/* Porte en arc brisé (relancer) */
function archPts(W, H, spring = 0.42) {
  const s = H * spring;
  return [
    [0, H],
    [0, s],
    ...quad([0, s], [W * 0.04, s * 0.1], [W / 2, 0], 8).slice(1),
    ...quad([W / 2, 0], [W * 0.96, s * 0.1], [W, s], 8).slice(1),
    [W, H],
  ];
}

/* Écu (rien ne marque) */
function shieldPts(W, H) {
  return [
    [0, 2],
    ...quad([0, 2], [W / 2, 8], [W, 2], 6).slice(1),
    [W, H * 0.42],
    ...quad([W, H * 0.42], [W * 0.98, H * 0.86], [W / 2, H], 8).slice(1),
    ...quad([W / 2, H], [W * 0.02, H * 0.86], [0, H * 0.42], 8).slice(1),
  ];
}

/* Phylactère (grand bouton) : bande aux extrémités fendues, rabats repliés dessous */
function phylactere(W, H, color, seed) {
  const n = 18;
  const band = [
    [n, 6],
    ...quad([n, 6], [W * 0.5, -4], [W - n, 6], 10).slice(1),
    [W - n * 0.15, H * 0.12],
    [W - n * 0.75, H * 0.52],
    [W - n * 0.1, H * 0.94],
    [W - n, H - 6],
    ...quad([W - n, H - 6], [W * 0.5, H + 4], [n, H - 6], 10).slice(1),
    [n * 0.1, H * 0.94],
    [n * 0.75, H * 0.52],
    [n * 0.15, H * 0.12],
  ];
  return paintedShape({ W, H, pts: band, color, seed, inset: 5 });
}

/* Sceau de cire (annuler) : disque aux bords coulés */
function seal(color, seed) {
  const r = rng(seed);
  const pts = [];
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rr = 44 + (r() - 0.5) * 5 + (i % 5 === 0 ? 2.5 : 0);
    pts.push([50 + rr * Math.cos(a), 50 + rr * Math.sin(a)]);
  }
  const [hi, mid, lo] = C[color];
  const ring = arc(50, 50, 33, 33, 0, Math.PI * 2, 24).slice(0, -1);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><radialGradient id="g" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${hi}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient>
<radialGradient id="h" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>
<path d="${smooth(pts)}" fill="url(#g)" stroke="${INK}" stroke-width="2"/>
<path d="${smooth(wobble(ring, { amp: 0.6, seed: seed + 3, step: 5 }))}" fill="url(#h)" stroke="${lo}" stroke-width="2.4"/>
<path d="${smooth(wobble(ring, { amp: 0.6, seed: seed + 3, step: 5 }))}" fill="none" stroke="${hi}" stroke-width="1" opacity=".7" transform="translate(-.8,-.9)"/>
</svg>`;
}

/* Médaillon (petits boutons ronds de la barre du haut) */
function roundel(color, seed) {
  const [hi, mid, lo] = C[color];
  const outer = smooth(wobble(arc(50, 50, 46, 46, 0, Math.PI * 2, 28).slice(0, -1), { amp: 0.7, seed, step: 6 }));
  const inner = smooth(wobble(arc(50, 50, 39, 39, 0, Math.PI * 2, 24).slice(0, -1), { amp: 0.5, seed: seed + 1, step: 6 }));
  const g = C.gold;
  const dots = Array.from({ length: 16 }, (_, k) => {
    const a = (k / 16) * Math.PI * 2;
    return `<circle cx="${f(50 + 42.6 * Math.cos(a))}" cy="${f(50 + 42.6 * Math.sin(a))}" r="1.25" fill="${INK}" opacity=".55"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset=".55" stop-color="${g[1]}"/><stop offset="1" stop-color="${g[2]}"/></linearGradient>
<radialGradient id="c" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="${hi}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient></defs>
<path d="${outer}" fill="url(#o)" stroke="${INK}" stroke-width="2.2"/>${dots}
<path d="${inner}" fill="url(#c)" stroke="${INK}" stroke-width="1.8"/>
</svg>`;
}

/* ---------- Cadres en 9 parts : vélin (cartes) et cuir (plateau) ----------
   Image de 120 × 120, tranches de 30 : la partie centrale des bords (30 → 90) se répète (« round »),
   donc le tremblé y est périodique (période 60) et nul aux raccords. */
function frameEdge(seed, { amp = 2.2, r = 10, inset = 4 } = {}) {
  const R = rng(seed);
  const ph = Array.from({ length: 8 }, () => R() * Math.PI * 2);
  const S = 120;
  // décalage vers l'intérieur selon la position le long du bord (périodique de 60)
  const off = (t, side) => {
    const a = ((t - 30) / 60) * Math.PI * 2;
    const w = Math.sin(a * 1 + ph[side]) * 0.5 + Math.sin(a * 3 + ph[side + 4]) * 0.35 + Math.sin(a * 5 + ph[side] * 2) * 0.15;
    // nul aux bornes des tranches (30 et 90) pour des raccords sans marche
    const env = t <= 30 || t >= 90 ? 0 : Math.sin(((t - 30) / 60) * Math.PI);
    return inset + amp * w * env;
  };
  const pts = [];
  const step = 3;
  // haut : gauche -> droite
  for (let t = r; t <= S - r; t += step) pts.push([t, off(t, 0)]);
  pts.push(...arc(S - r, r, r - inset, r - inset, -Math.PI / 2, 0, 5).slice(1, -1));
  for (let t = r; t <= S - r; t += step) pts.push([S - off(t, 1), t]);
  pts.push(...arc(S - r, S - r, r - inset, r - inset, 0, Math.PI / 2, 5).slice(1, -1));
  for (let t = S - r; t >= r; t -= step) pts.push([t, S - off(t, 2)]);
  pts.push(...arc(r, S - r, r - inset, r - inset, Math.PI / 2, Math.PI, 5).slice(1, -1));
  for (let t = S - r; t >= r; t -= step) pts.push([off(t, 3), t]);
  pts.push(...arc(r, r, r - inset, r - inset, Math.PI, (3 * Math.PI) / 2, 5).slice(1, -1));
  // les coins : on laisse le tremblé, mais léger, pour qu'aucun coin ne soit identique
  return pts.map(([x, y]) => {
    const inMid = (v) => v > 30 && v < 90;
    if (inMid(x) || inMid(y)) return [x, y];
    return [x + (R() - 0.5) * 0.8, y + (R() - 0.5) * 0.8];
  });
}

function polyD(pts) {
  return 'M' + pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' L') + 'Z';
}

/** Masque de la page de vélin (bord irrégulier). */
function velinMask(seed) {
  const p = frameEdge(seed, { amp: 2.4, r: 9, inset: 3 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="${polyD(p)}" fill="#000"/></svg>`;
}
/** Bord de la page : filet d'encre sur le bord et brunissure vers l'intérieur (dessiné par-dessus le vélin). */
function velinEdge(seed) {
  const p = frameEdge(seed, { amp: 2.4, r: 9, inset: 3 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<defs><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
<clipPath id="c"><path d="${polyD(p)}"/></clipPath></defs>
<g clip-path="url(#c)"><path d="${polyD(p)}" fill="none" stroke="#7a5426" stroke-width="9" opacity=".5" filter="url(#b)"/></g>
<path d="${polyD(p)}" fill="none" stroke="#3a2614" stroke-width="1.6" opacity=".85"/>
</svg>`;
}

/** Plateau de cuir : bord irrégulier, filets dorés au fer, couture. */
function cuirMask(seed) {
  const p = frameEdge(seed, { amp: 1.6, r: 16, inset: 3 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="${polyD(p)}" fill="#000"/></svg>`;
}
function cuirEdge(seed) {
  const p = frameEdge(seed, { amp: 1.6, r: 16, inset: 3 });
  const p2 = frameEdge(seed + 1, { amp: 0.5, r: 18, inset: 12 });
  const p3 = frameEdge(seed + 2, { amp: 0.4, r: 20, inset: 16 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<defs><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4"/></filter>
<clipPath id="c"><path d="${polyD(p)}"/></clipPath></defs>
<g clip-path="url(#c)"><path d="${polyD(p)}" fill="none" stroke="#0e0603" stroke-width="16" opacity=".75" filter="url(#b)"/></g>
<path d="${polyD(p2)}" fill="none" stroke="#e9c77a" stroke-width="1.5" stroke-dasharray="4.2 3" opacity=".8"/>
<path d="${polyD(p3)}" fill="none" stroke="#c9a24a" stroke-width="1" opacity=".55"/>
<path d="${polyD(p3)}" fill="none" stroke="#1a0b04" stroke-width="1" opacity=".5" transform="translate(.6,.7)"/>
<path d="${polyD(p)}" fill="none" stroke="#120703" stroke-width="2.2"/>
</svg>`;
}

/* Bandeau à treillis d'or semé de fleurettes (d'après les bordures des livres d'heures). Motif répété en x. */
function lattice() {
  const W = 32, H = 16;
  const flower = (x, y, c) =>
    `<g transform="translate(${x},${y})"><circle r="1.6" cx="0" cy="-2" fill="${c}"/><circle r="1.6" cx="2" cy="0" fill="${c}"/><circle r="1.6" cx="0" cy="2" fill="${c}"/><circle r="1.6" cx="-2" cy="0" fill="${c}"/><circle r="1.1" fill="#f3d98a"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="#2b4f8c"/>
<path d="M0,0 L16,16 L32,0 Z" fill="#a9341f"/>
${flower(16, 4.5, '#f4ead3')}${flower(0, 11.5, '#f4ead3')}${flower(32, 11.5, '#f4ead3')}
<path d="M-1,-1 L17,17 M15,17 L33,-1" stroke="#1c140e" stroke-width="2.6"/>
<path d="M-1,-1 L17,17 M15,17 L33,-1" stroke="#e0b95a" stroke-width="1.5"/>
<circle cx="16" cy="16" r="1.4" fill="#f3d98a" stroke="#1c140e" stroke-width=".5"/><circle cx="0" cy="0" r="1.4" fill="#f3d98a" stroke="#1c140e" stroke-width=".5"/><circle cx="32" cy="0" r="1.4" fill="#f3d98a" stroke="#1c140e" stroke-width=".5"/>
<rect y="0" width="${W}" height="1.2" fill="#1c140e"/><rect y="${H - 1.2}" width="${W}" height="1.2" fill="#1c140e"/>
</svg>`;
}

/* Rinceaux : tige bleue ondulante, feuilles vertes, pastilles d'or (motif répété en x) */
function rinceaux() {
  const W = 60, H = 18;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<path d="M0,9 C10,0 20,0 30,9 C40,18 50,18 60,9" fill="none" stroke="#1c140e" stroke-width="3"/>
<path d="M0,9 C10,0 20,0 30,9 C40,18 50,18 60,9" fill="none" stroke="#2b4f8c" stroke-width="1.8"/>
<path d="M15,3.6 q4,-4 9,-2 q-4,4 -9,2Z M45,14.4 q4,4 9,2 q-4,-4 -9,-2Z" fill="#3a6e52" stroke="#1c140e" stroke-width=".6"/>
<circle cx="15" cy="12" r="2.1" fill="#d2a947" stroke="#1c140e" stroke-width=".6"/><circle cx="45" cy="6" r="2.1" fill="#d2a947" stroke="#1c140e" stroke-width=".6"/>
<circle cx="30" cy="9" r="1.2" fill="#a9341f"/><circle cx="0" cy="9" r="1.2" fill="#a9341f"/><circle cx="60" cy="9" r="1.2" fill="#a9341f"/>
</svg>`;
}

/* Trait de plume sous les noms (champ de saisie) */
function underline(seed) {
  const pts = wobble([[2, 5], [198, 4]], { amp: 0.9, seed, step: 14, closed: false });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 10" preserveAspectRatio="none">
<path d="${smooth(pts, false)}" fill="none" stroke="#1c140e" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}

/* ---------- Écriture ---------- */
const W = 200, H = 80;
shapes['btn-gold'] = paintedShape({ W, H, pts: bannerPts(W, H), color: 'gold', line: 'rgba(255,250,225,.75)', seed: 11 });
shapes['btn-azur'] = paintedShape({ W: 160, H: 100, pts: archPts(160, 100, 0.5), color: 'azur', seed: 12, inset: 6 });
shapes['btn-verm'] = paintedShape({ W: 160, H: 100, pts: shieldPts(160, 100), color: 'verm', seed: 13, inset: 6 });
shapes['btn-vert'] = paintedShape({ W, H, pts: cartouche(W, H, 9), color: 'vert', seed: 14 });
shapes['btn-ink'] = paintedShape({ W, H, pts: cartouche(W, H, 9), color: 'ink', seed: 15, line: 'rgba(230,200,140,.5)' });
shapes['plaque-gold'] = paintedShape({ W, H, pts: cartouche(W, H, 9), color: 'gold', line: 'rgba(255,250,225,.75)', seed: 16 });
shapes['plaque-verm'] = paintedShape({ W, H, pts: cartouche(W, H, 9), color: 'verm', line: 'rgba(243,217,138,.85)', seed: 17 });
shapes['plaque-azur'] = paintedShape({ W, H, pts: cartouche(W, H, 9), color: 'azur', line: 'rgba(243,217,138,.85)', seed: 18 });
shapes['plaque-velin'] = paintedShape({ W, H, pts: cartouche(W, H, 9), color: 'velin', line: 'rgba(169,52,31,.45)', seed: 19 });
shapes['banner-verm'] = paintedShape({ W, H, pts: bannerPts(W, H, 16), color: 'verm', line: 'rgba(243,217,138,.85)', seed: 20 });
shapes['banner-gold'] = paintedShape({ W, H, pts: bannerPts(W, H, 16), color: 'gold', line: 'rgba(255,250,225,.75)', seed: 21 });
shapes['shield-velin'] = paintedShape({ W: 160, H: 100, pts: shieldPts(160, 100), color: 'velin', line: 'rgba(169,52,31,.7)', seed: 22, inset: 6 });
shapes['phyl-gold'] = phylactere(300, 80, 'gold', 23);
shapes['phyl-verm'] = phylactere(300, 80, 'verm', 24);
shapes['phyl-ink'] = phylactere(300, 80, 'ink', 32);
shapes['phyl-azur'] = phylactere(300, 80, 'azur', 33);
shapes['seal'] = seal('cire', 25);
shapes['roundel'] = roundel('verm', 26);
shapes['roundel-azur'] = roundel('azur', 27);
shapes['roundel-velin'] = roundel('velin', 31);
shapes['velin-mask'] = velinMask(28);
shapes['velin-edge'] = velinEdge(28);
shapes['cuir-mask'] = cuirMask(29);
shapes['cuir-edge'] = cuirEdge(29);
shapes['lattice'] = lattice();
shapes['rinceaux'] = rinceaux();
shapes['underline'] = underline(30);

for (const [name, svg] of Object.entries(shapes)) writeFileSync(join(OUT, `${name}.svg`), svg.replace(/\n\s*/g, '\n'));
console.log(Object.keys(shapes).length, 'formes écrites dans img/ui');

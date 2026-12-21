// Labo « Fonds » : le constat (les 24 fonds du jeu, rangés par rang) et la refonte proposée, rang par rang.
// Le fond (PARTS.field) se peint dans l'écu (boîte 100 × 120) et sur la plaque de la bannière (300 × 80, ou 300 × 52
// en version fine). Les fonds proposés sont dessinés ici par des fonctions draw(a, b, ctx) qui rendent du SVG pour une
// boîte W × H (même contrat que richField dans js/ui/fields.js), plus, aux rangs Glorieux et Légendaire, des calques
// animés en CSS (transform, opacity) posés au-dessus du fond fixe, comme richLayers.
// Lisibilité du nom : la couleur du texte et un voile derrière le nom sont choisis d'après les couleurs dominantes du
// fond (decide), et le contraste est calculé, sans capture.
import { plateHtml } from '../../js/ui/plate.js';
import { armsSvg, TINCTURES } from '../../js/ui/arms.js';
import { richField } from '../../js/ui/fields.js';
import { LYS } from '../../js/ui/art.js';
import { PARTS, RULE } from '../../js/unlocks.js';

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

const INK = '#3b1a12';
const TXT_LIGHT = '#fdf6ea';
let uid = 0;
const nid = () => `lf-g${++uid}`;
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
/** Mélange de deux couleurs hex (k = part de c). */
const mix = (h, c, k) => {
  const A = rgb(h);
  const B = rgb(c);
  return hex(A.map((v, i) => v * (1 - k) + B[i] * k));
};
/** Luminance relative et contraste (WCAG 2). */
const relLum = (h) => {
  const [r, g, b] = rgb(h).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Clarté perçue (même formule que js/ui/fields.js : lum). */
const lumP = (h) => {
  const [r, g, b] = rgb(h);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const contrast = (x, y) => {
  const a = relLum(x);
  const b = relLum(y);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};
/** Petit hasard reproductible (même dessin à chaque rendu). */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const METAL = {
  or: ['#fff3c0', '#f0cc6a', '#c9952e', '#e8bd55', '#9a6a18'],
  argent: ['#ffffff', '#e4e6ea', '#aeb2ba', '#d6d8de', '#7d818a'],
};
const ARG = TINCTURES.argent;
const OR = TINCTURES.or;
const metalOf = (a, b) => (b === ARG || (b !== OR && a === ARG) ? METAL.argent : METAL.or);
const stops = (cs) => cs.map((c, i) => `<stop offset="${r2(i / (cs.length - 1))}" stop-color="${c}"/>`).join('');
const lin = (id, cs, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(cs)}</linearGradient>`;
const linU = (id, cs, x1, y1, x2, y2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}">${stops(cs)}</linearGradient>`;
const full = (W, H, fill, extra = '') => `<rect x="-2" y="-2" width="${W + 4}" height="${H + 4}" fill="${fill}"${extra}/>`;
/** Étoile à quatre branches (centre 0 0). */
const ray = (s, w = 0.16) =>
  `M0 ${r1(-s)}Q${r2(s * w)} ${r2(-s * w)} ${r1(s)} 0Q${r2(s * w)} ${r2(s * w)} 0 ${r1(s)}Q${r2(-s * w)} ${r2(s * w)} ${r1(-s)} 0Q${r2(-s * w)} ${r2(-s * w)} 0 ${r1(-s)}Z`;
/** Image SVG en ligne pour un masque CSS (aucune apostrophe dans le SVG). */
const maskUrl = (W, H, body) => `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${body}</svg>`)}')`;
/** Calque animé de la plaque : un <svg> entier qui ne bouge qu'en transform ou en opacité. */
const layer = (W, H, cls, body, style = '') =>
  `<svg class="plate-rich lf-layer ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"${style ? ` style="${style}"` : ''} aria-hidden="true">${body}</svg>`;
/** Reflet : une bande de lumière fixe dans son calque ; c'est le calque entier qui traverse le fond. */
const sheenLayer = (W, H, op, cls = 'lf-sheen', t = 8) => {
  const id = nid();
  return layer(W, H, `lf-anim ${cls}`, `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="${op}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect x="-2" y="-2" width="${r1(W * 0.34)}" height="${H + 4}" fill="url(#${id})"/>`, `--t:${t}s`);
};

/* ------------------------------------------------------------------ */
/* Rangs                                                               */
/* ------------------------------------------------------------------ */

const TIERS = [
  null,
  { n: 'Ordinaire', num: 'I', budget: 'Partitions héraldiques nettes, à plat, libres.' },
  { n: 'Ouvragé', num: 'II', budget: 'Motifs plus travaillés, encore plats et immobiles.' },
  { n: 'Précieux', num: 'III', budget: 'Une vraie matière (soie, marbre, mosaïque, tapisserie, ciel), immobile.' },
  { n: 'Glorieux', num: 'IV', budget: 'Matière d’orfèvre, avec une animation discrète : reflet, battement.' },
  { n: 'Légendaire', num: 'V', budget: 'Matière vivante, qui bouge en continu et se reconnaît de loin.' },
];
/** Rang d'un palier (difficulté réelle, échelle commune du brief). */
const RULE_TIER = {
  tr350: 2, tr400: 3, tr450: 3, tr500: 3, tr600: 4, tr700: 4, tr800: 4, tr1000: 5,
  g5: 2, g10: 2, g25: 3, g50: 4, g100: 5, w1: 2, w10: 3, w25: 4, w50: 5,
  b1: 2, b10: 3, b25: 4, b3: 3,
  'c-fight': 3, 'c-boss': 4, 'c-act': 4, 'c-won': 5, 'c-heroic': 5,
  'x-turn1000': 3, 'x-turn1500': 4, 'x-turn3000': 5, 'x-hot': 3, 'x-clean': 3, 'x-streak3': 4, 'x-table5': 3,
  'x-crush': 4, 'x-powers5': 3, 'x-tdb5': 2, 'x-fion5': 2,
};
const tierOfNeed = (need) => (need ? RULE_TIER[need] ?? 3 : 1);
const NOW = Object.fromEntries(PARTS.field.map((f) => [f.id, f]));
const seal = (t) => `<span class="lf-seal lf-r${t}" title="${TIERS[t].n}" aria-hidden="true">${TIERS[t].num}</span>`;
const needLabel = (need) => (need ? RULE[need]?.label ?? need : 'Libre');

/* ------------------------------------------------------------------ */
/* Fonds proposés : dessins                                            */
/* ------------------------------------------------------------------ */

/** Semé de lys : petits lys en quinconce, couleur 2 en sourdine sur la plaque. */
function drawSeme(a, b, { W, H, plate }) {
  const id = nid();
  const m = plate ? mix(a, b, 0.42) : b;
  const s = plate ? r1(H / 3.1) : 20;
  const z = s * 0.46;
  const k = r2(z / 100);
  const lis = (x, y) => `<path d="${LYS}" transform="translate(${r1(x - z / 2)} ${r1(y - z / 2)}) scale(${k})" fill="${m}"/>`;
  return `<defs><pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse">${lis(s / 4, s / 4)}${lis(s * 0.75, s * 0.75)}</pattern></defs>${full(W, H, a)}${full(W, H, `url(#${id})`)}`;
}

/** Gloire : rayons de métal qui partent du buste (ou du cœur de l'écu) et s'effacent avant le nom. */
function drawGloire(a, b, { W, H, plate }) {
  const M = metalOf(a, b);
  const g = nid();
  const k = nid();
  const h = nid();
  const cx = plate ? W * 0.27 : 50;
  const cy = plate ? H * 0.6 : 54;
  const n = plate ? 36 : 24;
  const R = Math.max(W, H) * 2;
  let d = '';
  for (let i = 0; i < n; i += 2) {
    const a0 = (i * 2 * Math.PI) / n;
    const a1 = ((i + 1) * 2 * Math.PI) / n;
    d += `M${r1(cx)} ${r1(cy)}L${r1(cx + R * Math.cos(a0))} ${r1(cy + R * Math.sin(a0))}L${r1(cx + R * Math.cos(a1))} ${r1(cy + R * Math.sin(a1))}Z`;
  }
  const rr = plate ? W * 0.3 : 80;
  return `<defs>${linU(g, M, cx - rr, cy - rr, cx + rr * 0.6, cy + rr)}
    <radialGradient id="${k}" gradientUnits="userSpaceOnUse" cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rr)}"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#fff" stop-opacity=".85"/><stop offset=".75" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/></radialGradient>
    <mask id="${k}m" maskUnits="userSpaceOnUse" x="-2" y="-2" width="${W + 4}" height="${H + 4}">${full(W, H, `url(#${k})`)}</mask>
    <radialGradient id="${h}"><stop offset="0" stop-color="${M[0]}" stop-opacity=".6"/><stop offset="1" stop-color="${M[0]}" stop-opacity="0"/></radialGradient></defs>
    ${full(W, H, a)}<g mask="url(#${k}m)"><path d="${d}" fill="url(#${g})"/><path d="${d}" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width=".4"/></g>
    <circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rr * 0.5)}" fill="url(#${h})"/>`;
}

/** Mosaïque : tesselles d'émail 1, une vague de couleur 2 bordée de clair, joints sombres. */
function drawMosaique(a, b, { W, H, plate }) {
  const r = rng(17);
  const s = plate ? (H < 60 ? 5 : 6.2) : 6;
  const grout = mix(a, '#1a0b06', 0.55);
  const k = plate ? 2 : 1.25;
  const amp = H * (plate ? 0.2 : 0.16);
  const half = plate ? H * 0.12 : 9;
  const edge = plate ? H * 0.17 : 12;
  const g = nid();
  let t = '';
  for (let j = 0; j * s < H + s; j++)
    for (let i = -1; i * s < W + s; i++) {
      const x = i * s + (j % 2 ? s / 2 : 0) - 1;
      const y = j * s - 1;
      const cx = x + s / 2;
      const cy = y + s / 2;
      const y0 = H * 0.5 + Math.sin((cx / W) * Math.PI * 2 * k + 0.6) * amp;
      const dd = Math.abs(cy - y0);
      let c = dd < half ? b : dd < edge ? mix(b, '#ffffff', 0.32) : a;
      const v = r();
      c = mix(c, v > 0.5 ? '#ffffff' : '#000000', r() * 0.1);
      t += `<rect x="${r1(x + 0.45)}" y="${r1(y + 0.45)}" width="${r1(s - 0.9)}" height="${r1(s - 0.9)}" rx=".5" fill="${c}"/>`;
    }
  return `<defs>${lin(g, ['#ffffff', '#000000'])}</defs>${full(W, H, grout)}${t}${full(W, H, `url(#${g})`, ' opacity=".08"')}`;
}

/** Tapisserie mille-fleurs : fond sombre tissé, brins de feuillage et petites fleurs aux couleurs des armoiries. */
function drawMillefleurs(a, b, { W, H, plate }) {
  const r = rng(41);
  const ground = mix(a, '#0b0a06', 0.6);
  const leaf = mix(ground, '#8aa860', 0.42);
  const leaf2 = mix(ground, '#6f8f4a', 0.3);
  const flowers = [b, mix(b, '#ffffff', 0.45), mix(a, '#ffffff', 0.42), mix(b, a, 0.35)];
  const cell = plate ? (H < 60 ? 9 : 12) : 12;
  const wf = nid();
  const wp = nid();
  const L = 'M0 0C1 -1.1 3 -1.1 4 0C3 1.1 1 1.1 0 0Z';
  let out = '';
  for (let j = -1; j * cell < H + cell; j++)
    for (let i = -1; i * cell < W + cell; i++) {
      const x = r1(i * cell + r() * cell * 0.8);
      const y = r1(j * cell + r() * cell * 0.8);
      const z = r2(cell * (0.22 + r() * 0.12));
      const rot = Math.round(r() * 360);
      out += `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${z})"><path d="M0 0V3" stroke="${leaf2}" stroke-width=".35"/><path d="${L}" fill="${leaf}" transform="translate(0 1) rotate(-40)"/><path d="${L}" fill="${leaf2}" transform="translate(0 2) rotate(-140)"/><path d="${L}" fill="${leaf}" transform="translate(0 3) rotate(60)"/></g>`;
      if (r() < 0.62) {
        const fx = r1(x + (r() - 0.5) * cell * 0.5);
        const fy = r1(y + (r() - 0.5) * cell * 0.5);
        const fz = r2(cell * (0.12 + r() * 0.08));
        const col = flowers[Math.floor(r() * flowers.length)];
        let petals = '';
        for (let p = 0; p < 5; p++) {
          const an = (p * 2 * Math.PI) / 5;
          petals += `<circle cx="${r2(Math.cos(an) * 1.1)}" cy="${r2(Math.sin(an) * 1.1)}" r=".85"/>`;
        }
        out += `<g transform="translate(${fx} ${fy}) scale(${fz})"><g fill="${col}">${petals}</g><circle r=".6" fill="#e8c25a"/></g>`;
      }
    }
  return `<defs><pattern id="${wf}" width="2" height="1.6" patternUnits="userSpaceOnUse"><rect width="2" height=".55" fill="#000" fill-opacity=".16"/></pattern>
    <pattern id="${wp}" width="1.8" height="2" patternUnits="userSpaceOnUse"><rect width=".4" height="2" fill="#fff" fill-opacity=".04"/></pattern></defs>
    ${full(W, H, ground)}${out}${full(W, H, `url(#${wf})`)}${full(W, H, `url(#${wp})`)}`;
}

/** Ciel I, Nuit au croissant : nuit d'encre presque vide, un grand croissant pâle, des bancs de nuages. */
const NIGHT = (a) => [mix(a, '#0a1030', 0.74), mix(a, '#02030a', 0.88)];
function drawNuit(a, b, { W, H, plate }) {
  const [top, bot] = NIGHT(a);
  const r = rng(53);
  const g = nid();
  const m = nid();
  const mg = nid();
  const h = nid();
  const mi = nid();
  const R = plate ? H * 0.3 : 14;
  const mx = plate ? W * 0.885 : 70;
  const my = plate ? H * 0.4 : 30;
  let stars = '';
  const n = plate ? 22 : 10;
  for (let i = 0; i < n; i++) {
    const x = r() * W;
    const y = r() * H * 0.85;
    const z = 0.5 + r() ** 3 * 1.9;
    const o = r2(0.45 + r() * 0.5);
    if (Math.hypot(x - mx, y - my) < R * 2.1) continue;
    stars += `<path d="${ray(z, 0.18)}" transform="translate(${r1(x)} ${r1(y)})" fill="#f3ead0" fill-opacity="${o}"/>`;
  }
  const cloud = mix(top, '#000000', 0.38);
  const wisp = (x0, x1, y, th) => `<path d="M${r1(x0)} ${r1(y)}C${r1(x0 + (x1 - x0) * 0.3)} ${r1(y - th)} ${r1(x0 + (x1 - x0) * 0.7)} ${r1(y - th * 0.6)} ${r1(x1)} ${r1(y - th * 0.2)}C${r1(x0 + (x1 - x0) * 0.7)} ${r1(y + th * 0.5)} ${r1(x0 + (x1 - x0) * 0.3)} ${r1(y + th * 0.4)} ${r1(x0)} ${r1(y)}Z" fill="${cloud}" fill-opacity=".85"/>`;
  return `<defs>${lin(g, [top, bot])}${lin(mg, ['#fff6d6', '#e2c47c'], 0.6, 1)}
    <radialGradient id="${h}"><stop offset="0" stop-color="#f4e2a6" stop-opacity=".3"/><stop offset="1" stop-color="#f4e2a6" stop-opacity="0"/></radialGradient>
    ${lin(mi, ['#7d8ab0', '#7d8ab0'])}
    <mask id="${m}" maskUnits="userSpaceOnUse" x="-2" y="-2" width="${W + 4}" height="${H + 4}">${full(W, H, '#000')}<circle cx="${r1(mx)}" cy="${r1(my)}" r="${r1(R)}" fill="#fff"/><circle cx="${r1(mx + R * 0.42)}" cy="${r1(my - R * 0.22)}" r="${r1(R * 0.92)}" fill="#000"/></mask></defs>
    ${full(W, H, `url(#${g})`)}${stars}
    <circle cx="${r1(mx)}" cy="${r1(my)}" r="${r1(R * 2.8)}" fill="url(#${h})"/>
    <circle cx="${r1(mx)}" cy="${r1(my)}" r="${r1(R)}" fill="#f4e2a6" fill-opacity=".07"/>
    <circle cx="${r1(mx)}" cy="${r1(my)}" r="${r1(R)}" fill="url(#${mg})" mask="url(#${m})"/>
    ${wisp(mx - R * 3.2, W + 4, my + R * 0.55, R * 0.32)}${wisp(-4, plate ? W * 0.62 : 60, H * 0.8, plate ? H * 0.07 : 6)}
    <rect x="-2" y="${r1(H * 0.72)}" width="${W + 4}" height="${r1(H * 0.3)}" fill="url(#${mi})" opacity=".08"/>`;
}

/** Ciel II, Carte céleste : lapis, écliptique graduée, constellations nommées à l'or. */
const CONS = {
  Draco: { p: [[0, 10], [6, 4], [14, 6], [19, 0], [26, 3], [30, 11], [25, 16], [31, 22]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]], big: [3, 5] },
  Lyra: { p: [[0, 0], [6, 3], [4, 9], [10, 11], [11, 5]], e: [[0, 1], [1, 4], [4, 3], [3, 2], [2, 1]], big: [0] },
  Cygnus: { p: [[11, 0], [11, 8], [11, 16], [11, 25], [0, 11], [22, 6], [4, 15]], e: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5], [4, 6]], big: [0, 2] },
};
const SKY_BLUE = (a) => mix(a, '#0d1a48', 0.64);
function consPlace(W, H, plate) {
  if (plate)
    return [
      ['Draco', W * 0.02, H * 0.1],
      ['Lyra', W * 0.53, H * 0.07],
      ['Cygnus', W * 0.78, H * 0.22],
    ];
  return [
    ['Draco', 8, 14],
    ['Cygnus', 56, 58],
    ['Lyra', 18, 82],
  ];
}
function drawCarte(a, b, { W, H, plate, layered }) {
  const M = metalOf(a, b);
  const gold = M[1];
  const ground = SKY_BLUE(a);
  const deep = mix(ground, '#000000', 0.35);
  const s = plate ? H / 80 : 1.1;
  const v = nid();
  let grat = '';
  for (let k = 1; k <= 3; k++) grat += `<ellipse cx="${r1(W / 2)}" cy="${r1(H / 2)}" rx="${r1(k * W * 0.16)}" ry="${r1(H * 0.95)}"/>`;
  grat += `<path d="M-2 ${r1(H * 0.22)}H${W + 2}M-2 ${r1(H * 0.78)}H${W + 2}M${r1(W / 2)} -2V${H + 2}"/>`;
  const fy = (x) => H * 0.5 + Math.sin((x / W) * Math.PI * 2 * (plate ? 0.9 : 0.6) + 0.3) * H * (plate ? 0.28 : 0.2);
  const off = 2.4 * s;
  let c1 = '';
  let c2 = '';
  let ticks = '';
  const step = 3 * s;
  for (let x = -2, i = 0; x <= W + 2; x += step, i++) {
    const y = fy(x);
    c1 += `${i ? 'L' : 'M'}${r1(x)} ${r1(y - off)}`;
    c2 += `${i ? 'L' : 'M'}${r1(x)} ${r1(y + off)}`;
    if (i % 2 === 0) ticks += `M${r1(x)} ${r1(y - off)}V${r1(y - off + (i % 10 === 0 ? off * 2 : off * 0.8))}`;
  }
  const star6 = (z) => `M0 ${r2(-z)}L${r2(z * 0.25)} ${r2(-z * 0.25)}L${r2(z)} 0L${r2(z * 0.25)} ${r2(z * 0.25)}L0 ${r2(z)}L${r2(-z * 0.25)} ${r2(z * 0.25)}L${r2(-z)} 0L${r2(-z * 0.25)} ${r2(-z * 0.25)}Z`;
  let cons = '';
  const tw = ['', ''];
  for (const [name, ox, oy] of consPlace(W, H, plate)) {
    const C = CONS[name];
    const P = C.p.map(([x, y]) => [ox + x * s, oy + y * s]);
    cons += `<path d="${C.e.map(([i, j]) => `M${r1(P[i][0])} ${r1(P[i][1])}L${r1(P[j][0])} ${r1(P[j][1])}`).join('')}" fill="none" stroke="${gold}" stroke-opacity=".6" stroke-width="${r2(0.45 * s)}"/>`;
    P.forEach(([x, y], i) => {
      const big = C.big.includes(i);
      cons += `<path d="${star6((big ? 2.1 : 1.3) * s)}" transform="translate(${r1(x)} ${r1(y)})" fill="${gold}"/>`;
      if (big || i % 2 === 0) tw[i % 2] += `<path d="${star6((big ? 3.4 : 2.2) * s)}" transform="translate(${r1(x)} ${r1(y)})" fill="#fff8dc"/>`;
    });
    const lx = Math.min(...P.map((p) => p[0]));
    const ly = Math.max(...P.map((p) => p[1])) + 5.2 * s;
    cons += `<text x="${r1(lx)}" y="${r1(ly)}" font-family="'Alegreya SC', Georgia, serif" font-style="italic" font-size="${r1(4.6 * s)}" fill="${gold}" fill-opacity=".85" letter-spacing=".3">${name}</text>`;
  }
  const still = !layered ? `<g opacity=".55">${tw.join('')}</g>` : '';
  return `<defs><radialGradient id="${v}" cx=".45" cy=".4" r=".8"><stop offset="0" stop-color="${ground}"/><stop offset="1" stop-color="${deep}"/></radialGradient></defs>
    ${full(W, H, `url(#${v})`)}
    <g fill="none" stroke="${gold}" stroke-opacity=".16" stroke-width="${r2(0.35 * s)}">${grat}</g>
    <g fill="none" stroke="${gold}" stroke-opacity=".55" stroke-width="${r2(0.5 * s)}"><path d="${c1}"/><path d="${c2}"/><path d="${ticks}"/></g>
    ${cons}${still}`;
}
function layersCarte(a, b, W, H) {
  const s = H / 80;
  const star6 = (z) => `M0 ${r2(-z)}L${r2(z * 0.25)} ${r2(-z * 0.25)}L${r2(z)} 0L${r2(z * 0.25)} ${r2(z * 0.25)}L0 ${r2(z)}L${r2(-z * 0.25)} ${r2(z * 0.25)}L${r2(-z)} 0L${r2(-z * 0.25)} ${r2(z * 0.25)}Z`;
  const tw = ['', ''];
  for (const [name, ox, oy] of consPlace(W, H, true)) {
    const C = CONS[name];
    C.p.forEach(([x, y], i) => {
      const big = C.big.includes(i);
      if (big || i % 2 === 0) tw[i % 2] += `<path d="${star6((big ? 3.4 : 2.2) * s)}" transform="translate(${r1(ox + x * s)} ${r1(oy + y * s)})" fill="#fff8dc"/>`;
    });
  }
  return layer(W, H, 'lf-anim lf-twk', tw[0]) + layer(W, H, 'lf-anim lf-twk lf-twk-2', tw[1]);
}

/** Ciel III, Aurore boréale : rideaux de lumière (couleur 2) qui ondulent au-dessus d'une forêt de sapins. */
const AURORA = (a, b) => ({
  top: mix(a, '#020a14', 0.82),
  bot: mix(a, '#0a1a24', 0.72),
  c: [mix(b, '#a6f0c6', 0.55), mix(b, '#d9f6e4', 0.42), mix(b, '#e9b9d2', 0.5)],
});
function curtainPath(i, W, H) {
  const N = 26;
  const top = [];
  const bot = [];
  for (let k = 0; k <= N; k++) {
    const x = -4 + ((W + 8) * k) / N;
    const by = H * (0.64 - i * 0.07) + Math.sin((x / W) * Math.PI * 2 * (1.1 + i * 0.4) + i) * H * 0.08;
    const ty = by - H * (0.42 + 0.12 * Math.sin((x / W) * Math.PI * 2 * (2.1 + i * 0.3) + i * 2));
    top.push(`${r1(x)} ${r1(ty)}`);
    bot.push(`${r1(x)} ${r1(by)}`);
  }
  return { area: `M${top.join('L')}L${bot.reverse().join('L')}Z`, edge: `M${bot.reverse().join('L')}` };
}
function curtainSvg(i, color, W, H) {
  const g = nid();
  const { area, edge } = curtainPath(i, W, H);
  return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset=".55" stop-color="${color}" stop-opacity=".32"/><stop offset=".9" stop-color="${color}" stop-opacity=".82"/><stop offset="1" stop-color="${color}" stop-opacity=".5"/></linearGradient></defs>
    <path d="${area}" fill="url(#${g})"/><path d="${edge}" fill="none" stroke="${color}" stroke-opacity=".7" stroke-width="${r2(H / 60)}"/>`;
}
function forestSvg(a, W, H, plate) {
  const r = rng(61);
  const col = mix(a, '#020403', 0.9);
  const stepX = plate ? 6.5 : 6;
  let d = '';
  for (let x = -4; x < W + 6; x += stepX * (0.7 + r() * 0.6)) {
    const h = H * (plate ? 0.1 + r() * 0.16 : 0.08 + r() * 0.1);
    const w = h * 0.42;
    const y = H + 1;
    d += `M${r1(x)} ${r1(y - h)}L${r1(x + w * 0.5)} ${r1(y - h * 0.62)}H${r1(x + w * 0.22)}L${r1(x + w * 0.72)} ${r1(y - h * 0.3)}H${r1(x + w * 0.3)}L${r1(x + w)} ${r1(y)}H${r1(x - w)}L${r1(x - w * 0.3)} ${r1(y - h * 0.3)}H${r1(x - w * 0.72)}L${r1(x - w * 0.22)} ${r1(y - h * 0.62)}H${r1(x - w * 0.5)}Z`;
  }
  return `<path d="${d}" fill="${col}"/><rect x="-2" y="${r1(H - H * 0.05)}" width="${W + 4}" height="${r1(H * 0.07)}" fill="${col}"/>`;
}
function drawAurore(a, b, { W, H, plate, layered }) {
  const A = AURORA(a, b);
  const g = nid();
  const r = rng(67);
  let stars = '';
  const n = plate ? 34 : 14;
  for (let i = 0; i < n; i++) stars += `<circle cx="${r1(r() * W)}" cy="${r1(r() * H * 0.7)}" r="${r2(0.3 + r() ** 3 * 0.9)}" fill="#eef6ff" fill-opacity="${r2(0.4 + r() * 0.5)}"/>`;
  const curtains = layered ? '' : A.c.map((c, i) => curtainSvg(i, c, W, H)).join('');
  return `<defs>${lin(g, [A.top, A.bot])}</defs>${full(W, H, `url(#${g})`)}${stars}${curtains}${layered ? '' : forestSvg(a, W, H, plate)}`;
}
function layersAurore(a, b, W, H) {
  const A = AURORA(a, b);
  const T = [[11, 0], [14, -4], [17, -9]];
  return A.c.map((c, i) => layer(W, H, 'lf-anim lf-aur', curtainSvg(i, c, W, H), `--t:${T[i][0]}s;--d:${T[i][1]}s`)).join('') + layer(W, H, '', forestSvg(a, W, H, true));
}

/** Émail cloisonné : quadrilobes d'émail 2 sur émail 1, cloisons d'or ; un reflet passe. */
function drawCloisonne(a, b, { W, H, plate }) {
  const M = metalOf(a, b);
  const gold = M[2];
  const s = plate ? r1(H / 3.3) : 20;
  const p = nid();
  const gl = nid();
  const eg = mix(a, '#000000', 0.1);
  const eb = mix(b, '#000000', 0.06);
  const lo = s * 0.15;
  const cr = s * 0.17;
  const cs = [[-lo, 0], [lo, 0], [0, -lo], [0, lo]].map(([x, y]) => [s / 2 + x, s / 2 + y]);
  const circ = (extra) => cs.map(([x, y]) => `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(cr)}" ${extra}/>`).join('');
  const dia = (x, y) => `<path d="M${r2(x)} ${r2(y - s * 0.14)}L${r2(x + s * 0.14)} ${r2(y)}L${r2(x)} ${r2(y + s * 0.14)}L${r2(x - s * 0.14)} ${r2(y)}Z" fill="${mix(a, '#ffffff', 0.35)}" stroke="${gold}" stroke-width="${r2(s * 0.035)}"/>`;
  return `<defs><radialGradient id="${gl}" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <pattern id="${p}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><rect width="${s}" height="${s}" fill="${eg}"/>
      <path d="M0 0H${s}V${s}" fill="none" stroke="${gold}" stroke-width="${r2(s * 0.03)}"/>
      ${circ(`fill="${eb}" stroke="${gold}" stroke-width="${r2(s * 0.07)}"`)}${circ(`fill="${eb}"`)}
      <circle cx="${r2(s / 2 - s * 0.06)}" cy="${r2(s / 2 - s * 0.08)}" r="${r2(s * 0.26)}" fill="url(#${gl})"/>
      <circle cx="${r2(s / 2)}" cy="${r2(s / 2)}" r="${r2(s * 0.05)}" fill="${M[1]}" stroke="${M[4]}" stroke-width="${r2(s * 0.015)}"/>
      ${dia(0, 0)}${dia(s, 0)}${dia(0, s)}${dia(s, s)}</pattern></defs>
    ${full(W, H, `url(#${p})`)}`;
}

/** Écailles de dragon : écailles d'émail 1 cerclées d'émail 2 ; une onde de lumière passe, le dragon respire. */
function drawEcailles(a, b, { W, H, plate }) {
  const s = plate ? Math.max(8, r1(H / 6.5)) : 12;
  const g = nid();
  const rim = mix(b, '#000000', 0.15);
  const hi = mix(b, '#ffffff', 0.4);
  let out = '';
  const rows = Math.ceil((H + s) / (s * 0.5));
  for (let j = rows; j >= -1; j--) {
    const y = j * s * 0.5;
    for (let i = -1; i * s < W + s; i++) {
      const x = i * s + (j % 2 ? s / 2 : 0);
      out += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r2(s * 0.53)}" fill="url(#${g})" stroke="${rim}" stroke-width="${r2(s * 0.05)}"/><path d="M${r1(x - s * 0.3)} ${r1(y + s * 0.2)}Q${r1(x)} ${r1(y + s * 0.44)} ${r1(x + s * 0.3)} ${r1(y + s * 0.2)}" fill="none" stroke="${hi}" stroke-opacity=".45" stroke-width="${r2(s * 0.045)}"/>`;
    }
  }
  return `<defs><radialGradient id="${g}" cx=".5" cy=".15" r=".8"><stop offset="0" stop-color="${mix(a, '#ffffff', 0.22)}"/><stop offset=".5" stop-color="${a}"/><stop offset="1" stop-color="${mix(a, '#000000', 0.45)}"/></radialGradient></defs>
    ${full(W, H, mix(a, '#000000', 0.5))}${out}`;
}
const BREATH = (b) => mix(b, '#ffcf6a', 0.35);
function layersEcailles(a, b, W, H) {
  const g = nid();
  const glow = `<defs><radialGradient id="${g}" gradientUnits="userSpaceOnUse" cx="${r1(W * 0.27)}" cy="${r1(H * 0.55)}" r="${r1(W * 0.36)}"><stop offset="0" stop-color="${BREATH(b)}" stop-opacity=".6"/><stop offset="1" stop-color="${BREATH(b)}" stop-opacity="0"/></radialGradient></defs>${full(W, H, `url(#${g})`)}`;
  return layer(W, H, 'lf-anim lf-breath', glow) + sheenLayer(W, H, 0.55, 'lf-sheen lf-wave', 6.5);
}

/** Or en fusion : croûte sombre fendue de rivières d'or ; les rivières rougeoient et le métal coule. */
const CRUST = (a) => mix(a, '#120804', 0.78);
function rivers(W, H) {
  const r = rng(71);
  const out = [];
  const n = 4;
  for (let i = 0; i < n; i++) {
    let x = -4;
    let y = H * (0.12 + (i / (n - 1)) * 0.76) + (r() - 0.5) * H * 0.1;
    let d = `M${r1(x)} ${r1(y)}`;
    const seg = 6;
    const dy = (r() - 0.5) * 0.5;
    for (let k = 0; k < seg; k++) {
      const nx = x + (W + 8) / seg;
      const ny = Math.max(2, Math.min(H - 2, y + dy * (W / seg) * 0.3 + (r() - 0.5) * H * 0.18));
      d += `Q${r1((x + nx) / 2 + (r() - 0.5) * 6)} ${r1((y + ny) / 2 + (r() - 0.5) * H * 0.14)} ${r1(nx)} ${r1(ny)}`;
      if (r() < 0.35) out.push({ d: `M${r1(nx)} ${r1(ny)}l${r1((r() - 0.5) * 10)} ${r1((r() > 0.5 ? 1 : -1) * (4 + r() * 8))}l${r1((r() - 0.5) * 8)} ${r1((r() - 0.5) * 8)}`, w: 0.6 + r() * 0.5, branch: true });
      x = nx;
      y = ny;
    }
    out.push({ d, w: 1.1 + r() * 2.1, branch: false });
  }
  return out;
}
const GLOW = '#ff8a1e';
function drawFusion(a, b, { W, H, plate, layered }) {
  const crust = CRUST(a);
  const r = rng(73);
  const g = nid();
  const s = plate ? H / 80 : 1;
  const R = rivers(W, H);
  let blot = '';
  for (let i = 0; i < (plate ? 18 : 10); i++) blot += `<ellipse cx="${r1(r() * W)}" cy="${r1(r() * H)}" rx="${r1((4 + r() * 12) * s)}" ry="${r1((2 + r() * 6) * s)}" fill="${mix(crust, '#000000', 0.35)}" fill-opacity=".55"/>`;
  const glow = layered ? '' : R.map((v) => `<path d="${v.d}" fill="none" stroke="${GLOW}" stroke-opacity=".3" stroke-width="${r2(v.w * 3.2 * s)}" stroke-linecap="round"/>`).join('');
  const core = R.map((v) => `<path d="${v.d}" fill="none" stroke="url(#${g})" stroke-width="${r2(v.w * s)}" stroke-linecap="round"/><path d="${v.d}" fill="none" stroke="#fff6cf" stroke-opacity=".7" stroke-width="${r2(v.w * 0.32 * s)}" stroke-linecap="round"/>`).join('');
  return `<defs>${linU(g, ['#fff1b8', '#f2b23a', '#c4621a', '#f2b23a'], 0, 0, W, H)}</defs>${full(W, H, crust)}${blot}${glow}${core}`;
}
function layersFusion(a, b, W, H) {
  const s = H / 80;
  const R = rivers(W, H);
  const glow = layer(W, H, 'lf-anim lf-ember', R.map((v) => `<path d="${v.d}" fill="none" stroke="${GLOW}" stroke-opacity=".42" stroke-width="${r2(v.w * 3.4 * s)}" stroke-linecap="round"/>`).join(''));
  const main = R.filter((v) => !v.branch);
  const flows = main
    .map((v, i) => {
      const m = maskUrl(W, H, `<path d="${v.d}" fill="none" stroke="#000" stroke-width="${r2(v.w * s * 0.9)}" stroke-linecap="round"/>`);
      return `<span class="lf-flow" style="-webkit-mask-image:${m};mask-image:${m}"><i class="lf-anim" style="--t:${r1(5.5 + i * 1.4)}s;--d:${r1(-i * 1.9)}s"></i></span>`;
    })
    .join('');
  return `${glow}<span class="lf-box" style="aspect-ratio:${W} / ${H}">${flows}</span>`;
}

/** Fonds du jeu repris figés (sans leur reflet animé) : même dessin que js/ui/fields.js en mode still. */
const still = (field) => (a, b, { W, H }) => richField(field, a, b, W, H, 'still');

/* ------------------------------------------------------------------ */
/* Couleurs dominantes sous le nom (pour le contraste)                 */
/* ------------------------------------------------------------------ */

const PART_DOM = (a, b, light) => [a, mix(a, b, light ? 0.3 : 0.36)];
const DOM = {
  plein: (a) => [a],
  cercle: (a) => [a],
  seme: (a, b) => [a, mix(a, b, 0.42)],
  gloire: (a, b) => [a, mix(a, metalOf(a, b)[2], 0.5)],
  damas: (a, b) => {
    const l = lumP(a) > 0.6 ? mix(a, INK, 0.12) : mix(a, b, 0.3);
    return [a, l];
  },
  marbre: (a) => {
    const base = lumP(a) > 0.5 ? a : mix(a, '#000000', 0.35);
    return [mix(base, '#ffffff', 0.18), base, mix(base, '#000000', 0.12)];
  },
  mosaique: (a, b) => [mix(a, '#ffffff', 0.1), mix(a, '#000000', 0.1), b, mix(b, '#ffffff', 0.32)],
  millefleurs: (a, b) => {
    const gr = mix(a, '#0b0a06', 0.6);
    return [gr, mix(gr, b, 0.2)];
  },
  etoiles: (a) => NIGHT(a),
  constellations: (a) => {
    const g = SKY_BLUE(a);
    return [g, mix(g, '#000000', 0.2), mix(g, '#f0cc6a', 0.12)];
  },
  vitrail: (a, b) => [a, b, mix(a, b, 0.5), mix(a, '#ffffff', 0.28), mix(b, '#ffffff', 0.3), mix(a, '#000000', 0.25)],
  gemmes: (a, b) => {
    const M = metalOf(a, b);
    const metal = b === ARG || b === OR;
    const stone = metal ? (a === ARG || a === OR ? '#a8341f' : mix(a, '#ffffff', 0.15)) : b;
    return [mix(a, '#1a0b06', 0.45), M[2], stone];
  },
  dore: (a, b) => metalOf(a, b).slice(1, 4),
  cloisonne: (a, b) => [mix(a, '#000000', 0.1), mix(b, '#000000', 0.06)],
  firmament: (a, b) => {
    const A = AURORA(a, b);
    return [A.top, A.bot, mix(A.top, A.c[0], 0.6), mix(A.top, A.c[1], 0.5)];
  },
  ecailles: (a, b) => [a, mix(a, '#000000', 0.45), mix(a, '#ffffff', 0.15), mix(a, BREATH(b), 0.25)],
  fusion: (a) => [CRUST(a), mix(CRUST(a), '#f2b23a', 0.35)],
};
const domOf = (id) => DOM[id] ?? PART_DOM;

/**
 * Lisibilité du nom : on essaie le texte clair puis le texte d'encre, avec un voile (sombre sous un texte clair,
 * parchemin sous un texte d'encre) de plus en plus couvrant, jusqu'à 4,5 : 1 sur toutes les couleurs dominantes.
 * Retient le voile le plus léger ; à défaut, le meilleur contraste au voile le plus fort.
 */
const VEILS = [0, 0.15, 0.3, 0.45, 0.6];
const VEIL_DARK = '#0c0604';
function decide(id, a, b) {
  const dom = domOf(id);
  let best = null;
  for (const light of [false, true]) {
    const T = light ? INK : TXT_LIGHT;
    const V = light ? TXT_LIGHT : VEIL_DARK;
    const cols = dom(a, b, light);
    for (const al of VEILS) {
      const c = Math.min(...cols.map((d) => contrast(T, mix(d, V, al))));
      const ok = c >= 4.5;
      const cand = { light, alpha: al, c, ok };
      if (ok) {
        if (!best || !best.ok || al < best.alpha || (al === best.alpha && c > best.c)) best = cand;
        break;
      }
      if (al === VEILS[VEILS.length - 1] && (!best || (!best.ok && c > best.c))) best = cand;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

// render : 'css' (partition du jeu, css/profile.css), 'game' (fond riche du jeu, tel quel), 'own' (dessin du labo)
const OWN = {
  seme: { draw: drawSeme },
  rayons: { draw: drawGloire, dom: 'gloire' },
  damas: { draw: still('damas') },
  marbre: { draw: still('marbre') },
  mosaique: { draw: drawMosaique },
  millefleurs: { draw: drawMillefleurs },
  etoiles: { draw: drawNuit },
  constellations: { draw: drawCarte, layers: layersCarte },
  cloisonne: { draw: drawCloisonne, layers: (a, b, W, H) => sheenLayer(W, H, 0.6, 'lf-sheen', 8) },
  firmament: { draw: drawAurore, layers: layersAurore },
  ecailles: { draw: drawEcailles, layers: layersEcailles },
  fusion: { draw: drawFusion, layers: layersFusion },
};
const GAME_RICH = new Set(['vitrail', 'gemmes', 'dore']);

/** Ordre dans chaque rang : du plus facile au plus dur à obtenir. */
export const CATALOG = [
  // I. Ordinaire : libres
  { id: 'plein', label: 'Plein', tier: 1, need: null, status: 'garde', note: 'Une seule couleur : la base de toute bannière.' },
  { id: 'parti', label: 'Parti', tier: 1, need: null, status: 'garde', note: 'Partagé en deux à la verticale, le plus lisible des partages.' },
  { id: 'coupe', label: 'Coupé', tier: 1, need: null, status: 'garde', note: 'Partagé à l’horizontale : le nom tient sur les deux moitiés.' },
  { id: 'tranche', label: 'Tranché', tier: 1, need: null, status: 'garde', note: 'Devient libre : c’est une partition de base, pas une récompense.' },
  { id: 'ecartele', label: 'Écartelé', tier: 1, need: null, status: 'garde', note: 'Devient libre pour la même raison : quatre quartiers, rien de plus.' },
  { id: 'fasce', label: 'Rayé', tier: 1, need: null, status: 'garde', note: 'Bandes horizontales, gardées telles quelles.' },
  { id: 'pale', label: 'Palé', tier: 1, need: null, status: 'garde', note: 'Bandes verticales, gardées telles quelles.' },
  // II. Ouvragé
  { id: 'croix', label: 'Croix', tier: 2, need: 'w1', status: 'garde', note: 'Descend de 10 victoires à la première : une croix reste une partition simple.' },
  { id: 'cercle', label: 'Cercle', tier: 2, need: 'b1', status: 'garde', note: 'Le disque se pose derrière le buste comme une auréole ; il passe au premier bot battu.' },
  { id: 'echiquete', label: 'Carreaux', tier: 2, need: 'g5', status: 'garde', note: 'Gardé à 5 parties : le premier motif répété.' },
  { id: 'chevron', label: 'Chevron', tier: 2, need: 'g10', status: 'garde', note: 'Était le prix d’un boss : bien trop cher pour un chevron plat.' },
  { id: 'losange', label: 'Losangé', tier: 2, need: 'tr350', status: 'garde', note: 'Prend la place de l’Écartelé au premier palier de trophées.' },
  { id: 'onde', label: 'Ondé', tier: 2, need: 'x-fion5', status: 'garde', note: 'Gardé sur son exploit de taverne.' },
  { id: 'seme', label: 'Semé de lys', tier: 2, need: 'x-tdb5', status: 'nouveau', note: 'Petits lys de la couleur 2 semés en quinconce : le premier fond à motif, encore plat.' },
  // III. Précieux
  { id: 'mosaique', label: 'Mosaïque', tier: 3, need: 'c-fight', status: 'nouveau', note: 'Tesselles posées à la main, une vague de couleur 2 bordée de clair, joints d’ombre.' },
  { id: 'etoiles', label: 'Nuit au croissant', tier: 3, need: 'tr400', status: 'retravaille', note: 'Premier des trois ciels : une nuit d’encre presque vide, un grand croissant pâle, des bancs de nuages. Immobile.' },
  { id: 'damas', label: 'Damassé', tier: 3, need: 'w10', status: 'retravaille', note: 'Même soie ton sur ton, sans le reflet animé : au rang Précieux, elle reste immobile.' },
  { id: 'millefleurs', label: 'Tapisserie mille-fleurs', tier: 3, need: 'b3', status: 'nouveau', note: 'Fond tissé sombre, brins de feuillage et fleurs aux couleurs des armoiries, comme les tentures de la Dame à la licorne.' },
  { id: 'rayons', label: 'Gloire', tier: 3, need: 'x-turn1000', status: 'retravaille', note: 'Le Rayonnant devient des rayons d’or (ou d’argent) qui partent du buste et s’effacent avant le nom ; absorbe le Gironné.' },
  { id: 'marbre', label: 'Marbre veiné d’or', tier: 3, need: 'x-clean', status: 'retravaille', note: 'Même marbre, sans la lueur qui court dans les filons : réservée aux rangs plus hauts.' },
  // IV. Glorieux
  { id: 'vitrail', label: 'Vitrail', tier: 4, need: 'c-boss', status: 'garde', note: 'Gardé avec sa lumière qui respire ; monte au boss de campagne.' },
  { id: 'constellations', label: 'Carte céleste', tier: 4, need: 'tr600', status: 'retravaille', note: 'Deuxième ciel : une carte du ciel enluminée, lapis, écliptique graduée et constellations nommées à l’or ; les étoiles d’or battent.' },
  { id: 'dore', label: 'Feuille d’or', tier: 4, need: 'tr700', status: 'garde', note: 'Gardée avec son reflet qui passe, au même palier.' },
  { id: 'cloisonne', label: 'Émail cloisonné', tier: 4, need: 'x-crush', status: 'nouveau', note: 'Quadrilobes d’émail 2 sur émail 1, cloisons d’or, un reflet lent qui passe sur l’émail.' },
  { id: 'gemmes', label: 'Gemmes serties', tier: 4, need: 'x-turn1500', status: 'garde', note: 'Gardées avec leurs éclats ; descendent d’un rang pour laisser le Légendaire aux matières vivantes.' },
  // V. Légendaire
  { id: 'fusion', label: 'Or en fusion', tier: 5, need: 'tr1000', status: 'nouveau', note: 'Croûte sombre fendue de rivières d’or : elles rougeoient et le métal y coule. Le fond des 1 000 trophées.' },
  { id: 'ecailles', label: 'Écailles de dragon', tier: 5, need: 'c-won', status: 'nouveau', note: 'Écailles d’émail 1 cerclées d’émail 2 ; une onde de lumière les parcourt et une lueur bat derrière le buste.' },
  { id: 'firmament', label: 'Aurore boréale', tier: 5, need: 'c-heroic', status: 'retravaille', note: 'Troisième ciel : des rideaux de lumière de la couleur 2 ondulent au-dessus d’une forêt de sapins en silhouette.' },
  // retirés
  { id: 'bordure', label: 'Bordure', tier: 3, need: 'x-table5', status: 'retire', note: 'Sur la plaque, la bordure double le cadre : on ne la distingue pas.' },
  { id: 'gironne', label: 'Gironné', tier: 4, need: 'x-turn1500', status: 'retire', note: 'Trop proche du Rayonnant ; les deux se fondent dans la Gloire.' },
].map((e) => ({ kind: 'field', ...e }));

const renderOf = (id) => (OWN[id] ? 'own' : GAME_RICH.has(id) ? 'game' : 'css');
const domKey = (id) => OWN[id]?.dom ?? id;

/* ------------------------------------------------------------------ */
/* Rendu : écu et plaque                                               */
/* ------------------------------------------------------------------ */

const COLORS = ['gueules', 'azur', 'sinople', 'sable', 'pourpre', 'tenne', 'or', 'argent'];
const COLOR_LABEL = Object.fromEntries(PARTS.tincture.map((t) => [t.id, t.label]));
const CONTRE = [['azur', 'argent'], ['sinople', 'or'], ['sable', 'or'], ['pourpre', 'argent'], ['gueules', 'argent']];
const contreOf = (t1, t2) => CONTRE.find(([x, y]) => x !== t1 && y !== t2 && x !== t2) ?? CONTRE[0];

const PERSON = { name: 'Gaspard', head: 'chevalier', trophies: 742, games: 48, wins: 21, unlocks: [] };
const lookFor = (field, t1, t2) => ({ v: 1, shape: 'classique', field, t1, t2, charge: 'aucun', ct: 'or', frame: 'parchemin', decor: 'aucun', crown: 'aucun', fx: 'aucun', medals: ['w1', 'g25', 'c-boss'] });
// Le champ « plein » de l'écu, à remplacer par le dessin du labo (js/ui/arms.js : fieldSvg, rect de fond 104 × 124)
const ECU_RE = /<rect x="-2" y="-2" width="104" height="124" fill="#[0-9a-f]{6}"\/>/;
const PLATE_IN_RE = /<span class="plate-in [^"]*" aria-hidden="true">/;
const fixHeads = (html) => html.replaceAll('src="img/heads/', 'src="../../img/heads/');

function ecuHtml(id, t1, t2) {
  const own = OWN[id];
  let svg = armsSvg(lookFor(own ? 'plein' : id, t1, t2), { still: true, cls: 'lf-arms' });
  if (own) svg = svg.replace(ECU_RE, own.draw(TINCTURES[t1], TINCTURES[t2], { W: 100, H: 120, plate: false }));
  return `<span class="lf-ecu">${svg}</span>`;
}

/** Plaque actuelle, telle que le jeu la rend. */
function plateNow(id, t1, t2, slim) {
  return fixHeads(plateHtml(PERSON, lookFor(id, t1, t2), { slim, fx: false }));
}

/** Plaque proposée : dessin du labo, couleur du texte et voile choisis par decide. */
function plateNew(id, t1, t2, slim) {
  const a = TINCTURES[t1];
  const b = TINCTURES[t2];
  const own = OWN[id];
  const H = slim ? 52 : 80;
  let html = fixHeads(plateHtml(PERSON, lookFor(own ? 'plein' : id, t1, t2), { slim, fx: false }));
  const d = decide(domKey(id), a, b);
  let inner = '';
  if (own) {
    html = html.replace(ECU_RE, own.draw(a, b, { W: 100, H: 120, plate: false }));
    inner += `<svg class="plate-rich" viewBox="0 0 300 ${H}" preserveAspectRatio="xMidYMid slice">${own.draw(a, b, { W: 300, H, plate: true, layered: !!own.layers })}</svg>`;
    if (own.layers) inner += own.layers(a, b, 300, H);
  }
  if (d.alpha) inner += `<i class="lf-veil" style="--vc:${rgb(d.light ? TXT_LIGHT : VEIL_DARK).join(' ')};--va:${d.alpha}"></i>`;
  html = html.replace(PLATE_IN_RE, (m) => m.replace(' is-busy', '') + inner);
  html = html.replace(/class="plate ([^"]*)"/, (m, c) => `class="plate ${c.replace(/\s*\bis-light\b/, '')}${d.light ? ' is-light' : ''}"`);
  return { html, d };
}

const fmtC = (c) => `${c.toFixed(1).replace('.', ',')}\u00a0:\u00a01`;
const pct = (al) => `${Math.round(al * 100)}\u00a0%`;

/** Pire contraste d'un fond sur toutes les paires d'émaux (t1 ≠ t2). */
function worstOf(id) {
  let w = null;
  for (const t1 of COLORS)
    for (const t2 of COLORS) {
      if (t1 === t2) continue;
      const d = decide(domKey(id), TINCTURES[t1], TINCTURES[t2]);
      if (!w || d.c < w.c) w = { ...d, t1, t2 };
    }
  return w;
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

const state = { t1: 'gueules', t2: 'or', slim: false };

function toolbar() {
  const opts = (cur) => COLORS.map((c) => `<option value="${c}"${c === cur ? ' selected' : ''}>${COLOR_LABEL[c]}</option>`).join('');
  const [c1, c2] = contreOf(state.t1, state.t2);
  return `<div class="lf-bar" role="group" aria-label="Réglages de l’aperçu">
    <label class="lf-ctl" for="lf-t1">Couleur 1<select id="lf-t1" data-k="t1">${opts(state.t1)}</select></label>
    <label class="lf-ctl" for="lf-t2">Couleur 2<select id="lf-t2" data-k="t2">${opts(state.t2)}</select></label>
    <fieldset class="lf-ctl lf-seg"><legend>Bannière</legend>
      <label><input type="radio" name="lf-size" value="grand"${state.slim ? '' : ' checked'}><span>Grande</span></label>
      <label><input type="radio" name="lf-size" value="fin"${state.slim ? ' checked' : ''}><span>Fine (classement)</span></label>
    </fieldset>
    <p class="lf-contre">Seconde paire, pour vérifier qu’un fond suit les couleurs : ${COLOR_LABEL[c1]} et ${COLOR_LABEL[c2]}.</p>
  </div>`;
}

function constat() {
  const { t1, t2, slim } = state;
  const skies = ['etoiles', 'constellations', 'firmament'];
  const SKY_NOTE = {
    etoiles: 'Poussière d’étoiles, voie lactée, une étoile filante.',
    constellations: 'Le même ciel un peu plus dense, des traits fins entre les grandes étoiles, deux étoiles filantes.',
    firmament: 'Encore plus dense, deux nuées colorées, trois étoiles filantes.',
  };
  const trio = skies
    .map((id) => `<figure class="lf-sky"><div class="lf-pair">${ecuHtml(id, t1, t2)}<div class="lf-pl">${plateNow(id, t1, t2, false)}</div></div>
      <figcaption><span class="lf-cap-t">${seal(tierOfNeed(NOW[id].need))} ${esc(NOW[id].label)}</span><span class="lf-cap-n">${esc(needLabel(NOW[id].need))}</span>${SKY_NOTE[id]}</figcaption></figure>`)
    .join('');
  let groups = '';
  for (let t = 1; t <= 5; t++) {
    const items = PARTS.field.filter((f) => tierOfNeed(f.need) === t);
    if (!items.length) continue;
    groups += `<div class="lf-group"><h4 class="lf-tier-h">${seal(t)} ${TIERS[t].n} <small>${items.length} fond${items.length > 1 ? 's' : ''}</small></h4>
      <div class="lf-mini">${items
        .map((f) => `<figure class="lf-item${skies.includes(f.id) ? ' is-sky' : ''}"><div class="lf-pair">${ecuHtml(f.id, t1, t2)}<div class="lf-pl">${plateNow(f.id, t1, t2, slim)}</div></div>
          <figcaption><b>${esc(f.label)}</b> <span class="lf-cap-n">${esc(needLabel(f.need))}</span></figcaption></figure>`)
        .join('')}</div></div>`;
  }
  return `<h3 id="lf-constat">Ce qu’on a aujourd’hui</h3>
    <p class="lf-lede">Les ${PARTS.field.length} fonds du jeu, tels qu’ils s’affichent, rangés selon la difficulté réelle du palier qui les débloque. Le rang le dit déjà : le Rayonnant, une partition plate, est au rang Légendaire ; le Chevron coûte un boss de campagne.</p>
    <div class="lf-trio-wrap"><h4 class="lf-trio-h">Les trois ciels étoilés, côte à côte</h4>
      <p class="lf-trio-p">Même nuit à la couleur 1, même voie lactée, même tirage d’étoiles. Seuls des réglages de densité changent (SKIES dans js/ui/fields.js) : en vignette, on ne les distingue pas.</p>
      <div class="lf-trio">${trio}</div></div>
    ${groups}`;
}

function card(e, worst) {
  const { t1, t2, slim } = state;
  const [c1, c2] = contreOf(t1, t2);
  const A = plateNew(e.id, t1, t2, slim);
  const B = plateNew(e.id, c1, c2, slim);
  const now = NOW[e.id];
  const before = now ? (now.need === e.need ? '' : `<span class="lf-before">avant : ${esc(needLabel(now.need))}, rang ${TIERS[tierOfNeed(now.need)].n}</span>`) : '';
  const label = now && now.label !== e.label ? `${esc(e.label)} <small class="lf-was">(${esc(now.label)})</small>` : esc(e.label);
  const veil = (d) => (d.alpha ? `, voile ${pct(d.alpha)}` : ', sans voile');
  const ink = (d) => (d.light ? 'texte d’encre' : 'texte clair');
  return `<article class="lf-card" data-field="${e.id}" data-tier="${e.tier}">
    <header class="lf-card-h">${seal(e.tier)}<h5>${label}</h5><span class="lf-st lf-st-${e.status}">${STATUS[e.status]}</span></header>
    <p class="lf-need">Obtention : <b>${esc(needLabel(e.need))}</b>${before}</p>
    <div class="lf-show">
      ${ecuHtml(e.id, t1, t2)}<div class="lf-pl">${A.html}</div>
      ${ecuHtml(e.id, c1, c2)}<div class="lf-pl">${B.html}</div>
    </div>
    <p class="lf-note">${esc(e.note)}</p>
    <p class="lf-ctr">Nom, ${COLOR_LABEL[t1]} et ${COLOR_LABEL[t2]} : <b>${fmtC(A.d.c)}</b> (${ink(A.d)}${veil(A.d)}). Pire des 56 paires : <b class="${worst.c < 4.5 ? 'is-low' : ''}">${fmtC(worst.c)}</b>, ${COLOR_LABEL[worst.t1]} et ${COLOR_LABEL[worst.t2]}${veil(worst)}.</p>
  </article>`;
}
const STATUS = { garde: 'Gardé', retravaille: 'Retravaillé', nouveau: 'Nouveau', retire: 'Retiré' };

function refonte() {
  const live = CATALOG.filter((e) => e.status !== 'retire');
  const worst = Object.fromEntries(live.map((e) => [e.id, worstOf(e.id)]));
  const all = live.map((e) => ({ e, w: worst[e.id] })).sort((x, y) => x.w.c - y.w.c);
  const bad = all.filter((x) => x.w.c < 4.5);
  const veiled = all.filter((x) => x.w.alpha > 0).length;
  const maxVeil = Math.max(...all.map((x) => x.w.alpha));
  const W0 = all[0];
  const counts = { garde: 0, retravaille: 0, nouveau: 0, retire: 0 };
  for (const e of CATALOG) counts[e.status]++;
  const { t1, t2, slim } = state;
  const skyTrio = ['etoiles', 'constellations', 'firmament']
    .map((id) => {
      const e = CATALOG.find((x) => x.id === id);
      return `<figure class="lf-sky"><div class="lf-pair">${ecuHtml(id, t1, t2)}<div class="lf-pl">${plateNew(id, t1, t2, false).html}</div></div>
        <figcaption><span class="lf-cap-t">${seal(e.tier)} ${esc(e.label)}</span><span class="lf-cap-n">${esc(needLabel(e.need))}</span>${esc(SKY_IDEA[id])}</figcaption></figure>`;
    })
    .join('');
  let tiers = '';
  for (let t = 1; t <= 5; t++) {
    const items = live.filter((e) => e.tier === t);
    tiers += `<section class="lf-tier" aria-labelledby="lf-tier-${t}"><h4 class="lf-tier-h" id="lf-tier-${t}">${seal(t)} ${TIERS[t].n} <small>${items.length} fonds</small></h4>
      <p class="lf-budget">${TIERS[t].budget}</p>
      <div class="lf-grid">${items.map((e) => card(e, worst[e.id])).join('')}</div></section>`;
  }
  const gone = CATALOG.filter((e) => e.status === 'retire')
    .map((e) => `<li class="lf-gone">${ecuHtml(e.id, t1, t2)}<span><b>${esc(e.label)}</b> <span class="lf-st lf-st-retire">Retiré</span><br>${esc(e.note)}</span></li>`)
    .join('');
  return `<h3 id="lf-refonte">La refonte, rang par rang</h3>
    <p class="lf-lede">${live.length} fonds au lieu de ${PARTS.field.length} : ${counts.garde} gardés, ${counts.retravaille} retravaillés, ${counts.nouveau} nouveaux, ${counts.retire} retirés. Les partitions restent en bas de l’échelle ; à partir du rang Précieux, chaque fond est une matière. Rien ne bouge avant le rang Glorieux.</p>
    <div class="lf-rule"><p><b>Lisibilité du nom.</b> Pour chaque fond, on calcule le contraste du nom sur les couleurs dominantes du fond, avec un texte clair puis un texte d’encre. On garde le texte qui passe 4,5&nbsp;:&nbsp;1 avec le voile le plus léger (0 à 60&nbsp;%, sombre sous un texte clair, parchemin sous l’encre), posé seulement derrière le nom.</p>
      <p>Sur les 56 paires de couleurs, ${veiled} fonds sur ${live.length} ont besoin d’un voile pour au moins une paire ; le plus fort est de ${pct(maxVeil)}. Pire cas : <b>${fmtC(W0.w.c)}</b>, ${esc(W0.e.label)} en ${COLOR_LABEL[W0.w.t1]} et ${COLOR_LABEL[W0.w.t2]}${W0.w.alpha ? ` avec un voile de ${pct(W0.w.alpha)}` : ''}. ${bad.length ? `${bad.length} fond${bad.length > 1 ? 's restent' : ' reste'} sous 4,5&nbsp;:&nbsp;1 sur au moins une paire : ${bad.map((x) => `${esc(x.e.label)} (${fmtC(x.w.c)})`).join(', ')}.` : 'Tous les fonds passent 4,5&nbsp;:&nbsp;1 sur toutes les paires.'}</p></div>
    <div class="lf-trio-wrap"><h4 class="lf-trio-h">Les trois ciels, refaits</h4>
      <p class="lf-trio-p">Trois idées, trois rangs, trois palettes : une nuit calme, une carte à l’or, une lumière vivante.</p>
      <div class="lf-trio">${skyTrio}</div></div>
    ${tiers}
    <h4 class="lf-tier-h">Retirés</h4><ul class="lf-gones">${gone}</ul>`;
}
const SKY_IDEA = {
  etoiles: 'Une nuit d’encre presque vide : un grand croissant pâle à droite, quelques étoiles, deux bancs de nuages. Immobile.',
  constellations: 'Une carte du ciel enluminée : fond de lapis, écliptique graduée et constellations nommées tracées à l’or. Les étoiles d’or battent doucement.',
  firmament: 'Des rideaux de lumière de la couleur 2 ondulent au-dessus d’une forêt de sapins. Ils bougent sans cesse.',
};

function echelle() {
  const { t1, t2 } = state;
  const live = CATALOG.filter((e) => e.status !== 'retire');
  let rows = '';
  for (let t = 1; t <= 5; t++) {
    const items = live.filter((e) => e.tier === t);
    const lo = items[0];
    const hi = items[items.length - 1];
    const cell = (e) => `<figure class="lf-thumb">${plateNew(e.id, t1, t2, true).html}<figcaption><b>${esc(e.label)}</b> <span class="lf-cap-n">${esc(needLabel(e.need))}</span></figcaption></figure>`;
    rows += `<div class="lf-rung"><p class="lf-rung-h">${seal(t)} ${TIERS[t].n}</p>${cell(lo)}${cell(hi)}</div>`;
  }
  return `<h3 id="lf-echelle">Du plus facile au plus dur, en vignette de classement</h3>
    <p class="lf-lede">Bannière fine à 340 pixels, comme dans le classement. Pour chaque rang, le fond le plus facile à obtenir à gauche, le plus dur à droite. De haut en bas, le saut d’un rang à l’autre doit se voir d’un coup d’œil.</p>
    <div class="lf-ladder">${rows}</div>`;
}

/* ------------------------------------------------------------------ */
/* Montage                                                             */
/* ------------------------------------------------------------------ */

export function mount(el) {
  if (!document.querySelector('link[data-lf]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./labo-fonds.css', import.meta.url).href;
    link.dataset.lf = '';
    document.head.append(link);
  }
  el.classList.add('lf-sec');
  const draw = () => {
    el.innerHTML = `<h2>Fonds</h2>
      <p class="lf-lede">Le fond se choisit dans l’éditeur et se peint deux fois : dans l’écu et sur la plaque de la bannière. Change les deux couleurs pour voir qui les suit.</p>
      ${toolbar()}${constat()}${refonte()}${echelle()}`;
  };
  draw();
  el.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.matches('select[data-k]')) state[t.dataset.k] = t.value;
    else if (t.name === 'lf-size') state.slim = t.value === 'fin';
    else return;
    const focus = t.id || (t.name === 'lf-size' ? `lf-size-${t.value}` : '');
    draw();
    const back = focus.startsWith('lf-size-') ? el.querySelector(`input[name="lf-size"][value="${focus.slice(8)}"]`) : el.querySelector(`#${focus}`);
    back?.focus();
  });
}

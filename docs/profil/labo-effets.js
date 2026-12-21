// Labo « Effets de bannière » : une bannière de base fixe (le vrai plateHtml, sans effet du jeu), et pour chaque
// effet quatre niveaux, du plus sobre au plus riche, avec le palier qui les débloquerait (RULES de js/unlocks.js).
//
// Calques d'un effet, tous en SVG, tous sans pointer-events :
//   back    derrière la plaque (z-index -1) : rayons, ailes arrière ; ne se voit qu'autour
//   around  sur le cadre et autour (z-index 7) : débord de m unités, comme js/ui/fx.js
//   over    par-dessus la plaque (z-index 7) : même débord, atténué sur le nom et les médailles (masque fixe)
//   field   dans le fond, sous l'écu, la tête et le texte (dans .plate-in, donc découpé à la forme du fond)
//
// Règles tenues : rien ne suit le contour ni ne tourne autour du cadre (ni boule, ni comète, ni flamme), pas
// d'animateMotion ni d'offset-path, rien de rond qui tourne sur soi. Seuls les anneaux de runes tournent
// (startOffset SMIL le long du cadre, ou rotation CSS d'un cercle de glyphes). Tout le reste : opacité et
// transform en CSS. Aucun dégradé animé, aucun filtre animé.
import { plateHtml, liveShine } from '../../js/ui/plate.js';
import { RULE } from '../../js/unlocks.js';

const W = 300;
/** Hauteur de la bannière en cours de dessin : 80 (grande) ou 52 (fine). */
let H = 80;
const INK = '#3b1a12';
const f1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const between = (r, a, b) => a + r() * (b - a);
const pick = (r, list) => list[Math.floor(r() * list.length)];

/* ------------------------------------------------------------------ */
/* Bannière de base : la même partout                                 */
/* ------------------------------------------------------------------ */

const LOOK = { v: 1, shape: 'classique', field: 'plein', t1: 'sable', t2: 'or', charge: 'de', ct: 'or', frame: 'parchemin', decor: 'aucun', crown: 'aucun', fx: 'aucun', medals: ['w1', 'c-boss', 'tr1000'] };
const PLAYER = { name: 'Aldebert', head: 'chevalier', trophies: 1240, games: 140, wins: 64 };
/** Les têtes du jeu sont en chemin relatif à la racine : la page est deux dossiers plus bas. */
const fixSrc = (html) => html.replaceAll('src="img/', 'src="../../img/');

/* ------------------------------------------------------------------ */
/* Petites pièces                                                      */
/* ------------------------------------------------------------------ */

const UNIT = { t: 's', b: 's', x: 'px', y: 'px', x0: 'px', x1: 'px', h: 'px', d: 'px' };
const vars = (v) => Object.entries(v).map(([k, x]) => `--${k}:${typeof x === 'number' ? `${f1(x)}${UNIT[k] ?? ''}` : x}`).join(';');
/** Groupe animé : name est la keyframe (le-<name>) ; org : s'anime autour de son origine locale. */
const A = (name, v, inner, org = false) => `<g class="le-a le-${name}${org ? ' le-o' : ''}" style="${vars(v)}">${inner}</g>`;
const T = (x, y, inner, more = '') => `<g transform="translate(${f1(x)} ${f1(y)})${more ? ` ${more}` : ''}">${inner}</g>`;

/** Sommets du rectangle aux coins coupés, rentré de i (boîte 300 × H). */
function pts(i, c = 7) {
  const k = Math.max(1, c - i * 0.4142);
  return [[i + k, i], [W - i - k, i], [W - i, i + k], [W - i, H - i - k], [W - i - k, H - i], [i + k, H - i], [i, H - i - k], [i, i + k]];
}
const oct = (i, c = 7) => `M${pts(i, c).map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`;
const rim = (i, col, sw, op) => `<path d="${oct(i)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linejoin="round"/>`;
const star4 = (s, fill, op = 1) => {
  const k = f1(s * 0.2);
  return `<path d="M0 ${f1(-s)}L${k} ${-k}L${f1(s)} 0L${k} ${k}L0 ${f1(s)}L${-k} ${k}L${f1(-s)} 0L${-k} ${-k}Z" fill="${fill}" fill-opacity="${op}"/>`;
};
/** Éclat qui scintille sur place (grandit et s'éteint, sans tourner). */
const glint = (x, y, s, t, b, fill = '#fff4cf') => T(x, y, A('tw', { t, b }, `${star4(s * 1.9, fill, 0.22)}${star4(s, fill)}`, true));

/* --- feu --- */
const FIRE = ['#ff6a1a', '#ff8a2a', '#ffb347', '#ffd27a'];
/** Escarbille : un trait de feu étiré dans le sens où elle monte, avec son halo. */
const ember = (s, col) => `<ellipse rx="${f1(1.8 * s)}" ry="${f1(3.6 * s)}" fill="${col}" fill-opacity=".2"/><ellipse rx="${f1(0.62 * s)}" ry="${f1(1.75 * s)}" fill="${col}"/><ellipse rx="${f1(0.28 * s)}" ry="${f1(0.8 * s)}" fill="#fff4d6"/>`;
/** n escarbilles qui montent depuis la zone [x0, x1] × [y0, y1] ; sway : balancement en plus (deux animations). */
function embers(r, n, o) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const x = between(r, o.x0, o.x1);
    const y = between(r, o.y0, o.y1);
    const life = between(r, ...o.life);
    const s = between(r, ...o.s);
    const shape = T(x, y, ember(s, pick(r, FIRE)));
    const v = { t: life, b: -r() * life, y: -between(r, ...o.dy) };
    if (o.sway) out += A('rise', v, A('sway', { t: life * between(r, 0.3, 0.45), b: -r() * 2, x: between(r, 2, o.sway) }, shape));
    else out += A('rise', { ...v, x: (r() - 0.5) * (o.dx ?? 8) }, shape);
  }
  return out;
}
/** Étincelles vives qui jaillissent vers le haut (traits courts, vie brève). */
function sparks(r, n, x0, x1, y, dy) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const life = between(r, 0.9, 1.5);
    out += A('rise', { t: life, b: -r() * 3, x: (r() - 0.5) * 12, y: -between(r, ...dy) }, T(between(r, x0, x1), y, `<path d="M0 0V-2.6" stroke="#ffd27a" stroke-width=".7" stroke-linecap="round"/><path d="M0 0V-1.2" stroke="#fff6dc" stroke-width=".4" stroke-linecap="round"/>`));
  }
  return out;
}
/** Étincelle qui saute en cloche : glisse en x pendant que le y monte puis retombe (même durée, même départ). */
function hops(r, n, at) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const [x, y, dir] = at(k, r);
    const life = between(r, 1.1, 1.8);
    const b = -r() * 3;
    const s = between(r, 0.5, 0.8);
    out += A('hopx', { t: life, b, x: dir * between(r, 7, 18) }, A('hopy', { t: life, b, h: -between(r, 6, 13), d: between(r, 6, 14) }, T(x, y, ember(s, pick(r, FIRE.slice(1))))));
  }
  return out;
}
/** Charbons rougeoyants sous le bord bas, allumés par trois groupes décalés. */
function coals(r, y) {
  let base = '';
  const lit = [[], [], []];
  for (let x = 12, k = 0; x < 290; x += between(r, 16, 24), k++) {
    const s = between(r, 2.4, 3.8);
    const d = Array.from({ length: 6 }, (_, j) => {
      const a = (j / 6) * Math.PI * 2 + r() * 0.5;
      const q = s * between(r, 0.7, 1.05);
      return `${f1(Math.cos(a) * q * 1.5)} ${f1(Math.sin(a) * q * 0.75)}`;
    }).join('L');
    const yy = y + between(r, 0.5, 2.5);
    base += T(x, yy, `<path d="M${d}Z" fill="#3a120a" stroke="${INK}" stroke-width=".4"/>`);
    lit[k % 3].push(T(x, yy, `<path d="M${d}Z" fill="#ff8a2a" stroke="#ffd27a" stroke-width=".35"/>`));
  }
  return `${base}${lit.map((g, k) => A('breathe', { t: 2.4 + k * 0.5, b: -k * 0.8, lo: 0.25 }, g.join(''))).join('')}`;
}
/** Fêlures de feu sur la bande du cadre (coins bas et haut). */
function cracks(r) {
  const one = (x, y, dir, up) => {
    let d = `M${f1(x)} ${f1(y)}`;
    let px = x;
    let py = y;
    for (let k = 0; k < 4; k++) {
      px += dir * between(r, 3, 6);
      py += (up ? -1 : 1) * between(r, -1.2, 1.2);
      d += `L${f1(px)} ${f1(py)}`;
    }
    return d;
  };
  const d = [one(6, H - 1, 1, true), one(294, H - 1, -1, true), one(70, H - 0.9, 1, true), one(230, H - 0.9, -1, true), one(8, 1, 1, false), one(292, 1, -1, false)].join('');
  return A('breathe', { t: 2.2, lo: 0.35 }, `<path d="${d}" fill="none" stroke="#ff5a1a" stroke-width="2.4" stroke-opacity=".35" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffc46a" stroke-width=".7" stroke-linecap="round"/>`);
}
/** Langue de feu posée sur sa base (scintille sur place, ne se déplace pas). */
const tongue = (w, h) => `<path d="M${-w} 0C${-w} ${f1(-h * 0.35)} ${f1(-w * 0.25)} ${f1(-h * 0.62)} 0 ${-h}C${f1(w * 0.2)} ${f1(-h * 0.6)} ${w} ${f1(-h * 0.38)} ${w} 0Z" fill="url(#le-flame)"/>`;

/* --- or --- */
const flake = (s, col = '#ffe39a') => `<path d="M0 ${f1(-3.4 * s)}L${f1(1.7 * s)} 0L0 ${f1(3.4 * s)}L${f1(-1.7 * s)} 0Z" fill="${col}" fill-opacity=".2"/><path d="M0 ${f1(-1.4 * s)}L${f1(0.7 * s)} 0L0 ${f1(1.4 * s)}L${f1(-0.7 * s)} 0Z" fill="${col}"/>`;
function dust(r, n, o) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const life = between(r, ...o.life);
    const s = between(r, ...o.s);
    const col = r() > 0.6 ? '#fff4c8' : '#f3c656';
    const shape = o.glint && k % 3 === 0 ? A('tw', { t: between(r, 1.4, 2.2), b: -r() * 2 }, `${star4(2.6 * s, '#fff4cf', 0.25)}${star4(1.5 * s, '#fffbe8')}`, true) : flake(s, col);
    out += A('fall', { t: life, b: -r() * life, x: (r() - 0.5) * (o.dx ?? 8), y: between(r, ...o.dy) }, T(between(r, o.x0, o.x1), between(r, o.y0, o.y1), shape));
  }
  return out;
}
/** Aura de rayons derrière la bannière : des pointes de lumière posées sur le bord, qui ne se voient qu'au dehors. */
function aureole(r, len, op = 0.5) {
  const cx = W / 2;
  const cy = H / 2;
  const groups = [[], [], []];
  const n = 64;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + 0.03;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const t = Math.min(Math.abs(ux) > 1e-6 ? (cx + 0.5) / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? (cy + 0.5) / Math.abs(uy) : 1e9);
    const ex = cx + ux * t;
    const ey = cy + uy * t;
    const L = len * (k % 2 ? between(r, 0.45, 0.65) : between(r, 0.85, 1.05));
    const wd = k % 2 ? 1.3 : 2;
    // base sur le bord, un peu rentrée (cachée sous le cadre), pointe au dehors
    const bx = ex - ux * 3;
    const by = ey - uy * 3;
    groups[k % 3].push(`M${f1(bx - uy * wd)} ${f1(by + ux * wd)}L${f1(ex + ux * L)} ${f1(ey + uy * L)}L${f1(bx + uy * wd)} ${f1(by - ux * wd)}Z`);
  }
  return groups.map((g, k) => A('breathe', { t: 3.6, b: -k * 1.2, lo: 0.2 }, `<path d="${g.join('')}" fill="#f0c35a" fill-opacity="${op}"/>`)).join('');
}
/** Rais de lumière obliques qui traversent la plaque en glissant lentement. */
function shafts(r, n, col = '#fff1c4', op = 0.16) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const x = 40 + k * 70 + r() * 20;
    const w = between(r, 12, 22);
    out += A('sweep', { t: between(r, 10, 14), b: -k * 4, x0: -50, x1: 70 }, `<path d="M${f1(x)} -6H${f1(x + w)}L${f1(x + w - 34)} ${f1(H + 6)}H${f1(x - 34)}Z" fill="${col}" fill-opacity="${op}"/>`);
  }
  return out;
}

/* --- givre --- */
/** Cristal de givre pour le coin haut-gauche (coin à l'origine) ; s : échelle. */
function frost(s) {
  const dend = (x, y, deg, L) => {
    const a = (deg * Math.PI) / 180;
    let d = `M${f1(x)} ${f1(y)}L${f1(x + L * Math.cos(a))} ${f1(y + L * Math.sin(a))}`;
    for (const [t, l] of [[0.3, 0.3], [0.55, 0.24], [0.78, 0.15]]) {
      const bx = x + L * t * Math.cos(a);
      const by = y + L * t * Math.sin(a);
      for (const sgn of [-1, 1]) {
        const b = a + sgn * 0.96;
        d += `M${f1(bx)} ${f1(by)}l${f1(L * l * Math.cos(b))} ${f1(L * l * Math.sin(b))}`;
      }
    }
    return d;
  };
  const d = dend(2, 2.6, 2, 30 * s) + dend(2.6, 2, 88, 20 * s) + dend(2.4, 2.4, 42, 17 * s) + flakeD(17 * s, 9 * s, 2.6 * s) + flakeD(8 * s, 16 * s, 2 * s);
  return `<path d="M0 0H${f1(20 * s)}Q${f1(7 * s)} ${f1(6 * s)} 0 ${f1(17 * s)}Z" fill="#e6f5ff" fill-opacity=".3"/><path d="${d}" fill="none" stroke="#4f86b5" stroke-opacity=".55" stroke-width="1.5" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f4fbff" stroke-width=".6" stroke-linecap="round"/>`;
}
/** Fougère de givre qui part d'un bord vers l'intérieur (axe +x) ; s : échelle. */
function fern(r, s) {
  let d = '';
  const arm = (x, y, deg, L, depth) => {
    const a = (deg * Math.PI) / 180;
    const ex = x + L * Math.cos(a);
    const ey = y + L * Math.sin(a);
    d += `M${f1(x)} ${f1(y)}L${f1(ex)} ${f1(ey)}`;
    if (depth > 0)
      for (const t of [0.35, 0.6, 0.82]) {
        const bx = x + L * t * Math.cos(a);
        const by = y + L * t * Math.sin(a);
        arm(bx, by, deg - 52 + r() * 8, L * (1 - t) * 0.6, depth - 1);
        arm(bx, by, deg + 52 - r() * 8, L * (1 - t) * 0.6, depth - 1);
      }
  };
  arm(0, 0, -14 + r() * 6, 34 * s, 2);
  arm(0, 0, 18 + r() * 6, 26 * s, 2);
  return `<path d="${d}" fill="none" stroke="#4f86b5" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f4fbff" stroke-width=".55" stroke-linecap="round"/>`;
}
const flakeD = (x, y, rr) => [0, 60, 120].map((deg) => {
  const a = (deg * Math.PI) / 180;
  return `M${f1(x - rr * Math.cos(a))} ${f1(y - rr * Math.sin(a))}L${f1(x + rr * Math.cos(a))} ${f1(y + rr * Math.sin(a))}`;
}).join('');
const snow = (rr) => `<path d="${flakeD(0, 0, rr)}" stroke="#7fb0d8" stroke-opacity=".5" stroke-width="1.1" stroke-linecap="round"/><path d="${flakeD(0, 0, rr)}" stroke="#f4fbff" stroke-width=".45" stroke-linecap="round"/>`;
const CORNERS = () => ['', 'translate(300 0) scale(-1 1)', `translate(300 ${H}) scale(-1 -1)`, `translate(0 ${H}) scale(1 -1)`];
function corners(s, t, step) {
  return CORNERS().map((tr, k) => `<g transform="${tr || 'translate(0 0)'}">${A('grow', { t, b: -(t - k * step) }, frost(s), true)}</g>`).join('');
}
function icicles(r, drips) {
  let body = '';
  const tips = [];
  for (let x = 12; x < 290; x += between(r, 7, 12)) {
    const len = between(r, 2.5, H > 60 ? 9 : 6);
    body += `M${f1(x - 1.7)} ${f1(H - 0.6)}L${f1(x + 1.7)} ${f1(H - 0.6)}L${f1(x + 0.2)} ${f1(H + len)}Z`;
    tips.push([x + 0.2, H + len]);
  }
  let out = `<path d="${body}" fill="url(#le-ice)" stroke="#5d8fb8" stroke-width=".35" stroke-linejoin="round"/>`;
  for (let k = 0; k < drips; k++) {
    const [x, y] = tips[Math.floor(((k + 0.5) / drips) * tips.length)];
    out += T(x, y, A('drip', { t: between(r, 2.6, 3.8), b: -r() * 3, y: 9 }, `<ellipse rx=".7" ry="1.1" fill="#eaf7ff" stroke="#5d8fb8" stroke-width=".3"/>`, true));
  }
  return out;
}

/* --- cire --- */
function waxBlob(rr) {
  const n = 14;
  return `M${Array.from({ length: n * 2 }, (_, k) => {
    const a = (k * Math.PI) / n;
    const q = rr * (k % 2 ? 0.9 : 1.04);
    return `${f1(q * Math.cos(a))} ${f1(q * Math.sin(a))}`;
  }).join('L')}Z`;
}
const seal = (rr) => `<path d="${waxBlob(rr)}" fill="#8e1f14" stroke="${INK}" stroke-width=".6"/><circle r="${f1(rr * 0.64)}" fill="none" stroke="#c4503a" stroke-width=".6"/>${star4(rr * 0.42, '#d9a441')}`;
const sealGlow = (rr) => `<circle r="${f1(rr * 2.3)}" fill="#ffcf6a" fill-opacity=".16"/><circle r="${f1(rr * 1.35)}" fill="#ffd98a" fill-opacity=".28"/>${star4(rr * 0.62, '#fff3c8')}`;
/** Sceau pendu sous le bord bas par deux rubans. */
const hanging = (x, rr, lit) => {
  const y = H + rr + 3;
  return `<path d="M${f1(x - 2.4)} ${f1(H - 1)}L${f1(x - 3.4)} ${f1(y)}L${f1(x - 1.2)} ${f1(y - 1)}Z" fill="#7e2313" stroke="${INK}" stroke-width=".4"/><path d="M${f1(x + 2.4)} ${f1(H - 1)}L${f1(x + 3.6)} ${f1(y)}L${f1(x + 1.2)} ${f1(y - 1)}Z" fill="#a8341f" stroke="${INK}" stroke-width=".4"/>${T(x, y, seal(rr) + (lit ?? ''))}`;
};
/** Grand sceau en creux dans le fond (cercles, couronne de traits, étoile à six branches). */
function sigilD(rr) {
  const tri = (rot) => `M${[0, 1, 2].map((k) => {
    const a = ((rot + k * 120 - 90) * Math.PI) / 180;
    return `${f1(rr * 0.78 * Math.cos(a))} ${f1(rr * 0.78 * Math.sin(a))}`;
  }).join('L')}Z`;
  let ticks = '';
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    ticks += `M${f1(Math.cos(a) * rr * 0.86)} ${f1(Math.sin(a) * rr * 0.86)}L${f1(Math.cos(a) * rr * 0.96)} ${f1(Math.sin(a) * rr * 0.96)}`;
  }
  return `<circle r="${rr}" fill="none" stroke="currentColor" stroke-width=".8"/><circle r="${f1(rr * 0.82)}" fill="none" stroke="currentColor" stroke-width=".5"/><path d="${ticks}${tri(0)}${tri(60)}" fill="none" stroke="currentColor" stroke-width=".6"/>`;
}

/* --- brume --- */
/** Banc de brume ; out : dehors, sur le fond crème de la page (teinte plus grise pour se voir). */
const bank = (cx, cy, rx, ry, op = 1, out = true) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#le-mist${out ? '-a' : ''})" opacity="${op}"/>`;

/* --- foudre --- */
function spots(n, i, r) {
  const out = [];
  for (let k = 0; k < n; k++) {
    let u = ((k + r() * 0.8) / n) * 2 * (W + H);
    if (u < W) out.push([u, i, 0, -1]);
    else if ((u -= W) < H) out.push([W - i, u, 1, 0]);
    else if ((u -= H) < W) out.push([W - u, H - i, 0, 1]);
    else out.push([i, H - (u - W), -1, 0]);
  }
  return out;
}
/** Décharge qui claque le long d'un bord, avec une fourche vers l'extérieur. */
function discharge(x, y, nx, ny, r) {
  let ux = -ny;
  let uy = nx;
  const n = 8;
  const ahead = ux > 0 ? W - x : ux < 0 ? x : uy > 0 ? H - y : y;
  const back = (ux ? W : H) - ahead;
  if (back > ahead) {
    ux = -ux;
    uy = -uy;
  }
  const step = Math.min(4 + r() * 3, (Math.max(ahead, back) - 4) / n);
  let d = `M${f1(x)} ${f1(y)}`;
  let fork = '';
  for (let i = 1; i <= n; i++) {
    const o = i === n ? 0 : (r() - 0.3) * 9;
    const px = x + ux * step * i + nx * o;
    const py = y + uy * step * i + ny * o;
    d += `L${f1(px)} ${f1(py)}`;
    if (i === 3) {
      let fx = px;
      let fy = py;
      fork = `M${f1(px)} ${f1(py)}`;
      for (let j = 0; j < 3; j++) {
        const out = 2.5 + r() * 3;
        fx += ux * step * 0.7 + nx * out;
        fy += uy * step * 0.7 + ny * out;
        fork += `L${f1(fx + (r() - 0.5) * 2)} ${f1(fy + (r() - 0.5) * 2)}`;
      }
    }
  }
  return d + fork;
}
/** Foudre d'un point à un autre, en zigzag, avec des fourches. */
function strike(x0, y0, x1, y1, r, jit = 8, forks = 1) {
  const n = 9;
  let d = `M${f1(x0)} ${f1(y0)}`;
  let fk = '';
  const pts2 = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t + (i < n ? (r() - 0.5) * jit : 0);
    const y = y0 + (y1 - y0) * t + (i < n ? (r() - 0.5) * jit * 0.5 : 0);
    d += `L${f1(x)} ${f1(y)}`;
    pts2.push([x, y]);
  }
  for (let k = 0; k < forks; k++) {
    let [fx, fy] = pts2[2 + Math.floor(r() * (n - 4))];
    const ang = Math.atan2(y1 - y0, x1 - x0) + (r() > 0.5 ? 0.7 : -0.7);
    fk += `M${f1(fx)} ${f1(fy)}`;
    for (let j = 0; j < 3; j++) {
      fx += Math.cos(ang) * between(r, 5, 9) + (r() - 0.5) * 3;
      fy += Math.sin(ang) * between(r, 5, 9) + (r() - 0.5) * 3;
      fk += `L${f1(fx)} ${f1(fy)}`;
    }
  }
  return d + fk;
}
const bolt = (d, name, t, b, core = 1.15, halo = 4.6) =>
  A(name, { t, b }, `<path d="${d}" fill="none" stroke="#8fc2ff" stroke-width="${halo}" stroke-opacity=".3" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f2f8ff" stroke-width="${core}" stroke-linejoin="round" stroke-linecap="round"/>`);
function edgeBolts(r, n) {
  return spots(n, 0, r).map(([x, y, nx, ny]) => bolt(discharge(x, y, nx, ny, r), 'bolt', between(r, 2.2, 4.4), -r() * 3)).join('');
}

/* --- runes --- */
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const rune = (r) => RUNES[Math.floor(r() * RUNES.length)];
const glyph = (ch, size, fill = '#e6d4ff', op = 1) =>
  `<text text-anchor="middle" dominant-baseline="central" font-family="serif" font-size="${f1(size)}" fill="${fill}" fill-opacity="${op}" stroke="#1d0b33" stroke-opacity=".75" stroke-width="${f1(size * 0.16)}" paint-order="stroke" stroke-linejoin="round">${ch}</text>`;
let uid = 0;
/** Anneau de runes qui tourne autour du cadre (contour parcouru deux fois : la boucle est sans couture). */
function runeRing(i, size, dur, rev, fill, op) {
  const P = pts(i);
  const seq = [...P, ...P, P[0]];
  let L = 0;
  for (let k = 0; k < 8; k++) L += Math.hypot(P[(k + 1) % 8][0] - P[k][0], P[(k + 1) % 8][1] - P[k][1]);
  const n = Math.round(L / (size * 1.5));
  const r = rng(n * 13 + size * 10);
  const txt = Array.from({ length: n }, () => rune(r)).join('');
  const id = `le-rr-${++uid}`;
  return `<path id="${id}" d="M${seq.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}" fill="none"/>${A('breathe', { t: dur / 4, lo: 0.55 }, `<text font-family="serif" font-size="${size}" fill="${fill}" fill-opacity="${op}" stroke="#1d0b33" stroke-opacity=".8" stroke-width="1.1" paint-order="stroke" stroke-linejoin="round"><textPath href="#${id}" textLength="${f1(L)}" lengthAdjust="spacing">${txt}<animate attributeName="startOffset" values="${rev ? `${f1(L)};0` : `0;${f1(L)}`}" dur="${dur}s" repeatCount="indefinite"/></textPath></text>`)}`;
}
/** Cercle de glyphes (anneau de runes) centré à l'origine, qui tourne. */
function runeCircle(r, R, size, n, t, rev, fill) {
  let g = '';
  for (let k = 0; k < n; k++) g += `<g transform="rotate(${f1((360 * k) / n)}) translate(0 ${f1(-R)})">${glyph(rune(r), size, fill, 0.95)}</g>`;
  return A('spin', { t, rot: rev ? '-360deg' : '360deg' }, g, true);
}
const hexagram = (rr) => {
  const tri = (rot) => `M${[0, 1, 2].map((k) => {
    const a = ((rot + k * 120 - 90) * Math.PI) / 180;
    return `${f1(rr * Math.cos(a))} ${f1(rr * Math.sin(a))}`;
  }).join('L')}Z`;
  return `<path d="${tri(0)}${tri(60)}" fill="none" stroke="#e6d4ff" stroke-width=".7"/>`;
};
/** Glyphes qui se détachent et montent en s'éteignant. */
function risingGlyphs(r, n, x0, x1, y0, y1, dy, size = 5) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const life = between(r, 3.2, 5);
    out += A('rise', { t: life, b: -r() * life, x: (r() - 0.5) * 8, y: -between(r, ...dy) }, T(between(r, x0, x1), between(r, y0, y1), glyph(rune(r), size * between(r, 0.8, 1.15), pick(r, ['#e6d4ff', '#bfe3ff', '#f4ecff']))));
  }
  return out;
}
/** Ligne de runes gravées dans le fond, qui s'allument en vague de gauche à droite. */
function runeWave(r, x0, x1, y, step, size, t, name = 'on') {
  let out = '';
  for (let x = x0, k = 0; x <= x1; x += step, k++) {
    const dim = x > 128 && x < 292; // derrière le nom et les médailles : plus discret
    out += A(name, { t, b: name === 'write' ? k * 0.28 : k * 0.12 - t, lo: 0.12 }, T(x, y, glyph(rune(r), size, '#d9c2ff', dim ? 0.55 : 1)));
  }
  return out;
}

/* --- ailes --- */
function wing(rear = false) {
  const feather = (L, a, w) => `<g transform="rotate(${a})"><path d="M0 0C${f1(-L * 0.3)} ${-w} ${f1(-L * 0.78)} ${f1(-w * 0.9)} ${-L} 0C${f1(-L * 0.78)} ${f1(w * 0.7)} ${f1(-L * 0.3)} ${f1(w * 0.8)} 0 0Z" fill="${rear ? '#b98222' : 'url(#le-gold)'}" stroke="${INK}" stroke-width=".55"/><path d="M-2 0H${f1(-L * 0.9)}" stroke="#8f6012" stroke-width=".35"/></g>`;
  return `${[[20, 64, 2.6], [26, 50, 2.9], [31, 36, 3.1], [33, 22, 3.2], [30, 8, 3], [24, -6, 2.6]].map(([L, a, w]) => feather(L, a, w)).join('')}
    <path d="M3 3C-3 -6 -10 -12 -19 -14C-16 -9 -16 -5 -18 -1C-11 0 -4 2 3 6Z" fill="${rear ? '#d9c08a' : '#fbf4e4'}" stroke="${INK}" stroke-width=".6"/><path d="M-4 -4C-8 -6 -11 -8 -14 -11M-5 0C-9 -1 -12 -2 -15 -4" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width=".5"/>`;
}
/** Paire d'ailes aux flancs ; flap : [durée, angle haut, angle bas] ou null (immobiles). */
function wings(s, flap, rear = false, y = 0.52, b = 0) {
  const w = wing(rear);
  const g = flap ? A('flap', { t: flap[0], b, r0: `${flap[1]}deg`, r1: `${flap[2]}deg` }, w, true) : w;
  return `${T(1, H * y, g, `scale(${s})`)}${T(299, H * y, g, `scale(${-s} ${s})`)}`;
}
const featherShape = `<g transform="rotate(24)"><path d="M0 -4.2C1.7 -1.6 1.5 2 0 4.4C-1.5 2 -1.7 -1.6 0 -4.2Z" fill="#fbf1d6" stroke="#b98222" stroke-width=".4"/><path d="M0 -3.6V5.4" stroke="#b98222" stroke-width=".35"/></g>`;
function feathers(r, n, o) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const life = between(r, ...o.life);
    out += A('fall', { t: life, b: -r() * life, x: (r() - 0.5) * 22, y: between(r, ...o.dy) }, T(between(r, o.x0, o.x1), between(r, o.y0, o.y1), A('flip', { t: between(r, 1.6, 2.6), b: -r() * 2 }, featherShape, true), `scale(${f1(between(r, 0.7, 1.05))})`));
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Les effets, quatre niveaux chacun                                   */
/* ------------------------------------------------------------------ */
// Un niveau : { where: 'autour' | 'dessus', need: id de RULES, m: débord (unités), side?: débord sur les flancs,
//   blend?: fondu du calque « par-dessus » ('screen' par défaut), draw: () => ({ back, around, over, field }) }.

const EFFECTS = [
  {
    id: 'braises',
    name: 'Braises',
    line: 'Des escarbilles qui montent d’un lit de charbons. Plus le niveau monte, plus le feu gagne la bannière.',
    levels: [
      { where: 'autour', need: 'x-hot', m: 14, draw: () => {
        const r = rng(9);
        return { around: `${A('breathe', { t: 2.6, lo: 0.4 }, `<path d="M12 ${H + 0.5}H288" stroke="#ff5a1a" stroke-width="6" stroke-opacity=".16" stroke-linecap="round"/><path d="M16 ${H - 0.4}H284" stroke="#ffa04a" stroke-width="1.6" stroke-opacity=".5" stroke-linecap="round"/>`)}${embers(r, 7, { x0: 14, x1: 286, y0: H + 1, y1: H + 4, life: [2, 3.2], s: [0.6, 0.9], dy: [8, 14], dx: 6 })}` };
      } },
      { where: 'dessus', need: 'x-streak3', m: 12, draw: () => {
        const r = rng(21);
        return {
          field: A('breathe', { t: 3.2, lo: 0.45 }, `<rect x="0" y="${f1(H * 0.45)}" width="300" height="${f1(H * 0.55)}" fill="url(#le-hearth)"/>`),
          around: `<path d="M12 ${H + 0.5}H288" stroke="#ff5a1a" stroke-width="5" stroke-opacity=".18" stroke-linecap="round"/>`,
          over: embers(r, 13, { x0: 8, x1: 292, y0: H - 2, y1: H + 3, life: [3, 4.6], s: [0.6, 1], dy: [H * 0.7, H + 8], dx: 16 }),
        };
      } },
      { where: 'autour', need: 'tr700', m: 20, draw: () => {
        const r = rng(33);
        return {
          around: `${A('breathe', { t: 3, lo: 0.5 }, `<ellipse cx="150" cy="${H + 4}" rx="150" ry="8" fill="url(#le-hearth-r)"/>`)}${coals(r, H + 1.5)}${cracks(r)}
            ${embers(r, 10, { x0: -10, x1: 0, y0: H * 0.6, y1: H + 4, life: [2.6, 3.8], s: [0.6, 1], dy: [H * 0.6, H + 14], dx: 6 })}
            ${embers(r, 10, { x0: 300, x1: 310, y0: H * 0.6, y1: H + 4, life: [2.6, 3.8], s: [0.6, 1], dy: [H * 0.6, H + 14], dx: 6 })}
            ${embers(r, 6, { x0: 20, x1: 280, y0: H + 2, y1: H + 5, life: [1.8, 2.6], s: [0.6, 0.9], dy: [7, 12], dx: 8 })}
            ${sparks(r, 7, 20, 280, -0.5, [9, 16])}`,
        };
      } },
      { where: 'dessus', need: 'c-heroic', m: 22, draw: () => {
        const r = rng(47);
        const big = Array.from({ length: 4 }, (_, k) => {
          const life = between(r, 4.4, 5.6);
          return A('rise', { t: life, b: -k * 1.3, x: (r() - 0.5) * 20, y: -(H + 14) }, T(30 + k * 72 + r() * 20, H + 2, A('pulse', { t: 0.7, b: -r() }, ember(1.6, '#ffc04a'), true)));
        }).join('');
        let ash = '';
        for (let k = 0; k < 6; k++) {
          const life = between(r, 5, 7);
          ash += A('fall', { t: life, b: -r() * life, x: 14, y: H + 10 }, T(between(r, 10, 290), -4, `<path d="M-1.3 -.7L1 -1.1L1.4 .8L-.9 1.2Z" fill="#8a7a74" fill-opacity=".8"/>`));
        }
        return {
          field: `${A('breathe', { t: 2.8, lo: 0.5 }, `<rect x="0" y="${f1(H * 0.3)}" width="300" height="${f1(H * 0.7)}" fill="url(#le-hearth)"/>`)}${A('breathe', { t: 4.1, b: -1.4, lo: 0.3 }, `<ellipse cx="80" cy="${H}" rx="110" ry="${f1(H * 0.6)}" fill="url(#le-hearth-r)"/>`)}`,
          around: `${A('breathe', { t: 3, lo: 0.5 }, `<ellipse cx="150" cy="${H + 4}" rx="155" ry="9" fill="url(#le-hearth-r)"/>`)}${coals(r, H + 1.5)}${cracks(r)}${sparks(r, 9, 10, 290, -0.5, [10, 20])}
            ${embers(r, 4, { x0: -10, x1: 0, y0: H * 0.5, y1: H + 4, life: [2.6, 3.6], s: [0.6, 1], dy: [H * 0.6, H + 16], dx: 6 })}${embers(r, 4, { x0: 300, x1: 310, y0: H * 0.5, y1: H + 4, life: [2.6, 3.6], s: [0.6, 1], dy: [H * 0.6, H + 16], dx: 6 })}`,
          over: `${embers(r, 14, { x0: 6, x1: 294, y0: H - 2, y1: H + 4, life: [3, 4.4], s: [0.7, 1.15], dy: [H * 0.8, H + 14], sway: 6 })}${big}${ash}`,
        };
      } },
    ],
  },
  {
    id: 'braises2',
    name: 'Braises, autre veine',
    line: 'Le même feu, autrement : des étincelles qui sautent, des cendres qui volent, et au bout un brasier dans le fond.',
    levels: [
      { where: 'autour', need: 'c-fight', m: 18, draw: () => {
        const r = rng(5);
        const at = (k) => (k % 3 === 0 ? [4, H - 2, -1] : k % 3 === 1 ? [296, H - 2, 1] : [40 + ((k * 53) % 220), H - 0.5, k % 2 ? 1 : -1]);
        return { around: `${A('breathe', { t: 2.4, lo: 0.4 }, `<path d="M6 ${H - 0.5}H294" stroke="#ff7a2a" stroke-width="2" stroke-opacity=".35" stroke-linecap="round"/>`)}${hops(r, 7, at)}` };
      } },
      { where: 'dessus', need: 'x-table5', m: 10, blend: 'normal', draw: () => {
        const r = rng(14);
        let out = '';
        for (let k = 0; k < 12; k++) {
          const life = between(r, 4.5, 7);
          const s = between(r, 0.8, 1.3);
          const shape = `<path d="M${f1(-1.6 * s)} ${f1(-0.6 * s)}L${f1(0.9 * s)} ${f1(-1.4 * s)}L${f1(1.7 * s)} ${f1(0.7 * s)}L${f1(-0.8 * s)} ${f1(1.3 * s)}Z" fill="#3d2c26" stroke="#ff8a3a" stroke-width=".55" stroke-linejoin="round"/>`;
          out += A('fall', { t: life, b: -r() * life, x: between(r, 30, 55), y: H + 8 }, T(between(r, -30, 260), between(r, -6, -1), A('flip', { t: between(r, 1.2, 2), b: -r() * 2 }, shape, true)));
        }
        return {
          field: A('breathe', { t: 3.4, lo: 0.3 }, `<rect x="0" y="${f1(H * 0.6)}" width="300" height="${f1(H * 0.4)}" fill="url(#le-hearth)"/>`),
          over: out,
        };
      } },
      { where: 'autour', need: 'w25', m: 18, draw: () => {
        const r = rng(28);
        let seg = '';
        const segs = [];
        for (let k = 0; k < 8; k++) {
          const x = 12 + k * 36 + r() * 10;
          const top = k % 2 === 0;
          const y = top ? 0.9 : H - 0.9;
          let d = `M${f1(x)} ${f1(y)}`;
          let px = x;
          for (let j = 0; j < 4; j++) {
            px += between(r, 3, 6);
            d += `L${f1(px)} ${f1(y + (r() - 0.5) * 1.6)}`;
          }
          segs.push(A('on', { t: 4, b: k * 0.35 - 4, lo: 0.15 }, `<path d="${d}" fill="none" stroke="#ff5a1a" stroke-width="2.6" stroke-opacity=".4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffd27a" stroke-width=".75" stroke-linecap="round"/>`));
        }
        seg = segs.join('');
        const soot = [[0, 0], [300, 0], [300, H], [0, H]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="7" fill="#1a0c08" fill-opacity=".35"/>`).join('');
        const at = (k) => [[3, 2, -1], [297, 2, 1], [3, H - 2, -1], [297, H - 2, 1]][k % 4];
        return { around: `${soot}${seg}${A('breathe', { t: 3, lo: 0.4 }, `<ellipse cx="150" cy="${H + 3}" rx="140" ry="6" fill="url(#le-hearth-r)"/>`)}${hops(r, 8, at)}${sparks(r, 5, 30, 270, -0.5, [8, 14])}` };
      } },
      { where: 'dessus', need: 'g100', m: 22, draw: () => {
        const r = rng(61);
        let fl = '';
        for (let x = 6, k = 0; x < 296; x += between(r, 14, 20), k++) {
          const textZone = x > 128 && x < 292;
          const h = textZone ? between(r, H * 0.14, H * 0.24) : between(r, H * 0.3, H * 0.55);
          const w = between(r, 7, 11);
          fl += T(x, H - 1.5, A('flick', { t: between(r, 0.7, 1.1), b: -r() }, tongue(w, h), true));
        }
        const at = (k) => [10 + ((k * 41) % 280), H - 2, k % 2 ? 1 : -1];
        return {
          field: `${A('breathe', { t: 2.6, lo: 0.55 }, `<rect x="0" y="${f1(H * 0.25)}" width="300" height="${f1(H * 0.75)}" fill="url(#le-hearth)"/>`)}<g opacity=".85">${fl}</g>`,
          around: `${A('breathe', { t: 3, lo: 0.5 }, `<ellipse cx="150" cy="${H + 4}" rx="155" ry="9" fill="url(#le-hearth-r)"/>`)}${coals(r, H + 1.5)}${sparks(r, 7, 10, 290, -0.5, [10, 20])}`,
          over: `${embers(r, 10, { x0: 6, x1: 294, y0: H - 4, y1: H + 2, life: [2.8, 4], s: [0.7, 1.1], dy: [H * 0.8, H + 14], sway: 6 })}${hops(r, 6, at)}`,
        };
      } },
    ],
  },
  {
    id: 'arcanes',
    name: 'Arcanes',
    line: 'Le cercle de runes qui tourne autour du cadre. Plus haut, les runes s’allument dans le fond, puis un cercle magique s’ouvre derrière l’écu.',
    levels: [
      { where: 'autour', need: 'w10', m: 16, draw: () => ({ around: runeRing(-8.5, 6, 30, false, '#e6d4ff', 0.85) }) },
      { where: 'dessus', need: 'w25', m: 8, draw: () => {
        const r = rng(71);
        return {
          field: `${A('breathe', { t: 4.4, lo: 0.35 }, `<ellipse cx="26" cy="${H / 2}" rx="40" ry="${f1(H * 0.7)}" fill="url(#le-violet)"/>`)}${runeWave(r, 12, 288, H / 2, 14, H > 60 ? 9 : 7, 5)}`,
          around: rim(-0.6, '#b98aff', 1.6, 0.35),
        };
      } },
      { where: 'autour', need: 'c-act', m: 22, draw: () => {
        const r = rng(83);
        return {
          around: `${A('breathe', { t: 4.2, lo: 0.3 }, rim(-2.5, '#b98aff', 5, 0.18))}${runeRing(-11.5, 6.4, 26, false, '#e6d4ff', 0.9)}${runeRing(-4.6, 4.2, 18, true, '#bfe3ff', 0.75)}
            ${risingGlyphs(r, 5, 20, 280, -14, -8, [8, 14], 4.6)}${risingGlyphs(r, 3, -16, -8, H * 0.3, H, [H * 0.4, H * 0.7], 4.6)}`,
        };
      } },
      { where: 'dessus', need: 'c-heroic', m: 22, draw: () => {
        const r = rng(97);
        const R = H * 0.44;
        return {
          field: `${A('breathe', { t: 4, lo: 0.4 }, `<ellipse cx="72" cy="${H / 2}" rx="${f1(R * 2.2)}" ry="${f1(R * 1.6)}" fill="url(#le-violet)"/>`)}
            ${T(72, H / 2, `<circle r="${f1(R + 3.6)}" fill="none" stroke="#c9a2ff" stroke-width=".6" stroke-opacity=".7"/><circle r="${f1(R - 3.6)}" fill="none" stroke="#c9a2ff" stroke-width=".5" stroke-opacity=".6"/>${runeCircle(r, R, H > 60 ? 6 : 4.6, 18, 40, false, '#e6d4ff')}${runeCircle(r, R * 0.6, H > 60 ? 4.6 : 3.6, 12, 28, true, '#bfe3ff')}${A('breathe', { t: 3.2, lo: 0.4 }, hexagram(R * 0.42))}`)}
            ${runeWave(r, 150, 288, H * 0.82, 14, H > 60 ? 6.5 : 5, 5)}`,
          around: `${runeRing(-11.5, 6.4, 26, false, '#e6d4ff', 0.9)}${runeRing(-4.6, 4.2, 18, true, '#bfe3ff', 0.75)}`,
          over: risingGlyphs(r, 8, 10, 290, H * 0.6, H + 4, [H * 0.7, H + 10], 5.4),
        };
      } },
    ],
  },
  {
    id: 'arcanes2',
    name: 'Arcanes, autre veine',
    line: 'Des runes qui s’allument sans tourner : glyphes, écriture, couronne, puis une constellation dans le fond.',
    levels: [
      { where: 'autour', need: 'tr450', m: 14, draw: () => {
        const r = rng(101);
        let out = '';
        for (let k = 0; k < 10; k++) {
          const top = k % 2 === 0;
          out += T(18 + k * 29 + r() * 6, top ? -6 : H + 6, A('glyph', { t: between(r, 3.2, 4.8), b: -r() * 4 }, glyph(rune(r), 6.4), true));
        }
        return { around: out };
      } },
      { where: 'dessus', need: 'b25', m: 8, draw: () => {
        const r = rng(113);
        return {
          field: `${A('breathe', { t: 4.5, lo: 0.3 }, `<rect x="0" y="${f1(H - 16)}" width="300" height="16" fill="url(#le-violet-b)"/>`)}${runeWave(r, 14, 286, H - 8, 16, H > 60 ? 8 : 6.4, 9, 'write')}`,
        };
      } },
      { where: 'autour', need: 'c-won', m: 20, draw: () => {
        const r = rng(127);
        const groups = Array.from({ length: 6 }, () => '');
        for (let x = 10; x <= 290; x += 13) {
          const g = Math.min(5, Math.floor(Math.abs(x - 150) / 25));
          groups[g] += T(x, -6, glyph(rune(r), 6.2)) + T(x, H + 6, glyph(rune(r), 6.2));
        }
        return {
          around: `${A('breathe', { t: 4, lo: 0.3 }, rim(-1.5, '#b98aff', 4, 0.2))}${groups.map((g, k) => A('on', { t: 4, b: k * 0.22 - 4, lo: 0.2 }, g)).join('')}${risingGlyphs(r, 6, 20, 280, -8, -4, [8, 14], 4.4)}`,
        };
      } },
      { where: 'dessus', need: 'w50', m: 18, draw: () => {
        const r = rng(131);
        const N = [[16, 0.3], [46, 0.78], [96, 0.18], [124, 0.72], [176, 0.14], [214, 0.86], [252, 0.22], [286, 0.7]].map(([x, y]) => [x, y * H]);
        const link = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [0, 2], [4, 6]];
        const lines = link.map(([a, b], k) => A('on', { t: 6, b: k * 0.45 - 6, lo: 0.15 }, `<path d="M${f1(N[a][0])} ${f1(N[a][1])}L${f1(N[b][0])} ${f1(N[b][1])}" stroke="#d9c2ff" stroke-width=".7" stroke-opacity=".8"/>`)).join('');
        const nodes = N.map(([x, y], k) => T(x, y, A('glyph', { t: 6, b: k * 0.45 - 6 }, `<circle r="5.5" fill="url(#le-violet)"/>${glyph(rune(r), H > 60 ? 7 : 5.6)}`, true))).join('');
        return {
          field: `${A('breathe', { t: 5, lo: 0.3 }, `<rect width="300" height="${H}" fill="url(#le-violet-b)" opacity=".5"/>`)}${lines}${nodes}`,
          around: runeRing(-9, 6, 28, false, '#e6d4ff', 0.85),
          over: risingGlyphs(r, 6, 10, 290, H * 0.5, H + 2, [H * 0.6, H + 8], 5),
        };
      } },
    ],
  },
  {
    id: 'lueur',
    name: 'Lueur dorée',
    line: 'Une lumière d’or qui respire au bord du cadre, puis une auréole de rayons et des rais qui traversent la plaque.',
    levels: [
      { where: 'autour', need: 'tr400', m: 7, draw: () => ({ around: A('breathe', { t: 4.8, lo: 0.3 }, rim(-2, '#ffcf6a', 4.5, 0.22) + rim(-0.4, '#ffe6a6', 1.4, 0.55)) }) },
      { where: 'dessus', need: 'tr500', m: 7, draw: () => ({
        field: `${A('breathe', { t: 5.4, lo: 0.4 }, `<ellipse cx="78" cy="${f1(H * 0.6)}" rx="80" ry="${f1(H * 0.8)}" fill="url(#le-warm)"/>`)}${A('breathe', { t: 5.4, b: -2.7, lo: 0.2 }, rim(4, '#ffe6a0', 3, 0.35))}`,
        around: `${rim(-0.4, '#ffe6a6', 1.2, 0.4)}${glint(6, 3, 3.6, 3.8, 0)}${glint(294, H - 3, 3.6, 3.8, -1.3)}${glint(150, -1, 3, 3.8, -2.6)}`,
      }) },
      { where: 'autour', need: 'tr600', m: 18, draw: () => {
        const r = rng(3);
        return {
          back: aureole(r, 14),
          around: `${A('breathe', { t: 4.8, lo: 0.35 }, rim(-1.5, '#ffd98a', 3.4, 0.3))}${[[2, 2], [298, 2], [298, H - 2], [2, H - 2]].map(([x, y], k) => glint(x, y, 4.2, 4.4, -k * 1.1)).join('')}`,
        };
      } },
      { where: 'dessus', need: 'tr1000', m: 22, draw: () => {
        const r = rng(4);
        let motes = '';
        for (let k = 0; k < 10; k++) {
          const life = between(r, 5, 8);
          motes += A('rise', { t: life, b: -r() * life, x: (r() - 0.5) * 10, y: -between(r, H * 0.5, H * 0.9) }, T(between(r, 8, 292), between(r, H * 0.5, H), flake(between(r, 0.4, 0.7), '#fff2c0')));
        }
        return {
          back: aureole(r, 19, 0.6),
          field: A('breathe', { t: 5, lo: 0.5 }, `<ellipse cx="78" cy="${f1(H * 0.55)}" rx="90" ry="${f1(H * 0.85)}" fill="url(#le-warm)"/>`),
          around: `${A('breathe', { t: 4.8, lo: 0.4 }, rim(-1.5, '#ffd98a', 3.6, 0.34))}${[[2, 2], [298, 2], [298, H - 2], [2, H - 2], [150, -1.5], [150, H + 1.5]].map(([x, y], k) => glint(x, y, 4.6, 4.4, -k * 0.75)).join('')}`,
          over: `${shafts(r, 3)}${motes}`,
        };
      } },
    ],
  },
  {
    id: 'poussiere',
    name: 'Poussière d’or',
    line: 'Des paillettes d’or qui tombent : d’abord du cadre, puis à travers la plaque, jusqu’à une vraie pluie d’or.',
    levels: [
      { where: 'autour', need: 'g25', m: 14, draw: () => {
        const r = rng(12);
        return { around: `${dust(r, 7, { x0: 16, x1: 284, y0: H - 0.5, y1: H + 1, life: [2.6, 4], s: [0.5, 0.8], dy: [8, 12] })}${glint(40, H - 1, 2.6, 4, 0)}${glint(160, -0.5, 2.6, 4, -1.4)}${glint(262, H - 1, 2.6, 4, -2.8)}` };
      } },
      { where: 'dessus', need: 'b10', m: 10, draw: () => {
        const r = rng(13);
        return {
          over: dust(r, 14, { x0: 6, x1: 294, y0: -4, y1: 2, life: [5, 8], s: [0.5, 0.85], dy: [H + 2, H + 8], dx: 14 }),
          around: `${glint(8, 2, 2.8, 4, 0)}${glint(292, 2, 2.8, 4, -1.3)}${glint(150, H, 2.8, 4, -2.6)}`,
        };
      } },
      { where: 'autour', need: 'x-turn1500', m: 16, draw: () => {
        const r = rng(15);
        return {
          around: `${A('breathe', { t: 3.6, lo: 0.4 }, `<ellipse cx="150" cy="${H + 2.5}" rx="140" ry="4" fill="url(#le-gilt-r)"/>`)}
            ${dust(r, 8, { x0: -13, x1: -3, y0: -12, y1: -4, life: [4, 6], s: [0.5, 0.85], dy: [H + 14, H + 22], dx: 4 })}
            ${dust(r, 8, { x0: 303, x1: 313, y0: -12, y1: -4, life: [4, 6], s: [0.5, 0.85], dy: [H + 14, H + 22], dx: 4 })}
            ${dust(r, 6, { x0: 16, x1: 284, y0: H, y1: H + 1, life: [2.6, 3.6], s: [0.5, 0.8], dy: [9, 13] })}
            ${[[2, 2], [298, 2], [298, H - 2], [2, H - 2]].map(([x, y], k) => glint(x, y, 3.4, 4.2, -k * 1.05)).join('')}`,
        };
      } },
      { where: 'dessus', need: 'w50', m: 16, draw: () => {
        const r = rng(16);
        return {
          over: `${A('sweep', { t: 7, x0: -60, x1: 360, hi: 0.9 }, `<path d="M-30 -6H-6L-40 ${H + 6}H-64Z" fill="#fff1c4" fill-opacity=".22"/>`)}${dust(r, 18, { x0: 0, x1: 300, y0: -10, y1: 0, life: [4, 7], s: [0.45, 1], dy: [H + 8, H + 16], dx: 16, glint: true })}`,
          around: `${A('breathe', { t: 3.6, lo: 0.45 }, `<ellipse cx="150" cy="${H + 2.5}" rx="145" ry="4.5" fill="url(#le-gilt-r)"/>`)}
            ${dust(r, 4, { x0: -13, x1: -3, y0: -12, y1: -4, life: [4, 6], s: [0.5, 0.85], dy: [H + 14, H + 22], dx: 4 })}
            ${dust(r, 4, { x0: 303, x1: 313, y0: -12, y1: -4, life: [4, 6], s: [0.5, 0.85], dy: [H + 14, H + 22], dx: 4 })}
            ${dust(r, 5, { x0: 16, x1: 284, y0: H, y1: H + 1, life: [2.6, 3.6], s: [0.5, 0.8], dy: [9, 13] })}
            ${[[2, 2], [298, 2], [298, H - 2], [2, H - 2]].map(([x, y], k) => glint(x, y, 4, 4.2, -k * 1.05)).join('')}`,
        };
      } },
    ],
  },
  {
    id: 'givre',
    name: 'Givre',
    line: 'Le froid prend les coins du cadre, puis des stalactites, puis gagne le verre entier sous la neige.',
    levels: [
      { where: 'autour', need: 'x-clean', m: 10, draw: () => ({ around: `${A('breathe', { t: 5, lo: 0.4 }, rim(-0.8, '#bfe3ff', 2.6, 0.3))}${corners(H > 60 ? 0.55 : 0.42, 8, 2)}` }) },
      { where: 'dessus', need: 'b3', m: 10, draw: () => {
        return {
          field: A('breathe', { t: 6, lo: 0.4 }, `<rect width="300" height="${H}" fill="url(#le-frost-h)"/>`),
          over: corners(H > 60 ? 1.25 : 0.9, 10, 2.5),
          around: [[60, H * 0.3], [110, H * 0.8], [240, H * 0.25], [200, H * 0.75]].map(([x, y], k) => glint(x, y, 2.4, 4, -k, '#eaf7ff')).join(''),
        };
      } },
      { where: 'autour', need: 'x-crush', m: 16, draw: () => {
        const r = rng(43);
        return {
          around: `${A('breathe', { t: 5, lo: 0.4 }, rim(-0.8, '#bfe3ff', 3, 0.3))}${icicles(r, 5)}${corners(H > 60 ? 0.55 : 0.42, 8, 2)}${[[30, H + 4], [150, H + 6], [250, H + 4]].map(([x, y], k) => glint(x, y, 2.2, 3.6, -k * 1.2, '#eaf7ff')).join('')}`,
        };
      } },
      { where: 'dessus', need: 'c-won', m: 16, draw: () => {
        const r = rng(45);
        const s = H > 60 ? 1 : 0.7;
        const ferns = [[0, H * 0.32, 1], [0, H * 0.74, 1], [300, H * 0.28, -1], [300, H * 0.7, -1], [96, 0, 0], [200, H, 0]].map(([x, y, dir], k) => {
          const tr = dir === 1 ? '' : dir === -1 ? 'scale(-1 1)' : y === 0 ? 'rotate(90)' : 'rotate(-90)';
          return T(x, y, A('grow', { t: 12, b: -(12 - k * 0.8) }, fern(r, s * (dir ? 1.25 : 0.7)), true), tr);
        }).join('');
        let flakes = '';
        for (let k = 0; k < 10; k++) {
          const life = between(r, 6, 9);
          flakes += A('fall', { t: life, b: -r() * life, x: (r() - 0.5) * 18, y: H + 10 }, T(between(r, 4, 296), -5, snow(between(r, 1.3, 2.3))));
        }
        return {
          field: A('breathe', { t: 6, lo: 0.55 }, `<rect width="300" height="${H}" fill="url(#le-frost-h)"/>`),
          over: `${ferns}${flakes}`,
          around: `${A('breathe', { t: 5, lo: 0.45 }, rim(-0.8, '#bfe3ff', 3.4, 0.34))}${icicles(r, 5)}${[[2, 2], [298, 2], [150, H + 6], [60, H + 4]].map(([x, y], k) => glint(x, y, 2.6, 3.8, -k * 0.9, '#eaf7ff')).join('')}`,
        };
      } },
    ],
  },
  {
    id: 'sceaux',
    name: 'Sceaux',
    line: 'Des sceaux de cire pendus au cadre, qui s’allument. Au dernier niveau, un grand sceau frappe la plaque et allume les autres.',
    levels: [
      { where: 'autour', need: 'tr450', m: 18, draw: () => {
        const rr = H > 60 ? 5 : 4.2;
        return { around: hanging(150, rr, A('breathe', { t: 3.6, lo: 0.25 }, sealGlow(rr))) };
      } },
      { where: 'dessus', need: 'c-boss', m: 18, blend: 'normal', draw: () => {
        const rr = H > 60 ? 5 : 4.2;
        return {
          field: A('breathe', { t: 5, lo: 0.15, hi: 0.6 }, T(180, H / 2, `<g color="#ffd98a">${sigilD(H * 0.42)}</g>`)),
          around: hanging(150, rr, A('breathe', { t: 3.6, lo: 0.25 }, sealGlow(rr))),
          over: T(8, H - 8, `${seal(H > 60 ? 4.4 : 3.6)}${A('breathe', { t: 3.6, b: -1.8, lo: 0.2 }, sealGlow(H > 60 ? 4.4 : 3.6))}`),
        };
      } },
      { where: 'autour', need: 'c-act', m: 20, draw: () => {
        const rr = H > 60 ? 4.6 : 3.8;
        const xs = [40, 95, 150, 205, 260];
        return {
          around: `${xs.map((x, k) => hanging(x, rr, A('on', { t: 6, b: k * 0.9 - 6, lo: 0.05 }, sealGlow(rr)))).join('')}
            ${[[-0.5, H / 2, 5], [300.5, H / 2, 6]].map(([x, y, k]) => T(x, y, `${seal(rr)}${A('on', { t: 6, b: k * 0.9 - 6, lo: 0.05 }, sealGlow(rr))}`)).join('')}`,
        };
      } },
      { where: 'dessus', need: 'c-won', m: 22, blend: 'normal', draw: () => {
        const rr = H > 60 ? 4.6 : 3.8;
        const R = H > 60 ? 11 : 8;
        const xs = [40, 95, 150, 205, 260];
        let rays = '';
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          rays += `M${f1(Math.cos(a) * R * 1.2)} ${f1(Math.sin(a) * R * 1.2)}L${f1(Math.cos(a + 0.06) * R * 2.6)} ${f1(Math.sin(a + 0.06) * R * 2.6)}L${f1(Math.cos(a - 0.06) * R * 2.6)} ${f1(Math.sin(a - 0.06) * R * 2.6)}Z`;
        }
        return {
          field: A('on', { t: 7, b: -6.6, lo: 0.08 }, T(180, H / 2, `<g color="#ffd98a">${sigilD(H * 0.42)}</g>`)),
          over: T(28, H / 2, `${A('on', { t: 7, b: -6.6, lo: 0 }, `<path d="${rays}" fill="#ffe3a0" fill-opacity=".55"/>`)}${A('ring', { t: 7 }, `<circle r="${R}" fill="none" stroke="#ffd98a" stroke-width="1.2"/>`, true)}${A('stamp', { t: 7 }, `${seal(R)}<circle r="${f1(R * 0.36)}" fill="none" stroke="#e8b94a" stroke-width=".7"/>`, true)}`),
          around: `${xs.map((x, k) => hanging(x, rr, A('on', { t: 7, b: 0.5 + k * 0.3 - 7, lo: 0.05 }, sealGlow(rr)))).join('')}
            ${[[-0.5, H / 2, 0], [300.5, H / 2, 5]].map(([x, y, k]) => T(x, y, `${seal(rr)}${A('on', { t: 7, b: 0.5 + k * 0.3 - 7, lo: 0.05 }, sealGlow(rr))}`)).join('')}`,
        };
      } },
    ],
  },
  {
    id: 'brume',
    name: 'Brume de lande',
    line: 'Une brume qui traîne au pied de la bannière, puis monte aux flancs et finit par passer devant.',
    levels: [
      { where: 'autour', need: 'g50', m: 14, draw: () => ({ around: `${A('drift', { t: 13, x0: -14, x1: 14 }, bank(80, H + 3, 90, 9, 0.9))}${A('drift', { t: 17, x0: 12, x1: -12 }, bank(225, H + 4, 95, 9, 0.9))}` }) },
      { where: 'dessus', need: 'b25', m: 10, blend: 'normal', draw: () => ({
        over: `${A('drift', { t: 22, x0: -70, x1: 70 }, bank(80, H * 0.78, 110, H * 0.26, 0.55, false))}${A('drift', { t: 27, x0: 60, x1: -60 }, bank(230, H * 0.84, 120, H * 0.24, 0.5, false))}${A('drift', { t: 19, x0: -40, x1: 50 }, bank(150, H * 0.95, 160, H * 0.18, 0.6, false))}`,
        around: A('drift', { t: 15, x0: -10, x1: 10 }, bank(150, H + 3, 150, 8, 0.85)),
      }) },
      { where: 'autour', need: 'tr800', m: 20, draw: () => {
        const r = rng(51);
        let cols = '';
        for (let k = 0; k < 4; k++) {
          const left = k % 2 === 0;
          const life = between(r, 7, 10);
          cols += A('rise', { t: life, b: -k * 2.2, x: left ? -4 : 4, y: -H * 0.7 }, bank(left ? -5 : 305, H * 0.85, 10, H * 0.35, 0.95));
        }
        return {
          around: `${A('drift', { t: 13, x0: -14, x1: 14 }, bank(70, H + 3, 95, 10))}${A('drift', { t: 17, x0: 12, x1: -12 }, bank(230, H + 4, 100, 10))}${A('drift', { t: 11, x0: -8, x1: 8 }, bank(150, H + 6, 70, 7))}
            ${cols}${A('drift', { t: 15, x0: -20, x1: 20 }, bank(90, -2, 60, 5, 0.7))}${A('drift', { t: 18, x0: 20, x1: -20 }, bank(220, -2, 60, 5, 0.7))}`,
        };
      } },
      { where: 'dessus', need: 'g100', m: 20, blend: 'normal', draw: () => {
        const r = rng(53);
        let cols = '';
        for (let k = 0; k < 4; k++) {
          const left = k % 2 === 0;
          cols += A('rise', { t: between(r, 7, 10), b: -k * 2.2, x: left ? -4 : 4, y: -H * 0.7 }, bank(left ? -5 : 305, H * 0.85, 10, H * 0.35, 0.95));
        }
        const layers = [
          [30, H * 0.55, 0.28, 34, -90, 90], [200, H * 0.5, 0.25, 40, 80, -80],
          [100, H * 0.75, 0.42, 24, -70, 70], [250, H * 0.8, 0.4, 29, 60, -60],
          [60, H * 0.98, 0.6, 16, -40, 50], [220, H * 1.0, 0.6, 19, 45, -45],
        ].map(([x, y, op, t, x0, x1]) => A('drift', { t, x0, x1 }, bank(x, y, 120, H * 0.22, op, false))).join('');
        return {
          field: `<rect width="300" height="${H}" fill="url(#le-night)"/>`,
          over: `${A('breathe', { t: 7, lo: 0.3 }, `<path d="M220 -6H252L196 ${H + 6}H150Z" fill="#eef4ff" fill-opacity=".14"/><path d="M262 -6H278L232 ${H + 6}H206Z" fill="#eef4ff" fill-opacity=".1"/>`)}${layers}`,
          around: `${A('drift', { t: 13, x0: -14, x1: 14 }, bank(70, H + 3, 95, 10))}${A('drift', { t: 17, x0: 12, x1: -12 }, bank(230, H + 4, 100, 10))}${A('drift', { t: 11, x0: -8, x1: 8 }, bank(150, H + 6, 70, 7))}${cols}
            ${[[40, H + 2], [160, H + 3], [270, H + 2]].map(([x, y], k) => glint(x, y, 2, 4.4, -k * 1.4, '#f4f8ff')).join('')}`,
        };
      } },
    ],
  },
  {
    id: 'eclairs',
    name: 'Éclairs',
    line: 'Les décharges qui claquent sur le cadre, puis la foudre qui tombe du dehors et finit par zébrer la plaque.',
    levels: [
      { where: 'autour', need: 'x-turn1000', m: 14, draw: () => {
        const r = rng(17);
        return { around: `${A('flash', { t: 3.4 }, rim(0.5, '#7fbaff', 7, 0.25))}${edgeBolts(r, 3)}` };
      } },
      { where: 'dessus', need: 'x-powers5', m: 14, draw: () => {
        const r = rng(19);
        return {
          field: A('blink', { t: 4.6, b: -1 }, `<rect width="300" height="${H}" fill="#cfe6ff" fill-opacity=".28"/>`),
          over: bolt(strike(70, -4, 112, H + 4, r, 14, 2), 'strike', 4.6, -1, 1.3, 5),
          around: edgeBolts(r, 4),
        };
      } },
      { where: 'autour', need: 'tr800', m: 16, draw: () => {
        const r = rng(23);
        return {
          around: `${A('flash', { t: 3.1 }, rim(0.5, '#7fbaff', 9, 0.3))}${edgeBolts(r, 9)}${bolt(strike(76, -15, 96, 0.5, r, 8, 1), 'strike', 5.6, -1.2)}${bolt(strike(238, H + 15, 222, H - 0.5, r, 8, 1), 'strike', 5.6, -4)}`,
        };
      } },
      { where: 'dessus', need: 'x-turn3000', m: 18, draw: () => {
        const r = rng(29);
        let rain = '';
        for (let k = 0; k < 16; k++) {
          const life = between(r, 0.7, 1.1);
          rain += A('fall', { t: life, b: -r() * life, x: -10, y: H + 12 }, T(between(r, 6, 310), -8, `<path d="M0 0L-1.6 5" stroke="#cfe6ff" stroke-width=".5" stroke-opacity=".6" stroke-linecap="round"/>`));
        }
        let crackle = '';
        spots(8, 0, r).forEach(([x, y, nx, ny]) => {
          crackle += A('rise', { t: between(r, 0.6, 0.9), b: -r() * 2, x: nx * 8, y: ny * 8 }, T(x, y, `<path d="M0 0L${f1(nx * 2.4 + (r() - 0.5) * 2)} ${f1(ny * 2.4 + (r() - 0.5) * 2)}" stroke="#f2f8ff" stroke-width=".6" stroke-linecap="round"/>`));
        });
        const big1 = strike(4, H * 0.28, 296, H * 0.7, r, 16, 3);
        const big2 = strike(296, H * 0.22, 6, H * 0.76, r, 16, 3);
        return {
          field: `${A('blink', { t: 6.4, b: -0.4 }, `<rect width="300" height="${H}" fill="#cfe6ff" fill-opacity=".32"/>`)}${A('blink', { t: 6.4, b: -3.6 }, `<rect width="300" height="${H}" fill="#cfe6ff" fill-opacity=".32"/>`)}`,
          over: `${rain}${bolt(big1, 'strike', 6.4, -0.4, 1.4, 6)}${bolt(big2, 'strike', 6.4, -3.6, 1.4, 6)}${A('blink', { t: 6.4, b: -0.4 }, `<rect x="0" y="0" width="300" height="${H}" fill="#eaf4ff" fill-opacity=".35"/>`)}`,
          around: `${A('flash', { t: 3.1 }, rim(0.5, '#7fbaff', 9, 0.3))}${edgeBolts(r, 9)}${bolt(strike(76, -17, 96, 0.5, r, 8, 1), 'strike', 5.6, -1.2)}${bolt(strike(238, H + 17, 222, H - 0.5, r, 8, 1), 'strike', 5.6, -4)}${crackle}`,
        };
      } },
    ],
  },
  {
    id: 'ailes',
    name: 'Ailes de gloire',
    line: 'Des ailes d’or aux flancs, repliées puis déployées. Au dernier niveau, une gloire s’allume derrière la tête.',
    wide: true,
    levels: [
      { where: 'autour', need: 'g50', m: 10, side: 26, draw: () => ({
        back: A('breathe', { t: 4.4, lo: 0.4 }, `<ellipse cx="-8" cy="${f1(H * 0.45)}" rx="22" ry="${f1(H * 0.45)}" fill="url(#le-warm)"/><ellipse cx="308" cy="${f1(H * 0.45)}" rx="22" ry="${f1(H * 0.45)}" fill="url(#le-warm)"/>`),
        around: wings(H > 60 ? 0.62 : 0.5, null),
      }) },
      { where: 'dessus', need: 'tr700', m: 12, side: 28, blend: 'normal', draw: () => {
        const r = rng(63);
        return {
          around: wings(H > 60 ? 0.72 : 0.56, [3.2, 6, -5]),
          over: feathers(r, 6, { x0: 10, x1: 290, y0: -8, y1: -2, life: [6, 9], dy: [H + 10, H + 16] }),
        };
      } },
      { where: 'autour', need: 'tr1000', m: 18, side: 42, draw: () => {
        const r = rng(65);
        return {
          back: A('breathe', { t: 3.2, lo: 0.4 }, `<ellipse cx="-14" cy="${f1(H * 0.45)}" rx="32" ry="${f1(H * 0.6)}" fill="url(#le-warm)"/><ellipse cx="314" cy="${f1(H * 0.45)}" rx="32" ry="${f1(H * 0.6)}" fill="url(#le-warm)"/>`),
          around: `${wings(H > 60 ? 1.05 : 0.8, [3.2, 9, -7])}${feathers(r, 3, { x0: -36, x1: -10, y0: H * 0.5, y1: H * 0.7, life: [5, 7], dy: [H * 0.4, H * 0.5] })}${feathers(r, 3, { x0: 310, x1: 336, y0: H * 0.5, y1: H * 0.7, life: [5, 7], dy: [H * 0.4, H * 0.5] })}`,
        };
      } },
      { where: 'dessus', need: 'g100', m: 20, side: 46, blend: 'normal', draw: () => {
        const r = rng(67);
        let halo = '';
        for (let k = 0; k < 20; k++) {
          const a = (k / 20) * Math.PI * 2;
          const L = k % 2 ? H * 0.5 : H * 0.72;
          halo += `M0 0L${f1(Math.cos(a - 0.05) * L)} ${f1(Math.sin(a - 0.05) * L)}L${f1(Math.cos(a + 0.05) * L)} ${f1(Math.sin(a + 0.05) * L)}Z`;
        }
        return {
          back: `${A('breathe', { t: 3.2, lo: 0.45 }, `<ellipse cx="-16" cy="${f1(H * 0.45)}" rx="38" ry="${f1(H * 0.7)}" fill="url(#le-warm)"/><ellipse cx="316" cy="${f1(H * 0.45)}" rx="38" ry="${f1(H * 0.7)}" fill="url(#le-warm)"/>`)}${wings(H > 60 ? 1.22 : 0.92, [3.2, 7, -9], true, 0.44, -1.6)}`,
          field: `${A('breathe', { t: 4.2, lo: 0.5 }, `<ellipse cx="82" cy="${f1(H * 0.55)}" rx="70" ry="${f1(H * 0.8)}" fill="url(#le-warm)"/>${T(82, H * 0.5, `<path d="${halo}" fill="#ffe9b0" fill-opacity=".3"/>`)}`)}`,
          around: `${wings(H > 60 ? 1.05 : 0.8, [3.2, 9, -7])}${[[150, -2], [6, 3], [294, 3], [150, H + 2]].map(([x, y], k) => glint(x, y, 3.8, 4.2, -k * 1.05)).join('')}`,
          over: `${A('breathe', { t: 6, lo: 0.3 }, `<path d="M40 -6H58L30 ${H + 6}H12Z" fill="#fff1c4" fill-opacity=".14"/><path d="M96 -6H108L80 ${H + 6}H68Z" fill="#fff1c4" fill-opacity=".1"/>`)}${feathers(r, 8, { x0: 8, x1: 292, y0: -10, y1: -2, life: [6, 9], dy: [H + 12, H + 20] })}`,
        };
      } },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Rendu                                                               */
/* ------------------------------------------------------------------ */

/** Dégradés fixes, une fois dans la page (aucun n'est animé). */
function defsHtml() {
  return `<svg class="le-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
    <radialGradient id="le-warm"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset=".5" stop-color="#ffb84a" stop-opacity=".2"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
    <radialGradient id="le-violet"><stop offset="0" stop-color="#b98aff" stop-opacity=".5"/><stop offset=".55" stop-color="#7a4ad0" stop-opacity=".18"/><stop offset="1" stop-color="#7a4ad0" stop-opacity="0"/></radialGradient>
    <linearGradient id="le-violet-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4ad0" stop-opacity="0"/><stop offset="1" stop-color="#9a6aef" stop-opacity=".35"/></linearGradient>
    <linearGradient id="le-hearth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a1f" stop-opacity="0"/><stop offset=".7" stop-color="#ff7a1f" stop-opacity=".22"/><stop offset="1" stop-color="#ffb347" stop-opacity=".5"/></linearGradient>
    <radialGradient id="le-hearth-r"><stop offset="0" stop-color="#ffb347" stop-opacity=".6"/><stop offset=".5" stop-color="#ff6a1a" stop-opacity=".25"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient>
    <radialGradient id="le-gilt-r"><stop offset="0" stop-color="#ffe39a" stop-opacity=".7"/><stop offset=".6" stop-color="#e8b94a" stop-opacity=".22"/><stop offset="1" stop-color="#e8b94a" stop-opacity="0"/></radialGradient>
    <linearGradient id="le-flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe08a" stop-opacity=".95"/><stop offset=".45" stop-color="#ff8a2a" stop-opacity=".75"/><stop offset="1" stop-color="#c0281a" stop-opacity="0"/></linearGradient>
    <linearGradient id="le-ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#a9d6f2"/></linearGradient>
    <linearGradient id="le-frost-h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eaf7ff" stop-opacity=".4"/><stop offset=".22" stop-color="#eaf7ff" stop-opacity="0"/><stop offset=".78" stop-color="#eaf7ff" stop-opacity="0"/><stop offset="1" stop-color="#eaf7ff" stop-opacity=".4"/></linearGradient>
    <radialGradient id="le-mist-a"><stop offset="0" stop-color="#9aa6b4" stop-opacity=".6"/><stop offset=".55" stop-color="#aab4c0" stop-opacity=".25"/><stop offset="1" stop-color="#aab4c0" stop-opacity="0"/></radialGradient>
    <radialGradient id="le-mist"><stop offset="0" stop-color="#f3ede2" stop-opacity=".55"/><stop offset=".55" stop-color="#f3ede2" stop-opacity=".22"/><stop offset="1" stop-color="#f3ede2" stop-opacity="0"/></radialGradient>
    <linearGradient id="le-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1426" stop-opacity=".35"/><stop offset="1" stop-color="#0d1426" stop-opacity="0"/></linearGradient>
    <linearGradient id="le-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c0"/><stop offset=".5" stop-color="#e8b94a"/><stop offset="1" stop-color="#b98222"/></linearGradient>
  </defs></svg>`;
}

/** Calque débordant de m unités (sx sur les flancs) ; over : atténué sur le nom et les médailles. */
function layer(kind, m, sx, inner, blend) {
  let style = `--mx:${sx};--my:${m}`;
  if (kind === 'over') {
    const p = (x) => f1(((x + sx) / (W + 2 * sx)) * 100);
    const g = `linear-gradient(90deg,#000 ${p(126)}%,rgba(0,0,0,.35) ${p(140)}%,rgba(0,0,0,.35) ${p(290)}%,#000 ${p(304)}%)`;
    style += `;-webkit-mask-image:${g};mask-image:${g};mix-blend-mode:${blend}`;
  }
  return `<svg class="le-lay le-${kind}" viewBox="${-sx} ${-m} ${W + 2 * sx} ${H + 2 * m}" preserveAspectRatio="none" style="${style}" aria-hidden="true" focusable="false">${inner}</svg>`;
}
function banner(L) {
  const d = L.draw();
  const sx = L.side ?? L.m;
  const blend = L.blend ?? 'screen';
  let html = plateHtml(PLAYER, LOOK, { slim: H === 52, fx: false, cls: 'le-plate' });
  if (d.field) html = html.replace('<i class="plate-light"></i>', `<i class="plate-light"></i><svg class="le-field" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${d.field}</svg>`);
  const lays = `${d.back ? layer('back', L.m, sx, d.back) : ''}${d.around ? layer('around', L.m, sx, d.around) : ''}${d.over ? layer('over', L.m, sx, d.over, blend) : ''}`;
  html = html.replace(/<\/div>\s*$/, `${lays}</div>`);
  return fixSrc(html);
}

const ROMAN = ['I', 'II', 'III', 'IV'];
const WHERE = { autour: 'autour', dessus: 'par-dessus' };
function rowHtml(E) {
  // même taille de bannière sur toute la rangée : marges calculées sur le plus grand débord
  const side = Math.max(...E.levels.map((l) => l.side ?? l.m));
  const top = Math.max(...E.levels.map((l) => l.m));
  const k = side / (W + 2 * side);
  const pad = (extra) => f1((Math.max(0, extra) / W) * (1 - 2 * k) * 100);
  const stage = `--pi:${f1(k * 100)}%;--pt:${pad(top - 13)}%;--pb:${pad(top - 7.5)}%`;
  const cells = E.levels.map((L, i) => `<figure class="le-cell">
      <figcaption class="le-cap"><span class="le-lv">${ROMAN[i]}</span><span class="le-where le-where-${L.where}">${WHERE[L.where]}</span></figcaption>
      <div class="le-stage" style="${stage}">${banner(L)}</div>
      <p class="le-need">${esc(RULE[L.need]?.label ?? L.need)}${RULE[L.need]?.desc && RULE[L.need].group !== 'trophees' ? ` <span>(${esc(RULE[L.need].desc.replace(/\.$/, ''))})</span>` : ''}</p>
      ${pickHtml(`${E.id}:${i + 1}`, `${E.name}, niveau ${ROMAN[i]}`)}
    </figure>`).join('');
  return `<section class="le-row" id="le-${E.id}" data-fx="${E.id}" aria-labelledby="le-h-${E.id}">
    <header class="le-row-h"><h2 id="le-h-${E.id}">${esc(E.name)}</h2><p>${esc(E.line)}</p></header>
    <div class="le-levels">${cells}</div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Sélection de Romain : « J'aime » et une note sous chaque niveau      */
/* ------------------------------------------------------------------ */

const PICK_KEY = 'labo-effets.choix.v1';
let picks = {};
try { picks = JSON.parse(localStorage.getItem(PICK_KEY) ?? '{}') ?? {}; } catch { picks = {}; }
const savePicks = () => { try { localStorage.setItem(PICK_KEY, JSON.stringify(picks)); } catch { /* stockage refusé : la sélection vit le temps de la page */ } };
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.2 0 3.9 1.3 5.3 3.2 1.4-1.9 3.1-3.2 5.3-3.2 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';
function pickHtml(key, label) {
  const p = picks[key] ?? {};
  return `<div class="le-pick">
      <button type="button" class="le-like" data-pick="${key}" aria-pressed="${!!p.like}" aria-label="J’aime : ${esc(label)}">${HEART}<span>${p.like ? 'Je garde' : 'J’aime'}</span></button>
      <textarea class="le-note" data-note="${key}" rows="2" placeholder="Une note (facultatif)" aria-label="Note : ${esc(label)}">${esc(p.note ?? '')}</textarea>
    </div>`;
}
/** Texte lisible de la sélection : ce qui est aimé, puis les notes laissées sans cœur. */
function pickText() {
  const lines = [];
  const loose = [];
  for (const E of EFFECTS) E.levels.forEach((L, i) => {
    const p = picks[`${E.id}:${i + 1}`];
    if (!p) return;
    const line = `${E.name}, niveau ${ROMAN[i]} (${WHERE[L.where]})${p.note?.trim() ? ` : ${p.note.trim()}` : ''}`;
    if (p.like) lines.push(`- ${line}`);
    else if (p.note?.trim()) loose.push(`- ${line}`);
  });
  if (!lines.length && !loose.length) return '';
  return `Effets que j’aime :\n${lines.join('\n') || '- (aucun)'}${loose.length ? `\n\nNotes sur les autres :\n${loose.join('\n')}` : ''}\n`;
}
function syncTally() {
  const n = Object.values(picks).filter((p) => p.like).length;
  const t = root.querySelector('#le-tally');
  if (t) t.textContent = n ? `${n} effet${n > 1 ? 's' : ''} gardé${n > 1 ? 's' : ''}` : 'Aucun effet gardé pour l’instant';
  for (const b of root.querySelectorAll('.le-pickbar .le-btn')) b.disabled = !pickText();
}
function onPick(e) {
  const b = e.target.closest('[data-pick]');
  if (!b) return;
  const p = (picks[b.dataset.pick] ??= {});
  p.like = !p.like;
  b.setAttribute('aria-pressed', String(p.like));
  b.querySelector('span').textContent = p.like ? 'Je garde' : 'J’aime';
  b.closest('.le-cell')?.classList.toggle('is-liked', p.like);
  savePicks();
  syncTally();
}
function onNote(e) {
  const t = e.target.closest('[data-note]');
  if (!t) return;
  (picks[t.dataset.note] ??= {}).note = t.value;
  savePicks();
  syncTally();
}
async function copyPicks(btn) {
  const text = pickText();
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  btn.textContent = 'Copié : colle-le dans la conversation';
  setTimeout(() => (btn.textContent = 'Copier ma sélection'), 2600);
}
function downloadPicks() {
  const text = pickText();
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })), download: 'selection-effets.txt' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const state = { motion: true, size: 'big' };
let root;
let rowsEl;
const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
/** Les anneaux de runes (SMIL) suivent le mouvement : arrêtés si mouvement coupé, réduit, ou rangée hors écran. */
function syncSmil() {
  const off = !state.motion || reduce?.matches;
  for (const row of rowsEl.querySelectorAll('.le-row')) {
    const stop = off || row.classList.contains('le-off');
    for (const svg of row.querySelectorAll('svg.le-lay')) {
      if (!svg.querySelector('animate')) continue;
      if (stop) svg.pauseAnimations?.();
      else svg.unpauseAnimations?.();
    }
  }
}
let io;
function render() {
  H = state.size === 'slim' ? 52 : 80;
  uid = 0;
  rowsEl.innerHTML = EFFECTS.map(rowHtml).join('');
  for (const b of rowsEl.querySelectorAll('.le-like[aria-pressed="true"]')) b.closest('.le-cell')?.classList.add('is-liked');
  io?.disconnect();
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((list) => {
      for (const e of list) e.target.classList.toggle('le-off', !e.isIntersecting);
      syncSmil();
    }, { rootMargin: '120px 0px' });
    for (const row of rowsEl.querySelectorAll('.le-row')) io.observe(row);
  }
  syncSmil();
}

export function mount(el) {
  root = el;
  rowsEl = el.querySelector('#le-rows');
  el.insertAdjacentHTML('afterbegin', defsHtml());
  liveShine(false); // le reflet animé du jeu ne sert pas au cadre Parchemin
  render();
  el.querySelector('#le-motion').addEventListener('click', (e) => {
    state.motion = !state.motion;
    e.currentTarget.setAttribute('aria-pressed', String(state.motion));
    e.currentTarget.textContent = `Mouvement : ${state.motion ? 'oui' : 'non'}`;
    root.classList.toggle('le-still', !state.motion);
    syncSmil();
  });
  el.querySelector('.le-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-le-size]');
    if (!b || b.dataset.leSize === state.size) return;
    state.size = b.dataset.leSize;
    for (const x of el.querySelectorAll('[data-le-size]')) x.setAttribute('aria-pressed', String(x.dataset.leSize === state.size));
    render();
  });
  reduce?.addEventListener?.('change', syncSmil);
  rowsEl.addEventListener('click', onPick);
  rowsEl.addEventListener('input', onNote);
  el.insertAdjacentHTML('beforeend', `<div class="le-pickbar" role="region" aria-label="Ma sélection">
    <span id="le-tally" class="le-tally" aria-live="polite"></span>
    <button class="le-btn le-btn-main" type="button" id="le-copy">Copier ma sélection</button>
    <button class="le-btn" type="button" id="le-dl">Télécharger</button></div>`);
  el.querySelector('#le-copy').addEventListener('click', (e) => copyPicks(e.currentTarget));
  el.querySelector('#le-dl').addEventListener('click', downloadPicks);
  syncTally();
}

/* ------------------------------------------------------------------ */
/* Pour labo-effets-2.js (second tour) : rien de plus que des exports   */
/* ------------------------------------------------------------------ */
/** Taille de dessin des effets : grande (80) ou fine (52). */
export const setSize = (slim) => { H = slim ? 52 : 80; };
export const getH = () => H;
export { EFFECTS, banner, defsHtml, A, T, rng, between, pick, f1, esc, rim, oct, star4, glint, ember, embers, sparks, coals, cracks, flake, aureole, shafts, frost, snow, flakeD, bank, spots, strike, bolt, edgeBolts, glyph, rune, runeRing, risingGlyphs, W, INK };

// Effets de bannière v2 (lot C) : report de docs/profil/labo-effets-retenus.js (validé par Romain), classes bfx-.
// Contrat : docs/profil/INTEGRATION.md, 3.5 et 5. La feuille est css/banner-fx.css (statique, liée par index.html).
//
//   FX_BLEED                        débord maximal des calques hors du cadre, en cqw (marges des listes)
//   injectFx(html, fxId, { h })     pose les calques d'un effet (id de PARTS.fx) sur la chaîne d'une bannière .plate
//   ensureFx(doc)                   pose une fois les <defs> partagés (dégradés, pièces répétées, fougères du givre)
//   mountBanners(root, o)           contrôleur de mouvement unique des bannières sous root (pauses, budget, SMIL)
//   setMotion(root, on)             fige ou relance tout ce qui est sous root, SMIL compris
//
// Calques : back (derrière la plaque, z-index -1), field (dans le fond, sous la tête et le texte, découpé par
// .plate-in), around (sur le cadre et autour), over (par-dessus, atténué sur le nom et les médailles).
//
// Les dessins sont ceux du labo à l'identique (mêmes graines, même ordre de tirage), la hauteur en paramètre.
// Animations CSS en opacité et transform seulement ; seuls les anneaux de runes d'arcanes-2 gardent leur startOffset
// SMIL (des runes qui suivent le contour du cadre, ce qu'un transform ne sait pas faire). Rien ne suit un trajet.
// Allègements sans changement de rendu : géométrie répétée posée une fois dans des <defs> partagés (fougères du givre,
// traits et éclats de l'étoile de la Lueur III) et tracée par <use> ; découpe du givre par clip-path CSS sur le
// calque fixe au lieu d'un <clipPath> par bannière.

const W = 300;
/** Hauteur de la bannière en cours de dessin (posée par injectFx). */
let H = 80;
const INK = '#3b1a12';
const f1 = (n) => Math.round(n * 10) / 10;
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const between = (r, a, b) => a + r() * (b - a);
const pick = (r, list) => list[Math.floor(r() * list.length)];
const deg = (a) => f1((a * 180) / Math.PI);
let uid = 0;
/** Préfixe des id propres à une bannière (anneaux de runes) : unique par chargement du module. Lettres seules :
 *  js/core.js (plateKey) gomme les chiffres de fin des id pour reconnaître une bannière redessinée à l'identique,
 *  ce qu'un chiffre dans le préfixe empêchait (l'anneau repartait de zéro à chaque rafraîchissement). */
const SID = Array.from({ length: 5 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('');

/* ------------------------------------------------------------------ */
/* Petites pièces                                                      */
/* ------------------------------------------------------------------ */

// sb : retard de l'image figée du mouvement réduit (css/banner-fx.css), quand celle du temps 0 serait vide
const UNIT = { t: 's', b: 's', sb: 's', x: 'px', y: 'px', x0: 'px', x1: 'px', h: 'px', d: 'px' };
const vars = (v) => Object.entries(v).map(([k, x]) => `--${k}:${typeof x === 'number' ? `${f1(x)}${UNIT[k] ?? ''}` : x}`).join(';');
/** Groupe animé : name est la keyframe (bfx-<name>) ; org : s'anime autour de son origine locale. */
const A = (name, v, inner, org = false) => `<g class="bfx-a bfx-${name}${org ? ' bfx-o' : ''}" style="${vars(v)}">${inner}</g>`;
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
const ember = (s, col, glow = '.2') => `<ellipse rx="${f1(1.8 * s)}" ry="${f1(3.6 * s)}" fill="${col}" fill-opacity="${glow}"/><ellipse rx="${f1(0.62 * s)}" ry="${f1(1.75 * s)}" fill="${col}"/><ellipse rx="${f1(0.28 * s)}" ry="${f1(0.8 * s)}" fill="#fff4d6"/>`;
function embers(r, n, o) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const x = between(r, o.x0, o.x1);
    const y = between(r, o.y0, o.y1);
    const life = between(r, ...o.life);
    const s = between(r, ...o.s);
    const shape = T(x, y, ember(s, pick(r, o.colors ?? FIRE), o.glow));
    const v = { t: life, b: -r() * life, y: -between(r, ...o.dy) };
    if (o.sway) out += A('rise', v, A('sway', { t: life * between(r, 0.3, 0.45), b: -r() * 2, x: between(r, 2, o.sway) }, shape));
    else out += A('rise', { ...v, x: (r() - 0.5) * (o.dx ?? 8) }, shape);
  }
  return out;
}
function sparks(r, n, x0, x1, y, dy) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const life = between(r, 0.9, 1.5);
    out += A('rise', { t: life, b: -r() * 3, x: (r() - 0.5) * 12, y: -between(r, ...dy) }, T(between(r, x0, x1), y, `<path d="M0 0V-2.6" stroke="#ffd27a" stroke-width=".7" stroke-linecap="round"/><path d="M0 0V-1.2" stroke="#fff6dc" stroke-width=".4" stroke-linecap="round"/>`));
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

/* --- or --- */
const flake = (s, col = '#ffe39a') => `<path d="M0 ${f1(-3.4 * s)}L${f1(1.7 * s)} 0L0 ${f1(3.4 * s)}L${f1(-1.7 * s)} 0Z" fill="${col}" fill-opacity=".2"/><path d="M0 ${f1(-1.4 * s)}L${f1(0.7 * s)} 0L0 ${f1(1.4 * s)}L${f1(-0.7 * s)} 0Z" fill="${col}"/>`;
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

/* --- brume --- */
const bank = (cx, cy, rx, ry, op = 1) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#bfx-mist-a)" opacity="${op}"/>`;
const fog = (cx, cy, rx, ry, op) => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#bfx-mist)" opacity="${op}"/>`;
const moon = () => A('breathe', { t: 7, lo: 0.35 }, `<path d="M220 -6H252L196 ${H + 6}H150Z" fill="#eef4ff" fill-opacity=".14"/><path d="M262 -6H278L232 ${H + 6}H206Z" fill="#eef4ff" fill-opacity=".1"/>`);
const foot = (t) => `${A('drift', { t, x0: -30, x1: 30 }, bank(70, H + 3, 95, 10))}${A('drift', { t: t * 1.3, x0: 26, x1: -26 }, bank(230, H + 4, 100, 10))}`;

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
// still : opacité de l'image figée du mouvement réduit (--sb), pour un éclair qui serait éteint au temps 0
const bolt = (d, name, t, b, core = 1.15, halo = 4.6, still = 0) =>
  A(name, still ? { t, b, sb: stillAt(name, t, still) } : { t, b }, `<path d="${d}" fill="none" stroke="#8fc2ff" stroke-width="${halo}" stroke-opacity=".3" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f2f8ff" stroke-width="${core}" stroke-linejoin="round" stroke-linecap="round"/>`);
const edgeBolts = (r, n, still = 0) => spots(n, 0, r).map(([x, y, nx, ny]) => bolt(discharge(x, y, nx, ny, r), 'bolt', between(r, 2.2, 4.4), -r() * 3, 1.15, 4.6, still)).join('');
/** Retard (chaîne, en s) qui fige bfx-strike ou bfx-bolt sur l'opacité o, dans la descente du premier éclat. */
function stillAt(name, t, o) {
  const [p0, p1, lo] = name === 'bolt' ? [0.03, 0.06, 0.1] : [0.02, 0.04, 0.2];
  return `${-Math.round((p0 + ((1 - o) / (1 - lo)) * (p1 - p0)) * t * 1000) / 1000}s`;
}

/* --- runes --- */
const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const rune = (r) => RUNES[Math.floor(r() * RUNES.length)];
const glyph = (ch, size, fill = '#e6d4ff', op = 1) =>
  `<text text-anchor="middle" dominant-baseline="central" font-family="serif" font-size="${f1(size)}" fill="${fill}" fill-opacity="${op}" stroke="#1d0b33" stroke-opacity=".75" stroke-width="${f1(size * 0.16)}" paint-order="stroke" stroke-linejoin="round">${ch}</text>`;
/** Glyphes qui se détachent et montent en s'éteignant. */
function risingGlyphs(r, n, x0, x1, y0, y1, dy, size = 5) {
  let out = '';
  for (let k = 0; k < n; k++) {
    const life = between(r, 3.2, 5);
    out += A('rise', { t: life, b: -r() * life, x: (r() - 0.5) * 8, y: -between(r, ...dy) }, T(between(r, x0, x1), between(r, y0, y1), glyph(rune(r), size * between(r, 0.8, 1.15), pick(r, ['#e6d4ff', '#bfe3ff', '#f4ecff']))));
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Brume de lande : Volutes                                            */
/* ------------------------------------------------------------------ */

function brumeVolutes() {
  const r = rng(57);
  const puff = (s) => `${fog(0, 0, 16 * s, 10 * s, 0.9)}${fog(-10 * s, 3 * s, 11 * s, 8 * s, 0.8)}${fog(11 * s, 2 * s, 12 * s, 8 * s, 0.8)}`;
  let over = moon() + A('drift', { t: 9, x0: -40, x1: 40 }, fog(150, H * 0.95, 170, H * 0.2, 0.7));
  for (let k = 0; k < 10; k++) {
    const t = between(r, 6.5, 9);
    const v = { t, b: -k * 0.8, x: between(r, 150, 230), y: -between(r, H * 0.25, H * 0.55), hi: between(r, 0.75, 0.95) };
    over += T(between(r, -20, 90), between(r, H * 0.75, H * 1.05), A('billow', v, puff(between(r, 1, 1.5)), true));
  }
  return { field: `<rect width="300" height="${H}" fill="url(#bfx-night)"/>`, over, around: foot(7) };
}

/* ------------------------------------------------------------------ */
/* Éclairs : le II, puis le IV                                         */
/* ------------------------------------------------------------------ */

/** Niveau 1, plus discret que le II d'origine : un éclair plus fin, une seule fourche, plus rare, un flash plus
 *  léger et deux décharges sur le cadre au lieu de quatre. */
function eclairsII() {
  const r = rng(19);
  return {
    field: A('blink', { t: 6, b: -1 }, `<rect width="300" height="${H}" fill="#cfe6ff" fill-opacity=".14"/>`),
    // mouvement réduit : l'éclair à 0,5 et les décharges à 0,6, comme le labo sans animation
    over: bolt(strike(70, -4, 112, H + 4, r, 12, 1), 'strike', 6, -1, 0.95, 3.4, 0.5),
    around: edgeBolts(r, 2, 0.6),
  };
}
function eclairsIV() {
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
}

/* ------------------------------------------------------------------ */
/* Braises : Moins fortes                                              */
/* ------------------------------------------------------------------ */

// Romain : « Enlève les braises en dessous, garde que l'effet. » Les charbons sous le bord bas et leur lueur sous la
// bannière ne sont plus posés (les charbons sont encore tirés, pour que le reste garde exactement son dessin).
function braises(p) {
  const r = rng(p.seed ?? 47);
  const big = Array.from({ length: p.big }, (_, k) => {
    const life = between(r, 4.4, 5.6);
    return A('rise', { t: life, b: -k * (5 / p.big), x: (r() - 0.5) * 20, y: -(H + 14) }, T(20 + (k * 260) / p.big + r() * 20, H + 2, A('pulse', { t: 0.7, b: -r() }, ember(p.bigS, '#ffc04a', p.glow), true)));
  }).join('');
  let ash = '';
  for (let k = 0; k < p.ash; k++) {
    const life = between(r, 5, 7);
    ash += A('fall', { t: life, b: -r() * life, x: 14, y: H + 10 }, T(between(r, 10, 290), -4, `<path d="M-1.3 -.7L1 -1.1L1.4 .8L-.9 1.2Z" fill="#8a7a74" fill-opacity=".8"/>`));
  }
  coals(r, H + 1.5); // tirés puis écartés : plus de charbons sous la bannière
  return {
    field: `<g opacity="${p.heat}">${A('breathe', { t: p.beat ?? (p.core ? 1.6 : 2.8), lo: 0.5 }, `<rect x="0" y="${f1(H * p.top)}" width="300" height="${f1(H * (1 - p.top))}" fill="url(#bfx-hearth${p.hot ? '-v' : ''})"/>`)}${A('breathe', { t: p.hot ? 2.6 : 4.1, b: -1.4, lo: 0.3 }, `<ellipse cx="80" cy="${H}" rx="110" ry="${f1(H * 0.6)}" fill="url(#bfx-hearth-r${p.hot ? 'v' : ''})"/>`)}${p.core ? A('breathe', { t: p.hot ? 0.8 : 1.1, b: -0.6, lo: 0.4 }, `<ellipse cx="220" cy="${H}" rx="120" ry="${f1(H * 0.45)}" fill="url(#bfx-hearth-r${p.hot ? 'v' : ''})"/><rect x="0" y="${f1(H - 6)}" width="300" height="6" fill="#ff9a3a" fill-opacity="${p.hot ? 0.55 : 0.35}"/>`) : ''}</g>`,
    around: `${cracks(r)}${sparks(r, p.sparks, 10, 290, -0.5, p.sparkDy ?? [10, p.core ? 30 : 20])}
      ${embers(r, p.flank, { x0: -10, x1: 0, y0: H * 0.5, y1: H + 4, life: [2.6, 3.6], s: [0.6, 1], dy: [H * 0.6, H + 16], dx: 6 })}${embers(r, p.flank, { x0: 300, x1: 310, y0: H * 0.5, y1: H + 4, life: [2.6, 3.6], s: [0.6, 1], dy: [H * 0.6, H + 16], dx: 6 })}`,
    over: `${embers(r, p.n, { x0: 6, x1: 294, y0: H - 2, y1: H + 4, life: p.life, s: p.s, dy: p.dy ?? [H * 0.8, H + 14], sway: p.sway, glow: p.glow, colors: p.colors })}${big}${ash}`,
  };
}
const BRAISES_DOUCES = { n: 8, s: [0.55, 0.85], life: [3.4, 4.8], sway: 4, big: 2, bigS: 1.3, ash: 0, sparks: 5, flank: 2, heat: 0.55, top: 0.5, core: false };
/** Niveau 2, plus violent mais tenu sous 60 animations : escarbilles plus grosses, plus rapides et qui montent plus
 *  haut, quatre grosses braises qui palpitent, des gerbes plus hautes, un fond rouge qui bat vite, un peu de cendre. */
// Niveau 2. Tour 3 : « légèrement plus fort encore ». Catalogue, tour 2 : « augmente l'effet » (pas de flammes en plus) :
// 18 escarbilles plus grosses, plus vives (couleurs chaudes et claires) et plus lumineuses (halo 0,38 au lieu de 0,2),
// 6 grosses braises, 13 gerbes plus hautes, un fond rouge plus fort (dégradés -v) qui bat plus vite. 74 animations.
const BRAISES_VIOLENTES = { seed: 53, n: 18, s: [1.05, 1.6], life: [2, 2.9], sway: 8, big: 6, bigS: 2.3, ash: 3, sparks: 13, flank: 3, heat: 1, top: 0.1, core: true, hot: true, beat: 1.1, glow: 0.38, colors: ['#ff8a2a', '#ffb347', '#ffd27a', '#ffe9a8'] };

/* ------------------------------------------------------------------ */
/* Arcanes (l'ancienne « autre veine ») : Couronne, puis Couronne complète */
/* ------------------------------------------------------------------ */

/** Niveau 1 : la couronne de runes en haut et en bas, allumée du centre vers les bouts ; sans runes qui s'envolent. */
function couronne() {
  const r = rng(127);
  const groups = Array.from({ length: 6 }, () => '');
  for (let x = 10; x <= 290; x += 13) {
    const g = Math.min(5, Math.floor(Math.abs(x - 150) / 25));
    groups[g] += T(x, -6, glyph(rune(r), 6.2)) + T(x, H + 6, glyph(rune(r), 6.2));
  }
  return {
    around: `${A('breathe', { t: 4, lo: 0.3 }, rim(-1.5, '#b98aff', 4, 0.2))}${groups.map((g, k) => A('on', { t: 4, b: k * 0.22 - 4, lo: 0.2 }, g)).join('')}`,
  };
}
/**
 * Tour de runes qui tourne lentement autour du cadre (anneau de runes : startOffset SMIL le long du contour parcouru
 * deux fois), dont chaque rune s'allume à son propre rythme. Les runes sont réparties au hasard en `groups`
 * calques : chaque calque porte tout le texte (mêmes glyphes, même longueur, même animation, donc alignés au
 * glyphe près) mais n'y montre que ses runes ; chaque calque s'allume à son rythme, tiré au hasard.
 */
function runeCrown(r, i, size, dur, groups) {
  const P = pts(i);
  const seq = [...P, ...P, P[0]];
  let L = 0;
  for (let k = 0; k < 8; k++) L += Math.hypot(P[(k + 1) % 8][0] - P[k][0], P[(k + 1) % 8][1] - P[k][1]);
  const n = Math.round(L / (size * 1.5));
  const chars = Array.from({ length: n }, () => rune(r));
  const grp = chars.map(() => Math.floor(r() * groups));
  const id = `bfx-rr-${SID}-${++uid}`;
  let out = `<path id="${id}" d="M${seq.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}" fill="none"/>`;
  for (let g = 0; g < groups; g++) {
    let txt = '';
    let hid = '';
    const flush = () => { if (hid) txt += `<tspan fill-opacity="0" stroke-opacity="0">${hid}</tspan>`; hid = ''; };
    chars.forEach((ch, k) => { if (grp[k] === g) { flush(); txt += ch; } else hid += ch; });
    flush();
    out += A('flare', { t: between(r, 3.4, 8.2), b: -between(r, 0, 8), lo: 0.2 }, `<text font-family="serif" font-size="${size}" fill="#e6d4ff" stroke="#1d0b33" stroke-opacity=".8" stroke-width="1.1" paint-order="stroke" stroke-linejoin="round"><textPath href="#${id}" textLength="${f1(L)}" lengthAdjust="spacing">${txt}<animate attributeName="startOffset" values="0;${f1(L)}" dur="${dur}s" repeatCount="indefinite"/></textPath></text>`);
  }
  return out;
}
// Runes qui apparaissent sur la tuile (Romain, tour 3 : « je ne les vois pas, trop légères ou trop peu »). Huit
// places tirées au hasard : cinq à gauche (sur le fond et le personnage), trois à droite (sur les médailles), jamais
// sur le nom (centres hors de x 108 à 236, glyphe, halo et éclat compris). Calque « autour » : aucun masque ne les
// atténue. Chacune naît d'un coup dans un éclat blanc, reste pleine environ 1,5 s, puis s'efface sur place
// (17 % d'une boucle de 14 s). Elles se suivent toutes les 1,75 s (± 0,3 s) : jamais plus de deux visibles ensemble.
// Rien ne bouge, rien ne suit le contour.
const POP_T = 14;
const POP_N = 8;
function tilePops(r) {
  const spots = [];
  for (let tries = 0; spots.length < POP_N && tries < 600; tries++) {
    const left = spots.length % 3 !== 2;
    const x = left ? between(r, 16, 108) : between(r, 238, 284);
    const y = between(r, 15, H - 15);
    if (spots.every(([px, py]) => Math.hypot(px - x, py - y) > 22)) spots.push([x, y]);
  }
  return spots.map(([x, y], k) => {
    const v = vars({ t: POP_T, b: -(k * (POP_T / POP_N) + between(r, 0, 0.3)) });
    return T(x, y, `<g class="bfx-a bfx-popflash bfx-o" style="${v}">${star4(13, '#ffffff', 0.55)}${star4(6, '#ffffff')}</g><g class="bfx-a bfx-pop bfx-o bfx-tilerune" style="${v}"><ellipse rx="10" ry="10.5" fill="url(#bfx-rune-glow)"/>${glyph(rune(r), 10, '#fbf6ff')}</g>`);
  }).join('');
}
/** Niveau 2 : le tour de runes complet tourne lentement (un tour en 60 s), chaque rune s'allume à son rythme, des
 *  runes s'envolent du haut, et des runes apparaissent sur la tuile, deux au plus à la fois. */
function couronneComplete() {
  const r = rng(131);
  return {
    around: `${A('breathe', { t: 4, lo: 0.35 }, rim(-1.5, '#b98aff', 5, 0.24))}${runeCrown(r, -3.6, 6.2, 60, 6)}${risingGlyphs(r, 8, 10, 290, -8, -4, [8, 16], 4.6)}${tilePops(r)}`,
  };
}

/* ------------------------------------------------------------------ */
/* Lueur dorée : niveaux 1 et 2 du tour 3, niveau 3 = l'étoile C       */
/* ------------------------------------------------------------------ */

// Lueur dorée, niveaux 1 et 2 : l'étoile est fixe (rayons à leur forme validée, sans respiration) et scintille avec
// la mécanique du niveau 3, en moins exubérant (catalogue, tour 4 : « un léger scintillement, dans la même logique
// que le niveau 3 »). Tout est animé par groupe entier et en opacité seule : rien ne bouge, rien ne change de taille.
//   niveau 1 : seules les pointes des 8 grands rayons scintillent, deux groupes de 4 en alternance (0,3 à 0,8)
//   niveau 2 : deux groupes de rayons entrelacés (par paires), décalés d'une demi-boucle de 3,6 s (2,4 s au 3) ;
//              le cœur du pied du rayon s'allume (0,4 au pic), puis la lumière passe au bout du rayon (trait clair et
//              éclat de pointe, 0,5 au pic) : elle file vers la pointe. Éclat sur un rayon sur deux (les grands),
//              qui paraît grandir de 0,37 à 0,75 de celui du niveau 3 (petit éclat avec le cœur, grand avec le trait).
const ptAt = (s, t, side = 0, w = 0) => {
  const D = s.L + 3;
  return [s.bx + s.ux * D * t - s.uy * w * side, s.by + s.uy * D * t + s.ux * w * side];
};
/** Bande claire le long du rayon, de la fraction t0 à t1 (depuis le pied), de demi-largeur proportionnelle. */
function raySeg(s, t0, t1, k) {
  const w0 = s.wd * (1 - t0) * k;
  const w1 = s.wd * (1 - t1) * k;
  const p = [ptAt(s, t0, 1, w0), ptAt(s, t1, 1, w1), ptAt(s, t1, -1, w1), ptAt(s, t0, -1, w0)];
  return `M${p.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`;
}
/** Trait clair en losange, posé sur le rayon à la fraction t, allongé dans son axe. */
function rayDash(s, t, len, wid) {
  const [cx, cy] = ptAt(s, t);
  return `M${f1(cx - s.ux * len)} ${f1(cy - s.uy * len)}L${f1(cx - s.uy * wid)} ${f1(cy + s.ux * wid)}L${f1(cx + s.ux * len)} ${f1(cy + s.uy * len)}L${f1(cx + s.uy * wid)} ${f1(cy - s.ux * wid)}Z`;
}
const tipAt = (s, R) => T(s.ex + s.ux * s.L, s.ey + s.uy * s.L, `${star4(R, '#fff4cf', 0.35)}${star4(R * 0.52, '#ffffff')}`);
function twinkleStar(path, rays, o) {
  const base = `<path d="${path}" fill="${o.col}" fill-opacity="${o.op}" stroke="#b07d22" stroke-opacity=".35" stroke-width=".4"/>`;
  const tw = o.twinkle;
  if (tw.level === 1) {
    const tips = ['', ''];
    rays.filter((s) => s.long).forEach((s, i) => (tips[i % 2] += tipAt(s, tw.tip)));
    return base + tips.map((g, q) => `<g class="bfx-a bfx-tipglow bfx-startip" style="${vars({ t: tw.t, b: -q * (tw.t / 2), lo: String(tw.lo), hi: String(tw.hi) })}">${g}</g>`).join('');
  }
  const lit = ['', ''];
  const run = ['', ''];
  for (const s of rays) {
    const g = (s.k >> 1) % 2;
    lit[g] += `<path d="${raySeg(s, 0.02, 0.5, 0.5)}" fill="#fff3c4"/>${s.long ? tipAt(s, tw.tip * 0.5) : ''}`;
    run[g] += `<path d="${raySeg(s, 0.45, 0.95, 0.45)}" fill="#fff3c4"/><path d="${rayDash(s, 0.78, s.long ? 4.4 : 3.2, s.long ? 1.4 : 1)}" fill="#fffdf4"/>${s.long ? tipAt(s, tw.tip) : ''}`;
  }
  const v = (q, hi) => vars({ t: tw.t, b: -q * (tw.t / 2), hi: String(hi) });
  return base + [0, 1].map((q) => `<g class="bfx-a bfx-glowin bfx-starlit" style="${v(q, tw.core)}">${lit[q]}</g><g class="bfx-a bfx-glowout bfx-starrun" style="${v(q, tw.dash)}">${run[q]}</g>`).join('');
}

/** Auréole de rayons posés sur le bord, derrière la bannière. */
function aureole2(r, o) {
  const cx = W / 2;
  const cy = H / 2;
  const groups = [[], [], []];
  const rays = [];
  for (let k = 0; k < o.n; k++) {
    const a = (k / o.n) * Math.PI * 2 + (o.turn ?? 0.03);
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const t = Math.min(Math.abs(ux) > 1e-6 ? (cx + 0.5) / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? (cy + 0.5) / Math.abs(uy) : 1e9);
    const ex = cx + ux * t;
    const ey = cy + uy * t;
    const L = o.len * (k % 2 ? between(r, 0.5, 0.7) : between(r, 0.85, 1.05));
    const wd = k % 2 ? o.w * 0.65 : o.w;
    const bx = ex - ux * 3;
    const by = ey - uy * 3;
    groups[k % 3].push(`M${f1(bx - uy * wd)} ${f1(by + ux * wd)}L${f1(ex + ux * L)} ${f1(ey + uy * L)}L${f1(bx + uy * wd)} ${f1(by - ux * wd)}Z`);
    rays.push({ k, ux, uy, ex, ey, bx, by, L, wd, long: k % 2 === 0 });
  }
  if (o.twinkle) return twinkleStar(groups.flat().join(''), rays, o);
  return groups.map((g, k) => A('breathe', { t: o.t ?? 3.6, b: -k * 1.2 + (o.b ?? 0), lo: o.lo }, `<path d="${g.join('')}" fill="${o.col}" fill-opacity="${o.op}" stroke="#b07d22" stroke-opacity=".35" stroke-width=".4"/>`)).join('');
}
function lueur(p) {
  const r = rng(4);
  let motes = '';
  for (let k = 0; k < p.motes; k++) {
    const life = between(r, 5, 8);
    motes += A('rise', { t: life, b: -r() * life, x: (r() - 0.5) * 10, y: -between(r, H * 0.5, H * 0.9) }, T(between(r, 8, 292), between(r, H * 0.5, H), flake(between(r, 0.4, 0.75), '#fff2c0')));
  }
  const at = [[2, 2], [298, 2], [298, H - 2], [2, H - 2], [150, -1.5], [150, H + 1.5], [76, -1], [224, H + 1]].slice(0, p.glints);
  return {
    back: `${A('breathe', { t: 4.8, lo: 0.55 }, rim(-2, '#e8b94a', p.halo, 0.45))}${aureole2(r, { n: p.n, len: p.len, w: 2.2, op: p.op, lo: p.lo, col: '#e7ad36', twinkle: p.twinkle })}${p.second ? aureole2(r, { n: 48, len: p.len * 0.55, w: 1.6, op: 0.8, lo: 0.3, col: '#ffd98a', turn: 0.09, t: 2.8, b: -1.4 }) : ''}`,
    field: `${A('breathe', { t: 5, lo: 0.5 }, `<ellipse cx="78" cy="${f1(H * 0.55)}" rx="90" ry="${f1(H * 0.85)}" fill="url(#bfx-warm)" opacity="${p.warm}"/>`)}${p.inner ? A('breathe', { t: 5, b: -2.5, lo: 0.25 }, rim(4, '#ffe6a0', 3, 0.4)) : ''}`,
    around: `${A('breathe', { t: 4.8, lo: 0.4 }, rim(-1.5, '#ffd98a', 3.6, 0.34))}${at.map(([x, y], k) => glint(x, y, 4.6, 4.4, -k * (4.4 / at.length))).join('')}`,
    over: `${shafts(r, p.shafts, '#fff1c4', p.shaftOp)}${motes}${p.sweep ? A('sweep', { t: 7, x0: -60, x1: 360, hi: 0.9 }, `<path d="M-30 -6H-6L-40 ${H + 6}H-64Z" fill="#fff1c4" fill-opacity=".2"/>`) : ''}`,
  };
}
/** Le fond de la Lueur : lumière qui ondoie, reflet qui passe, poussière d'or (selon le niveau). */
function lightField(r, p) {
  let out = '';
  for (let k = 0; k < p.waves; k++) out += A('drift', { t: 8 + k * 3, b: -k * 2.5, x0: k % 2 ? 50 : -50, x1: k % 2 ? -50 : 50 }, `<ellipse cx="${100 + k * 90}" cy="${f1(H * 0.5)}" rx="110" ry="${f1(H * 0.75)}" fill="url(#bfx-warm)" opacity="${p.waveOp}"/>`);
  if (p.reflet) out += A('sweep', { t: 7.5, x0: -60, x1: 380, hi: 0.9 }, `<path d="M-40 0H-14L-44 ${H}H-70Z" fill="#fff1c4" fill-opacity=".2"/>`);
  for (let k = 0; k < p.dust; k++) {
    const life = between(r, 6, 9);
    out += A('rise', { t: life, b: -r() * life, x: (r() - 0.5) * 16, y: -between(r, H * 0.4, H * 0.8) }, T(between(r, 8, 292), between(r, H * 0.45, H), flake(between(r, 0.45, 0.7), '#fff2c0')));
  }
  return out;
}
function lueurN(base, p) {
  const d = base();
  d.field = `${d.field ?? ''}${lightField(rng(p.seed), p)}`;
  return d;
}
// niveau 2 : « un peu moins de branches à l'étoile » (48 rayons au tour 3, 32 ici)
const LUEUR2 = { twinkle: { level: 2, t: 3.6, core: 0.4, dash: 0.5, tip: 4.65 }, n: 32, len: 16, op: 0.7, lo: 0.45, halo: 4, second: false, warm: 0.7, inner: false, glints: 4, shafts: 2, shaftOp: 0.12, motes: 6, sweep: false };
const LUEUR4 = { n: 72, len: 32, op: 0.95, lo: 0.5, halo: 8, second: true, warm: 1, inner: true, glints: 8, shafts: 4, shaftOp: 0.2, motes: 16, sweep: true };
/** Niveau 1 : « on doit voir quand même une petite étoile » : seize rayons courts et fixes derrière le cadre, dont les
 *  pointes scintillent doucement, quatre à la fois, en alternance. */
function lueurUn() {
  return {
    back: `${A('breathe', { t: 4.8, lo: 0.5 }, rim(-2, '#e8b94a', 4, 0.4))}${aureole2(rng(9), { n: 16, len: 9, w: 2, op: 0.9, lo: 0.55, col: '#e7ad36', twinkle: { level: 1, t: 3.2, lo: 0.3, hi: 0.8, tip: 3 } })}`,
    around: `${A('breathe', { t: 4.8, lo: 0.35 }, rim(-0.6, '#ffe6a6', 1.4, 0.5))}${glint(4, 3, 3.4, 4.4, 0)}${glint(296, H - 3, 3.4, 4.4, -2.2)}`,
    field: lightField(rng(5), { waves: 1, waveOp: 0.8, reflet: false, dust: 0 }),
  };
}
const lueurDeux = () => lueurN(() => lueur(LUEUR2), { seed: 6, waves: 1, waveOp: 0.8, reflet: true, dust: 0 });

// Niveau 3 : l'étoile de rayons derrière la bannière scintille en vagues (variante C retenue), plus fort, et en
// alternance (« pas tous en même temps ») : les 24 rayons forment quatre groupes entrelacés (rayon k : groupe k mod 4)
// qui scintillent l'un après l'autre, à un quart de boucle d'écart, dans l'ordre 0, 2, 1, 3. Deux rayons voisins
// ne se suivent donc jamais dans le même sens : rien ne court autour du cadre, et rien n'est tiré au hasard.
// À chaque passage : un trait de lumière large et blanc file vers la pointe, le cœur du rayon s'allume, la pointe
// éclate en double scintillement. Rien ne change de taille hors des éclats ; aucun liseré.
const STAR_T = 2.4;
const STAR_PHASE = [0, 0.5, 0.25, 0.75]; // fraction de boucle, selon k mod 4
/** Point du bord vu du centre, dans la direction a. */
function edgeAt(a) {
  const cx = W / 2;
  const cy = H / 2;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const t = Math.min(Math.abs(ux) > 1e-6 ? (cx + 0.5) / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? (cy + 0.5) / Math.abs(uy) : 1e9);
  return [cx + ux * t, cy + uy * t];
}
/** Rayons de l'étoile, posés sur le bord (base cachée sous le cadre), dans leur repère : pointe vers +x. */
function starRays(n, len) {
  const r = rng(n * 7 + len);
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + 0.03;
    const [ex, ey] = edgeAt(a);
    const long = k % 2 === 0;
    const L = len * (long ? between(r, 0.92, 1.04) : between(r, 0.55, 0.68));
    const wd = long ? 2.4 : 1.6;
    return {
      a, x: ex - Math.cos(a) * 3, y: ey - Math.sin(a) * 3, L, long,
      shape: `<path d="M0 ${-wd}L${f1(L + 3)} 0L0 ${wd}Z" fill="#e7ad36" fill-opacity=".92" stroke="#b07d22" stroke-opacity=".35" stroke-width=".4"/>`,
      core: `<path d="M0 ${f1(-wd * 0.5)}L${f1(L + 2)} 0L0 ${f1(wd * 0.5)}Z" fill="#fff3c4"/>`,
    };
  });
}
const DASH = `<path d="M-6 0L0 -2.4L6 0L0 2.4Z" fill="#fff4cf" fill-opacity=".5"/><path d="M-4.4 0L0 -1.4L4.4 0L0 1.4Z" fill="#fffdf4"/>`;
const DASH_S = `<path d="M-4.4 0L0 -1.8L4.4 0L0 1.8Z" fill="#fff4cf" fill-opacity=".5"/><path d="M-3.2 0L0 -1L3.2 0L0 1Z" fill="#fffdf4"/>`;
const TIP = `${star4(6.2, '#fff4cf', 0.35)}${star4(3.2, '#ffffff')}`;
function starWaves() {
  const rays = starRays(24, 30);
  const b = (k) => -STAR_PHASE[k % 4] * STAR_T;
  let base = '';
  const lit = ['', '', '', ''];
  let out = '';
  rays.forEach((s, k) => {
    base += T(s.x, s.y, s.shape, `rotate(${deg(s.a)})`);
    lit[k % 4] += T(s.x, s.y, s.core, `rotate(${deg(s.a)})`);
  });
  out += `<g opacity=".78">${base}</g>${lit.map((g, q) => A('raylit', { t: STAR_T, b: b(q) }, g)).join('')}`;
  // traits et éclats : pièces identiques posées une fois dans #bfx-defs (ensureFx), reprises par <use>
  rays.forEach((s, k) => (out += T(s.x, s.y, `<g class="bfx-a bfx-wave bfx-o" style="${vars({ t: STAR_T, b: b(k), x: s.L })}"><use href="#bfx-dash${s.long ? '' : '-s'}"/></g>`, `rotate(${deg(s.a)})`)));
  rays.forEach((s, k) => { if (s.long) out += T(s.x + Math.cos(s.a) * (s.L + 3), s.y + Math.sin(s.a) * (s.L + 3), A('tipwave', { t: STAR_T, b: b(k) }, '<use href="#bfx-tip"/>', true)); });
  return out;
}
/** Le « Plus fort » du tour 3 (fond qui ondoie, reflet, poussière d'or), avec l'étoile à la place de l'auréole. */
function lueurTrois() {
  const d = lueurN(() => lueur(LUEUR4), { seed: 8, waves: 2, waveOp: 1, reflet: true, dust: 10 });
  return { ...d, back: starWaves() };
}

/* ------------------------------------------------------------------ */
/* Givre : des fougères fines qui partent des quatre coins             */
/* ------------------------------------------------------------------ */
// Boucle de 12 s. Dans chaque coin, un éventail de frondes naît dans le coin même, puis quatre ou cinq petites
// fougères, plus loin le long des deux bords et un peu vers l'intérieur (jusqu'à 80 unités du flanc) : plus une
// fougère est loin de son coin, plus elle naît tard (de 0 à 2,6 s, au hasard autour de cette règle). L'éventail se
// construit en trois temps (tiges, premières barbes, barbes du bout et barbules : 0 ; 0,3 ; 0,6 s), les petites
// fougères en deux (0 ; 0,3 s) ; puis chacune grandit un peu (croissance fondue dans chaque temps, voir GB). Tout tient, puis fond d'un bloc (bfx-thaw, de 62 % à
// 70 %) ; chaque pièce s'éteint juste après (72,5 %), avant de renaître à 12 s.
// Allègement (même rendu) : le dessin ne dépend que de la hauteur (graine fixe). Les tracés sont posés une seule
// fois par hauteur dans un <svg class="bfx-defs"> du document (#bfx-gv<h>), chaque bannière n'y pose que ses
// groupes animés et des <use>. Chaque tracé y est écrit une fois et repris par deux <use> (cerne bleu, cœur blanc).
const FT = 12;
// Keyframes fusionnées bfx-gb<q> (css/banner-fx.css) : bfx-build × bfx-fgrow d'un parent parti q dixièmes de seconde
// plus tôt. Produit exact pour q = 0 ; pour 3 et 6, courbe échantillonnée (écart ≤ 0,0006 d'échelle, 0,002
// d'opacité : invisible). Un autre écart (autre hauteur, arrondi) garde les deux groupes du labo.
const GB = new Set([0, 3, 6]);
const FSTEPS = [0, 0.3, 0.6];
const D_MAX = 2.6;
const CORNER = () => ['translate(0 0)', 'translate(300 0) scale(-1 1)', `translate(300 ${H}) scale(-1 -1)`, `translate(0 ${H}) scale(1 -1)`];
const hexD = (rr) => `M${Array.from({ length: 6 }, (_, j) => `${f1(rr * Math.cos((j * Math.PI) / 3))} ${f1(rr * Math.sin((j * Math.PI) / 3))}`).join('L')}Z`;
/** Trait de glace : [tracé, rang (épaisseurs), rempli] ; dessiné par iceUse (cerne bleu puis cœur blanc). */
const ICE_W = [[1, 0.45], [0.9, 0.4], [0.75, 0.32]];
const iceUse = (ref, i, fill) => {
  const [w0, w1] = ICE_W[i];
  return `<use href="#${ref}" fill="${fill ? '#f4fbff' : 'none'}" fill-opacity=".55" stroke="#4f86b5" stroke-opacity=".55" stroke-width="${w0}" stroke-linecap="round" stroke-linejoin="round"/><use href="#${ref}" fill="none" stroke="#f4fbff" stroke-width="${w1}" stroke-linecap="round" stroke-linejoin="round"/>`;
};

/** Fronde de fougère de longueur L dans la direction a, depuis (x, y) : [tige, barbes du pied, barbes du bout et
 *  barbules] (chemins). Six paires de barbes. */
function frond(r, x, y, a, L) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const out = [`M${f1(x)} ${f1(y)}L${f1(x + L * c)} ${f1(y + L * s)}`, '', ''];
  const barb = (t, rank, sub) => {
    const bx = x + L * t * c;
    const by = y + L * t * s;
    const l = L * (1 - t) * between(r, 0.42, 0.55);
    for (const sg of [-1, 1]) {
      const b = a + sg * between(r, 0.7, 0.9);
      out[rank] += `M${f1(bx)} ${f1(by)}l${f1(l * Math.cos(b))} ${f1(l * Math.sin(b))}`;
      if (sub) {
        // barbules sur le milieu de la barbe
        const mx = bx + l * 0.55 * Math.cos(b);
        const my = by + l * 0.55 * Math.sin(b);
        const sl = l * 0.4;
        for (const sg2 of [-1, 1]) {
          const bb = b + sg2 * 0.75;
          out[2] += `M${f1(mx)} ${f1(my)}l${f1(sl * Math.cos(bb))} ${f1(sl * Math.sin(bb))}`;
        }
      }
    }
  };
  barb(0.2, 1, true);
  barb(0.34, 1, true);
  barb(0.48, 1, true);
  barb(0.6, 2, false);
  barb(0.72, 2, false);
  barb(0.84, 2, false);
  return out;
}
/** Petite fougère à 4 ou 5 frondes autour de son germe, de rayon R : deux temps [germe, tiges et barbes du pied ;
 *  le reste], chacun une liste de traits [tracé, rang, rempli]. */
function fernParts(r, R) {
  const a0 = r() * Math.PI * 2;
  const n = Math.floor(between(r, 4, 6));
  const p = ['', '', ''];
  for (let j = 0; j < n; j++) {
    const f = frond(r, 0, 0, a0 + (j * Math.PI * 2) / n + (r() - 0.5) * 0.5, R * between(r, 0.8, 1.1));
    f.forEach((d, i) => (p[i] += d));
  }
  return [[[hexD(R * 0.12), 0, true], [p[0], 0, false], [p[1], 1, false]], [[p[2], 2, false]]];
}
/** Éventail de frondes plantées dans le coin même, ouvertes vers l'intérieur (repère du coin : x, y vers dedans). */
function fanParts(r, R) {
  const n = Math.floor(between(r, 4, 6));
  const p = ['', '', ''];
  for (let j = 0; j < n; j++) {
    const a = ((between(r, 4, 12) + (j * 74) / (n - 1)) * Math.PI) / 180;
    const f = frond(r, 0, 0, a, R * between(r, 0.75, 1.1));
    f.forEach((d, i) => (p[i] += d));
  }
  return p.map((d, i) => [[d, i, false]]);
}
/** Fougères d'un coin, dans le repère du coin : l'éventail dans le coin, les autres le long des bords. */
function cornerSpots(r) {
  const n = Math.floor(between(r, 5, 7)); // l'éventail + 4 ou 5 fougères
  const spots = [{ x: between(r, 1.5, 3), y: between(r, 1.5, 3), R: between(r, 16, 21), dn: 0, root: true }];
  const ext = H * 0.47;
  for (let tries = 0; spots.length < n && tries < 600; tries++) {
    const u = r();
    let x;
    let y;
    if (u < 0.45) { x = between(r, 14, 80); y = between(r, 2, 12); } // le long du bord haut (ou bas)
    else if (u < 0.75) { x = between(r, 2, 11); y = between(r, 12, ext); } // le long du flanc
    else { x = between(r, 12, 40); y = between(r, 9, 24); } // vers l'intérieur
    const dn = Math.min(1, Math.hypot(x / 80, y / ext));
    const R = (8 - dn * 2.6) * between(r, 0.88, 1.1);
    if (spots.every((s) => Math.hypot(s.x - x, s.y - y) > ((s.root ? Math.min(s.R, 8) : s.R) + R) * 0.8)) spots.push({ x, y, R, dn });
  }
  return spots;
}
/** Dessin du givre pour la hauteur H (mêmes tirages que le labo, dans le même ordre), mis en cache. */
const GV = new Map();
const hkey = (h) => String(h).replace(/\W/g, '_');
function givreGeo() {
  if (GV.has(H)) return GV.get(H);
  const r = rng(193);
  const corners = CORNER().map((tr) => {
    const lag = between(r, 0, 0.2); // chaque coin part à son heure
    const spots = cornerSpots(r).map((s) => {
      const d = Math.min(D_MAX, s.root ? lag + between(r, 0, 0.15) : lag + 0.2 + s.dn * 1.9 + between(r, 0, 0.3));
      return { x: s.x, y: s.y, d, parts: s.root ? fanParts(r, s.R) : fernParts(r, s.R) };
    });
    return { tr, spots };
  });
  const g = { h: H, key: hkey(H), corners };
  GV.set(H, g);
  return g;
}
/** <svg class="bfx-defs" id="bfx-gv<h>"> : chaque pièce (#bfx-gv<h>-<coin>-<fougère>-<temps>) et ses tracés. */
function givreDefsHtml(g) {
  let defs = '';
  g.corners.forEach((c, ci) => c.spots.forEach((s, si) => s.parts.forEach((part, pi) => {
    const id = `bfx-gv${g.key}-${ci}-${si}-${pi}`;
    let uses = '';
    part.forEach(([d, i, fill], j) => {
      defs += `<path id="${id}-${j}" d="${d}"/>`;
      uses += iceUse(`${id}-${j}`, i, fill);
    });
    defs += `<g id="${id}">${uses}</g>`;
  })));
  return `<svg id="bfx-gv${g.key}" class="bfx-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${defs}</defs></svg>`;
}
/** Hauteurs de givre déjà dessinées, à poser dans les documents qui n'ont pas encore leurs tracés. */
const GV_NEED = new Set();
function placeGivre(doc, h) {
  if (!doc?.body || doc.getElementById(`bfx-gv${hkey(h)}`)) return;
  const keep = H;
  H = h;
  doc.body.insertAdjacentHTML('afterbegin', givreDefsHtml(givreGeo()));
  H = keep;
}
function givre() {
  const g = givreGeo();
  GV_NEED.add(H);
  if (typeof document !== 'undefined') placeGivre(document, H);
  let out = '';
  g.corners.forEach((c, ci) => {
    let grp = '';
    c.spots.forEach((s, si) => {
      // image figée du mouvement réduit (--sb) : la boucle à 5 s, givre posé en entier
      const use = (i) => `<use href="#bfx-gv${g.key}-${ci}-${si}-${i}"/>`;
      // écart (dixièmes de seconde) entre chaque temps et la croissance de sa fougère
      const lag = s.parts.map((_, i) => Math.round((f1(s.d + FSTEPS[i]) - f1(s.d)) * 10));
      if (lag.every((q) => GB.has(q))) {
        // croissance (labo : groupe bfx-fgrow parent) fondue dans chaque temps : une animation de moins par fougère
        grp += T(s.x, s.y, s.parts.map((_, i) => A(`gb${lag[i]}`, { t: FT, b: s.d + FSTEPS[i], sb: f1(s.d + FSTEPS[i]) - 5 }, use(i), true)).join(''));
      } else {
        const steps = s.parts.map((_, i) => A('build', { t: FT, b: s.d + FSTEPS[i], sb: f1(s.d + FSTEPS[i]) - 5 }, use(i), true)).join('');
        grp += T(s.x, s.y, A('fgrow', { t: FT, b: s.d, sb: f1(s.d) - 5 }, steps, true));
      }
    });
    out += `<g transform="${c.tr}">${grp}</g>`;
  });
  const haze = [[0, 0], [300, 0], [300, H], [0, H]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="96" ry="${f1(H * 0.66)}" fill="url(#bfx-frost-c)"/>`).join('');
  return {
    field: A('haze', { t: FT, sb: -5 }, haze),
    // découpe au contour du cadre (rentré de 1,2) : clip-path CSS sur le calque over, fixe (voir FX : clip)
    over: `<g opacity=".92">${A('thaw', { t: FT, sb: -5 }, out)}</g>`,
  };
}

/* ------------------------------------------------------------------ */
/* Catalogue : un id par niveau (PARTS.fx de js/unlocks.js)            */
/* ------------------------------------------------------------------ */
// m : débord haut et bas du calque (unités), side : débord des flancs (sinon m), blend : mélange du calque over,
// mask : false pour ne pas atténuer le calque over sur le nom et les médailles, clip : découpe du calque over au
// contour du cadre rentré de clip unités. Clés du labo entre parenthèses (privées à ce module).

const FX = {
  'brume-1': { m: 20, blend: 'normal', draw: brumeVolutes }, // brume/volutes
  'eclairs-1': { m: 14, draw: eclairsII }, // eclairs/ii
  'eclairs-2': { m: 18, draw: eclairsIV }, // eclairs/iv
  'braises-1': { m: 22, draw: () => braises(BRAISES_DOUCES) }, // braises/douces
  'braises-2': { m: 32, draw: () => braises({ ...BRAISES_VIOLENTES, dy: [H, H + 30], sparkDy: [14, 40] }) }, // braises/violentes
  'arcanes-1': { m: 20, draw: couronne }, // arcanes/couronne
  'arcanes-2': { m: 20, draw: couronneComplete }, // arcanes/complete
  'lueur-1': { m: 14, draw: lueurUn }, // lueur/un
  'lueur-2': { m: 22, draw: lueurDeux }, // lueur/deux
  'lueur-3': { m: 42, draw: lueurTrois }, // lueur/trois
  'givre-1': { m: 10, blend: 'normal', mask: false, clip: 1.2, draw: givre }, // givre/fougeres
};
/** Débord maximal des calques hors du cadre, en cqw (3 unités = 1cqw) : la plus grande marge de FX. */
export const FX_BLEED = Math.max(...Object.values(FX).map((L) => Math.max(L.m, L.side ?? L.m))) / 3;

/* ------------------------------------------------------------------ */
/* Pose des calques                                                    */
/* ------------------------------------------------------------------ */

const LAY_RE = /<svg class="bfx-(?:lay|field)\b[\s\S]*?<\/svg>/g;
const pc = (v) => `${Math.round(v * 100000) / 1000}%`;
/** Calque débordant de m unités (sx sur les flancs) ; over : atténué sur le nom et les médailles, sauf mask: false. */
function layer(kind, m, sx, inner, L) {
  let style = `--mx:${sx};--my:${m}`;
  if (kind === 'over') {
    if (L.mask !== false) {
      const p = (x) => f1(((x + sx) / (W + 2 * sx)) * 100);
      const g = `linear-gradient(90deg,#000 ${p(126)}%,rgba(0,0,0,.35) ${p(140)}%,rgba(0,0,0,.35) ${p(290)}%,#000 ${p(304)}%)`;
      style += `;-webkit-mask-image:${g};mask-image:${g}`;
    }
    style += `;mix-blend-mode:${L.blend ?? 'screen'}`;
    if (L.clip != null) {
      const poly = `polygon(${pts(L.clip).map(([x, y]) => `${pc((f1(x) + sx) / (W + 2 * sx))} ${pc((f1(y) + m) / (H + 2 * m))}`).join(',')})`;
      style += `;-webkit-clip-path:${poly};clip-path:${poly}`;
    }
  }
  return `<svg class="bfx-lay bfx-${kind}" viewBox="${-sx} ${-m} ${W + 2 * sx} ${H + 2 * m}" preserveAspectRatio="none" style="${style}" aria-hidden="true" focusable="false">${inner}</svg>`;
}

/**
 * Pose l'effet fxId (id de PARTS.fx) sur la chaîne html d'une bannière .plate (celle de plateHtml) et renvoie la
 * nouvelle chaîne. Les calques d'un effet déjà posé par ce module sont retirés d'abord. « aucun » ou id inconnu :
 * la bannière revient sans effet (une bannière sans calque revient à l'identique). h : hauteur de la bannière en
 * unités (300 de large). Les anneaux de runes (arcanes-2) prennent des id neufs à chaque appel : poser la chaîne
 * une seule fois.
 */
export function injectFx(html, fxId, { h = 80 } = {}) {
  const src = String(html);
  const out0 = src.replace(LAY_RE, '');
  const d = fxParts(fxId, h);
  if (!d) return out0 === src ? html : out0;
  let out = out0;
  if (d.field) {
    if (out.includes('<i class="plate-light"></i>')) out = out.replace('<i class="plate-light"></i>', `<i class="plate-light"></i>${d.field}`);
    else out = out.replace(/<span class="plate-in\b[^>]*>/, (m0) => `${m0}${d.field}`);
  }
  return out.replace(/<\/div>\s*$/, `${d.lays}</div>`);
}
/** Calques de l'effet fxId à la hauteur h : { field (SVG du fond, ou ''), lays (calques back, around, over) } ; null si
 *  l'id est inconnu ou « aucun ». */
function fxParts(fxId, h) {
  const L = Object.hasOwn(FX, fxId) ? FX[fxId] : null;
  if (!L) return null;
  H = +h > 0 ? +h : 80;
  const d = L.draw();
  const sx = L.side ?? L.m;
  return {
    field: d.field ? `<svg class="bfx-field" viewBox="0 0 300 ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${d.field}</svg>` : '',
    lays: `${d.back ? layer('back', L.m, sx, d.back, L) : ''}${d.around ? layer('around', L.m, sx, d.around, L) : ''}${d.over ? layer('over', L.m, sx, d.over, L) : ''}`,
  };
}

/**
 * Effet posé plus tard (js/ui/plate.js, plateHtml : data-fxh="<h>" sur la bannière, effet data-fx) : posé dans le
 * DOM par le contrôleur de mouvement quand la bannière approche de l'écran, aux mêmes places que injectFx (le calque
 * de fond après .plate-light, les autres en fin de bannière). Même dessin, mêmes nœuds. Renvoie true s'il a posé.
 */
function injectInto(p) {
  const h = p.getAttribute('data-fxh');
  if (h == null) return false;
  p.removeAttribute('data-fxh');
  const d = fxParts(p.getAttribute('data-fx'), +h);
  if (!d) return false;
  if (d.field) {
    const light = p.querySelector(':scope > .plate-in > .plate-light');
    if (light) light.insertAdjacentHTML('afterend', d.field);
    else p.querySelector(':scope > .plate-in')?.insertAdjacentHTML('afterbegin', d.field);
  }
  if (d.lays) p.insertAdjacentHTML('beforeend', d.lays);
  return true;
}

/* ------------------------------------------------------------------ */
/* Définitions partagées                                               */
/* ------------------------------------------------------------------ */

const DEFS = `<svg id="bfx-defs" class="bfx-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
<radialGradient id="bfx-warm"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset=".5" stop-color="#ffb84a" stop-opacity=".2"/><stop offset="1" stop-color="#ffb84a" stop-opacity="0"/></radialGradient>
<linearGradient id="bfx-hearth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a1f" stop-opacity="0"/><stop offset=".7" stop-color="#ff7a1f" stop-opacity=".22"/><stop offset="1" stop-color="#ffb347" stop-opacity=".5"/></linearGradient>
<radialGradient id="bfx-hearth-r"><stop offset="0" stop-color="#ffb347" stop-opacity=".6"/><stop offset=".5" stop-color="#ff6a1a" stop-opacity=".25"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient>
<linearGradient id="bfx-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1426" stop-opacity=".35"/><stop offset="1" stop-color="#0d1426" stop-opacity="0"/></linearGradient>
<radialGradient id="bfx-mist"><stop offset="0" stop-color="#f6f1e8" stop-opacity=".85"/><stop offset=".5" stop-color="#eee7da" stop-opacity=".45"/><stop offset="1" stop-color="#eee7da" stop-opacity="0"/></radialGradient>
<radialGradient id="bfx-mist-a"><stop offset="0" stop-color="#9aa6b4" stop-opacity=".6"/><stop offset=".55" stop-color="#aab4c0" stop-opacity=".25"/><stop offset="1" stop-color="#aab4c0" stop-opacity="0"/></radialGradient>
<linearGradient id="bfx-hearth-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a14" stop-opacity="0"/><stop offset=".55" stop-color="#ff5a14" stop-opacity=".38"/><stop offset="1" stop-color="#ffb347" stop-opacity=".78"/></linearGradient>
<radialGradient id="bfx-hearth-rv"><stop offset="0" stop-color="#ffc45a" stop-opacity=".85"/><stop offset=".5" stop-color="#ff4a12" stop-opacity=".42"/><stop offset="1" stop-color="#ff4a12" stop-opacity="0"/></radialGradient>
<radialGradient id="bfx-rune-glow"><stop offset="0" stop-color="#e2c9ff" stop-opacity=".95"/><stop offset=".45" stop-color="#a87aff" stop-opacity=".55"/><stop offset="1" stop-color="#7a4ad0" stop-opacity="0"/></radialGradient>
<radialGradient id="bfx-frost-c"><stop offset="0" stop-color="#eaf7ff" stop-opacity=".55"/><stop offset=".45" stop-color="#eaf7ff" stop-opacity=".22"/><stop offset="1" stop-color="#eaf7ff" stop-opacity="0"/></radialGradient>
<g id="bfx-dash">${DASH}</g><g id="bfx-dash-s">${DASH_S}</g><g id="bfx-tip">${TIP}</g>
</defs></svg>`;

/** Pose une fois les <defs> partagés (dégradés, pièces de l'étoile) et les tracés du givre déjà dessinés. */
export function ensureFx(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.body) return;
  if (!doc.getElementById('bfx-defs')) doc.body.insertAdjacentHTML('afterbegin', DEFS);
  for (const h of GV_NEED) placeGivre(doc, h);
}

/* ------------------------------------------------------------------ */
/* Mouvement                                                           */
/* ------------------------------------------------------------------ */
// Une seule mécanique de pause : la classe .is-still sur .plate (css/banner-fx.css : animation-play-state paused,
// jamais animation: none) ; html.bfx-hidden quand l'onglet est caché ; et, pour le SMIL des anneaux de runes qui
// n'obéit pas à animation-play-state, pauseAnimations() / unpauseAnimations() sur chaque calque qui en porte.
// Une animation en pause garde sa couche de composition : une bannière figée depuis un moment est « cuite » (bake) :
// chaque animation CSS écrit sa valeur du moment en style propre (commitStyles : la même image, au pixel près), puis
// .is-baked retire les animations, et les couches avec. Quand la bannière repart, ses animations reviennent au même
// instant (currentTime) et le style propre est rendu : la reprise est celle d'une pause.

const reduceOf = (doc) => doc?.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
const smilLays = (root) => [...(root.matches?.('svg.bfx-lay') ? [root] : []), ...(root.querySelectorAll?.('svg.bfx-lay') ?? [])].filter((svg) => svg.querySelector('animate'));
/** SMIL d'un calque : figé au temps 0 en mouvement réduit, en pause sous un .is-still / .bfx-still ou onglet caché. */
function syncSmil(svg) {
  const doc = svg.ownerDocument;
  if (reduceOf(doc)?.matches) {
    svg.pauseAnimations?.();
    svg.setCurrentTime?.(0);
  } else if (doc.documentElement.classList.contains('bfx-hidden') || svg.closest('.is-still, .bfx-still')) svg.pauseAnimations?.();
  else svg.unpauseAnimations?.();
}

/** Fige (on = false) ou relance tout ce qui est sous root : animations CSS (classe bfx-still) et SMIL. */
export function setMotion(root, on) {
  if (!root) return;
  const el = root.nodeType === 9 ? root.documentElement : root;
  el.classList?.toggle('bfx-still', !on);
  for (const svg of smilLays(el)) syncSmil(svg);
}

/* --- bannières cuites : image figée en style propre, sans animation ni couche --- */
const BAKED = new WeakMap(); // .plate → [{ el, name, t, was: [opacity, transform] du style propre d'avant }]
const COMMITTED = ['opacity', 'transform'];
const restore = (el, was) => COMMITTED.forEach((k, i) => (was[i] ? el.style.setProperty(k, was[i]) : el.style.removeProperty(k)));
/** Cuite, et toujours : une mise à jour sur place (js/ui/morph.js) remet classes et styles du modèle, les animations
 *  repartent d'elles-mêmes ; l'état gardé ne vaut plus rien. */
function isBaked(p) {
  if (!BAKED.has(p)) return false;
  if (p.classList.contains('is-baked')) return true;
  BAKED.delete(p);
  return false;
}
/** Cuit une bannière figée et rendue ; false si elle ne l'est pas (rendu suspendu, hors du document). */
function bake(p) {
  if (isBaked(p)) return true;
  if (!p.isConnected || (p.checkVisibility && !p.checkVisibility({ contentVisibilityAuto: true }))) return false;
  const list = [];
  for (const a of p.getAnimations({ subtree: true })) {
    const el = a.effect?.target;
    if (!a.animationName || !el?.style) continue; // animations CSS seulement
    const was = COMMITTED.map((k) => el.style.getPropertyValue(k));
    try {
      a.commitStyles();
    } catch {
      restore(el, was);
      for (const b of list) restore(b.el, b.was);
      return false;
    }
    list.push({ el, name: a.animationName, t: a.currentTime, was });
  }
  BAKED.set(p, list);
  p.classList.add('is-baked');
  return true;
}
/** Rend ses animations à une bannière cuite, chacune au même instant, puis son style propre d'avant. */
function unbake(p) {
  if (!isBaked(p)) return;
  const list = BAKED.get(p);
  BAKED.delete(p);
  p.classList.remove('is-baked');
  const left = new Map();
  for (const b of list) (left.get(b.el) ?? left.set(b.el, []).get(b.el)).push(b);
  // getAnimations met le style à jour : les animations sont recréées (au temps 0), on les remet à leur instant
  for (const a of p.getAnimations({ subtree: true })) {
    const mine = left.get(a.effect?.target);
    const k = mine?.findIndex((b) => b.name === a.animationName) ?? -1;
    if (k < 0) continue;
    const [b] = mine.splice(k, 1);
    if (b.t != null) a.currentTime = b.t;
  }
  for (const b of list) restore(b.el, b.was);
}

/* --- écoutes globales, une fois par document --- */
const DOCS = new WeakMap(); // document → { ctrls: Set }
function docState(doc) {
  let st = DOCS.get(doc);
  if (st) return st;
  st = { ctrls: new Set() };
  DOCS.set(doc, st);
  const applyAll = () => {
    for (const c of [...st.ctrls]) c.apply();
    for (const svg of smilLays(doc.documentElement)) syncSmil(svg);
  };
  doc.addEventListener('visibilitychange', () => {
    doc.documentElement.classList.toggle('bfx-hidden', doc.visibilityState === 'hidden');
    for (const svg of smilLays(doc.documentElement)) syncSmil(svg);
  });
  reduceOf(doc)?.addEventListener?.('change', applyAll);
  if (doc.visibilityState === 'hidden') doc.documentElement.classList.add('bfx-hidden');
  return st;
}

const CTRL = new WeakMap(); // root → contrôleur
const platesUnder = (root) => [...(root.matches?.('.plate') ? [root] : []), ...root.querySelectorAll('.plate')];
function setStill(p, still) {
  if (!still) unbake(p);
  if (p.classList.contains('is-still') !== still) p.classList.toggle('is-still', still);
  for (const svg of smilLays(p)) syncSmil(svg);
}
/** Pose l'effet en attente d'une bannière (data-fxh) ; une bannière cuite est d'abord rendue à ses animations, pour
 *  que les calques posés partent figés au temps 0 comme les autres. */
function inject(p) {
  if (!p.hasAttribute('data-fxh')) return false;
  const baked = isBaked(p);
  if (baked) unbake(p);
  injectInto(p);
  for (const svg of smilLays(p)) syncSmil(svg);
  return baked;
}
/** Tâche de fond, quand le navigateur est libre (sinon peu après). */
const idle = (win, fn) => (win.requestIdleCallback ? win.requestIdleCallback(fn, { timeout: 2000 }) : win.setTimeout(() => fn(null), 200));
/** Une bannière est cuite après être restée figée ce temps (ms) : pas de va-et-vient pendant un défilement. */
const BAKE_AFTER = 600;

/**
 * Contrôleur de mouvement unique des bannières (.plate) sous root :
 *  - IntersectionObserver (root = scroller, rootMargin 0) : une bannière hors écran passe .is-still ;
 *  - au plus max bannières animées à la fois, les premières dans l'ordre du document parmi les visibles ;
 *  - onglet caché : html.bfx-hidden et SMIL en pause, puis reprise ;
 *  - mouvement réduit (suivi en direct) : tout .is-still, SMIL figé au temps 0 ;
 *  - bannière figée depuis BAKE_AFTER : cuite (couches rendues), reprise au même instant quand elle repart ;
 *  - effet en attente (data-fxh) : posé tout de suite si la bannière est à moins d'un écran de la zone visible, sinon
 *    dès qu'elle s'en approche, ou plus tôt quand le navigateur est libre ;
 *  - bannières ajoutées ou retirées sous root (nouveau rendu) : suivies d'elles-mêmes ;
 *  - idempotent : un second appel sur le même root remplace le premier. Renvoie de quoi l'arrêter.
 */
export function mountBanners(root, { scroller = null, max = 6 } = {}) {
  if (!root?.ownerDocument && root?.nodeType !== 9) return () => {};
  const el = root.nodeType === 9 ? root.documentElement : root;
  CTRL.get(el)?.stop();
  const doc = el.ownerDocument;
  const win = doc.defaultView;
  ensureFx(doc);
  const st = docState(doc);
  let plates = [];
  let live = true;
  const seen = new Set();
  const IO = typeof win?.IntersectionObserver === 'function' ? win.IntersectionObserver : null;
  const io = IO
    ? new IO((entries) => {
      for (const e of entries) (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
      ctrl.apply();
    }, { root: scroller, rootMargin: '0px' })
    : null;
  // effets en attente (data-fxh) : place de chaque bannière lue au montage (y, dans le contenu qui défile). Posés au
  // défilement dès qu'elle est à moins de deux écrans de la zone visible (dans l'événement de défilement, avant la
  // peinture), et en attendant, une par tâche, les plus proches d'abord : tout est posé peu après l'ouverture. Pas
  // d'IntersectionObserver ici : les rangées hors de l'écran du classement sont en content-visibility: hidden, où il
  // ne voit rien.
  const pending = new Map(); // .plate → y
  const scrollTop = () => (scroller ? scroller.scrollTop : win.scrollY);
  const span = () => (scroller ? scroller.clientHeight : win.innerHeight) || 800;
  const target = scroller ?? win;
  let pumping = 0;
  const unwait = (p) => {
    if (!pending.delete(p)) return false;
    if (!pending.size) target.removeEventListener('scroll', onScroll);
    return true;
  };
  const place = (p) => {
    if (!unwait(p) || !p.isConnected) return false;
    return inject(p);
  };
  function onScroll() {
    if (!live) return;
    const top = scrollTop();
    const v = span();
    let any = false;
    for (const [p, y] of pending) if (y > top - 2 * v && y < top + 3 * v) any = place(p) || any;
    if (any) ctrl.apply();
  }
  const pump = () => {
    pumping = 0;
    if (!live || !pending.size) return;
    const top = scrollTop() + span() / 2;
    let best = null;
    for (const [p, y] of pending) if (!best || Math.abs(y - top) < Math.abs(best[1] - top)) best = [p, y];
    if (place(best[0])) ctrl.apply();
    if (pending.size) pumping = win.setTimeout(pump, 16);
  };
  const wait = (p, y) => {
    if (!pending.size) target.addEventListener('scroll', onScroll, { passive: true });
    pending.set(p, y);
    if (!pumping) pumping = win.setTimeout(pump, 50);
  };
  // cuisson des bannières figées, en tâche de fond, une ou quelques-unes à la fois
  const toBake = new Set();
  let bakeTimer = 0;
  const bakeIdle = (deadline) => {
    bakeTimer = 0;
    if (!live) return;
    for (const p of toBake) {
      if (deadline && deadline.timeRemaining() < 4 && !deadline.didTimeout) break;
      toBake.delete(p);
      if (p.isConnected && p.classList.contains('is-still') && !doc.documentElement.classList.contains('bfx-hidden')) bake(p);
      if (!deadline) break;
    }
    if (toBake.size) bakeSoon(0);
  };
  const bakeSoon = (wait = BAKE_AFTER) => {
    if (bakeTimer || !win) return;
    bakeTimer = win.setTimeout(() => idle(win, bakeIdle), wait);
  };
  const ctrl = {
    apply() {
      if (!el.isConnected) return ctrl.stop();
      const still = reduceOf(doc)?.matches;
      let n = 0;
      for (const p of plates) {
        const run = !still && (!io || seen.has(p)) && n < max;
        if (run) n++;
        setStill(p, !run);
        if (run) toBake.delete(p);
        else if (!isBaked(p)) toBake.add(p);
      }
      if (toBake.size) bakeSoon();
    },
    scan() {
      const now = platesUnder(el);
      const keep = new Set(now);
      for (const p of plates) if (!keep.has(p)) { io?.unobserve(p); unwait(p); seen.delete(p); toBake.delete(p); }
      const had = new Set(plates);
      const fresh = now.filter((p) => !had.has(p));
      for (const p of fresh) { if (io) p.classList.add('is-still'); io?.observe(p); }
      // effets en attente : posés tout de suite près de la zone visible (aucune image sans effet), sinon plus tard ;
      // toutes les positions sont lues avant de rien poser (une seule mise en page)
      const later = fresh.filter((p) => p.hasAttribute('data-fxh'));
      if (later.length && win?.setTimeout) {
        const top = scroller ? scroller.getBoundingClientRect().top : 0;
        const v = span();
        const at = scrollTop();
        const rects = later.map((p) => p.getBoundingClientRect());
        later.forEach((p, k) => {
          const r = rects[k];
          const y = r.top - top + at;
          // près de la zone visible (ou sans place connue : panneau caché) : posé tout de suite, avant la première image
          if (!r.height || (r.bottom - top > -v && r.top - top < 2 * v)) injectInto(p);
          else wait(p, y);
        });
      } else later.forEach(injectInto);
      plates = now;
      ctrl.apply();
    },
    stop() {
      live = false;
      io?.disconnect();
      mo?.disconnect();
      if (bakeTimer) win.clearTimeout(bakeTimer);
      bakeTimer = 0;
      if (pumping) win.clearTimeout(pumping);
      pumping = 0;
      // effets encore en attente : un contrôleur qui reprend ces bannières (nouveau rendu) les posera
      if (pending.size) target.removeEventListener('scroll', onScroll);
      pending.clear();
      st.ctrls.delete(ctrl);
      if (CTRL.get(el) === ctrl) CTRL.delete(el);
    },
  };
  let queued = false;
  const touches = (list) => list.some((m) => [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeType === 1 && (n.matches('.plate') || n.querySelector('.plate'))));
  const mo = typeof win?.MutationObserver === 'function'
    ? new win.MutationObserver((list) => {
      if (queued || !touches(list)) return;
      queued = true;
      queueMicrotask(() => { queued = false; ensureFx(doc); ctrl.scan(); });
    })
    : null;
  mo?.observe(el, { childList: true, subtree: true });
  st.ctrls.add(ctrl);
  CTRL.set(el, ctrl);
  ctrl.scan();
  return ctrl.stop;
}

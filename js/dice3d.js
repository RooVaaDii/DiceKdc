// Lancer des dés de l'app : petite simulation physique (gravité, rebonds, frottement, chocs entre dés
// et contre les bords), puis rendu des cubes sur un canevas. Le canevas évite les défauts de la 3D CSS
// de Safari (faces rognées). Les faces sont les mêmes dessins que les dés de l'interface, pixellisés une fois.
import { DIE_STYLES, dieFace, BONE, boneOn } from './art.js';

/* ---------- Petite algèbre 3×3 (matrices en ligne : m[ligne * 3 + colonne]) ---------- */

const mul = (a, b) => {
  const o = new Array(9);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
const tr = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

/** Rotation d'angle |w|·dt autour de l'axe w (Rodrigues). */
function rot(wx, wy, wz, dt) {
  const a = Math.hypot(wx, wy, wz) * dt;
  if (a < 1e-9) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const n = a / dt;
  const x = wx / n;
  const y = wy / n;
  const z = wz / n;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const t = 1 - c;
  return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
}

/** Ré-orthonormalise (les arrondis s'accumulent). */
function ortho(m) {
  let a = [m[0], m[3], m[6]];
  let b = [m[1], m[4], m[7]];
  const na = Math.hypot(...a);
  a = a.map((x) => x / na);
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  b = b.map((x, i) => x - d * a[i]);
  const nb = Math.hypot(...b);
  b = b.map((x) => x / nb);
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
}

function randomRotation(rng) {
  let m = rot(rng() - 0.5, rng() - 0.5, rng() - 0.5, 6);
  m = mul(rot(0, 0, 1, (rng() - 0.5) * 6), m);
  return ortho(m);
}

// Faces du cube dans le repère du dé : axe horizontal du dessin (u), axe vertical (w), normale (n).
// Faces opposées : 7. Écran : x à droite, y vers le bas, z vers nous (on regarde la table de haut).
const FACES = {
  1: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  6: [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
  3: [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
  4: [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
  2: [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
  5: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
};

/** Orientation finale : face v vers le haut, droite, tournée de psi degrés (comme rotate() en CSS). */
function restingOn(v, psi) {
  const [u, w, n] = FACES[v];
  const a = (psi * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return mul([c, -s, 0, s, c, 0, 0, 0, 1], [...u, ...w, ...n]);
}

/** Taille d'un dé (côté, en px) pour une table de W × H. */
export function dieSize(W, H) {
  return Math.round(Math.max(38, Math.min(72, W * 0.16, H * 0.6)));
}

/* ---------- Simulation ---------- */

/**
 * Lance des dés sur une table de W × H px (repère local). dice : [{ c, v, x?, y?, psi?, fixed? }] ;
 * les dés « fixed » restent où ils sont (obstacles). Rend, pour chaque dé lancé, sa place finale
 * { x, y, psi } et sa trajectoire (60 images/s), avec les instants des chocs.
 */
export function simulate({ W, H, s, dice, rng = Math.random }) {
  const h = s / 2;
  const rho = 0.6 * s; // encombrement au sol (rayon)
  const g = 36 * s;
  const dt = 1 / 120;
  const side = rng() < 0.5 ? -1 : 1;
  const movers = dice.filter((d) => !d.fixed);
  const n = movers.length;
  const order = movers.map((_, k) => k).sort(() => rng() - 0.5);
  const bodies = dice.map((d) => {
    if (d.fixed) return { ...d, z: 0, vx: 0, vy: 0, vz: 0, w: [0, 0, 0], rest: true, inX: true, inY: true, fixed: true };
    const k = movers.indexOf(d);
    // jetés de la main depuis un côté de la table (hors champ), en l'air ; cibles réparties sur la largeur
    const x = side < 0 ? -s * (0.8 + rng() * 1.2) - k * s * 0.3 : W + s * (0.8 + rng() * 1.2) + k * s * 0.3;
    const y = Math.min(H - rho, Math.max(rho, H * (0.4 + 0.5 * rng())));
    const slot = order[k];
    const tx = W * (0.14 + (0.72 * (slot + 0.2 + 0.6 * rng())) / n);
    const ty = H * (0.25 + 0.5 * rng());
    const T = 0.62 + rng() * 0.16;
    let w = [rng() - 0.5, rng() - 0.5, rng() - 0.5];
    const nw = Math.hypot(...w) || 1;
    const spin = 14 + rng() * 10;
    w = w.map((a) => (a / nw) * spin);
    return {
      ...d,
      x,
      y,
      z: s * (1.4 + rng() * 1.2),
      vx: (tx - x) / T,
      vy: (ty - y) / T,
      vz: s * (2 + rng() * 2.5),
      w,
      R: randomRotation(rng),
      rest: false,
      inX: false,
      inY: true, // part déjà à hauteur de la table
      start: k * 0.06 + rng() * 0.04,
      track: [],
    };
  });
  const live = bodies.filter((b) => !b.fixed);
  const impacts = [];
  const kick = (b, amount) => {
    b.w[0] += (rng() - 0.5) * amount;
    b.w[1] += (rng() - 0.5) * amount;
    b.w[2] += (rng() - 0.5) * amount * 0.6;
  };
  const MAX = 120 * 3.4;
  let step = 0;
  for (; step < MAX; step++) {
    const t = step * dt;
    for (const b of live) {
      if (t < b.start || b.rest) continue;
      // hauteur : chute, rebonds de moins en moins hauts
      if (b.z > 0 || b.vz > 0) {
        b.vz -= g * dt;
        b.z += b.vz * dt;
        if (b.z <= 0) {
          b.z = 0;
          const hit = -b.vz;
          if (hit > s * 1.6) {
            b.vz = hit * 0.34;
            b.vx *= 0.78;
            b.vy *= 0.78;
            const wr = [-b.vy / h, b.vx / h, 0];
            b.w = b.w.map((a, i) => a * 0.4 + wr[i] * 0.6);
            kick(b, 9);
            if (b.x > 0 && b.x < W && b.y < H) impacts.push({ t, x: b.x, y: b.y, f: hit / (s * 8) });
          } else b.vz = 0;
        }
      } else {
        // au sol : le frottement freine, le dé roule puis se pose
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 0) {
          const dec = Math.min(sp, 0.62 * g * dt);
          b.vx -= (b.vx / sp) * dec;
          b.vy -= (b.vy / sp) * dec;
        }
        const wr = [-b.vy / h, b.vx / h, 0];
        const a = Math.min(1, 9 * dt);
        b.w[0] += (wr[0] - b.w[0]) * a;
        b.w[1] += (wr[1] - b.w[1]) * a;
        b.w[2] *= 1 - Math.min(1, 4 * dt);
        // posé hors de la table : il finit de rouler vers l'intérieur
        if (!b.inX) b.vx = b.x < W / 2 ? Math.max(b.vx, s * 1.5) : Math.min(b.vx, -s * 1.5);
        if (!b.inY) b.vy = b.y < H / 2 ? Math.max(b.vy, s * 1.5) : Math.min(b.vy, -s * 1.5);
        if (b.inX && b.inY && sp < s * 0.1 && Math.hypot(...b.w) < 0.8) {
          b.vx = b.vy = 0;
          b.w = [0, 0, 0];
          b.rest = true;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.R = mul(rot(b.w[0], b.w[1], b.w[2], dt), b.R);
      if (step % 24 === 0) b.R = ortho(b.R);
    }
    // chocs entre dés
    let overlap = false;
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      if (!a.fixed && t < a.start) continue;
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        if ((!b.fixed && t < b.start) || (a.fixed && b.fixed)) continue;
        if (Math.abs(a.z - b.z) > s) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= 2 * rho) continue;
        if (d < 2 * rho - 1) overlap = true;
        // un soupçon de hasard : deux dés coincés contre un bord finissent par glisser de côté
        const jt = (rng() - 0.5) * 0.5;
        const nx = (dx / d) * Math.cos(jt) - (dy / d) * Math.sin(jt);
        const ny = (dx / d) * Math.sin(jt) + (dy / d) * Math.cos(jt);
        const ia = a.fixed ? 0 : 1;
        const ib = b.fixed ? 0 : 1;
        const over = 2 * rho - d;
        a.x -= nx * over * (ia / (ia + ib));
        a.y -= ny * over * (ia / (ia + ib));
        b.x += nx * over * (ib / (ia + ib));
        b.y += ny * over * (ib / (ia + ib));
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) {
          const jm = (-(1 + 0.5) * rel) / (ia + ib);
          a.vx -= jm * nx * ia;
          a.vy -= jm * ny * ia;
          b.vx += jm * nx * ib;
          b.vy += jm * ny * ib;
          const f = Math.min(10, (jm / s) * 1.2);
          if (ia) {
            kick(a, f);
            a.rest = false;
          }
          if (ib) {
            kick(b, f);
            b.rest = false;
          }
        }
      }
    }
    // les bords de la table (chaque axe, une fois que le dé l'a franchi)
    for (const b of live) {
      if (t < b.start) continue;
      if (!b.inX && b.x >= rho && b.x <= W - rho) b.inX = true;
      if (!b.inY && b.y >= rho && b.y <= H - rho) b.inY = true;
      if (b.inX && (b.x < rho || b.x > W - rho)) {
        const out = b.x < rho ? -1 : 1;
        b.x = out < 0 ? rho : W - rho;
        if (b.vx * out > 0) {
          b.vx = -b.vx * 0.45;
          kick(b, 7);
        }
      }
      if (b.inY && (b.y < rho || b.y > H - rho)) {
        const out = b.y < rho ? -1 : 1;
        b.y = out < 0 ? rho : H - rho;
        if (b.vy * out > 0) {
          b.vy = -b.vy * 0.45;
          kick(b, 7);
        }
      }
    }
    if (step % 2 === 0) for (const b of live) b.track.push([b.x, b.y, b.z, ...b.R]);
    if (step > 30 && live.every((b) => b.rest && b.inX && b.inY) && !overlap) break;
  }
  // place finale : la position où le dé s'est arrêté, la face tirée vers le haut
  return {
    frames: Math.ceil(step / 2) + 1,
    impacts,
    dice: live.map((b) => {
      const psi = b.psi ?? Math.round((rng() - 0.5) * 64);
      const x = Math.min(W - h, Math.max(h, b.x));
      const y = Math.min(H - h, Math.max(h, b.y));
      // correction constante (à droite) : même mouvement, mais le dé finit sur sa face, sans saut
      const end = b.track[b.track.length - 1];
      const C = mul(tr(end.slice(3)), restingOn(b.v, psi));
      return { c: b.c, v: b.v, x, y, psi, track: b.track, C, inX: b.inX, inY: b.inY, rest: b.rest };
    }),
  };
}

/* ---------- Faces pixellisées ---------- */

const SPRITE = 192;
let sprites = null;
let preparing = null;

async function dataUrl(src) {
  const blob = await (await fetch(src)).blob();
  return new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = ko;
    r.readAsDataURL(blob);
  });
}

/** Prépare les 36 faces (6 dés × 6 valeurs). Sans effet si déjà fait. */
export function prepareDice() {
  if (preparing) return preparing;
  preparing = (async () => {
    const defs = document.querySelector('#defs defs');
    if (!defs) throw new Error('defs');
    const tex = {};
    for (const im of defs.querySelectorAll('image')) {
      const src = im.getAttribute('href');
      if (src && !tex[src]) tex[src] = await dataUrl(src);
    }
    const parts = [...defs.children].map((el) => ({
      id: el.id,
      texture: !!el.querySelector('image'),
      html: el.outerHTML.replace(/href="([^"]+)"/g, (m, u) => (tex[u] ? `href="${tex[u]}"` : m)),
    }));
    const out = [];
    for (let c = 0; c < DIE_STYLES.length; c++) {
      out[c] = [];
      for (let v = 1; v <= 6; v++) {
        const inner = dieFace(v, DIE_STYLES[c]).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
        const used = parts.filter((p) => !p.texture || inner.includes(`#${p.id})`)).map((p) => p.html).join('');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SPRITE}" height="${SPRITE}" viewBox="6 6 88 88"><defs>${used}</defs>${inner}</svg>`;
        const img = new Image();
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        await img.decode();
        const cv = document.createElement('canvas');
        cv.width = cv.height = SPRITE;
        cv.getContext('2d').drawImage(img, 0, 0, SPRITE, SPRITE);
        out[c][v] = cv;
      }
    }
    out.bone = [];
    for (let v = 1; v <= 6; v++) {
      const img = new Image();
      img.src = `img/ref/os-${v}.webp`;
      await img.decode();
      const cv = document.createElement('canvas');
      cv.width = cv.height = SPRITE;
      const c2 = cv.getContext('2d');
      c2.fillStyle = BONE.flat;
      roundRect(c2, 0, 0, SPRITE, SPRITE, SPRITE * 0.19);
      c2.fill();
      c2.drawImage(img, -SPRITE * 0.02, -SPRITE * 0.02, SPRITE * 1.04, SPRITE * 1.04);
      out.bone[v] = cv;
    }
    sprites = out;
  })().catch(() => {
    preparing = null;
  });
  return preparing;
}

export const diceReady = () => !!sprites;

/* ---------- Rendu ---------- */

const L = (() => {
  const v = [-0.35, -0.45, 0.82];
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
})();
const CORNERS = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CORNERS.push([x, y, z]);

function hull(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [];
  for (const p of pts) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  const up = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
    up.push(p);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => Math.round(x * f));
  return `rgb(${c.join(',')})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

let glassCv = null;

/**
 * Un dé à l'écran. Le verre est d'abord peint opaque à part, puis posé en transparence d'un seul tenant :
 * on ne voit pas les faces les unes à travers les autres, et il garde l'air qu'il a une fois posé.
 */
function drawDie(ctx, dpr, ox, oy, s, st, faces, f) {
  const [x, y, z] = f.pos;
  const M = f.M;
  const h = s / 2;
  const lift = h * (Math.abs(M[6]) + Math.abs(M[7]) + Math.abs(M[8]) - 1);
  const zc = z + lift;
  const k = 1 / Math.max(0.35, 1 - zc / (5.2 * s));
  const cx = ox + x;
  const cy = oy + y;
  if (!st.glass) {
    paintDie(ctx, dpr, cx, cy, h, k, M, st.flat, faces);
    return zc;
  }
  const size = Math.ceil(s * 1.9 * k * dpr);
  if (!glassCv) glassCv = document.createElement('canvas');
  if (glassCv.width < size) glassCv.width = glassCv.height = size;
  const g = glassCv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, glassCv.width, glassCv.height);
  paintDie(g, dpr, size / 2 / dpr, size / 2 / dpr, h, k, M, '#2b8a57', faces);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.86;
  ctx.drawImage(glassCv, 0, 0, size, size, Math.round(cx * dpr - size / 2), Math.round(cy * dpr - size / 2), size, size);
  ctx.globalAlpha = 1;
  return zc;
}

function paintDie(ctx, dpr, cx, cy, h, k, M, body, faces) {
  const s = h * 2;
  // corps : cube aux arêtes arrondies (même rayon que les coins des faces : 17/88 du côté), vu de haut.
  // Silhouette = cube intérieur projeté, élargi du rayon : posé, c'est exactement le carré arrondi du dé.
  const R = s * (17 / 88);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pts = hull(CORNERS.map((v) => app(M, v.map((a) => a * (h - R)))).map((p) => [cx + p[0] * k, cy + p[1] * k]));
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2 * R * k;
  ctx.strokeStyle = body;
  ctx.fill();
  ctx.stroke();
  // faces tournées vers nous ; un léger modelé seulement (sinon on croit voir une ombre)
  for (let v = 1; v <= 6; v++) {
    const [u, w, n] = FACES[v];
    const N = app(M, n);
    if (N[2] <= 0.06) continue;
    const U = app(M, u);
    const W = app(M, w);
    const ax = (U[0] * 2 * h * k) / SPRITE;
    const ay = (U[1] * 2 * h * k) / SPRITE;
    const bx = (W[0] * 2 * h * k) / SPRITE;
    const by = (W[1] * 2 * h * k) / SPRITE;
    const ex = cx + k * (N[0] * h - h * U[0] - h * W[0]);
    const ey = cy + k * (N[1] * h - h * U[1] - h * W[1]);
    ctx.setTransform(dpr * ax, dpr * ay, dpr * bx, dpr * by, dpr * ex, dpr * ey);
    ctx.drawImage(faces[v], 0, 0);
    const lit = L[0] * N[0] + L[1] * N[1] + L[2] * N[2];
    const dark = (L[2] - lit) * 0.4;
    if (Math.abs(dark) > 0.02) {
      roundRect(ctx, 0, 0, SPRITE, SPRITE, SPRITE * 0.19);
      ctx.fillStyle = dark > 0 ? `rgba(18, 10, 2, ${Math.min(0.26, dark)})` : `rgba(255, 246, 225, ${Math.min(0.12, -dark * 0.6)})`;
      ctx.fill();
    }
  }
}

let canvas = null;
let raf = 0;

/**
 * Joue un lancer (résultat de simulate) au-dessus de la table dont le coin haut-gauche est (ox, oy)
 * à l'écran. onImpact(x, y, force) à chaque choc ; onDone() à l'arrêt du dernier dé.
 */
export function play({ sim, s, ox, oy, onImpact, onDone }) {
  if (!sprites) return onDone();
  cancelAnimationFrame(raf);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'dice-canvas';
    canvas.setAttribute('aria-hidden', 'true');
  }
  if (!canvas.isConnected) document.body.append(canvas);
  const dpr = Math.min(2.5, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  const ctx = canvas.getContext('2d');
  const t0 = performance.now();
  const impacts = sim.impacts.slice();
  const dice = sim.dice.map((d) => (boneOn() ? { ...d, st: BONE, faces: sprites.bone } : { ...d, st: DIE_STYLES[d.c], faces: sprites[d.c] }));
  const last = sim.frames - 1;
  const frame = (now) => {
    const t = (now - t0) / 1000;
    const i = Math.max(0, Math.min(last, Math.floor(t * 60)));
    while (impacts.length && impacts[0].t <= t) {
      const p = impacts.shift();
      onImpact?.(ox + p.x, oy + p.y, p.f);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const now3 = dice.map((d) => {
      const tr0 = d.track[Math.min(i, d.track.length - 1)];
      return { d, f: { pos: tr0.slice(0, 3), M: mul(tr0.slice(3), d.C) } };
    });
    // ombres (sur la table), puis les dés, du plus bas au plus haut
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const { f } of now3) {
      const [x, y, z] = f.pos;
      const up = Math.max(0, z) / s;
      const r = s * 0.62 * (1 + up * 0.35);
      const gx = ox + x + up * s * 0.35;
      const gy = oy + y + up * s * 0.5;
      const gr = ctx.createRadialGradient(gx, gy, r * 0.2, gx, gy, r);
      const a = Math.max(0.1, 0.5 - up * 0.13);
      gr.addColorStop(0, `rgba(8, 4, 0, ${a})`);
      gr.addColorStop(1, 'rgba(8, 4, 0, 0)');
      ctx.fillStyle = gr;
      ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
    }
    now3.sort((a, b) => a.f.pos[2] - b.f.pos[2]);
    for (const { d, f } of now3) drawDie(ctx, dpr, ox, oy, s, d.st, d.faces, f);
    if (i < last) raf = requestAnimationFrame(frame);
    else {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.remove();
      onDone();
    }
  };
  raf = requestAnimationFrame(frame);
  return (sim.frames / 60) * 1000;
}

/** Arrête un lancer en cours (changement d'écran). */
export function stopDice() {
  cancelAnimationFrame(raf);
  if (!canvas) return;
  canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  canvas.remove();
}

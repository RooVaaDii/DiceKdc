// Dessins de la DA crème et rouille (SVG en ligne, aucun fichier) :
//
//   lys(cls)                 fleur de lys pleine (couleur : currentColor), viewBox 100 × 100
//   pennant(text, cls)       fanion suspendu (tige, anneau, barre, bannière à pointe) : « VS », numéro de manche…
//   crest(letter, on, cls)   écusson de joueur avec son initiale (on : joueur en cours, aplat rouille)
//   frameHtml(kind)          emplacement d'un cadre dessiné à sa taille (data-frame, data-morph-keep)
//   drawFrames(root)         dessine les cadres posés dans root ; redessine quand leur taille change
//
// Couleurs : encre #3b1a12, crème #fcf6ec, rouille #a8341f (mêmes valeurs que les jetons de css/app.css).

const INK = '#3b1a12';
const CREAM = '#fcf6ec';
const RUST = '#a8341f';
const RUST_DEEP = '#7e2313';

/** Fleur de lys héraldique : pétale central, deux pétales qui retombent, bandeau, petit pied. */
export const LYS =
  'M50 2C55 9 63 17 63 27C63 38 57 47 55.5 56V73H44.5V56C43 47 37 38 37 27C37 17 45 9 50 2Z M44.5 60C42 50 33 39 22 39C12 39 5 45 5 52C5 58 9 63 14 66.5C15.5 67.5 17 66.5 18 64C19 61.5 20 60 22 59C25 57 30 57 33 60C36 63 38 67 39 72H44.5Z M55.5 60C58 50 67 39 78 39C88 39 95 45 95 52C95 58 91 63 86 66.5C84.5 67.5 83 66.5 82 64C81 61.5 80 60 78 59C75 57 70 57 67 60C64 63 62 67 61 72H55.5Z M33 72.5H67C70 72.5 72 75 73 76.2C72 77.5 70 80 67 80H33C30 80 28 77.5 27 76.2C28 75 30 72.5 33 72.5Z M44 80H56C56 87 53 92 50 98C47 92 44 87 44 80Z M45 80C43 85 37 88 31 86C33 85 35 83 36 80Z M55 80C57 85 63 88 69 86C67 85 65 83 64 80Z';

export const lys = (cls = '') => `<svg class="lys${cls ? ` ${cls}` : ''}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${LYS}" fill="currentColor"/></svg>`;

/** Fanion suspendu à un fil : le texte en gothique crème sur la bannière rouille. */
export function pennant(text, cls = '') {
  const long = text.length > 2;
  return `<svg class="pennant${cls ? ` ${cls}` : ''}" viewBox="0 0 72 100" aria-hidden="true" focusable="false">
  <path d="M36 0V12.5" stroke="${INK}" stroke-width="2"/>
  <path d="M12 21.5H60V66L36 80L12 66Z" fill="${RUST}"/>
  <path d="M8 19.5H64" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="6.5" cy="19.5" r="3.4" fill="${INK}"/><circle cx="65.5" cy="19.5" r="3.4" fill="${INK}"/>
  <circle cx="36" cy="15.6" r="3.3" fill="none" stroke="${INK}" stroke-width="2"/>
  <path d="M32 21.5A4 4 0 0 0 40 21.5Z" fill="${CREAM}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
  <text x="36" y="${long ? 55 : 57.5}" text-anchor="middle" font-family="Alegreya, Georgia, serif" font-weight="900" font-size="${long ? 21 : 27}" letter-spacing="${long ? 0 : 0.5}" fill="${CREAM}">${text}</text>
</svg>`;
}

/** Écusson d'un joueur : bord encre, filet intérieur, initiale gothique. */
export function crest(letter, on = false, cls = '') {
  const fill = on ? RUST : CREAM;
  const ink = on ? CREAM : INK;
  const L = String(letter || '?').slice(0, 1).toUpperCase().replace(/[<>&"]/g, '');
  return `<svg class="crest-svg${cls ? ` ${cls}` : ''}" viewBox="0 0 50 56" aria-hidden="true" focusable="false">
  <path d="M4 5C14 7 20 4 25 2C30 4 36 7 46 5V26C46 40 37 49 25 54C13 49 4 40 4 26Z" fill="${fill}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M9 10C17 11 21 9 25 7.5C29 9 33 11 41 10V26C41 37 34 44 25 48.5C16 44 9 37 9 26Z" fill="none" stroke="${on ? '#f0c9a8' : RUST}" stroke-opacity="${on ? 0.6 : 0.5}" stroke-width="1.3"/>
  <text x="25" y="34.5" text-anchor="middle" font-family="'Taverne Fraktur', Georgia, serif" font-weight="700" font-size="24" fill="${ink}">${L}</text>
</svg>`;
}

/* ---------- Cadres dessinés à leur taille ---------- */

const f = (n) => Math.round(n * 10) / 10;

/**
 * Cartouche du tapis : contour crème cerné d'encre, coins rentrants, bosse au milieu en haut et en bas ;
 * le tapis rouille à l'intérieur suit la forme, avec un creux sous chaque bosse (fleur de lys d'encre).
 * Dimensions en px CSS ; bh : hauteur de la bosse, qui déborde du cadre (le haut du cadre est à bh).
 */
function cartouche(w, h, o = {}) {
  const R = o.r ?? Math.min(26, w * 0.08, h * 0.08);
  const b = o.band ?? 12;
  const bw = o.bw ?? 34;
  const bh = o.bh ?? 13;
  const dw = o.dw ?? 30;
  const dh = o.dh ?? 21;
  const p = 2;
  const top = bh + p;
  const bot = h - bh - p;
  const L = p;
  const Rt = w - p;
  const cx = w / 2;
  const outer =
    `M${L} ${f(top + R)}A${f(R)} ${f(R)} 0 0 0 ${f(L + R)} ${top}` +
    `H${f(cx - bw)}C${f(cx - bw * 0.45)} ${top} ${f(cx - bw * 0.35)} ${f(top - bh)} ${f(cx)} ${f(top - bh)}C${f(cx + bw * 0.35)} ${f(top - bh)} ${f(cx + bw * 0.45)} ${top} ${f(cx + bw)} ${top}` +
    `H${f(Rt - R)}A${f(R)} ${f(R)} 0 0 0 ${Rt} ${f(top + R)}V${f(bot - R)}A${f(R)} ${f(R)} 0 0 0 ${f(Rt - R)} ${f(bot)}` +
    `H${f(cx + bw)}C${f(cx + bw * 0.45)} ${f(bot)} ${f(cx + bw * 0.35)} ${f(bot + bh)} ${f(cx)} ${f(bot + bh)}C${f(cx - bw * 0.35)} ${f(bot + bh)} ${f(cx - bw * 0.45)} ${f(bot)} ${f(cx - bw)} ${f(bot)}` +
    `H${f(L + R)}A${f(R)} ${f(R)} 0 0 0 ${L} ${f(bot - R)}Z`;
  const t2 = top + b;
  const b2 = bot - b;
  const L2 = L + b;
  const R2 = Rt - b;
  const inner =
    `M${L2} ${f(t2 + R)}A${f(R)} ${f(R)} 0 0 0 ${f(L2 + R)} ${t2}` +
    `H${f(cx - dw)}C${f(cx - dw * 0.5)} ${t2} ${f(cx - 6)} ${f(t2 + dh * 0.55)} ${f(cx)} ${f(t2 + dh)}C${f(cx + 6)} ${f(t2 + dh * 0.55)} ${f(cx + dw * 0.5)} ${t2} ${f(cx + dw)} ${t2}` +
    `H${f(R2 - R)}A${f(R)} ${f(R)} 0 0 0 ${R2} ${f(t2 + R)}V${f(b2 - R)}A${f(R)} ${f(R)} 0 0 0 ${f(R2 - R)} ${f(b2)}` +
    `H${f(cx + dw)}C${f(cx + dw * 0.5)} ${f(b2)} ${f(cx + 6)} ${f(b2 - dh * 0.55)} ${f(cx)} ${f(b2 - dh)}C${f(cx - 6)} ${f(b2 - dh * 0.55)} ${f(cx - dw * 0.5)} ${f(b2)} ${f(cx - dw)} ${f(b2)}` +
    `H${f(L2 + R)}A${f(R)} ${f(R)} 0 0 0 ${L2} ${f(b2 - R)}Z`;
  const fl = (x, y, s, c) => `<svg x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${s}" height="${s}" viewBox="0 0 100 100"><path d="${LYS}" fill="${c}"/></svg>`;
  const k = R * 0.95 + 4;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">
  <path d="${outer}" fill="${CREAM}" stroke="${INK}" stroke-width="2.6"/>
  <path d="${inner}" fill="${RUST}" stroke="${INK}" stroke-width="2"/>
  ${fl(cx, top + 2, 20, INK)}${fl(cx, bot - 2, 20, INK)}
  ${fl(L2 + k, t2 + k, 15, RUST_DEEP)}${fl(R2 - k, t2 + k, 15, RUST_DEEP)}${fl(L2 + k, b2 - k, 15, RUST_DEEP)}${fl(R2 - k, b2 - k, 15, RUST_DEEP)}
</svg>`;
}

/** Cadre simple d'un panneau : coins rentrants, filet double (cartes de fin, médaillons). */
function panel(w, h) {
  const R = Math.min(16, w * 0.08, h * 0.12);
  const p = 1.5;
  const shape = (i, r) =>
    `M${p + i} ${f(p + i + r)}A${f(r)} ${f(r)} 0 0 0 ${f(p + i + r)} ${p + i}H${f(w - p - i - r)}A${f(r)} ${f(r)} 0 0 0 ${f(w - p - i)} ${f(p + i + r)}V${f(h - p - i - r)}A${f(r)} ${f(r)} 0 0 0 ${f(w - p - i - r)} ${f(h - p - i)}H${f(p + i + r)}A${f(r)} ${f(r)} 0 0 0 ${p + i} ${f(h - p - i - r)}Z`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">
  <path d="${shape(0, R)}" fill="${CREAM}" stroke="${INK}" stroke-width="2.4"/>
  <path d="${shape(6, R)}" fill="none" stroke="${RUST}" stroke-opacity=".55" stroke-width="1.3"/>
</svg>`;
}

/**
 * Bannière d'un mode de jeu (écran Jouer) : coins rentrants à gauche, queue d'aronde à droite,
 * fond crème cerné d'encre et filet rouille intérieur qui suit la même forme.
 */
function banner(w, h) {
  const R = Math.min(14, h * 0.14);
  const t = Math.min(22, h * 0.2); // profondeur de l'entaille de la queue
  const p = 1.5;
  // tracé décalé de i vers l'intérieur : arcs concentriques aux coins, côtés de l'entaille parallèles
  const W = w - p, m = t / (h / 2 - p), sh = Math.sqrt(1 + m * m);
  const shape = (i) => {
    const r = R + i;
    const q = Math.sqrt(r * r - i * i); // l'arc de rayon R + i, centré sur le coin, coupe le bord décalé à q
    const y0 = p + i, y1 = h - p - i, x0 = p + i;
    const xr = W - m * i - sh * i; // coin haut droit (bord haut décalé ∩ côté de l'entaille décalé)
    const xa = W - t - sh * i; // pointe de l'entaille
    return `M${f(x0)} ${f(p + q)}A${f(r)} ${f(r)} 0 0 0 ${f(p + q)} ${f(y0)}H${f(xr)}L${f(xa)} ${f(h / 2)}L${f(xr)} ${f(y1)}H${f(p + q)}A${f(r)} ${f(r)} 0 0 0 ${f(x0)} ${f(h - p - q)}Z`;
  };
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">
  <path d="${shape(0)}" fill="${CREAM}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="${shape(6)}" fill="none" stroke="${RUST}" stroke-opacity=".55" stroke-width="1.3" stroke-linejoin="round"/>
</svg>`;
}

const DRAW = { cartouche, panel, banner };

/** Emplacement d'un cadre : rempli par drawFrames, gardé tel quel par morph (data-morph-keep). */
export const frameHtml = (kind, cls = '') => `<span class="frame frame-${kind}${cls ? ` ${cls}` : ''}" data-frame="${kind}" data-morph-keep aria-hidden="true"></span>`;

const seen = new WeakMap();
let ro = null;

function paint(el) {
  const w = Math.round(el.clientWidth);
  const h = Math.round(el.clientHeight);
  if (!w || !h) return;
  const key = `${w}x${h}`;
  if (seen.get(el) === key) return;
  seen.set(el, key);
  el.innerHTML = DRAW[el.dataset.frame]?.(w, h) ?? '';
}

/** Dessine les cadres de root à leur taille et les suit quand elle change. */
export function drawFrames(root = document) {
  if (typeof ResizeObserver !== 'undefined' && !ro) ro = new ResizeObserver((es) => es.forEach((e) => paint(e.target)));
  for (const el of root.querySelectorAll('[data-frame]')) {
    paint(el);
    ro?.observe(el);
  }
}

/** Fleur de lys en image CSS (url data), pour un fond ou un ::before. */
export const lysUrl = (color) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${LYS}" fill="${color}"/></svg>`)}")`;
